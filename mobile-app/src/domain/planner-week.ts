import type { MealPlan, PlannedMeal, RecipeSummary } from '../services/kitchen-api';
import { formatAmount } from './plan-shopping';
import { nutritionComplete } from './nutrition';

export function validPlanDay(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(day + 'T12:00:00Z');
  return (
    Number.isFinite(d.getTime()) &&
    d.toISOString().slice(0, 10) === day &&
    d.getUTCFullYear() >= 1000 &&
    d.getUTCFullYear() < 9999
  );
}

// Civil dates must not change when clocks move through daylight saving.
export function calendarWeek(day: string) {
  const first = new Date(day + 'T12:00:00Z');
  first.setUTCDate(first.getUTCDate() - ((first.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) =>
    new Date(first.getTime() + index * 86400000).toISOString().slice(0, 10),
  );
}

export function readWeek(plans: MealPlan[]) {
  if (!Array.isArray(plans)) throw Error('Missing meal plans');
  const meals: PlannedMeal[] = [];
  let incomplete = false;
  for (const plan of plans) {
    if (!Array.isArray(plan?.meals)) {
      incomplete = true;
      continue;
    }
    for (const meal of plan.meals) {
      if (!meal?.id || !validPlanDay(meal.mealDate)) {
        incomplete = true;
        continue;
      }
      if (!meal.recipeName || !meal.recipeId || !(Number(meal.servings) > 0)) incomplete = true;
      meals.push({
        ...meal,
        mealType: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'].includes(meal.mealType) ? meal.mealType : 'OTHER',
      });
    }
  }
  return { meals, incomplete };
}

export function plannedEnergy(meals: PlannedMeal[], recipes: RecipeSummary[]) {
  if (!meals.length) return null;
  let total = 0;
  for (const meal of meals) {
    const n = recipes.find((recipe) => recipe.id === meal.recipeId)?.nutrition;
    const count = Number(meal.servings);
    if (
      !nutritionComplete(n) ||
      !n.totalIngredients ||
      !Number.isFinite(n.calories) ||
      n.incompleteNutrients?.some((v) => /calor|energy/i.test(v)) ||
      !(count > 0)
    )
      return null;
    total += count * n.calories;
  }
  return Number.isFinite(total) ? Math.round(total) : null;
}

// Inventory controls normalize to three decimals. Meal slots store numeric(5,2).
export function planServings(amount:string|null):string|null {
  if (!amount) return null;
  const value = formatAmount(amount);
  return /^\d{1,3}(?:\.\d{1,2})?$/.test(value) && Number(value)>0 ? value : null;
}
