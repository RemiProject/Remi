# Owner review for sr18-1

**Conditionally approved, execution on hold.** The owner approved sr18-1 only after every listed safety check and a fresh verified backup. They also accepted both languages for the five instructions. The fresh restore passed. The running API and installed legacy client have not passed compatibility with nullable summaries and the new bilingual keys. No live changes have been made or scheduled. This batch is data only, with no schema migration or catalogue replacement.

* In ai_kitchen, change 24 unsupported sugar zeros and one fibre zero to NULL across exactly 24 shared NutritionProfile rows. [Field-level before and after, food and FDC identifiers](../recipe-audit/PROFILE_PATCH.csv).
* Change five RecipeStep instructions only on four shared recipes. The exact English text and sources are the five step rows in [the change ledger](../recipe-audit/PROPOSED_CORRECTIONS.csv). Arabic translations for those exact new keys are in mobile-app/src/i18n/recipe-content.ts. Existing keys are retained. Bilingual wording was accepted by the owner.
* [Effect of the nutrient edits](REHEARSAL_IMPACT.csv) and [recipe-by-recipe coverage](RESTORE_COVERAGE.csv). Calculations are read-time estimates. Keep historical snapshots immutable. Three exclusions from the vegan filter and the shared portion estimates are code changes. They require no database writes.
* Exclude all household records, new seed imports, automatic historical recalculation, stock conversion or permission changes. Do not change unrelated timestamps or use a generic migration runner.

The reviewed data digest is `cd9b2bd38c6195a37ec3f0a8e3a0cfe282f909710e892cc4c91684baac1846a5`. The digest checks the proposal and cannot confer authorization.

## Execution controls

The batch is conditionally authorized. Coordinate an approved maintenance window before any live write. Before proceeding, resolve the daily-summary unknown handling risk, check consumer compatibility, obtain editorial signoff, pause only the approved writers and take a fresh custom-format backup. Verify a fresh offline restore with matching schema, row counts and protected hashes. Compare all target IDs, timestamps and values against the reviewed copy. Capture the exact preimages by primary key under restricted access. Cancel on drift. Require the approved recipe code and translations before changing the text.

From repository root, generate UTF-8 SQL files without shell recoding. These are command templates for the named environment only. Use a secure database connection selected by the operator. Keep credentials out of arguments and history.

```sh
node backend/scripts/review-corrections.mjs remi_review apply > review.sql
psql -X -v ON_ERROR_STOP=1 -d remi_review -f review.sql
node backend/scripts/review-corrections.mjs remi_review reverse > undo-review.sql
psql -X -v ON_ERROR_STOP=1 -d remi_review -f undo-review.sql
# Only after all gates above
digest=cd9b2bd38c6195a37ec3f0a8e3a0cfe282f909710e892cc4c91684baac1846a5
node backend/scripts/review-corrections.mjs ai_kitchen apply "$digest" > authorized.sql
node backend/scripts/review-corrections.mjs ai_kitchen reverse "$digest" > rollback.sql
psql -X -v ON_ERROR_STOP=1 -d ai_kitchen -f authorized.sql
```

Expected first execution changes 24 profiles and five steps. Replay must update zero. Compare target preimages, all 94 fingerprints, all foreign keys, private ownership, protected relations and the affected recipe projections before resuming. Only NutritionProfile and RecipeStep may differ. Follow [rollback](ROLLBACK_GUIDE.md) on any mismatch.