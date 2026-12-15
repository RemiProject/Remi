# Phase 1 verification

Implementation 51a8dc27d25176dc104957bb858519b36a3e8be2 on [draft PR 42](https://github.com/RemiProject/Remi/pull/42). [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49590142234) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49590142897) both passed. CI includes the notification SQL drill and schema freshness check.

| Local check | Observed |
|---|---|
| Backend build, typecheck, lint | Passed |
| Backend unit | 482 passed in 56 files including simulated FCM and APNs, delivery fencing and permanent failures |
| Database Vitest | Email verification 20, password reset 31, catalogue 7, hydration 16, eating plans 22. Total 96 passed |
| Existing integration scripts | Phase 5, 6, 7, 10, safety categories, personal recipe DB, staff support passed |
| Additional checks | Receipt rollback, replay, restart, API outage recovery 200/503/200 and 12 ms recovery in local harness |
| Mobile | Typecheck and lint passed. 704 tests passed, zero skipped with live loopback API |
| Support checks | Expo Go guard, launch, navigation, team, logout dialog, bloom domain and 17 hardware operations passed |
| Native Android | ARM64 build and Java owner regression passed. Gradle :app:testDebugUnitTest completed with NO-SOURCE. No device pass |

Initial reruns exposed a missing Home mock, CORS on the wrong harness, duplicate bell glyph, settings validation decorators and a native namespace mismatch. Corrected and reran affected checks. The API test confirmed unauthenticated and peer denial, two-session badge convergence, pagination, settings isolation, read and bulk read, device ownership and simulated provider retry on a restarted worker.

Use PostgreSQL 18 with the existing extensions, test roles and seeds. Local harness guards require NODE_ENV=test, separate unused DATABASE_URL, matching DATABASE_URL_TEST and DATABASE_URL_MIGRATOR for 127.0.0.1:55481/r1fresh and S3_ENDPOINT http://127.0.0.1:58381 with S3_BUCKET remi-r1-qa. Use random JWT secrets, notes keyring and local storage credentials as in backend CI. Keep worker loops and real provider settings off. Start node scripts/phase1-qa.mjs --serve from backend. Run node scripts/verify-phase1-api.mjs in another test process. Use psql with ON_ERROR_STOP=1 on backend/scripts/verify-notification-scheduling.sql and docs/phase1/EXTRA_CHECKS.sql on disposable data only. Both SQL trials roll back.

The database checks covered repeated sweeps, date changes, zero stock, replenishment, meal edits and deletion, shopping completion, hydration goal and disable, password change, invitation revocation, peer purchases, membership loss, quiet boundaries, Cairo and New York, timezone changes, stale claims and exhaustion. The API fixture leaves synthetic data in the disposable database. Earlier Phase 0 scripts were locally scoped to the new DB, bucket and unused test port. No production accounts or real provider calls.
