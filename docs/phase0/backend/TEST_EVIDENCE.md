# Test evidence | 15 December 2026

Tested implementation tree 0e46c033513ab51f156827c10fef4fb86246fcc2. The following local runs used Windows PowerShell, Node 24.21.0 and pnpm 10.0.0 from the backend package. The QA PostgreSQL server was pinned by image ID in DATABASE_BACKUP_AND_RECOVERY.md. Objects used chrislusf/seaweedfs@sha256:4e61d15fd35994cb1e43e1e553dff106794841fd9a99ade2fc8c8bfce4d7872d and private synthetic keys on loopback port 58381.

## Preconditions and commands

Create a unique, private QA PostgreSQL cluster with pg_stat_statements preloaded. Configure DATABASE_URL_TEST and DATABASE_URL_MIGRATOR for p0fresh on 127.0.0.1 port 55481, with a separate unused DATABASE_URL. Use NODE_ENV=test, PORT=3101, S3_BUCKET=phase0-b497, S3_ENDPOINT=http://127.0.0.1:58381, S3_FORCE_PATH_STYLE=true, S3_AUTO_CREATE_BUCKET=true, GRAPHQL_EMIT_SCHEMA=false, ENABLE_OUTBOX_POLLER=false and RUN_BACKGROUND_JOBS=false. Use one-off random keys, no external mail, OAuth or provider secrets, a loopback-only mail sink and no real accounts. The QA script emits the canonical schema during its run. It checks the active environment before starting. Keep source, restore and mobile credentials out of these shells.

Run from backend/ with Windows pnpm.cmd. Fresh installation used a new empty database. Use only the disposable database URL as DATABASE_URL during migration, seed and import. Restore the separate unused URL for tests. For legacy support tests select p0legacy as the test/migrator database, then return to p0fresh.

```powershell
pnpm.cmd install --frozen-lockfile --ignore-scripts --reporter=append-only
pnpm.cmd run db:generate
node scripts/migrate.mjs
node scripts/migrate.mjs
pnpm.cmd run seed
pnpm.cmd run seed:catalog
pnpm.cmd run seed:safety
pnpm.cmd run data:import
pnpm.cmd run build
pnpm.cmd run typecheck
pnpm.cmd run lint
pnpm.cmd run test
node scripts/verify-phase0-qa.mjs
node scripts/verify-staff-support.mjs
pnpm.cmd exec vitest run --configLoader native --config vitest.email-verification.config.ts
pnpm.cmd exec vitest run --configLoader native --config vitest.password-reset.config.ts
pnpm.cmd exec vitest run --configLoader native --config vitest.catalog-search.config.ts
pnpm.cmd exec vitest run --configLoader native --config vitest.hydration.config.ts
pnpm.cmd exec vitest run --configLoader native --config vitest.eating-plans.config.ts
node scripts/verify-phase5.mjs
node scripts/verify-phase6.mjs
node scripts/verify-phase7.mjs
node scripts/verify-phase10.mjs
node scripts/verify-safety-categories.mjs
node scripts/verify-personal-recipes-db.mjs
node scripts/verify-phase0-outage.mjs
pnpm.cmd audit --json
pnpm.cmd audit --prod --json
```

| Final run | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Unit, 56 files | 475 | 0 | 0 |
| Email verification | 20 | 0 | 0 |
| Password reset | 31 | 0 | 0 |
| Catalog search | 7 | 0 | 0 |
| Hydration and support | 16 | 0 | 0 |
| Eating plans | 22 | 0 | 0 |
| Voice prototype | 41 | 0 | 0 |
| Firmware GraphQL validation | 17 | 0 | 0 |

Build, typecheck and ESLint exited zero. Six standalone domain scripts exited zero. The staff script exited zero against each synthetic schema. The additional API test validates schema, runs verify-personal-recipes.mjs, checks receipt rollback and concurrent idempotency, samples the API and SQL, verifies shutdown and restart, and exits zero. The outage test passed. Standalone assertions are not counted in the Vitest totals. A repeated run of a suite is counted once. Hosted CI, provider delivery, browser portal, firmware compilation, physical-device testing and combined APK validation were outside these counts.

From the worktree root, node hardware/tools/check_queries.mjs D:\Remi-Phase0-Backend\backend validated every firmware operation. From hardware/voice-prototype, npm.cmd ci --ignore-scripts --no-fund --no-audit, npm.cmd audit --json and npm.cmd test exited zero.

## Findings during execution

Initial lint rejected two relative imports. Changed them to project aliases. One unit test expecting no notes keyring inherited the generated QA environment. The fixture now supplies an explicit empty keyring, preserving its refusal assertion. The first receipt concurrency trial failed IDEMPOTENCY_KEY_REUSED against defaulted purchase/expiry dates. Migration 0050 and an input hash fixed this and the final positive, conflict and rollback checks passed. A deliberate duplicate SQL execution failed with 42710 as expected. The recovery drill intentionally injected private storage failures. No final test was disabled or marked skipped.

Source evidence and raw local logs are kept separate. No raw private data, authentication material, database dump or signing key is included here.
