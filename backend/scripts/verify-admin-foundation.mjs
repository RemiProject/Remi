// Integration checks for the Remy Control Center foundation.
// Runs against a live admin API and a DISPOSABLE test database. It refuses any database whose name does not end in "_test".
//
//   DATABASE_URL_TEST=... ADMIN_API_URL=http://localhost:3100 node scripts/verify-admin-foundation.mjs
//
// Creates only uniquely named *.example.test accounts. It never reads or changes customer data outside them.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import pg from 'pg';

const dbUrl = process.env.DATABASE_URL_TEST;
const api = (process.env.ADMIN_API_URL || 'http://localhost:3100').replace(/\/$/, '');
if (!dbUrl) throw new Error('DATABASE_URL_TEST is required.');
const dbName = new URL(dbUrl).pathname.replace(/^\//, '');
if (!dbName.endsWith('_test')) throw new Error(`Refusing to run against "${dbName}": only *_test databases are allowed.`);

const db = new pg.Client({ connectionString: dbUrl });
await db.connect();

const run = randomUUID().slice(0, 8);
const password = `Pw-${randomUUID()}-Aa1!`;
const ref = (await db.query(`SELECT (SELECT "id" FROM "Country" LIMIT 1) AS country,
  (SELECT "id" FROM "Locale" LIMIT 1) AS locale, (SELECT "id" FROM "Language" LIMIT 1) AS language`)).rows[0];
const roleId = async (key) => (await db.query('SELECT "id" FROM "AdminRole" WHERE "key" = $1', [key])).rows[0].id;

async function makeAccount({ label, roles = [], mfaRequired = false, staffStatus = 'ACTIVE' }) {
  const id = randomUUID();
  const email = `admin-${label}-${run}@example.test`;
  await db.query(
    `INSERT INTO "User" ("id","email","passwordHash","name","countryId","localeId","preferredLanguageId","timezone","emailVerifiedAt")
     VALUES ($1,$2,$3,$4,$5,$6,$7,'UTC', now())`,
    [id, email, await argon2.hash(password, { type: argon2.argon2id }), `Test ${label}`, ref.country, ref.locale, ref.language],
  );
  if (roles.length || staffStatus) {
    await db.query(
      `INSERT INTO "AdminStaff" ("userId","status","mfaRequired","suspendedAt") VALUES ($1,$2,$3,$4)`,
      [id, staffStatus, mfaRequired, staffStatus === 'SUSPENDED' ? new Date() : null],
    );
    for (const key of roles) {
      await db.query(`INSERT INTO "AdminStaffRole" ("id","staffUserId","roleId") VALUES ($1,$2,$3)`, [randomUUID(), id, await roleId(key)]);
    }
  }
  return { id, email };
}

async function call(method, path, { cookie, csrf, json, form } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-admin-csrf'] = csrf;
  let body;
  if (json !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (form !== undefined) {
    headers['content-type'] = 'application/x-www-form-urlencoded';
    body = form;
  }
  const res = await fetch(`${api}${path}`, { method, headers, body, redirect: 'manual' });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data, setCookies: res.headers.getSetCookie?.() ?? [], text };
}

const sessionFrom = (setCookies) => {
  const find = (name) => setCookies.find((c) => c.startsWith(`${name}=`));
  const pick = (c) => c.split(';')[0].slice(c.indexOf('=') + 1);
  const s = find('remy_admin_session');
  const c = find('remy_admin_csrf');
  return { cookie: s ? `remy_admin_session=${pick(s)}` : undefined, csrf: c ? pick(c) : undefined, sessionCookieRaw: s };
};

const login = (email, pw = password) => call('POST', '/admin/api/auth/login', { json: { email, password: pw } });
const results = [];
const check = async (name, fn) => {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    results.push({ name, ok: false });
    console.log(`FAIL  ${name}\n      ${err.message.split('\n').slice(0, 4).join('\n      ')}`);
  }
};

