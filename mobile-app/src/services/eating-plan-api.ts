import type { EatingPlanInput, EatingPlanPreview } from '../domain/eating-plan';
import { healthOperations } from './body-data';

/**
 * Eating-plan GraphQL operations. None of them is household-scoped. The request function is passed in
 * (kitchenRequest in the app), so scripts/test-eating-plan-logic.cjs can run these without a server.
 */

const PREVIEW_FIELDS = 'status preset goalType targetSource reason missingFields ageYears restingKcal needsKcal calorieTarget calorieAdjustment proteinPerKg proteinTargetG fiberTargetG';
const GOAL_FIELDS = 'goalType targetSource calorieTarget proteinTargetG fiberTargetG proteinPerKg calorieAdjustment startedAt';

export const eatingPlanOperations = {
  state: `query EatingPlanState { myProfile { bodyDataConsented profile { heightCm weightKg birthYear gender activityLevel } goal { ${GOAL_FIELDS} } preferences { hideNutritionNumbers } } }`,
  preview: `query PreviewEatingPlan($input: EatingPlanInputType!) { previewEatingPlan(input: $input) { ${PREVIEW_FIELDS} } }`,
  save: `mutation SaveEatingPlan($input: EatingPlanInputType!) { saveEatingPlan(input: $input) { ${GOAL_FIELDS} } }`,
  recordConsent: healthOperations.recordConsent,
  deleteBodyData: 'mutation DeleteBodyData { deleteBodyData { bodyDataConsented } }',
  setHideNutritionNumbers: 'mutation SetHideNutritionNumbers($hidden: Boolean!) { setHideNutritionNumbers(hidden: $hidden) { hideNutritionNumbers } }',
} as const;

export interface SavedGoal {
  goalType: string; targetSource: 'CALCULATED' | 'MANUAL'; calorieTarget: number | null; proteinTargetG: number | null;
  fiberTargetG: number | null; proteinPerKg: number | null; calorieAdjustment: number | null; startedAt: string;
}
export interface EatingPlanState {
  bodyDataConsented: boolean;
  profile: { heightCm: string | null; weightKg: string | null; birthYear: number | null; gender: string | null; activityLevel: string | null } | null;
  goal: SavedGoal | null;
  /** Null until the person has saved any preference. */
  preferences?: { hideNutritionNumbers: boolean } | null;
}

type Request = <T>(query: string, variables?: Record<string, unknown>, householdScoped?: boolean) => Promise<T>;

export async function loadEatingPlanState(request: Request): Promise<EatingPlanState> {
  return (await request<{ myProfile: EatingPlanState }>(eatingPlanOperations.state, {}, false)).myProfile;
}

/** Read-only: stores nothing. */
export async function previewEatingPlan(request: Request, input: EatingPlanInput): Promise<EatingPlanPreview> {
  return (await request<{ previewEatingPlan: EatingPlanPreview }>(eatingPlanOperations.preview, { input }, false)).previewEatingPlan;
}

export async function saveEatingPlan(request: Request, input: EatingPlanInput): Promise<SavedGoal> {
  return (await request<{ saveEatingPlan: SavedGoal }>(eatingPlanOperations.save, { input }, false)).saveEatingPlan;
}

export async function recordBodyDataConsent(request: Request): Promise<void> {
  await request(eatingPlanOperations.recordConsent, {}, false);
}

/** Erases body data, its consent, target weights and the weight history; daily targets stay, as MANUAL. */
export async function deleteBodyData(request: Request): Promise<void> {
  await request(eatingPlanOperations.deleteBodyData, {}, false);
}

/** Hides calorie and gram numbers shown against targets (ranking still uses the plan). Returns the saved value. */
export async function setHideNutritionNumbers(request: Request, hidden: boolean): Promise<boolean> {
  return (await request<{ setHideNutritionNumbers: { hideNutritionNumbers: boolean } }>(eatingPlanOperations.setHideNutritionNumbers, { hidden }, false))
    .setHideNutritionNumbers.hideNutritionNumbers;
}
