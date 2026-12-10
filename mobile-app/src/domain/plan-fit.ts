import type { EatingPlanCopy } from '../i18n/eating-plan';

/** How a suggested recipe fits the active eating plan, as recipeSuggestions returns it. */
export type PlanFitBand = 'GREAT' | 'GOOD' | 'FAIR' | 'UNKNOWN';
export type PlanFitReason = 'HIGH_PROTEIN' | 'FITS_MEAL' | 'HIGH_FIBRE' | 'LIGHT';
export type PlanFitCaution = 'LARGE_PORTION' | 'LOW_PROTEIN';
export interface PlanFit { planFitBand?: PlanFitBand | null; planFitReasons?: readonly PlanFitReason[] | null; planFitCautions?: readonly PlanFitCaution[] | null }

/** The fields to request on recipeSuggestions nodes. */
export const planFitFields = 'planFitBand planFitReasons planFitCautions';

/** At most two reasons and one caution, so the line stays short; the same middle dot in both languages. */
const MAX_REASONS = 2, MAX_CAUTIONS = 1;
export const PLAN_FIT_SEPARATOR = ' · ';

/**
 * One short line saying why a suggestion fits the plan, e.g. "High protein · Fits your meal · Large portion".
 * Null with no active plan (no band), when the server cannot tell (UNKNOWN), or when there is nothing to say.
 * Unknown codes from a newer server are skipped.
 */
export function planFitLine(copy: EatingPlanCopy['planFit'], fit: PlanFit): string | null {
  if (!fit.planFitBand || fit.planFitBand === 'UNKNOWN') return null;
  const reasons = (fit.planFitReasons ?? []).map(code => copy.reasons[code]).filter(Boolean).slice(0, MAX_REASONS);
  const cautions = (fit.planFitCautions ?? []).map(code => copy.cautions[code]).filter(Boolean).slice(0, MAX_CAUTIONS);
  const parts = [...reasons, ...cautions];
  return parts.length ? parts.join(PLAN_FIT_SEPARATOR) : null;
}

/** Whether the line includes a caution (shown in the caution colour). */
export function planFitHasCaution(copy: EatingPlanCopy['planFit'], fit: PlanFit): boolean {
  return planFitLine(copy, fit) !== null && (fit.planFitCautions ?? []).some(code => !!copy.cautions[code]);
}
