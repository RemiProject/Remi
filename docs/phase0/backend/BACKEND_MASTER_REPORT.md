# Remi Phase 0 backend | 15 December 2026

**Independent track status — PARTIALLY COMPLETE**

The backend changes are available for engineering review on fix/phase0-backend in D:/Remi-Phase0-Backend. The tested implementation is 0e46c033513ab51f156827c10fef4fb86246fcc2. The following evidence commit changes documentation only. The common baseline is b497c412021f69dff0fb82b0ca1c107679de54fd. Main and draft PR 40 were left alone.

## Decisions and evidence

- **Data protection.** Access to ai_kitchen was read-only. A private snapshot restored successfully. Counts and digests matched for all 90 public tables. All six pending files ran on isolated databases. Only the migration ledger differed across original columns after rehearsal. The three historical files are preserved outside the active runner. See [recovery](DATABASE_BACKUP_AND_RECOVERY.md), [reconciliation](DATABASE_MIGRATION_RECONCILIATION.md) and [approval package](PENDING_MIGRATION_APPROVAL.md). Do not apply any of 0046–0051 to the protected database without explicit approval.
- **Remediation.** Fixed structured-name erasure, added fresh Google proof for passwordless deletion, enforced refresh replay revocation, limited staff access, isolated receipt media, bound push registration to sessions and made private cleanup retryable. Corrected receipt retries, pairing races and unsupported device quantities. See [security](SECURITY_REMEDIATION_REPORT.md), [issue register](ISSUE_REGISTER.csv) and [hardware and AI](HARDWARE_AND_AI_LIMITATIONS.md).
- **Regression.** Build, lint and types passed. 475 unit and 96 database tests passed, plus staff and permission checks on two synthetic schemas, six domain scripts, API, restart and outage checks, 17 firmware operation validations and 41 voice tests. Backend package audits went from 42 references to zero in the final environment. See [commands](TEST_EVIDENCE.md), [permissions](API_AND_PERMISSION_VERIFICATION.md), [dependency review](DEPENDENCY_SECURITY_REPORT.md) and [SBOM](backend.cdx.json).
- **Coverage.** [All 116 audit entries](BACKEND_FEATURE_VERIFICATION.csv) retain their original status and a separate Phase 0 scope. 35 have database evidence, 22 component coverage, 34 related checks, 2 static review and 23 no independent exercise. Evidence at one layer cannot certify a whole feature. See [latency and recovery](BACKEND_PERFORMANCE_BASELINE.md) for the test conditions.
- **Content.** The restored snapshot matches the historical counts. 144 nutrition profiles are absent and all 400 public recipes lack both source fields. No guessed data was inserted. Public distribution requires resolution of [rights and provenance](DATA_QUALITY_AND_PROVENANCE_REPORT.md).
- **Integration.** See [coordination](COORDINATION.md), [API contracts](API_CONTRACT_HANDOVER.md), [notification behavior](NOTIFICATIONS_HANDOVER.md) and [widget constraints](WIDGETS_HANDOVER.md). The mobile report was absent at review. There is no combined commit, evidence ZIP or candidate APK.

## Changes in review order

| SHA | Scope |
|---|---|
| 4eed519d310021f157f12519c229a59cc1602d27 | Isolation and initial contract |
| 172174d12871d5a4834dfc385518016ebd666fb1 | Backend package updates and lockfile |
| 5d07a32d610194a74dfbe031180c478e69d05200 | SQL recovery, migration lock and staff credential scope |
| f884f5029ce000388dafd4ab9cfcb3374d9dcbde | Device validation, pairing and firmware |
| b1e755e27de975d1214e6272b6a3fc7b1450aadf | Production settings and request redaction |
| 8505bc594c8b94851a30025d8072565a9b10f515 | Identity, private cleanup, push and receipt authorization |
| 30f00e4e969592eed733849e846ff469138b1e43 | Receipt conflict and retry handling |
| 0e46c033513ab51f156827c10fef4fb86246fcc2 | Staff session restrictions and database outage regression |

## Acceptance conditions

Hold acceptance on unresolved high-risk issues affecting enabled paths. In particular, review staff trust and MFA, residual personal data and storage retention, content rights and device security. Verify external identity, delivery, storage, TLS, platform dependencies, staging and recovery controls from the [operational report](PRODUCTION_READINESS_REPORT.md). Do not enable staff or prototype hardware publicly on this evidence.

After a completed mobile handover, review both final SHAs, common ancestry, reports, file overlap and contracts again. Independently verify the branches and rehearse migrations in new isolated resources. Use a third worktree on fix/phase0-integration for semantic integration and combined regression. Build the Android candidate only from that exact integrated SHA and record physical acceptance before assembling combined evidence. No later roadmap phase was started.
