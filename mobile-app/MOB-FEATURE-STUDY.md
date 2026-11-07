# Mob feature study → Remi

How Mob (Meal Planner & Recipes, iOS 6670216494) builds onboarding, Home and
shopping-list generation, and how to apply each to Remi.

**Source of evidence:** static reading of the installed `/Applications/Mob.app`
(Flutter). The Dart code (`App.framework`, unencrypted) exposes source file paths,
class names, analytics event names and UI copy; `flutter_assets` exposes data
files and image names. Only the native `Runner` launcher is FairPlay-encrypted
and was not touched. Nothing was executed or intercepted.

Legend: **Seen** = present in the bundle. **Inferred** = my reading of how the
pieces fit; not observed running.

> Use this for patterns only. Mob's copy, images, icons, fonts (General Sans,
> PP Right Grotesk), videos and recipe data are theirs; do not ship them in Remi.

---

## 1. Onboarding

### What Mob does

**Seen — two layers:**
- A **remote web funnel** in a WebView (`onboarding/funnel/funnel_webview_screen`,
  `funnel_bridge`, events `funnel_bridge_emit`, `funnel_completed`, endpoint
  `/funnel-answers`, `/api/funnel-account-links/app`). Answers collected on the
  web are linked to the account after sign-in. Adapty Onboardings is also bundled
  (`AdaptyOnboardings*`), so the funnel can be edited and A/B tested without an
  app release.
- A **native step flow** (`onboarding_flow_notifier`, `OnboardingStep`) built
  from sections:

| Order (inferred) | Section file | What it is (from copy/assets) |
|---|---|---|
| 1 | `onboarding_intro_section` | Hero slides (`onboardingIntro_1..3`, "Welcome to a smarter way to cook and eat") |
| 2 | `onboarding_statements_section` + `statement_reactions` | Relatable pain statements the user reacts to ("Cooking for myself and my kids is a constant struggle") |
| 3 | `onboarding_statistics_section` | Social-proof stats (`onboardingStatistics`, `onboardingCost/Time/Happy`) |
| 4 | `onboarding_dietary_section` | "Any dietary requirements?" (veggie/vegan/pescatarian/none images) |
| 5 | `onboarding_categories_section` | Pick goals: Healthy, High Protein, Speedy Dinners, Packed Lunches, Family-Friendly |
| 6 | `onboarding_recipe_selection_section` | Tinder-style **recipe swiper** ("Swipe to start planning your week of recipes") + `selected_recipes_bar` |
| 7 | `onboarding_loading_interstitial` | "Preparing recipes just for you…" — perceived-effort pause |
| 8 | `onboarding_shopping_list_section` | Shows the list *already generated* from their picks ("Say hello to your smart shopping list") |
| 9 | `onboarding_cro_reviews_section` | App-store-style reviews |
| 10 | `onboarding_auth_section` | Gate: "Create Free Account to unlock your Shopping List" |
| 11 | `onboarding_paywall_section` | Trial paywall (Adapty) |
| after | `NotificationPrePromptAfterOnboardingScreen` | Soft pre-prompt before the iOS permission ("We'll remind you to grab ingredients") |
| after | `first_app_session/*` | Guided first session ending in a 2 s logo video |

**Seen — the key trick:** `assets/data/automated_meal_plan.csv` maps **every pair
of two chosen categories → 13 pre-selected recipe IDs**. The "personalised" plan
in onboarding is a lookup table bundled in the app, so it is instant and works
offline. The loading interstitial is cosmetic.

**Inferred — why it converts:** the user builds something (a week of meals + a
shopping list) *before* being asked for an account, and the auth gate's copy
names the thing they would lose.

### Apply to Remi

Remi has no onboarding route yet. Smallest version that keeps Mob's core loop:

1. `src/app/onboarding.tsx` (expo-router), shown once; persist a
   `remy.onboarding` AsyncStorage key `{ version: 1, completedAt, answers }`
   using the same store pattern as `ShoppingStore`/`PlannerStore`.
