# Remi Premium · private consolidation

18 December 2026 · **Installed for private use with a notification exception.** The owner confirmed the existing household and history over Wi-Fi after the update and a working refresh after cleanup. The single new Firebase test was accepted upstream but did not reach the owner. Public distribution remains on hold.

## What entered main

| History | Verified tip | Disposition |
|---|---|---|
| Previous accepted main | `78189d4d6ebbebff1b590084cac25c1cdeb0de51` | Preserved by `recovery/pre-premium-20261218` |
| [#46 native widgets](https://github.com/RemiProject/Remi/pull/46) | `54cb82b6a98ae37a0126f91293870379d87450e8` | Merged via the combined history at `c3573f3` |
| [#47 application](https://github.com/RemiProject/Remi/pull/47) | `1504a0a48fe067cb9c10ebb7cf004c3b8ce4c25e` | Merged via the combined history at `6450f00` |
| [#48 combined](https://github.com/RemiProject/Remi/pull/48) | `9a52d184fae47310dc863cf696836c31158a9c17` | Normal merge into main, both parents preserved |
| Final executable main | `ad486aa4cf9f523d3713cf83ffac18392bbb888d` | Built and installed |

GitHub reports all three PRs merged. Only #48 was merged directly into main. Both feature heads and the evidence commit `6df15057019e886b4abccad5029dad3a73908334` are ancestors. The final merge and the candidate share Git tree `46d7cc3be80d5581faaa2698160ba4e2697da1d6`. The later acceptance record changes documentation only. The historical [combined review](../premium-ui/COMBINED_INTEGRATION.md) describes an earlier QA checkpoint.

## Deliverable

The canonical workspace is `D:\Remi-Unified`. Its current application is [identified by the Samsung record](PREMIUM_SAMSUNG_ACCEPTANCE.md) and stored at `D:\Remi-Unified\artifacts\Remi-Unified.apk`. SHA-256 is `7bf0ef2996c79d760a5aa0b51e8ead1d1fe27b94229dbe5078dd63f453171bf4`. The clean Windows build used a short, detached path on C to avoid filling D. Neither the paired APK nor the private configuration belongs in Git.

The backend tree stayed at `032abe9d370e72a944a3d93a767da85d73f5dbd1`. No application data migration, seed, deployment, new public endpoint or change to authentication was needed. No historical remote branch was removed.

## Database verification

Read-only comparison matched all 64 ledger entries, including 61 repository migration checksums and three archived entries. All 151 public foreign keys were validated. Both earlier backups and the new pre-update dump passed digest and decode checks. No restore was run against the live system.

## Evidence

- [Feature preservation and separate Admin work](PREMIUM_FEATURE_REGISTER.md)
- [Samsung results and outstanding delivery issue](PREMIUM_SAMSUNG_ACCEPTANCE.md)
- [Regression results](PREMIUM_REGRESSION_RESULTS.md)
- [Storage and archive verification](PREMIUM_WORKSPACE_CLEANUP.md)
- [Startup, rollback and recovery](PREMIUM_ROLLBACK_PLAN.md)
- [Next development baseline](NEXT_DEVELOPMENT_BASELINE.md)
