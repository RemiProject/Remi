# Catalogue and provenance register

The measurements compare public records in the protected snapshot restored to p0restore with a seeded and imported disposable p0fresh. No product or recipe changes were applied to the original. CATALOGUE_AND_INDEX_CHECKS.json includes the detailed counts.

| Measure | Restored | Imported QA |
|---|---:|---:|
| Active foods | 851 | 851 |
| Duplicates by trimmed lowercase name | 0 | 0 |
| English / Arabic aliases | 588 / 1,491 | 588 / 1,491 |
| Normalized aliases mapping to multiple food IDs per language | 0 | 0 |
| Public active recipes | 400 | 400 |
| Public recipes missing both source fields | 400 | 400 |
| Nutrition present / missing | 707 / 144 | 707 / 144 |
| Shelf-life mappings | 130 | 130 |
| Missing piece weight / density | 821 / 794 | 799 / 779 |
| Active products | 79 | 662 |
| Valid EAN-13 / EAN-8 | 79 / 0 | 644 / 18 |
| Products without a brand value | 0 | 55 |

All observed codes passed the alternating-weight check digit test. There were zero nonpositive recorded package sizes, densities or piece weights and no missing shelf-life source or inverted min/max range detected. These checks do not prove label accuracy or correct product matching. The QA importer adds 583 MENA records. The source database remains unchanged. No inferred conversions, alias merges, cooked/raw substitutions or nutrition backfills. Egyptian phrasing, brand mapping, food categories and clinical applicability require subject review. Keep stable IDs and unknown amounts visible as unknown.

## Rights and distribution

| Material | Evidence and decision |
|---|---|
| Nutrition | [USDA FoodData Central](https://fdc.nal.usda.gov/) identifies its data as CC0. Preserve source identifiers and audit food-level mapping. This does not cover unrelated text or images. |
| Shelf life | backend/data/README.md describes the FoodKeeper v128 produce extract and mapping. Keep estimates distinct from printed dates. No extrapolation for unmapped foods. |
| MENA labels | backend/data/sources/README.md describes the snapshot and exclusions. Review attribution, ODbL obligations and separate image rights using the [Open Food Facts API terms](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/). Hold public redistribution pending owner review. |
| Recipes | docs/recipe-sources.md lists eight adaptations. No verified mapping clears the 400 public database recipes. Require text, publisher, transformation, asset, permission and attribution records before public distribution. |
| Images | All eight recipe files in docs/recipe-image-manifest.json matched the bundled SHA-256. All four paths in docs/ingredient-image-manifest.json were absent, for tomatoes, spinach, lemon and yogurt. Mobile should reconcile the manifest. A hash match is not permission. Public recipe rows had zero imageUrl values. |

Distribution remains on hold. This is a release decision recorded for the owner. The development API still serves its local catalogue. No public service or licensing determination was made.
