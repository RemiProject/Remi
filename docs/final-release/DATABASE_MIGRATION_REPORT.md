# Database verification

PostgreSQL 18.6. The existing ledger contains 64 entries ending in 0057_stock_dimensions.sql. No new schema version was introduced. The restricted 2026-12-18 custom-format backup restored in a local network-disabled PostgreSQL instance. Matching runtime and support roles were created as NOLOGIN in that instance for policy references. The restore used one transaction without restoring ownership or ACLs. Role grants and login credentials would need a separate operational review before a disaster cutover.

| Check | Result |
| --- | --- |
| Original versus restore | PASS, 94 public table counts and order-independent full-row digests matched |
| Foreign keys | PASS, 151 validated at baseline, guard rejects unvalidated foreign keys |
| Rehearsal | PASS, 24 profile updates plus 5 instructions |
| Replay | PASS, 0 and 0, identical fingerprints |
| Reverse | PASS, 24 and 5, all 94 fingerprints returned to baseline |
| Apply again | PASS, identical to first result |
| Owner tables | PASS on isolated copy, only two intended tables changed |
| Production | BLOCKED, no changes applied |

The table comparisons use sorted MD5 row fingerprints for change detection. Separate SHA-256 checks protect the private backup files. Data from two private recipes stays outside the public registers. The isolated database is disposable. Its persistence is unnecessary for recovery. Review [the package](DATABASE_APPROVAL.md) and [recovery steps](ROLLBACK_GUIDE.md).
## Second restore

A second custom archive restored successfully at the 16:36 Cairo checkpoint. All 94 tables matched fingerprints taken before and after that dump. Compared with the first restore only Session and UserDevice had changed. Neither is a patch target. All 151 foreign keys were validated. The review captured 24 profile and five step preimages by primary key in restricted storage. Those checks must be repeated immediately before any later cutover. The conditional owner approval and translation review are recorded in [DATABASE_APPROVAL](DATABASE_APPROVAL.md).
