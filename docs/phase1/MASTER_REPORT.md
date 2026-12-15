# Remi Phase 1 · Firebase closure · 15 December 2026

**READY FOR OWNER ACCEPTANCE**

Scope is internal Android QA. Public release is on hold. Physical iOS delivery remains unverified. No deployment, protected migrations, IAM expansion, merges or Phase 2 implementation.

[Draft PR 42](https://github.com/RemiProject/Remi/pull/42) remains unmerged against fix/phase0-integration. [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49616787038) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49616787201) passed on bcfd3d2f05bed7e0d7231acbd28e60d0e77357ed.

## Notification previews

[Physical evidence and event log](PREVIEW_ACCEPTANCE.md) · [Android build](ANDROID_BUILD.md) · [privacy](PRIVACY_AND_SECURITY.md) · [regression](TEST_RESULTS.md)

Samsung received real Remi alerts in English and Arabic for expiry, stock, meals, hydration, shopping and household changes. Native alerts opened the correct destinations in foreground, background and after normal closure. All 14 taps persisted a read. A fifteenth alert remained unread until logout cleared the shade.

The default communicates the category and purpose. To opt in, open Notifications → Notification settings → Notification previews. The provider processes alert text. Under the tested settings, item details were visible on the locked Samsung. Existing and in-flight alerts cannot be recalled by changing preferences.

D:/R1/artifacts/Remi-Phase1-Previews-QA-arm64.apk · 162817911 bytes · SHA-256 81988ea15c1c27597deec4ebaeba0cb6b7f2762440151d8e2b05f28acd277556. Installed hash matched. 514 backend, 96 database and 706 mobile tests passed. Seven moderate mobile audit findings from the prior review remain open.

No new migration. [Migration approval](DATABASE_MIGRATION_APPROVAL.md) remains pending. [Stock and meals](LOW_STOCK_AND_MEALS.md) · [Earlier delivery trials](DELIVERY_TRIALS.csv) · [Release limitations](KNOWN_LIMITATIONS.md). No original data, application or IAM changes. No Widgets work.