// --- Accounts ---
const customer = await makeAccount({ label: 'customer' });
const viewer = await makeAccount({ label: 'viewer', roles: ['viewer'] });
const support = await makeAccount({ label: 'support', roles: ['customer_support', 'viewer'] });
const superAdmin = await makeAccount({ label: 'super', roles: ['super_admin'] });
const mfaPending = await makeAccount({ label: 'mfa', roles: ['super_admin'], mfaRequired: true });
const suspended = await makeAccount({ label: 'suspended', roles: ['viewer'], staffStatus: 'SUSPENDED' });
const revoked = await makeAccount({ label: 'revoked', roles: ['viewer'] });
const expiring = await makeAccount({ label: 'expiring', roles: ['viewer'] });
const idle = await makeAccount({ label: 'idle', roles: ['viewer'] });
const genericFailure = { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' };

await check('customer account (no staff row) is rejected with the generic error', async () => {
  const r = await login(customer.email);
  assert.equal(r.status, 401);
  assert.deepEqual(r.data, genericFailure);
});

await check('unknown email gets an identical response (no account enumeration)', async () => {
  const unknown = await login(`nobody-${run}@example.test`);
  const known = await login(customer.email);
  assert.equal(unknown.status, known.status);
  assert.deepEqual(unknown.data, known.data);
});

await check('wrong password for a staff account gets the same generic error', async () => {
  const r = await login(viewer.email, 'wrong-password-value');
  assert.equal(r.status, 401);
  assert.deepEqual(r.data.message, genericFailure.message);
});

await check('MFA-required staff cannot sign in before MFA exists (same generic error)', async () => {
  const r = await login(mfaPending.email);
  assert.equal(r.status, 401);
  assert.equal(r.data.message, genericFailure.message);
});

await check('suspended staff cannot sign in (same generic error)', async () => {
  const r = await login(suspended.email);
  assert.equal(r.status, 401);
  assert.equal(r.data.message, genericFailure.message);
});

await check('non-JSON login body is refused (blocks cross-site form posts)', async () => {
  const r = await call('POST', '/admin/api/auth/login', { form: `email=${viewer.email}&password=x` });
  assert.ok([400, 401].includes(r.status), `status ${r.status}`);
  assert.equal(r.setCookies.filter((c) => c.startsWith('remy_admin_session=')).length, 0);
});

let viewerSession;
await check('viewer signs in: HttpOnly session cookie and separate CSRF cookie are issued', async () => {
  const r = await login(viewer.email);
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.staff.roleKeys, ['viewer']);
  assert.deepEqual(r.data.staff.permissions, ['overview:view']);
  assert.equal(r.data.staff.userId, viewer.id);
  viewerSession = sessionFrom(r.setCookies);
  assert.ok(viewerSession.cookie && viewerSession.csrf, 'cookies missing');
  assert.match(viewerSession.sessionCookieRaw, /HttpOnly/i);
  assert.match(viewerSession.sessionCookieRaw, /SameSite=Strict/i);
  assert.ok(!('passwordHash' in r.data.staff) && !JSON.stringify(r.data).includes(password), 'secret leaked in login response');
});

await check('viewer /me returns only its own permissions', async () => {
  const r = await call('GET', '/admin/api/auth/me', { cookie: viewerSession.cookie });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.permissions, ['overview:view']);
});

await check('overview hides sections the viewer may not see and reports unmeasured metrics honestly', async () => {
  const r = await call('GET', '/admin/api/overview', { cookie: viewerSession.cookie });
  assert.equal(r.status, 200);
  assert.equal(r.data.sections.customers.available, false);
  assert.equal(r.data.sections.customers.reason, 'NOT_PERMITTED');
  assert.equal(r.data.sections.health.available, false);
  assert.equal(r.data.sections.recentActivity.available, false);
  assert.equal(r.data.sections.supportQueue.reason, 'NOT_MEASURED');
  assert.equal(r.data.sections.supportQueue.value, undefined);
});

await check('unauthorized direct API call to audit logs is 403 and is itself audited', async () => {
  const r = await call('GET', '/admin/api/audit-logs', { cookie: viewerSession.cookie });
  assert.equal(r.status, 403);
  const { rows } = await db.query(
    `SELECT "outcome" FROM "AdminAuditLog" WHERE "action" = 'permission.denied' AND "actorUserId" = $1
     AND "targetId" = 'GET /admin/api/audit-logs' ORDER BY "occurredAt" DESC LIMIT 1`,
    [viewer.id],
  );
  assert.equal(rows[0]?.outcome, 'DENIED');
});

await check('state-changing request without the CSRF header is refused (403) and does not log out', async () => {
  const r = await call('POST', '/admin/api/auth/logout', { cookie: viewerSession.cookie });
  assert.equal(r.status, 403);
  assert.equal(r.data.code, 'CSRF_INVALID');
  const still = await call('GET', '/admin/api/auth/me', { cookie: viewerSession.cookie });
  assert.equal(still.status, 200);
});

await check('logout with CSRF revokes the session server-side', async () => {
  const r = await call('POST', '/admin/api/auth/logout', { cookie: viewerSession.cookie, csrf: viewerSession.csrf });
  assert.equal(r.status, 204);
  const after = await call('GET', '/admin/api/auth/me', { cookie: viewerSession.cookie });
  assert.equal(after.status, 401);
});

await check('super admin reads audit logs; audit read is itself recorded', async () => {
  const s = sessionFrom((await login(superAdmin.email)).setCookies);
  assert.ok(s.cookie);
  const r = await call('GET', '/admin/api/audit-logs?limit=5', { cookie: s.cookie });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.items) && r.data.items.length <= 5);
  const overview = await call('GET', '/admin/api/overview', { cookie: s.cookie });
  assert.equal(overview.data.sections.health.available, true);
  assert.equal(overview.data.sections.customers.available, true);
  assert.equal(typeof overview.data.sections.customers.value.totalAccounts, 'number');
  const { rows } = await db.query(`SELECT "outcome" FROM "AdminAuditLog" WHERE "action" = 'audit.view' AND "actorUserId" = $1 ORDER BY "occurredAt" DESC LIMIT 1`, [superAdmin.id]);
  assert.equal(rows[0]?.outcome, 'SUCCESS');
});

