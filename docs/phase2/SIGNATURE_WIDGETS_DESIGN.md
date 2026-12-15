# Remi Signature Widgets

## Physical design target

Samsung SM-S948B, One UI Home, 1080 × 2340 at 450 dpi. Each pinned instance reported 3 columns × 2 rows and 294.4 × 218.45 dp. The host reported 0.8333 resize ratio. The visible rectangle was 690 × 512 pixels, about 245 × 182 physical dp. Widget origins were at x 71 and y 161, 733 and 1305. The second page contained Meals and Nutrition. These measurements explain the tighter fit than the provider's nominal size. Existing pins keep their shape. New picker targets request 4 × 2, with 148 × 152 dp resize minima. The launcher makes the final cell decision.

| Widget | Compact, roughly 2 × 2 | Horizontal, including measured 3 × 2 | More height |
|---|---|---|---|
| Hydration | Intake, progress, add. No glass or undo. | Unit, goal, slim bar, glass, lemon action and conditional Undo | More space for glass and reading |
| Shopping | Short list, count and add. Quantities drop below 205 dp. | Three checks at 218 dp, secondary quantities, remaining hidden count | Four rows from 286 dp |
| Kitchen | Stacked counts and source links | Paired columns, distinct tones, slim divider, real first item with permission | More space for source detail |
| Meals | One period-based selection, thumbnail, up to two title lines | Agenda rows with actual mapped thumbnails and labels | Up to five rows |
| Nutrition | Three stacked readings | Goal arcs and comparable amounts, neutral numeric value without a goal | Larger dial area bounded by width |

Compact is below 224 reported dp, or 245 for Nutrition. Large font scaling selects compact below 300 dp above scale 1.25. Short layouts below 186 dp or above scale 1.15 remove secondary elements. All layout siblings use start-relative ordering. Arabic uses Egyptian Arabic number formatting, local food and recipe catalogs and mirrored navigation. Unknown user text stays in its original language. The host can rescale nominal 48 dp controls. Shopping rows on the measured grid are shorter than 48 dp. Very long names and enlarged font settings still need wider-device and accessibility review.

## Tokens and assets

The neutral and accent roles live in mobile-app/plugins/widget-layouts.js. Brand anchors are Cobalt #1734BE, Lemon #F8E45C, Ivory #FFFDF4, Night #0B1030, Bloom #ED2B8C and Fresh #218C50. Light surfaces use Paper #F7F5EF, Mint #E5F0E6, Ice #E4EDFF, Lavender #F0ECFA, Peach #FCE8D9 and Ink #17213A. Secondary Ink #667085 is deepened to #535F75 on tinted cards. Dark roles include Midnight #10162D, Elevated Navy #1B2440, Forest #112F27, Plum #30233E, White #F5F6FC and Secondary #AEB8D0. Peach and Plum are reserved. Dark arc colors are #719AFF, #FF5AA6 and #44DA95 against #354266. The light track is #CCD4EB.

Use Android sans-serif and sans-serif-medium for reliable launcher rendering and system Arabic fallback. Tabular numbers are requested. Base roles are display 36, title 16, primary 14, secondary 12 and metadata 11 sp. Geometry starts at 16 or 12 dp inset, 8 dp gap, 24 dp outside radius, 12 dp inner reference and 48 dp action boxes.

Original vector paths cover droplet, basket, fridge, dish, heart pulse, plus, undo, clock, package, circle, check, leaf and chevron. Ink.kt draws the 264 × 402 glass, 420 × 21 bar, 224 × 224 arcs and bounded photo crops. Only individual graphics become bitmaps. Text and targets remain native. The recipe lookup reuses the existing local name-to-file catalog. Unmatched names receive the dish icon. Exact name collisions with custom recipes remain a limitation. The picker uses shared layouts, localized sample strings, original example vectors and three existing recipe files. No reference pixels are embedded.

## Reference review

The new reference informed the cobalt glass, aqua progress, lemon pill, mint shopping surface, warm kitchen, food photography and three nutrition accents. The written constraints guided conflicts. Shopping has circular controls with space for quantities. Kitchen uses a divider instead of colored nested cards. Meals use rows in place of the reference's three narrow cards. Nutrition omits decorative photography. Only explicit targets create arcs.

The first Samsung pass removed the three clipped meal titles visible in the earlier design. Review found misaligned Kitchen counts, separated fibre units, English catalog items in Arabic, a left-origin Arabic bar and a locale reset during retry. The second implementation reserves source space in both columns, groups amounts with units, localizes catalog names and retains the language across headless calls. Visual approval belongs to the owner.
