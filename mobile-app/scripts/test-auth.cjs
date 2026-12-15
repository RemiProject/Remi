const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { createAuthService, authOperations } = require('../src/services/auth-service.ts');
const { createBackendClient, BackendError } = require('../src/services/backend-core.ts');
const tokens = (id) => ({ accessToken: `test-access-${id}`, refreshToken: `test-refresh-${id}`, expiresInSeconds: 120 });
const user = { id: 'test-user', email: 'test@example.invalid', name: 'Test', timezone: 'Africa/Cairo', languageCode: 'en', emailVerifiedAt: null };
function harness(responses, initial = null) {
  let value = initial, clock = 1000000; const net = { offline: false };
  const calls = [];
  const storage = { read: async () => value, write: async v => { value = v; }, clear: async () => { value = null; } };
  const client = createBackendClient('https://api.example.invalid', async (_url, init) => {
    if (net.offline) throw new TypeError('Network request failed');
    if (String(_url).endsWith('/health/live')) return Response.json({ status: 'ok' });
    const body = JSON.parse(init.body);
    calls.push({ ...body, headers: init.headers });
    const next = responses.shift();
    if (next instanceof Error) throw next;
    assert.ok(next, 'unexpected API call');
    return Response.json(next);
  });
  const make = (url = 'https://api.example.invalid') => createAuthService(client, storage, url, () => clock);
  return { auth: make(), make, calls, storage, net, stored: () => value, advance: ms => { clock += ms; } };
}
const login = h => h.auth.login({ email: user.email, password: 'test-password' });

test('all auth documents validate against the actual generated backend schema', () => {
  const { buildSchema, parse, validate } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(fs.readFileSync('../backend/schema.graphql', 'utf8'));
  for (const operation of Object.values(authOperations)) assert.deepEqual(validate(schema, parse(operation)), []);
});

test('successful login persists only tokens and expiry; me uses bearer auth and restores on restart', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { me: user } }]);
  await login(h);
  assert.deepEqual(h.calls[0].variables, { input: { email: user.email, password: 'test-password' } });
  assert.equal(h.calls[0].headers.Authorization, undefined);
  const record = JSON.parse(h.stored());
  assert.equal(record.session.expiresAt, 1120000);
  assert.equal(h.stored().includes('test-password'), false);
  assert.equal(h.stored().includes(user.email), false);
  assert.deepEqual(await h.make().me(), user);
  assert.equal(h.calls[1].headers.Authorization, 'Bearer test-access-1');
});

test('failed login propagates backend code and stores no session', async () => {
  const h = harness([{ errors: [{ message: 'Invalid credentials', extensions: { code: 'INVALID_CREDENTIALS' } }] }]);
  await assert.rejects(login(h), e => e instanceof BackendError && e.codes.includes('INVALID_CREDENTIALS'));
  assert.equal(h.stored(), null);
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('successful password reset clears this device session after server revocation', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { resetPassword: true } }]);
  await login(h);
  await h.auth.resetPassword('test-reset-token', 'Strong123!');
  assert.equal(h.stored(), null);
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('near-expiry concurrent me calls rotate once, persist replacement, and use the new access token', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { refreshAccessToken: tokens(2) } }, { data: { me: user } }, { data: { me: user } }]);
  await login(h);
  h.advance(91000);
  await Promise.all([h.auth.me(), h.auth.me()]);
  assert.equal(h.calls.filter(c => c.query === authOperations.refresh).length, 1);
  assert.deepEqual(h.calls[1].variables, { input: { refreshToken: 'test-refresh-1' } });
  assert.equal(h.calls[1].headers.Authorization, undefined);
  assert.equal(h.calls[2].headers.Authorization, 'Bearer test-access-2');
  assert.equal(JSON.parse(h.stored()).session.refreshToken, 'test-refresh-2');
});

test('explicit concurrent refresh requests share one rotation', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { refreshAccessToken: tokens(2) } }]);
  await login(h);
  await Promise.all([h.auth.refreshAccessToken(), h.auth.refreshAccessToken()]);
  assert.equal(h.calls.length, 2);
});

test('me refreshes and retries once on backend UNAUTHENTICATED', async () => {
  const denied = { errors: [{ message: 'Invalid or expired token', extensions: { code: 'UNAUTHENTICATED' } }] };
  const h = harness([{ data: { login: tokens(1) } }, denied, { data: { refreshAccessToken: tokens(2) } }, { data: { me: user } }]);
  await login(h);
  assert.deepEqual(await h.auth.me(), user);
  assert.equal(h.calls.length, 4);
});

