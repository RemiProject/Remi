# Voice and barcode logging (version 4, theme 1)

Two fast ways to get food into Remi: say it, or scan its barcode. Both end in the flows Remi already trusts: the receipt review before anything is added to the kitchen, and the food log for what you ate. See [roadmap-v4.md](roadmap-v4.md) for where this sits.

## What people can do

| Where | What |
|---|---|
| Quick add → **Scan a barcode** | Point the camera at a pack (or type the digits). Remi shows the product, its label per 100 g or 100 ml with its source, and the catalogue food it counts as. **Add to kitchen** adds the whole pack; **Log as eaten** logs a serving |
| Quick add → **Say what you bought** | Opens the receipt screen. Tap **Say what you bought**, speak ("two kilos of tomatoes, a litre of milk and some basil"), and the usual receipt review lists each food with its amount before anything is added |
| Health → Log food → **Say what you ate** | "Two eggs, a slice of bread and 200 grams of yogurt": check the foods and amounts, then log them in one go |
| Health → Log food → **Scan a barcode** | The scanner, with logging as the main action |
| Receipt → **Type instead** | A plain list without prices ("2 tomatoes, milk") now works too, read like speech. On Android this pairs with the keyboard's own dictation until a native voice module exists there |

## How it works

### Voice
- **Speech to text:** `modules/remi-speech` is a small local Expo module (iOS) around Apple's Speech framework.
  - It runs **on the phone** whenever the language supports it (`requiresOnDeviceRecognition`).
  - Interaction is tap to start and tap to stop, which also works with VoiceOver, unlike hold-to-talk.
  - Text appears live while you speak.
  - Arabic uses `ar-EG`, English `en-US`.
  - The app asks for microphone and speech permission at first use, with the reasons in `app.json`.
- **Understanding what was said:** `src/domain/spoken-items.ts` splits the sentence into phrases (commas, "and", "plus", Arabic «و» including the joined form «وطماطم», «،») and reads each phrase's amount:
  - digits, number words in English and Egyptian Arabic, "half a kilo", «نص كيلو», "a dozen";
  - units (kg/كيلو, g/جرام, L/لتر, ml/مل);
  - pack words (bottle, can, pack, علبة, كيس, حبة), which are counted.

  The result has the same shape as a receipt, so catalogue matching (`matchReceiptItems`), the review screen and the kitchen add work unchanged.
- **Logging:** `src/components/voice-food-log.tsx` and `src/services/food-log.ts` call `logMeal` without touching kitchen stock. The log input is built once per confirmation, so a retry never logs twice.

### Barcode
- **Camera:** `expo-camera` scans EAN-13, EAN-8, UPC-A and UPC-E.
- **Lookup:** the server's `productByBarcode(barcode)` (`backend/src/modules/receipts/application/barcode.service.ts`) works in this order:
  1. **Remi's catalogue.** It holds 662 packaged products, including 583 from Egypt and the Middle East with their printed label (`data/products-mena.csv`; sources and method in [backend/data/sources/README.md](../backend/data/sources/README.md)).
  2. **Open Food Facts,** called from the server with an identifying User-Agent, 5-second timeout. The answer is cached in `ProductLookup`; misses are re-checked after 7 days.
  3. **Not found:** the app offers voice or typing instead.
- **Linking to a food:** every answer comes with a catalogue food match (stock, storage, alternatives), like a receipt line. When nothing matches, you name the food on the scan screen.
- **Database:** migration `0035_product_label_and_lookup.sql` adds `Product.label` and the `ProductLookup` cache table.
- **Credit:** label values from Open Food Facts are shown with "Open Food Facts (ODbL)", as their licence requires.

## Limits

- **Logged nutrition comes from the catalogue food (USDA),** not from the product's label. The label is shown alongside. Logging exact label values needs product-level nutrition on meals.
- **Voice is iOS only.** Android hides the voice button and keeps typing, which works with the keyboard's dictation.
- **The simulator has no camera.** Use "Type the barcode instead" there.
- **Matching gaps:** some regional products match no catalogue food (for example mixed-fruit nectars); you name them once on the scan screen.

## Checks

- **Tests:**
  - App: `node --test scripts/test-spoken-items.cjs` covers English and Arabic phrases, units, decimals and empty input.
  - Backend: `test/unit/barcode-product.spec.ts` covers label parsing, sodium in mg, Latin text in the Arabic name, and lookup order and caching.
- **End to end:** run against a local API instance with a test account. A curated Egyptian product answers from Remi's catalogue, an unknown code is fetched from Open Food Facts and cached, and made-up or malformed codes return nothing or an error.
