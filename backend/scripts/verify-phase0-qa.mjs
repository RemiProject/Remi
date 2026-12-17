// Disposable local QA only. No external providers, real accounts or background workers.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import pg from 'pg';
import { buildSchema, validateSchema } from 'graphql';
import { readFileSync } from 'node:fs';

const target = new URL(process.env.DATABASE_URL_TEST);
assert.ok(['127.0.0.1:55481/p0fresh','127.0.0.1:55481/r0fresh'].includes(target.host + target.pathname));
assert.equal(process.env.NODE_ENV, 'test');
assert.equal(process.env.S3_ENDPOINT, 'http://127.0.0.1:58381');
assert.equal(process.env.S3_BUCKET, 'phase0-b497');
assert.equal(process.env.RUN_BACKGROUND_JOBS, 'false');
assert.equal(process.env.ENABLE_OUTBOX_POLLER, 'false');
assert.equal(process.env.DATABASE_URL_MIGRATOR, target.href);
const db = new pg.Client({connectionString: target.href});
target.searchParams.set('options','-c role=kitchen_runtime');
Object.assign(process.env, {
  DATABASE_URL:target.href, GRAPHQL_EMIT_SCHEMA:'true', LOG_LEVEL:'silent', THROTTLE_LIMIT:'500',
  THROTTLE_AUTH_LIMIT:'200', EMAIL_VERIFICATION_REQUIRED:'false', ADMIN_DATABASE_URL:'',
});
const {AppModule} = await import('../dist/app.module.js');
const base='http://127.0.0.1:3101';
async function start() {
  const server=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
  server.useGlobalPipes(new ValidationPipe({ whitelist:true,forbidNonWhitelisted:true,transform:true }));
  await server.listen(3101,'127.0.0.1');
  return server;
}
const stats=values=>{
  values.sort((a,b)=>a-b);
  return Object.fromEntries([50,95,99].map(n=>['p'+n,Number(values[Math.ceil(values.length*n/100)-1].toFixed(2))]));
};
async function sample(n,parallel,fn){
  const times=[];
  let errors=0;
  const clock=performance.now();
  for(let i=0;i<n;i+=parallel) await Promise.all(Array.from({length:parallel},async()=>{
    const start=performance.now();
    try{await fn();}catch{errors++;}
    times.push(performance.now()-start);
  }));
  return {n,parallel,errors,elapsedMs:Math.round(performance.now()-clock),...stats(times)};
}
async function foods(){
  const res=await fetch(base+'/graphql',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({query:'{ foods(first:10){nodes{id name suggestedStorage}} }'}),signal:AbortSignal.timeout(8000)});
  const json=await res.json();
  assert.ok(json.data.foods.nodes.every(x=>x.suggestedStorage));
  assert.equal(json.data?.foods?.nodes?.length,10);
}
await db.connect();
let app;
try{
  app=await start();
  assert.equal(validateSchema(buildSchema(readFileSync('schema.graphql','utf8'))).length,0);
  const child=spawn(process.execPath,['scripts/verify-personal-recipes.mjs'],{stdio:'inherit',env:{...process.env,REMI_PHASE0_RECEIPTS:'true',REMI_API_URL:base+'/graphql'}});
  assert.equal((await once(child,'exit'))[0],0);
  await foods();
  const { ReceiptService } = await import('../dist/modules/receipts/application/receipt.service.js');
  const service=app.get(ReceiptService);
  const {rows:[member]}=await db.query(`SELECT "userId","householdId" FROM "HouseholdMember" WHERE "leftAt" IS NULL LIMIT 1`);
  const {rows:[food]}=await db.query(`SELECT id FROM "Food" WHERE name='tomato'`);
  const item={foodId:food.id,amount:'2',unit:'GRAM',storageLocation:'FRIDGE'};
  const idempotencyKey=crypto.randomUUID();
  const receive=items=>service.receive(member.householdId,member.userId,{items,idempotencyKey});
  await assert.rejects(receive([item,{...item,foodId:crypto.randomUUID()}]));
  const responses=await Promise.all([receive([item]),receive([item])]);
  assert.equal(responses.filter(r=>r.added===1).length,1);
  assert.equal(responses.filter(r=>r.replayed).length,1);
  await assert.rejects(receive([{...item,storageLocation:'FREEZER'}]),{code:'IDEMPOTENCY_KEY_REUSED'});
  await assert.rejects(receive([{...item,amount:'3'}]),{code:'IDEMPOTENCY_KEY_REUSED'});
  await assert.rejects(receive([item,item]),{code:'IDEMPOTENCY_KEY_REUSED'});
  await assert.rejects(service.receive(member.householdId,member.userId,{items:[item],idempotencyKey:' '}),{code:'INVALID_IDEMPOTENCY_KEY'});
  console.log('PASS receipt rollback, concurrent replay and changed line count');
  const usage=process.cpuUsage();
  const rssStart=process.memoryUsage().rss;
  const api=await sample(200,8,foods);
  const cpu=process.cpuUsage(usage);
  const rssEnd=process.memoryUsage().rss;
  const sql=await sample(120,1,()=>db.query('SELECT id,name FROM "Food" WHERE "archivedAt" IS NULL ORDER BY name LIMIT 10'));
  const counts=(await db.query(`SELECT count(*)::int connections,
    current_setting('max_connections')::int capacity FROM pg_stat_activity WHERE datname=current_database()`)).rows[0];
  await app.close();
  await assert.rejects(foods());
  app=await start();
  await foods();
  console.log(JSON.stringify({cpuModel:os.cpus()[0].model,logical:os.cpus().length,ram:os.totalmem(),api,sql,counts,cpu,rssStart,rssEnd,restart:true}));
  assert.equal(api.errors+sql.errors,0);
}finally{await app?.close();await db.end();}
