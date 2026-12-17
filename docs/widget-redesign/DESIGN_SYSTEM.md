# REMI SIGNATURE · Signature Modern: design system

> See the [readability follow-up](READABILITY.md) for the current layouts, measured comparisons, signed-in checks and remaining owner review. This page records the earlier handover.

You approved this direction on 2026-12-17 ([concept C](concepts/concept-c-signature-modern.html)). The source of truth for every value below is `mobile-app/plugins/widget-layouts.js`. Clean Expo prebuild generates the Android resources from it, so nothing under `android/` is edited by hand.

## Principles

1. **One Remi colour block per widget.** Each widget keeps its own identity (cobalt, forest, amber with cobalt, Night, lavender) inside one family.
2. **Lemon means "do this".** It appears only on primary actions (+ 250 ml, add item) and on the "Next" meal tag.
3. **Restrained type.** Regular and medium weights only, with no bold anywhere. Hero numbers carry the hierarchy through size, not weight.
4. **Every mark carries data.** Rings, segments and chips are drawn from confirmed values. Without a goal, a metric gets no ring, no track and no percentage.
5. **Arabic is a full layout of its own.** Arabic layouts are generated separately, with a right-to-left layout direction, Arabic-Indic digits, mirrored arrows and their own tighter vertical rhythm.

## Colour tokens (`@color/sig_*`, light / dark)

| Role | Token | Light | Dark |
|---|---|---|---|
| Text | `text` / `subtle` | #141A33 / #5F6579 | #F2F3FA / #A3A9BF |
| Hairline | `rule` | #141A33 at 9 % | #F2F3FA at 10 % |
| Primary action | `lemon` on `night` | #F8E45C / #0B1030 | #F3DF5B / #0B1030 |
| Hydration surface | `water_a → water_b → water_c` | #2242D4 → #1734BE → #132CA6 | #14257E → #0F1C66 → #0B154F |
| Hydration accent | `aqua` / `water_track` | #7FE3FF / white 20 % | #8AF0FF / white 14 % |
| Shopping | `shopping` / `block` / `market` | #FFFDF4 / #1D4B35 / #1D4B35 | #111A1D / #1F5A3E / #7ED8A2 |
| Kitchen | `kitchen` / `amber` / `accent` / `note` | #FFFDF4 / #F3A73E / #1734BE / #A0580F | #161C33 / #F0A640 / #4A66FF / #F0B46A |
| Meals | `meals` / `meals_ink` / `meals_sub` | #0B1030 / #FFFDF4 / ivory 62 % | #05081A / #F4F2EA / 58 % |
| Nutrition | `nutrition` / `track` | #EFECFA / #DCD6EF | #14112E / #2C2852 |
| Nutrition accents | `energy` / `protein` / `fibre` | #1734BE / #ED2B8C / #218C50 | #7C9BFF / #FF5AA6 / #44DA95 |

The dark collection is art-directed rather than inverted. Surfaces move to midnight, plum-night and forest-night, and accents get brighter so the progress graphics never turn muddy. Meals stays a Night card in both collections on purpose: it is the editorial, photo-led widget.

## Typography

| Role | Size (sp) | Weight | Used for |
|---|---|---|---|
| Hero | 42 (compact 36, shopping 40/28) | medium | Water intake, remaining items |
| Value | 15–22 | medium | Nutrition values, kitchen counts, recipe title (18) |
| Heading | 13 | medium | Widget title |
| Content | 13.5 | regular | Shopping item, kitchen label |
| Secondary | 12 | regular | Goal line, servings, quantities |
| Metadata | 10.5–11.5 | regular | Notes, legend labels, overflow |

**Typefaces.** The approved mockups use DM Sans and IBM Plex Sans Arabic. A launcher inflates RemoteViews in a restricted package context, and TextView ignores app `@font` resources there. This was verified on the Pixel launcher, where the Arabic text fell back to the system Naskh face. The widgets therefore use `sans-serif` and `sans-serif-medium`: Roboto on Pixel, SamsungOne on One UI, plus their Arabic companions. Latin text uses tabular figures. Arabic layouts drop letter-spacing and `tnum`, which made Arabic-Indic digits render as dots.

