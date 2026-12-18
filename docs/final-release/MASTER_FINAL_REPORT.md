# Remi Premium · 18 December 2026

**BLOCKED.** The signed release candidate passed build and CI checks. It has not been promoted, deployed or installed on the owner package. Samsung QA and the isolated restore provide partial evidence. A candidate with unresolved mandatory gates is unsuitable for production acceptance.

## Source and release

- Canonical workspace D:/Remi-Unified, main b461e982327069ac22120b3d8af0f1876956686c. Cumulative [implementation 319d0b8](https://github.com/RemiProject/Remi/commit/319d0b8c5ccf6a796f7bb85bf96223377863435e) is in draft [#51](https://github.com/RemiProject/Remi/pull/51), stacked on [#50](https://github.com/RemiProject/Remi/pull/50) and [#49](https://github.com/RemiProject/Remi/pull/49). Review in ascending order. No main merge.
- Private APK `D:/Remi-Unified/artifacts/Remi-Premium-rc-319d0b8.apk`, original package code 4. SHA-256 `50f2a7245f7077ba45c1851e4cb0b897dffccc3f99fe01f414d176ac9cf7b911`. Original certificate and six providers verified. [Manifest](RELEASE_MANIFEST.json).
- The active Remi-Unified.apk and installed app remain 4.0.0 code 3. Production API and gateway remain on the existing configuration. Database version 0057 is unchanged.

| Area | Earlier evidence | Current outcome |
| --- | --- | --- |
| Backend and mobile | 516 and 764 | 517 and 769, plus three gateway tests. [CI links](TEST_RESULTS.md) |
| Recipe audit | 247 of 408 source definitions complete | Same 247, explicit reasons for 161. 707 matched profiles |
| Restored catalogue | 109 of 400 complete | 108 after profile-only correction, 229 including eight shared portion estimates. No live changes |
| Corrections | Proposed only | 25 field updates and five instructions tested reversibly. Three stock-based vegan exclusions verified |
| Push | Original foreground failed | QA zero-unread alert remained and a warm tap opened Hydration. Cold and final production paths pending |
| Activity | QA permission granted but refresh failed | Owner confirmed three ranges, widget agreement and resizing. Up to 90 requests reduced to six |
| Widgets | Five previous providers plus Activity | Six candidate providers, owner reported six openings. Only Activity independently confirmed bound to QA |
| Security | Private code 3 | Code 4 verified non-debuggable with backup, overlay and cleartext disabled. Internal signer retained |

## Evidence and release controls

[Issues](ISSUE_RESOLUTION_REGISTER.csv) · [Recipes](RECIPE_INTEGRITY_REPORT.md) · [Database](DATABASE_MIGRATION_REPORT.md) · [Conditional approval](DATABASE_APPROVAL.md) · [Notifications](NOTIFICATION_DELIVERY_REPORT.md) · [Activity](PHYSICAL_ACTIVITY_ACCEPTANCE.md) · [Widgets](WIDGET_ACCEPTANCE_REPORT.md) · [UI](VISUAL_REGRESSION_REPORT.md) · [Device](PHYSICAL_DEVICE_ACCEPTANCE.md) · [Security](SECURITY_PRIVACY_REPORT.md) · [Performance](PERFORMANCE_BATTERY_REPORT.md) · [Limitations](KNOWN_LIMITATIONS.md) · [Recovery](ROLLBACK_GUIDE.md).

The owner accepted the five bilingual instructions and conditionally authorized sr18-1. The second restore matched all 94 fingerprints. No production write is allowed until the compatibility and maintenance conditions are satisfied. Keep all PRs draft pending review, complete mandatory checks and obtain explicit merge authorization before building from final main.