# Original database approval request

**Hold all changes.** The only original query in this review read the migration metadata inside a read-only transaction with default_transaction_read_only on. On December 16, 2026, ai-kitchen-db-1 on 5433 reported 52 entries in ai_kitchen. Its volume is ai-kitchen_pgdata. The full ordered name and checksum pairs matched docs/phase0/integration/PROTECTED_LEDGER.csv, with zero active file mismatches. Repeat immediately before any approved maintenance. This is independent of the disposable unified17 database, which has 61 current migrations, no archived history and zero unvalidated constraints.

## Exact batch for separate approval

Run in filename order. The first hash is the LF checksum used by backend/scripts/migrate.mjs. The second covers the actual checkout bytes from backend/prisma/migrations. Review the entire batch together. Each file commits separately.

| SQL | SHA-256 LF | SHA-256 on disk |
|---|---|---|
| 0046_support_requests.sql | e7801c2eb575b361c588eaee58c0f6121d615f97c54db169bcba5cebbba86385 | e7801c2eb575b361c588eaee58c0f6121d615f97c54db169bcba5cebbba86385 |
| 0047_erasure_and_staff_scope.sql | f88179b481e5d84ab6ae82701b589667cbebc2510e5238da4e30fdc84955dc21 | f88179b481e5d84ab6ae82701b589667cbebc2510e5238da4e30fdc84955dc21 |
| 0048_push_session_scope.sql | c3c590b213c39cb3c5afc8bc2c57bfad48549d24bd3139cb20c4e8ac1817bd17 | c3c590b213c39cb3c5afc8bc2c57bfad48549d24bd3139cb20c4e8ac1817bd17 |
| 0049_private_receipts.sql | 32f9c66c89ab838a9ff312c168b7fbb5705a94ac8125d51e3aa70c4d878f88c0 | 32f9c66c89ab838a9ff312c168b7fbb5705a94ac8125d51e3aa70c4d878f88c0 |
| 0050_stock_replay.sql | 2045737e2b7387338b6004b23cbb63ebbd0fb7f8dbcfee5a0acb1b829624aaa4 | 2045737e2b7387338b6004b23cbb63ebbd0fb7f8dbcfee5a0acb1b829624aaa4 |
| 0051_admin_session_revocation.sql | 7afa2c01df044a8b0e8110dab6ef59391675ada4922dafdfdbc0c8a8782bfa20 | 7afa2c01df044a8b0e8110dab6ef59391675ada4922dafdfdbc0c8a8782bfa20 |
| 0052_retire_push_handle.sql | 52c14a4fa9a2f350da4d55d27c800a6faf1108179d74d0aa6b0f671e0e6c4bd8 | 52c14a4fa9a2f350da4d55d27c800a6faf1108179d74d0aa6b0f671e0e6c4bd8 |
| 0053_receipt_similarity.sql | 293d0e4bbbff702c45a51dfaacd109fb8059648b157a3629afad6b3624d87a5c | 293d0e4bbbff702c45a51dfaacd109fb8059648b157a3629afad6b3624d87a5c |
| 0054_notification_types.sql | c4f0801ed954c69174552ce5a33810b9cb77ed8eff2fd290ea6f5a863ce55bf5 | c4f0801ed954c69174552ce5a33810b9cb77ed8eff2fd290ea6f5a863ce55bf5 |
| 0055_notification_schedule.sql | f54e4a24f157a53e628737f64af72f0d62431194eda0226d448cb29f39540f4e | f54e4a24f157a53e628737f64af72f0d62431194eda0226d448cb29f39540f4e |
| 0056_meal_reminder_identity.sql | 909dc9347e4bb6629586348a6660ccaefa7d35f4c3820c0f053564597d73493c | 909dc9347e4bb6629586348a6660ccaefa7d35f4c3820c0f053564597d73493c |
| 0057_stock_dimensions.sql | 132002f57fa8e35cc393b6446e3fadfe594dd4ef8fcaabf9bbcd0fdc74c40c82 | 132002f57fa8e35cc393b6446e3fadfe594dd4ef8fcaabf9bbcd0fdc74c40c82 |

0046–0047 introduce support and erasure scopes. 0048 binds push to sessions. 0049–0051 cover receipts, stock replay and staff revocation. 0052 retires revoked handles and is potentially irreversible without restore. 0053 requires pg_trgm. 0054 must commit enum changes before 0055 creates schedules and delivery logic. 0056 adds plan revisions and 0057 changes stock thresholds and triggers. Preserve prior Google migrations, all historical identifiers and the three archived ledger rows. Expect 64 rows after applying all 12.

## Restore and switch checklist

1. Reserve a maintenance window for the full duration of drain, dump, verified restore, two migration passes, integrity comparisons, controlled switch and a second restoration if needed. Hold all writes throughout. There is no measured production downtime guarantee. Record start, cutoff and elapsed times in rehearsal and budget the full repeat plus validation before committing to an outage.
2. After separate approval, stop incoming writes, API replicas, schedulers and outbox consumers. Confirm the original host, port, volume, database, migration checksums and running sessions. Record the current application revision and secure recovery configuration including signing, JWT keys and encryption keys. Keep all backups outside Git and evidence with access restricted to the recovery operator.
3. Create a fresh custom-format dump using pg_dump -Fc -U kitchen -d ai_kitchen with PGOPTIONS set to -c default_transaction_read_only=on inside the original container. Use a unique private path, docker cp the archive into protected storage, check the exit code, compare both SHA-256 values and verify pg_restore --list. Avoid piping binary output through Windows PowerShell. Keep the original volume intact.
4. Restore the exact archive using pg_restore --exit-on-error --single-transaction into a new isolated empty PostgreSQL database with the required roles, pg_trgm, vector and matching extensions. Disable outbound services. Never start notification workers against a restored copy. Verify the archived ledger and all existing constraints. Capture only aggregates over original columns, including sorted row digests, counts of provider subjects per user, duplicate and orphan checks, household memberships, authentication links, sessions, recipes, shopping, meals and inventory. No raw personal records belong in evidence.
5. Point DATABASE_URL_MIGRATOR exclusively at that clone. Run node scripts/migrate.mjs from backend twice. Confirm 64 entries with a no-op second pass. Validate SELECT count(*) FROM pg_constraint WHERE NOT convalidated returns zero. Check foreign keys, restricted kitchen_runtime grants, support policies and notification claims. Compare each original-column digest and all Google provider-subject to user bindings. Explain every change, including any 0052 retirement. Block on unexpected drift. Test writes only against synthetic accounts in a separate fixture.
6. Obtain specific owner approval for the checked SQL and outage before targeting the original. Repeat the frozen checks and controlled migration there. Verify read-only results, switch API first and enable a single worker only after validation. Follow ROLLBACK_PLAN.md on any mismatch.

The prior protected snapshot hash 1bb0072cf55a343dc0e6b6e361b520ccf843b8864607f23be58b18c144a68f3d was rechecked. Earlier rehearsals compared 90 tables at Phase 0 and reached 64 entries with a repeat no-op at Phase 1. See docs/phase0/integration/DATABASE.md and docs/phase1/DATABASE_MIGRATION_APPROVAL.md. A new cutover-time backup and clone rehearsal remain required.
