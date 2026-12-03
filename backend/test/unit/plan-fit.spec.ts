import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { bandFor, planFit, planFitRank, type PlanFitGoal, type PlanFitNutrition, type PlanFitTargets } from '@/modules/recipes/domain/plan-fit.js';

const serving = (overrides: Partial<PlanFitNutrition> = {}): PlanFitNutrition =>
  ({ calories: 700, proteinG: 35, fiberG: 4, countedIngredients: 10, totalIngredients: 10, ...overrides });
const targets = (overrides: Partial<PlanFitTargets> = {}): PlanFitTargets =>
  ({ goalType: 'MAINTAIN', calorieTarget: 2100, proteinTargetG: 90, fiberTargetG: 30, ...overrides });

describe('planFit', () => {
  it('compares one serving with a third of the daily targets', () => {
    // Meal: 700 kcal, 30 g protein, 10 g fibre.
    expect(planFit(serving({ fiberG: 12 }), targets())).toEqual({
      band: 'GREAT', score: 100, reasons: ['HIGH_PROTEIN', 'FITS_MEAL', 'HIGH_FIBRE'], cautions: [], mealCalorieTarget: 700, mealProteinTargetG: 30,
    });
  });

  it('weight loss rewards lighter meals and flags large portions', () => {
    const loss = targets({ goalType: 'LOSE_WEIGHT', calorieTarget: 1800, proteinTargetG: 120, fiberTargetG: null }); // meal 600 kcal, 40 g
    // 420 kcal is 0.7 of the meal: fits and is light; 30 g protein is 0.75 of the meal (0.7 score). 0.5 x 0.7 + 0.5 x 1 = 85.
    expect(planFit(serving({ calories: 420, proteinG: 30, fiberG: 2 }), loss)).toMatchObject({ band: 'GREAT', score: 85, reasons: ['FITS_MEAL', 'LIGHT'], cautions: [] });
    // 1,000 kcal is 1.67 of the meal (0.2); 20 g protein is 0.5 (0.4). 0.5 x 0.4 + 0.5 x 0.2 = 30.
    expect(planFit(serving({ calories: 1000, proteinG: 20 }), loss)).toMatchObject({ band: 'FAIR', score: 30, reasons: [], cautions: ['LARGE_PORTION'] });
  });

  it('muscle gain weighs protein most and never calls a meal light', () => {
    const gain = targets({ goalType: 'GAIN_MUSCLE', calorieTarget: 3000, proteinTargetG: 150 }); // meal 1,000 kcal, 50 g
    // Calories fit (1.0), protein 0.3 of the meal (0.15). 0.65 x 0.15 + 0.35 x 1 = 44.75.
    expect(planFit(serving({ calories: 1000, proteinG: 15 }), gain)).toMatchObject({ band: 'FAIR', score: 45, reasons: ['FITS_MEAL'], cautions: ['LOW_PROTEIN'] });
    expect(planFit(serving({ calories: 500, proteinG: 55 }), gain).reasons).toEqual(['HIGH_PROTEIN']);
  });

  it('works with only one target', () => {
    expect(planFit(serving({ proteinG: 30 }), targets({ calorieTarget: null }))).toMatchObject({ band: 'GREAT', score: 100, reasons: ['HIGH_PROTEIN'], mealCalorieTarget: null });
    expect(planFit(serving(), targets({ proteinTargetG: null }))).toMatchObject({ score: 100, reasons: ['FITS_MEAL'], mealProteinTargetG: null });
  });

  it('uses 25 g of fibre a day when the plan has no fibre target', () => {
    expect(planFit(serving({ fiberG: 8.4 }), targets({ fiberTargetG: null })).reasons).toContain('HIGH_FIBRE');
    expect(planFit(serving({ fiberG: 8.3 }), targets({ fiberTargetG: null })).reasons).not.toContain('HIGH_FIBRE');
  });

  it('is UNKNOWN, with no claims, under 80% of ingredients counted, without nutrition, or without targets', () => {
    expect(planFit(serving({ countedIngredients: 7, totalIngredients: 10 }), targets())).toEqual({ band: 'UNKNOWN', score: null, reasons: [], cautions: [], mealCalorieTarget: 700, mealProteinTargetG: 30 });
    expect(planFit(serving({ countedIngredients: 8, totalIngredients: 10 }), targets()).band).toBe('GREAT');
    expect(planFit(null, targets()).band).toBe('UNKNOWN');
    expect(planFit(serving({ totalIngredients: 0, countedIngredients: 0 }), targets()).band).toBe('UNKNOWN');
    expect(planFit(serving({ calories: Number.NaN }), targets()).band).toBe('UNKNOWN');
    expect(planFit(serving(), targets({ calorieTarget: null, proteinTargetG: null }))).toMatchObject({ band: 'UNKNOWN', mealCalorieTarget: null, mealProteinTargetG: null });
  });
});

