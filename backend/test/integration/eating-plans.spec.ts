import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { PrismaService } from '@/platform/db/prisma.service.js';
import { calculatePlanTargets } from '@/modules/profile/domain/eating-plan-targets.js';
import { localDayIn } from '@/modules/profile/application/eating-plan.service.js';

// Every run owns a NEW database, never DATABASE_URL or a pre-existing shared test database.
const databaseName = `remi_eating_plans_test_${randomBytes(8).toString('hex')}`;
const MIGRATION = '0038_eating_plans.sql';
let admin: pg.Pool;
let fixtures: pg.Pool;
let runtime: pg.Pool;
let prisma: PrismaService;
let app: INestApplication;
let apiUrl: string;
let databaseCreated = false;
let migrateOutput = '';
const legacyUser = randomUUID();
const legacyGoal = randomUUID();
const suggestionFixtures = { householdId: randomUUID(), recipes: [randomUUID(), randomUUID()], foods: [randomUUID(), randomUUID()] };

beforeAll(async () => {
  // Each scenario registers a separate account through the same loopback address.
  vi.stubEnv('THROTTLE_AUTH_LIMIT', '100');
  const source = process.env.DATABASE_URL_MIGRATOR || process.env.DATABASE_URL;
  if (!source || process.env.NODE_ENV === 'production') throw new Error('Local migration credentials are required for the disposable integration database.');
  const url = new URL(source);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('Integration tests require a loopback PostgreSQL host.');
  admin = new pg.Pool({ connectionString: source, max: 1 });
  if (!/^remi_eating_plans_test_[a-f0-9]{16}$/.test(databaseName)) throw new Error('Unsafe test database name.');
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  databaseCreated = true;
  url.pathname = `/${databaseName}`;
  const dedicatedUrl = url.toString();
  const env = { ...process.env, DATABASE_URL: dedicatedUrl, DATABASE_URL_MIGRATOR: dedicatedUrl };

  // Bring the database to the state before 0038 the way scripts/migrate.mjs does (same table, same LF checksums),
  // so 0038 itself then runs through the real runner on a database that already holds an older manual goal.
  const before = new pg.Client({ connectionString: dedicatedUrl });
  await before.connect();
  try {
    await before.query('CREATE TABLE IF NOT EXISTS "_migrations" (name text PRIMARY KEY, checksum text NOT NULL, "appliedAt" timestamptz NOT NULL DEFAULT now())');
    const dir = new URL('../../prisma/migrations/', import.meta.url);
    for (const file of (await readdir(dir)).filter(name => name.endsWith('.sql') && name < MIGRATION).sort()) {
      const sql = (await readFile(new URL(file, dir), 'utf8')).replace(/\r\n/g, '\n');
      await before.query('BEGIN');
      await before.query(sql);
      await before.query('INSERT INTO "_migrations" (name, checksum) VALUES ($1, $2)', [file, createHash('sha256').update(sql).digest('hex')]);
      await before.query('COMMIT');
    }
  } finally { await before.end(); }
  execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'prisma/seed/reference.seed.ts'], { env, stdio: 'pipe', timeout: 30_000 });
  fixtures = new pg.Pool({ connectionString: dedicatedUrl });
  await fixtures.query(`INSERT INTO "User" (id,email,"passwordHash",name,"countryId","localeId","preferredLanguageId",timezone)
    SELECT $1,$2,'integration-only','Legacy Test',c.id,l.id,g.id,'UTC' FROM "Country" c,"Locale" l,"Language" g WHERE c.code='EG' AND l.code='en-US' AND g.code='en'`,
  [legacyUser, `${legacyUser}@eating-plans.invalid`]);
  await asUser(legacyUser, async (db) => {
    // Saved before consent existed, and a hand-typed weight-loss goal under the new 1,200 kcal floor.
    await db.query(`INSERT INTO "UserProfile" (id,"userId","heightCm","weightKg","birthDate",gender,"activityLevel") VALUES ($1,$2,170.0,70.00,'1990-05-17','FEMALE','LIGHT')`, [randomUUID(), legacyUser]);
    await db.query(`INSERT INTO "UserGoal" (id,"userId","goalType","calorieTarget","proteinTargetG") VALUES ($1,$2,'LOSE_WEIGHT',1000,80)`, [legacyGoal, legacyUser]);
  });

  migrateOutput = execFileSync(process.execPath, ['scripts/migrate.mjs'], { env, encoding: 'utf8', timeout: 90_000 });

  // The API role, as production runs it: not the migration role.
  url.searchParams.set('options', '-c role=kitchen_runtime');
  runtime = new pg.Pool({ connectionString: url.toString() });
  const config = { env: { ...new AppConfigService().env, DATABASE_URL: url.toString() } } as AppConfigService;
  prisma = new PrismaService(config);
  await prisma.$connect();
  // The compiled app. GRAPHQL_EMIT_SCHEMA is off so schema.graphql is never rewritten.
  const { AppModule } = await import('../../dist/app.module.js');
  const { AppConfigService: CompiledConfig } = await import('../../dist/platform/config/app-config.service.js');
  const { PrismaService: CompiledPrisma } = await import('../../dist/platform/db/prisma.service.js');
  const apiConfig = Object.assign(Object.create(CompiledConfig.prototype), { env: {
    ...config.env, NODE_ENV: 'test', EMAIL_VERIFICATION_REQUIRED: false, GRAPHQL_EMIT_SCHEMA: false, ENABLE_OUTBOX_POLLER: false, RUN_BACKGROUND_JOBS: false,
    S3_AUTO_CREATE_BUCKET: false, LOG_LEVEL: 'silent', MAIL_TEMPLATES_DIR: `${process.cwd()}/src/platform/mail/templates/emails`,
  } });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CompiledConfig).useValue(apiConfig)
    .overrideProvider(CompiledPrisma).useValue(prisma).compile();
  app = module.createNestApplication({ logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(0, '127.0.0.1');
  apiUrl = `${await app.getUrl()}/graphql`;
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await app?.close();
  await prisma?.$disconnect();
  await runtime?.end();
  if (fixtures) {
    // Only this test's IDs, in foreign-key order. Also safe when setup or an assertion failed partway through.
    await fixtures.query('DELETE FROM "RecipeIngredient" WHERE "recipeId" = ANY($1::uuid[])', [suggestionFixtures.recipes]);
    await fixtures.query('DELETE FROM "Recipe" WHERE id = ANY($1::uuid[])', [suggestionFixtures.recipes]);
    await fixtures.query('DELETE FROM "NutritionProfile" WHERE "foodId" = ANY($1::uuid[])', [suggestionFixtures.foods]);
    await fixtures.query('DELETE FROM "Food" WHERE id = ANY($1::uuid[])', [suggestionFixtures.foods]);
    await fixtures.query('DELETE FROM "HouseholdMember" WHERE "householdId" = $1', [suggestionFixtures.householdId]);
    await fixtures.query('DELETE FROM "Household" WHERE id = $1', [suggestionFixtures.householdId]);
  }
  await fixtures?.end();
  if (databaseCreated) await admin.query(`DROP DATABASE "${databaseName}"`);
  await admin?.end();
});

