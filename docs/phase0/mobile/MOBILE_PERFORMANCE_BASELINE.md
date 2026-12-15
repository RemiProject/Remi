# Mobile performance baseline

**No new measurements in Phase 0.** No device was attached and no APK was produced (`APK_BUILD_REPORT.md`). No numbers below are new, and none were estimated or fabricated.

## Previous recorded figures (from the audit; different builds)

| Metric | Value | Source |
|---|---|---|
| Review APK size | 156,195,735 bytes (≈149.0 MiB), arm64, development-signed | Due diligence ch.13 |
| Bundled JavaScript | 6,458,472 bytes | Due diligence ch.13 |
| Bundled assets | 1,268 files | ch.13. Matches the 1,268 assets Metro copied in this session's attempt 5 |
| Cold launch to activity | 1,315 ms (signed build) | ch.13 / RELEASE_READINESS |
| Warm launch (QA update) | 1,440 ms | ch.13 |
| Device | Samsung SM-S948B, Android 17 | docs/ANDROID_DEVICE_QA.md |

Those figures came from different builds and launch states, and neither measures time to interactive.

## Phase 0 code changes with performance impact

- Manual Add: one extra `matchReceiptItems` request per selected food (storage suggestion). It is async and does not block typing or saving.
- Offline cache: writes are queued per microtask with a generation check. No extra storage reads.
- Account exit: one FCM `deleteToken` call. Its cost is network-bound and it never blocks sign-out UI.
- Barcode review: the same components, reordered. No additional renders introduced.

## Measurement plan (device required)

`adb shell am start -W` cold and warm ×10, `dumpsys gfxinfo` frame stats on Kitchen, Recipes and Planner scrolls, `dumpsys meminfo` after ten camera cycles, a 30-minute session for memory drift, `adb shell dumpsys netstats` for a scripted session, APK and bundle sizes from the build. Run on the flagship plus one mid-range and one budget device, per the roadmap's reliability gate.
