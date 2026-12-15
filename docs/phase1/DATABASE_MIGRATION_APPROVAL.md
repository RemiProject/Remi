# Owner approval required

Protected ai_kitchen on ai-kitchen-db-1, port 5433, volume ai-kitchen_pgdata was left untouched. The Phase 0 ledger records 52 entries. All eight files 0046–0053 still require the [Phase 0 approval](../phase0/integration/DATABASE.md). Review Phase 1 separately in the order below. No partial all-pending run.

| File | SHA-256 of exact SQL |
|---|---|
| 0054_notification_types.sql | c4f0801ed954c69174552ce5a33810b9cb77ed8eff2fd290ea6f5a863ce55bf5 |
| 0055_notification_schedule.sql | f54e4a24f157a53e628737f64af72f0d62431194eda0226d448cb29f39540f4e |

0054 commits six enum additions before 0055 uses them. 0055 adds nullable notification metadata, indexed live lookups, private schedules, password-change events, stock cycles and triggers, candidate and audience views, worker checks and delivery functions. No historical business-row rewrite. Existing identifiers and checksums stay intact. Use the authorized migrator with existing kitchen_runtime role, function ownership, extension prerequisites and a locked-down public schema. Keep the service role restricted.

Fresh r1fresh on PostgreSQL 18 port 55481 was migrated and seeded independently. The Phase 0 protected snapshot SHA-256 1bb0072cf55a343dc0e6b6e361b520ccf843b8864607f23be58b18c144a68f3d was verified, restored into r1restore using pg_restore --single-transaction and migrated to 62 entries. Repeat was a no-op. A transaction attempting duplicate 0055 failed at the existing schedule table. The database retained 62 entries and zero unvalidated constraints. Connections to that private clone were disabled. No protected data is packaged.

Before authorized cutover, stop writes and workers, create and hash a fresh restricted backup, restore and rehearse it. Compare counts and digests of historical columns, verify role grants, then check SELECT name,checksum FROM _migrations ORDER BY name and SELECT count(*) FROM pg_constraint WHERE NOT convalidated. Run disposable integration tests on a separate seeded fixture. Reserve time for restore. On failure keep traffic closed, inspect the last committed file and restore into a private replacement or rehearse a forward repair. Never edit old migration checksums, remove shared extensions or replay the entire batch blindly.
