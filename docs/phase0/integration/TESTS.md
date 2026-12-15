# Regression record

Windows, Node 24.21.0, backend pnpm 10.0.0, mobile pnpm 10.34.8, PostgreSQL 18, AMD Ryzen 5 5600H, 16 GB. Integrated implementation 17164a6f59f7ba60b01dbcc00d4c639c8cfc1427. Final QA used r0fresh on loopback 55481, S3 on 58381 and API 3101. See backend/TEST_EVIDENCE.md for random environment key requirements. No worker loops or external sends. Use a separate unused primary database setting during tests. Do not supply credentials to the mobile client.

| Combined local run | Result |
|---|---|
| Backend build / lint / types | All passed |
| Unit | 475 passed in 56 files |
| Database email verification / password reset / catalogue / hydration / eating plans | 20 / 31 / 7 / 16 / 22 |
| Mobile build checks | ESLint and TypeScript passed |
| Mobile Node tests | 702 passed, zero skipped including live API, health, auth guard and Expo web CORS |
| Hardware | 41 voice prototype tests, 17 firmware operation validations |
| Synthetic API | Live catalogue hint, receipt rollback, concurrent replay, altered requests, restart and personal recipes passed |
| Staff, phase5, phase6, phase7, phase10, safety-categories, personal-recipes-db | Exit 0 |
| Outage | Liveness 200 and readiness 200/503/200, recovery 12 ms |
| Mobile support scripts | Expo Go push, launch, navigation, team, logout dialog, and domain passed. Nutrition probe was historical |

The following command list includes earlier setup and the nutrition introspection probe for reproducibility. Closure reused the seeded r0fresh database. The live Nest harness ran the mobile suite. Hardware commands verified operations and voice scripts only.

```powershell
# backend
pnpm.cmd install --frozen-lockfile --ignore-scripts
pnpm.cmd run db:generate
node scripts/migrate.mjs
pnpm.cmd run seed
pnpm.cmd run seed:catalog
pnpm.cmd run seed:safety
pnpm.cmd run data:import
pnpm.cmd run build
pnpm.cmd run typecheck
pnpm.cmd run lint
pnpm.cmd run test
foreach ($s in 'email-verification','password-reset','catalog-search','hydration','eating-plans') { pnpm.cmd exec vitest run --configLoader native --config vitest.$s.config.ts }
foreach ($s in 'phase0-qa','staff-support','phase0-outage','phase5','phase6','phase7','phase10','safety-categories','personal-recipes-db','phase0-mobile') { node scripts/verify-$s.mjs }
pnpm.cmd audit --json
pnpm.cmd audit --prod --json
# mobile-app
pnpm.cmd install --frozen-lockfile --config.node-linker=hoisted
pnpm.cmd run lint
pnpm.cmd run typecheck
pnpm.cmd audit --json
node scripts/test-push-expo-go.mjs
foreach ($s in 'launch','navigation','team','logout-dialog','bloom-domain') { pnpm.cmd run test:$s }
# With loopback QA running and GRAPHQL_INTROSPECTION=true for this contract only
$env:EXPO_PUBLIC_API_URL='http://127.0.0.1:3101'
node scripts/check-nutrition-api-contract.mjs
# harness starts Nest, sets REMY_TEST_API_URL and runs
node --test --test-concurrency=3 scripts/test-*.cjs
# root
node hardware/tools/check_queries.mjs D:/R0/backend
# hardware/voice-prototype
npm.cmd ci --ignore-scripts --no-fund --no-audit
npm.cmd test
```

Closure reruns corrected an effect lint error and a test count for the third locked receipt control. The final suite had no skips. Staff checks included expired push families and revocation-only proof replay. The 200-call API sample at concurrency 8 returned zero errors and p50/p95/p99 of 26.63/67.24/87.28 ms. Separate 120 SQL samples returned 0.89/1.11/1.45 ms. These local numbers do not establish capacity. Backend and mobile hosted CI passed on the implementation. See MASTER.md for the run URLs.