2. Steps (keep 5–6, not 11): Welcome → household size (sets default servings) →
   dietary / allergies (Remi already has `DietaryRule`, `UserAllergyCategory`,
   `UserDislikedCategory` in the backend) → goals → pick 3–5 recipes (swipe or
   tap) → "Your plan + shopping list are ready" → sign up.
3. Precompute like Mob: a small `goal pair → recipeIds[]` table so step 5 is
   instant. Later replace with a backend query filtered by dietary rules.
4. On the last step write the picks into `PlannerStore` and run the shopping
   generator (section 3), so Home and Shopping are not empty on first open.
5. Ask for notification permission only after onboarding, behind a soft
   pre-prompt screen.

Use `react-native-reanimated` + `react-native-gesture-handler` (already
installed) for the swipe card; no new dependency needed.

---

## 2. Home page UI

### What Mob does

**Seen:** Home is a **list of typed sections** (`home/state/home_section.dart`,
`home_section_list.dart`), with section types including:

`dishOfTheDay` (hero card) · `quickSearch` · `categoryTiles` · `recipeRail`
(horizontal carousels) · `collections` · `recentlyViewed` ·
`inYourShoppingList` (rail of recipes in your current list) · `myMealsBanner`
("Your upcoming meals" with thumbnail row + Get started button) ·
`batch_recipe_rail` / `batch_recipe_hero_card` ("Cook once, eat in different
ways") · `chefs_carousel` · `personalisation_cta_tile` ·
`home_search_bar_sliver` (search pinned in a sliver header).

**Seen:** the rails are server-driven and personalised
(`personalised_rail_service`, `backend_homepage_personalised_collections`,
`home_cache`, events `rail_scrolled`, `rail_loading_latency`,
`home_page_loading_latency`). Each rail loads and reports independently.

**Inferred:** the backend returns an ordered array of `{ type, title, items }`;
the app maps `type → widget`. Section order and content can change without an
app release, and rails fail individually instead of blanking the page.

### Apply to Remi

Remi's Home (`HOME-REDESIGN.md`) already has greeting, search, kitchen
overview, Use First rail, recipe cards and a nutrition card, built as fixed
JSX. Move to Mob's model:

1. `type HomeSection = { id; type: 'useFirst' | 'upcomingMeals' |
   'inYourShoppingList' | 'recipeRail' | 'kitchenOverview' | …; title; items }`.
2. Home renders `sections.map(s => registry[s.type](s))` in one `FlatList`
   (search as a sticky header). Start with a local `buildHomeSections()` from
   inventory/planner/shopping stores; later serve it from GraphQL.
3. Add the two sections Mob ties to planning, which Remi's data already
   supports:
   - **Upcoming meals** banner from `PlannerStore` (next 3 planned meals,
     empty state → "Plan your week" CTA into onboarding/planner).
   - **In your shopping list** rail: recipes whose ingredients are on the list.
4. Remi has something Mob doesn't: inventory with expiry dates. A
   **"Cook with what you have"** rail (recipes ranked by % of ingredients in
   stock, Use First items weighted up) is the natural hero section.

---

## 3. Shopping-list generation

### What Mob does

**Seen — structure** (`features/shopping_list`, 80 files):
- A list is made of **recipes with servings** (`meal_recipe_item_state`,
  `recipe_section_state`, `shopping_list_servings_buttons`,
  event `serving_count_changed`) plus **custom items**
  (`custom_ingredients_section`, `custom_item_added_to_shopping_list`).
- Ingredients are **derived** from those recipes
  (`ingredient_regeneration_service`) and **merged across recipes**
  (`shared_ingredient_state`, `shared_ingredient_bottom_sheet`: tap a merged
  ingredient to see which recipes need it and how much each).
- Three views of the same list (`shopping_list_view_switched`):
  **by aisle** (`ingredients_aisle_view`, `aisle_checked`),
  **by recipe** (`ingredients_recipe_view`), and **flat list**.
- **Aisle mapping is a bundled table:** `assets/data/ingredients_by_aisle.csv`
  (~2,500 rows: `id, uuid, name, aisle, icon`), e.g. Chorizo → Meat & Fish,
  Orzo → Storecupboard. Each ingredient also gets an icon.
- **Cooked recipes** (`cooked_recipes_manager`, `recipe_marked_as_cooked`,
  `all_plan_recipes_cooked`) drop out of the list.
- **Smart suggestions**: "Recipes that share ingredients in your list"
  (`smart_suggestions_*`). They upsell recipes that reuse what you are already
  buying.
- Multiple named lists / plans (`/shopping-lists`, `manage_plans_view`, rename,
  delete, "Start new list"), sharing (`shopping_list_share_formatter`), backend
  sync (`shopping_list_sync_coordinator`), and a reminder ("At the shops?").
- Meal-plan generator (`/meal-plan/generate`, "How many meals?") feeds straight
  into the list (`meal_plan_added_to_shopping_list`).

**Inferred — the algorithm:**

```
items = []
for each recipe R in list, with chosen servings s:
  factor = s / R.servings
  for each ingredient I in R: items.push({ ingredientId, qty: I.qty*factor, unit, recipeId })
group items by (ingredientId, unit) → merged line { totalQty, sources[] }
attach aisle via ingredientId → aisle table; sort by aisle order
checked state is stored per merged line, so regenerating keeps ticks
add custom items (not regenerated) under their own section
```

Storing **recipes + servings** and deriving ingredients is the reason servings
changes, removing a recipe and marking it cooked all just work.

### Apply to Remi

Remi already has most of the data model. The backend has `RecipeIngredient
(foodId, quantity, unit)`, `Food.categoryId` (use it as the aisle), `PlannedMeal.servings`,
`ShoppingList` / `ShoppingListItem(foodId, quantity, unit, status)` and inventory.
The mobile `SHOPPING-LIST.md` says generation is not implemented yet.

1. Add a pure function in `src/domain/shopping.ts`:

   ```ts
   generateFromPlan(meals: PlannedMeal[], recipes: Map<string, Recipe>,
                    stock: Map<string /*foodId+unit*/, number>)
     → { foodId, unit, quantity, category, sources: { recipeId, quantity }[] }[]
   ```

   Steps: scale each ingredient by `meal.servings / recipe.servings` → merge
   by `foodId + unit` → **subtract inventory stock** (the edge Remi has over
   Mob: Mob only offers "already have it" ticks) → drop ≤ 0 → group by
   `Food.categoryId`. Keep `optional` ingredients unchecked by default.
   Add a unit test next to `scripts/test-shopping.cjs` (merge, scaling,
   stock subtraction, different units not merged).
2. Keep generated lines separate from manual ones, with `source: 'plan' |
   'manual'`. Regeneration replaces only `plan` lines and keeps the purchased
   flags of lines whose `foodId + unit` survives.
3. UI: add a segmented control **Aisle / Recipe / List** on the existing
   shopping screen (Aisle = current category groups). Tap a merged line → sheet
   listing `sources`.
4. Entry points: "Add to shopping list" on recipe detail and planner week,
   and a **Home rail** (section 2).
5. Later: do generation server-side as a `generateShoppingListFromPlan(mealPlanId)`
   mutation so the existing idempotency keys and household sharing apply.
   Unit conversion (g ↔ kg, tsp ↔ tbsp) before merging; Mob's evidence doesn't
   show whether it converts.

---

## Not established

- Exact step order, branching and A/B variants of the onboarding (the web funnel
  is remote and was not loaded).
- Real Home section order and which rails are personalised for which users.
- Mob's unit-merging and pantry rules; the server response shapes.
- Visual details (spacing, motion). Checking these needs Mob running on screen
  (the app is installed and can be opened on this Mac) or its App Store
  screenshots.
