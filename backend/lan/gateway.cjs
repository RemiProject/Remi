// Optional paired Android gateway. No general proxy, static file server or public listener.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const { advertise } = require('./mdns.cjs');

function network(ip) {
  if (!net.isIPv4(ip) || !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip)) throw Error('Private IPv4 required');
  return ip.slice(0, ip.lastIndexOf('.'));
}

function validate({ address, phone, name, bucket }) {
  if (network(address) !== network(phone) || address === phone ||
      !/^remi-[0-9a-f]{12}\.local$/.test(name) || !bucket || !/^[a-z0-9-]{3,63}$/.test(bucket))
    throw Error('Invalid pairing');
}

function route(req, pair) {
  const { method, url, headers, socket } = req;
  if (socket.remoteAddress !== pair.phone || headers.host !== pair.name + ':38443' || headers.origin ||
      headers['x-http-method-override'] || headers.upgrade) return;
  if (method === 'GET' && url === '/health/live') return 'live';
  if (method === 'POST' && url === '/graphql' && /^application\/json(?:;|$)/i.test(headers['content-type'])) return 'graphql';
  if (method === 'PUT' && url === '/account/avatar' && headers.authorization) return 'avatar';
  if (method !== 'GET' && method !== 'PUT') return;
  const [key, query] = url.split('?');
  if (!key.startsWith('/' + pair.bucket + '/') ||
      !/^\/[a-z0-9-]+\/households\/[a-zA-Z0-9-]+\/images\/[a-zA-Z0-9-]+$/.test(key)) return;
  // Object storage checks the original SigV4 method, path, signed headers and expiry.
  const params = new URLSearchParams(query);
  if (params.get('X-Amz-Algorithm') === 'AWS4-HMAC-SHA256' &&
      /^[a-f0-9]{64}$/.test(params.get('X-Amz-Signature'))) return 'media';
}

function serve(dir) {
  const read = file => fs.readFileSync(path.join(dir, file));
  const pair = JSON.parse(read('pair.json'));
  validate(pair);
  const server = https.createServer({
    key: read('server.key'), cert: read('server.pem'), minVersion: 'TLSv1.2',
    requestTimeout: 60000, headersTimeout: 10000,
  }, (req, res) => {
    const kind = route(req, pair);
    if (!kind) return res.writeHead(403).end();
    const start = Date.now();
    res.once('finish', () => console.log(new Date().toISOString(), kind, res.statusCode, Date.now() - start));
    const media = kind === 'media';
    const headers = { host: req.headers.host };
    for (const h of ['content-type', 'content-length', 'accept', ...(media ? ['range'] : ['authorization', 'x-household-id'])]) {
      if (req.headers[h] !== undefined) headers[h] = req.headers[h];
    }
    const upstream = http.request({
      host: '127.0.0.1', port: media ? 8333 : 3001, method: req.method, path: req.url, headers,
    }, response => {
      const out = { 'cache-control': 'no-store' };
      for (const h of ['content-type', 'content-length', 'content-range', 'retry-after', 'etag']) {
        if (response.headers[h] !== undefined) out[h] = response.headers[h];
      }
      res.writeHead(response.statusCode, out);
      response.on('error', () => res.destroy()).pipe(res);
    });
    upstream.setTimeout(60000, () => upstream.destroy());
    upstream.on('error', () => res.headersSent ? res.destroy() : res.writeHead(502).end());
    res.on('close', () => { if (!res.writableFinished) upstream.destroy(); });
    req.pipe(upstream);
  });
  server.maxConnections = 32;
  server.listen(38443, pair.address, () => advertise(pair));
}
if (require.main === module) serve(process.argv[2]);
module.exports = { validate, route };
