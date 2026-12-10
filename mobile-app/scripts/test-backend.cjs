const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { BackendError, resolveBackendUrl, createBackendClient } = require('../src/services/backend-core.ts');

test('development URL selection and explicit production configuration', () => {
  const base = { development: true, platform: 'android' };
  for (const options of [base, { ...base, hostUri: '192.168.1.4:8081' }, { ...base, platform: 'web', webHostname: 'localhost' }, { ...base, platform: 'ios' }]) {
    assert.throws(() => resolveBackendUrl(options), /EXPO_PUBLIC_API_URL/);
    assert.equal(resolveBackendUrl({ ...options, explicitUrl: 'http://192.168.1.4:3001/' }), 'http://192.168.1.4:3001');
  }
  assert.equal(resolveBackendUrl({ ...base, explicitUrl: 'https://api.example.com/' }), 'https://api.example.com');
  assert.throws(() => resolveBackendUrl({ ...base, development: false }), /EXPO_PUBLIC_API_URL/);
  assert.throws(() => resolveBackendUrl({ ...base, hostUri: 'abc.exp.direct:80' }), /EXPO_PUBLIC_API_URL/);
  assert.throws(() => resolveBackendUrl({ ...base, explicitUrl: 'https://user:secret@example.com' }), /credentials/);
});

test('GraphQL passes variables and auth/household headers without cookies', async () => {
  const client = createBackendClient('http://localhost:3000', async (url, init) => {
    assert.equal(url, 'http://localhost:3000/graphql');
    assert.equal(init.headers.Authorization, 'Bearer test-token');
    assert.equal(init.headers['x-household-id'], 'test-household');
    assert.deepEqual(JSON.parse(init.body).variables, { first: 1 });
    return Response.json({ data: { result: true } });
  });
  assert.deepEqual(await client.graphql('query Example { __typename }', { first: 1 }, {
    accessToken: 'test-token', householdId: 'test-household',
  }), { result: true });
});

test('GraphQL errors, invalid responses, HTTP failures, and network failures reject', async () => {
  for (const response of [Response.json({ errors: [{ message: 'Missing bearer token', extensions: { code: 'UNAUTHENTICATED' } }] }),
    Response.json({}), new Response('', { status: 503 })]) {
    await assert.rejects(createBackendClient('http://localhost:3000', async () => response).graphql('{ me { id } }'));
  }
  await assert.rejects(createBackendClient('http://localhost:3000', async () => { throw new Error('offline'); }).checkConnection(), /request failed/);
});

test('the first GraphQL error keeps its reason and missing fields, without changing codes, status or foodId', async () => {
  const notOffered = { message: 'This eating plan is not available.', extensions: { code: 'EATING_PLAN_NOT_OFFERED', status: 422, reason: 'ADULT_CONFIRMATION_REQUIRED' } };
  const manual = { message: 'Enter targets for this plan yourself.', extensions: { code: 'EATING_PLAN_MANUAL_REQUIRED', status: 422, reason: 'MISSING_FIELDS', missing: ['heightCm', 'sex'] } };
  const fail = (errors, init) => createBackendClient('http://localhost:3000', async () => Response.json({ errors }, init)).graphql('{ me { id } }');
  await assert.rejects(fail([notOffered]), (error) => {
    assert.deepEqual(error.codes, ['EATING_PLAN_NOT_OFFERED']);
    assert.deepEqual(error.details, { reason: 'ADULT_CONFIRMATION_REQUIRED' });
    return true;
  });
  await assert.rejects(fail([manual, notOffered]), (error) => {
    assert.deepEqual(error.codes, ['EATING_PLAN_MANUAL_REQUIRED', 'EATING_PLAN_NOT_OFFERED']);
    assert.deepEqual(error.details, { reason: 'MISSING_FIELDS', missing: ['heightCm', 'sex'] });
    assert.equal(error.foodId, undefined);
    return true;
  });
  // Non-2xx responses keep them too, alongside the HTTP status.
  await assert.rejects(fail([manual], { status: 400 }), (error) => {
    assert.equal(error.status, 400);
    assert.deepEqual(error.details, { reason: 'MISSING_FIELDS', missing: ['heightCm', 'sex'] });
    return true;
  });
  const foodError = { message: 'Unknown food', extensions: { code: 'NOT_FOUND', foodId: 'food-1' } };
  await assert.rejects(fail([foodError]), (error) => { assert.equal(error.foodId, 'food-1'); assert.deepEqual(error.details, { foodId: 'food-1' }); return true; });
  // Callers that build the error themselves still get empty details.
  assert.deepEqual(new BackendError('x', 503).details, {});
});

test('live backend: health, database-backed catalog, auth guard, and Expo web CORS', { skip: !process.env.REMY_TEST_API_URL }, async () => {
  const url = process.env.REMY_TEST_API_URL;
  const client = createBackendClient(url);
  const result = await client.checkConnection();
  assert.equal(result.__typename, 'Query');
  await assert.rejects(client.graphql('{ me { id } }'), /bearer token/i);
  const response = await fetch(`${url}/graphql`, { method: 'OPTIONS', headers: {
    Origin: 'http://localhost:8081', 'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type,authorization,x-household-id',
  } });
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:8081');
});
