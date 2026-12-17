// Run only against a disposable, already migrated PostgreSQL instance and a local S3 test bucket.
// Uses the real Nest routes, Argon2, session cookies, RLS and object store.
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import sharp from 'sharp';

const db = new URL(process.env.DATABASE_URL_TEST);
const s3 = new URL(process.env.S3_ENDPOINT);
if (process.env.NODE_ENV !== 'test' || !['127.0.0.1','localhost'].includes(db.hostname)
    || !['127.0.0.1','localhost'].includes(s3.hostname)
    || !(process.env.GITHUB_ACTIONS === 'true' && db.pathname === '/ai_kitchen_test' && process.env.S3_BUCKET === 'ci-images'
      || db.port === '55481' && ['/p0fresh','/p0legacy','/r0fresh'].includes(db.pathname) && s3.port === '58381' && process.env.S3_BUCKET === 'phase0-b497'
      || db.port === '55481' && db.pathname === '/r1fresh' && s3.port === '58381' && process.env.S3_BUCKET === 'remi-r1-qa'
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
  const { login } = await graphql('mutation($i:LoginInput!){login(input:$i){accessToken refreshToken}}',{i:{identifier:email,password}});
  return {id,email,token:login.accessToken,refresh:login.refreshToken};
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
  const offline = await person();
  const revoke = proof => graphql('mutation($proof:String!){revokeOfflineSession(proof:$proof)}',{proof});
  const proofHash = createHash('sha256').update(offline.refresh).digest('hex');
  const rotateOffline = refreshToken => graphql('mutation($r:String!){refreshAccessToken(input:{refreshToken:$r}){accessToken refreshToken}}',{r:refreshToken});
  const successor=(await rotateOffline(offline.refresh)).refreshAccessToken;
  assert.equal((await revoke('bad')).revokeOfflineSession,false);
  await assert.rejects(rotateOffline(proofHash));
  assert.equal((await revoke(proofHash)).revokeOfflineSession,true);
  assert.equal((await revoke(proofHash)).revokeOfflineSession,true);
  await assert.rejects(rotateOffline(successor.refreshToken));
  await assert.rejects(graphql('query{me{id}}',{},successor.accessToken));
  const push = randomBytes(24).toString('hex');
  const registerDevice='mutation($p:String!){registerDevice(platform:ANDROID,pushToken:$p){id}}';
  const device = (await graphql(registerDevice,{p:push},peer.token)).registerDevice;
  await assert.rejects(graphql(registerDevice,{p:push},owner.token));
  const refresh = token => graphql('mutation($r:String!){refreshAccessToken(input:{refreshToken:$r}){accessToken refreshToken}}',{r:token});
  const rotated=(await refresh(peer.refresh)).refreshAccessToken;
  await assert.rejects(refresh(peer.refresh),/INVALID_REFRESH_TOKEN/);
  await assert.rejects(refresh(rotated.refreshToken),/INVALID_REFRESH_TOKEN/);
  assert.equal((await admin.query('SELECT 1 FROM "UserDevice" WHERE id=$1 AND "revokedAt" IS NOT NULL',[device.id])).rowCount,1);
  const rebound = await Promise.all([1,2].map(()=>graphql(registerDevice,{p:push},owner.token)));
  assert.equal(rebound[0].registerDevice.id,rebound[1].registerDevice.id);
  assert.notEqual(rebound[0].registerDevice.id,device.id);
  await assert.rejects(graphql(registerDevice,{p:'retired:'+push},owner.token));
  const fresh = await graphql('mutation($i:LoginInput!){login(input:$i){accessToken}}',{i:{identifier:peer.email,password}});
  peer.token = fresh.login.accessToken;
  await assert.rejects(graphql(registerDevice,{p:push},peer.token));
  const household=(await graphql('mutation{createHousehold(input:{name:"QA",timezone:"Africa/Cairo"})}',{},owner.token)).createHousehold;
  await admin.query('INSERT INTO "HouseholdMember" (id,"householdId","userId",role) VALUES (gen_random_uuid(),$1,$2,$3)',[household,peer.id,'MEMBER']);
  const notice=randomUUID(), job=randomUUID(), bound=rebound[0].registerDevice.id;
  await admin.query(`INSERT INTO "Notification"(id,"householdId","userId",type,"dedupeKey")
    VALUES($1,$2,$3,'MEMBER_CHANGED',$4)`,[notice,household,owner.id,notice]);
  await admin.query(`INSERT INTO "NotificationDelivery"(id,"notificationId","userId","deviceId",channel,status,attempts,"claimedAt")
    VALUES($1,$2,$3,$4,'PUSH','PROCESSING',1,now())`,[job,notice,owner.id,bound]);
  const current=async user=>(await admin.query('SELECT push_claim_current($1,$2,$3,$4,1) AS ok',[job,bound,user,push])).rows[0].ok;
  assert.equal(await current(owner.id),true);
  assert.equal(await current(peer.id),false);
  const expire = await admin.query(`UPDATE "Session" SET "createdAt"=now()-interval '2 days', "expiresAt"=now()-interval '1 day'
    WHERE "familyId"=(SELECT "sessionFamilyId" FROM "UserDevice" WHERE id=$1) RETURNING id`,[bound]);
  assert.ok(expire.rowCount > 0);
  assert.equal(await current(owner.id),false);
  await admin.query(`UPDATE "Session" SET "expiresAt"=now()+interval '1 day' WHERE id = ANY($1::uuid[])`,[expire.rows.map(x=>x.id)]);
  assert.equal(await current(owner.id),true);
  await graphql('mutation($id:String!){revokeDevice(id:$id)}',{id:bound},owner.token);
  assert.equal(await current(owner.id),false);
  const next=(await graphql(registerDevice,{p:push},peer.token)).registerDevice;
  assert.notEqual(next.id,bound);
  assert.equal(await current(owner.id),false);
  await admin.query('DELETE FROM "Notification" WHERE id=$1',[notice]);
  const storage=app.get(OBJECT_STORAGE);
  const key='households/'+household+'/images/'+randomUUID();
  const photo=await sharp({create:{width:8,height:8,channels:3,background:'green'}}).png().toBuffer();
  await storage.put(key,photo,'image/png');
  const attachmentImageId=randomUUID();
  await admin.query(`INSERT INTO "Image" (id,"householdId","uploadedByUserId",type,"storageKey","mimeType","sizeBytes")
    VALUES ($1,$2,$3,'SUPPORT',$4,'image/png',$5)`,[attachmentImageId,household,owner.id,key,photo.length]);
  const receiptId = randomUUID(), receiptKey = 'households/'+household+'/images/'+randomUUID();
  await storage.put(receiptKey,photo,'image/png');
  await admin.query(`INSERT INTO "Image" (id,"householdId","uploadedByUserId",type,"storageKey","mimeType","sizeBytes")
    VALUES ($1,$2,$3,'RECEIPT',$4,'image/png',$5)`,[receiptId,household,owner.id,receiptKey,photo.length]);
  const photoQuery = 'query($id:ID!){image(id:$id){id}}';
  assert.equal((await graphql(photoQuery,{id:receiptId},owner.token,household)).image.id,receiptId);
  await assert.rejects(graphql(photoQuery,{id:receiptId},peer.token,household),/IMAGE_NOT_FOUND/);
  assert.deepEqual((await graphql('{cookbookImages{id}}',{},peer.token,household)).cookbookImages,[]);
  const input={id:randomUUID(),subject:'Support test',category:'KITCHEN',kind:'SUPPORT',message:'Sample',attachmentImageId};
  const query='mutation($i:SubmitSupportRequestInput!){submitSupportRequest(input:$i){id}}';
  const {submitSupportRequest:ticket}=await graphql(query,{i:input},owner.token,household);
  await assert.rejects(graphql(query,{i:{...input,id:randomUUID()}},peer.token,household),/IMAGE_NOT_FOUND/);
  const route='support/requests/'+ticket.id;
  await login(owner,401);
  await admin.query('UPDATE "AdminStaff" SET "mfaRequired"=true WHERE "userId"=$1',[second.id]);
  await login(second,401);
  await admin.query('UPDATE "AdminStaff" SET "mfaRequired"=false WHERE "userId"=$1',[second.id]);
  await api(route,{cookie:'remy_admin_session='+randomBytes(32).toString('hex')},401);
  const forged = new pg.Client({connectionString:staff.href});
  await forged.connect();
  await assert.rejects(forged.query('SELECT "passwordHash" FROM "User" LIMIT 0'),{code:'42501'});
  assert.equal((await forged.query('SELECT 1 FROM remi_staff_credential($1)',[owner.email])).rowCount,0);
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
  await admin.query(`UPDATE "User" SET "firstName"='TestGiven', "lastName"='TestFamily' WHERE id=$1`,[owner.id]);
  const legacyKey='users/'+owner.id+'/avatar/'+randomUUID();
  await storage.put(legacyKey,photo,'image/png');
  await admin.query(`INSERT INTO "UserAvatar" ("userId","storageKey","mimeType","sizeBytes") VALUES ($1,$2,'image/png',$3)`,[owner.id,legacyKey,photo.length]);
  const data=(await graphql('mutation($p:String!){exportMyData(input:{password:$p})}',{p:password},owner.token)).exportMyData;
  assert.equal(JSON.parse(data).profile.firstName,'TestGiven');
  assert(data.includes('Owner response')&&!data.includes('private QA note')&&!data.includes(key));
  await api(route+'/status',m,200,{status:'CLOSED'},'PATCH');
  await assert.rejects(graphql(reply,{id:ticket.id},owner.token,household),/SUPPORT_CLOSED/);
  await admin.query('UPDATE "AdminStaffRole" SET "revokedAt"=now() WHERE "staffUserId"=$1',[agent.id]);
  await api(route,a,403);
  await admin.query('UPDATE "AdminStaff" SET status=$1,"suspendedAt"=now() WHERE "userId"=$2',['SUSPENDED',second.id]);
  await api(route,b,401);
  await admin.query('UPDATE "AdminStaff" SET status=$1,"suspendedAt"=NULL WHERE "userId"=$2',['ACTIVE',second.id]);
  await api(route,b,401);
  const resumed = await login(second);
  await admin.query('UPDATE "AdminStaff" SET "mfaRequired"=true WHERE "userId"=$1',[second.id]);
  await admin.query('UPDATE "AdminStaff" SET "mfaRequired"=false WHERE "userId"=$1',[second.id]);
  await api(route,resumed,401);
  await api('auth/logout',m,204,{},'POST');
  await api(route,m,401);
  await assert.rejects(graphql('mutation{deleteAccount(input:{password:"bad"})}',{},owner.token),/INVALID_PASSWORD/);
  assert(await storage.head(key));
  await graphql('mutation($p:String!){deleteAccount(input:{password:$p})}',{p:password},owner.token);
  assert.equal((await admin.query('SELECT id FROM "SupportMessage" WHERE "requestId"=$1',[ticket.id])).rowCount,0);
  assert.equal((await admin.query('SELECT id FROM "Image" WHERE id=$1',[attachmentImageId])).rowCount,0);
  assert.equal((await admin.query(`SELECT id FROM "User" WHERE id=$1 AND "deletedAt" IS NOT NULL AND "firstName" IS NULL AND "lastName" IS NULL`,[owner.id])).rowCount,1);
  assert.equal((await admin.query(`SELECT 1 FROM "UserAvatar" WHERE "userId"=$1`,[owner.id])).rowCount,0);
  await assert.rejects(graphql(mine,{},owner.token,household));

  // No provider calls. Replace only the verifier in this disposable process.
  const { GOOGLE_ID_TOKEN_VERIFIER } = await import('../dist/modules/identity/domain/ports/google-id-token-verifier.port.js');
  const googleUser = await person();
  const subject = randomUUID();
  await admin.query(`UPDATE "User" SET "passwordHash"=NULL WHERE id=$1`,[googleUser.id]);
  await admin.query(`INSERT INTO "ExternalIdentity"(provider,subject,"userId") VALUES ('google',$1,$2)`,[subject,googleUser.id]);
  const proof = async (who,op) => (await graphql('mutation{'+op+'{challenge nonce}}',{},who.token))[op];
  const deletion = (challenge,idToken) => graphql('mutation($input:DeleteAccountInput!){deleteAccount(input:$input)}',{input:{challenge,idToken}},googleUser.token);
  const valid = await proof(googleUser,'beginGoogleDeletion');
  app.get(GOOGLE_ID_TOKEN_VERIFIER).verify = async (token,nonce) => {
    assert.equal(nonce,valid.nonce);
    return {subject:token==='fixture'?subject:'other',expiresAt:new Date(Date.now()+60000)};
  };
  await assert.rejects(deletion((await proof(googleUser,'beginGoogleExport')).challenge,'fixture'),/INVALID_GOOGLE_CHALLENGE/);
  await assert.rejects(deletion((await proof(peer,'beginGoogleDeletion')).challenge,'fixture'),/INVALID_GOOGLE_CHALLENGE/);
  await assert.rejects(deletion(valid.challenge,'wrong'),/INVALID_CREDENTIALS/);
  assert.equal((await deletion(valid.challenge,'fixture')).deleteAccount,true);
  await assert.rejects(deletion(valid.challenge,'fixture'));
  assert.equal((await admin.query('SELECT 1 FROM "ExternalIdentity" WHERE "userId"=$1',[googleUser.id])).rowCount,0);

  // Only claim private cleanup records. SMTP, push, other jobs remain disabled.
  const { OutboxPoller } = await import('../dist/platform/outbox/outbox.poller.js');
  const { PrismaService } = await import('../dist/platform/db/prisma.service.js');
  const { PrivateCleanup, PRIVATE_CLEANUP } = await import('../dist/modules/identity/application/services/private-cleanup.js');
  const handler = app.get(PrivateCleanup);
  const createWorker = impl => new OutboxPoller(app.get(PrismaService),
    {topics:()=>[PRIVATE_CLEANUP],get:()=>impl},{env:{OUTBOX_MAX_ATTEMPTS:1,OUTBOX_BATCH_SIZE:100}});
  const failed = new PrivateCleanup({delete:async()=>{throw Error(key);}});
  const start = performance.now();
  const count = await createWorker(failed).tick();
  assert(count>=4);
  const event = await admin.query(`SELECT id,"lastError" FROM "OutboxEvent" WHERE topic=$1 AND payload->>'key'=$2 AND "deadLetteredAt" IS NOT NULL`,[PRIVATE_CLEANUP,key]);
  assert.equal(event.rowCount,1);
  assert.equal(event.rows[0].lastError,'Private storage cleanup unavailable');
  assert(await storage.head(key));
  await admin.query(`UPDATE "OutboxEvent" SET "deadLetteredAt"=NULL,"nextAttemptAt"=now(),attempts=0 WHERE topic=$1 AND "deadLetteredAt" IS NOT NULL`,[PRIVATE_CLEANUP]);
  const t = performance.now();
  const counts = await Promise.all([createWorker(handler).tick(), createWorker(handler).tick()]);
  assert.equal(counts[0]+counts[1],count);
  console.log('cleanup rows',count,'failure ms',Math.round(t-start),'recovery ms',Math.round(performance.now()-t));
  assert.equal((await admin.query(`SELECT id FROM "OutboxEvent" WHERE id=$1 AND "processedAt" IS NOT NULL AND payload='{}'::jsonb`,[event.rows[0].id])).rowCount,1);
  assert.equal(await storage.head(receiptKey),null);
  assert.equal(await storage.head(legacyKey),null);
  assert.equal(await storage.head(key),null);
  console.log('PASS authenticated support, assignment, staff notes, status, privacy, export, suspension, revocation and erasure');
} finally {
  await app?.close();
  await admin.query('DROP ROLE IF EXISTS '+role);
  await admin.end();
}