test('invalid or ambiguous refresh fails closed and never retries a consumed token', async () => {
  for (const failure of [new Error('timeout'), { errors: [{ message: 'Invalid refresh', extensions: { code: 'INVALID_REFRESH_TOKEN' } }] }]) {
    const h = harness([{ data: { login: tokens(1) } }, failure]);
    await login(h);
    await assert.rejects(h.auth.refreshAccessToken());
    assert.equal(h.stored(), null);
    await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
    assert.equal(h.calls.length, 2);
  }
});

test('a second me authentication rejection clears the session without a retry loop', async () => {
  const denied = { errors: [{ message: 'Session revoked', extensions: { code: 'UNAUTHENTICATED' } }] };
  const h = harness([{ data: { login: tokens(1) } }, denied, { data: { refreshAccessToken: tokens(2) } }, denied]);
  await login(h);
  await assert.rejects(h.auth.me());
  assert.equal(h.calls.length, 4);
  assert.equal(h.stored(), null);
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('transient me failure preserves a valid session without refreshing', async () => {
  const h = harness([{ data: { login: tokens(1) } }, new Error('offline'), { data: { me: user } }]);
  await login(h);
  await assert.rejects(h.auth.me());
  assert.ok(h.stored());
  assert.deepEqual(await h.auth.me(), user);
  assert.equal(h.calls.some(c => c.query === authOperations.refresh), false);
});

test('refresh removes persisted single-use token before dispatch', async () => {
  let stored = null;
  const storage = { read: async () => stored, write: async value => { stored = value; }, clear: async () => { stored = null; } };
  const client = { graphql: async query => {
    if (query === authOperations.login) return { login: tokens(1) };
    assert.equal(stored, null);
    return { refreshAccessToken: tokens(2) };
  } };
  const auth = createAuthService(client, storage, 'https://api.example.invalid');
  await auth.login({ email: user.email, password: 'test-password' });
  await auth.refreshAccessToken();
  assert.equal(JSON.parse(stored).session.refreshToken, 'test-refresh-2');
});

test('logout uses refresh input and bearer header, then clears persisted session', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { logout: true } }]);
  await login(h);
  await h.auth.logout();
  assert.equal(h.calls[1].query, authOperations.logout);
  assert.equal(h.calls[1].headers.Authorization, 'Bearer test-access-1');
  assert.deepEqual(h.calls[1].variables, { input: { refreshToken: 'test-refresh-1' } });
  assert.equal(h.stored(), null);
  await h.auth.logout(); // no session: no request
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('logout refreshes expired access before guarded revocation', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { refreshAccessToken: tokens(2) } }, { data: { logout: true } }]);
  await login(h);
  h.advance(121000);
  await h.auth.logout();
  assert.equal(h.calls[2].headers.Authorization, 'Bearer test-access-2');
  assert.deepEqual(h.calls[2].variables, { input: { refreshToken: 'test-refresh-2' } });
  assert.equal(h.stored(), null);
});

test('logout reports server failure but still clears local state', async () => {
  const h = harness([{ data: { login: tokens(1) } }, new Error('offline')]);
  await login(h);
  await assert.rejects(h.auth.logout());
  assert.equal(h.stored(), null);
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('queued logout cannot be undone by an in-flight refresh', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { refreshAccessToken: tokens(2) } }, { data: { logout: true } }]);
  await login(h);
  await Promise.all([h.auth.refreshAccessToken(), h.auth.logout()]);
  assert.equal(h.stored(), null);
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('corrupt storage and a different backend never send stored tokens', async () => {
  const h = harness([], '{invalid');
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
  assert.equal(h.stored(), null);
  const other = harness([{ data: { login: tokens(1) } }]);
  await login(other);
  await assert.rejects(other.make('https://other.example.invalid').me(), { code: 'NO_SESSION' });
  assert.equal(other.calls.length, 1);
});

test('secure storage errors fail login instead of silently persisting elsewhere', async () => {
  const h = harness([{ data: { login: tokens(1) } }]);
  h.storage.write = async () => { throw new Error('native failure'); };
  await assert.rejects(login(h), { code: 'STORAGE' });
  await assert.rejects(h.auth.me(), { code: 'NO_SESSION' });
});

test('deleteAccount sends the password with bearer auth and clears the session only once the server confirms', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { errors: [{ message: 'That password is not right.', extensions: { code: 'INVALID_PASSWORD', status: 403 } }] }, { data: { deleteAccount: true } }]);
  await login(h);
  await assert.rejects(h.auth.deleteAccount({ password: 'wrong' }), { codes: ['INVALID_PASSWORD'] });
  assert.ok(h.stored(), 'a refused deletion keeps the person signed in');
  await h.auth.deleteAccount({ password: 'test-password' });
  assert.equal(h.calls[2].query, authOperations.deleteAccount);
  assert.equal(h.calls[2].headers.Authorization, 'Bearer test-access-1');
  assert.deepEqual(h.calls[2].variables, { input: { password: 'test-password' } });
  assert.equal(h.stored(), null);
});

