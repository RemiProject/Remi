// Disposable migration drill: verifies 0039 from a clean schema and a restored copy.
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';

const sourceUrl = process.env.DATABASE_URL_TEST;
if (!sourceUrl || sourceUrl === process.env.DATABASE_URL) throw new Error('DATABASE_URL_TEST must name a dedicated database.');
const bin = process.env.PG_BIN || 'C:\\Program Files\\PostgreSQL\\18\\bin';
const pgDump = join(bin, process.platform === 'win32' ? 'pg_dump.exe' : 'pg_dump');
const pgRestore = join(bin, process.platform === 'win32' ? 'pg_restore.exe' : 'pg_restore');
const suffix = randomBytes(6).toString('hex');
const cleanName = `bloom_clean_${suffix}`;
const restoreName = `bloom_restore_${suffix}`;
const adminUrl = new URL(sourceUrl); adminUrl.pathname = '/postgres';
const urlFor = (name) => { const url = new URL(sourceUrl); url.pathname = `/${name}`; return url; };
const safeArg = (url) => { const arg = new URL(url); arg.password = ''; return arg.toString(); };
const sourceConnection = new URL(sourceUrl);
const toolEnv = { ...process.env, ...(sourceConnection.password ? { PGPASSWORD: decodeURIComponent(sourceConnection.password) } : {}) };
const envFor = (url) => ({ ...process.env, DATABASE_URL: url.toString(), DATABASE_URL_MIGRATOR: url.toString() });
const run = (file, args, env = process.env) => new Promise((resolve, reject) => {
  const child = spawn(file, args, { env: { ...toolEnv, ...env }, windowsHide: true, stdio: 'pipe' }); let output = '';
  child.stdout.on('data', (data) => { output += data; }); child.stderr.on('data', (data) => { output += data; });
  child.once('error', reject); child.once('exit', (code) => code === 0 ? resolve(output) : reject(new Error(`${file} exited ${code}: ${output}`)));
});
const migrate = (url) => run(process.execPath, ['scripts/migrate.mjs'], envFor(url));
const countSnapshot = async (url) => { const c = new pg.Client({ connectionString: url.toString() }); await c.connect(); try {
  const rows = await c.query(`SELECT (SELECT count(*)::int FROM "User") AS users, (SELECT count(*)::int FROM "UserDailyNutrition") AS nutrition, (SELECT count(*)::int FROM "_migrations") AS migrations`);
  return rows.rows[0];
} finally { await c.end(); } };

const admin = new pg.Client({ connectionString: adminUrl.toString() });
const temp = await mkdtemp(join(tmpdir(), 'remy-bloom-hydration-'));
let cleanCreated = false; let restoredCreated = false;
try {
  await admin.connect();
  await admin.query(`CREATE DATABASE "${cleanName}"`); cleanCreated = true;
  await migrate(urlFor(cleanName)); await migrate(urlFor(cleanName));
  const clean = await countSnapshot(urlFor(cleanName));
  if (clean.migrations < 1) throw new Error('Clean migration ledger is empty.');
  const cleanClient = new pg.Client({ connectionString: urlFor(cleanName).toString() }); await cleanClient.connect();
  const hydration = await cleanClient.query(`SELECT 1 FROM "_migrations" WHERE name='0040_hydration_preferences_and_idempotency.sql'`);
  if (hydration.rowCount !== 1) throw new Error('0040 was not recorded exactly once on the clean database.');
  await cleanClient.query(`UPDATE "_migrations" SET checksum = repeat('0', 64) WHERE name='0040_hydration_preferences_and_idempotency.sql'`);
  await cleanClient.end();
  let checksumRejected = false; try { await migrate(urlFor(cleanName)); } catch { checksumRejected = true; }
  if (!checksumRejected) throw new Error('The runner accepted a changed checksum.');

  const before = await countSnapshot(sourceUrl);
  const dump = join(temp, 'source.dump');
  await run(pgDump, ['--format=custom', '--no-owner', '--no-privileges', '--file', dump, '--dbname', safeArg(new URL(sourceUrl))]);
  await admin.query(`CREATE DATABASE "${restoreName}"`); restoredCreated = true;
  await run(pgRestore, ['--no-owner', '--no-privileges', '--dbname', safeArg(urlFor(restoreName)), dump]);
  const restoredBefore = await countSnapshot(urlFor(restoreName));
  if (JSON.stringify(before) !== JSON.stringify(restoredBefore)) throw new Error('Restore changed user, nutrition, or migration counts.');
  await migrate(urlFor(restoreName)); await migrate(urlFor(restoreName));
  const restoredAfter = await countSnapshot(urlFor(restoreName));
  const restoredClient = new pg.Client({ connectionString: urlFor(restoreName).toString() }); await restoredClient.connect();
  const required = await restoredClient.query(`SELECT count(*)::int AS count FROM "_migrations" WHERE name IN ('0039_hydration_records.sql', '0040_hydration_preferences_and_idempotency.sql')`); await restoredClient.end();
  if (restoredAfter.users !== before.users || restoredAfter.nutrition !== before.nutrition || required.rows[0].count !== 2 || restoredAfter.migrations < before.migrations + 2) throw new Error('Hydration migrations did not preserve restored records or ledger history.');
  console.log(JSON.stringify({ clean, before, restoredAfter, checksumRejected, passed: true }));
} finally {
  if (restoredCreated) await admin.query(`DROP DATABASE IF EXISTS "${restoreName}" WITH (FORCE)`);
  if (cleanCreated) await admin.query(`DROP DATABASE IF EXISTS "${cleanName}" WITH (FORCE)`);
  await admin.end(); await rm(temp, { recursive: true, force: true });
}
