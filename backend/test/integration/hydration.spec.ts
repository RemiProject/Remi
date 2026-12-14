import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import sharp from 'sharp';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { PrismaService } from '@/platform/db/prisma.service.js';

// This suite creates, migrates, and destroys one loopback database. It never
// uses the customer database and runs GraphQL through kitchen_runtime.
const databaseName = `remi_hydration_test_${randomBytes(8).toString('hex')}`;
const password = 'IntegrationOnly123!';
let admin: pg.Pool;
let fixtures: pg.Pool;
let prisma: PrismaService;
let app: NestExpressApplication;
let apiUrl: string;
let databaseCreated = false;
const originalThrottleLimit = process.env.THROTTLE_AUTH_LIMIT;

type GqlResult = { data?: Record<string, any>; errors?: Array<{ message: string; extensions: { code: string } }> };

const errorCode = (r: GqlResult) => r.errors?.[0]?.extensions.code;

beforeAll(async () => {
  // All disposable test accounts share one loopback address.
  process.env.THROTTLE_AUTH_LIMIT = '1000';
  const source = process.env.DATABASE_URL_MIGRATOR || process.env.DATABASE_URL;
  if (!source || process.env.NODE_ENV === 'production') throw new Error('Local migration credentials are required for the disposable integration database.');
  const url = new URL(source);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('Integration tests require a loopback PostgreSQL host.');
  if (!/^remi_hydration_test_[a-f0-9]{16}$/.test(databaseName)) throw new Error('Unsafe test database name.');
  admin = new pg.Pool({ connectionString: source, max: 1 });
  await admin.query(`CREATE DATABASE "${databaseName}"`); databaseCreated = true;
  url.pathname = `/${databaseName}`;
  const dedicatedUrl = url.toString();
  const env = { ...process.env, DATABASE_URL: dedicatedUrl, DATABASE_URL_MIGRATOR: dedicatedUrl };
  execFileSync(process.execPath, ['scripts/migrate.mjs'], { env, stdio: 'pipe', timeout: 90_000 });
  execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'prisma/seed/reference.seed.ts'], { env, stdio: 'pipe', timeout: 30_000 });
  fixtures = new pg.Pool({ connectionString: dedicatedUrl });
  // The app itself connects as the restricted role; fixture assertions stay migrator-only.
  url.searchParams.set('options', '-c role=kitchen_runtime');
  const base = new AppConfigService().env;
  const runtimeConfig = { allowedImageMime: new AppConfigService().allowedImageMime, env: { ...base, DATABASE_URL: url.toString(), NODE_ENV: 'test', EMAIL_VERIFICATION_REQUIRED: false, GRAPHQL_EMIT_SCHEMA: true, ENABLE_OUTBOX_POLLER: false, RUN_BACKGROUND_JOBS: false, S3_AUTO_CREATE_BUCKET: false, LOG_LEVEL: 'silent', MAIL_TEMPLATES_DIR: `${process.cwd()}/src/platform/mail/templates/emails` } } as AppConfigService;
  prisma = new PrismaService(runtimeConfig); await prisma.$connect();
  const { AppModule } = await import('../../dist/app.module.js');
  const { AppConfigService: CompiledConfig } = await import('../../dist/platform/config/app-config.service.js');
  const { PrismaService: CompiledPrisma } = await import('../../dist/platform/db/prisma.service.js');
  // CI has no object store. Exercise the actual decoder, upload capability and session checks.
  const { OBJECT_STORAGE } = await import('../../dist/platform/storage/object-storage.port.js');
  const pictures = new Map<string, Buffer>();
  const storage = {
    put: async (key: string, bytes: Buffer) => { pictures.set(key, bytes); },
    head: async (key: string) => pictures.has(key) ? { contentType: 'image/jpeg', contentLength: pictures.get(key)!.length } : null,
    readFirstBytes: async (key: string) => pictures.get(key),
    delete: async (key: string) => { pictures.delete(key); },
  };
  const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(CompiledConfig).useValue(runtimeConfig).overrideProvider(CompiledPrisma).useValue(prisma).overrideProvider(OBJECT_STORAGE).useValue(storage).compile();
  app = module.createNestApplication<NestExpressApplication>({ logger: false });
  app.useBodyParser('raw', {type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb'});
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(0, '127.0.0.1'); apiUrl = `${await app.getUrl()}/graphql`;
});

afterAll(async () => {
  if (originalThrottleLimit === undefined) delete process.env.THROTTLE_AUTH_LIMIT;
  else process.env.THROTTLE_AUTH_LIMIT = originalThrottleLimit;
  await app?.close(); await prisma?.$disconnect(); await fixtures?.end();
  if (databaseCreated) await admin.query(`DROP DATABASE "${databaseName}"`);
  await admin?.end();
});

async function gql(query: string, variables: Record<string, unknown> = {}, token?: string, household?: string): Promise<GqlResult> {
  const response = await fetch(apiUrl, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(household ? { 'x-household-id': household } : {}) }, body: JSON.stringify({ query, variables }) });
  return response.json() as Promise<GqlResult>;
}