describe('bands and ranking', () => {
  it('GREAT from 80, GOOD from 60, FAIR below', () => {
    expect([100, 80, 79, 60, 59, 0].map(bandFor)).toEqual(['GREAT', 'GREAT', 'GOOD', 'GOOD', 'FAIR', 'FAIR']);
  });

  it('ranks UNKNOWN with FAIR, so missing data is never a penalty', () => {
    expect(['GREAT', 'GOOD', 'FAIR', 'UNKNOWN'].map((band) => planFitRank(band as never))).toEqual([0, 1, 2, 2]);
  });
});

describe('properties', () => {
  const goal = fc.constantFrom<PlanFitGoal>('MAINTAIN', 'GAIN_MUSCLE', 'LOSE_WEIGHT', 'CUSTOM');
  const anyTargets = fc.record({
    goalType: goal,
    calorieTarget: fc.option(fc.integer({ min: 1200, max: 5000 }), { nil: null }),
    proteinTargetG: fc.option(fc.integer({ min: 30, max: 300 }), { nil: null }),
    fiberTargetG: fc.option(fc.integer({ min: 15, max: 60 }), { nil: null }),
  });
  const anyServing = fc.record({
    calories: fc.integer({ min: 0, max: 3000 }),
    proteinG: fc.integer({ min: 0, max: 1500 }).map((tenths) => tenths / 10),
    fiberG: fc.integer({ min: 0, max: 400 }).map((tenths) => tenths / 10),
    totalIngredients: fc.integer({ min: 1, max: 20 }),
    countedIngredients: fc.integer({ min: 0, max: 20 }),
  }).map((s) => ({ ...s, countedIngredients: Math.min(s.countedIngredients, s.totalIngredients) }));

  it('a score is a whole number from 0 to 100 and its band matches; UNKNOWN exactly when data or targets are missing', () => {
    fc.assert(fc.property(anyServing, anyTargets, (s, t) => {
      const fit = planFit(s, t);
      const known = (t.calorieTarget !== null || t.proteinTargetG !== null) && s.countedIngredients / s.totalIngredients >= 0.8;
      expect(fit.band === 'UNKNOWN').toBe(!known);
      if (!known) { expect(fit.score).toBeNull(); expect(fit.reasons).toEqual([]); return; }
      expect(Number.isInteger(fit.score)).toBe(true);
      expect(fit.score).toBeGreaterThanOrEqual(0);
      expect(fit.score).toBeLessThanOrEqual(100);
      expect(fit.band).toBe(bandFor(fit.score!));
    }));
  });

  it('more protein never lowers the score', () => {
    fc.assert(fc.property(anyServing, anyTargets, fc.integer({ min: 0, max: 500 }), (s, t, extra) => {
      const before = planFit(s, t).score, after = planFit({ ...s, proteinG: s.proteinG + extra }, t).score;
      if (before !== null) expect(after).toBeGreaterThanOrEqual(before);
    }));
  });

  it('never calls a muscle-gain meal light, and never says a large portion fits', () => {
    fc.assert(fc.property(anyServing, anyTargets, (s, t) => {
      const fit = planFit(s, t);
      if (t.goalType === 'GAIN_MUSCLE') expect(fit.reasons).not.toContain('LIGHT');
      expect(fit.reasons.includes('FITS_MEAL') && fit.cautions.includes('LARGE_PORTION')).toBe(false);
    }));
  });
});
