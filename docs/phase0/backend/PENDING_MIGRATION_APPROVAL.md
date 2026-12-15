# Approval requested | no execution on the protected database

The exact SQL is tracked in this branch. Review the complete batch before authorizing a specific target and maintenance window. LEDGER_CHECKSUMS.csv carries full hashes. The unchanged [0046 SQL](../../../backend/prisma/migrations/0046_support_requests.sql) hashes to e7801c2eb575b361c588eaee58c0f6121d615f97c54db169bcba5cebbba86385.

| File in execution order | Effect |
|---|---|
| [0046](../../../backend/prisma/migrations/0046_support_requests.sql) | Reconcile ticket tables and message visibility, support-specific role, assignment, eligible staff, owner evidence and erasure policies. No promotion. |
| [0047](../../../backend/prisma/migrations/0047_erasure_and_staff_scope.sql) | Nullable name fields and legacy avatar table if absent. Restrict avatar access, remove general staff password-hash reads and use a scoped login function. |
| [0048](../../../backend/prisma/migrations/0048_push_session_scope.sql) | Nullable device family binding. Revocation also disables unbound legacy registrations for that account. |
| [0049](../../../backend/prisma/migrations/0049_private_receipts.sql) | Restrict receipt photos to uploader and permit controlled erasure. Existing shared receipt visibility changes. |
| [0050](../../../backend/prisma/migrations/0050_stock_replay.sql) | Optional input digest for new stock events. Never backfill from mutable inventory. |
| [0051](../../../backend/prisma/migrations/0051_admin_session_revocation.sql) | Narrow staff session insertion and revoke existing cookies on security changes. |

## Before approval

- Verify the target, fresh protected snapshot, recovery rehearsal, extension versions, full filenames, original hashes and absence of unexpected policies or role memberships. Verify that the migration owner can manage the required roles and that each restricted service login has only its intended role. Do not grant staff access to kitchen_runtime.
- Confirm compatible release code and clients, background worker configuration and isolated storage. Review the assignment model, erasure retention and narrowed access to existing receipts. Pause writes and workers for the switch. A failed file rolls back individually. Prior files can already be committed.
- Rehearse with the verified migrator secret injected by the deployment system. Check each checksum in advance. The current runner applies every pending file, so permission for 0046 alone does **not** authorize this batch.
- Compare original columns and zero backfill, validate constraints, rerun the runner and confirm no new inserts. Test customer, peer, staff and revoked-session paths on synthetic databases. See DATABASE_MIGRATION_RECONCILIATION.md.
- On failure keep traffic closed. Preserve logs without credentials and confirm the ledger boundary. Prefer a reviewed forward repair on a new rehearsal or restore the pre-change snapshot to a new server. Confirm ACLs, missing writes and object state before any cutover. Do not delete ledger rows, edit historic SQL, undo restrictions blindly or assume the old API can run with the new grants.

Owner decision pending. No mutation of the original was performed by this track.
