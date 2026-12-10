import {
  ACTIVITY_LEVELS, SEX_OPTIONS, calculatedPlanInput, manualPlanInput, normalizeNumber,
  type ActivityLevel, type BodyField, type BodyForm, type EatingPlanPreset, type EatingPlanPreview, type FieldIssue, type InputResult, type ManualField, type ManualForm, type Sex,
} from './eating-plan';
import { arabicDigits } from '../i18n/eating-plan';

/**
 * Pure helpers behind the eating-plan screen (src/screens/eating-plan-screen.tsx), kept here so they can be tested
 * without React. Relative imports only.
 */

export type PlanMode = 'calculate' | 'manual';

const GOAL_PRESETS: Readonly<Record<string, EatingPlanPreset>> = { MAINTAIN: 'BALANCED', GAIN_MUSCLE: 'MUSCLE_GAIN', LOSE_WEIGHT: 'WEIGHT_LOSS' };

/** The preset matching the saved goal, so the screen opens on the current plan; Balanced otherwise. */
export function presetForGoal(goalType: string | null | undefined): EatingPlanPreset {
  return (goalType && GOAL_PRESETS[goalType]) || 'BALANCED';
}

export const emptyBodyForm: BodyForm = { weightKg: '', heightCm: '', birthYear: '', sex: null, activityLevel: null };
export const emptyManualForm: ManualForm = { calorieTarget: '', proteinTargetG: '' };

type SavedProfile = { heightCm: string | null; weightKg: string | null; birthYear: number | null; gender: string | null; activityLevel: string | null } | null;

/** The saved body data as form text. Only used after consent; unknown values are left empty. */
export function bodyFormFromProfile(profile: SavedProfile): BodyForm {
  if (!profile) return emptyBodyForm;
  return {
    weightKg: profile.weightKg ?? '',
    heightCm: profile.heightCm ?? '',
    birthYear: profile.birthYear == null ? '' : String(profile.birthYear),
    sex: (SEX_OPTIONS as readonly string[]).includes(profile.gender ?? '') ? profile.gender as Sex : null,
    activityLevel: (ACTIVITY_LEVELS as readonly string[]).includes(profile.activityLevel ?? '') ? profile.activityLevel as ActivityLevel : null,
  };
}

/** Same value after normalizing digits and decimals, so "72.50" and "72.5" (or "٧٢٫٥") count as unchanged. */
function sameNumber(text: string, saved: string | number | null): boolean {
  if (saved === null) return false;
  const typed = normalizeNumber(text), stored = normalizeNumber(String(saved));
  if (typed === stored) return true;
  return typed !== '' && Number.isFinite(Number(typed)) && Number(typed) === Number(stored);
}

/**
 * Only the fields that differ from the saved profile; the others are left empty, so they are not sent and the backend
 * keeps the saved value (and, for an unchanged birth year, the exact birth date).
 */
export function changedBodyFields(form: BodyForm, profile: SavedProfile): BodyForm {
  const saved = bodyFormFromProfile(profile);
  if (!profile) return form;
  return {
    weightKg: sameNumber(form.weightKg, profile.weightKg) ? '' : form.weightKg,
    heightCm: sameNumber(form.heightCm, profile.heightCm) ? '' : form.heightCm,
    birthYear: sameNumber(form.birthYear, profile.birthYear) ? '' : form.birthYear,
    sex: form.sex === saved.sex ? null : form.sex,
    activityLevel: form.activityLevel === saved.activityLevel ? null : form.activityLevel,
  };
}

type SavedGoal = { targetSource: string; calorieTarget: number | null; proteinTargetG: number | null } | null;
/** A saved plan with typed-in targets opens in manual mode with those targets filled in; anything else opens on the calculation. */
export function initialPlanForm(goal: SavedGoal): { mode: PlanMode; manual: ManualForm } {
  if (goal?.targetSource !== 'MANUAL') return { mode: 'calculate', manual: emptyManualForm };
  return { mode: 'manual', manual: {
    calorieTarget: goal.calorieTarget == null ? '' : String(goal.calorieTarget),
    proteinTargetG: goal.proteinTargetG == null ? '' : String(goal.proteinTargetG),
  } };
}

/** Body data goes with a calculation only once the person has consented; before that the preview asks for consent. */
export function planRequest(mode: PlanMode, preset: EatingPlanPreset, forms: { body: BodyForm; manual: ManualForm }, options: { consented: boolean; confirmedAdult: boolean; localYear: number }):
  InputResult<BodyField> | InputResult<ManualField> {
  if (mode === 'manual') return manualPlanInput(preset, forms.manual, options.confirmedAdult);
  return calculatedPlanInput(preset, options.consented ? forms.body : emptyBodyForm, options.localYear, options.confirmedAdult);
}

export type FieldIssues = Partial<Record<BodyField | ManualField, FieldIssue>>;
export function issuesOf(result: InputResult<BodyField> | InputResult<ManualField>): FieldIssues {
  return result.ok ? {} : result.issues;
}

/** Whole numbers in the person's language: Western digits with grouping in English, Arabic-Indic digits in Arabic. */
export function formatFigure(value: number, language: 'en' | 'ar'): string {
  if (language === 'ar') return arabicDigits(Math.round(value));
  return Math.round(value).toLocaleString('en-US');
}

export type FigureKey = 'calorieTarget' | 'proteinTargetG' | 'fiberTargetG' | 'needsKcal';
/** The targets to show for a ready preview, in order; estimated needs only for a calculated plan. */
export function figuresFor(preview: EatingPlanPreview): { key: FigureKey; value: number; unit: 'kcal' | 'grams' }[] {
  const rows: { key: FigureKey; value: number | null; unit: 'kcal' | 'grams' }[] = [
    { key: 'calorieTarget', value: preview.calorieTarget, unit: 'kcal' },
    { key: 'proteinTargetG', value: preview.proteinTargetG, unit: 'grams' },
    { key: 'fiberTargetG', value: preview.fiberTargetG, unit: 'grams' },
    { key: 'needsKcal', value: preview.status === 'CALCULATED' ? preview.needsKcal : null, unit: 'kcal' },
  ];
  return rows.filter((row): row is { key: FigureKey; value: number; unit: 'kcal' | 'grams' } => row.value !== null);
}