async function account() {
  const suffix = randomBytes(8).toString('hex'); const email = `${suffix}@hydration.invalid`;
  const registration = await gql('mutation($input:RegisterInput!){register(input:$input){userId}}', { input: { email, username: `hydration_${suffix}`, name: 'Hydration Test', phoneNumber: '+201012345678', password, languageCode: 'en', timezone: 'Africa/Cairo' } });
  expect(registration.errors).toBeUndefined();
  const login = await gql('mutation($input:LoginInput!){login(input:$input){accessToken}}', { input: { identifier: email, password } });
  expect(login.errors).toBeUndefined();
  return { userId: registration.data!.register.userId as string, token: login.data!.login.accessToken as string };
}

const archive = (token?: string, proof = password) => gql('mutation($p:String!){exportMyData(input:{password:$p})}', {p:proof}, token);

it('binds single-use avatar uploads and private exports to the authenticated owner', async () => {
  const a = await account(), b = await account();
  const request = 'mutation($size:Int!){requestAvatarUpload(input:{mimeType:"image/png",sizeBytes:$size}){storageKey uploadUrl}}';
  const png = await sharp({create:{width:10,height:20,channels:3,background:'green'}}).withMetadata().png().toBuffer();
  expect((await gql(request,{size:png.length})).errors).toBeDefined();
  expect((await gql(request,{size:6291457},a.token)).errors).toBeDefined();
  const issue = async () => (await gql(request,{size:png.length},a.token)).data!.requestAvatarUpload;
  const put = (key:string, bytes:Buffer) => fetch(new URL('/account/avatar',apiUrl), {
    method:'PUT', headers:{authorization:'Bearer '+key,'content-type':'image/png'},body:new Uint8Array(bytes),
  });
  const invalid = await issue();
  expect((await put(invalid.storageKey,Buffer.alloc(png.length))).status).toBe(422);
  const {storageKey} = await issue();
  expect((await put(storageKey,png)).status).toBe(204);
  expect((await put(storageKey,png)).status).toBe(422);
  const confirm = (token:string) => gql('mutation($key:String!){confirmAvatarUpload(input:{storageKey:$key}){id avatarUrl}}',{key:storageKey},token);
  expect(errorCode(await confirm(b.token))).toBe('IMAGE_NOT_FOUND');
  const avatar = (await confirm(a.token)).data!.confirmAvatarUpload.avatarUrl;
  expect(avatar).toMatch(/^data:image\/jpeg;base64,/);
  const meta = await sharp(Buffer.from(avatar.split(',')[1],'base64')).metadata();
  expect(meta).toMatchObject({width:320,height:320,format:'jpeg'});
  expect(meta.exif).toBeUndefined();
  expect(errorCode(await confirm(a.token))).toBe('IMAGE_NOT_FOUND');
  expect((await gql('{me{avatarUrl}}',{},b.token)).data?.me.avatarUrl).toBeNull();
  expect((await archive()).errors).toBeDefined();
  expect(errorCode(await archive(a.token,'not-the-password'))).toBe('INVALID_CREDENTIALS');
  const own = JSON.parse((await archive(a.token)).data!.exportMyData);
  expect(own.profile.id).toBe(a.userId);
  expect(own.avatar).toBe(avatar);
  expect(JSON.stringify(own)).not.toMatch(/passwordHash|accessToken|refreshToken|providerSubject|storageKey/i);
  const other = JSON.parse((await archive(b.token)).data!.exportMyData);
  expect(other.avatar).toBeNull();
  expect(other.profile.id).toBe(b.userId);
  expect(JSON.stringify(other)).not.toContain(a.userId);
  expect((await gql('mutation{removeAvatar}',{},a.token)).data?.removeAvatar).toBe(true);
  expect((await gql('{me{avatarUrl}}',{},a.token)).data?.me.avatarUrl).toBeNull();
});

const log = (token: string, amountMl: number, drankAt: string, idempotencyKey: string) => gql('mutation($input:LogHydrationInputType!){logHydration(input:$input){id amountMl drankAt}}', { input: { amountMl, drankAt, idempotencyKey } }, token);
const preference = (token: string, input: Record<string, unknown>) => gql('mutation($input:SetHydrationPreferenceInputType!){setHydrationPreference(input:$input){targetMl defaultAmountMl}}', { input }, token);

it('requires password proof for matching Google email, then supports logout and returning login', async () => {
  const { GoogleIdTokenVerifier } = await import('../../dist/modules/identity/infrastructure/google-id-token-verifier.js');
  const { vi } = await import('vitest');
  const existing = await account();
  const { rows } = await fixtures.query('SELECT email FROM "User" WHERE id=$1', [existing.userId]);
  const verify = vi.spyOn(GoogleIdTokenVerifier.prototype, 'verify').mockResolvedValue({
    subject: randomBytes(12).toString('hex'), email: rows[0].email, name: 'Test Member',
    authoritativeEmail: true, expiresAt: new Date(Date.now() + 300_000),
  });
  try {
    const begin = async () => (await gql('mutation{beginGoogleLogin{challenge}}')).data!.beginGoogleLogin.challenge;
    const challenge = await begin();
    const preview = await gql('mutation($c:String!){verifiedGoogleProfile(idToken:"mock",challenge:$c){existing firstName lastName username}}', { c: challenge });
    expect(preview.data?.verifiedGoogleProfile).toMatchObject({ existing: true, firstName: 'Test', lastName: 'Member' });
    const link = (p: string, c = challenge) => gql('mutation($p:String!,$c:String!){linkAndLoginWithGoogle(password:$p,idToken:"mock",challenge:$c){accessToken refreshToken}}', { p, c });
    expect(errorCode(await link(password, 'expired'))).toBe('INVALID_GOOGLE_CHALLENGE');
    expect(errorCode(await link('wrong'))).toBe('INVALID_CREDENTIALS');
    expect((await gql('{googleAccountLinked}', {}, existing.token)).data?.googleAccountLinked).toBe(false);
    const session = (await link(password)).data!.linkAndLoginWithGoogle;
    expect(errorCode(await link(password))).toBe('GOOGLE_CREDENTIAL_USED');
    expect((await gql('mutation($r:String!){logout(input:{refreshToken:$r})}', { r: session.refreshToken }, session.accessToken)).data?.logout).toBe(true);
    expect((await gql('{me{id}}', {}, session.accessToken)).errors).toBeTruthy();
    const returning = await gql('mutation($c:String!){loginWithGoogle(idToken:"mock",challenge:$c){accessToken}}', { c: await begin() });
    expect((await gql('{me{id}}', {}, returning.data!.loginWithGoogle.accessToken)).data?.me.id).toBe(existing.userId);
  } finally { verify.mockRestore(); }
});

