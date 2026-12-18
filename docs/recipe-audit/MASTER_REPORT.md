# Recipe audit · sr18-1

## Scope

The 400 shared rows on the paired database are the imported catalogue, not a second collection. There are 3,523 catalogue ingredient rows. A multiset comparison matched name, servings, food, quantity, unit and optional flag for every row against the protected database in read-only mode. The eight separately seeded cookbook adaptations are distinct. The combined public register contains 408 distinct normalized English names. A local-only report accounts separately for all personal rows. No private names, IDs, counts by household, links, instructions or food histories are published. The catalogue loader and eight-item seed script are separate and neither should be run against the original database. Personal imports store both source lines and resolved ingredients. Unmatched source lines now count against coverage. No orphaned meal-to-recipe or ingredient-to-food links were found in the read-only scan. Unsubmitted drafts and device-local caches were not extracted.

| Cuisine | Records | Cuisine | Records |
|---|---:|---|---:|
| Egyptian | 192 | Asian | 33 |
| Italian | 31 | Indian | 28 |
| American | 25 | Lebanese | 20 |
| Mexican | 16 | Moroccan | 8 |
| Turkish | 14 | Mediterranean | 10 |
| Greek | 9 | French | 9 |
| Spanish | 6 | Gulf | 4 |
| International | 3 | | |

## Method and findings

Run from repository root with Node and tar. Download the single [pinned source archive](SOURCE_REGISTER.md) outside the checkout. Run `node backend/scripts/audit-recipes.mjs PATH_TO_ZIP --check` to compare all outputs. Omit --check to regenerate. No database changes. The --qa-sql option emits a temporary-table rehearsal for r2test only.

- [Register](RECIPE_REGISTER.csv) and [mapping](INGREDIENT_MAPPING.csv) cover all shared definitions. 707 source IDs resolved. No broken food references or invalid serving counts surfaced. English names and instructions were checked for corresponding Arabic dictionary entries. Independent translation accuracy is unverified.
- [Nutrition](NUTRITION_COMPARISON.csv) has prior per-serving and recalculated batch and portion columns. Blank means unsupported. All 8 nutrients have numeric inputs for 247 recipes. 161 have gaps including 29 with missing profiles. 401 recipes use a piece or volume conversion requiring independent validation. All values are conditional estimates. No complete cooked yield was established, so per-100-g cooked values and serving weights are withheld.
- Sum the required ingredients only. Each contributes grams × SR value / 100. Divide by recipe servings, then multiply by the chosen portion count. Multiply an ingredient list by desired servings / base servings for a scaled batch. Internal calculations retain precision until CSV output. Remi's volume definitions are 5, 15 and 240 mL for teaspoon, tablespoon and cup. Volume needs food density and piece needs food weight. No guessed slice/portion conversion. No second cooking adjustment or absorption assumptions. Saturated fat is audit-only because the runtime schema lacks that field.
- [Profile patch](PROFILE_PATCH.csv) proposes moving 25 inferred zeros to unknown. QA first pass changed 25 fields on temporary copies, replay changed 0, then rolled back. [Proposed corrections](PROPOSED_CORRECTIONS.csv) lists 21 affected recipe nutrient totals, three classification changes and five proposed safety edits. Suppressing unsupported precision does not increase source coverage. The catalogue vegan filter moved from 94 to 91. Including cookbook tags the candidate count moved from 97 to 94. Five other records carry vegetarian tags and 309 remain unclassified. No guarantee about cross-contact or preparation.
- Backend nutrition loading serves recipe details and collections. Required invalid quantities or malformed profiles cannot inflate the counted set. API figures are rounded for compatibility. Incomplete fibre and sugar are lower bounds. Existing daily consumption is driven by meal events. The audit does not replay historical plans or meal logs. Full live parity across search, weekly views, cache refresh, recommendations, cooking, intake and the Nutrition widget remains open.

### Independent evidence

[Portion checks](MEASURE_EVIDENCE.csv) cover 3,580 ingredient lines including optional items and adaptations. Of 311 ingredient/unit pairs, 256 are direct mass inputs, 24 match the numeric weight of at least one possible USDA portion and 31 need review. Portion evidence is encoded as SR portion ID, modifier, reference amount and weight. Numeric matches do not prove the right size, variety, state or edible fraction. No replacement conversion is applied on weight similarity alone. The most frequent unresolved conversions are water by volume, tablespoons of sunflower oil, lemon juice and olive oil. A database density and an SR tablespoon are different evidence, particularly where the measure definitions differ.

[Image register](IMAGE_REGISTER.csv) identifies 400 WebP headers and eight JPEG headers. Original-source hashes for the 400 conversions come from assets/food/sources.json. These differ in meaning from the current asset hashes. Neither supplies usage rights. No repeated exact record hashes, matched duplicate Arabic titles or repeated complete eight-nutrient signatures were detected. The latter checks cannot exclude missing translations or partial duplicates.

See [selected method checks](EDITORIAL_REVIEW.md), [review queue](UNRESOLVED_ISSUES.md), [approval](DATABASE_APPROVAL.md) and [recovery](ROLLBACK_PLAN.md).
