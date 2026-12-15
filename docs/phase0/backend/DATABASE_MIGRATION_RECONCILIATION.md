# Migration reconciliation

The production-like development ledger contained 52 rows at the snapshot. The repo had 49 matching active files through 0045 and three legacy files outside the tree. Both D:/Remi-main/Remi-main/backend/prisma/migrations and D:/Remi-backups/remi39-source/backend/prisma/migrations contained the same three exact byte sequences. They are preserved with text conversion disabled under historical/ in 5d07a32.

| Historical file | Verified SHA-256 |
|---|---|
| 0030_support_requests.sql | b8e79098fd24319acaf2e99de24688fb83410300c42bddd9cc990735452fe24d |
| 0031_support_operations.sql | f66bbe84ca50b2c6f07a792ddc2dc4474b5673e9f523a94751402558086420ae |
| 0038_user_account_profile.sql | c4153586d65c117c646a54d5fb985d12dc209d822fed348e99553fc6f33d4e02 |
| 0038_admin_control_center.sql, active | 9ef91db8779839637d6f7bdead26ebcd1e8692b5774c8e352708cc0fd769a452 |

The runner sorts full filenames. The numeric prefixes already cover other features such as 0038 eating plans. Never copy the historical files into prisma/migrations. The old support operations assume the earlier ticket table, update state and predate the staff permission model. A fresh run uses the active admin migration then 0046 directly. On legacy databases 0046 intersects the older policies with restrictive rules, revokes legacy audit access and adds assignment without importing staff. Old SupportAuditLog survives under restricted access. Fresh installations have no need for that historical log. 0047 converges split names and legacy avatar metadata. Existing extra ledger entries stay unchanged. Concurrent runners now share an advisory lock until disconnect. Each file commits atomically with its own ledger insert.

The disposable fresh database finished with 55 ledger rows and 145 foreign keys. The restored copy finished with 58 rows and 147 foreign keys. LEDGER_CHECKSUMS.csv maps all 58 hashes to active or archived bytes. Running each phase again applied zero migrations. A deliberate second execution of the raw 0046 SQL on the migrated clone raised duplicate object 42710. Transaction rollback left all table digests identical. Use the ledger-aware runner, never replay the raw file. The original still requires separate approval.

The pre-existing 90-table integrity comparison used p0restore. To avoid real-user test sessions, p0legacy was made from a schema-only dump of the restored database. It started with zero users and received only reference seed data, migration names and checksums and the admin permission catalogue from 0038. Its staff and customer fixtures were newly generated. No staff credentials or user sessions were imported.
