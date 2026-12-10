/**
 * Eating plans on the device: what to show after a preview or a refused save, and the inputs to send.
 * Pure: no network, no clock (the caller passes the local year), no React. The backend stays the authority;
 * the device checks below only catch mistakes early, with the same limits.
 */

export const EATING_PLAN_PRESETS = ['BALANCED', 'MUSCLE_GAIN', 'WEIGHT_LOSS'] as const;
export type EatingPlanPreset = (typeof EATING_PLAN_PRESETS)[number];
export const SEX_OPTIONS = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'] as const;
export type Sex = (typeof SEX_OPTIONS)[number];
export const ACTIVITY_LEVELS = ['SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE', 'VERY_ACTIVE'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export const BODY_FIELDS = ['weightKg', 'heightCm', 'birthYear', 'sex', 'activityLevel'] as const;
export type BodyField = (typeof BODY_FIELDS)[number];

/** The same limits as the backend. */
export const PLAN_LIMITS = {
  weightKg: { min: 10, max: 500 },
  heightCm: { min: 50, max: 260 },
  /** The API accepts 1900-2100; the backend also refuses the future and more than 120 years back. */
  birthYear: { min: 1900, maxAgeYears: 120 },
  calorieTarget: { min: 500, max: 20000 },
  proteinTargetG: { min: 1, max: 1000 },
  weightLossFloorKcal: 1200,
} as const;

export interface EatingPlanPreview {
  status: 'CALCULATED' | 'MANUAL' | 'MANUAL_REQUIRED' | 'NOT_OFFERED';
  preset: EatingPlanPreset;
  goalType: string | null;
  targetSource: 'CALCULATED' | 'MANUAL' | null;
  reason: string | null;
  missingFields: string[];
  ageYears: number | null;
  restingKcal: number | null;
  needsKcal: number | null;
  calorieTarget: number | null;
  calorieAdjustment: number | null;
  proteinPerKg: number | null;
  proteinTargetG: number | null;
  fiberTargetG: number | null;
}

export interface EatingPlanBodyInput { weightKg?: string; heightCm?: string; birthYear?: number; sex?: Sex; activityLevel?: ActivityLevel }
export interface EatingPlanManualInput { calorieTarget?: number; proteinTargetG?: number }
/** Either `body` (or nothing, to use saved body data) for a calculation, or `manual`; never both. */
export type EatingPlanInput =
  | { preset: EatingPlanPreset; body?: EatingPlanBodyInput; manual?: never; confirmedAdult?: true }
  | { preset: EatingPlanPreset; manual: EatingPlanManualInput; body?: never; confirmedAdult?: true };

export type ManualReason = 'SEX_NOT_SPECIFIED' | 'IMPLAUSIBLE_RESULT' | 'CALCULATION_ADULTS_ONLY';
export type InvalidCode = 'INVALID_BODY_DATA' | 'INVALID_EATING_PLAN_INPUT' | 'INVALID_PROTEIN_PER_KG' | 'INVALID_DEFICIT' | 'INVALID_CALORIE_TARGET' | 'INVALID_PROTEIN_TARGET';

/** What the plan screen shows next. */
export type PlanStep =
  /** Targets are ready to show and save (calculated or typed in). */
  | { kind: 'READY'; preview: EatingPlanPreview }
  /** Ask "I am 18 or older", then resend with confirmedAdult. */
  | { kind: 'CONFIRM_ADULT' }
  /** A minor restriction applies; there is no way past it. */
  | { kind: 'ADULTS_ONLY' }
  /** Ask for body-data consent; skipping means entering targets by hand. */
  | { kind: 'CONSENT' }
  /** Consent is given but the calculation needs these fields. */
  | { kind: 'BODY_FIELDS'; missing: BodyField[] }
  /** The calculation cannot be used; offer targets typed in by hand. */
  | { kind: 'MANUAL'; reason: ManualReason }
  /** Weight loss would go under 1,200 kcal a day. */
  | { kind: 'BELOW_FLOOR' }
  /** A value was refused; show the general message and keep the form. */
  | { kind: 'INVALID'; code: InvalidCode }
  /** Anything else: a general error, the form is kept. */
  | { kind: 'ERROR' };

const MANUAL_REASONS = new Set<string>(['SEX_NOT_SPECIFIED', 'IMPLAUSIBLE_RESULT', 'CALCULATION_ADULTS_ONLY']);
const INVALID_CODES = new Set<string>(['INVALID_BODY_DATA', 'INVALID_EATING_PLAN_INPUT', 'INVALID_PROTEIN_PER_KG', 'INVALID_DEFICIT', 'INVALID_CALORIE_TARGET', 'INVALID_PROTEIN_TARGET']);

function stepForReason(status: 'MANUAL_REQUIRED' | 'NOT_OFFERED', reason: unknown, missing: unknown): PlanStep {
  if (status === 'NOT_OFFERED') {
    if (reason === 'ADULT_CONFIRMATION_REQUIRED') return { kind: 'CONFIRM_ADULT' };
    if (reason === 'ADULTS_ONLY') return { kind: 'ADULTS_ONLY' };
    if (reason === 'BELOW_CALORIE_FLOOR') return { kind: 'BELOW_FLOOR' };
    return { kind: 'ERROR' };
  }
  // NO_BODY_DATA only happens without consent: offer consent, or targets by hand.
  if (reason === 'NO_BODY_DATA') return { kind: 'CONSENT' };
  if (reason === 'MISSING_FIELDS') {
    const fields = Array.isArray(missing) ? BODY_FIELDS.filter(field => missing.includes(field)) : [];
    return fields.length ? { kind: 'BODY_FIELDS', missing: fields } : { kind: 'ERROR' };
  }
  if (typeof reason === 'string' && MANUAL_REASONS.has(reason)) return { kind: 'MANUAL', reason: reason as ManualReason };
  return { kind: 'ERROR' };
}

/** The next step after previewEatingPlan. */
export function stepFromPreview(preview: EatingPlanPreview): PlanStep {
  if (preview.status === 'CALCULATED' || preview.status === 'MANUAL') return { kind: 'READY', preview };
  if (preview.status === 'MANUAL_REQUIRED' || preview.status === 'NOT_OFFERED') return stepForReason(preview.status, preview.reason, preview.missingFields);
  return { kind: 'ERROR' };
}

/** The next step after a refused preview or save. Takes the error's codes and details (BackendError's shape). */
export function stepFromError(error: unknown): PlanStep {
  const { codes, details } = (error ?? {}) as { codes?: unknown; details?: { reason?: unknown; missing?: unknown } };
  if (!Array.isArray(codes)) return { kind: 'ERROR' };
  if (codes.includes('BODY_DATA_CONSENT_REQUIRED')) return { kind: 'CONSENT' };
  if (codes.includes('EATING_PLAN_NOT_OFFERED')) return stepForReason('NOT_OFFERED', details?.reason, undefined);
  if (codes.includes('EATING_PLAN_MANUAL_REQUIRED')) return stepForReason('MANUAL_REQUIRED', details?.reason, details?.missing);
  const invalid = codes.find((code): code is InvalidCode => typeof code === 'string' && INVALID_CODES.has(code));
  return invalid ? { kind: 'INVALID', code: invalid } : { kind: 'ERROR' };
}

export type FieldIssue = 'WEIGHT_RANGE' | 'HEIGHT_RANGE' | 'BIRTH_YEAR_RANGE' | 'TARGET_REQUIRED' | 'CALORIE_RANGE' | 'PROTEIN_RANGE' | 'BELOW_CALORIE_FLOOR';
export type InputResult<K extends string> = { ok: true; input: EatingPlanInput } | { ok: false; issues: Partial<Record<K, FieldIssue>> };

/** Arabic-Indic and Persian digits become 0-9, and the Arabic decimal separator or a comma becomes a dot. */
export function normalizeNumber(value: string): string {
  return value.trim()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06F0))
    .replace(/[٫,]/g, '.');
}

