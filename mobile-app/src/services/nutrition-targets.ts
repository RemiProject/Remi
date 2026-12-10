import type { Goal } from '../domain/nutrition-dashboard';

/**
 * The active goal's targets for Nutrition and recipes, and the "hide nutrition numbers" preference. When an eating
 * plan is saved its calorie, protein and fibre targets are the goal; with no goal, nothing is shown against a target.
 * Plain module (relative imports only) so scripts can validate the queries against the backend schema.
 */
export const DAILY_BLOOM_QUERY = `query DailyBloom($from: String!, $to: String!) {
    dailyNutrition(from: $from, to: $to) { date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount }
    hydrationDays(from: $from, to: $to) { date totalMl }
    myProfile { goal { goalType targetSource calorieTarget proteinTargetG fiberTargetG } preferences { hideNutritionNumbers } }
    hydrationPreference { targetMl defaultAmountMl }
  }`;

export const NUTRITION_GOAL_QUERY = 'query NutritionGoal { myProfile { goal { calorieTarget proteinTargetG fiberTargetG } preferences { hideNutritionNumbers } } }';

/** The goal's targets as saved, including an eating plan's fibre target; no goal means no targets. */
export function goalFrom(goal: Goal | null | undefined): Goal {
  return { calorieTarget: goal?.calorieTarget ?? null, proteinTargetG: goal?.proteinTargetG ?? null, fiberTargetG: goal?.fiberTargetG ?? null };
}

/** The active goal's targets and whether to hide the numbers shown against them. */
export interface NutritionGoal extends Goal { hideNumbers?: boolean }
export type NutritionGoalAnswer = { myProfile: { goal: (Goal & Partial<Pick<SavedPlan, 'goalType' | 'targetSource'>>) | null; preferences: { hideNutritionNumbers: boolean } | null } | null };

/** The saved goal as the "Your plan" card shows it: which plan (from goalType) or typed-in targets, and the targets. */
export interface SavedPlan extends Goal { goalType: string | null; targetSource: 'CALCULATED' | 'MANUAL' | null }

/** Null when no goal is saved. */
export function planFrom(goal: NonNullable<NutritionGoalAnswer['myProfile']>['goal'] | undefined): SavedPlan | null {
  if (!goal) return null;
  return { ...goalFrom(goal), goalType: goal.goalType ?? null, targetSource: goal.targetSource ?? null };
}

/** The goal plus the hide preference; null when there is no goal (nothing is shown against a target then). */
export function goalWithPreference(answer: NutritionGoalAnswer): NutritionGoal | null {
  const goal = answer.myProfile?.goal;
  return goal ? { ...goalFrom(goal), hideNumbers: hidesNumbers(answer) } : null;
}

/** The saved preference; off until the person turns it on. */
export const hidesNumbers = (answer: NutritionGoalAnswer) => answer.myProfile?.preferences?.hideNutritionNumbers ?? false;
