# Remi Activity · private QA only

**Decision — hold for physical and data review.** No owner app update, original database changes, full roadmap phase or public deployment. The previous stabilization PR and its limitations remain separate.

| Layer | Code | Checks |
|---|---|---|
| Baseline | main b461e98 with pending [#49](https://github.com/RemiProject/Remi/pull/49) at aadce2c | Baseline left intact |
| Activity | [draft #50](https://github.com/RemiProject/Remi/pull/50) at ed5fe11 | [Mobile](https://github.com/RemiProject/Remi/actions/runs/50301973627) |
| First combined executable | [draft #51](https://github.com/RemiProject/Remi/pull/51) at 339d9bad429a9eae48beb4ab4c9a0018ebdf0730 | [Mobile](https://github.com/RemiProject/Remi/actions/runs/50302010133) · [Backend](https://github.com/RemiProject/Remi/actions/runs/50302010115) |
| Additional recipe review tooling | 4d215a4 | [Mobile](https://github.com/RemiProject/Remi/actions/runs/50302987653) · [Backend](https://github.com/RemiProject/Remi/actions/runs/50302987442) |

Review in dependency order. Preserve ancestry. Recheck effective diffs after each approved merge, run both workflows on the resulting integration branch and repeat private QA before contemplating any owner update. The server still runs the protected baseline. [Recipe profile approval](../recipe-audit/DATABASE_APPROVAL.md) is independent. No approvals are implied.

The private QA file includes the process-restoration fix in 0a427c7ad19f2a33c44db1da429b1b4a4fd8eae8. Its successor 7646fa8 changed only the independent audit tooling and reports. [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50304426019) and [Backend CI](https://github.com/RemiProject/Remi/actions/runs/50304426093) passed there. The earlier mobile run for 0a427c7 was cancelled when superseded. Use the cumulative PR #51 head for testing.

## Local QA file

- `D:\Remi-Unified\artifacts\Remi-Activity-QA-0a427c7.apk` · Remi QA 4.0.0 (1) · com.remi.cookbook.v4.phasezero
- SHA-256 `fa063fb42c215ffc08d099c2474826dfb2c5844186bb88350a978153c9c83a9e`
- Original development signer verified. Contains arm64-v8a and x86_64, six providers and 6,637,632 bytes of embedded JS. No Metro. This build targets the separate QA loopback on port 3107. Use the disposable QA API through a serial-scoped reverse mapping to its loopback port 3103. Never point this package at the original database. The local Activity reader works without server calls once signed in and authorized.
- Restore source using Git history and preserved branches. To roll back QA, verify the previous QA package, signer and version before any authorized in-place replacement. The signed original APK hash is unchanged. No owner recovery action is required.

## Evidence

[Implementation](HEALTH_CONNECT_ARCHITECTURE.md) · [Privacy](PRIVACY_AND_PERMISSIONS.md) · [Calculation rules](DATA_ACCURACY.md) · [Widget](WIDGET_DESIGN.md) · [Visual checks](VISUAL_ACCEPTANCE.md) · [Regression](REGRESSION_RESULTS.md) · [Recipe audit](../recipe-audit/MASTER_REPORT.md)

## Hardware acceptance still required

On an authorized QA profile only, open Nutrition → Activity today. Review the privacy notice, grant only Steps, then add Distance and Active calories independently. Verify missing grants, a genuine zero day if present, no-record days, Today, seven-day and thirty-day totals, source corrections and provider priority. Compare the same local interval to the same source. Walk a known route with normal sync, then refresh without changing diet goals. Record pass/fail only. Do not upload personal history.

In the gallery enable both visibility switches, add Activity twice, confirm the launcher and resize from 2 × 2 through 4 × 3 and larger where supported. Test both directions, themes, large text and TalkBack. Revoke each permission, disable sharing, switch disposable accounts, reboot and verify cache clearing. Test offline with the paired backend unavailable only in the disposable environment. Check optional background consent with the app alive and after process death. Never change the owner package or launcher for this checklist without a new approval.