/** Runs as the given person, so owner-only row-level security applies whatever role the pool uses. */
async function asUser<T>(userId: string, fn: (db: pg.PoolClient) => Promise<T>, pool: pg.Pool = fixtures): Promise<T> {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
    const result = await fn(db);
    await db.query('COMMIT');
    return result;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally { db.release(); }
}
const rows = (userId: string, sql: string, params: unknown[] = [userId]) => asUser(userId, async db => (await db.query(sql, params)).rows);

type GqlResult = { data?: Record<string, any> | null; errors?: Array<{ message: string; extensions: Record<string, any> }> };
async function gql(query: string, variables: Record<string, unknown> = {}, accessToken?: string, householdId?: string): Promise<GqlResult> {
  const response = await fetch(apiUrl, { method: 'POST', headers: { 'content-type': 'application/json', ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}), ...(householdId ? { 'x-household-id': householdId } : {}) }, body: JSON.stringify({ query, variables }) });
  return response.json() as Promise<GqlResult>;
}
async function signUp(): Promise<{ id: string; token: string }> {
  const suffix = randomBytes(6).toString('hex'), email = `${suffix}@eating-plans.invalid`, password = 'IntegrationOnly123!';
  const registered = await gql('mutation($input:RegisterInput!){register(input:$input){userId}}', { input: {
    email, username: `plan_${suffix}`, name: 'Plan Test', phoneNumber: '+201012345678', password, languageCode: 'en' } });
  expect(registered.errors).toBeUndefined();
  const login = await gql('mutation($input:LoginInput!){login(input:$input){accessToken}}', { input: { identifier: email, password } });
  expect(login.errors).toBeUndefined();
  return { id: registered.data!.register.userId, token: login.data!.login.accessToken };
}
const PREVIEW = 'query($input:EatingPlanInputType!){previewEatingPlan(input:$input){status preset goalType targetSource reason missingFields ageYears needsKcal calorieTarget calorieAdjustment proteinPerKg proteinTargetG fiberTargetG}}';
const SAVE = 'mutation($input:EatingPlanInputType!){saveEatingPlan(input:$input){goalType targetSource calorieTarget proteinTargetG fiberTargetG proteinPerKg calorieAdjustment endedAt}}';
const PROFILE = '{myProfile{bodyDataConsented profile{heightCm weightKg birthYear gender activityLevel bodyDataConsentAt bodyDataConsentVersion} goal{goalType targetSource calorieTarget proteinTargetG fiberTargetG proteinPerKg calorieAdjustment} preferences{hideNutritionNumbers}}}';
const body = { weightKg: '80', heightCm: '180', birthYear: 1990, sex: 'MALE', activityLevel: 'MODERATE' };
/** Everything the plan API could write for one person. */
const snapshot = async (userId: string) => ({
  profile: await rows(userId, 'SELECT row_to_json(p) AS row FROM "UserProfile" p WHERE "userId" = $1'),
  goals: await rows(userId, 'SELECT row_to_json(g) AS row FROM "UserGoal" g WHERE "userId" = $1 ORDER BY "startedAt", id'),
  weights: await rows(userId, 'SELECT row_to_json(w) AS row FROM "UserWeightLog" w WHERE "userId" = $1 ORDER BY "measuredAt"'),
  preferences: await rows(userId, 'SELECT row_to_json(p) AS row FROM "UserPreference" p WHERE "userId" = $1'),
});
const timezoneOf = async (userId: string) => (await fixtures.query('SELECT timezone FROM "User" WHERE id = $1', [userId])).rows[0].timezone as string;

describe('migration 0038', () => {
  it('runs through the real migration runner on top of existing data', () => {
    expect(migrateOutput).toContain(`applying ${MIGRATION}`);
    expect(migrateOutput.split(/\r?\n/).filter(line => line === `applying ${MIGRATION}`)).toHaveLength(1);
    expect(migrateOutput).toMatch(/migrations up to date\s*$/);
  });

  it('keeps an existing manual goal under 1,200 kcal and body data saved before consent', async () => {
    expect(await rows(legacyUser, 'SELECT "goalType"::text, "calorieTarget", "proteinTargetG", "targetSource"::text, "fiberTargetG", "proteinPerKg", "calorieAdjustment", "endedAt" FROM "UserGoal" WHERE id = $1', [legacyGoal]))
      .toEqual([{ goalType: 'LOSE_WEIGHT', calorieTarget: 1000, proteinTargetG: 80, targetSource: 'MANUAL', fiberTargetG: null, proteinPerKg: null, calorieAdjustment: null, endedAt: null }]);
    expect(await rows(legacyUser, 'SELECT "heightCm"::text, "weightKg"::text, "birthDate"::text, "bodyDataConsentAt", "bodyDataConsentVersion" FROM "UserProfile" WHERE "userId" = $1'))
      .toEqual([{ heightCm: '170.0', weightKg: '70.00', birthDate: '1990-05-17', bodyDataConsentAt: null, bodyDataConsentVersion: null }]);
  });

  it('adds nullable columns, a MANUAL default and hideNutritionNumbers off by default', async () => {
    const columns = (await fixtures.query(`SELECT table_name, column_name, is_nullable, column_default FROM information_schema.columns
      WHERE (table_name, column_name) IN (('UserGoal','targetSource'),('UserGoal','fiberTargetG'),('UserGoal','proteinPerKg'),('UserGoal','calorieAdjustment'),
        ('UserProfile','bodyDataConsentAt'),('UserProfile','bodyDataConsentVersion'),('UserPreference','hideNutritionNumbers')) ORDER BY table_name, column_name`)).rows;
    expect(columns).toEqual([
      { table_name: 'UserGoal', column_name: 'calorieAdjustment', is_nullable: 'YES', column_default: null },
      { table_name: 'UserGoal', column_name: 'fiberTargetG', is_nullable: 'YES', column_default: null },
      { table_name: 'UserGoal', column_name: 'proteinPerKg', is_nullable: 'YES', column_default: null },
      { table_name: 'UserGoal', column_name: 'targetSource', is_nullable: 'NO', column_default: `'MANUAL'::"GoalTargetSource"` },
      { table_name: 'UserPreference', column_name: 'hideNutritionNumbers', is_nullable: 'NO', column_default: 'false' },
      { table_name: 'UserProfile', column_name: 'bodyDataConsentAt', is_nullable: 'YES', column_default: null },
      { table_name: 'UserProfile', column_name: 'bodyDataConsentVersion', is_nullable: 'YES', column_default: null },
    ]);
    const preference = await rows(legacyUser, `INSERT INTO "UserPreference" (id,"userId") VALUES ($1,$2) RETURNING "hideNutritionNumbers"`, [randomUUID(), legacyUser]);
    expect(preference).toEqual([{ hideNutritionNumbers: false }]);
  });
});

