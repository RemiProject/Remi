const value = process.env.EXPO_PUBLIC_API_URL?.trim();
if (!value) {
  console.error('Bloom startup blocked: set EXPO_PUBLIC_API_URL in ignored mobile-app/.env (example: http://<LAN-IP>:3001).');
  process.exit(1);
}
let url;
try { url = new URL(value); } catch { console.error('Bloom startup blocked: EXPO_PUBLIC_API_URL must be an HTTP(S) URL without /graphql.'); process.exit(1); }
if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' && url.pathname !== '' || url.port === '3000' || url.username || url.password || url.search || url.hash) {
  console.error('Bloom startup blocked: use a clean HTTP(S) Bloom backend base URL on port 3001, never the legacy port-3000 service.');
  process.exit(1);
}
console.log(`Bloom API configured: ${url.origin}`);
