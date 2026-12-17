# Remi Phase 0 closure | 15 December 2026

**Engineering acceptance — PARTIALLY COMPLETE**

**Public release — ON HOLD**

Implementation 17164a6f59f7ba60b01dbcc00d4c639c8cfc1427 on fix/phase0-integration. [Draft PR 41](https://github.com/RemiProject/Remi/pull/41) targets the audited development branch. [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49574208505) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49574208091) passed on the implementation. Evidence updates are documentation only. Neither PR 40 nor main was merged. No deployment.

The Samsung installation matched the signed QA APK. Offline logout survived a process restart and revoked the old family on reconnect. A suppressed receipt acknowledgement was recovered after process termination, with exactly one matching purchase event. Shopping completion, all four planner slots, cooking stock deduction, diary correction and account deletion were confirmed in isolated PostgreSQL. See [native checks](NATIVE.md), [APK](ANDROID.md), [regression](TESTS.md) and [control review](CLOSURE.md).

475 unit tests, 96 database tests, 702 mobile tests with zero skips, 41 voice tests and 17 firmware operation validations passed locally. The mobile audit fell from eight moderate advisories to seven. The backend full and production package audits were clean. [FEATURES.csv](FEATURES.csv) covers 116 entries. [ISSUES.csv](ISSUES.csv) tracks 45 issues. The closure column is the current classification. Initial descriptions and independent evidence are historical. A verified fix is limited to its recorded test scope. This report supersedes earlier acceptance statements.

## Owner decisions and external tests

1. Approve a maintenance window and the entire [0046–0053 batch](DATABASE.md) only after the protected snapshot and restore gates. The original ledger remains at 52 entries. The closure adds no migration.
2. For Google, provide a separate approved installation with no personal data, the existing com.remi.cookbook.v4 identity and registered certificate, a dedicated Google test identity plus a second identity for rejection, and the correct existing web client and audience through secure settings. Never overwrite the Samsung original. Verify first registration, returning login, cancellation, linking, restoration and deletion with a fresh proof. No Google tests were run against live identities as requested.
3. Provide disposable product barcodes and Arabic, English and mixed receipts for actual camera and OCR testing when desired. Verify recognition-language availability on the target devices and activity recreation. Require a supported iOS environment before allowing widget distribution.
4. Approve private staging with HTTPS, restricted database roles, isolated storage, sender and SMTP credentials, verified mail links, FCM and APNs test environments, managed signing and encryption secrets, worker monitoring, staff MFA enrollment and restore drills. Resolve multi-replica security state before scaling.
5. Determine deletion and backup retention, attribution, recipe and asset rights and permitted data redistribution. Hold publication pending evidence. Require firmware compilation, device testing and trust review before hardware distribution.

No Notifications or Widgets phase has begun. The QA package is not for public distribution.
