# Signature Modern readability review

This review continues the five native widgets from `6d5e2f600e67dfc95ef07cc86334d260749a79be`. It supersedes earlier layout descriptions for this draft. The three owner screenshots are visual references only. The Nutrition baseline already contains the newer tall layout, so it differs from the screenshot with the small right-hand graphic.

## How to read the boards

Each link opens a three-row comparison of **Water, Shopping, Kitchen, Meals and Nutrition** from left to right. The rows show the handover APK, the corrected APK, then the corrected APK with 130% font and 480 dpi display scaling. Each uses the same full sample day at the same dp bounds. The harness inflates production RemoteViews in a restricted host on Android 15. These are fixture renders. See the launcher checks below for separate live evidence.

The default run used 420 dpi and 100% font. The table after the boards uses TextView.getTextSize() in pixels, divided by 2.625 and multiplied by the previously observed Samsung host scale of 0.833. These are estimates for that scale, not a fresh One UI measurement or glyph heights. The board widths are for comparison only. The 294 × 340 dp case matches the prior Samsung report. The 396 × 340 case models a wider position, without assuming every 4 × 3 host reports that width.

## Layout decisions

| Placement | Behavior |
|---|---|
| 2 × 2 | Keep the primary metric, compact progress, quick controls and fewer list rows. |
| 3 × 2 and 4 × 2 | Use the horizontal layouts. Enlarge the reading and action labels. Prefer the compact arrangement for constrained heights with enlarged fonts. |
| 3 × 3 | At 224 dp wide and 250 dp high or greater, use the tall family. Replace Shopping’s side rail with a count header and up to five real rows. Cluster each Kitchen count and icon with its food, source when available and overflow. |
| 4 × 3 and larger | At 370 × 285 dp or above with font scale up to 120%, place Water controls beside the ring. Show Undo when available. Keep other tall layouts responsive to available room. |

Meals reserves space for the title, servings and additional planned meals before sizing the featured image. Nutrition keeps the three colored measures under the rings. A missing target yields a quantity without a fabricated progress arc. Widget picker examples use the same generated typography and static example data. No live account data enters the picker.

## Regression and launcher verification

- QA source `d99589187e15a44bd29bb05f36cc7689e7a1e2da`. The next documentation commit adds evidence only. Embedded x86_64 debug QA package, Android 15 disposable emulator. Build SHA-256 `763780ba21f0e98aa115078a8034749d82f238ee6ef2183958a657b872fcf1f5`. Baseline APK SHA-256 `f4ee3ae05ca4da31bc216a26bb339fd10ea503912a0587fa27a13d96d1c4211d`.
- Historical run in REGRESSION_RESULTS.md was 743 passed, 0 failures, 1 skipped. At this handover the default local run was 744 passed, 0 failures, 1 skipped. With REMY_TEST_API_URL pointing to the isolated QA server the final local suite passed 745/745 including live connectivity. Typecheck, lint, widget prebuild validation, debug and instrumentation assembly passed. The test suite covers stale generation and household rejection, privacy, replay and pending states. No live household transfer was attempted.
- A clean Expo prebuild produced the initial corrected app. Subsequent sizing adjustments used the Expo widget generator and incremental Gradle builds. The Android test package contains the snapshot harness. No test data was written to the original installation.
- Signed-in launcher testing used a disposable account and seven pinned instances. On the first corrected build the private state hid Shopping before opt-in. Two Water instances showed zero, two Shopping instances showed three needed, and Kitchen showed one expiry and one low stock alert. The meal plan contained three Oat Bowl entries. Nutrition showed 600/2,000 kcal, 30/100 g protein and 14 g fibre with no goal. These matched the isolated service.
- On the draft before the last font adjustments, the test relay dropped the first successful 250 ml reply after commit. The next request matched byte for byte, returned the same row and left one record. Both Water widgets reflected 250 ml. Undo from the other widget restored zero. Shopping changed from three needed to two and back across the two copies. Final service read confirmed no water entries and three needed items. Kitchen opened the relevant tomato expiry details, the featured meal opened the populated plan and Nutrition opened its dashboard. This tests replay on a lost response, not every operating-system interruption.
- The signed-in Nutrition widget followed app language and theme changes in both directions on the penultimate APK. These are cropped **launcher** views with disposable totals, before the last Water-only adjustment. [Arabic dark](screens/readability/arDarkNutrition.webp) and [English light](screens/readability/enLightNutrition.webp). Returned the app to English and system theme.
- Each of the 160 matched cases uses the same instrumentation and fixture on both APKs. The final APK also ran 160 enlarged cases. The text probe flags missing layouts, line heights exceeding the view height by more than one pixel, or ellipsis on visible named text. It cannot rule out every parent crop or a longer user-supplied string.

- The installed hash matched the final APK. Two signed-in add/undo cycles on that APK returned to zero. Emulator confirmation times were 3,646 ms on the first add after instrumentation and 448 ms for Undo, then 505 and 497 ms warm. The first add included 1,029 ms of JS startup. These isolated samples do not establish Samsung performance. All 1,352 default and 1,168 enlarged named text readings cleared the fit probe. Restored 420 dpi and 100% font.