test('offline, Remi opens with the account the server last confirmed and keeps the session', async () => {
  const h = harness([{ data: { login: tokens(1) } }, { data: { me: user } }]);
  await login(h);
  assert.deepEqual(await h.auth.me(), user);
  h.net.offline = true;
  const restarted = h.make(); // a cold start reads the saved record
  assert.deepEqual(await restarted.me(), user);
  h.advance(10 * 60 * 1000); // the access token has expired: refreshing must wait for a connection
  assert.deepEqual(await restarted.me(), user);
  assert.equal(JSON.parse(h.stored()).session.refreshToken, 'test-refresh-1', 'the single-use refresh token was not spent');
});

test('without a saved account, an unreachable server is still an error, not a sign-in', async () => {
  const h = harness([{ data: { login: tokens(1) } }]);
  await login(h);
  h.net.offline = true;
  await assert.rejects(h.make().me(), { name: 'BackendError' });
});

test('Google-only deletion sends only the unchanged challenge and fresh ID token, and a rejected proof keeps the session', async () => {
  const h = harness([{ data: { login: tokens(1) } },
    { errors: [{ message: 'Start again.', extensions: { code: 'INVALID_GOOGLE_CHALLENGE', status: 401 } }] },
    { data: { deleteAccount: true } }]);
  await login(h);
  await assert.rejects(h.auth.deleteAccount({ challenge: 'test-challenge-1', idToken: 'test-id-token-1' }), { codes: ['INVALID_GOOGLE_CHALLENGE'] });
  assert.ok(h.stored(), 'a refused Google proof keeps the person signed in');
  assert.equal(h.calls.length, 2, 'no silent retry after a refused proof');
  await h.auth.deleteAccount({ challenge: 'test-challenge-2', idToken: 'test-id-token-2' });
  assert.deepEqual(h.calls[2].variables, { input: { challenge: 'test-challenge-2', idToken: 'test-id-token-2' } }, 'no password field is invented');
  assert.equal(h.stored(), null);
  assert.doesNotMatch(JSON.stringify(h.calls.map(call => call.headers)), /test-id-token/, 'the proof never travels as a header');
});

test('deletion documents validate against the published Phase 0 account-deletion contract', () => {
  const { buildSchema, parse, validate } = require('../../backend/node_modules/graphql');
  const { beginGoogleDeletionOperation } = loadAccountOperations();
  let sdl = fs.readFileSync('../backend/schema.graphql', 'utf8');
  // Until the backend track's schema is integrated, apply exactly the delta its API_CONTRACT_HANDOVER publishes.
  if (!/beginGoogleDeletion/.test(sdl)) sdl = sdl.replace(/input DeleteAccountInput \{[\s\S]*?\n\}/, 'input DeleteAccountInput { password: String challenge: String idToken: String }')
    + '\nextend type Mutation { beginGoogleDeletion: GoogleLoginChallenge! }\n';
  const schema = buildSchema(sdl);
  for (const operation of [authOperations.deleteAccount, beginGoogleDeletionOperation]) assert.deepEqual(validate(schema, parse(operation)), []);
});

test('deletion errors map to localized keys, including an older server without Google deletion', () => {
  const { deletionErrorKey } = require('../src/services/auth-validation.ts');
  const messages = require('../src/i18n/auth.ts').authMessages;
  const cases = [[new BackendError('x', undefined, ['GRAPHQL_VALIDATION_FAILED']), 'deleteGoogleUnavailable'], [new BackendError('x', undefined, ['INVALID_GOOGLE_CHALLENGE']), 'deleteGoogleRestart'],
    [new BackendError('x', undefined, ['INVALID_PASSWORD']), 'deletePassword'], [new Error('Google sign-in unavailable'), 'deleteGoogleUnavailable']];
  for (const [error, key] of cases) {
    assert.equal(deletionErrorKey(error), key);
    for (const language of ['en', 'ar']) assert.ok(messages[language][key], `${language}.${key}`);
  }
  assert.ok(messages.ar.deleteGoogleCancelled && messages.en.deleteGoogleCancelled);
});

function loadAccountOperations() {
  // account-service imports app aliases; read only the exported operation string.
  const source = fs.readFileSync('src/services/account-service.ts', 'utf8');
  return { beginGoogleDeletionOperation: source.match(/beginGoogleDeletionOperation = '([^']+)'/)[1] };
}