await check('multiple roles combine: support role adds customer visibility on top of viewer', async () => {
  const s = sessionFrom((await login(support.email)).setCookies);
  const me = await call('GET', '/admin/api/auth/me', { cookie: s.cookie });
  assert.deepEqual(me.data.roleKeys.sort(), ['customer_support', 'viewer']);
  assert.ok(me.data.permissions.includes('customers:view') && me.data.permissions.includes('overview:view'));
  const overview = await call('GET', '/admin/api/overview', { cookie: s.cookie });
  assert.equal(overview.data.sections.customers.available, true);
  assert.equal(overview.data.sections.health.available, false);
});

await check('permission revocation takes effect on the next request', async () => {
  const s = sessionFrom((await login(revoked.email)).setCookies);
  assert.equal((await call('GET', '/admin/api/overview', { cookie: s.cookie })).status, 200);
  await db.query(`UPDATE "AdminStaffRole" SET "revokedAt" = now() WHERE "staffUserId" = $1`, [revoked.id]);
  const after = await call('GET', '/admin/api/overview', { cookie: s.cookie });
  assert.equal(after.status, 403, 'overview:view was revoked, so the route must refuse');
  const me = await call('GET', '/admin/api/auth/me', { cookie: s.cookie });
  assert.equal(me.status, 200);
  assert.deepEqual(me.data.roleKeys, []);
  assert.deepEqual(me.data.permissions, []);
});

await check('session expiry is enforced server-side', async () => {
  const s = sessionFrom((await login(expiring.email)).setCookies);
  await db.query(`UPDATE "AdminSession" SET "createdAt" = now() - interval '2 hours', "expiresAt" = now() - interval '1 minute' WHERE "staffUserId" = $1`, [expiring.id]);
  assert.equal((await call('GET', '/admin/api/auth/me', { cookie: s.cookie })).status, 401);
});

await check('idle timeout is enforced server-side', async () => {
  const s = sessionFrom((await login(idle.email)).setCookies);
  await db.query(`UPDATE "AdminSession" SET "lastSeenAt" = now() - interval '1 day' WHERE "staffUserId" = $1`, [idle.id]);
  assert.equal((await call('GET', '/admin/api/auth/me', { cookie: s.cookie })).status, 401);
});

await check('suspension ends an already-open session on the next request', async () => {
  const s = sessionFrom((await login(viewer.email)).setCookies);
  assert.equal((await call('GET', '/admin/api/auth/me', { cookie: s.cookie })).status, 200);
  await db.query(`UPDATE "AdminStaff" SET "status" = 'SUSPENDED', "suspendedAt" = now() WHERE "userId" = $1`, [viewer.id]);
  assert.equal((await call('GET', '/admin/api/auth/me', { cookie: s.cookie })).status, 401);
  await db.query(`UPDATE "AdminStaff" SET "status" = 'ACTIVE', "suspendedAt" = NULL WHERE "userId" = $1`, [viewer.id]);
});

await check('audit log rows cannot be updated, deleted or truncated (trigger, any role)', async () => {
  const { rows } = await db.query(`SELECT "id" FROM "AdminAuditLog" LIMIT 1`);
  assert.ok(rows.length === 1, 'expected audit rows');
  await assert.rejects(db.query(`UPDATE "AdminAuditLog" SET "action" = 'tampered' WHERE "id" = $1`, [rows[0].id]), /append-only/);
  await assert.rejects(db.query(`DELETE FROM "AdminAuditLog" WHERE "id" = $1`, [rows[0].id]), /append-only/);
  await assert.rejects(db.query(`TRUNCATE "AdminAuditLog"`), /append-only/);
});

await check('audit summaries never contain the password or a password hash', async () => {
  const { rows } = await db.query(`SELECT "summary"::text AS s FROM "AdminAuditLog" WHERE "occurredAt" > now() - interval '1 hour'`);
  assert.ok(rows.length > 0);
  for (const row of rows) {
    assert.ok(!row.s.includes(password), 'plaintext password in audit');
    assert.ok(!row.s.includes('$argon2'), 'password hash in audit');
  }
});

await check('admin sessions are stored as hashes only (no raw tokens in the database)', async () => {
  const { rows } = await db.query(`SELECT "tokenHash", "csrfTokenHash" FROM "AdminSession" LIMIT 20`);
  for (const row of rows) {
    assert.match(row.tokenHash, /^[0-9a-f]{64}$/);
    assert.match(row.csrfTokenHash, /^[0-9a-f]{64}$/);
  }
});

await check('customer GraphQL endpoint still responds (smoke; full mobile regression runs separately)', async () => {
  const r = await fetch(`${api}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'query { __typename }' }),
  });
  assert.equal(r.status, 200);
});

await db.end();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
