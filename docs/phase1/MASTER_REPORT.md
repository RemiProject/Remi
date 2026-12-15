# Remi Phase 1 · Firebase closure · 15 December 2026

**READY FOR OWNER ACCEPTANCE**

Scope is internal Android QA. Public release is on hold. Physical iOS delivery remains unverified. No deployment, protected migrations, IAM expansion, merges or Phase 2 implementation.

[Draft PR 42](https://github.com/RemiProject/Remi/pull/42) targets fix/phase0-integration from feat/phase1-notifications. [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49608478501) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49608478836) passed on 0e91a8b394d287b40a3a750c1cf3fc8817f0f805.

The Samsung SM-S948B received real domain notifications on the corrected build in the foreground, in the background and after normal closure. In all three cases the tap reached the intended authenticated screen and PostgreSQL confirmed a read. [Evidence by event](DELIVERY_TRIALS.csv) separates provider acknowledgement from physical receipt. The corrected build also received Arabic push after the QA API connection returned. [Native checks](NATIVE_ACCEPTANCE.md) describe the precise scope and earlier build.

[APK](ANDROID_BUILD.md) at D:/R1/artifacts/Remi-Phase1-FCM-QA-arm64.apk · 162816695 bytes · SHA-256 7d8e0fe0e0c7987887f3c7814539bae1157ed5e9af55a175baef1037fbc6938d. Installed base APK matched. [Regression](TEST_RESULTS.md) includes 482 backend unit, 96 database and 706 mobile passes. The mobile dependency audit retains seven moderate findings.

[Stock and meal changes](LOW_STOCK_AND_MEALS.md) support five units and explicit plan confirmation. [FCM integration](FCM_INTEGRATION.md) documents sender handling and the registration loop repair. [Migration approval](DATABASE_MIGRATION_APPROVAL.md) now includes 0056 and 0057. The original database and registered app were left intact. Keep [release limitations](KNOWN_LIMITATIONS.md) open. Owner acceptance is still required before Widgets.
