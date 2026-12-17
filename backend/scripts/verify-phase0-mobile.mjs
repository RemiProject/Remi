// Local QA only. Use the isolated service while running the previously gated mobile tests.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
const db=new URL(process.env.DATABASE_URL_TEST);
assert.equal(db.host + db.pathname,'127.0.0.1:55481/r0fresh');
assert.equal(process.env.NODE_ENV,'test');
assert.equal(process.env.S3_ENDPOINT,'http://127.0.0.1:58381');
db.searchParams.set('options','-c role=kitchen_runtime');
Object.assign(process.env,{DATABASE_URL:db.href,ENABLE_OUTBOX_POLLER:'false',RUN_BACKGROUND_JOBS:'false',
  GRAPHQL_EMIT_SCHEMA:'false',ADMIN_DATABASE_URL:'',LOG_LEVEL:'silent'});
const { AppModule }=await import('../dist/app.module.js');
const app=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
try {
  app.enableCors({origin:['http://localhost:8081'],credentials:true});
  app.useGlobalPipes(new ValidationPipe({ whitelist:true,forbidNonWhitelisted:true,transform:true }));
  await app.listen(3101,'127.0.0.1');
  if (process.argv.includes('--serve')) {
    console.log('Isolated QA API listening on loopback 3101');
    await once(process,'SIGINT');
  } else {
    const env={...process.env,REMY_TEST_API_URL:'http://127.0.0.1:3101'};
    for(const k of Object.keys(env))if(/DATABASE|JWT|SECRET|KEYRING|S3_/.test(k))delete env[k];
    const child=spawn(process.execPath,['--test','--test-concurrency=3','scripts/test-*.cjs'],{cwd:'../mobile-app',stdio:'inherit',env});
    assert.equal((await once(child,'exit'))[0],0);
  }
}finally{await app.close()}