it('registers a passwordless Google account once and prevents email-only linking', async () => {
  const { GoogleIdTokenVerifier } = await import('../../dist/modules/identity/infrastructure/google-id-token-verifier.js');
  const { vi } = await import('vitest');
  const suffix = randomBytes(6).toString('hex');
  const email = `${suffix}@gmail.com`;
  const verify = vi.spyOn(GoogleIdTokenVerifier.prototype, 'verify').mockResolvedValue({
    subject: suffix, email, name: null, authoritativeEmail: true, expiresAt: new Date(Date.now() + 300_000),
  });
  try {
    const begin = async () => (await gql('mutation{beginGoogleLogin{challenge nonce}}')).data!.beginGoogleLogin.challenge;
    const mutation = 'mutation($challenge:String!,$username:String!){registerWithGoogle(challenge:$challenge,idToken:"mock-provider-token",name:"Test User",username:$username,phoneNumber:"+201012345678",languageCode:"en",consent:true){accessToken}}';
    const username = `google_${suffix}`;
    const challenge = await begin();
    const preview = await gql('mutation($c:String!){verifiedGoogleProfile(idToken:"mock",challenge:$c){existing username}}', { c: challenge });
    expect(preview.data?.verifiedGoogleProfile.existing).toBe(false);
    expect(preview.data?.verifiedGoogleProfile.username).toMatch(/^[a-z][a-z0-9_]{2,29}$/);
    const simultaneous = await Promise.all([gql(mutation, { challenge, username }), gql(mutation, { challenge, username })]);
    expect(simultaneous.filter(result => result.data?.registerWithGoogle?.accessToken)).toHaveLength(1);
    const { rows } = await fixtures.query('SELECT id, "passwordHash" FROM "User" WHERE email = $1', [email]);
    expect(rows).toHaveLength(1);
    expect(rows[0].passwordHash).toBeNull();

    // Same first-use contract as resolveActiveHousehold. Never inherit another user's kitchen.
    const token = simultaneous.find(result => result.data?.registerWithGoogle)?.data?.registerWithGoogle.accessToken;
    const exportChallenge = (await gql('mutation{beginGoogleExport{challenge}}',{},token)).data!.beginGoogleExport.challenge;
    const download = (c:string) => gql('mutation($c:String!){exportMyData(input:{idToken:"test",challenge:$c})}',{c},token);
    expect(errorCode(await download(await begin()))).toBe('INVALID_GOOGLE_CHALLENGE');
    verify.mockResolvedValueOnce({subject:'other',email,name:null,authoritativeEmail:true,expiresAt:new Date(Date.now()+300_000)});
    expect(errorCode(await download(exportChallenge))).toBe('INVALID_CREDENTIALS');
    expect(JSON.parse((await download(exportChallenge)).data!.exportMyData).profile.email).toBe(email);
    expect(errorCode(await download(exportChallenge))).toBe('GOOGLE_CREDENTIAL_USED');
    const memberships = '{myHouseholds{household{id}}}';
    expect((await gql(memberships, {}, token)).data?.myHouseholds).toEqual([]);
    const created = await gql('mutation($input:CreateHouseholdInput!){createHousehold(input:$input)}',
      { input: { name: 'My Kitchen', timezone: 'Africa/Cairo' } }, token);
    const kitchen = created.data?.createHousehold;
    expect(kitchen).toBeTruthy();
    const inventory = '{inventory(first:10){nodes{id}}}';
    expect((await gql(inventory, {}, token, kitchen)).data?.inventory.nodes).toEqual([]);
    const outsider = await account();
    expect((await gql(inventory, {}, outsider.token, kitchen)).errors).toBeDefined();
    verify.mockResolvedValueOnce({ subject: 'foreign-subject', email, name: null, authoritativeEmail: true, expiresAt: new Date(Date.now() + 300_000) });
    expect(errorCode(await gql(mutation, { challenge: await begin(), username: `other_${suffix}` }))).toBe('GOOGLE_REGISTRATION_CONFLICT');
    const login = await gql('mutation($challenge:String!){loginWithGoogle(idToken:"mock-provider-token",challenge:$challenge){accessToken}}', { challenge: await begin() });
    expect(login.data?.loginWithGoogle?.accessToken).toBeTruthy();
    expect((await gql(memberships, {}, login.data!.loginWithGoogle.accessToken)).data?.myHouseholds)
      .toEqual([{ household: { id: kitchen } }]);
    const unlink = (token: string) => gql('mutation($password:String!){unlinkGoogleAccount(password:$password)}', { password }, token);
    expect(errorCode(await unlink(login.data!.loginWithGoogle.accessToken))).toBe('LAST_AUTH_METHOD');
    const owner = await account();
    const ownerChallenge = (await gql('mutation{beginGoogleLink{challenge}}', {}, owner.token)).data!.beginGoogleLink.challenge;
    const link = (token: string, suppliedPassword: string) => gql(
      'mutation($challenge:String!,$password:String!){linkGoogleAccount(challenge:$challenge,idToken:"mock-provider-token",password:$password)}',
      { challenge: ownerChallenge, password: suppliedPassword }, token,
    );
    const other = await account();
    expect(errorCode(await link(other.token, password))).toBe('INVALID_GOOGLE_CHALLENGE');
    expect(errorCode(await link(owner.token, 'incorrect'))).toBe('INVALID_CREDENTIALS');
    verify.mockResolvedValueOnce({ subject: 'new-' + suffix, email, name: null, authoritativeEmail: true, expiresAt: new Date(Date.now() + 300_000) });
    expect((await link(owner.token, password)).data?.linkGoogleAccount).toBe(true);
    expect((await gql('{googleAccountLinked}', {}, owner.token)).data?.googleAccountLinked).toBe(true);
    expect((await gql('{googleAccountLinked}', {}, other.token)).data?.googleAccountLinked).toBe(false);
    expect((await unlink(owner.token)).data?.unlinkGoogleAccount).toBe(true);
    expect((await gql('{googleAccountLinked}', {}, owner.token)).data?.googleAccountLinked).toBe(false);
  } finally { verify.mockRestore(); }
});

