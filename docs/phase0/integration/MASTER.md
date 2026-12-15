# Remi Phase 0 integration | 15 December 2026

**PARTIALLY COMPLETE**
Public release is on hold. Implementation a70cbdeeb9d36ba5762ba61be3f542391bd41dd3 on fix/phase0-integration. This is the QA review candidate. No merge to main or PR 40 and no public deployment.

## Decision

Two independent histories were integrated and the Android build recovered on a short physical path. The Samsung ran the isolated package. Revoked push handles, queued delivery checks, inline storage guidance, receipt privacy language and fresh-database receipt matching were corrected. All 116 original features are indexed in FEATURES.csv with independent scope and integrated observations. ISSUES.csv retains inherited risk text. Later findings and resolutions in INTEGRATION.md and NATIVE.md take precedence. Both independent directories are historical records.

475 backend units, 96 database tests and 699 mobile tests passed with the live check enabled. Also 41 voice tests and 17 firmware operations. See TESTS.md, ANDROID.md and NATIVE.md. The independent package audit baselines were 42 and 36. Integrated audits found zero backend and eight mobile advisories. The original database was untouched. DATABASE.md and APPROVAL_HASHES.csv cover 0046 through 0053. Restored and fresh schema rehearsals reached 60 and 57 rows respectively. These counts do not describe the original database.

## Operational and owner checklist

- Keep acceptance blocked on unverified enabled workflows and security. Arrange dedicated test identity and approved registered Google environment, mail and push providers. Resolve offline session and push residuals. Verify staff MFA, erasure exceptions, revocation recovery, attachment cleanup and authorization under staging conditions.
- Review and separately approve the exact eight SQL files and maintenance window only after a current backup and repeat rehearsal. Do not execute a partial approval with the all-pending runner.
- Complete the outstanding device matrix in NATIVE.md. No Windows registry, long-path or policy approval is needed. Test actual hardware before enabling prototype distribution.
- Require private TLS ingress, distinct least-privilege accounts, durable worker monitoring, key rotation, off-host recovery drills and deployment-platform scans. Use backend/PRODUCTION_READINESS_REPORT.md and the security reports. Avoid untrusted builds until transitive dependency risk is addressed.
- Resolve recipe and asset rights, retention of shared credits, logs, backups and queued objects. Do not publicly distribute unverified content. No nutritional values or shelf-life guidance were invented.
- Read both Notifications and Widgets handovers alongside INTEGRATION.md. No future phase should start before owner acceptance. The iOS widget remains unverified.