describe('constraints', () => {
  // Past goals (endedAt set), so the one-active-goal index never interferes.
  const insertGoal = (values: { goalType: string; source: string; calories: number | null; protein?: number | null; perKg?: number | null; adjustment?: number | null; fibre?: number | null }) =>
    asUser(legacyUser, db => db.query(`INSERT INTO "UserGoal" (id,"userId","goalType","targetSource","calorieTarget","proteinTargetG","proteinPerKg","calorieAdjustment","fiberTargetG","endedAt")
      VALUES ($1,$2,$3::"GoalType",$4::"GoalTargetSource",$5,$6,$7,$8,$9,now())`,
    [randomUUID(), legacyUser, values.goalType, values.source, values.calories, values.protein === undefined ? 100 : values.protein,
      values.perKg === undefined ? 1.4 : values.perKg, values.adjustment === undefined ? -400 : values.adjustment, values.fibre ?? null]));
  const violation = (constraint: string) => expect.objectContaining({ code: '23514', constraint });

  it('checks the floor and the deficit only on calculated goals', async () => {
    await expect(insertGoal({ goalType: 'LOSE_WEIGHT', source: 'CALCULATED', calories: 1199 })).rejects.toEqual(violation('UserGoal_calculated_ck'));
    await expect(insertGoal({ goalType: 'LOSE_WEIGHT', source: 'CALCULATED', calories: 1800, adjustment: -501 })).rejects.toEqual(violation('UserGoal_calculated_ck'));
    await expect(insertGoal({ goalType: 'LOSE_WEIGHT', source: 'CALCULATED', calories: 1800, adjustment: -299 })).rejects.toEqual(violation('UserGoal_calculated_ck'));
    await expect(insertGoal({ goalType: 'LOSE_WEIGHT', source: 'CALCULATED', calories: 1200, adjustment: -324 })).resolves.toBeDefined();
    await expect(insertGoal({ goalType: 'LOSE_WEIGHT', source: 'MANUAL', calories: 900, perKg: null, adjustment: null })).resolves.toBeDefined();
    await expect(insertGoal({ goalType: 'MAINTAIN', source: 'CALCULATED', calories: 1100, perKg: 0.8, adjustment: 0 })).resolves.toBeDefined();
  });

  it('requires every figure on a calculated goal, and sane fibre and protein-per-kg values', async () => {
    await expect(insertGoal({ goalType: 'MAINTAIN', source: 'CALCULATED', calories: 2000, perKg: null, adjustment: 0 })).rejects.toEqual(violation('UserGoal_calculated_ck'));
    await expect(insertGoal({ goalType: 'GAIN_MUSCLE', source: 'CALCULATED', calories: null, adjustment: 250 })).rejects.toEqual(violation('UserGoal_calculated_ck'));
    await expect(insertGoal({ goalType: 'MAINTAIN', source: 'MANUAL', calories: 2000, fibre: 0, perKg: null, adjustment: null })).rejects.toEqual(violation('UserGoal_fiber_ck'));
    await expect(insertGoal({ goalType: 'MAINTAIN', source: 'MANUAL', calories: 2000, perKg: 3.5, adjustment: null })).rejects.toEqual(violation('UserGoal_protein_per_kg_ck'));
  });

  it('records consent as a time and a version together', async () => {
    const setConsent = (at: string | null, version: number | null) => asUser(legacyUser, db => db.query(
      `UPDATE "UserProfile" SET "bodyDataConsentAt" = $2::timestamptz, "bodyDataConsentVersion" = $3 WHERE "userId" = $1`, [legacyUser, at, version]));
    await expect(setConsent(new Date().toISOString(), null)).rejects.toEqual(violation('UserProfile_body_consent_ck'));
    await expect(setConsent(null, 1)).rejects.toEqual(violation('UserProfile_body_consent_ck'));
    await expect(setConsent(new Date().toISOString(), 0)).rejects.toEqual(violation('UserProfile_body_consent_ck'));
    await expect(setConsent(null, null)).resolves.toBeDefined();
  });
});