it('allows one concurrent Google challenge claim and only permits deletion after expiry', async () => {
  const digest = randomBytes(32).toString('hex');
  const expired = randomBytes(32).toString('hex');
  const subject = 'google-integration-subject';
  await fixtures.query('INSERT INTO "GoogleTokenExchange" ("digest", "subject", "expiresAt") VALUES ($1, $2, now() - interval \'1 second\')', [expired, subject]);
  const claim = () => prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT set_config('app.google_subject', ${subject}, true)`;
    return tx.$executeRaw`
      INSERT INTO "GoogleTokenExchange" ("digest", "subject", "expiresAt")
      VALUES (${digest}, ${subject}, now() + interval '5 minutes') ON CONFLICT DO NOTHING
    `;
  });
  expect((await Promise.all([claim(), claim()])).sort()).toEqual([0, 1]);
  expect(await prisma.$executeRaw`DELETE FROM "GoogleTokenExchange" WHERE "expiresAt" <= now()`).toBe(1);
  const { rows } = await fixtures.query('SELECT "digest" FROM "GoogleTokenExchange" WHERE "digest" IN ($1, $2)', [digest, expired]);
  expect(rows).toEqual([{ digest }]);
});

it('persists shopping quantity edits, rejects foreign and invalid edits, and accepts status-only updates', async () => {
  const owner = await account();
  const other = await account();
  const household = async (token: string) => {
    const result = await gql('mutation($input:CreateHouseholdInput!){createHousehold(input:$input)}', { input: { name: 'Test groceries', timezone: 'Africa/Cairo' } }, token);
    expect(result.errors).toBeUndefined();
    return result.data!.createHousehold as string;
  };
  const home = await household(owner.token);
  const foreign = await household(other.token);
  const list = await gql('mutation($input:CreateShoppingListInputType!){createShoppingList(input:$input){id}}', { input: { name: 'Groceries', idempotencyKey: 'list' } }, owner.token, home);
  expect(list.errors).toBeUndefined();
  const { rows } = await fixtures.query(`INSERT INTO "Food" (id, "categoryId", name, "defaultUnit")
    SELECT gen_random_uuid(), id, 'Integration test rice', 'GRAM'::"Unit" FROM "FoodCategory" LIMIT 1 RETURNING id`);
  expect(rows).toHaveLength(1);
  const added = await gql('mutation($input:AddToShoppingListInputType!){addToShoppingList(input:$input){id}}', { input: { shoppingListId: list.data!.createShoppingList.id, foodId: rows[0].id, quantity: '1', unit: 'GRAM', idempotencyKey: 'add' } }, owner.token, home);
  expect(added.errors).toBeUndefined();
  const id = added.data!.addToShoppingList.id;
  const update = (patch: Record<string, string>, token = owner.token, scope = home) => gql('mutation($input:UpdateShoppingItemInputType!){updateShoppingListItem(input:$input){quantity status}}', { input: { id, ...patch } }, token, scope);
  expect((await update({ quantity: '8' }, other.token, foreign)).errors).toBeDefined();
  expect((await update({ quantity: '0' })).errors).toBeDefined();
  expect((await update({ quantity: '1.2345' })).errors).toBeDefined();
  expect((await update({ quantity: '2.125' })).data?.updateShoppingListItem).toEqual({ quantity: '2.125', status: 'NEEDED' });
  expect((await update({ status: 'PURCHASED' })).data?.updateShoppingListItem).toEqual({ quantity: '2.125', status: 'PURCHASED' });
  const persisted = await gql('{shoppingLists{items{id quantity status}}}', {}, owner.token, home);
  expect(persisted.data?.shoppingLists[0].items).toContainEqual({ id, quantity: '2.125', status: 'PURCHASED' });
});

describe('hydration API against a migrated database and kitchen_runtime', () => {
  it('uses the restricted role, grants, RLS, and owner-scoped GraphQL requests', async () => {
    expect((await prisma.$queryRaw<Array<{ role: string }>>`SELECT current_user AS role`)[0].role).toBe('kitchen_runtime');
    expect((await fixtures.query(`SELECT has_table_privilege('kitchen_runtime','"HydrationPreference"','SELECT,INSERT,UPDATE,DELETE') AS allowed`)).rows[0].allowed).toBe(true);
    expect((await fixtures.query(`SELECT relforcerowsecurity FROM pg_class WHERE oid='"HydrationPreference"'::regclass`)).rows[0].relforcerowsecurity).toBe(true);
    const a = await account(); const b = await account(); const when = '2026-12-03T09:00:00.000Z';
    const created = await log(a.token, 250, when, 'owner-a'); expect(created.errors).toBeUndefined();
    const recordsB = await gql('query{hydrationRecords(from:"2026-12-03",to:"2026-12-03"){id}}', {}, b.token);
    expect(recordsB.data!.hydrationRecords).toEqual([]);
    const foreignDelete = await gql('mutation($id:String!){removeHydration(id:$id)}', { id: created.data!.logHydration.id }, b.token);
    expect(foreignDelete.data!.removeHydration).toBe(false);
  });

  it('persists, partially updates, and clears optional preferences without crossing accounts', async () => {
    const a = await account(); const b = await account();
    expect((await preference(a.token, { targetMl: 2100, defaultAmountMl: 300 })).data!.setHydrationPreference).toEqual({ targetMl: 2100, defaultAmountMl: 300 });
    expect((await preference(a.token, { targetMl: null })).data!.setHydrationPreference).toEqual({ targetMl: null, defaultAmountMl: 300 });
    const readA = await gql('query{hydrationPreference{targetMl defaultAmountMl}}', {}, a.token);
    const readB = await gql('query{hydrationPreference{targetMl defaultAmountMl}}', {}, b.token);
    expect(readA.data!.hydrationPreference).toEqual({ targetMl: null, defaultAmountMl: 300 });
    expect(readB.data!.hydrationPreference).toEqual({ targetMl: null, defaultAmountMl: null });
  });

  it('serializes matching concurrent retries, rejects conflicts, and permits distinct intentional glasses', async () => {
    const a = await account(); const at = '2026-12-03T10:00:00.000Z';
    const same = await Promise.all(Array.from({ length: 8 }, () => log(a.token, 250, at, 'same-logical-request')));
    expect(same.every((r) => !r.errors)).toBe(true);
    const ids = new Set(same.map((r) => r.data!.logHydration.id)); expect(ids.size).toBe(1);
    expect((await fixtures.query('SELECT count(*)::int AS n FROM "HydrationRecord" WHERE "userId"=$1', [a.userId])).rows[0].n).toBe(1);
    expect(errorCode(await log(a.token, 300, at, 'same-logical-request'))).toBe('IDEMPOTENCY_KEY_REUSED');
    expect((await log(a.token, 250, '2026-12-03T10:01:00.000Z', 'second-glass')).errors).toBeUndefined();
    expect((await fixtures.query('SELECT count(*)::int AS n FROM "HydrationRecord" WHERE "userId"=$1', [a.userId])).rows[0].n).toBe(2);
  });

  it('reads and aggregates hydration by the account local day, not the database UTC day', async () => {
    const a = await account();
    // This is December 3rd at 00:30 in Cairo, but still December 2nd in UTC.
    expect((await log(a.token, 150, '2026-12-02T22:30:00.000Z', 'cairo-midnight')).errors).toBeUndefined();
    expect((await log(a.token, 250, '2026-12-02T23:10:00.000Z', 'cairo-midnight-two')).errors).toBeUndefined();
    const days = await gql('query{hydrationDays(from:"2026-12-03",to:"2026-12-03"){date totalMl}}', {}, a.token);
    expect(days.data!.hydrationDays).toEqual([{ date: '2026-12-03', totalMl: 400 }]);
    const records = await gql('query{hydrationRecords(from:"2026-12-03",to:"2026-12-03"){amountMl}}', {}, a.token);
    expect(records.data!.hydrationRecords.map(record => record.amountMl).sort()).toEqual([150, 250]);
  });

  it('does not recreate a deleted/undone record when a delayed matching retry arrives', async () => {
    const a = await account(); const at = '2026-12-03T11:00:00.000Z'; const key = 'undo-specific-record';
    const created = await log(a.token, 400, at, key); const id = created.data!.logHydration.id as string;
    expect((await gql('mutation($id:String!){removeHydration(id:$id)}', { id }, a.token)).data!.removeHydration).toBe(true);
    expect(errorCode(await log(a.token, 400, at, key))).toBe('IDEMPOTENCY_KEY_COMPLETED');
    expect((await fixtures.query('SELECT count(*)::int AS n FROM "HydrationRecord" WHERE "userId"=$1 AND id=$2', [a.userId, id])).rows[0].n).toBe(0);
    expect((await fixtures.query('SELECT "recordId" FROM "HydrationWriteKey" WHERE "userId"=$1 AND key=$2', [a.userId, key])).rows[0].recordId).toBeNull();
  });

  it('rolls back a failed write atomically and a later retry with the same key succeeds', async () => {
    const a = await account(); const at = '2026-12-03T12:00:00.000Z'; const key = 'forced-db-failure';
    await fixtures.query(`CREATE FUNCTION hydration_test_fail_key() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.key='forced-db-failure' THEN RAISE EXCEPTION 'forced hydration key failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER hydration_test_fail BEFORE INSERT ON "HydrationWriteKey" FOR EACH ROW EXECUTE FUNCTION hydration_test_fail_key();`);
    expect((await log(a.token, 500, at, key)).errors).toBeDefined();
    expect((await fixtures.query('SELECT count(*)::int AS n FROM "HydrationRecord" WHERE "userId"=$1', [a.userId])).rows[0].n).toBe(0);
    await fixtures.query('DROP TRIGGER hydration_test_fail ON "HydrationWriteKey"; DROP FUNCTION hydration_test_fail_key()');
    const recovered = await log(a.token, 500, at, key); expect(recovered.errors).toBeUndefined();
    expect((await fixtures.query('SELECT count(*)::int AS n FROM "HydrationRecord" WHERE "userId"=$1', [a.userId])).rows[0].n).toBe(1);
  });
});

