# Samsung Premium acceptance

> For the subsequent private APK and open acceptance checks see [Premium stabilization](PREMIUM_STABILIZATION.md). This record describes the earlier baseline.

18 December 2026 · Private owner installation · **Conditional. One push test did not arrive.**

## Installed application

| Check | Evidence |
|---|---|
| Source | Merged main `ad486aa4cf9f523d3713cf83ffac18392bbb888d` |
| Canonical file | `D:\Remi-Unified\artifacts\Remi-Unified.apk` |
| SHA-256 | `7bf0ef2996c79d760a5aa0b51e8ead1d1fe27b94229dbe5078dd63f453171bf4` |
| Target | Samsung SM-S948B, specifically selected over ADB, original `com.remi.cookbook.v4`, 4.0.0 (3), ARM64 |
| Compatibility | Old and new APK signatures verified, same registered development certificate and version code. Previous installed APK matched the archived Wi-Fi build |
| Update | Serial-scoped `adb install -r` succeeded. SHA-256 of installed base APK matched the canonical file. Android retained the earlier first-install time. No uninstall, storage reset or downgrade |
| Packaging | Embedded Hermes JS and assets, five providers, launcher previews, gallery, original OAuth audience and Firebase project. No QA endpoint or test instrumentation in the primary build. Private debuggable build, no Metro required |

## Owner checks on the updated original

- The app opened with the existing session. With USB disconnected, the owner confirmed the expected household and history loaded over Wi-Fi. A refresh also worked after cleanup. The owner previously signed in with Google on this installation. No new sign-in or credential reset was performed for Premium.
- The owner confirmed bottom navigation, Add, gallery, Arabic and English, light and dark appearance. No exhaustive screen-by-screen physical review was recorded.
- The preflight found no original widget bindings. The owner placed all five from the original gallery and confirmed that they opened. Automation did not move the owner's icons. Water and Shopping mutation evidence comes from the disposable environment to protect household history.
- The paired CA matched the APK, cleartext was disabled and the private endpoint matched the existing pairing. The scoped HTTPS and discovery firewall rules were enabled for this handset. The host-side TLS probe authenticated the certificate, valid through 17 December 2027, and received the expected HTTP 403 for a non-phone request. The paired device made successful GraphQL requests. The API readiness endpoint returned 200 and Docker reported PostgreSQL healthy.

## Notification exception

The installed APK contains the original sender, project resources, Expo Firebase service and notification permission declaration. A single active Android registration refreshed during the paired launch and matched a live session. The existing backend delivery channel submitted one synthetic, private reminder to that registration. Firebase accepted the request. The owner reported no alert and confirmed it was still absent after cleanup.

The earlier [detailed and private preview tests](SAMSUNG_FINAL_ACCEPTANCE.md) predate this update. They cannot establish delivery on Premium. No second message was sent. The owner declined USB diagnostics. Permission and reminder-channel state, foreground handling, device delivery and presentation remain unverified. With owner participation, inspect the original app's notification settings and the **Meal and water reminders** channel, then correlate one separately authorized test with Android delivery and display events. Do not rotate credentials, clear storage or target other devices on this evidence.

## Physical QA and routing

The separate `com.remi.cookbook.v4.phasezero` installation remains available. Owner-assisted physical QA on the combined build covered camera barcode matching, a disposable receipt via camera and gallery with accurate editable rows, English and Arabic speech, transcript editing and cancellation. TalkBack labels, focus, switch states and the private-to-visible description transition worked according to the owner. Resizing was previously reported clear. These checks preceded the final routing correction.

The corrected QA APK was installed in place. With a disposable signed-in session, the Samsung opened Nutrition from a confirmed absent QA process and a warm process. Both reached dashboard content including Progress, Garden and Daily Bloom. The emulator also passed both launches. The dashboard check used an empty day. Full-size and populated rendering used separate fixtures.

The evidence does not cover an unknown physical barcode, a real receipt submission with a lost response, every possible spoken utterance, every launcher size and theme, or a physical interruption on this exact APK. See [regressions](PREMIUM_REGRESSION_RESULTS.md) and [recovery](PREMIUM_ROLLBACK_PLAN.md).
