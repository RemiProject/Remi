import type { EatingPlanCopy } from '../i18n/eating-plan';
import { formatFigure, presetForGoal } from './eating-plan-flow';

/**
 * What the "Your plan" card on the Nutrition Today view shows (pure, relative imports only).
 * - No goal: an invitation to choose a plan.
 * - A plan calculated from body data: the preset's name (Balanced / Muscle gain / Weight loss).
 * - Typed-in targets (or an older goal): "Your targets".
 * The three daily targets follow the hide-numbers setting: names only when hidden; "Not set" for a missing target.
 */
export interface PlanCardGoal {
  goalType: string | null; targetSource: 'CALCULATED' | 'MANUAL' | null;
  calorieTarget: number | null; proteinTargetG: number | null; fiberTargetG?: number | null;
}
export type PlanTargetKey = 'calorieTarget' | 'proteinTargetG' | 'fiberTargetG';
export interface PlanTarget { key: PlanTargetKey; label: string; value: string | null }
export type PlanCardView =
  | { kind: 'choose'; eyebrow: string; title: string; body: string; action: string }
  | { kind: 'plan'; eyebrow: string; title: string; targets: PlanTarget[]; action: string };

export const PLAN_TARGET_KEYS: readonly PlanTargetKey[] = ['calorieTarget', 'proteinTargetG', 'fiberTargetG'];

export function planCardView(copy: EatingPlanCopy, goal: PlanCardGoal | null, language: 'en' | 'ar', hideNumbers: boolean): PlanCardView {
  const card = copy.planCard;
  if (!goal) return { kind: 'choose', eyebrow: card.eyebrow, title: card.chooseTitle, body: card.chooseBody, action: card.chooseAction };
  const title = goal.targetSource === 'CALCULATED' ? copy.presets[presetForGoal(goal.goalType)].name : card.yourTargets;
  const targets = PLAN_TARGET_KEYS.map(key => {
    const label = copy.figures[key];
    if (hideNumbers) return { key, label, value: null };
    const value = goal[key];
    if (value === null || value === undefined) return { key, label, value: card.notSet };
    return { key, label, value: `${formatFigure(value, language)} ${key === 'calorieTarget' ? copy.figures.kcal : copy.figures.grams}` };
  });
  return { kind: 'plan', eyebrow: card.eyebrow, title, targets, action: card.change };
}
