# Premium stabilization and acceptance

**Private candidate only.** [PR #49](https://github.com/RemiProject/Remi/pull/49) targets main. No public deployment, original database change, schema migration, new OAuth client, feature expansion or redesign was part of this work.

## Source and rollback boundary

- GitHub and the clean canonical checkout agreed on `b461e982327069ac22120b3d8af0f1876956686c`. Compared with the reported installed source `ad486aa4cf9f523d3713cf83ffac18392bbb888d`, only eight acceptance documents changed. PRs #46, #47 and #48 are all merged. The existing APK still matched SHA-256 `7bf0ef2996c79d760a5aa0b51e8ead1d1fe27b94229dbe5078dd63f453171bf4`. The installed baseline was independently checked before upgrade.
- The local recovery branch `recovery/pre-stabilization-b461e98` points to the unchanged base. Work was isolated on `fix/premium-delivery-recovery`. The owner checkout remains on main because its launcher verifies the exact backend tree before startup. Keep the backup of its previous APK, signing certificate, paired CA, configuration and database volumes. No cleanup was authorized or performed.
- Priorities were to verify identity and recovery, reproduce presentation and scheduling problems, add regression coverage, verify unchanged contracts in isolation, then gate physical installation and any new owner notification separately.

## Root cause analysis

**Notification presentation.** The foreground handler forced silence even when Android channel settings permitted sound. Expo SDK 58 documents that this [suppresses the Android drop-down](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/#notificationbehavior). New channels used default importance. The sender also omitted Android transport priority, leaving possible [Doze delay](https://firebase.google.com/docs/cloud-messaging/android/message-priority). These are confirmed code paths. They do not uniquely explain the older missing Samsung alert. No Android device trace was available. App-level notifications were allowed according to the owner. Per-channel state, battery restrictions, device receipt and user dismissal were not independently observed.

- `mobile-app/src/services/push-registration.ts` allows Android channel sound and requests high priority for foreground display. Stable channel IDs, permission checks, token rotation, sign-out cleanup and private lock-screen visibility remain. High importance is requested on channel creation. Existing channel choices remain controlled by Android and the owner. No new channel was created to override a user setting.
- `backend/src/modules/notifications/application/delivery-channel.ts` sets high transport priority for visible alerts. A single notification payload carries a stable tag and only a notification ID in routing data. Detailed previews retain zero TTL. Private previews retain the five-minute TTL. Device, audience and session checks, bounded provider requests, revoked token handling, retry policy and preview selection were retained. The server deployment is separate from the APK.
- Tests are in `mobile-app/scripts/test-push-release.cjs` and `backend/test/unit/notification-delivery.spec.ts`. The new foreground test failed before the correction. Permission denial avoids token acquisition. The tests also check channel identity and visibility, foreground behavior, tag, routing and TTL.

**Delayed Undo.** The earlier trace recorded receipt and a persisted action, followed by a pending Android job without a running headless task. The mutation itself took 20 ms. The 55,283 ms confirmation included time waiting before foreground recovery. The scheduler reused any queued job and had no independent path to start the pending action if that job was delayed. The remaining evidence cannot establish the specific Android scheduling or quota decision.

- `mobile-app/native-widgets/Tiles.kt` accepts the tap only after normal widget, privacy and binding checks. `WidgetJob.kt` uses a bounded asynchronous broadcast for the same operation if the job has not started after 1,200 ms. It checks the executing key before and after React startup. The receiver is released within an eight-second timer budget. The original scheduled job remains available after process death. The JS single-flight refresh path, day and household checks, encrypted snapshot, per-card bindings and existing mutation key remain in use. A timer is not an Android execution guarantee.
- `mobile-app/native-widgets/androidTest/WidgetReplay.kt` adds a QA-only way to hold the scheduled job for 30–35 seconds. `mobile-app/scripts/test-widget-recovery.cjs` checks the dispatch guard. No instrumentation is added to the original app.

## Verification

| Scope | Status | Evidence |
|---|---|---|
| Original documentation CI | PASSED | [Backend](https://github.com/RemiProject/Remi/actions/runs/50178205431) and [Mobile](https://github.com/RemiProject/Remi/actions/runs/50178205400) |
| Executable PR revision | PASSED | `40699c81b6d25916a9dbd6df535b1583509cf73c` passed [Backend](https://github.com/RemiProject/Remi/actions/runs/50289002055) and [Mobile](https://github.com/RemiProject/Remi/actions/runs/50289002069) |
| Mobile live contract and regression | PASSED | 756 passed, zero failed or skipped, including the opt-in disposable API test. Reran after lockfile changes. The isolated API used the same schema with background delivery disabled |
| Backend and gateway | PASSED | 514 tests across 57 files and three gateway tests. Backend build, generation, typecheck and lint passed |
| Integration | PASSED | Disposable CI PostgreSQL with extensions, migrate twice, seed, schema-backed integration checks and GraphQL drift check. Mobile CI included types, lint, Expo web export and Android prebuild checks |
| Original data integrity | PASSED | Read-only comparison of 64 ledger entries with 61 tracked and three archived migration files. All 151 public foreign keys validated. No reset, reseed or migration. No row-level inspection of personal content |
| Backup evidence | PASSED | Verified 57 recovery checksums, four historical Git bundles and full decoding of three PostgreSQL archives. These are integrity checks, not a new live restore |
| Wi-Fi infrastructure | PASSED | Started the approved original launcher on unchanged main. Readiness returned 200, the paired HTTPS certificate verified and both firewall rules remained restricted to the paired address. PC and Docker must remain running |
| Fresh Google login | NOT TESTED | Owner chose to skip after approval review blocked the archived test APK launch. No owner logout, account selection or token reset. Automated Google verification, session refresh and isolation coverage remain |

| Signed executable | PASSED | `aac90bf316dc49b5ce0e53969b0183e02e81f616` passed [Backend](https://github.com/RemiProject/Remi/actions/runs/50290952040) and [Mobile](https://github.com/RemiProject/Remi/actions/runs/50290952081) |
| QA notification delivery | PASSED | Fresh disposable sign-in and token registration. Three private synthetic purchase alerts via the compiled sender and separate QA project. One Android notification per case verified in the shade and system records, foreground, background and process absent after ordinary backgrounding followed by process kill. All three opened Kitchen and were marked read in the isolated database. This exercised the household channel. It did not simulate force stop, an exact launcher swipe, or scheduled worker delivery. |
| Historical Samsung alert | FAILED | Firebase accepted the earlier send but the owner never saw it. |
| New Samsung alerts | NOT TESTED | Owner skipped all sends and USB diagnostics. No production push or owner notification record was created for these checks. |
| Signed-in QA widgets | PASSED | All five bound together, with second Water and Shopping instances. Verified Hydration controls and Shopping, Kitchen, Meals and Nutrition empty states. Cold and warm Nutrition opens reached the dashboard. Populated cards for the latter four were not physically re-tested. |
| QA fault recovery | PASSED | Offline Add displayed Retry. After restoring the QA connection, manual Retry confirmed in 948 ms and Undo in 823 ms. Home returned to zero without opening Remi. Duplicate and replay probes produced a single 250 ml increment visible on both instances. Undo from the second restored zero on the first. Stale bindings were rejected. Independent cross-page propagation time was NOT TESTED. |
| Resource snapshot | PASSED | Six running Docker containers each used less than 150 MiB at the sample point. About 100 GB free on C and 35 GB on D. No prolonged capacity or stress test. |
| Layout regression | PASSED | 160 renders at default density and font scale, then 160 at 480 dpi and 1.3 scale. English and Arabic, light and dark, eight sizes and five kinds. Zero failure flags across 1,352 and 1,168 text samples respectively. Sensitive card privacy transitions checked on reused views. Emulator defaults restored. |

## Runtime evidence

The tests used an isolated Google APIs Android 15 emulator, a separate QA package and disposable records. Times below are native confirmation logs in milliseconds from the recorded operation attempt, not the delay until the automation observed a screen. P95 uses nearest rank. With eight or fewer observations it is the maximum.

| Sample | n | Median | P95 | Maximum |
|---|---:|---:|---:|---:|
| Historical ordinary launcher actions | 6 | 299.5 | 375 | 375 |
| New ordinary warm Add | 4 | 567 | 766 | 766 |
| New ordinary warm Undo | 4 | 499.5 | 520 | 520 |
| All ordinary warm actions | 8 | 511.5 | 766 | 766 |
| Deliberately deferred job including cold start | 8 | 1,638 | 5,740 | 5,740 |
| Combined timing run | 16 | 1,164.5 | 5,740 | 5,740 |

- Normal scheduler confirmations in chronological Add/Undo pairs were 631/520, 766/384, 320/479 and 503/520. The first pair resumed through the normal job after Android dispatched the held work. The remaining three began after explicitly checking that there was no pending job. The higher warm median compared with 285–375 ms historically warrants follow-up on comparable hardware. Emulator load and display configuration differed and these samples do not isolate a code regression.
- With the pending job held by instrumentation, the guard ran on 5,740/1,614, 1,694/1,563, 1,606/1,871 and 1,662/1,608. The first Add was cold. The launcher stayed in front and Undo restored zero without foregrounding Remi. The job remained queued longer than its requested deadline and the guard covered subsequent taps. The earlier 55,283 ms stall was not observed in this run. It is not an upper-bound guarantee.
- During the first build the previous QA APK timed out during startup on the emulator. System UI also timed out and the guest recorded 99–100% CPU use. Stopped the test emulator during compilation, then booted it without snapshots. The original-package ARM64 build under x86 translation reached the signed-out welcome screen after the cold Activity Manager wait timed out. A hot launch returned OK in 362 ms. No Google credentials were entered.

- Supplemental cold duplicate/replay and cross-instance Undo sequence recorded 3,862 and 5,875 ms. These are separate from the 16-operation run above. The longest confirmed action across all three series was 5,875 ms. Manual offline wait time is excluded from the retry measurement.

## Preservation and security review

| Area | Status and boundary |
|---|---|
| Identity and household authorization | PASSED for reviewed controls and automated tests. Google verification checks issuer, audience, expiry, verified email and optional nonce. Requests require valid access tokens and active sessions. Transactions bind user and household settings locally. The original runtime role lacks superuser and RLS bypass. RLS was enabled on 56 of 94 public tables and forced on 46. These counts do not prove policy correctness by themselves. The review did not modify user data or revoke accounts. |
| Storage and privacy | PASSED for reviewed controls. Native authentication uses SecureStore, the widget snapshot uses AES-GCM with Android Keystore and operations are scoped by binding, generation, household and user. The paired storage alias preserves previous credentials while network requests use the HTTPS origin. Notification routing verifies user and household before opening content. |
| Premium navigation and forms | PASSED for existing automated coverage of Home, tabs, Kitchen, shopping, private lists, catalogue and bilingual search, recipes and imports, meal planning, nutrition and hydration. No application screen, form or navigation implementation changed. Full physical coverage of these flows on this candidate is NOT TESTED. |
| Capture and accessibility | PASSED for applicable automated checks, including receipt parsing and retry, barcode review, speech lifecycle, localization, theme and privacy states. Real camera and gallery capture, Arabic and English microphone input, current TalkBack speech and physical resize are NOT TESTED on this revision. The historical owner evidence in [Samsung acceptance](PREMIUM_SAMSUNG_ACCEPTANCE.md) predates these changes. |
| Dependency and secret review | PASSED for the named scans. The lockfile audit found nine moderate mobile advisories and one moderate backend advisory in the production graphs. Including dev tools identified the [Vite development server advisory](https://github.com/advisories/GHSA-p4f5-76q4-ffq7). Updated both package manifests and pnpm lockfiles, including Vite 7.3.8 as a direct test dependency. The full post-change pnpm audits reported zero known advisories. A tracked-file scan found no matching private-key headers, supported GitHub/Google key signatures, private keystores, service configuration files or APKs. This is not an exhaustive security guarantee. |
| Android release boundary | BLOCKED for public release. This is a private embedded development build. The generated debug manifest includes overlay capability and legacy storage declarations capped at Android API 32. No overlay grant was requested. Keep the approved developer signer private and separately review the release manifest and backup scope before any distribution. |

The last change to the backend test tooling is `aac90bf316dc49b5ce0e53969b0183e02e81f616`. It does not change the mobile tree. The existing paired service has not been upgraded by this PR. Its startup script verifies a specific backend tree. A future cutover needs a reviewed build and an updated expected tree, with a retained launcher copy. Do not disable the check.


## Android delivery and physical acceptance

- **PASSED** for identity, build, signature and installation. Embedded ARM64 development APK, Remi Premium 4.0.0 (3), `com.remi.cookbook.v4`, original signer, original Firebase project, paired trust material, cleartext disabled and five providers. Embedded Hermes bundle 6,611,756 bytes. No Metro dependency or QA instrumentation in the original package. The short Windows build path with hoisted, frozen pnpm dependencies resolved a repeated Ninja dirty build in the initial isolated dependency layout.
- **PASSED** for installed file verification. The original package first matched the historical hash on the target Samsung. The authorized serial-scoped in-place install succeeded. The installed base APK and `D:\Remi-Unified\artifacts\Remi-Unified.apk` both match SHA-256 `f4022c5c1be80d3763864b9786f8ccd8a1b34622b82d749c94f5192938394b8b`. The APK source is `aac90bf316dc49b5ce0e53969b0183e02e81f616`. No uninstall, data clear, downgrade or phone diagnostics.
- The signed-in QA emulator used the same mobile tree at `40699c8` in an isolated x86_64 package with SHA-256 `94f4631d8146d185fc6f66b23043704c707625cf26bba7088dbb2dcbb75e2c86`. The original ARM64 candidate also reached the welcome screen separately on the emulator.
- **NOT TESTED** at publication for post-installation owner session, Wi-Fi refresh and original widget opens. These checks require owner confirmation. USB was limited to package identity, installation and hash checks.

## Recovery and decision

1. For a service outage follow the [paired startup procedure](PREMIUM_ROLLBACK_PLAN.md). Keep main, original launcher, network configuration and restricted runtime intact. The new server sender is **BLOCKED** for deployment pending approval. No production database rollback is required for these changes.
2. The previous Samsung APK was copied and hash verified before replacement at `C:\RemiRecovery\Premium-20261218\Remi-PreStabilization-7bf0ef29.apk`. Before any authorized rollback verify its full historical hash above, target serial, same signer and same version code. Use only a serial-scoped `adb install -r` of that file. Stop on any incompatibility. Verify installed hash and session, then restore the matching canonical file and checksum. Do not uninstall, downgrade, clear storage or restore a database to resolve an APK issue. A physical rollback is NOT TESTED.
3. For source recovery inspect the local recovery branch or verified bundle in a separate checkout. Baseline and candidate remain separate. The [feature register](PREMIUM_FEATURE_REGISTER.md), [earlier regression evidence](PREMIUM_REGRESSION_RESULTS.md) and [archive record](PREMIUM_WORKSPACE_CLEANUP.md) describe the original delivery.

**Unconditional acceptance — BLOCKED.** Physical notification receipt, per-state routing and duplicate checks are outstanding. New Samsung fault injection and timed Undo are NOT TESTED. A fresh Google login was skipped. Device-wide contrast, TalkBack and touch-target conformance are NOT TESTED on this build. No claim of complete reliability under arbitrary Android scheduling, battery restrictions or process death. Keep PR #49 in draft pending review. No merge, public release or Phase 3.
