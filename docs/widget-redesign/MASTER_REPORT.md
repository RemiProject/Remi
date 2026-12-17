# REMI SIGNATURE: premium widget redesign · master report

> See the [readability follow-up](READABILITY.md) for the current layouts, measured comparisons, signed-in checks and remaining owner review. This page records the earlier handover.

| | |
|---|---|
| Direction | **C · Signature Modern**, approved by the owner on 2026-12-17 |
| Branch | `feat/premium-signature-widgets` from `main` at `78189d4d6ebbebff1b590084cac25c1cdeb0de51` |
| QA APK | `artifacts/signature-widgets/Remi-Signature-Widgets-QA.apk` (git-ignored), 126,142,922 bytes |
| SHA-256 | `f4ee3ae05ca4da31bc216a26bb339fd10ea503912a0587fa27a13d96d1c4211d` (tall layouts incl. Nutrition; earlier `5381931d…`, `2cf71244…`). Verified on the emulator; **not yet installed on the Samsung** (the phone disconnected; it still has `5381931d…`) |
| Instrumentation APK | `Remi-Signature-Widgets-QA-Instrumentation.apk`, SHA-256 `365ada4789faf968741f8d79be0fb344eecb4e7e0f62ca7616fa748d8a6aaf9d` |
| Package | `com.remi.cookbook.v4.phasezero` (QA), version 4.0.0 (1), arm64-v8a and x86_64, signer SHA-1 `5e8f1606…` (existing QA certificate) |
| Status | Implemented and verified on an Android 15 emulator and on the physical Samsung SM-S948B (QA package only, 3 × 3, EN/AR × light/dark). **Still open: 3 × 3 height use, a physical 2 × 2 and 3 × 2 check, a signed-in end-to-end pass, and your sign-off.** Not merged |

## Deliverables