function decimalIn(value: string, decimals: number, limits: { min: number; max: number }): string | null {
  const text = normalizeNumber(value);
  if (!new RegExp(`^\\d+(?:\\.\\d{1,${decimals}})?$`).test(text)) return null;
  const number = Number(text);
  return number >= limits.min && number <= limits.max ? text : null;
}

function wholeIn(value: string, limits: { min: number; max: number }): number | null {
  const text = normalizeNumber(value);
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return number >= limits.min && number <= limits.max ? number : null;
}

export function birthYearRange(localYear: number) {
  return { min: Math.max(PLAN_LIMITS.birthYear.min, localYear - PLAN_LIMITS.birthYear.maxAgeYears), max: localYear };
}

export interface BodyForm { weightKg: string; heightCm: string; birthYear: string; sex: Sex | null; activityLevel: ActivityLevel | null }

/**
 * A calculation: only the body fields the person filled in are sent (left out keeps the saved value).
 * Sending any of them needs consent first; the screen asks before it gets here.
 */
export function calculatedPlanInput(preset: EatingPlanPreset, form: BodyForm, localYear: number, confirmedAdult = false): InputResult<BodyField> {
  const issues: Partial<Record<BodyField, FieldIssue>> = {};
  const body: EatingPlanBodyInput = {};
  if (form.weightKg.trim()) {
    const weight = decimalIn(form.weightKg, 2, PLAN_LIMITS.weightKg);
    if (weight === null) issues.weightKg = 'WEIGHT_RANGE'; else body.weightKg = weight;
  }
  if (form.heightCm.trim()) {
    const height = decimalIn(form.heightCm, 1, PLAN_LIMITS.heightCm);
    if (height === null) issues.heightCm = 'HEIGHT_RANGE'; else body.heightCm = height;
  }
  if (form.birthYear.trim()) {
    const year = wholeIn(form.birthYear, birthYearRange(localYear));
    if (year === null) issues.birthYear = 'BIRTH_YEAR_RANGE'; else body.birthYear = year;
  }
  if (form.sex) body.sex = form.sex;
  if (form.activityLevel) body.activityLevel = form.activityLevel;
  if (Object.keys(issues).length) return { ok: false, issues };
  return { ok: true, input: { preset, ...(Object.keys(body).length ? { body } : {}), ...(confirmedAdult ? { confirmedAdult: true } : {}) } };
}

