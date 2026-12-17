import pg from 'pg';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const url=new URL(process.env.DATABASE_URL_TEST);
assert.equal(url.host+url.pathname,'127.0.0.1:55481/r1fresh');
assert.equal(process.env.NODE_ENV,'test');
const db=new pg.Client({connectionString:url.href});
await db.connect();
async function gql(query,variables={},token){
 const res=await fetch('http://127.0.0.1:3102/graphql',{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify({query,variables})});
 const json=await res.json();
 if(json.errors) throw Error(json.errors.map(e=>e.message).join(',').slice(0,180));
 return json.data;
}
const password=process.env.R1_PASS || 'Aa7!'+randomBytes(18).toString('hex');
const suffix=process.env.R1_USER || randomBytes(5).toString('hex');
async function login(identifier){
 return (await gql('mutation($i:LoginInput!){login(input:$i){accessToken}}',{i:{identifier,password}})).login.accessToken;
}
async function account(key){
 const username='notify'+key+suffix;
 const {register:{userId}}=await gql('mutation($input:RegisterInput!){register(input:$input){userId}}',{input:{email:username+'@example.invalid',username,name:'QA Remi',phoneNumber:'+201012345678',password,languageCode:'en',timezone:'Africa/Cairo'}});
 await db.query('UPDATE "User" SET "emailVerifiedAt"=now() WHERE id=$1',[userId]);
 const token=await login(username);
 const {createHousehold:home}=await gql('mutation{createHousehold(input:{name:"QA Kitchen",timezone:"Africa/Cairo"})}',{},token);
 return {userId,home,token,username};
}
const page='query($after:String){notifications(first:2,after:$after){nodes{id type readAt} pageInfo{endCursor hasNextPage}} notificationBadge{unreadCount}}';
try{
 const a=await account('a'), b=await account('b'), second=await login(a.username);
 const settings={"zone":"Africa/Cairo","expiry":true,"household":true,"lowPieces":2,"meals":false,"breakfast":"08:00","lunch":"13:00","dinner":"18:00","snack":"16:00","other":"12:00","water":false,"waterStart":"09:00","waterEnd":"20:00","intervalMinutes":120,"shopping":false,"shoppingTime":"17:00","quietStart":"22:00","quietEnd":"07:00"};
 await gql('mutation($input:ReminderSettingsInput!){saveReminderSettings(input:$input){zone}}',{input:settings},a.token);
 assert.equal((await gql('{reminderSettings{lowPieces}}',{},second)).reminderSettings.lowPieces,2);
 assert.equal((await gql('{reminderSettings{lowPieces}}',{},b.token)).reminderSettings.lowPieces,0);
 await db.query(`INSERT INTO "InventoryItem"(id,"householdId","foodId",quantity,unit,"estimatedExpiryAt","expiryEstimated")
 SELECT gen_random_uuid(),$1,id,CASE WHEN i=1 THEN 1 ELSE 5 END,'PIECE',now()+CASE WHEN i=3 THEN interval '-2 hours' ELSE interval '1 day' END,i=2
 FROM (SELECT id,row_number() OVER(ORDER BY name) i FROM "Food" WHERE "archivedAt" IS NULL AND "defaultUnit"='PIECE' LIMIT 3) f`,[a.home]);
 await db.query('SELECT notification_expiry_generate(500)');
 const p=await gql(page,{},a.token);
 assert.equal(p.notificationBadge.unreadCount,4);
 const first=p.notifications.nodes[0].id;
 const p2=await gql(page,{after:p.notifications.pageInfo.endCursor},second);
 assert.equal(new Set([...p.notifications.nodes,...p2.notifications.nodes].map(n=>n.id)).size,4);
 assert.equal((await gql(page,{},b.token)).notificationBadge.unreadCount,0);
 const find='query($id:String!){notificationById(id:$id){id}}';
 assert.equal((await gql(find,{id:first},a.token)).notificationById.id,first);
 assert.equal((await gql(find,{id:first},b.token)).notificationById,null);
 await assert.rejects(gql(find,{id:first}));
 const mark='mutation($id:String!){markNotificationRead(id:$id){readAt}}';
 await assert.rejects(gql(mark,{id:first},b.token));
 await gql(mark,{id:first},second);
 assert.equal((await gql(page,{},a.token)).notificationBadge.unreadCount,3);
 assert.equal((await gql('mutation{markAllNotificationsRead}',{},a.token)).markAllNotificationsRead,3);
 assert.equal((await gql(page,{},second)).notificationBadge.unreadCount,0);
 console.log('PASS two sessions, two accounts, settings, pagination, badge, signed-out and peer denial, read and bulk read');
 // Exercise real claims and worker state transitions with a local transport double only.
 const handle='fixture-'+randomBytes(24).toString('hex');
 const reg='mutation($p:String!){registerDevice(platform:ANDROID,pushToken:$p){id}}';
 const {registerDevice:device}=await gql(reg,{p:handle},a.token);
 await assert.rejects(gql(reg,{p:handle},b.token));
 await gql('mutation($input:ReminderSettingsInput!){saveReminderSettings(input:$input){zone}}',{input:{...settings,quietStart:'',quietEnd:''}},a.token);
 await db.query(`INSERT INTO "InventoryItem"(id,"householdId","foodId",quantity,unit,"estimatedExpiryAt") SELECT gen_random_uuid(),$1,id,4,'PIECE',now()+interval '2 days' FROM "Food" WHERE "archivedAt" IS NULL AND "defaultUnit"='PIECE' OFFSET 4 LIMIT 1`,[a.home]);
 url.searchParams.set('options','-c role=kitchen_runtime');
 Object.assign(process.env,{DATABASE_URL:url.href,GRAPHQL_EMIT_SCHEMA:'false',ENABLE_OUTBOX_POLLER:'false',RUN_BACKGROUND_JOBS:'false',LOG_LEVEL:'silent',ADMIN_DATABASE_URL:''});
 const {NestFactory}=await import('@nestjs/core');
 const {AppModule}=await import('../dist/app.module.js');
 const {NotificationDeliveryWorker}=await import('../dist/modules/notifications/application/notification-delivery.worker.js');
 const {PushDeliveryChannel,EmailDeliveryChannel,NotificationProviderUnavailableError}=await import('../dist/modules/notifications/application/delivery-channel.js');
 const attempts=[];
 async function pass(temporary){
   const app=await NestFactory.createApplicationContext(AppModule,{logger:false,abortOnError:false});
   try{
     app.get(EmailDeliveryChannel).send=async()=>{throw new Error('fixture never sends email');};
     app.get(PushDeliveryChannel).send=async row=>{
       if(row.deviceId!==device.id || row.pushToken!==handle) throw new Error('unexpected device');
       attempts.push(row.attempts);
       if(temporary) throw new NotificationProviderUnavailableError('fcm_temporarily_unavailable');
     };
     const worker=app.get(NotificationDeliveryWorker);
     await worker.tick();
   }finally{await app.close();}
 }
 await pass(true);
 const state=async()=>(await db.query('SELECT status,attempts FROM "NotificationDelivery" WHERE "deviceId"=$1',[device.id])).rows;
 assert.deepEqual(await state(),[{status:'PENDING',attempts:1}]);
 await db.query('UPDATE "NotificationDelivery" SET "nextAttemptAt"=now() WHERE "deviceId"=$1',[device.id]);
 await pass(false);
 assert.deepEqual(attempts,[1,2]);
 assert.deepEqual(await state(),[{status:'SENT',attempts:2}]);
 await gql('mutation($id:String!){revokeDevice(id:$id)}',{id:device.id},a.token);
 console.log('PASS actual Nest worker, simulated provider outage, application context restart, retry then simulated acceptance');
 if(process.env.R1_USER){
  await db.query(`INSERT INTO "InventoryItem"(id,"householdId","foodId",quantity,unit,"estimatedExpiryAt") SELECT gen_random_uuid(),$1,id,1,'PIECE',now()+interval '2 days' FROM "Food" WHERE "archivedAt" IS NULL AND "defaultUnit"='PIECE' OFFSET 4 LIMIT 1`,[a.home]);
  await db.query('SELECT notification_expiry_generate(500)');
 }
}finally{await db.end();}
