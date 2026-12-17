// Local QA only. Use the isolated service while running the previously gated mobile tests.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
const live=process.argv.includes('--live-fcm');
if(live){
  assert.ok(process.argv.includes('--serve'));
  const {readFileSync}=await import('node:fs');
  const {createPrivateKey}=await import('node:crypto');
  const key=JSON.parse(readFileSync('D:/Remi-QA/fcm-service-account.json','utf8'));
  if(key.type!=='service_account'||key.project_id!=='remi-qa'||key.client_email!=='remi-qa-notifications@remi-qa.iam.gserviceaccount.com'
    ||createPrivateKey(key.private_key).asymmetricKeyType!=='rsa') throw Error('Unexpected QA sender configuration');
  for(const name of Object.keys(process.env)) if(/^(SMTP_|APNS_|FCM_|GOOGLE_|OPENAI_|MAIL_)/.test(name)) delete process.env[name];
  Object.assign(process.env,{FCM_PROJECT_ID:key.project_id,FCM_CLIENT_EMAIL:key.client_email,FCM_PRIVATE_KEY:key.private_key});
}
const db=new URL(process.env.DATABASE_URL_TEST);
assert.equal(db.host + db.pathname,live?'127.0.0.1:55481/r2live':'127.0.0.1:55481/r2test');
assert.equal(process.env.NODE_ENV,'test');
assert.equal(process.env.S3_ENDPOINT,'http://127.0.0.1:58381');
assert.equal(process.env.S3_BUCKET,live?'remi-r2-live':'remi-r2-qa');
assert.equal(process.env.DATABASE_URL_MIGRATOR,db.href);
db.searchParams.set('options','-c role=kitchen_runtime');
Object.assign(process.env,{DATABASE_URL:db.href,ENABLE_OUTBOX_POLLER:live?'true':'false',RUN_BACKGROUND_JOBS:live?'true':'false',
  EMAIL_VERIFICATION_REQUIRED:'false',GRAPHQL_EMIT_SCHEMA:'true',THROTTLE_LIMIT:'500',THROTTLE_AUTH_LIMIT:'200',ADMIN_DATABASE_URL:'',LOG_LEVEL:'silent'});
const { AppModule }=await import('../dist/app.module.js');
const app=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
try {
  app.enableCors({origin:['http://localhost:8081'],credentials:true});
  app.useGlobalPipes(new ValidationPipe({ whitelist:true,forbidNonWhitelisted:true,transform:true }));
  await app.listen(3103,'127.0.0.1');
  if (process.argv.includes('--serve')) {
    if(live) console.log('Restricted FCM worker enabled on r2live');
    console.log('Isolated QA API listening on loopback 3103');
    await once(process,'SIGINT');
  } else {
    const env={...process.env,REMY_TEST_API_URL:'http://127.0.0.1:3103'};
    for(const k of Object.keys(env))if(/DATABASE|JWT|SECRET|KEYRING|S3_/.test(k))delete env[k];
    const child=spawn(process.execPath,['--test','--test-concurrency=3','scripts/test-*.cjs'],{cwd:'../mobile-app',stdio:'inherit',env});
    assert.equal((await once(child,'exit'))[0],0);
  }
}finally{await app.close()}
