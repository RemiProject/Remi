# Remy Bloom

## Baseline and intent

Remy Bloom is the Nutrition experience in Remy. It is a refinement of the
existing product, not a separate calorie-counting application. The primary
daily task is simple: understand today at a glance, then log food without
leaving the Nutrition context.

The visual idea is a calm garden tended through ordinary meals. Data is the
source of truth; the garden, rings, streaks, quests and achievements are
friendly representations of verified nutrition activity, never incentives to
eat less or skip meals.

## Existing implementation audit

| Area | Status | Existing source of truth |
| --- | --- | --- |
| Daily totals | Implemented | `UserDailyNutrition`, `dailyNutrition` |
| Meal logging and recipe nutrition | Implemented | Meals module and meal logging service |
| Daily rings | Implemented | `nutrition-rings.ts` |
| Forgiving streak | Implemented | `nutrition-rings.ts` (one rest day in seven) |
| XP and levels | Implemented | `nutrition-game.ts`, calculated from meals and closed rings |
| Daily and weekly quests | Implemented | `nutrition-game.ts` |
| Nine achievements | Implemented | `nutrition-rings.ts` |
| Goals, measurements and history | Implemented | Profile module, `weightHistory`, `nutritionOverview` |
| Allergies and health conditions | Implemented | Profile and Safety modules, server-owned per user |
| Nutrition UI | Partially implemented | Existing screen is a retro pixel/RPG presentation; it is the Bloom redesign target |
| Hydration records and reminders | Missing | No hydration persistence contract was found; do not simulate it client-side |

## Architecture

The mobile screen reads the existing authenticated GraphQL operations:

- `dailyNutrition(from, to)` for historical daily values.
- `myProfile` for goals, profile, allergies, conditions and dietary preferences.
- `weightHistory` and `nutritionOverview` for historical summaries.

The backend remains the only authority for nutrition and sensitive health
data. The Nutrition client must not infer missing nutrients as zero, create a
second health profile, or persist invented progress. Existing ownership is
enforced through authenticated server resolvers and user-scoped queries.

## Bloom design foundation

Bloom extends the established Remy theme with warm cream and deep navy
surfaces, cobalt primary actions, bloom green progress, soft-pink milestones,
and water-blue hydration affordances once a persisted hydration capability is
available. Cards use the established 4/8-point spacing scale, 16–18dp radius,
and the existing floating glass bottom navigation unchanged.

## Known limitations before implementation

- Hydration tracking, notification scheduling, and a dedicated garden state
  do not currently have a persisted backend contract. They require additive,
  migration-tested server work before any UI can claim persistence.
- Physical Android validation requires a connected device and a separately
  recorded result; automated Metro/bundle checks are not a substitute.
- The current feature branch is based on `origin/main` at `1c487db`; the
  admin portal branch is preserved separately and has not been modified.
