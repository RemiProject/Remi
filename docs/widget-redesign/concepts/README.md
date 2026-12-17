# REMI SIGNATURE: widget concepts (Part A)

Status: **C · Signature Modern approved by the owner on 2026-12-17.** Part B is implemented; see [MASTER_REPORT.md](../MASTER_REPORT.md). These pages are the approved visual reference.

> The mockups use DM Sans and IBM Plex Sans Arabic. On a launcher the widgets use the system sans-serif faces, because launchers inflate RemoteViews in a restricted context that ignores app font resources. See [VISUAL_ACCEPTANCE.md](../VISUAL_ACCEPTANCE.md).

Branch `feat/premium-signature-widgets`, cut from `main` at the accepted baseline `78189d4d6ebbebff1b590084cac25c1cdeb0de51`. Workspace `D:\Remi-Unified`.

## How to view

The pages load the app's bundled fonts and recipe photos through relative paths, so they must be served from the repository root:

```powershell
npx --yes http-server D:\Remi-Unified -a 127.0.0.1 -p 8767
```

Then open `http://127.0.0.1:8767/docs/widget-redesign/concepts/index.html`. Static exports are in `png/` (WebP).

| File | Contents |
|---|---|
| `index.html` | Overview, side-by-side comparison, current Samsung baseline, recommendation |
| `concept-a-quiet-luxury.html` | Concept A: 5 widgets × compact and medium × EN/AR × light/dark |
| `concept-b-organic-wellness.html` | Concept B: same matrix |
| `concept-c-signature-modern.html` | Concept C: same matrix, plus interaction states |
| `board.html?k=A&m=0` | Exports a single board (m = 0 EN light, 1 EN dark, 2 AR light, 3 AR dark, s0/s1 states) |
| `concepts.js`, `concepts.css` | One renderer and one sample dataset shared by all three concepts |
| `png/A-0…C-3.webp`, `png/C-states-*.webp`, `png/overview.webp` | Rendered boards |

## Ground rules used in every mockup

- **Real launcher size.** The Samsung S948B measured 3 × 2 cells as about 245 × 182 dp visible, so medium is drawn at **248 × 182 dp** and compact (2 × 2) at **164 × 182 dp**, with 1 CSS px equal to 1 dp. Nothing was designed at a roomier size and then squeezed down.
- **One honest dataset.** Water: 1,250 of 2,000 ml with a 250 ml quick add. Shopping: 5 items left, one row checked. Kitchen: 2 expiring (one with a recorded date), 3 low. Meals: Ful medames, Koshari (next) and Egyptian kebab, using Remi's own recipe photos `eg-ful-medames`, `eg-koshari` and `eg-kebab`. Nutrition: Energy 1,240 of 2,000 kcal, Protein 45 of 60 g, and **Fibre 12 g with no goal**, which shows how a metric without a goal is handled.
- **RemoteViews only.** Text and every button are native views. Rings, the gauge and the liquid fill are small Canvas bitmaps, as `Ink.kt` already does. Surfaces are shape drawables. Icons are the existing original monoline paths from `widget-layouts.js`, plus bolt, egg, grain, lock and retry glyphs drawn on the same 24-unit grid. No part of a widget is flattened into one image, and nothing uses blur.
- **Arabic is laid out natively, not mirrored as an afterthought.** RTL flow, Arabic-Indic digits (ar-EG, the same as `Bento.kt` today), and IBM Plex Sans Arabic. Small caps and letter-spacing are dropped in Arabic, bars fill from right to left, and chevrons flip. Rings keep a clockwise sweep in both languages.
- **No fabricated progress.** Without a goal there is no ring, no bar and no percentage, only the real quantity and "no goal".

## The three directions

### A · Quiet Luxury
A warm-ivory family where each widget is told apart by one tinted surface and one accent. Small uppercase labels with wide tracking, regular-weight hero numbers, hairlines, and linear data: a capsule water gauge and thin nutrition bars.
*Strengths:* the calmest set, the most rows (4 shopping rows), the lowest native cost. *Risks:* on a busy wallpaper it can read as plain; the small caps need care at large font scales.

### B · Organic Wellness
Pastel surfaces, pebble tiles, a botanical leaf line, and sentence-case headings. The Hydration card *is* the glass: a two-layer liquid rises to the confirmed level. Nutrition uses ring chips with small metric glyphs.
*Strengths:* the warmest feel; the liquid card is memorable. *Risks:* nested tiles cost space (3 shopping rows); Arabic labels get tight in the Kitchen tiles; the full-card wave layer is the largest bitmap of the three.

### C · Signature Modern (recommended)
Each widget owns one Remi colour block: a cobalt Hydration card with an aqua ring, a forest count column on Shopping, amber and cobalt count tiles on Kitchen, a Night editorial Meals card, and lavender Nutrition with concentric rings. Lemon appears only on primary actions and the "Next" tag. On compact Hydration, a segmented bar shows one segment per quick add (8 × 250 ml).
*Strengths:* the most recognisably Remi, the best at-a-glance reading at 248 dp, the strongest dark-mode contrast, and a one-to-one match with the existing `Ink.kt` approach. *Risks:* bolder, so it relies on medium-weight type only; the Night Meals card in light mode is a deliberate exception.

**Recommendation: C, with A's typographic restraint.** That means medium weights only, hairline separators, and no decoration that does not carry data.

Concept C also includes **interaction states** in English light and Arabic dark:
- Saving: the confirmed value stays, and only the pill changes, with no Retry.
- Offline or retryable: Retry appears only once recovery is needed.
- Shopping pending: only the affected row changes.
- Kitchen empty: calm wording that never implies food is safe.
- Privacy hidden: no numbers and no rings.
- Signed out or expired: no earlier account data is shown.

## Behaviour changes these mockups imply (for owner awareness)

1. **Undo on compact Hydration.** All three concepts keep a 36 dp Undo button at 2 × 2; today's compact layout drops it. Its touch area would be padded to 48 dp.
2. **Thousands grouping**, as in 1,250 and ١٬٢٥٠. `Bento.kt` currently turns off grouping and switches to litres for exact multiples of 10 ml above 1 L, so 1250 shows as "1.25 L". The mockups show ml. Which one to keep is a choice for Part B.
3. **Compact Shopping shows names without quantities**, so long Arabic names such as "حليب كامل الدسم" are not cut off. Quantities show on medium and larger.

## Known native constraints to resolve in Part B

- **Custom fonts in RemoteViews.** DM Sans and Plex Arabic are bundled in the app. Widget XML can reference `@font/` resources on API 26+, but launchers differ. The first Part B task is to check this on the Samsung. If One UI ignores them, the fallback is `sans-serif-medium` (SamsungOne) for text, with the hero number unchanged in size and weight. The difference would be recorded in VISUAL_ACCEPTANCE.md.
- **Touch targets.** Shopping rows are about 30–35 dp tall at 248 × 182, below 48 dp. That matches today's limitation and is already documented. A 4 × 2 or taller widget gets 48 dp rows.
- **Photo crops** reuse `Ink.dish` with bounded sample sizes; a hero photo is 86 × 154 dp at most.

## Decisions needed from the owner

1. Which direction: A, B, C, or C with specific elements borrowed from A or B (for example B's liquid Hydration card inside the C family).
2. Water number format: grouped ml ("1,250 ml") or today's litre switch ("1.25 L").