test('a lost deletion response checks the session before offering another destructive confirmation', async () => {
  const { AuthStore } = require('../src/repositories/auth-store.ts');
  const lost = new BackendError('Backend request failed.');
  const make = me => new AuthStore(() => ({ deleteAccount: async () => { throw lost; }, me, login: async () => {}, logout: async () => {} }));
  // The server finished the deletion before the response was lost: the session is gone, so the account is treated as deleted.
  const gone = make(async () => { throw new BackendError('Unauthenticated', 401, ['UNAUTHENTICATED']); });
  assert.equal(await gone.deleteAccount({ password: 'test-password' }), null);
  assert.equal(gone.getSnapshot().user, null);
  // Still signed in (or offline with the cached account): report the connection problem and keep the account.
  const kept = make(async () => user);
  assert.equal(await kept.deleteAccount({ password: 'test-password' }), 'connectionError');
  for (const code of ['INVALID_GOOGLE_CREDENTIAL', 'GOOGLE_CREDENTIAL_USED', 'INVALID_GOOGLE_CHALLENGE']) {
    const store = new AuthStore(() => ({ deleteAccount: async () => { throw new BackendError('x', 401, [code]); }, me: async () => assert.fail('a refused proof needs no session check') }));
    assert.equal(await store.deleteAccount({ challenge: 'test-challenge', idToken: 'test-id-token' }), 'deleteGoogleRestart', code);
  }
});

test('a Google proof for a different linked account says so instead of blaming an email or password', async () => {
  const { AuthStore } = require('../src/repositories/auth-store.ts');
  const messages = require('../src/i18n/auth.ts').authMessages;
  const refused = () => new AuthStore(() => ({ deleteAccount: async () => { throw new BackendError('x', 401, ['INVALID_CREDENTIALS']); }, me: async () => user }));
  assert.equal(await refused().deleteAccount({ challenge: 'test-challenge', idToken: 'test-id-token' }), 'deleteGoogleWrongAccount');
  assert.equal(await refused().deleteAccount({ password: 'test-password' }), 'credentials');
  for (const language of ['en', 'ar']) assert.ok(messages[language].deleteGoogleWrongAccount);
});

test('offline logout journals only a digest, survives restart and cannot replay another session', async () => {
  const { revocationJournal } = require('../src/services/revocation-journal.ts');
  const mem = new Map();
  const h = harness([{data:{login:tokens(1)}},{data:{login:tokens(2)}},{data:{revokeOfflineSession:true}}]);
  h.storage.revocations = revocationJournal(async k=>mem.get(k),async(k,v)=>{mem.set(k,v)});
  await login(h);
  const stale=h.stored();
  h.net.offline=true;
  await assert.rejects(h.auth.logout());
  assert.equal(h.stored(),null);
  assert.doesNotMatch([...mem.values()].join(''), /test-refresh|test-access/);
  await h.storage.write(stale);
  const restored=h.make();
  await assert.rejects(restored.me());
  h.net.offline=false;
  await restored.login({identifier:'next',password:'fixture'});
  await restored.retryRevocations();
  assert.equal(h.calls.at(-1).variables.proof,require('crypto').createHash('sha256').update(tokens(1).refreshToken).digest('hex'));
  assert.match(h.stored(),/test-refresh-2/);
  assert.deepEqual([...mem.values()],['[]']);
});

test('receipt journal restores exact input across restart and rejects cross-scope or modified retries',async()=>{
  const {receiptJournal}=require('../src/services/receipt-journal.ts');
  const m=new Map(), store={read:async k=>m.get(k),save:async(k,v)=>m.set(k,v),remove:async k=>m.delete(k)};
  const a=()=>receiptJournal(store,'api','a');
  const input={idempotencyKey:'key1',items:[{foodId:'food',amount:'2',unit:'GRAM',storageLocation:'FRIDGE'}]};
  await a().stage('home',input);
  assert.deepEqual(await a().read(),{household:'home',input});
  assert.equal(await receiptJournal(store,'api','b').read(),null);
  assert.equal(await receiptJournal(store,'other','a').read(),null);
  await assert.rejects(a().stage('other',input));
  await assert.rejects(a().stage('home',{...input,idempotencyKey:'key2'}));
  await a().stage('home',input);
  await a().finish('unrelated');
  assert.ok(await a().read());
  await a().finish('key1');
  assert.equal(await a().read(),null);
});

test('experimental widget registration and snapshot writes are disabled',()=>{
  assert.ok(!JSON.stringify(require('../app.json').expo.plugins).includes('expo-widgets'));
  assert.doesNotMatch(fs.readFileSync('src/services/remi-widget.ts','utf8'),/updateSnapshot/);
});
