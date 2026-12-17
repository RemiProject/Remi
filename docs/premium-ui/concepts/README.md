# REMI SIGNATURE · Everyday Intelligence: app UI concepts (Part A)

Status: **waiting for your approval.** No application code has changed. Implementation (Part B) starts only after you approve.

Branch `feat/premium-app-ui` (worktree `D:\RP`), cut from `main` at `78189d4`. The native widgets stay with the separate `feat/premium-signature-widgets` workstream; only the gallery previews here reflect the approved Signature Modern widget design.

## View

```powershell
npx --yes http-server D:\RP -a 127.0.0.1 -p 8767
```

Open `http://127.0.0.1:8767/docs/premium-ui/concepts/index.html`. Single boards: `board.html?s=<screen>` (EN light, EN dark, AR light, AR dark), `board.html?nav=light|dark`, `board.html?icons=light|dark`. Static WebP exports are in `png/`.

Screens: `home` (navigation demo), `addKitchen`, `addShopping`, `addRecipe`, `addIngredient`, `shopping`, `addItemSheet`, `receipt`, `voice`, `voiceListening`, `barcode`, `widgets`, `widgetGallery`.

## What to decide

1. **Bottom navigation:** A floating glass, B minimal pill, or **C Signature sculptural Add (recommended)**.
2. **Icon family:** **evolve Remi's own icon set (recommended)**, or adopt Lucide, Phosphor or Material Symbols (comparison in `index.html` §2).
3. **The overall direction** for the ten requested screens, or the specific changes you want.

## Honesty notes

- You chose to proceed without screenshots, so the "before" side is the code audit in `../UI_AUDIT.md`, not photos.
- No feature is invented. Voice shows a live transcript but no waveform, because the speech service has no audio level. The barcode scanner shows no torch, because none exists. The widget gallery says "Added" only after Android confirms.
- The effort table counts taps from today's code. Device measurements come in Part B.