describe('row-level security on the new columns', () => {
  it('hides and protects another person\'s goal, consent and preference from the API role', async () => {
    const stranger = randomUUID();
    const asStranger = <T>(fn: (db: pg.PoolClient) => Promise<T>) => asUser(stranger, fn, runtime);
    expect(await asStranger(async db => (await db.query('SELECT current_user')).rows[0].current_user)).toBe('kitchen_runtime');
    expect(await asStranger(async db => (await db.query('SELECT "targetSource", "fiberTargetG", "proteinPerKg", "calorieAdjustment" FROM "UserGoal" WHERE "userId" = $1', [legacyUser])).rowCount)).toBe(0);
    expect(await asStranger(async db => (await db.query(`UPDATE "UserGoal" SET "fiberTargetG" = 30 WHERE "userId" = $1`, [legacyUser])).rowCount)).toBe(0);
    expect(await asStranger(async db => (await db.query(`UPDATE "UserProfile" SET "bodyDataConsentAt" = now(), "bodyDataConsentVersion" = 1 WHERE "userId" = $1`, [legacyUser])).rowCount)).toBe(0);
    expect(await asStranger(async db => (await db.query(`UPDATE "UserPreference" SET "hideNutritionNumbers" = true WHERE "userId" = $1`, [legacyUser])).rowCount)).toBe(0);
    await expect(asStranger(db => db.query(`INSERT INTO "UserGoal" (id,"userId","goalType","targetSource","calorieTarget","proteinTargetG","proteinPerKg","calorieAdjustment","endedAt")
      VALUES ($1,$2,'MAINTAIN','CALCULATED',2000,100,0.8,0,now())`, [randomUUID(), legacyUser]))).rejects.toMatchObject({ code: '42501' });
    // The owner, through the same role, sees their own new columns.
    expect(await asUser(legacyUser, async db => (await db.query('SELECT "targetSource"::text FROM "UserGoal" WHERE id = $1', [legacyGoal])).rows, runtime)).toEqual([{ targetSource: 'MANUAL' }]);
    expect((await rows(legacyUser, 'SELECT "hideNutritionNumbers", "bodyDataConsentAt" FROM "UserPreference" pr JOIN "UserProfile" p USING ("userId") WHERE "userId" = $1'))[0])
      .toEqual({ hideNutritionNumbers: false, bodyDataConsentAt: null });
  });
});

