# Phase 1 verification

**Preview update** · [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49616787038) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49616787201) passed on bcfd3d2f05bed7e0d7231acbd28e60d0e77357ed. Local backend build, typecheck and lint passed. 514 unit tests in 57 files passed including both languages, fallback values, counts, adapters and privacy. Database suites passed 20 + 31 + 7 + 16 + 22 checks and the scheduling SQL drill on r1fresh. Mobile typecheck, lint and 706 tests passed with zero skipped. [Physical results](PREVIEW_ACCEPTANCE.md).

## Earlier baseline

Final implementation on [draft PR 42](https://github.com/RemiProject/Remi/pull/42). [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49608478501) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49608478836) passed on 0e91a8b394d287b40a3a750c1cf3fc8817f0f805. CI includes the notification SQL drill and schema freshness check.

| Local check | Observed |
|---|---|
| Backend build, typecheck, lint | Passed |
| Backend unit | 482 passed in 56 files including simulated FCM and APNs, delivery fencing and permanent failures |
| Database Vitest | Email verification 20, password reset 31, catalogue 7, hydration 16, eating plans 22. Total 96 passed |
| Existing integration scripts | Phase 5, 6, 7, 10, safety categories, personal recipe DB, staff support passed |
| Additional checks | Receipt rollback, replay, restart, API outage recovery 200/503/200 and 14 ms recovery in local harness |
| Mobile | Typecheck and lint passed. 706 tests passed, zero skipped with live loopback API |
| Support checks | Expo Go guard, launch, navigation, team, logout dialog, bloom domain and 17 hardware operations passed |
| Native Android | ARM64 build and Java owner regression passed. Gradle :app:testDebugUnitTest completed with NO-SOURCE. Physical results in NATIVE_ACCEPTANCE.md |

Initial reruns exposed a missing Home mock, CORS on the wrong harness, duplicate bell glyph, settings validation decorators and a native namespace mismatch. Corrected and reran affected checks. The API test confirmed unauthenticated and peer denial, two-session badge convergence, pagination, settings isolation, read and bulk read, device ownership and simulated provider retry on a restarted worker.

Use PostgreSQL 18 with the existing extensions, test roles and seeds. Local harness guards require NODE_ENV=test, separate unused DATABASE_URL, matching DATABASE_URL_TEST and DATABASE_URL_MIGRATOR for 127.0.0.1:55481/r1fresh and S3_ENDPOINT http://127.0.0.1:58381 with S3_BUCKET remi-r1-qa. Use random JWT secrets, notes keyring and local storage credentials as in backend CI. Keep worker loops and real provider settings off. Start node scripts/phase1-qa.mjs --serve from backend. Run node scripts/verify-phase1-api.mjs in another test process. Use psql with ON_ERROR_STOP=1 on backend/scripts/verify-notification-scheduling.sql and docs/phase1/EXTRA_CHECKS.sql on disposable data only. Both SQL trials roll back.

The database checks covered repeated sweeps, date changes, zero stock, replenishment, meal edits and deletion, shopping completion, hydration goal and disable, password change, invitation revocation, peer purchases, membership loss, quiet boundaries, Cairo and New York, timezone changes, stale claims and exhaustion. The API fixture leaves synthetic data in the disposable database. Earlier Phase 0 scripts were locally scoped to the new DB, bucket and unused test port. The deterministic regression suite used no production accounts or real sender. See DELIVERY_TRIALS.csv for the separate live provider run.

## Closure reruns

The clean r1live install reached 61 ledger entries. The original Phase 1 test database had two pre-existing PENDING provider_error fixtures that competed for a global claim. The first phase10 run there failed its first-claim assertion. A clean migrated and seeded r1reg passed the unchanged suite including concurrent claim exclusion, invalid token retirement and disabled channel suppression. Backend CI independently passed from scratch. The expanded rollback suite passed five units, unrelated meal independence and revision changes. See LOW_STOCK_AND_MEALS.md.

The phone exposed a recursive Expo token event. Added a native-event mock regression, fixed registration and retested the final APK in all three states. Local backend audit returned no findings. Mobile still reports seven moderate advisories, zero high or critical. No forced upgrades. The 17 operation checks and support scripts were rerun during closure. The earlier native Gradle NO-SOURCE check is historical. Final integration evidence is the installed binary and the actual Android tests described in NATIVE_ACCEPTANCE.md.
