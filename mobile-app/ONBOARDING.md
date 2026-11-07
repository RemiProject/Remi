# First-run onboarding

New installs open `/onboarding` instead of Home. The tabs layout waits for the saved flag,
so Home never flashes first. If the flag cannot be read, the app opens normally
rather than trapping the user in onboarding.

Steps: Welcome → household size (1–6+) → diet + allergies → goals (up to 2) → pick
recipes (at least one) → done. Back and Skip sit at the top, with a 4-segment progress bar
for the four questions. Continue is pinned at the bottom. English and Arabic (RTL) use
the existing language preference and semantic theme tokens. No new dependencies.

Finishing writes the picked recipes into the Meal Planner, one per day starting today
(`breakfast` for the breakfast sample, otherwise dinner). It then adds their ingredients
to the shopping list through the same `shoppingInputsForMeals` + `addMissing` path as
**Add this week's meals**, so Kitchen food and existing list items are skipped. If a
write fails, the screen shows a retry error. Meals already written are not planned twice
on retry. Skip saves the answers so far with `skipped: true` and opens Home.

Storage: `remy.onboarding` = `{ version: 1, completedAt, skipped, answers }`, strictly
validated. Corrupt data is reported, never overwritten. Delete the key to see onboarding
again.

Not used yet: household size, diet, allergies and goals are saved but nothing reads
them. The two sample recipes have no servings or diet tags. They become useful once
recipes come from the backend (`DietaryRule`, `UserAllergyCategory`). Item names are
saved in the current language, so an English and an Arabic run can list the same food twice.

Tests: `scripts/test-onboarding.cjs` covers answer validation, the store (first run,
restart, failed write, corrupt data), seeding and copy parity. The flow was walked
through in Expo web at phone size in English (dark) and Arabic (RTL).
