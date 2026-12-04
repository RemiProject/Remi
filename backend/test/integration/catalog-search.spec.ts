import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@/generated/client.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { PrismaService } from '@/platform/db/prisma.service.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { PrismaCatalogRepository, catalogSearchFoldSql } from '@/modules/catalog/infrastructure/repositories/prisma-catalog.repository.js';
import { SearchFoodsHandler } from '@/modules/catalog/application/queries/search-foods.handler.js';
import { SearchFoodsQuery } from '@/modules/catalog/application/queries/search-foods.query.js';
import { normalizeCatalogSearch, normalizeFoodAlias } from '@/modules/catalog/domain/search-text.js';

// Every run owns a NEW database, never DATABASE_URL or a pre-existing shared test database.
const databaseName = `remi_catalog_search_test_${randomBytes(8).toString('hex')}`;
let admin: pg.Pool;
let fixtures: pg.Pool;
let prisma: PrismaService;
let handler: SearchFoodsHandler;
let databaseCreated = false;
let app: INestApplication;
let apiUrl: string;

// Fixed ids so ties (equal rank) have a known id order.
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
// [n, English name, Arabic primary alias, extra English alias, archived]
const catalog: Array<[number, string, string | null, string | null, boolean]> = [
  [1, 'rice', 'أرز', null, false],
  [2, 'brown rice', 'أرز بني', null, false],
  [3, 'rice flour', 'دقيق أرز', null, false],
  [4, 'licorice', null, null, false],
  [5, 'coffee', 'قهوة', null, false],
  [6, 'tomato paste', 'صلصة الطماطم', null, false],
  [7, 'semolina halva', 'حلوى السميد', null, false],
  [8, '7 up soda', '\u0667 أب', null, false],
  [9, '100% juice', null, null, false],
  [10, 'old rice', 'أرز قديم', null, true],
  [11, 'basmati rice', 'أرز بسمتي', 'basmati', false],
];

beforeAll(async () => {
  const source = process.env.DATABASE_URL_MIGRATOR || process.env.DATABASE_URL;
  if (!source || process.env.NODE_ENV === 'production') throw new Error('Local migration credentials are required for the disposable integration database.');
  const url = new URL(source);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('Integration tests require a loopback PostgreSQL host.');
  admin = new pg.Pool({ connectionString: source, max: 1 });
  if (!/^remi_catalog_search_test_[a-f0-9]{16}$/.test(databaseName)) throw new Error('Unsafe test database name.');
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  databaseCreated = true;
  url.pathname = `/${databaseName}`;
  const dedicatedUrl = url.toString();
  const env = { ...process.env, DATABASE_URL: dedicatedUrl, DATABASE_URL_MIGRATOR: dedicatedUrl };
  execFileSync(process.execPath, ['scripts/migrate.mjs'], { env, stdio: 'pipe', timeout: 90_000 });
  execFileSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'prisma/seed/reference.seed.ts'], { env, stdio: 'pipe', timeout: 30_000 });
  fixtures = new pg.Pool({ connectionString: dedicatedUrl });
  const languages = new Map((await fixtures.query('SELECT id, code FROM "Language" WHERE code IN ($1, $2)', ['en', 'ar'])).rows.map(row => [row.code, row.id]));
  const categoryId = (await fixtures.query('SELECT id FROM "FoodCategory" ORDER BY code LIMIT 1')).rows[0].id;
  for (const [n, name, arabic, english, archived] of catalog) {
    await fixtures.query('INSERT INTO "Food" (id, "categoryId", name, "defaultUnit", "archivedAt") VALUES ($1, $2, $3, $4, $5)',
      [id(n), categoryId, name, 'GRAM', archived ? new Date() : null]);
    const aliases = [...(arabic ? [['ar', arabic]] : []), ...(english ? [['en', english]] : [])];
    for (const [language, alias] of aliases) {
      await fixtures.query('INSERT INTO "FoodAlias" (id, "foodId", "languageId", alias, "isPrimary") VALUES (gen_random_uuid(), $1, $2, $3, true)',
        [id(n), languages.get(language), alias]);
    }
  }
  // Read through the actual non-superuser API role, not the migration role.
  url.searchParams.set('options', '-c role=kitchen_runtime');
  const config = { env: { ...new AppConfigService().env, DATABASE_URL: url.toString() } } as AppConfigService;
  prisma = new PrismaService(config);
  await prisma.$connect();
  handler = new SearchFoodsHandler(new TransactionRunner(prisma), new PrismaCatalogRepository());
  // The compiled app, as production runs it. GRAPHQL_EMIT_SCHEMA is off so schema.graphql is never rewritten.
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
  await app?.close();
  await prisma?.$disconnect();
  await fixtures?.end();
  if (databaseCreated) await admin.query(`DROP DATABASE "${databaseName}"`);
  await admin?.end();
});