| Deliverable | Where |
|---|---|
| Three visual proposals | [concepts/](concepts/README.md) (A Quiet Luxury, B Organic Wellness, C Signature Modern) |
| Approved visual reference | [concept-c-signature-modern.html](concepts/concept-c-signature-modern.html) |
| Design tokens, type, geometry | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Responsive size matrix | [DESIGN_SYSTEM.md § Responsive size matrix](DESIGN_SYSTEM.md#responsive-size-matrix) |
| Original graphic asset inventory | [DESIGN_SYSTEM.md § Graphics and asset inventory](DESIGN_SYSTEM.md#graphics-and-asset-inventory) |
| Before and after | [before-after-launcher.webp](screens/before-after-launcher.webp) (same launcher and data), [before-after.webp](screens/before-after.webp) (Samsung before, Samsung-size after) |
| Launcher screenshots | `screens/launcher/` (EN/AR × light/dark) |
| Arabic/English and light/dark comparisons | `screens/after-*.webp`, `screens/states-*.webp` |
| Visual acceptance | [VISUAL_ACCEPTANCE.md](VISUAL_ACCEPTANCE.md) |
| Functional regression and performance | [REGRESSION_RESULTS.md](REGRESSION_RESULTS.md) |

## What changed and why

- **Layouts** (`plugins/widget-layouts.js`). The generator was rewritten for Signature Modern:
  - one template per widget and size;
  - light, dark, system (theme-following) and **separate Arabic** variants;
  - picker previews built from the same templates.
  
  Arabic layouts set RTL and drop Latin-only letter-spacing and tabular settings. Only RemoteViews-allowed classes are used.
- **Renderer** (`native-widgets/Bento.kt`). It binds the new IDs and keeps every behaviour of the old renderer:
  - the same slot and action bindings, retry and terminal handling;
  - privacy hiding and the litre rule.
  
  New in the renderer:
  - host-scaled type (`k`) for One UI's 0.833 view scaling;
  - hero numbers measured so they shrink before they clip;
  - "Saving…" instead of "Pending · Retry" while a write is executing, so Retry appears only once recovery is needed;
  - a recorded or estimated note on Kitchen;
  - servings on Meals;
  - "no goal" quantities on Nutrition;
  - JSON nulls that can never become text.
- **Graphics** (`native-widgets/Ink.kt`):
  - an aqua Hydration ring;
  - quick-add segments, mirrored in RTL;
  - concentric nutrition rings that skip metrics without a goal entirely;
  - bounded, sampled recipe crops.
  
  These replace the glass, bar and single arcs.
- **Picker previews** (`plugins/widget-previews.js`, `with-remi-widgets.js`): vector ring, segments and rings, plus the existing Koshari, Ful medames and kebab photos.
- **QA instrumentation only** (`androidTest/Fixture.kt`, `Snapshot.kt`, `WidgetReplay.kt`). These are fixture, snapshot, reset and pin modes. They are copied only into the debuggable `phasezero` QA test APK, never into the app or the original package.
- **Unchanged**: `Tiles.kt` (state, encryption, CAS, bindings, actions, job scheduling), `WidgetJob.kt`, all JavaScript and TypeScript, the backend, and the database. No migrations, no backend changes, no main-app redesign.

## Changed-file inventory

| File | Change |
|---|---|
| `mobile-app/plugins/widget-layouts.js` | Rewritten: Signature Modern tokens, drawables, icons, all layout variants |
| `mobile-app/plugins/widget-previews.js` | Rewritten: picker example vectors |
| `mobile-app/plugins/with-remi-widgets.js` | Picker photos; copies all QA androidTest sources |
| `mobile-app/native-widgets/Bento.kt` | Rewritten binding for the new layouts |
| `mobile-app/native-widgets/Ink.kt` | Rewritten graphics |
| `mobile-app/native-widgets/androidTest/WidgetReplay.kt` | Adds fixture, snapshot, reset and pin modes |
| `mobile-app/native-widgets/androidTest/Fixture.kt` | New: fixed sample day (EN/AR, states) |
| `mobile-app/native-widgets/androidTest/Snapshot.kt` | New: exact-size RemoteViews renders through a restricted host context |
| `mobile-app/scripts/test-widget-cards.cjs` | Compact capacity updated; two new regression tests |
| `docs/widget-redesign/**` | Concepts, design system, acceptance, regression, screenshots |

## Build and installation protection

- The canonical workspace `D:\Remi-Unified` stayed on the feature branch. Its existing `mobile-app/android` tree (the original package `com.remi.cookbook.v4`, built earlier today) was **not touched**.
- The QA build ran in a temporary detached worktree, `D:\RS`, with a short path because Windows CMake path limits broke a longer one. It used the documented QA environment (`REMI_QA_ANDROID=1`, the external QA Firebase file, loopback API). The worktree is removed after delivery.
- The APK was installed on a disposable emulator AVD (`Remi_Signature_QA`). With your approval it was then installed on the Samsung **as the QA package only** (`install -r` over the earlier QA build `88a34c69…`; no uninstall, no data clear). The installed hash matched. The original app, its widgets (ids 25–29, still 3 × 3), the original database, the Google session, Firebase credentials, port mappings, signing keys and backups were not touched.
- To install on the Samsung later: this QA package sits beside the original app. Install it over a previous `phasezero` QA build only, and **never over `com.remi.cookbook.v4`** without separate approval.

## Open items before merge

1. **Samsung visual pass.** Done at 3 × 3 ([samsung-board.webp](screens/samsung/samsung-board.webp)): no clipping, SamsungOne face, correct Arabic. Tall layouts for Hydration, Kitchen and Meals followed (`5381931d…`, installed as the QA package only, hash matched). Remaining: physical 3 × 2 and 2 × 2.
2. **Signed-in functional pass** on the isolated QA API and database: drink, undo, check and uncheck persisting; multiple instances; offline replay; theme and language sync. Then repeat on the Samsung.
3. **Your decision on water format:** "1.25 L" (current, kept) or "1,250 ml" (mockup).
4. Optional: let the Kitchen and Hydration layouts use the extra height at 3 × 3 more fully.

## Home-screen note (Samsung)

While capturing the second Samsung pass, horizontal swipes that began on a widget opened One UI's widget menu instead of changing page. Afterwards three **QA** instances (Water 32, Kitchen 34, Meals 35) reported 4 × 3 instead of 3 × 3; they may have been resized by those gestures. No widget was removed. Your original app's five widgets kept their 3 × 3 size. Page swipes are no longer used on the Samsung; later evidence comes from in-app snapshot renders and single frames.

## Build-disk note

The temporary build worktrees filled drive D: to 0 GB during the Nutrition build, stalling the native compile. The two leftover build folders (`D:\RS`, `D:\RT`, both detached, unregistered copies) were deleted, freeing 20 GB; the build then succeeded and the APK was verified (signature, zip integrity, identical JS bundle size). Your original API answered `/health/ready` 200 and the `ai-kitchen-db` container stayed healthy throughout.