describe('support requests through the mobile GraphQL contract', () => {
  const submit = 'mutation($input:SubmitSupportRequestInput!){submitSupportRequest(input:$input){id reference kind subject status attachmentImageId}}';
  const list = '{mySupportRequests{id reference kind subject message status createdAt attachmentImageId messages{id body createdAt fromSupport}}}';
  const reply = 'mutation($id:ID!,$body:String!,$messageId:ID){replyToSupportRequest(requestId:$id,body:$body,messageId:$messageId){id body fromSupport}}';
  const home = async (token: string) => (await gql('mutation{createHousehold(input:{name:"Test", timezone:"Africa/Cairo"})}', {}, token)).data!.createHousehold;
  const ticket = () => ({ id: randomUUID(), subject: '  مساعدة  ', message: 'تفاصيل الطلب', category: 'KITCHEN', kind: 'SUPPORT' });

  it('keeps tickets and support images private even from a member of the same household', async () => {
    const a = await account(), b = await account();
    const h = await home(a.token), h2 = await home(a.token);
    expect((await gql(list)).errors).toBeTruthy();
    expect((await gql(list, {}, a.token)).errors).toBeTruthy();
    expect((await gql(list, {}, b.token, h)).errors).toBeTruthy();
    await fixtures.query('INSERT INTO "HouseholdMember" (id,"householdId","userId",role) VALUES ($1,$2,$3,$4)', [randomUUID(), h, b.userId, 'MEMBER']);
    const image = randomUUID();
    await fixtures.query(`INSERT INTO "Image" (id,"householdId","uploadedByUserId",type,"storageKey","mimeType","sizeBytes")
      VALUES ($1,$2,$3,'SUPPORT',$4,'image/jpeg',24)`, [image, h, a.userId, randomUUID()]);
    for (const member of [a,b]) {
      expect((await gql('{cookbookImages{id}}', {}, member.token, h)).data?.cookbookImages).toEqual([]);
      expect((await gql('query($id:ID!){image(id:$id){id}}', {id:image}, member.token, h)).errors).toBeTruthy();
    }
    const input = { ...ticket(), attachmentImageId: image, kind: 'PROBLEM', reproductionSteps: 'step', diagnostics: 'app=4; platform=android' };
    expect(errorCode(await gql(submit, {input}, b.token, h))).toBe('IMAGE_NOT_FOUND');
    expect(errorCode(await gql(submit, {input}, a.token, h2))).toBe('IMAGE_NOT_FOUND');
    const [first, retry] = await Promise.all([1,2].map(() => gql(submit, {input}, a.token, h)));
    expect(first.errors).toBeUndefined();
    expect(first.data?.submitSupportRequest).toMatchObject({id: input.id, subject: 'مساعدة', status: 'SUBMITTED', attachmentImageId: image});
    expect(retry.data).toEqual(first.data);
    expect((await gql('{myCookbookFeedback{id}}', {}, a.token, h)).data?.myCookbookFeedback).toEqual([]);
    expect(errorCode(await gql(submit, {input:{...input,message:'changed'}}, a.token,h))).toBe('IDEMPOTENCY_KEY_REUSED');
    expect((await gql(list, {}, b.token, h)).data?.mySupportRequests).toEqual([]);
    expect((await gql(list, {}, a.token, h2)).data?.mySupportRequests).toEqual([]);
    expect(errorCode(await gql(reply, {id:input.id,body:'wrong owner'}, b.token,h))).toBe('NOT_FOUND');
    expect(errorCode(await gql(reply, {id:input.id,body:'wrong home'}, a.token,h2))).toBe('NOT_FOUND');
    expect((await gql(list, {}, a.token, h)).data?.mySupportRequests).toHaveLength(1);
  });

  it('orders messages, handles retries, transitions waiting tickets and blocks replies to closed tickets', async () => {
    const a = await account(), h = await home(a.token);
    const input = { ...ticket(), kind:'IDEA', category:undefined };
    const item = await gql(submit,{input},a.token,h);
    expect(item.errors).toBeUndefined();
    expect(item.data?.submitSupportRequest.reference).toMatch(/^RM-[0-9A-F]{16}$/);
    await fixtures.query('UPDATE "SupportRequest" SET status=$1 WHERE id=$2',['AWAITING_USER',input.id]);
    const staff = await account();
    await fixtures.query('INSERT INTO "SupportMessage" (id,"requestId",body,"authorUserId",internal) VALUES ($1,$2,$3,$4,false),($5,$2,$6,$4,true)', [randomUUID(),input.id,'Details?',staff.userId,randomUUID(),'Staff only']);
    const variables = {id:input.id,body:'رد جديد',messageId:randomUUID()};
    const [a1,a2] = await Promise.all([1,2].map(()=>gql(reply,variables,a.token,h)));
    expect(a1.errors).toBeUndefined();
    const exported = (await archive(a.token)).data!.exportMyData;
    expect(exported).toContain(variables.body);
    expect(exported).not.toContain('Staff only');
    expect(exported).not.toContain(staff.userId);
    expect(a1.data?.replyToSupportRequest.fromSupport).toBe(false);
    expect(a1.data).toEqual(a2.data);
    expect(errorCode(await gql(reply,{...variables,body:'other'},a.token,h))).toBe('IDEMPOTENCY_KEY_REUSED');
    const result = await gql(list,{},a.token,h);
    expect(result.data?.mySupportRequests[0]).toMatchObject({status:'IN_REVIEW', messages:[{body:'Details?',fromSupport:true},{body:'رد جديد',fromSupport:false}]});
    expect((await gql('{mySupportRequests(offset:1){id}}',{},a.token,h)).data?.mySupportRequests).toEqual([]);
    for(const status of ['CLOSED','RESOLVED']) {
      await fixtures.query('UPDATE "SupportRequest" SET status=$1 WHERE id=$2',[status,input.id]);
      expect(errorCode(await gql(reply,{id:input.id,body:'later'},a.token,h))).toBe('SUPPORT_CLOSED');
    }
  });

  it('rejects malformed requests without creating placeholder tickets and preserves old feedback', async () => {
    const a = await account(), h = await home(a.token);
    for (const change of [{subject:' '},{message:' '},{kind:'ADMIN'},{category:null},{category:'bogus'},{diagnostics:'private'},{subject:'a'.repeat(121)}]) {
      expect((await gql(submit,{input:{...ticket(),...change}},a.token,h)).errors).toBeTruthy();
    }
    const id = randomUUID();
    const old = await gql('mutation($id:ID!){submitCookbookFeedback(input:{id:$id,subject:"Legacy",message:"Old"}){id}}',{id},a.token,h);
    expect(old.data?.submitCookbookFeedback.id).toBe(id);
    expect((await gql(list,{},a.token,h)).data?.mySupportRequests).toEqual([]);
    expect(errorCode(await gql(reply,{id,body:'no'},a.token,h))).toBe('NOT_FOUND');
    expect(errorCode(await gql(reply,{id,body:'  '},a.token,h))).toBe('BAD_REQUEST');
  });
});