const names = async (search: string | undefined, first = 50) =>
  (await handler.execute(new SearchFoodsQuery(search, first, undefined))).nodes.map(food => food.name);
const nameOf = (n: number) => catalog.find(row => row[0] === n)![1];
const cursor = (text: string) => Buffer.from(text).toString('base64url');

type GqlResult = { data?: { foods: { nodes: Array<{ id: string; name: string }>; hasNextPage: boolean; endCursor: string | null } } | null; errors?: Array<{ extensions: { code: string } }> };
async function foods(search: string | null, first: number, after: string | null): Promise<GqlResult> {
  const response = await fetch(apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    query: 'query($search:String,$first:Int!,$after:String){foods(search:$search,first:$first,after:$after){nodes{id name} hasNextPage endCursor}}',
    variables: { search, first, after },
  }) });
  return response.json() as Promise<GqlResult>;
}

describe('catalog search against Postgres', () => {
  it('the SQL fold equals the TypeScript normalizer for every Arabic, invisible, whitespace and ASCII input', async () => {
    const inputs: string[] = [];
    for (let code = 0x0600; code <= 0x06ff; code++) inputs.push(`ب${String.fromCodePoint(code)}ب`, String.fromCodePoint(code));
    for (let code = 0x20; code <= 0x7e; code++) inputs.push(`a${String.fromCodePoint(code)}B`);
    for (const code of [0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x85, 0xa0, 0x1680, 0x2000, 0x200a, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f,
      0x2028, 0x2029, 0x202a, 0x202e, 0x2066, 0x2069, 0x3000, 0x061c, 0xfeff]) inputs.push(` x${String.fromCodePoint(code)}${String.fromCodePoint(code)}y `);
    inputs.push(...catalog.flatMap(([, name, arabic, english]) => [name, arabic ?? '', english ?? '']),
      'أُرز', 'إرز', 'آرز', '\u0671رز', 'مستشفى', 'شا\u06CC', '\u06F1\u06F2\u06F3', '\uFEB7\uFE8E\uFEF1', 'مؤكد', '  Rice\t\nFLOUR  ', 'Crème Brûlée');
    const rows = await prisma.$queryRaw<Array<{ ord: number; base: string; folded: string }>>(Prisma.sql`
      SELECT t.ord::int AS ord, normalize_food_alias(t.value) AS base, ${catalogSearchFoldSql(Prisma.sql`normalize_food_alias(t.value)`)} AS folded
      FROM unnest(${inputs}::text[]) WITH ORDINALITY AS t(value, ord) ORDER BY t.ord`);
    expect(rows).toHaveLength(inputs.length);
    const differences = rows.filter(row => row.base !== normalizeFoodAlias(inputs[row.ord - 1]!) || row.folded !== normalizeCatalogSearch(inputs[row.ord - 1]!))
      .map(row => ({ input: [...inputs[row.ord - 1]!].map(char => char.codePointAt(0)!.toString(16)).join(' '), sql: row.folded, ts: normalizeCatalogSearch(inputs[row.ord - 1]!) }));
    expect(differences).toEqual([]);
    // The stored generated column is layer 1 of the same normalizer.
    const stored = (await fixtures.query('SELECT alias, "aliasNormalized" FROM "FoodAlias"')).rows;
    for (const row of stored) expect(row.aliasNormalized, row.alias).toBe(normalizeFoodAlias(row.alias));
  });

  it('matches English names and Arabic aliases in either language, with spelling variants folded', async () => {
    expect(await names('أرز')).toEqual(['rice', 'brown rice', 'basmati rice', 'rice flour']);
    for (const variant of ['ارز', 'إرز', 'آرز', 'أُرز']) expect(await names(variant), variant).toEqual(await names('أرز'));
    expect(await names('قهوه')).toEqual(['coffee']);
    expect(await names('COFFEE')).toEqual(['coffee']);
    expect(await names('حلوي')).toEqual(['semolina halva']);
    expect(await names('طماطم')).toEqual(['tomato paste']);
    for (const variant of ['7 أب', '\u0667 اب', '\u06F7 اب']) expect(await names(variant), variant).toEqual(['7 up soda']);
    expect(await names('basmati')).toEqual(['basmati rice']);
    expect(await names('\u2066قهوة\u2069')).toEqual(['coffee']);
  });

  it('ranks exact, then prefix, then word prefix, then contains, ties by id; archived foods never match', async () => {
    expect(await names('rice')).toEqual(['rice', 'rice flour', 'brown rice', 'basmati rice', 'licorice']);
    expect(await names('rice')).not.toContain('old rice');
    expect(await names('flour')).toEqual(['rice flour']);
    expect(await names('soda')).toEqual(['7 up soda']);
  });

  it('pages through ranked results with opaque (rank, id) cursors and rejects foreign cursors', async () => {
    const seen: string[] = [];
    let after: string | undefined;
    let pages = 0;
    do {
      const page = await handler.execute(new SearchFoodsQuery('rice', 2, after));
      seen.push(...page.nodes.map(food => food.name));
      after = page.hasNextPage ? page.endCursor! : undefined;
      pages++;
    } while (after);
    expect(pages).toBe(3);
    expect(seen).toEqual(await names('rice'));
    const invalid = { code: 'INVALID_CURSOR' };
    await expect(handler.execute(new SearchFoodsQuery('rice', 2, cursor(id(1))))).rejects.toMatchObject(invalid);
    await expect(handler.execute(new SearchFoodsQuery(undefined, 2, cursor(`0:${id(1)}`)))).rejects.toMatchObject(invalid);
  });

  it('treats %, _ and backslash in the search term as literal characters', async () => {
    expect(await names('%')).toEqual(['100% juice']);
    expect(await names('100%')).toEqual(['100% juice']);
    for (const term of ['_', 'r_ce', 'r%e', '\\', '%\\']) expect(await names(term), term).toEqual([]);
  });

  it('without a search term keeps id order and id-only cursors, as before', async () => {
    const page = await handler.execute(new SearchFoodsQuery(undefined, 3, undefined));
    expect(page.nodes.map(food => food.id)).toEqual([id(1), id(2), id(3)]);
    expect(page.endCursor).toBe(cursor(id(3)));
    const next = await handler.execute(new SearchFoodsQuery('   ', 50, page.endCursor!));
    expect(next.nodes.map(food => food.id)).toEqual([4, 5, 6, 7, 8, 9, 11].map(id));
    expect(next.hasNextPage).toBe(false);
  });

  it('serves the same results and cursors through GraphQL foods(search:)', async () => {
    const first = await foods('أرز', 2, null);
    expect(first.errors).toBeUndefined();
    expect(first.data!.foods.nodes.map(food => food.name)).toEqual(['rice', 'brown rice']);
    expect(first.data!.foods.hasNextPage).toBe(true);
    const second = await foods('أرز', 2, first.data!.foods.endCursor);
    expect(second.data!.foods.nodes.map(food => food.name)).toEqual(['basmati rice', 'rice flour']);
    expect(second.data!.foods.hasNextPage).toBe(false);
    expect((await foods('rice', 2, cursor(id(1)))).errors?.[0]?.extensions.code).toBe('INVALID_CURSOR');
    const all = await foods(null, 50, null);
    expect(all.data!.foods.nodes.map(food => food.name)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 11].map(nameOf));
  });
});
