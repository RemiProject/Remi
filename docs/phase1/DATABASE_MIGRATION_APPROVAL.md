# Owner approval required

The preview update uses the existing schedule JSON and adds no migration.

Protected ai_kitchen on ai-kitchen-db-1, port 5433, volume ai-kitchen_pgdata was left untouched. The Phase 0 ledger records 52 entries. All eight files 0046–0053 still require the [Phase 0 approval](https://github.com/RemiProject/Remi/blob/bcfd3d2f05bed7e0d7231acbd28e60d0e77357ed/docs/phase0/integration/DATABASE.md). Review Phase 1 separately in the order below. No partial all-pending run.

| File | SHA-256 of exact SQL |
|---|---|
| 0054_notification_types.sql | c4f0801ed954c69174552ce5a33810b9cb77ed8eff2fd290ea6f5a863ce55bf5 |
| 0055_notification_schedule.sql | f54e4a24f157a53e628737f64af72f0d62431194eda0226d448cb29f39540f4e |
| 0056_meal_reminder_identity.sql | 909dc9347e4bb6629586348a6660ccaefa7d35f4c3820c0f053564597d73493c |
| 0057_stock_dimensions.sql | 132002f57fa8e35cc393b6446e3fadfe594dd4ef8fcaabf9bbcd0fdc74c40c82 |

0054 commits six enum additions before 0055 uses them. 0055 adds nullable notification metadata, indexed live lookups, private schedules, password-change events, stock cycles and triggers, candidate and audience views, worker checks and delivery functions. No historical business-row rewrite. Existing identifiers and checksums stay intact. Use the authorized migrator with existing kitchen_runtime role, function ownership, extension prerequisites and a locked-down public schema. Keep the service role restricted.

Fresh r1fresh on PostgreSQL 18 port 55481 was migrated and seeded independently. The Phase 0 protected snapshot SHA-256 1bb0072cf55a343dc0e6b6e361b520ccf843b8864607f23be58b18c144a68f3d was verified, restored into r1restore using pg_restore --single-transaction and migrated to 62 entries. Repeat was a no-op. A transaction attempting duplicate 0055 failed at the existing schedule table. The database retained 62 entries and zero unvalidated constraints. Connections to that private clone were disabled. No protected data is packaged.

Before authorized cutover, stop writes and workers, create and hash a fresh restricted backup, restore and rehearse it. Compare counts and digests of historical columns, verify role grants, then check SELECT name,checksum FROM _migrations ORDER BY name and SELECT count(*) FROM pg_constraint WHERE NOT convalidated. Run disposable integration tests on a separate seeded fixture. Reserve time for restore. On failure keep traffic closed, inspect the last committed file and restore into a private replacement or rehearse a forward repair. Never edit old migration checksums, remove shared extensions or replay the entire batch blindly.

## Additional approvals for live closure

0056 requires 0055. It adds nullable PlannedMeal.reminderRevision and Meal.confirmedPlanRevision, a partial unique index, a revision trigger, authenticated notification_plan and a replacement candidate view. It does not backfill completion. 0057 requires 0056 and preserves the new matching rules while replacing the stock predicate and replenishment trigger logic. Existing settings without mass or volume limits remain opted out. New client and server depend on these functions. Require explicit approval of both additions before running the complete pending chain on the protected system.

On 15 December the fresh live QA database reached 61 entries. A new isolated restoration of the same verified backup into r1closecopy reached 64 including archived history and the second migration invocation was a no-op. Connections to the protected-data copy were disabled. The previous 62-entry run above predates closure. Migrations 0046 through 0057 remain unapplied by this work on the protected system.
