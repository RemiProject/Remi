import { mealPeriods, type PlannedMeal } from './planner';

export type HomeSection = 'upcomingMeals' | 'kitchenOverview' | 'useFirst' | 'inYourShoppingList' | 'recipeIdeas' | 'nutrition' | 'shortcuts';

/** Section order for Home (Mob-style typed list). Planned meals move to the top; the list rail appears only when it has recipes. */
export function homeSections({ inventoryReady, hasUpcoming, hasListRecipes }: { inventoryReady: boolean; hasUpcoming: boolean; hasListRecipes: boolean }): HomeSection[] {
  return [
    ...(hasUpcoming ? ['upcomingMeals' as const] : []),
    ...(inventoryReady ? ['kitchenOverview' as const, 'useFirst' as const] : []),
    ...(hasListRecipes ? ['inYourShoppingList' as const] : []),
    'recipeIdeas', 'nutrition',
    ...(hasUpcoming ? [] : ['upcomingMeals' as const]), // empty state: a "plan your week" prompt lower down
    'shortcuts',
  ];
}

/** Next planned meals from today on, in date then meal-period order. */
export function upcomingMeals(meals: readonly PlannedMeal[], today: string, limit = 3) {
  return meals.filter((meal) => meal.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || mealPeriods.indexOf(a.period) - mealPeriods.indexOf(b.period)).slice(0, limit);
}

/** Recipes with at least one ingredient still to buy, with how many of their ingredients are on the list. */
export function recipesOnList(recipes: readonly { id: string; ingredients: readonly string[] }[], items: readonly { name: string; purchased: boolean }[], names: (ingredientId: string) => readonly string[]) {
  const open = new Set(items.filter((item) => !item.purchased).map((item) => item.name.toLocaleLowerCase()));
  return recipes.map((recipe) => ({ recipeId: recipe.id, total: recipe.ingredients.length, onList: recipe.ingredients.filter((id) => names(id).some((name) => open.has(name.toLocaleLowerCase()))).length }))
    .filter((entry) => entry.onList > 0);
}
