# Remi Phase 1 notifications · 15 December 2026

**Engineering status — PARTIALLY COMPLETE**

**Public release — ON HOLD**

[Draft PR 42](https://github.com/RemiProject/Remi/pull/42) targets fix/phase0-integration from feat/phase1-notifications. Tested implementation 51a8dc27d25176dc104957bb858519b36a3e8be2. [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49590142234) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49590142897) passed. No merge, production migration or deployment.

The existing queue, worker and GraphQL API now support current-source checks, reminder schedules, quiet windows, attempt fencing and authorized individual and bulk reads. The mobile app adds a Home bell, synchronized badge, bilingual inbox, settings, channels and tap handling. SQL and authenticated API checks passed. Native acceptance is open. See [category evidence](NOTIFICATION_CATEGORY_REGISTER.csv), [results](TEST_RESULTS.md) and [limitations](KNOWN_LIMITATIONS.md).

The [review APK](ANDROID_BUILD.md) is at D:/R1/artifacts/Remi-Phase1-Notifications-QA-arm64.apk. SHA-256 5677d376d0aef49fdf87c0c4d033c8c195992b1bc6e32d41161c446a6dae71a7. The Samsung disconnected before installation. No installed checksum, screenshots or physical delivery results are claimed. Reconnect the approved test phone and follow [Firebase setup](FCM_SETUP_GUIDE.md) for a provider-enabled rebuild. See [native gates](NATIVE_ACCEPTANCE.md).

Review [migration approval](DATABASE_MIGRATION_APPROVAL.md) separately. The protected database and original Samsung app were untouched. Keep the [outstanding issues](ISSUE_REGISTER.csv) open, including the Phase 0 release gates. No Widgets work began.