it('keeps account settings scoped, checks password proof and never verifies a changed address implicitly', async () => {
  const a = await account();
  const profile = '{hasAccountPassword accountProfile {name email emailVerifiedAt}}';
  const update = 'mutation($input:UpdateAccountProfileInputType!){updateAccountProfile(input:$input){id name}}';
  const email = 'mutation($input:ChangeEmailInputType!){changeEmail(input:$input)}';
  const change = 'mutation($input:ChangePasswordInputType!){changePassword(input:$input)}';
  expect((await gql(profile)).errors).toBeTruthy();
  expect((await gql(profile,{},a.token)).data?.hasAccountPassword).toBe(true);
  const edited=await gql(update,{input:{firstName:'Arabic',lastName:'Test',phoneNumber:null}},a.token);
  expect(edited.data?.updateAccountProfile).toMatchObject({id:a.userId,name:'Arabic Test'});
  const address=randomUUID()+'@example.invalid';
  expect((await gql(email,{input:{password:'wrong',email:address}},a.token)).errors).toBeTruthy();
  expect((await gql(email,{input:{password,email:address}},a.token)).data?.changeEmail).toBe(true);
  expect((await gql(profile,{},a.token)).data?.accountProfile).toMatchObject({name:'Arabic Test',email:address,emailVerifiedAt:null});
  for(const input of [{currentPassword:password,newPassword:'weak'},{currentPassword:'wrong',newPassword:password}]){
    expect((await gql(change,{input},a.token)).errors).toBeTruthy();
  }
  const newPassword=password+'B1!';
  expect((await gql(change,{input:{currentPassword:password,newPassword}},a.token)).data?.changePassword).toBe(true);
  const login='mutation($input:LoginInput!){login(input:$input){accessToken}}';
  expect((await gql(login,{input:{identifier:address,password}})).errors).toBeTruthy();
  expect((await gql(login,{input:{identifier:address,password:newPassword}})).data?.login.accessToken).toBeTruthy();
});

