import { describe, expect, it } from 'vitest';
import { recipeNutrition, type NutritionIngredient, type NutritionPer100g } from '@/modules/recipes/domain/recipe-nutrition.js';

const per100 = (overrides: Partial<NutritionPer100g> = {}): NutritionPer100g => ({
  calories: '100', proteinG: '10', carbsG: '20', fatG: '5', fiberG: '2', sugarG: '4', sodiumMg: '50', ...overrides,
});
const item = (quantity: string, unit: string, extra: Partial<NutritionIngredient> = {}): NutritionIngredient => ({
  quantity, unit, optional: false, food: {}, per100g: per100(), ...extra,
});

describe('recipeNutrition', () => {
  it('sums grams across units and divides by servings', () => {
    const result = recipeNutrition(2, [
      item('200', 'GRAM'),
      item('0.1', 'KILOGRAM'),
      item('2', 'PIECE', { food: { gramsPerPiece: '50' } }),
      item('1', 'CUP', { food: { densityGPerMl: '0.5' } }), // 240 ml × 0.5 g/ml = 120 g
    ]);
    // 200 + 100 + 100 + 120 = 520 g → 520 kcal → 260 per serving
    expect(result).toMatchObject({ calories: 260, proteinG: 26, carbsG: 52, fatG: 13, fiberG: 5.2, sugarG: 10.4, sodiumMg: 130 });
    expect(result).toMatchObject({ countedIngredients: 4, totalIngredients: 4, incompleteNutrients: [] });
  });

  it('leaves optional ingredients out of both the totals and the count', () => {
    const result = recipeNutrition(1, [item('100', 'GRAM'), item('500', 'GRAM', { optional: true })]);
    expect(result).toMatchObject({ calories: 100, countedIngredients: 1, totalIngredients: 1 });
  });

  it('skips ingredients without nutrition or a gram conversion instead of guessing', () => {
    const result = recipeNutrition(1, [
      item('100', 'GRAM'),
      item('100', 'GRAM', { per100g: null }),
      item('1', 'PIECE'), // no piece weight
      item('2', 'TABLESPOON'), // no density
    ]);
    expect(result).toMatchObject({ calories: 100, countedIngredients: 1, totalIngredients: 4 });
  });

  it('flags nutrients a counted ingredient does not report', () => {
    const result = recipeNutrition(1, [item('100', 'GRAM'), item('100', 'GRAM', { per100g: per100({ sugarG: null }) })]);
    expect(result?.sugarG).toBe(4);
    expect(result?.incompleteNutrients).toEqual(['SUGAR']);
  });

  it('returns null when nothing can be counted', () => {
    expect(recipeNutrition(4, [item('100', 'GRAM', { per100g: null })])).toBeNull();
    expect(recipeNutrition(4, [])).toBeNull();
  });
});

it('rejects invalid portions, zero quantities and non-finite nutrient profiles', () => {
  for (const servings of [0, -1, 1.5, NaN, Infinity]) expect(recipeNutrition(servings, [item('100','GRAM')])).toBeNull();
  expect(recipeNutrition(1,[item('0','GRAM')])).toBeNull();
  expect(recipeNutrition(1,[item('1','GRAM',{per100g:per100({proteinG:'NaN'})})])).toBeNull();
});
it('SR Legacy 168877 dry white rice and 170457 raw tomatoes scale by serving', () => {
  const rice = item('200','GRAM',{per100g:{calories:'365',proteinG:'7.13',carbsG:'79.95',fatG:'0.66',fiberG:'1.3',sugarG:'0.12',sodiumMg:'5'}});
  const tomato = item('100','GRAM',{per100g:{calories:'18',proteinG:'0.88',carbsG:'3.89',fatG:'0.2',fiberG:'1.2',sugarG:'2.63',sodiumMg:'5'}});
  expect(recipeNutrition(4,[rice,tomato])).toMatchObject({calories:187,proteinG:3.8,carbsG:40.9,fiberG:1,sodiumMg:4});
  expect(recipeNutrition(2,[rice,tomato])?.calories).toBe(374);
});

describe('catalogue piece estimates', () => {
  it('uses an SR clove for shared garlic only and preserves explicit weights', () => {
    const clove = item('2', 'PIECE', { catalogueFood: 'garlic' });
    expect(recipeNutrition(1, [clove])?.calories).toBe(6);
    expect(recipeNutrition(1, [{ ...clove, food: { gramsPerPiece: '5' } }])?.calories).toBe(10);
    expect(recipeNutrition(1, [{ ...clove, catalogueFood: null }])).toBeNull();
    expect(recipeNutrition(1, [{ ...clove, catalogueFood: 'garlic head' }])).toBeNull();
    expect(recipeNutrition(1, [{ ...clove, unit: 'CUP' }])).toBeNull();
  });
});