## Review boundary

This draft needs owner visual acceptance. No physical Samsung installation, rearrangement, new One UI scaling measurement or spoken TalkBack check was done here. The QA APK is for the x86_64 emulator, requires the isolated backend and is not a Samsung release. The widget-only changes trigger the repository’s Mobile CI workflow. The backend workflow is path-filtered. Keep the PR unmerged.

## Matched comparisons

| Size in dp | EN light | EN dark | AR light | AR dark |
|---|---|---|---|---|
| 164 × 182 | [Compare](screens/readability/compact-en-light.webp) | [Compare](screens/readability/compact-en-dark.webp) | [Compare](screens/readability/compact-ar-light.webp) | [Compare](screens/readability/compact-ar-dark.webp) |
| 248 × 182 | [Compare](screens/readability/medium-en-light.webp) | [Compare](screens/readability/medium-en-dark.webp) | [Compare](screens/readability/medium-ar-light.webp) | [Compare](screens/readability/medium-ar-dark.webp) |
| 294 × 218 | [Compare](screens/readability/samsung-en-light.webp) | [Compare](screens/readability/samsung-en-dark.webp) | [Compare](screens/readability/samsung-ar-light.webp) | [Compare](screens/readability/samsung-ar-dark.webp) |
| 248 × 270 | [Compare](screens/readability/tall-en-light.webp) | [Compare](screens/readability/tall-en-dark.webp) | [Compare](screens/readability/tall-ar-light.webp) | [Compare](screens/readability/tall-ar-dark.webp) |
| 330 × 182 | [Compare](screens/readability/wide-en-light.webp) | [Compare](screens/readability/wide-en-dark.webp) | [Compare](screens/readability/wide-ar-light.webp) | [Compare](screens/readability/wide-ar-dark.webp) |
| 294 × 340 | [Compare](screens/readability/samsung3x3-en-light.webp) | [Compare](screens/readability/samsung3x3-en-dark.webp) | [Compare](screens/readability/samsung3x3-ar-light.webp) | [Compare](screens/readability/samsung3x3-ar-dark.webp) |
| 396 × 340 | [Compare](screens/readability/wideTall-en-light.webp) | [Compare](screens/readability/wideTall-en-dark.webp) | [Compare](screens/readability/wideTall-ar-light.webp) | [Compare](screens/readability/wideTall-ar-dark.webp) |
| 420 × 420 | [Compare](screens/readability/large-en-light.webp) | [Compare](screens/readability/large-en-dark.webp) | [Compare](screens/readability/large-ar-light.webp) | [Compare](screens/readability/large-ar-dark.webp) |

## Arabic text measurements

| Widget and native view | dp width | Before px | After px | Before × 0.833 (sp equivalent) | After × 0.833 (sp equivalent) |
|---|---:|---:|---:|---:|---:|
| water name | 396 | 34.0 | 50.00 | 10.8 | 15.9 |
| water metric | 396 | 113.4 | 122.85 | 36.0 | 39.0 |
| water unit | 396 | 39.375 | 49.88 | 12.5 | 15.8 |
| water goal | 396 | 32.8125 | 42.00 | 10.4 | 13.3 |
| water left | 396 | 34.125 | 47.25 | 10.8 | 15.0 |
| water amount | 396 | 38.98125 | 47.25 | 12.4 | 15.0 |
| water undo_text | 396 | — | 39.38 | — | 12.5 |
| shopping metric | 294 | 100.8 | 100.80 | 32.0 | 32.0 |
| shopping name | 294 | 30.0 | 50.00 | 9.5 | 15.9 |
| shopping left | 294 | 30.0 | 39.00 | 9.5 | 12.4 |
| shopping label0 | 294 | 35.0 | 49.88 | 11.1 | 15.8 |
| shopping sub0 | 294 | 32.0 | 44.63 | 10.2 | 14.2 |
| shopping more | 294 | 29.0 | 37.00 | 9.2 | 11.7 |
| kitchen name | 396 | 34.0 | 50.00 | 10.8 | 15.9 |
| kitchen count0 | 396 | 116.0 | 110.25 | 36.8 | 35.0 |
| kitchen label0 | 396 | 37.0 | 52.50 | 11.7 | 16.7 |
| kitchen sub0 | 396 | 32.0 | 44.63 | 10.2 | 14.2 |
| kitchen note0 | 396 | 29.0 | 37.00 | 9.2 | 11.7 |
| meals period0 | 396 | 29.0 | 37.00 | 9.2 | 11.7 |
| meals recipe0 | 396 | 47.0 | 58.00 | 14.9 | 18.4 |
| meals serv0 | 396 | 32.0 | 39.00 | 10.2 | 12.4 |
| nutrition name | 396 | 34.0 | 50.00 | 10.8 | 15.9 |
| nutrition metric0 | 396 | 30.0 | 42.00 | 9.5 | 13.3 |
| nutrition pct0 | 396 | 47.25 | 73.50 | 15.0 | 23.3 |
| nutrition sub0 | 396 | 29.0 | 37.00 | 9.2 | 11.7 |