it('plans a household recipe, survives a new login, and isolates meal changes', async () => {
  const a=await account(), b=await account();
  const h=(await gql('mutation{createHousehold(input:{name:"Plan",timezone:"Africa/Cairo"})}',{},a.token)).data!.createHousehold;
  const week='{mealPlans(from:"2027-01-01",to:"2027-01-07"){id meals{id recipeName mealDate servings mealType}}}';
  expect((await gql(week,{},a.token,h)).data?.mealPlans).toEqual([]);
  const {rows}=await fixtures.query(`INSERT INTO "Food" (id, "categoryId", name, "defaultUnit")
    SELECT gen_random_uuid(), id, 'Test food', 'GRAM'::"Unit" FROM "FoodCategory" LIMIT 1 RETURNING id`);
  const recipe=await gql('mutation($input:CreateRecipeInputType!){createRecipe(input:$input){id}}',{input:{
    name:'Household recipe',servings:2,difficulty:'EASY',ingredients:[{foodId:rows[0].id,quantity:'100',unit:'GRAM'}],steps:[{instruction:'Prepare food'}],
  }},a.token,h);
  expect(recipe.errors).toBeUndefined();
  const plan=await gql('mutation($input:CreateMealPlanInputType!){createMealPlan(input:$input){id}}',{input:{
    name:'January',startDate:'2027-01-01',endDate:'2027-01-07'}},a.token,h);
  expect(plan.errors).toBeUndefined();
  const add='mutation($input:PlanMealInputType!){planMeal(input:$input){id}}';
  const input={mealPlanId:plan.data!.createMealPlan.id,recipeId:recipe.data!.createRecipe.id,mealDate:'2027-01-02',mealType:'LUNCH',servings:'1.5'};
  const saved=await gql(add,{input},a.token,h);
  expect(saved.errors).toBeUndefined();
  expect((await gql(add,{input},a.token,h)).data).toEqual(saved.data);
  expect((await gql(add,{input:{...input,servings:'4'}},a.token,h)).errors).toBeTruthy();
  expect((await gql(add,{input:{...input,mealDate:'2027-02-01'}},a.token,h)).errors).toBeTruthy();
  expect((await gql(week,{},b.token,h)).errors).toBeTruthy();
  const identifier=(await gql('{me{email}}',{},a.token)).data!.me.email;
  const login=await gql('mutation($input:LoginInput!){login(input:$input){accessToken}}',{input:{identifier,password}});
  const token=login.data!.login.accessToken;
  const meals=(await gql(week,{},token,h)).data!.mealPlans[0].meals;
  expect(meals).toHaveLength(1);
  expect(meals[0]).toMatchObject({mealDate:input.mealDate,mealType:'LUNCH',recipeName:'Household recipe'});
  expect(Number(meals[0].servings)).toBe(1.5);
  const remove='mutation($id:ID!){removePlannedMeal(id:$id)}';
  expect((await gql(remove,{id:meals[0].id},b.token,h)).errors).toBeTruthy();
  expect((await gql(remove,{id:meals[0].id},token,h)).data?.removePlannedMeal).toBe(true);
  expect((await gql(week,{},token,h)).data!.mealPlans[0].meals).toEqual([]);

  const alternative = await gql('mutation($input:CreateRecipeInputType!){createRecipe(input:$input){id}}', { input: {
    name:'Second recipe', servings:1, difficulty:'EASY',
    ingredients:[{foodId:rows[0].id,quantity:'60',unit:'GRAM'}], steps:[{instruction:'Prepare food'}],
  }},token,h);
  expect(alternative.errors).toBeUndefined();
  for (let day=1;day<=7;day++) {
    for (const [index,mealType] of ['BREAKFAST','LUNCH','DINNER','SNACK'].entries()) {
      const mealDate = '2027-01-0'+day;
      const servings = String(1+((index+day)%4)/2);
      expect((await gql(add,{input:{...input,mealType,mealDate,servings}},token,h)).errors).toBeUndefined();
    }
  }
  const fullWeek = (await gql(week,{},token,h)).data!.mealPlans[0].meals;
  expect(fullWeek).toHaveLength(28);
  const first = fullWeek[0];
  const editMeal = { ...input, plannedMealId:first.id, mealDate:first.mealDate, mealType:first.mealType, servings:'3.25' };
  expect((await gql(add,{input:editMeal},b.token,h)).errors).toBeTruthy();
  expect((await gql(add,{input:editMeal},token,h)).data?.planMeal.id).toBe(first.id);
  expect((await gql(add,{input:{...editMeal,servings:'1000'}},token,h)).errors).toBeTruthy();
  expect((await gql(week,{},token,h)).data!.mealPlans[0].meals[0].servings).toBe('3.25');
  const replacement = {...editMeal,recipeId:alternative.data!.createRecipe.id};
  expect((await gql(add,{input:replacement},token,h)).data?.planMeal.id).toBe(first.id);
  const fresh = (await gql('mutation($input:LoginInput!){login(input:$input){accessToken}}',{input:{identifier,password}})).data!.login.accessToken;
  const restored = (await gql(week,{},fresh,h)).data!.mealPlans[0].meals;
  expect(restored).toHaveLength(28);
  expect(restored[0]).toMatchObject({id:first.id,recipeName:'Second recipe',servings:'3.25'});
  expect((await gql(remove,{id:first.id},fresh,h)).data?.removePlannedMeal).toBe(true);
  expect((await gql(week,{},fresh,h)).data!.mealPlans[0].meals).toHaveLength(27);
});