**Host scaling.** One UI reports a 3 × 2 widget as about 294 × 218 dp and then scales the view down by 0.833. `Bento.kt` therefore scales the hero and value sizes by `k = clamp(reportedHeight / 182, 1, 1.2)`, so the printed result matches the reference size. Hero numbers are measured with the system medium face and shrink before they would clip (floor: 60 %). Arabic hero numbers start smaller (36 sp, or 30 on compact), because the system Arabic face has taller line metrics.

## Geometry

- Outer radius: `@android:dimen/system_app_widget_background_radius` on Android 12+, otherwise 24 dp.
- Padding: 14 dp, or 12 dp on compact.
- Inner radius: 14 dp for count chips, 16 dp for the recipe photo, 18 dp for pills, 10 dp for tags.
- Controls: a 36 dp pill or disc inside a 48 dp touch frame (Water drink and Undo); the kitchen add disc is 28 dp inside 40 dp.
- Shopping rows are 30–35 dp tall at 3 × 2. That is below 48 dp, a known launcher-grid limitation (see the limitations section of VISUAL_ACCEPTANCE.md).

## Responsive size matrix

Below 224 dp width, a layout counts as **compact**. Above font scale 1.25, any width below 300 dp also counts as compact. Height decides the capacity inside each layout.

| Widget | Compact (2 × 2, ≥ 148 × 152) | Medium (3 × 2, measured 245–294 × 182–218) | Taller or wider |
|---|---|---|---|
| Hydration | Intake, goal line, quick-add segments, + amount, Undo | Intake, goal, 88 dp aqua ring with %, + amount, Undo | Same composition; the hero grows with `k` |
| Shopping | Forest band with count and add; 3 rows without quantities; overflow | Forest count column with add; up to 5 rows with quantities; overflow | Rows scale with height, up to 5 |
| Kitchen | Two chip rows (count, label, item) and add | Adds a recorded/estimated note and a chevron | Unchanged; whitespace is absorbed by the rows |
| Meals | Next meal: photo, "Lunch · Next" tag, title on 2 lines, servings | Featured photo, tag, title, servings, plus up to 2 other meals | Up to 4 other meals |
| Nutrition | 54 dp concentric rings, energy hero, protein and fibre lines | 96 dp concentric rings and a three-row legend | Unchanged |

Decoration goes first when space is short. Hero numbers shrink before they clip, the chevron and note drop on compact, and quantities drop on compact Shopping so that item names are not cut off.

**Arabic.** Each layout has an `_ar` variant with `layoutDirection="rtl"`. In those variants the Shopping column sits on the right, bars fill right to left, and arrows mirror through `autoMirrored`. Rings keep their clockwise sweep. Recipe and food names come from the app's existing Arabic catalogs.

## Graphics and asset inventory

| Asset | Type | Notes |
|---|---|---|
| Hydration ring | Canvas bitmap (`Ink.ring`), 88 dp | 10 % stroke, rounded cap, aqua on a white track |
| Quick-add segments | Canvas bitmap (`Ink.segments`) | goal ÷ amount segments (2–12), otherwise a continuous bar; mirrored in RTL |
| Nutrition rings | Canvas bitmap (`Ink.rings`), 96 or 54 dp | Concentric; a metric without a goal is skipped entirely |
| Recipe photos | Canvas crop (`Ink.dish`) | Existing authorized recipe images, sampled down, rounded corners |
| Dish fallback | Layer-list drawable | Neutral rounded tile with the dish line icon |
| Icons | Vector drawables (24-unit grid) | Original monoline: droplet, basket, fridge, dish, pulse, plus, undo, retry, chevron, check |
| Surfaces | Shape drawables | Gradient water card, start-rounded forest column, chips, pills, tag, hairline |
| Picker previews | Vector and WebP | Ring, segments and rings as vectors; three existing recipe photos |

No full-widget bitmap, no blur, no third-party or paid assets. Each bitmap is at most 2.75 × its dp size.
