const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validate, route } = require('./gateway.cjs');
const { answer } = require('./mdns.cjs');

const pair = { address: '192.168.20.2', phone: '192.168.20.3', name: 'remi-012345abcdef.local', bucket: 'test-media' };
const headers = { host: pair.name + ':38443', 'content-type': 'application/json; charset=utf-8' };
const post = { headers, socket: { remoteAddress: pair.phone }, method: 'POST', url: '/graphql' };

test('only a paired private peer can access app routes', () => {
  validate(pair);
  for (const address of ['0.0.0.0', '8.8.8.8', '192.168.21.3', pair.phone]) {
    assert.throws(() => validate({ ...pair, address }));
  }
  assert.equal(route(post, pair), 'graphql');
  for (const change of [{ headers: { ...headers, host: 'other' } }, { socket: { remoteAddress: pair.address } },
    { headers: { ...headers, origin: 'https://example.com' } }, { method: 'GET' }, { url: '/admin' },
    { url: '/graphql/../admin' }, { url: 'http://localhost:5433' }, { url: '/health/ready' }]) {
    assert.equal(route({ ...post, ...change }, pair), undefined);
  }
});

test('media is limited to presigned object operations in the configured bucket', () => {
  const key = '/test-media/households/a/images/b';
  const query = '?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=' + 'a'.repeat(64);
  const get = url => route({ ...post, method: 'GET', url }, pair);
  assert.equal(get(key + query), 'media');
  for (const url of [key, key + '?X-Amz-Signature=bad', key.replace('test-media', 'another') + query,
    key + '/..' + query, '/test-media/' + query]) assert.equal(get(url), undefined);
});

test('discovery only answers the paired name and returns the configured IPv4', () => {
  const q = Buffer.concat([Buffer.from([1,2,0,0,0,1,0,0,0,0,0,0,17]), Buffer.from(pair.name.slice(0,17)),
    Buffer.from('\x05local\0\0\x01\x80\x01', 'latin1')]);
  const r = answer(q, 5353, pair.name, pair.address);
  assert.equal(r.unicast, true);
  assert.equal(r.body.subarray(-4).join('.'), pair.address);
  assert.equal(answer(q, 5353, 'other.local', pair.address), undefined);
  assert.equal(answer(q.subarray(0, 5), 5353, pair.name, pair.address), undefined);
  assert.equal(answer(q, 50000, pair.name, pair.address).body.readUInt16BE(), 258);
});
