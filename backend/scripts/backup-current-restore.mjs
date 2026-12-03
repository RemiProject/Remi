// Backs up DATABASE_URL and proves the fresh archive restores into a generated database.
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

const sourceUrl = process.env.DATABASE_URL;
if (!sourceUrl) throw new Error('DATABASE_URL is required.');
const bin = process.env.PG_BIN || 'C:\\Program Files\\PostgreSQL\\18\\bin';
const name = `bloom_backup_restore_${randomBytes(6).toString('hex')}`;
const source = new URL(sourceUrl); const admin = new URL(sourceUrl); admin.pathname = '/postgres'; const restored = new URL(sourceUrl); restored.pathname = `/${name}`;
const safe = (url) => { const value = new URL(url); value.password = ''; return value.toString(); };
const toolEnv = { ...process.env, ...(source.password ? { PGPASSWORD: decodeURIComponent(source.password) } : {}) };
const run = (file, args) => new Promise((resolve, reject) => { const child = spawn(file, args, { env: toolEnv, windowsHide: true, stdio: 'inherit' }); child.once('error', reject); child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${file} exited ${code}`))); });
const snapshot = async (url) => { const client = new pg.Client({ connectionString: url.toString() }); await client.connect(); try { return (await client.query(`SELECT (SELECT count(*)::int FROM "User") AS users, (SELECT count(*)::int FROM "UserDailyNutrition") AS nutrition, (SELECT count(*)::int FROM "_migrations") AS migrations`)).rows[0]; } finally { await client.end(); } };
const backupDir = 'D:\\Remi-backups\\bloom-current'; await mkdir(backupDir, { recursive: true }); const archive = join(backupDir, `ai_kitchen_bloom_${new Date().toISOString().replace(/[:.]/g, '-')}.dump`);
const adminClient = new pg.Client({ connectionString: admin.toString() }); let created = false;
try { const before = await snapshot(source); await run(join(bin, 'pg_dump.exe'), ['--format=custom', '--no-owner', '--no-privileges', '--file', archive, '--dbname', safe(source)]); await adminClient.connect(); await adminClient.query(`CREATE DATABASE "${name}"`); created = true; await run(join(bin, 'pg_restore.exe'), ['--no-owner', '--no-privileges', '--dbname', safe(restored), archive]); const after = await snapshot(restored); if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('Fresh restore changed protected record counts.'); console.log(JSON.stringify({ archive, before, restored: after, passed: true })); } finally { if (created) await adminClient.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`); await adminClient.end(); }
