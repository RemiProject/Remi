import { convertQuantity, type FoodConversionFactors } from '@/modules/units/domain/unit-converter.js';
import { Unit } from '@/shared/food-unit.js';

/** Per 100 g, as stored in NutritionProfile. Fibre and sugar are null when the source did not report them. */
export type NutritionPer100g = {
  calories: string; proteinG: string; carbsG: string; fatG: string;
  fiberG: string | null; sugarG: string | null; sodiumMg: string;
};

export type NutritionIngredient = {
  quantity: string; unit: string; optional: boolean;
  catalogueFood?: string | null;
  food: FoodConversionFactors; per100g: NutritionPer100g | null;
};

export type RecipeNutrition = {
  calories: number; proteinG: number; carbsG: number; fatG: number; fiberG: number; sugarG: number; sodiumMg: number;
  /** Required ingredients whose grams and nutrition were both known. */
  countedIngredients: number;
  totalIngredients: number;
  /** Nutrients that some counted ingredient does not report, so their totals are lower bounds. */
  incompleteNutrients: string[];
};

// Shared catalogue portions only. The SR Legacy portion IDs and weights are
// recorded in docs/recipe-audit/MEASURE_EVIDENCE.csv. Never apply these
// estimates to inventory units, household creations or logged snapshots.
const pieceGrams = new Map([
  ['garlic', '3'], // clove
  ['bell pepper', '119'], // medium
  ['chili pepper', '45'],
  ['lime', '67'], // 2 inch
  ['guava', '55'], ['mango', '336'], // edible portion
  ['pita bread', '60'], // large
  ['egg yolk', '17'], // large
]);

function servingFactors(item: NutritionIngredient): FoodConversionFactors {
  if (item.unit !== Unit.PIECE || item.food.gramsPerPiece != null || !item.catalogueFood) return item.food;
  return { ...item.food, gramsPerPiece: pieceGrams.get(item.catalogueFood) ?? null };
}

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * Nutrition per serving, summed from raw ingredient values (the same per-gram maths as meal logging).
 * Optional ingredients are left out. Ingredients without nutrition data or a gram conversion are skipped
 * and show up as countedIngredients < totalIngredients. Returns null when nothing could be counted.
 */
export function recipeNutrition(servings: number, ingredients: NutritionIngredient[]): RecipeNutrition | null {
  if (!Number.isSafeInteger(servings) || servings < 1) return null;
  const required = ingredients.filter((item) => !item.optional);
  const totals = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0 };
  const incomplete = new Set<string>();
  let counted = 0;
  for (const item of required) {
    if (!item.per100g) continue;
    let grams: number;
    try { grams = Number(convertQuantity(item.quantity, item.unit as Unit, Unit.GRAM, servingFactors(item))); }
    catch { continue; } // No density or piece weight for this unit: treat as uncounted, never guess.
    if (!Number.isFinite(grams) || grams <= 0) continue;
    const values = item.per100g;
    const valid = (v: string) => typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;
    if (![values.calories, values.proteinG, values.carbsG, values.fatG, values.sodiumMg].every(valid)
      || (values.fiberG !== null && !valid(values.fiberG)) || (values.sugarG !== null && !valid(values.sugarG))) continue;
    const factor = grams / 100;
    const n = item.per100g;
    totals.calories += Number(n.calories) * factor;
    totals.proteinG += Number(n.proteinG) * factor;
    totals.carbsG += Number(n.carbsG) * factor;
    totals.fatG += Number(n.fatG) * factor;
    totals.sodiumMg += Number(n.sodiumMg) * factor;
    if (n.fiberG === null) incomplete.add('FIBER'); else totals.fiberG += Number(n.fiberG) * factor;
    if (n.sugarG === null) incomplete.add('SUGAR'); else totals.sugarG += Number(n.sugarG) * factor;
    counted++;
  }
  if (!counted || !Object.values(totals).every(Number.isFinite)) return null;
  return {
    calories: Math.round(totals.calories / servings),
    proteinG: round(totals.proteinG / servings, 1),
    carbsG: round(totals.carbsG / servings, 1),
    fatG: round(totals.fatG / servings, 1),
    fiberG: round(totals.fiberG / servings, 1),
    sugarG: round(totals.sugarG / servings, 1),
    sodiumMg: Math.round(totals.sodiumMg / servings),
    countedIngredients: counted,
    totalIngredients: required.length,
    incompleteNutrients: [...incomplete].sort(),
  };
}
