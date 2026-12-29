# Final Premium regression record

> For the subsequent private APK and open acceptance checks see [Premium stabilization](PREMIUM_STABILIZATION.md). This record describes the earlier baseline.

**Executable source** · `ad486aa4cf9f523d3713cf83ffac18392bbb888d` on main. The PR tip and merge have the same Git tree. [Combined Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50171295967) and [merged Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50172691660) passed. Backend CI was path-filtered on the application merge. The acceptance index is included in both workflow filters. The acceptance commit's checks are recorded in [GitHub Actions](https://github.com/RemiProject/Remi/actions?query=branch%3Amain).

| Check | Fresh result |
|---|---|
| Mobile, normal invocation | 752 passed, 0 failed, 1 opt-in live contract skipped |
| Mobile including disposable live API | **753 passed, 0 failed, 0 skipped**. This rerun includes the first suite |
| Backend unit | **514 passed in 57 files**, 0 failed, 0 skipped |
| LAN gateway | 3 passed, 0 failed, 0 skipped |
| Static checks | Backend and mobile typecheck and lint passed. Backend generation and build passed. GraphQL schema regeneration produced no tracked diff |
| Disposable database | Applied migrations twice with no second change. Fixture setup, Phase 5, 6, 7 and 10 checks, safety categories, personal recipes and rolled-back scheduling verification passed |
| Android | Clean Expo Android prebuild and Gradle ARM64 assembly passed. Embedded bundle, asset, ABI, manifest, certificate and installed hash checks passed |
| Native fixtures | Android 15, 160 cases at 420 dpi and font scale 1.0, then 160 at 480 dpi and 1.3. Zero flagged lines among 1,352 and 1,168 measurements. Restored 420 dpi and 1.0 |
| Reused RemoteViews | 192 private-to-visible title checks passed inside the 320 cases, covering three sensitive providers, eight sizes, two languages, two themes and both display profiles |
| Signed-in launcher | Warm and cold Nutrition opened on emulator and Samsung. Two emulator Water instances both went from 0 to 250 ml and back to 0 |

The native matrix covers all five providers. Measurements do not rule out every parent crop, unusual string or launcher override. There was no normalization of historical counts into new results. Prior 743-pass and 749-pass results belong to earlier builds.

## Corrections

The earlier verified QA digest was `81c12f834106cd36b231ece75e571da8aba3278cdf6fe4e4ca295faf825565ee`. Its documentation placeholder was corrected. The final routing QA digest is `ed6baa482289267588831ae9860d6254c1f14076e760a6057054826dbb24bf31`. Neither digest identifies the installed original package.

Nutrition occasionally restored Widgets. The first correction at `ec23a76` lets a valid Nutrition root open without waiting for unrelated widget data. Authentication, membership, day, identity and privacy guards remain. A cold retest still reproduced the fallback. At `9a52d18` the Android activity now retains the new widget-open intent when reusing a task while React starts. The fix is scoped to widget intents. Three routing cases and a generated native intent regression were added. No coverage was removed.

The disposable live run used the repository Phase 2 harness with background workers disabled. A separate attempt to restart the earlier QA service was denied by automatic approval review. No live provider or original database was substituted into the tests.

## Replay and timing on the final QA emulator

Sending the same live Water PendingIntent twice confirmed one 250 ml change in 3,009 ms. Replaying its stale binding left the display at 250 ml and logged a stale-binding rejection. The next Undo stayed on Saving with a scheduled job. Bringing QA to the foreground recovered the pending change and restored 0 ml. The measured confirmation was **55,283 ms**, including the wait before reopening. This was an instrumented run. Its cause is unresolved. Three normal launcher add and undo pairs immediately afterwards confirmed in 375/293, 300/299 and 285/325 ms and ended at zero. Keep the delayed background recovery case open. No similar delay was established on the updated original Samsung.

## Earlier controlled evidence

[Integrated QA](../widget-redesign/INTEGRATED_QA.md) measured Samsung Water add at 1,148 ms cold, Undo at 366 ms warm and Shopping check and uncheck at 304 and 363 ms. The earlier emulator recovered a dropped response in 3,181 ms with the same request and row, then undid the change in 498 ms. These timings precede the final routing patch. They do not describe new measurements on the owner's records. Notification presentation remains open in the [Samsung report](PREMIUM_SAMSUNG_ACCEPTANCE.md).