export interface ManualForm { calorieTarget: string; proteinTargetG: string }
export type ManualField = keyof ManualForm | 'form';

/** Targets typed in: at least one, whole numbers within the limits, and at least 1,200 kcal for weight loss. */
export function manualPlanInput(preset: EatingPlanPreset, form: ManualForm, confirmedAdult = false): InputResult<ManualField> {
  const issues: Partial<Record<ManualField, FieldIssue>> = {};
  const manual: EatingPlanManualInput = {};
  if (!form.calorieTarget.trim() && !form.proteinTargetG.trim()) return { ok: false, issues: { form: 'TARGET_REQUIRED' } };
  if (form.calorieTarget.trim()) {
    const calories = wholeIn(form.calorieTarget, PLAN_LIMITS.calorieTarget);
    if (calories === null) issues.calorieTarget = 'CALORIE_RANGE';
    else if (preset === 'WEIGHT_LOSS' && calories < PLAN_LIMITS.weightLossFloorKcal) issues.calorieTarget = 'BELOW_CALORIE_FLOOR';
    else manual.calorieTarget = calories;
  }
  if (form.proteinTargetG.trim()) {
    const protein = wholeIn(form.proteinTargetG, PLAN_LIMITS.proteinTargetG);
    if (protein === null) issues.proteinTargetG = 'PROTEIN_RANGE'; else manual.proteinTargetG = protein;
  }
  if (Object.keys(issues).length) return { ok: false, issues };
  return { ok: true, input: { preset, manual, ...(confirmedAdult ? { confirmedAdult: true } : {}) } };
}
