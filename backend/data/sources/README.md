# Packaged foods in Egypt and the Middle East: sources, method and limits

Remi's barcode scanning needs label facts for the products people in Egypt and the Gulf actually buy. This folder records where that data comes from. `../products-mena.csv` is built from it.

## What's here

| File | What it is |
|---|---|
| `off-mena-raw.json` | A snapshot of the most-scanned packaged foods sold in Egypt, Saudi Arabia, the UAE, Jordan, Lebanon, Kuwait, Qatar, Bahrain and Oman, from Open Food Facts. It keeps only products whose label gives energy per 100 g. Made by `scripts/fetch-mena-products.mjs` |
| `../products-mena.csv` | The same products linked to Remi catalogue foods, with the label's values per 100 g (or 100 ml). Made by `scripts/build-mena-products.mjs` and imported with `pnpm data:import` |

**The snapshot (fetched 2026-11-11):**
- **Fetched:** 831 products with energy per 100 g, the most-scanned first. The five Egypt search pages contributed 193; a product sold in several countries is kept once.
- **Linked to catalogue foods:** 583 products, 122 of them from the Egypt pages. Together with `products.csv`, Remi knows 662 packaged products, 141 of them with Egyptian (622) barcodes.
- **Left out:**
  - 205 products that match no catalogue food (sauces, desserts, meat products, spice mixes);
  - supplements, alcohol and baby foods.

## Sources

| Source | Used for | Licence and terms |
|---|---|---|
| **Open Food Facts** ([data](https://world.openfoodfacts.org/data), [API docs](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/)) | Product names (including Arabic where given), brands, sizes, categories and label nutrition per 100 g | Open Database License 1.0. Remi must **credit Open Food Facts wherever the data appears**, which the scan screen does. A database derived from it must stay under ODbL. Every API call must send a User-Agent naming the app ([conditions](https://support.openfoodfacts.org/help/en-gb/12-api-data-reuse/94-are-there-conditions-to-use-the-api)) |
| **USDA FoodData Central** (already in `nutrition.csv`) | The nutrition of the linked catalogue food, used when a meal is logged | Public domain |
| **GS1 prefixes** ([GS1](https://www.gs1.org/prefixes), [list](https://en.wikipedia.org/wiki/List_of_GS1_country_codes)) | Recognising regional barcodes: 622 Egypt, 628 Saudi Arabia, 629 UAE, 625 Jordan, 528 Lebanon. **A prefix shows where the company registered, not where the product was made** | — |

## Labelling rules in the region (context for what a label can be trusted to say)

- **Egypt:** the National Food Safety Authority (NFSA) has the legal power to set labelling rules ([Executive Regulations, PM Resolution 412/2019](https://leap.unep.org/en/countries/eg/national-legislation/prime-minister-resolution-no-412-2019-promulgating-executive)). It has announced plans for mandatory, standardised nutrition labelling, as part of a sugar-reduction effort ([Amwal Al Ghad](https://en.amwalalghad.com/?p=201266)). I didn't find a published decision number or start date, so treat it as not yet in force. UNICEF found that **only 41% of packaged products in Egypt met basic international labelling standards** ([UNICEF Egypt](https://www.unicef.org/egypt/reports/healthiness-packaged-food-beverage-products-egypt)). For Remi this means labels can be missing or incomplete, so a scan must always fall back to the catalogue food.
- **Gulf (GCC):** nutrition labelling follows **GSO 2233**, "Requirements of nutritional labelling". The current edition is GSO 2233:2025 ([GSO](https://dgsm.gso.org.sa/store/standards/GSO:948492/GSO%202233:2025)), and its English draft was open for comment until September 2026 ([ChemLinked](https://food.chemlinked.com/news/food-news/gcc-drafts-english-version-of-gso-2235-requirements-of-nutritional-labeling)). Energy is declared in kcal per 100 g or 100 ml, and protein claims are judged per 100 g or 100 ml ([SFDA guide](https://sfda.gov.sa/sites/default/files/2021-04/AGuidetoNutritionClaims.pdf)). This is why Remi stores label values **per 100 g or 100 ml**.
- **Food composition for unpackaged Egyptian foods:** the reference is the National Nutrition Institute's *Food Composition Tables for Egypt* (1996), listed by FAO/INFOODS ([INFOODS Egypt](https://www.fao.org/infoods/infoods/tables-and-databases/egypt/en)). I found no digital copy, so Remi keeps USDA values for catalogue foods. Adding NNI values for regional dishes (ful, koshari, molokhia, baladi bread) is future work and would need the printed tables. The FAO tables in `~/Projects/nutrition - RAG/FAO-FCT` cover East and West Africa, not Egypt.

## How products are linked to catalogue foods

`build-mena-products.mjs` links each product to one catalogue food:
- **By category:** Open Food Facts category tags are checked one at a time, from the most specific to the most general, so a broad tag ("cereals and potatoes") never wins over a precise one ("potato crisps").
- **By name:** only when no category matches, the English or Arabic name is checked for whole words, with specific foods first, so "tuna in water" is tuna, not water.

The link decides the kitchen category, the shelf life and the recipe matching. **The scan screen always shows the product's own label values.** Some links are approximations on purpose: energy drinks and other sodas link to "cola", and flavoured milks to "whole milk". Re-run both scripts to refresh. A 503 from Open Food Facts means it was busy; re-running keeps what was already fetched.

## Not covered yet

- Products without a barcode (bakery bread, loose produce): use voice, a receipt or search.
- The nutrition **logged** for a scanned product comes from its catalogue food (USDA). Logging the exact label values needs product-level nutrition on meals; that's the next step.
- No Egypt-specific composition values (NNI 1996), as above.
