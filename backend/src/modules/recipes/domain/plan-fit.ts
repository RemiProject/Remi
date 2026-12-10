import type { RecipeNutrition } from '@/modules/recipes/domain/recipe-nutrition.js';

/**
 * How well one serving of a recipe fits a person's eating plan. Pure, and independent of the profile module:
 * the caller passes the active goal's targets.
 *
 * A serving is compared with one meal's share of the day (daily target / 3):
 * - calories: a window around the meal target per goal (weight loss favours lighter meals, muscle gain larger ones);
 * - protein: the share of the meal's protein target, which weighs more for muscle gain and weight loss.
 * The two give a 0-100 score and a band. Recipes with under 80% of their required ingredients counted are UNKNOWN:
 * no score, no claims, and no penalty in ranking (UNKNOWN ranks with FAIR).
 */

export type PlanFitGoal = 'MAINTAIN' | 'GAIN_MUSCLE' | 'LOSE_WEIGHT' | 'CUSTOM';
export type PlanFitBand = 'GREAT' | 'GOOD' | 'FAIR' | 'UNKNOWN';
/** Shown as "why this recipe", strongest first. */
export type PlanFitReason = 'HIGH_PROTEIN' | 'FITS_MEAL' | 'LIGHT' | 'HIGH_FIBRE';
/** Kept for the UI to word gently; never shown as a reason to cook. */
export type PlanFitCaution = 'LARGE_PORTION' | 'LOW_PROTEIN';

export interface PlanFitTargets {
  goalType: PlanFitGoal;
  calorieTarget: number | null;
  proteinTargetG: number | null;
  fiberTargetG: number | null;
}
export type PlanFitNutrition = Pick<RecipeNutrition, 'calories' | 'proteinG' | 'fiberG' | 'countedIngredients' | 'totalIngredients'>;

export interface PlanFit {
  band: PlanFitBand;
  /** 0-100; null when UNKNOWN. */
  score: number | null;
  reasons: PlanFitReason[];
  cautions: PlanFitCaution[];
  /** One meal's share of the daily targets, for the "why" line; null without that target. */
  mealCalorieTarget: number | null;
  mealProteinTargetG: number | null;
}

export const MEALS_PER_DAY = 3;
export const MIN_COUNTED_SHARE = 0.8;
export const DEFAULT_FIBRE_G = 25;
export const BAND_THRESHOLDS = { GREAT: 80, GOOD: 60 } as const;

/** Serving calories as a share of the meal target: inside `ideal` fits the meal, inside `ok` is acceptable. */
export const CALORIE_WINDOWS: Readonly<Record<PlanFitGoal, { ideal: [number, number]; ok: [number, number] }>> = {
  LOSE_WEIGHT: { ideal: [0.6, 1.0], ok: [0.4, 1.2] },
  MAINTAIN: { ideal: [0.75, 1.25], ok: [0.5, 1.5] },
  CUSTOM: { ideal: [0.75, 1.25], ok: [0.5, 1.5] },
  GAIN_MUSCLE: { ideal: [0.9, 1.4], ok: [0.7, 1.7] },
};
/** How much protein counts against calories in the score. */
export const PROTEIN_WEIGHT: Readonly<Record<PlanFitGoal, number>> = { LOSE_WEIGHT: 0.5, MAINTAIN: 0.4, CUSTOM: 0.4, GAIN_MUSCLE: 0.65 };
/** At or under this share of the meal target (and still a real meal) a recipe is LIGHT. */
export const LIGHT_SHARE = 0.75;
const LOW_PROTEIN_SHARE = 0.4;

const unknown = (mealCalorieTarget: number | null, mealProteinTargetG: number | null): PlanFit =>
  ({ band: 'UNKNOWN', score: null, reasons: [], cautions: [], mealCalorieTarget, mealProteinTargetG });

export function planFit(nutrition: PlanFitNutrition | null, targets: PlanFitTargets): PlanFit {
  const mealCalories = positive(targets.calorieTarget) ? targets.calorieTarget / MEALS_PER_DAY : null;
  const mealProtein = positive(targets.proteinTargetG) ? targets.proteinTargetG / MEALS_PER_DAY : null;
  if (mealCalories === null && mealProtein === null) return unknown(null, null);
  if (!nutrition || !hasEnoughData(nutrition)) return unknown(mealCalories, mealProtein);

  const windows = CALORIE_WINDOWS[targets.goalType];
  const reasons: PlanFitReason[] = [], cautions: PlanFitCaution[] = [];
  const parts: Array<{ score: number; weight: number }> = [];

  if (mealProtein !== null) {
    const share = nutrition.proteinG / mealProtein;
    parts.push({ score: share >= 1 ? 1 : share >= 0.7 ? 0.7 : share >= LOW_PROTEIN_SHARE ? 0.4 : 0.15, weight: PROTEIN_WEIGHT[targets.goalType] });
    if (share >= 1) reasons.push('HIGH_PROTEIN');
    if (share < LOW_PROTEIN_SHARE && (targets.goalType === 'GAIN_MUSCLE' || targets.goalType === 'LOSE_WEIGHT')) cautions.push('LOW_PROTEIN');
  }
  if (mealCalories !== null) {
    const share = nutrition.calories / mealCalories;
    const ideal = within(share, windows.ideal), ok = within(share, windows.ok);
    parts.push({ score: ideal ? 1 : ok ? 0.6 : 0.2, weight: 1 - PROTEIN_WEIGHT[targets.goalType] });
    if (ideal) reasons.push('FITS_MEAL');
    if (targets.goalType !== 'GAIN_MUSCLE' && share <= LIGHT_SHARE && share >= windows.ok[0]) reasons.push('LIGHT');
    if (share > windows.ok[1]) cautions.push('LARGE_PORTION');
  }
  // Fibre totals are lower bounds when an ingredient does not report it, so a high value is still true.
  if (nutrition.fiberG >= (positive(targets.fiberTargetG) ? targets.fiberTargetG : DEFAULT_FIBRE_G) / MEALS_PER_DAY) reasons.push('HIGH_FIBRE');

  const weight = parts.reduce((sum, part) => sum + part.weight, 0);
  const score = Math.round(100 * parts.reduce((sum, part) => sum + part.score * part.weight, 0) / weight);
  return { band: bandFor(score), score, reasons, cautions, mealCalorieTarget: mealCalories, mealProteinTargetG: mealProtein };
}

export function bandFor(score: number): Exclude<PlanFitBand, 'UNKNOWN'> {
  return score >= BAND_THRESHOLDS.GREAT ? 'GREAT' : score >= BAND_THRESHOLDS.GOOD ? 'GOOD' : 'FAIR';
}

/** Sort key for ranking, lower first. UNKNOWN ranks with FAIR, so missing data is never a penalty. */
export function planFitRank(band: PlanFitBand): number {
  return band === 'GREAT' ? 0 : band === 'GOOD' ? 1 : 2;
}

/** At least 80% of the required ingredients counted, and finite, non-negative values. */
export function hasEnoughData(nutrition: PlanFitNutrition): boolean {
  const values = [nutrition.calories, nutrition.proteinG, nutrition.fiberG];
  return nutrition.totalIngredients > 0 && nutrition.countedIngredients / nutrition.totalIngredients >= MIN_COUNTED_SHARE
    && values.every((value) => Number.isFinite(value) && value >= 0);
}

function within(value: number, [low, high]: [number, number]): boolean { return value >= low && value <= high; }
function positive(value: number | null): value is number { return value !== null && Number.isFinite(value) && value > 0; }
