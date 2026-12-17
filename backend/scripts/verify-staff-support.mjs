// Run only against a disposable, already migrated PostgreSQL instance and a local S3 test bucket.
// Uses the real Nest routes, Argon2, session cookies, RLS and object store.
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import sharp from 'sharp';

const db = new URL(process.env.DATABASE_URL_TEST);
const s3 = new URL(process.env.S3_ENDPOINT);
if (process.env.NODE_ENV !== 'test' || !['127.0.0.1','localhost'].includes(db.hostname)
    || !['127.0.0.1','localhost'].includes(s3.hostname)
    || !(process.env.GITHUB_ACTIONS === 'true' && db.pathname === '/ai_kitchen_test' && process.env.S3_BUCKET === 'ci-images'
      || db.port === '54426' && ['/fresh','/restored'].includes(db.pathname) && s3.port === '58333' && process.env.S3_BUCKET === 'remi-qa-test')) {
  throw Error('Expected disposable test services');
}
const admin = new pg.Pool({ connectionString: db.href });
const role = 'remi_test_' + randomBytes(8).toString('hex');
const secret = randomBytes(32).toString('hex');
const password = 'QA-' + randomBytes(15).toString('hex') + 'X4!';
const staff = new URL(db);
staff.username = role;
staff.password = secret;
staff.searchParams.set('options','-c role=remi_support_api');
db.searchParams.set('options','-c role=kitchen_runtime');
Object.assign(process.env, {
  ADMIN_DATABASE_URL: staff.href, DATABASE_URL: db.href, THROTTLE_AUTH_LIMIT: '1000',
  EMAIL_VERIFICATION_REQUIRED: 'false', ADMIN_LOGIN_RATE_LIMIT_PER_MIN: '100',
  ENABLE_OUTBOX_POLLER: 'false', RUN_BACKGROUND_JOBS:'false', GRAPHQL_EMIT_SCHEMA:'false',
  JWT_ACCESS_SECRET: randomBytes(48).toString('hex'), JWT_REFRESH_SECRET: randomBytes(48).toString('hex'),
});
let app, url;
async function graphql(query, variables = {}, token, household) {
  const res = await fetch(url + '/graphql', { method: 'POST', headers: {
    'content-type':'application/json', ...(token ? {authorization:'Bearer '+token} : {}),
    ...(household ? {'x-household-id':household} : {}),
  }, body:JSON.stringify({query,variables}) });
  const result = await res.json();
  if (result.errors) throw Error(result.errors[0].extensions.code+' '+query.slice(0,55));
  return result.data;
}
async function person(key) {
  const suffix = randomBytes(7).toString('hex');
  const email = suffix+'@qa.invalid';
  const { register } = await graphql('mutation($input:RegisterInput!){register(input:$input){userId}}',
    { input:{email,username:'qa_'+suffix,name:'QA Team',phoneNumber:'+201012345678',password,languageCode:'en',timezone:'Africa/Cairo'} });
  const id = register.userId;
  await admin.query('UPDATE "User" SET "emailVerifiedAt"=now() WHERE id=$1',[id]);
  if (key) {
    await admin.query('INSERT INTO "AdminStaff" ("userId",status,"mfaRequired") VALUES ($1,$2,false)',[id,'ACTIVE']);
    await admin.query('INSERT INTO "AdminStaffRole" (id,"staffUserId","roleId") SELECT gen_random_uuid(),$1,id FROM "AdminRole" WHERE key=$2',[id,key]);
  }
  const { login } = await graphql('mutation($i:LoginInput!){login(input:$i){accessToken}}',{i:{identifier:email,password}});
  return {id,email,token:login.accessToken};
}
async function login(person, status=200) {
  const r=await fetch(url+'/admin/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({email:person.email,password})});
  if(r.status!==status) throw Error('Admin login expected '+status+' received '+r.status+' '+(await r.text()).slice(0,100));
  if(status!==200)return;
  const cookie=r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
  const csrf=/remy_admin_csrf=([^;]+)/.exec(cookie)[1];
  return {cookie,'x-admin-csrf':csrf};
}
async function api(path, auth, expected=200, body, method=body?'POST':'GET') {
  const res=await fetch(url+'/admin/api/'+path,{method,headers:{'content-type':'application/json',...auth},body:body?JSON.stringify(body):undefined});
  if(res.status!==expected) throw Error(method+' '+path+' expected '+expected+' received '+res.status+' '+(await res.text()).slice(0,130));
  return res;
}
try {
  await admin.query('CREATE ROLE '+role+" LOGIN NOINHERIT PASSWORD '"+secret+"'");
  await admin.query('GRANT remi_support_api TO '+role);
  const { AppModule } = await import('../dist/app.module.js');
  const { OBJECT_STORAGE } = await import('../dist/platform/storage/object-storage.port.js');
  app = await NestFactory.create(AppModule, { logger:false, abortOnError:false });
  app.useGlobalPipes(new ValidationPipe({ whitelist:true,forbidNonWhitelisted:true,transform:true }));
  await app.listen(0,'127.0.0.1');
  url=await app.getUrl();
  const owner=await person(), peer=await person(), manager=await person('super_admin');
  const agent=await person('customer_support'), second=await person('customer_support');
  const household=(await graphql('mutation{createHousehold(input:{name:"QA",timezone:"Africa/Cairo"})}',{},owner.token)).createHousehold;
  await admin.query('INSERT INTO "HouseholdMember" (id,"householdId","userId",role) VALUES (gen_random_uuid(),$1,$2,$3)',[household,peer.id,'MEMBER']);
  const storage=app.get(OBJECT_STORAGE);
  const key='private-test/'+randomUUID();
  const photo=await sharp({create:{width:8,height:8,channels:3,background:'green'}}).png().toBuffer();
  await storage.put(key,photo,'image/png');
  const attachmentImageId=randomUUID();
  await admin.query(`INSERT INTO "Image" (id,"householdId","uploadedByUserId",type,"storageKey","mimeType","sizeBytes")
    VALUES ($1,$2,$3,'SUPPORT',$4,'image/png',$5)`,[attachmentImageId,household,owner.id,key,photo.length]);
  const input={id:randomUUID(),subject:'Support test',category:'KITCHEN',kind:'SUPPORT',message:'Sample',attachmentImageId};
  const query='mutation($i:SubmitSupportRequestInput!){submitSupportRequest(input:$i){id}}';
  const {submitSupportRequest:ticket}=await graphql(query,{i:input},owner.token,household);
  await assert.rejects(graphql(query,{i:{...input,id:randomUUID()}},peer.token,household),/IMAGE_NOT_FOUND/);
  const route='support/requests/'+ticket.id;
  await login(owner,401);
  await api(route,{cookie:'remy_admin_session='+randomBytes(32).toString('hex')},401);
  const forged = new pg.Client({connectionString:staff.href});
  await forged.connect();
  try {
    await forged.query("SELECT set_config('app.user_id',$1,false),set_config('remi.admin_token',$1,false),set_config('app.role','ADMIN',false)",[manager.id]);
    assert.equal((await forged.query('SELECT id FROM "SupportRequest" WHERE id=$1',[ticket.id])).rowCount,0);
  } finally { await forged.end(); }
  await api(route,{'x-role':'ADMIN','x-user-id':manager.id,authorization:'Bearer '+manager.token},401);
  const a=await login(agent), b=await login(second), m=await login(manager);
  await api('auth/me',m);
  await api('overview',m);
  await api('audit-logs',a,403);
  const ops=await login(await person('operations_admin'));
  await api(route+'/messages',{...a,'x-admin-csrf':'invalid'},403,{body:'private',internal:true},'POST');
  await api(route+'/assignment',a,403,{staffUserId:agent.id},'PUT');
  assert.equal((await (await api(route,b)).json()).id,ticket.id);
  await api(route+'/assignment',m,200,{staffUserId:agent.id},'PUT');
  await api(route,ops);
  await api(route+'/assignment',ops,200,{staffUserId:agent.id},'PUT');
  await api(route,b,404);
  await api(route+'/attachment',b,404);
  await api(route+'/messages',b,404,{body:'unauthorized',internal:true});
  await api(route+'/status',b,404,{status:'CLOSED'},'PATCH');
  assert.deepEqual(Buffer.from(await (await api(route+'/attachment',a)).arrayBuffer()),photo);
  await api(route+'/messages',a,201,{body:'private QA note',internal:true});
  await api(route+'/messages',a,201,{body:'public QA reply',internal:false});
  await api(route+'/status',a,400,{status:'INVALID'},'PATCH');
  await api(route+'/status',a,200,{status:'AWAITING_USER'},'PATCH');
  const read=await (await api(route,m)).json();
  assert.equal(read.messages.length,2);
  assert(read.messages.some(x=>x.internal && x.body==='private QA note'));
  const audit=await (await api('audit-logs',m)).json();
  assert(audit.items.some(entry=>entry.action==='support.note' && entry.targetId===ticket.id));
  assert(!JSON.stringify(audit).includes('private QA note'));
  const mine='{mySupportRequests{id status messages{body}}}';
  const tickets=(await graphql(mine,{},owner.token,household)).mySupportRequests;
  assert.deepEqual(tickets[0].messages,[{body:'public QA reply'}]);
  assert.deepEqual((await graphql(mine,{},peer.token,household)).mySupportRequests,[]);
  const reply='mutation($id:ID!){replyToSupportRequest(requestId:$id,body:"Owner response"){id}}';
  await graphql(reply,{id:ticket.id},owner.token,household);
  assert.equal((await (await api(route,m)).json()).status,'IN_REVIEW');
  const data=(await graphql('mutation($p:String!){exportMyData(input:{password:$p})}',{p:password},owner.token)).exportMyData;
  assert(data.includes('Owner response')&&!data.includes('private QA note')&&!data.includes(key));
  await api(route+'/status',m,200,{status:'CLOSED'},'PATCH');
  await assert.rejects(graphql(reply,{id:ticket.id},owner.token,household),/SUPPORT_CLOSED/);
  await admin.query('UPDATE "AdminStaffRole" SET "revokedAt"=now() WHERE "staffUserId"=$1',[agent.id]);
  await api(route,a,403);
  await admin.query('UPDATE "AdminStaff" SET status=$1,"suspendedAt"=now() WHERE "userId"=$2',['SUSPENDED',second.id]);
  await api(route,b,401);
  await api('auth/logout',m,204,{},'POST');
  await api(route,m,401);
  await graphql('mutation($p:String!){deleteAccount(input:{password:$p})}',{p:password},owner.token);
  assert.equal((await admin.query('SELECT id FROM "SupportMessage" WHERE "requestId"=$1',[ticket.id])).rowCount,0);
  assert.equal((await admin.query('SELECT id FROM "Image" WHERE id=$1',[attachmentImageId])).rowCount,0);
  assert.equal(await storage.head(key),null);
  console.log('PASS authenticated support, assignment, staff notes, status, privacy, export, suspension, revocation and erasure');
} finally {
  await app?.close();
  await admin.query('DROP ROLE IF EXISTS '+role);
  await admin.end();
}
