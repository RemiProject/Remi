# Database rehearsal and approval register

Owner approval is pending for all eight files. This supersedes the independent six-file package. Review APPROVAL_HASHES.csv and sql/ for the exact bytes. Apply only in filename order after the audited active chain through 0045, with all earlier files treated as prerequisites. The runner checks the ledger and commits each file separately under its advisory lock. Use an isolated migrator with extension and role rights. Never copy archived SQL into the runner.

| File | Schema, permissions and data impact | Verification on a copy |
|---|---|---|
| 0046 | Converges SupportRequest, SupportMessage, SupportAssignment and restricted staff permissions. Legacy audit remains restricted. No administrative promotion. | Inspect policies on the three tables and rerun customer, peer, assignee and internal note tests. |
| 0047 | Adds missing nullable User names and UserAvatar if absent. Limits hash reads and avatar access. No personal data backfill. | Confirm split columns and staff denial on direct hash read. |
| 0048 | Nullable UserDevice.sessionFamilyId and Session revocation trigger. Existing bindings remain null until registration. | Revoke synthetic session and inspect associated device. |
| 0049 | Restrictive receipt Image ownership and erasure policies. No row rewrite. | Check uploader success and peer denial. |
| 0050 | Adds nullable FoodEvent.batchInputHash and format check. Historical requests cannot be reconstructed. | Inspect nulls before new writes, retry changed receipt. |
| 0051 | Restricts AdminSession insert and invalidates cookies on AdminStaff and User changes. No proactive promotion or reset. | Check grants and suspension, MFA and credential-change triggers. |
| 0052 | Rotates revoked UserDevice handles to random reserved placeholders including previously revoked rows. Preserves foreign keys. Restricted claim predicate joins Session and NotificationDelivery. Old token recovery requires a protected snapshot. | Verify no original revoked handles remain. Re-register with new ID and reject stale claims. |
| 0053 | Installs pg_trgm in public if absent. No table changes. Required by receipt matching. Existing installations must expose functions on the application search path. | Check extension and execute English and Arabic receipt queries. |

```sql
SELECT name,checksum FROM _migrations ORDER BY name;
SELECT extname,extversion FROM pg_extension;
SELECT count(*) FROM pg_constraint WHERE NOT convalidated;
SELECT tablename,policyname FROM pg_policies WHERE tablename IN ('SupportMessage','SupportRequest','SupportAssignment','UserAvatar','Image');
SELECT table_name,column_name FROM information_schema.columns WHERE column_name IN ('firstName','lastName','sessionFamilyId','batchInputHash');
SELECT has_table_privilege('remi_support_api','"AdminSession"','INSERT');
SELECT count(*) FROM "UserDevice" WHERE "revokedAt" IS NOT NULL AND "pushToken" NOT LIKE 'retired:%';
SELECT strict_word_similarity('tomato','tomato');
```

## Latest protected rehearsal | 15 December 2026

A new consistent custom archive of ai_kitchen on ai-kitchen-db-1, volume ai-kitchen_pgdata, was taken using PGOPTIONS default_transaction_read_only=on and pg_dump -U kitchen -Fc ai_kitchen. Private file D:/Remi-backups/phase0-backend-b497/closure-ee82595.dump was reread and SHA-256 verified as 1bb0072cf55a343dc0e6b6e361b520ccf843b8864607f23be58b18c144a68f3d. Archive and verification took 485 ms. PROTECTED_LEDGER.csv contains 52 original filenames and checksums. No changes were made to the original database.

Restoration used pg_restore --single-transaction -U kitchen -d closurecopy on the isolated QA PostgreSQL 18 container remi-phase0-backend-b497, port 55481. Restore took 728 ms. Two isolated migration runs finished at 60 entries each. All hashes matched active files or archived history. Extensions matched pg_trgm 1.6, vector 0.8.7, plpgsql 1.0 and pg_stat_statements 1.12. Zero unvalidated constraints. Count and digest comparisons across the original columns of 90 public tables changed only _migrations. A deliberate duplicate execution of 0052 returned 42723. Rollback preserved all post-migration digests. New connections to closurecopy were disabled afterward. Closure requires no additional migration.

Schedule an exclusive window covering write freeze, fresh backup and verification, rehearsal, migration, access checks and a full rollback with write reconciliation. Local test timings are not production recovery guarantees. Require full batch approval and verified rollback before scheduling. Prior integration results follow for comparison.

## Earlier rehearsal

The protected database was never targeted. The backup hash matched the earlier recovery report. PostgreSQL 18 on loopback 55481 received a fresh database r0finalfresh and an independent pg_restore --single-transaction into r0finalrestore. No application used recovered data. The copy began at the 52-row snapshot. Two runs of node scripts/migrate.mjs ended at 57 then 57 on fresh and 60 then 60 on restored. All ledger SHA-256 values matched active SQL or the three historical archives. Both had vector 0.8.7, pg_trgm 1.6, pg_stat_statements 1.12, plpgsql 1.0 and zero unvalidated constraints.

Of 90 existing tables compared before and after on the restored copy, only _migrations changed on original columns. Row counts and SHA-256 of sorted SHA-256 row digests were compared. The first trial included the newly added nullable receipt column and therefore changed the FoodEvent digest. Repeated with both new nullable columns excluded on fresh restorations. No retired-device rewrite was observed on this snapshot. Other installations may have revoked handles. Replaying raw 0052 deliberately inside a transaction failed with 42723 on both test databases. After rollback all post-migration digests were unchanged. Synthetic account and worker tests ran on r0fresh, a different disposable installation.

Before any approved maintenance, freeze writes and workers, take a new verified backup and rehearse that exact snapshot. Check ledger, extension availability, restricted service grants, trigger effects and counts. On failure keep traffic closed and inspect the last committed filename. Restore to a new private server and reconcile later writes and media before cutover, or rehearse a reviewed forward repair. Do not drop shared extensions, rewrite checksums, resurrect retired tokens or roll back to code that ignores the new restrictions. See backend/DATABASE_BACKUP_AND_RECOVERY.md for snapshot method and retention gaps.
