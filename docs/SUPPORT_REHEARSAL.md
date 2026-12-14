# Support authorization rehearsal

14 December 2026 · PR 40 · 3829019

**Hold 0046 for explicit approval.** The original database remains at 0045. The only database writes for this rehearsal were in isolated PostgreSQL and local QA object storage.

## Provenance and checksums

- Reused the protected full backup from the same day. Its SHA-256 is `c59279960179728bb8d0fac7b01adb01f2aa249155a49c494df4a1edea2ce70f`. A new backup and restore comparison are required immediately before an approved live application.
- Compared the restored PostgreSQL 18 schema, grants and forced row policies with repository migrations. The original ledger contains 52 entries. The exact Control Center migration from `3754f03319874f452b5955c4dfd4e5aa6195348d` on the admin portal branch matches `9ef91db8779839637d6f7bdead26ebcd1e8692b5774c8e352708cc0fd769a452`. Restored that file and adapted the corresponding Nest admin module.
- **Revised 0046 SHA-256** over LF text is `e7801c2eb575b361c588eaee58c0f6121d615f97c54db169bcba5cebbba86385`. Fresh migration matched 50 of 50 files. On the restoration the runner skipped all 49 existing files and applied only 0046. All 50 available files matched the resulting 53-row ledger using the runner's LF/CRLF comparison. The following three original checksums were preserved and compared with the backup ledger. Their source files were unavailable for independent verification. No placeholder migrations or ledger edits were made.

| Historical file | SHA-256 from original ledger |
| --- | --- |
| 0030_support_requests.sql | `b8e79098fd24319acaf2e99de24688fb83410300c42bddd9cc990735452fe24d` |
| 0031_support_operations.sql | `f66bbe84ca50b2c6f07a792ddc2dc4474b5673e9f523a94751402558086420ae` |
| 0038_user_account_profile.sql | `c4153586d65c117c646a54d5fb985d12dc209d822fed348e99553fc6f33d4e02` |

All 90 pre-existing table counts and sorted row digests matched the backup before and after migration, excluding the one new ledger entry. The assignment table starts empty. No pre-existing support ticket, note or active staff account was available for an end-user continuity test. Permission checks used disposable actors and threads. Historical SupportAuditLog stays private on the restoration. New privileged writes use AdminAuditLog.

## Permission matrix

Before refers to the restored pre-0046 policies and grants. Where no staff route existed, the baseline describes SQL capability only. After combines the column grants and restrictive policies with actual authenticated API tests. No customer can select a staff role via a request parameter.

| Principal or operation | Before | Revised 0046 and API |
| --- | --- | --- |
| Anonymous or customer token on staff routes | No separate staff support path in PR | 401 including forged admin headers, incorrect cookie and manager's customer token |
| Owner in active household | Own ticket and public replies | Submit, list, reply while open, awaiting-user reply moves to in-review |
| Owner reading internal notes | Direct runtime SQL exposed private note, API filtered it | Hidden by RLS and export filtering |
| Customer creating a note | Runtime had internal column insert privilege | No internal column insert privilege, no staff mutation via GraphQL |
| Peer in same household | No ticket | No history, thread or attachment reuse |
| Ordinary deletion and status changes | Broad runtime table privileges, subject to legacy policy | No ordinary deletion. Only awaiting-user to in-review for customer replies |
| ADMIN identity via customer connection | Could read customer ticket and note, update subject and insert internal column | Owner scope only. No staff privilege from systemRole |
| Active customer_support on unassigned ticket | No assignment partition | View queue, read thread and attachment, reply, note, resolve. No assignment |
| Assigned customer_support | No assignment partition | Same operations on own assignment. Invalid status rejected |
| Other agent on assigned ticket | No assignment partition | 404 for detail, attachment, message and status |
| Operations admin or super admin | Shared ADMIN policy, separate historical Control Center roles | View and dispatch across assignments, reply, note and manage permitted statuses. Both roles exercised through authenticated QA endpoints |
| Staff lacking permission or proof | Shared role checks | Missing CSRF or revoked grant denied, suspension or logout invalidates access. Forged SQL settings without a valid session reveal no ticket |
| Staff on closed ticket | Legacy policy | Internal notes allowed. Public replies refused. Permitted staff statuses are IN_REVIEW, AWAITING_USER, RESOLVED and CLOSED |
| Attachments | Legacy records and shared image policies | Support type, upload owner and household must match. Staff get scoped bytes. Other agents denied. No storage key in export |
| Personal export and erasure | No complete support attachment cleanup | Owner export contains public history only. Confirmed erasure removes ticket, replies, notes, assignment, private image row and object |
| Control Center administration | Default runtime privileges on staff tables | Customer pool loses all admin grants. Separate authenticated overview and audit permissions retained |

## Verification and deployment boundary

`backend/scripts/verify-staff-support.mjs` passed on both fresh and restored databases. It starts Nest on loopback, registers isolated accounts, authenticates through the password and cookie paths, exercises real GraphQL and HTTP controllers and compares private image bytes from local object storage. The script uses elevated access for fixtures only. It restricts endpoints to disposable test services and drops its temporary login. CI runs it after the schema check.

The customer service gets its principal from authenticated request context and checks household membership. The runtime transaction settings carry that context. The database credential remains trusted infrastructure. They cannot grant staff rights. The separate NOLOGIN, NOBYPASSRLS group `remi_support_api` requires a dedicated non-owner, unprivileged NOINHERIT login granted that group only. Set `ADMIN_DATABASE_URL` via the deployment secret store with `options=-c%20role%3Dremi_support_api`. Never grant membership to kitchen_runtime. The server refuses an unsafe pool and administrative access stays unavailable if unconfigured.

Provision verified active AdminStaff and explicit AdminStaffRole entries through trusted administration. Do not automatically promote historical ADMIN users. The staff session cookie and write CSRF value are checked against server-side hashes. RLS rechecks the active staff identity, role permissions, expiration and suspension. Staff requiring unavailable MFA fail closed. No production credentials, staff enrollment, legacy staff UI rollout or live migration were performed.
