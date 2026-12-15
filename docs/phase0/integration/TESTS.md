# Regression record

Windows, Node 24.21.0, backend pnpm 10.0.0, mobile pnpm 10.34.8, PostgreSQL 18, AMD Ryzen 5 5600H, 16 GB. Integrated implementation a70cbdeeb9d36ba5762ba61be3f542391bd41dd3. Final QA used r0fresh on loopback 55481, S3 on 58381 and API 3101. See backend/TEST_EVIDENCE.md for random environment key requirements. No worker loops or external sends. Use a separate unused primary database setting during tests. Do not supply credentials to the mobile client.

| Combined local run | Result |
|---|---|
| Backend build / lint / types | All passed |
| Unit | 475 passed in 56 files |
| Database email verification / password reset / catalogue / hydration / eating plans | 20 / 31 / 7 / 16 / 22 |
| Mobile build checks | ESLint and TypeScript passed |
| Mobile Node tests | 699 passed, zero skipped including live API, health, auth guard and Expo web CORS |
| Hardware | 41 voice prototype tests, 17 firmware operation validations |
| Synthetic API | Live catalogue hint, receipt rollback, concurrent replay, altered requests, restart and personal recipes passed |
| Staff, phase5, phase6, phase7, phase10, safety-categories, personal-recipes-db | Exit 0 |
| Outage | Liveness 200 and readiness 200/503/200, recovery 28 ms |
| Mobile support scripts | Expo Go push, launch, navigation, team, logout dialog, domain and nutrition contract passed |

Commands used across the integration commits, from the indicated package directories. The final shared-rule extraction was covered by a fresh backend build, types, lint, units, five database suites, schema/API and full live mobile run. Staff and domain scripts ran on the preceding identical behavior before extraction. Mobile lint and types ran after the last mobile edit. Hardware checks ran on the merged sources before backend-only adjustments. No additional counts for retries.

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

The nutrition probe initially lacked an endpoint then encountered disabled introspection. It passed on the explicitly enabled isolated service. The device server was subsequently restarted with introspection off. The outage script initially collided with the live harness. A later build temporarily removed dist, interrupting password reset and catalogue suites. Both were rerun sequentially. ESLint caught a private cross-module import, corrected with a shared pure rule. No assertions were disabled. Local catalogue sample 200 requests at concurrency 8, zero errors, p50/p95/p99 24.18/47.44/57.72 ms. Separate 120 SQL reads 0.91/2.11/6.70 ms. These are local samples only.
