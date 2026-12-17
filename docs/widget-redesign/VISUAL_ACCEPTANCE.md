# Visual acceptance: Signature Modern

> See the [readability follow-up](READABILITY.md) for the current layouts, measured comparisons, signed-in checks and remaining owner review. This page records the earlier handover.

Reference: [concept C](concepts/concept-c-signature-modern.html), approved on 2026-12-17. Build: QA APK `f4ee3ae0…` (tall layouts for all four data-dense widgets; earlier passes used `2cf71244…` and `5381931d…`) (see [MASTER_REPORT.md](MASTER_REPORT.md)).

**Verdict: matches the approved reference on the emulator and on the physical Samsung SM-S948B (One UI, Android 17), with the documented differences below. Still open: tighter use of extra height at 3 × 3, a physical 2 × 2 and 3 × 2 check, and your sign-off.**

## Evidence

| Evidence | What it shows | Files |
|---|---|---|
| Real launcher, after | All five widgets pinned on the Android 15 Pixel launcher, fixture day, 3 × 3 cells | [EN light](screens/launcher/strip-en-light.webp), [EN dark](screens/launcher/strip-en-dark.webp), [AR light](screens/launcher/strip-ar-light.webp), [AR dark](screens/launcher/strip-ar-dark.webp); full pages `launcher/pixel-*-p1…p5.webp` |
| Real launcher, before vs after | The accepted Phase 2 renderer and the new one, same launcher, cells and data | [before-after-launcher.webp](screens/before-after-launcher.webp) |
| Exact-size renders | The real RemoteViews inflated through a restricted host context at compact 164 × 182, medium 248 × 182 and Samsung 294 × 218 dp (shown at 0.833) | [EN light](screens/after-en-light.webp), [EN dark](screens/after-en-dark.webp), [AR light](screens/after-ar-light.webp), [AR dark](screens/after-ar-dark.webp), `after-samsung-*.webp` |
| Interaction states | Saving, offline retry, row-local pending, empty kitchen, all done, no goal, three privacy-hidden widgets | `states-{en,ar}-{light,dark}.webp` |
| Before (Samsung) vs after | The accepted Samsung screenshots next to the Samsung-size renders | [before-after.webp](screens/before-after.webp) |
| **Samsung physical** | QA APK `2cf71244…` on the SM-S948B (serial …43AD), installed only as `phasezero`. The five pinned QA instances, 3 × 3 (294 × 340 dp layout, 0.833 host scale), fixture day, EN/AR × light/dark, cropped from real One UI screenshots | [samsung-board.webp](screens/samsung/samsung-board.webp), `screens/samsung/{en,ar}-{light,dark}-*.webp` |
| **Tall 3 × 3 layouts** | Hydration, Kitchen, Meals and Nutrition have their own compositions at ≥ 250 dp height: large scalable ring with remaining amount, two full-height count tiles, photo-led meal with the day's other meals, large concentric rings over a three-column reading row. Real Pixel launcher: [EN light](screens/launcher/strip-en-light.webp), [AR dark](screens/launcher/strip-ar-dark.webp). Rendered on the Samsung at 294 × 340 dp (EN/AR × light/dark); the real One UI frame shows Meals at 4 × 3 | [after-samsung-3x3.webp](screens/after-samsung-3x3.webp), [tall-en-light-meals-4x3](screens/samsung/tall-en-light-meals-4x3.webp), [tall-ar-dark-meals-4x3](screens/samsung/tall-ar-dark-meals-4x3.webp) |
| Live tap | +250 ml on the real launcher widget goes through receive, pending render, expedited job and headless auth | [tap-water.mp4](screens/launcher/tap-water.mp4) |

The exact-size renders come from `native-widgets/androidTest/Snapshot.kt`. It runs only in the debuggable QA instrumentation APK and never ships in the app. It calls the production `Bento` renderer and inflates with `RemoteViews.apply()` in a `CONTEXT_RESTRICTED` package context, the same allow-listed inflater a launcher uses. Re-run it with `am instrument -e mode snapshot -e variant full|pending|retry|rowpending|empty|private`.

## Acceptance gates

| Gate | Result | Notes |
|---|---|---|
| Clipped controls | Pass | Compact pill truncation ("25…") and four Arabic medium clips were found and fixed before the final build |
| Unnecessary recipe-name truncation | Pass | Featured title gets 2 lines; mini rows give the name its own line; compact Shopping drops quantities before names |
| Unreadable typography | Pass | Minimum 10.5 sp (metadata); hero shrinks to fit rather than clip |
| Weak dark-mode contrast | Pass | Brighter dark accents (#8AF0FF, #7C9BFF, #FF5AA6, #44DA95) on deep surfaces |
| Poor alignment | Pass | Ring %, pill text and count chips centred (a `textAlignment` override was fixed) |
| Oversized controls | Pass | 36 dp pill and disc in a 48 dp touch frame |
| Excessive decoration | Pass | No decorative artwork; every graphic is data |
| Misleading progress graphics | Pass | Fibre without a goal has no ring, no track, no % (tested) |
| Inconsistent shapes | Pass | Launcher radius on 12+, 14/16/18/10 dp inner system |
| Awkward Arabic layouts | Pass | RTL mirrored, Arabic-Indic digits, no Latin letter-spacing on Arabic |
| Unnecessary empty space | Pass | Hydration, Kitchen, Meals and Nutrition switch to purpose-built tall layouts at ≥ 250 dp; Shopping fills extra height with rows |
| Material discrepancies with the mockup | Pass with documented differences | Below |

## Documented differences from the mockup

1. **Typeface.** The mockup uses DM Sans and IBM Plex Sans Arabic; launchers render system sans-serif (Roboto or SamsungOne). The app's fonts cannot reach a launcher: in a restricted context, TextView ignores `@font` resources. This was observed on the Pixel launcher, where Arabic fell back to Naskh. Rendering text as bitmaps would break font scaling and accessibility, so it was not done.
2. **Water number format.** The accepted litre rule is kept, so 1250 ml shows as "1.25 L" rather than the mockup's "1,250 ml". Changing it is a one-line decision for you, not a cosmetic default.
3. **Kitchen source note in Arabic** ("تاريخ مسجّل" / "تقدير إرشادي") appears only on hosts at least 200 dp tall, such as the Samsung 3 × 2. On a 182 dp host, the Arabic third line would clip.
4. **Meals.** The "Next" tag follows the device clock, so the evening captures show dinner as next. The number of secondary rows follows the title length and host height.

## Native limitations

- Shopping rows are 30–35 dp tall at 3 × 2, below 48 dp. This was already accepted as a grid limit; taller hosts get more height per row.
- The Pixel launcher refused programmatic resizing below its 3 × 3 placement, so launcher captures are at 3 × 3. The 2 × 2 and 3 × 2 geometry is covered by the exact-size renders.
- Bitmap colours for rings and segments follow the theme at render time. If the system theme changes while the app process is dead, the XML surfaces switch immediately and the graphics update on the next render. This behaviour is unchanged from Phase 2.
- **Samsung, verified 2026-12-17:** One UI renders all five widgets in SamsungOne, with no clipping in EN/AR × light/dark at 3 × 3, correct Arabic-Indic digits and correct RTL mirroring. Your original `com.remi.cookbook.v4` app and its widgets were not changed (update time still 14:50:25). Only the QA package's widget state was replaced by the fixture day, which shows "Out of date" after an hour; `am instrument -e mode reset …WidgetReplay` clears it.
- **Not yet verified:** physical 2 × 2 and 3 × 2 placements, TalkBack, larger font and display sizes, and a signed-in round trip.
