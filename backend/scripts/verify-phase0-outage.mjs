// Isolate the fault to the test process. Never stop the host database or Docker.
import assert from 'node:assert/strict';
import { createServer, connect } from 'node:net';
import { NestFactory } from '@nestjs/core';

const db = new URL(process.env.DATABASE_URL_TEST);
assert.ok(['127.0.0.1:55481/p0fresh','127.0.0.1:55481/r0fresh'].includes(db.host + db.pathname));
assert.equal(process.env.NODE_ENV, 'test');
assert.equal(process.env.RUN_BACKGROUND_JOBS, 'false');
assert.equal(process.env.ENABLE_OUTBOX_POLLER, 'false');
assert.equal(process.env.S3_ENDPOINT,'http://127.0.0.1:58381');
assert.equal(process.env.S3_BUCKET,'phase0-b497');
const clients = new Set();
let connected = true;
const proxy = createServer(socket => {
  if (!connected) return socket.destroy();
  const server = connect(55481,'127.0.0.1');
  clients.add(socket);
  socket.on('close',()=>{ clients.delete(socket); server.destroy(); });
  server.on('close',()=>socket.destroy());
  socket.on('error',()=>socket.destroy());
  server.on('error',()=>server.destroy());
  socket.pipe(server).pipe(socket);
});
await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve));
db.port=String(proxy.address().port);
db.searchParams.set('options','-c role=kitchen_runtime');
Object.assign(process.env,{DATABASE_URL:db.href,LOG_LEVEL:'silent',GRAPHQL_EMIT_SCHEMA:'false',ADMIN_DATABASE_URL:''});
let app;
try {
  const {AppModule}=await import('../dist/app.module.js');
  app=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
  await app.listen(3101,'127.0.0.1');
  const check=async path=>(await fetch('http://127.0.0.1:3101/health/'+path,{signal:AbortSignal.timeout(6000)})).status;
  assert.equal(await check('ready'),200);
  assert.equal(await check('metrics'),404);
  connected=false;
  for (const client of clients) client.destroy();
  await new Promise(resolve=>setTimeout(resolve,150));
  assert.equal(await check('ready'),503);
  assert.equal(await check('live'),200);
  const start=performance.now();
  connected=true;
  assert.equal(await check('ready'),200);
  console.log('PASS database link outage, liveness 200, readiness 200/503/200, metrics disabled. Recovery ms', Math.round(performance.now()-start));
} finally {
  await app?.close();
  proxy.close();
  for (const client of clients) client.destroy();
}