describe('eating plans API', () => {
  it('uses saved targets for suggestions and invalidates cursors when a plan is replaced, even with identical targets', async () => {
    const person = await signUp();
    const { householdId, recipes, foods } = suggestionFixtures;
    await fixtures.query('INSERT INTO "Household" (id,name,timezone) VALUES ($1,\'Suggestion Test\',\'UTC\')', [householdId]);
    await fixtures.query('INSERT INTO "HouseholdMember" (id,"householdId","userId",role) VALUES ($1,$2,$3,\'OWNER\')', [randomUUID(), householdId, person.id]);
    for (const [i, recipeId] of recipes.entries()) {
      const foodId = foods[i];
      await fixtures.query(`INSERT INTO "Food" (id,"categoryId",name,"defaultUnit")
        SELECT $1,id,$2,'GRAM' FROM "FoodCategory" ORDER BY id LIMIT 1`, [foodId, `suggestion-${foodId}`]);
      await fixtures.query(`INSERT INTO "NutritionProfile" ("foodId","caloriesPer100g","proteinG","carbsG","fatG","fiberG","sugarG","sodiumMg")
        VALUES ($1,$2,$3,20,10,10,0,0)`, [foodId, i ? 600 : 900, i ? 30 : 1]);
      await fixtures.query(`INSERT INTO "Recipe" (id,name,servings,"prepTimeMin","cookTimeMin") VALUES ($1,$2,1,5,10)`, [recipeId, i ? 'Z great fit' : 'A fair fit']);
      await fixtures.query(`INSERT INTO "RecipeIngredient" (id,"recipeId","foodId",quantity,unit) VALUES ($1,$2,$3,100,'GRAM')`, [randomUUID(), recipeId, foodId]);
    }
    const query = `query($first:Int!,$after:String){recipeSuggestions(first:$first,after:$after){hasNextPage endCursor nodes{recipe{id} planFitBand planFitReasons planFitCautions}}}`;
    const ownSuggestions = async () => {
      const own: Array<{ recipe: { id: string }; planFitBand: string | null; planFitReasons: string[]; planFitCautions: string[] }> = [];
      let after: string | null = null;
      let firstCursor: string | null = null;
      do {
        const result = await gql(query, { first: 50, after }, person.token, householdId);
        expect(result.errors).toBeUndefined();
        const page = result.data!.recipeSuggestions;
        firstCursor ??= page.endCursor;
        own.push(...page.nodes.filter((n: { recipe: { id: string } }) => recipes.includes(n.recipe.id)));
        if (!page.hasNextPage) break;
        expect(page.endCursor).not.toBe(after);
        after = page.endCursor;
      } while (after);
      expect(firstCursor).not.toBeNull();
      return { own, cursor: firstCursor };
    };
    const before = await ownSuggestions();
    expect(before.own.map(n => n.recipe.id)).toEqual(recipes);
    expect(before.own.every(n => n.planFitBand === null)).toBe(true);
    const input = { preset: 'BALANCED', confirmedAdult: true, manual: { calorieTarget: 1800, proteinTargetG: 90 } };
    expect((await gql(SAVE, { input }, person.token)).errors).toBeUndefined();
    const planned = await ownSuggestions();
    expect(planned.own.map(n => n.recipe.id)).toEqual([recipes[1], recipes[0]]);
    expect(planned.own[0]).toEqual({ recipe: { id: recipes[1] }, planFitBand: 'GREAT', planFitReasons: ['HIGH_PROTEIN', 'FITS_MEAL', 'HIGH_FIBRE'], planFitCautions: [] });
    expect((await gql(query, { first: 1, after: before.cursor }, person.token, householdId)).errors?.[0]?.extensions.code).toBe('STALE_RECIPE_SUGGESTIONS_CURSOR');
    expect((await gql(SAVE, { input }, person.token)).errors).toBeUndefined();
    expect((await gql(query, { first: 1, after: planned.cursor }, person.token, householdId)).errors?.[0]?.extensions.code).toBe('STALE_RECIPE_SUGGESTIONS_CURSOR');
    const changedInput = { preset: 'BALANCED', manual: { calorieTarget: 2700, proteinTargetG: 3 } };
    expect((await gql(SAVE, { input: changedInput }, person.token)).errors).toBeUndefined();
    const changed = await ownSuggestions();
    expect(changed.own.map(n => n.recipe.id)).toEqual(recipes);
  });

  it('never uses body data without consent, including body data saved earlier', async () => {
    const person = await signUp();
    const withBody = await gql(PREVIEW, { input: { preset: 'BALANCED', body } }, person.token);
    expect(withBody.errors?.[0]?.extensions).toMatchObject({ code: 'BODY_DATA_CONSENT_REQUIRED', status: 403 });
    const before = await snapshot(person.id);
    const saved = await gql('mutation($input:UpdateProfileInputType!){updateProfile(input:$input){heightCm}}', { input: { heightCm: '180', weightKg: '80', birthDate: '1990-01-01', gender: 'MALE', activityLevel: 'MODERATE' } }, person.token);
    expect(saved.errors?.[0]?.extensions.code).toBe('BODY_DATA_CONSENT_REQUIRED');
    expect(await snapshot(person.id)).toEqual(before);
    // Represent data predating consent directly, without using a production bypass.
    await rows(person.id, `INSERT INTO "UserProfile" (id,"userId","heightCm","weightKg","birthDate",gender,"activityLevel")
      VALUES ($1,$2,180,80,'1990-01-01','MALE','MODERATE') ON CONFLICT ("userId") DO UPDATE SET
      "heightCm"=180,"weightKg"=80,"birthDate"='1990-01-01',gender='MALE',"activityLevel"='MODERATE'`, [randomUUID(), person.id]);
    const ignored = await gql(PREVIEW, { input: { preset: 'BALANCED', confirmedAdult: true } }, person.token);
    expect(ignored.data!.previewEatingPlan).toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'NO_BODY_DATA', calorieTarget: null });
    await expect(gql(SAVE, { input: { preset: 'BALANCED', confirmedAdult: true } }, person.token)).resolves.toMatchObject({ errors: [expect.objectContaining({ extensions: expect.objectContaining({ code: 'EATING_PLAN_MANUAL_REQUIRED', reason: 'NO_BODY_DATA' }) })] });
    const consented = await gql('mutation{recordBodyDataConsent{bodyDataConsented profile{bodyDataConsentVersion}}}', {}, person.token);
    expect(consented.data!.recordBodyDataConsent).toEqual({ bodyDataConsented: true, profile: { bodyDataConsentVersion: 1 } });
    expect((await gql(PREVIEW, { input: { preset: 'BALANCED' } }, person.token)).data!.previewEatingPlan.status).toBe('CALCULATED');
  });

  it('previews a plan without storing anything', async () => {
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    const before = await snapshot(person.id);
    const preview = await gql(PREVIEW, { input: { preset: 'WEIGHT_LOSS', body, deficitKcal: 500 } }, person.token);
    expect(preview.errors).toBeUndefined();
    const expected = calculatePlanTargets({ preset: 'WEIGHT_LOSS', deficitKcal: 500, today: localDayIn(await timezoneOf(person.id), new Date()),
      body: { weightKg: 80, heightCm: 180, birthYear: 1990, sex: 'MALE', activityLevel: 'MODERATE' } });
    expect(expected.status).toBe('CALCULATED');
    expect(preview.data!.previewEatingPlan).toMatchObject({ status: 'CALCULATED', goalType: 'LOSE_WEIGHT', targetSource: 'CALCULATED', calorieAdjustment: -500, proteinPerKg: 1.4, proteinTargetG: 112,
      calorieTarget: (expected as { calorieTarget: number }).calorieTarget, needsKcal: (expected as { needsKcal: number }).needsKcal });
    expect(await snapshot(person.id)).toEqual(before);
  });

  it('saves a calculated plan with its body data, then refuses plans it cannot offer without storing anything', async () => {
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    const saved = await gql(SAVE, { input: { preset: 'MUSCLE_GAIN', body, proteinPerKg: 2 } }, person.token);
    expect(saved.errors).toBeUndefined();
    expect(saved.data!.saveEatingPlan).toMatchObject({ goalType: 'GAIN_MUSCLE', targetSource: 'CALCULATED', proteinTargetG: 160, proteinPerKg: 2, calorieAdjustment: 250, endedAt: null });
    expect(await rows(person.id, 'SELECT "birthDate"::text, "weightKg"::text, gender::text FROM "UserProfile" WHERE "userId" = $1')).toEqual([{ birthDate: '1990-01-01', weightKg: '80.00', gender: 'MALE' }]);
    expect(await rows(person.id, 'SELECT "weightKg"::text FROM "UserWeightLog" WHERE "userId" = $1')).toEqual([{ weightKg: '80.00' }]);
    const profile = await gql(PROFILE, {}, person.token);
    expect(profile.errors).toBeUndefined();
    expect(profile.data!.myProfile).toMatchObject({ bodyDataConsented: true, profile: { birthYear: 1990, bodyDataConsentVersion: 1 }, goal: { targetSource: 'CALCULATED', fiberTargetG: saved.data!.saveEatingPlan.fiberTargetG } });

    const before = await snapshot(person.id);
    const low = await gql(SAVE, { input: { preset: 'WEIGHT_LOSS', manual: { calorieTarget: 1100 }, confirmedAdult: true } }, person.token);
    expect(low.errors?.[0]?.extensions).toMatchObject({ code: 'EATING_PLAN_NOT_OFFERED', reason: 'BELOW_CALORIE_FLOOR' });
    const mixed = await gql(SAVE, { input: { preset: 'BALANCED', manual: { calorieTarget: 2000 }, body } }, person.token);
    expect(mixed.errors?.[0]?.extensions.code).toBe('INVALID_EATING_PLAN_INPUT');
    expect(await snapshot(person.id)).toEqual(before);

    const manual = await gql(SAVE, { input: { preset: 'BALANCED', manual: { calorieTarget: 2100, proteinTargetG: 90 } } }, person.token);
    expect(manual.data!.saveEatingPlan).toMatchObject({ goalType: 'MAINTAIN', targetSource: 'MANUAL', calorieTarget: 2100, fiberTargetG: 29, proteinPerKg: null, calorieAdjustment: null });
    expect(await rows(person.id, 'SELECT count(*)::int AS n FROM "UserGoal" WHERE "userId" = $1 AND "endedAt" IS NULL')).toEqual([{ n: 1 }]);
  });

  it('keeps an exact birth date while the birth year is unchanged, and stores a new year as 1 January', async () => {
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    expect((await gql(SAVE, { input: { preset: 'BALANCED', body } }, person.token)).errors).toBeUndefined();
    // An exact date, as set in Edit profile.
    await rows(person.id, `UPDATE "UserProfile" SET "birthDate" = '1990-07-15' WHERE "userId" = $1 RETURNING id`);
    const birthDate = async () => (await rows(person.id, 'SELECT "birthDate"::text FROM "UserProfile" WHERE "userId" = $1'))[0].birthDate;
    const { birthYear: _left, ...withoutYear } = body;
    for (const input of [{ preset: 'BALANCED', body: { weightKg: '81' } }, { preset: 'MUSCLE_GAIN', body: withoutYear }, { preset: 'BALANCED', body: { ...body, birthYear: 1990 } }]) {
      const saved = await gql(SAVE, { input }, person.token);
      expect(saved.errors).toBeUndefined();
      expect(saved.data!.saveEatingPlan.targetSource).toBe('CALCULATED');
      expect(await birthDate()).toBe('1990-07-15');
    }
    expect((await gql(SAVE, { input: { preset: 'BALANCED', body: { ...body, birthYear: 1991 } } }, person.token)).errors).toBeUndefined();
    expect(await birthDate()).toBe('1991-01-01');
    expect((await gql(PROFILE, {}, person.token)).data!.myProfile.profile.birthYear).toBe(1991);
  });

  it('serves the eating-plan and Health profile queries without errors once a birth date, consent and a goal are saved', async () => {
    // The data the dev account had: consent, a saved birth date (1 January of the year) and an active calculated goal,
    // with no preference row. Dates come out of the jsonb profile query as strings, which DateTime cannot serialize.
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    const saved = await gql(SAVE, { input: { preset: 'BALANCED', confirmedAdult: true,
      body: { weightKg: '70', heightCm: '176', birthYear: 2006, sex: 'MALE', activityLevel: 'LIGHT' } } }, person.token);
    expect(saved.errors).toBeUndefined();
    expect(await rows(person.id, 'SELECT "birthDate"::text FROM "UserProfile" WHERE "userId" = $1')).toEqual([{ birthDate: '2006-01-01' }]);
    expect(await rows(person.id, 'SELECT count(*)::int AS count FROM "UserPreference" WHERE "userId" = $1')).toEqual([{ count: 0 }]);

    // Copies of the queries the mobile app sends (eatingPlanOperations.state and the Health screen).
    const goalFields = 'goalType targetSource calorieTarget proteinTargetG fiberTargetG proteinPerKg calorieAdjustment startedAt';
    const eatingPlanState = `query EatingPlanState { myProfile { bodyDataConsented profile { heightCm weightKg birthYear gender activityLevel } goal { ${goalFields} } preferences { hideNutritionNumbers } } }`;
    const health = 'query Health($from: String!, $to: String!) { myProfile { dietaryPreferences profile { heightCm weightKg birthDate gender activityLevel } goal { goalType calorieTarget proteinTargetG targetWeightKg } allergies { foodId foodName severity } healthConditions { healthConditionId name status } } dailyNutrition(from: $from, to: $to) { date calories proteinG carbsG fatG mealCount isFinal } }';

    const plan = await gql(eatingPlanState, {}, person.token);
    expect(plan.errors).toBeUndefined();
    expect(plan.data!.myProfile).toMatchObject({ bodyDataConsented: true, profile: { birthYear: 2006, gender: 'MALE', activityLevel: 'LIGHT' }, preferences: null,
      goal: { goalType: 'MAINTAIN', targetSource: 'CALCULATED', calorieTarget: saved.data!.saveEatingPlan.calorieTarget } });
    expect(Number.isNaN(Date.parse(plan.data!.myProfile.goal.startedAt))).toBe(false);

    // The Health screen's request is household-scoped (dailyNutrition), as in the app.
    const householdId = randomUUID();
    await fixtures.query('INSERT INTO "Household" (id,name,timezone) VALUES ($1,\'Health Test\',\'UTC\')', [householdId]);
    await fixtures.query('INSERT INTO "HouseholdMember" (id,"householdId","userId",role) VALUES ($1,$2,$3,\'OWNER\')', [randomUUID(), householdId, person.id]);
    const today = new Date().toISOString().slice(0, 10);
    const profile = await gql(health, { from: today, to: today }, person.token, householdId);
    expect(profile.errors).toBeUndefined();
    expect(profile.data!.myProfile.profile).toMatchObject({ birthDate: '2006-01-01T00:00:00.000Z', gender: 'MALE' });

    // Every DateTime on the profile, including consent time, a target weight's goal dates and health conditions.
    const dates = await gql('{myProfile{profile{birthDate bodyDataConsentAt} goal{startedAt endedAt} healthConditions{diagnosedAt}}}', {}, person.token);
    expect(dates.errors).toBeUndefined();
    expect(dates.data!.myProfile.goal.endedAt).toBeNull();
    expect(Number.isNaN(Date.parse(dates.data!.myProfile.profile.bodyDataConsentAt))).toBe(false);
  });

  it('saves hideNutritionNumbers', async () => {
    const person = await signUp();
    expect((await gql('mutation{setHideNutritionNumbers(hidden:true){hideNutritionNumbers}}', {}, person.token)).data!.setHideNutritionNumbers).toEqual({ hideNutritionNumbers: true });
    expect((await gql(PROFILE, {}, person.token)).data!.myProfile.preferences).toEqual({ hideNutritionNumbers: true });
    expect((await gql('mutation{setHideNutritionNumbers(hidden:false){hideNutritionNumbers}}', {}, person.token)).data!.setHideNutritionNumbers).toEqual({ hideNutritionNumbers: false });
  });

  it('deletes body data, consent and weight history, and keeps the targets as MANUAL', async () => {
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    await gql(SAVE, { input: { preset: 'WEIGHT_LOSS', body } }, person.token);
    await gql(SAVE, { input: { preset: 'BALANCED', body: { weightKg: '78.5' } } }, person.token);
    const target = (await gql(PROFILE, {}, person.token)).data!.myProfile.goal;
    expect(target.targetSource).toBe('CALCULATED');
    expect(await rows(person.id, 'SELECT count(*)::int AS n FROM "UserWeightLog" WHERE "userId" = $1')).toEqual([{ n: 2 }]);

    const deleted = await gql('mutation{deleteBodyData{bodyDataConsented profile{heightCm weightKg birthYear gender activityLevel bodyDataConsentAt bodyDataConsentVersion} goal{targetSource calorieTarget proteinTargetG fiberTargetG proteinPerKg calorieAdjustment}}}', {}, person.token);
    expect(deleted.errors).toBeUndefined();
    expect(deleted.data!.deleteBodyData).toEqual({
      bodyDataConsented: false,
      profile: { heightCm: null, weightKg: null, birthYear: null, gender: null, activityLevel: null, bodyDataConsentAt: null, bodyDataConsentVersion: null },
      goal: { targetSource: 'MANUAL', calorieTarget: target.calorieTarget, proteinTargetG: target.proteinTargetG, fiberTargetG: target.fiberTargetG, proteinPerKg: null, calorieAdjustment: null },
    });
    expect(await rows(person.id, 'SELECT count(*)::int AS n FROM "UserWeightLog" WHERE "userId" = $1')).toEqual([{ n: 0 }]);
    expect(await rows(person.id, `SELECT count(*)::int AS n FROM "UserGoal" WHERE "userId" = $1 AND ("targetSource" <> 'MANUAL' OR "proteinPerKg" IS NOT NULL OR "calorieAdjustment" IS NOT NULL)`)).toEqual([{ n: 0 }]);
    expect((await gql(PREVIEW, { input: { preset: 'BALANCED' } }, person.token)).data!.previewEatingPlan).toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULT_CONFIRMATION_REQUIRED' });
  });

  it('keeps setGoal working, as a MANUAL goal', async () => {
    const person = await signUp();
    const denied = await gql('mutation{setGoal(input:{goalType:CUSTOM,calorieTarget:2000}){goalType}}', {}, person.token);
    expect(denied.errors?.[0]?.extensions.reason).toBe('ADULT_CONFIRMATION_REQUIRED');
    const manual = { preset: 'BALANCED', manual: { calorieTarget: 2000 } };
    const before = await snapshot(person.id);
    expect((await gql(PREVIEW, { input: { ...manual, confirmedAdult: true } }, person.token)).data!.previewEatingPlan.status).toBe('MANUAL');
    expect((await gql(SAVE, { input: manual }, person.token)).errors?.[0]?.extensions.reason).toBe('ADULT_CONFIRMATION_REQUIRED');
    expect(await snapshot(person.id)).toEqual(before);
    const result = await gql('mutation{setGoal(input:{goalType:MAINTAIN,confirmedAdult:true,calorieTarget:2000,proteinTargetG:90}){goalType targetSource calorieTarget fiberTargetG proteinPerKg calorieAdjustment}}', {}, person.token);
    expect(result.errors).toBeUndefined();
    expect(result.data!.setGoal).toEqual({ goalType: 'MAINTAIN', targetSource: 'MANUAL', calorieTarget: 2000, fiberTargetG: null, proteinPerKg: null, calorieAdjustment: null });
    const low = await gql('mutation{setGoal(input:{goalType:LOSE_WEIGHT,calorieTarget:1100}){goalType}}', {}, person.token);
    expect(low.errors?.[0]?.extensions.reason).toBe('BELOW_CALORIE_FLOOR');
  });

  it('erases a legacy minor birth date without consent and keeps its restriction', async () => {
    const person = await signUp();
    const year = Number(localDayIn(await timezoneOf(person.id), new Date()).slice(0, 4)) - 16;
    await rows(person.id, `INSERT INTO "UserProfile" (id,"userId","birthDate") VALUES ($1,$2,$3::date)
      ON CONFLICT ("userId") DO UPDATE SET "birthDate"=EXCLUDED."birthDate"`, [randomUUID(), person.id, year + '-12-31']);
    expect((await gql('mutation{deleteBodyData{bodyDataConsented}}', {}, person.token)).errors).toBeUndefined();
    expect(await rows(person.id, 'SELECT "minorRestrictionEndsYear","birthDate" FROM "UserProfile" WHERE "userId"=$1'))
      .toEqual([{ minorRestrictionEndsYear: year + 19, birthDate: null }]);
  });

  it('rejects future, impossible and implausibly old legacy birth dates before writing', async () => {
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    const update = 'mutation($input:UpdateProfileInputType!){updateProfile(input:$input){heightCm}}';
    const today = localDayIn(await timezoneOf(person.id), new Date());
    const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    const before = await snapshot(person.id);
    for (const birthDate of [tomorrow, '2099-01-01', '2001-02-29', (Number(today.slice(0, 4)) - 121) + '-01-01']) {
      const response = await gql(update, { input: { birthDate, weightKg: '70' } }, person.token);
      expect(response.errors?.[0]?.extensions.code).toBe('INVALID_BODY_DATA');
      expect(await snapshot(person.id)).toEqual(before);
    }
    expect((await gql(update, { input: { birthDate: '2000-02-29T23:30:00-04:00' } }, person.token)).errors).toBeUndefined();
    expect(await rows(person.id, 'SELECT "birthDate"::text AS day FROM "UserProfile" WHERE "userId"=$1')).toEqual([{ day: '2000-02-29' }]);
  });

  it('ignores unusable historical age evidence and can erase it with a restriction in place', async () => {
    const person = await signUp();
    const input = { preset: 'BALANCED', manual: { calorieTarget: 2000 } };
    const endsYear = new Date().getUTCFullYear() + 5;
    const check = `"UserProfile_birth_date_ck"`;
    for (const badDate of ['-infinity', 'infinity', '0001-01-01 BC', '1800-01-01']) {
      await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
      // The 0011 check rejects a future 'infinity' today; lift it in this disposable database only to stage that history.
      const stage = (sql: string, params: unknown[]) => asUser(person.id, async (db) => {
        if (badDate === 'infinity') await db.query(`ALTER TABLE "UserProfile" DROP CONSTRAINT ${check}`);
        await db.query(sql, params);
        if (badDate === 'infinity') await db.query(`ALTER TABLE "UserProfile" ADD CONSTRAINT ${check} CHECK ("birthDate" IS NULL OR "birthDate" <= CURRENT_DATE) NOT VALID`);
      });
      await stage('UPDATE "UserProfile" SET "birthDate"=$2::date,"minorRestrictionEndsYear"=NULL WHERE "userId"=$1', [person.id, badDate]);
      expect((await gql(PREVIEW, { input }, person.token)).data!.previewEatingPlan.reason).toBe('ADULT_CONFIRMATION_REQUIRED');
      expect((await gql(PREVIEW, { input: { ...input, confirmedAdult: true } }, person.token)).data!.previewEatingPlan.status).toBe('MANUAL');
      // A row still holding 'infinity' fails the reinstated check on any write that keeps it; only erasure is required to work.
      if (badDate !== 'infinity') expect((await gql('mutation{updateProfile(input:{heightCm:"170"}){heightCm}}', {}, person.token)).errors).toBeUndefined();
      await stage('UPDATE "UserProfile" SET "minorRestrictionEndsYear"=$2 WHERE "userId"=$1', [person.id, endsYear]);
      expect((await gql('mutation{deleteBodyData{bodyDataConsented}}', {}, person.token)).errors).toBeUndefined();
      expect(await rows(person.id, 'SELECT "birthDate","minorRestrictionEndsYear" FROM "UserProfile" WHERE "userId"=$1'))
        .toEqual([{ birthDate: null, minorRestrictionEndsYear: endsYear }]);
      // The cleared row satisfies the check again, so it can be validated back to its migrated state.
      if (badDate === 'infinity') await fixtures.query(`ALTER TABLE "UserProfile" VALIDATE CONSTRAINT ${check}`);
    }
  });

  it('keeps a minor restriction through a changed birth date and deletion without consent', async () => {
    const person = await signUp();
    const year = Number(localDayIn(await timezoneOf(person.id), new Date()).slice(0, 4)) - 14;
    const update = 'mutation($input:UpdateProfileInputType!){updateProfile(input:$input){birthYear}}';
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    expect((await gql(update, { input: { birthDate: year + '-01-01' } }, person.token)).errors).toBeUndefined();
    const calculated = { preset: 'BALANCED', confirmedAdult: true, body };
    expect((await gql(PREVIEW, { input: calculated }, person.token)).data!.previewEatingPlan.reason).toBe('ADULTS_ONLY');
    expect((await gql(SAVE, { input: calculated }, person.token)).errors?.[0]?.extensions.reason).toBe('ADULTS_ONLY');
    expect((await gql(update, { input: { birthDate: '1990-01-01' } }, person.token)).errors).toBeUndefined();
    await rows(person.id, 'UPDATE "UserProfile" SET "bodyDataConsentAt"=NULL,"bodyDataConsentVersion"=NULL WHERE "userId"=$1');
    expect((await gql('mutation{deleteBodyData{bodyDataConsented}}', {}, person.token)).errors).toBeUndefined();
    expect(await rows(person.id, 'SELECT "minorRestrictionEndsYear","birthDate" FROM "UserProfile" WHERE "userId"=$1'))
      .toEqual([{ minorRestrictionEndsYear: year + 19, birthDate: null }]);
    const before = await snapshot(person.id);
    const manual = { preset: 'MUSCLE_GAIN', manual: { proteinTargetG: 100 }, confirmedAdult: true };
    expect((await gql(SAVE, { input: manual }, person.token)).errors?.[0]?.extensions.reason).toBe('ADULTS_ONLY');
    expect((await gql('mutation{setGoal(input:{goalType:CUSTOM,confirmedAdult:true}){goalType}}', {}, person.token)).errors?.[0]?.extensions.reason).toBe('ADULTS_ONLY');
    expect(await snapshot(person.id)).toEqual(before);
  });

  it('requires consent for target weights, omits unconsented copies, and erases historical weights', async () => {
    const person = await signUp();
    const goal = 'mutation{setGoal(input:{goalType:CUSTOM,confirmedAdult:true,targetWeightKg:"70"}){targetWeightKg}}';
    const before = await snapshot(person.id);
    expect((await gql(goal, {}, person.token)).errors?.[0]?.extensions.code).toBe('BODY_DATA_CONSENT_REQUIRED');
    expect(await snapshot(person.id)).toEqual(before);
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    expect((await gql(goal, {}, person.token)).errors).toBeUndefined();
    await rows(person.id, 'UPDATE "UserProfile" SET "bodyDataConsentVersion"=2 WHERE "userId"=$1');
    const weights = () => rows(person.id, 'SELECT "targetWeightKg"::text AS kg FROM "UserGoal" WHERE "userId"=$1 ORDER BY "startedAt"');
    expect((await gql(SAVE, { input: { preset: 'WEIGHT_LOSS', manual: { calorieTarget: 1600 } } }, person.token)).errors).toBeUndefined();
    expect(await weights()).toEqual([{ kg: '70.00' }, { kg: null }]);
    expect((await gql('mutation{deleteBodyData{bodyDataConsented}}', {}, person.token)).errors).toBeUndefined();
    expect(await weights()).toEqual([{ kg: null }, { kg: null }]);
  });

  it('a concurrent calculated save cannot restore erased data', async () => {
    const person = await signUp();
    await gql('mutation{recordBodyDataConsent{bodyDataConsented}}', {}, person.token);
    const input = { preset: 'BALANCED', body };
    expect((await gql(SAVE, { input }, person.token)).errors).toBeUndefined();
    const [deleted, save] = await Promise.all([
      gql('mutation{deleteBodyData{bodyDataConsented}}', {}, person.token), gql(SAVE, { input }, person.token),
    ]);
    expect(deleted.errors).toBeUndefined();
    if (save.errors) expect(save.errors[0].extensions.code).toBe('BODY_DATA_CONSENT_REQUIRED');
    expect(await rows(person.id, 'SELECT "weightKg","birthDate","bodyDataConsentAt" FROM "UserProfile" WHERE "userId"=$1'))
      .toEqual([{ weightKg: null, birthDate: null, bodyDataConsentAt: null }]);
    expect((await snapshot(person.id)).weights).toEqual([]);
    expect(await rows(person.id, 'SELECT DISTINCT "targetSource"::text AS source FROM "UserGoal" WHERE "userId"=$1')).toEqual([{ source: 'MANUAL' }]);
  });
});
