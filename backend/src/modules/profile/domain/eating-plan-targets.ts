import { DomainError } from '@/shared/domain-error.js';

/**
 * Daily targets for the three preset eating plans. Pure: no database, no clock (the caller passes the local day).
 *
 * - Needs: Mifflin-St Jeor resting energy times an activity factor, only with weight, height, birth year, sex
 *   (male or female) and activity level, and only for adults. Anything else means the person enters targets themselves.
 * - Balanced keeps needs. Muscle gain adds 250 kcal. Weight loss takes 300-500 kcal off (400 by default), never below
 *   1,200 kcal; at most 500 kcal a day is about 0.45 kg a week, under the 0.5 kg/week limit.
 * - Protein in grams per kg of body weight; fibre 14 g per 1,000 kcal.
 * - Weight loss is for adults only, whether calculated or entered by hand.
 */

export type EatingPlanPreset = 'BALANCED' | 'MUSCLE_GAIN' | 'WEIGHT_LOSS';
export type PlanGoalType = 'MAINTAIN' | 'GAIN_MUSCLE' | 'LOSE_WEIGHT';
export type Sex = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE' | 'VERY_ACTIVE';

/** The presets map onto the existing UserGoal.goalType values. */
export const PRESET_GOAL_TYPE: Readonly<Record<EatingPlanPreset, PlanGoalType>> = {
  BALANCED: 'MAINTAIN', MUSCLE_GAIN: 'GAIN_MUSCLE', WEIGHT_LOSS: 'LOSE_WEIGHT',
};

export const ACTIVITY_FACTORS: Readonly<Record<ActivityLevel, number>> = {
  SEDENTARY: 1.2, LIGHT: 1.375, MODERATE: 1.55, ACTIVE: 1.725, VERY_ACTIVE: 1.9,
};

/** Grams of protein per kg of body weight: the allowed range and the default inside it. */
export const PROTEIN_PER_KG: Readonly<Record<EatingPlanPreset, { min: number; max: number; default: number }>> = {
  BALANCED: { min: 0.8, max: 0.8, default: 0.8 },
  MUSCLE_GAIN: { min: 1.6, max: 2.0, default: 1.8 },
  WEIGHT_LOSS: { min: 1.2, max: 1.6, default: 1.4 },
};

export const WEIGHT_LOSS_DEFICIT = { min: 300, max: 500, default: 400 } as const;
export const WEIGHT_LOSS_FLOOR_KCAL = 1200;
export const MUSCLE_GAIN_SURPLUS_KCAL = 250;
export const FIBRE_G_PER_1000_KCAL = 14;
export const DEFAULT_FIBRE_G = 25;
export const ADULT_AGE = 18;
/** Same bounds as the UserProfile and UserGoal check constraints. */
export const BODY_LIMITS = { weightKg: { min: 10, max: 500 }, heightCm: { min: 50, max: 260 } } as const;
export const CALORIE_TARGET_LIMITS = { min: 500, max: 20000 } as const;
export const PROTEIN_TARGET_LIMITS = { min: 1, max: 1000 } as const;

/** Body data the person agreed to store. Only the birth year is kept, so ages can be a year off. */
export interface BodyData {
  weightKg: number | null;
  heightCm: number | null;
  birthYear: number | null;
  sex: Sex | null;
  activityLevel: ActivityLevel | null;
}

export interface CalculatePlanInput {
  preset: EatingPlanPreset;
  /** null when the person skipped body data or has not consented to storing it. */
  body: BodyData | null;
  /** The person's local day, YYYY-MM-DD. */
  today: string;
  /** "I am 18 or older", asked when the birth year cannot prove it. */
  confirmedAdult?: boolean;
  /** Within the preset's PROTEIN_PER_KG range; the preset default when left out. */
  proteinPerKg?: number;
  /** Weight loss only: 300-500 kcal; 400 when left out. */
  deficitKcal?: number;
}

export type MissingBodyField = 'weightKg' | 'heightCm' | 'birthYear' | 'sex' | 'activityLevel';

export interface CalculatedTargets {
  status: 'CALCULATED';
  preset: EatingPlanPreset;
  goalType: PlanGoalType;
  targetSource: 'CALCULATED';
  ageYears: number;
  /** Mifflin-St Jeor resting energy, kcal/day, rounded. */
  restingKcal: number;
  /** Resting energy times the activity factor, rounded: what the person needs to keep their weight. */
  needsKcal: number;
  calorieTarget: number;
  /** calorieTarget minus needsKcal: 0, +250, or -300 to -500. */
  calorieAdjustment: number;
  proteinPerKg: number;
  proteinTargetG: number;
  fiberTargetG: number;
}

export type ManualRequiredReason = 'NO_BODY_DATA' | 'MISSING_FIELDS' | 'SEX_NOT_SPECIFIED' | 'CALCULATION_ADULTS_ONLY' | 'IMPLAUSIBLE_RESULT';
export interface ManualRequired { status: 'MANUAL_REQUIRED'; preset: EatingPlanPreset; reason: ManualRequiredReason; missing: MissingBodyField[] }

export type NotOfferedReason = 'ADULTS_ONLY' | 'ADULT_CONFIRMATION_REQUIRED' | 'BELOW_CALORIE_FLOOR';
export interface NotOffered { status: 'NOT_OFFERED'; preset: EatingPlanPreset; reason: NotOfferedReason }

export type CalculatePlanResult = CalculatedTargets | ManualRequired | NotOffered;

export type AdultStatus = 'ADULT' | 'MAYBE_ADULT' | 'MINOR' | 'UNKNOWN';

/**
 * With only a birth year, someone turning 18 this year may still be 17: that year is MAYBE_ADULT and needs the
 * person's confirmation. A year that proves 18 or older is ADULT; anything younger is MINOR, whatever they confirm.
 */
export function adultStatus(birthYear: number | null, today: string): AdultStatus {
  if (birthYear === null) return 'UNKNOWN';
  const years = localYear(today) - birthYear;
  return years > ADULT_AGE ? 'ADULT' : years === ADULT_AGE ? 'MAYBE_ADULT' : 'MINOR';
}

/** Weight loss: adults only. A minor is never allowed; an unproven age needs the "18 or older" confirmation. */
export function weightLossAllowed(status: AdultStatus, confirmedAdult: boolean): NotOfferedReason | null {
  if (status === 'MINOR') return 'ADULTS_ONLY';
  if (status === 'ADULT' || confirmedAdult) return null;
  return 'ADULT_CONFIRMATION_REQUIRED';
}

/** Mifflin-St Jeor: 10 x kg + 6.25 x cm - 5 x age, + 5 for men, - 161 for women. */
export function mifflinStJeor(weightKg: number, heightCm: number, ageYears: number, sex: 'MALE' | 'FEMALE'): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears + (sex === 'MALE' ? 5 : -161);
}

export function fibreTargetFor(calorieTarget: number | null): number {
  return calorieTarget === null ? DEFAULT_FIBRE_G : Math.round(calorieTarget * FIBRE_G_PER_1000_KCAL / 1000);
}

export function calculatePlanTargets(input: CalculatePlanInput): CalculatePlanResult {
  const { preset, body, today } = input;
  const proteinPerKg = checkedProteinPerKg(preset, input.proteinPerKg);
  const deficit = checkedDeficit(preset, input.deficitKcal);
  if (body === null) return { status: 'MANUAL_REQUIRED', preset, reason: 'NO_BODY_DATA', missing: [] };
  checkBody(body, today);

  const adult = adultStatus(body.birthYear, today);
  if (preset === 'WEIGHT_LOSS') {
    const refused = weightLossAllowed(adult, input.confirmedAdult === true);
    if (refused) return { status: 'NOT_OFFERED', preset, reason: refused };
  }
  const missing = (['weightKg', 'heightCm', 'birthYear', 'sex', 'activityLevel'] as const).filter((field) => body[field] === null);
  if (missing.length) return { status: 'MANUAL_REQUIRED', preset, reason: 'MISSING_FIELDS', missing: [...missing] };
  if (body.sex !== 'MALE' && body.sex !== 'FEMALE') return { status: 'MANUAL_REQUIRED', preset, reason: 'SEX_NOT_SPECIFIED', missing: [] };
  // The equation is for adults; a birth year that may still be 17 counts once the person confirms.
  if (adult === 'MINOR' || (adult === 'MAYBE_ADULT' && input.confirmedAdult !== true)) {
    return { status: 'MANUAL_REQUIRED', preset, reason: 'CALCULATION_ADULTS_ONLY', missing: [] };
  }

  const ageYears = localYear(today) - body.birthYear!;
  const resting = mifflinStJeor(body.weightKg!, body.heightCm!, ageYears, body.sex);
  const needsKcal = Math.round(resting * ACTIVITY_FACTORS[body.activityLevel!]);
  // Extreme but allowed body values can give a figure no target should be built on: the person enters targets instead.
  if (needsKcal < CALORIE_TARGET_LIMITS.min || needsKcal + MUSCLE_GAIN_SURPLUS_KCAL > CALORIE_TARGET_LIMITS.max) {
    return { status: 'MANUAL_REQUIRED', preset, reason: 'IMPLAUSIBLE_RESULT', missing: [] };
  }
  let calorieTarget = needsKcal;
  if (preset === 'MUSCLE_GAIN') calorieTarget = needsKcal + MUSCLE_GAIN_SURPLUS_KCAL;
  if (preset === 'WEIGHT_LOSS') {
    // Never below 1,200 kcal: shrink the deficit toward 300; if even 300 would cross the floor, do not offer it.
    if (needsKcal - WEIGHT_LOSS_DEFICIT.min < WEIGHT_LOSS_FLOOR_KCAL) return { status: 'NOT_OFFERED', preset, reason: 'BELOW_CALORIE_FLOOR' };
    calorieTarget = Math.max(needsKcal - deficit, WEIGHT_LOSS_FLOOR_KCAL);
  }
  const proteinTargetG = clamp(Math.round(body.weightKg! * proteinPerKg), PROTEIN_TARGET_LIMITS.min, PROTEIN_TARGET_LIMITS.max);
  return {
    status: 'CALCULATED', preset, goalType: PRESET_GOAL_TYPE[preset], targetSource: 'CALCULATED', ageYears,
    restingKcal: Math.round(resting), needsKcal, calorieTarget, calorieAdjustment: calorieTarget - needsKcal,
    proteinPerKg, proteinTargetG, fiberTargetG: fibreTargetFor(calorieTarget),
  };
}

export interface ManualPlanInput {
  preset: EatingPlanPreset;
  calorieTarget: number | null;
  proteinTargetG: number | null;
  birthYear: number | null;
  today: string;
  confirmedAdult?: boolean;
}
export interface ManualTargets {
  status: 'MANUAL';
  preset: EatingPlanPreset;
  goalType: PlanGoalType;
  targetSource: 'MANUAL';
  calorieTarget: number | null;
  proteinTargetG: number | null;
  fiberTargetG: number;
}

/**
 * Targets the person typed in. Same ranges as the UserGoal checks; a weight-loss plan still needs an adult and at
 * least 1,200 kcal. (The database enforces the floor only for calculated goals, so older manual goals stay valid.)
 */
export function manualPlanTargets(input: ManualPlanInput): ManualTargets | NotOffered {
  const { preset, calorieTarget, proteinTargetG } = input;
  if (calorieTarget !== null && !(Number.isInteger(calorieTarget) && calorieTarget >= CALORIE_TARGET_LIMITS.min && calorieTarget <= CALORIE_TARGET_LIMITS.max)) {
    throw new DomainError('INVALID_CALORIE_TARGET', `The calorie target must be a whole number from ${CALORIE_TARGET_LIMITS.min} to ${CALORIE_TARGET_LIMITS.max}.`);
  }
  if (proteinTargetG !== null && !(Number.isInteger(proteinTargetG) && proteinTargetG >= PROTEIN_TARGET_LIMITS.min && proteinTargetG <= PROTEIN_TARGET_LIMITS.max)) {
    throw new DomainError('INVALID_PROTEIN_TARGET', `The protein target must be a whole number from ${PROTEIN_TARGET_LIMITS.min} to ${PROTEIN_TARGET_LIMITS.max} g.`);
  }
  if (input.birthYear !== null) checkBirthYear(input.birthYear, input.today);
  if (preset === 'WEIGHT_LOSS') {
    const refused = weightLossAllowed(adultStatus(input.birthYear, input.today), input.confirmedAdult === true);
    if (refused) return { status: 'NOT_OFFERED', preset, reason: refused };
    if (calorieTarget !== null && calorieTarget < WEIGHT_LOSS_FLOOR_KCAL) return { status: 'NOT_OFFERED', preset, reason: 'BELOW_CALORIE_FLOOR' };
  }
  return { status: 'MANUAL', preset, goalType: PRESET_GOAL_TYPE[preset], targetSource: 'MANUAL', calorieTarget, proteinTargetG, fiberTargetG: fibreTargetFor(calorieTarget) };
}

function checkedProteinPerKg(preset: EatingPlanPreset, value: number | undefined): number {
  const range = PROTEIN_PER_KG[preset];
  if (value === undefined) return range.default;
  if (!Number.isFinite(value) || value < range.min || value > range.max) {
    throw new DomainError('INVALID_PROTEIN_PER_KG', `Protein for this plan must be ${range.min}-${range.max} g per kg.`);
  }
  return value;
}

function checkedDeficit(preset: EatingPlanPreset, value: number | undefined): number {
  if (value === undefined) return WEIGHT_LOSS_DEFICIT.default;
  if (preset !== 'WEIGHT_LOSS') throw new DomainError('INVALID_DEFICIT', 'A calorie deficit only applies to the weight-loss plan.');
  if (!Number.isInteger(value) || value < WEIGHT_LOSS_DEFICIT.min || value > WEIGHT_LOSS_DEFICIT.max) {
    throw new DomainError('INVALID_DEFICIT', `The deficit must be a whole number from ${WEIGHT_LOSS_DEFICIT.min} to ${WEIGHT_LOSS_DEFICIT.max} kcal.`);
  }
  return value;
}

function checkBody(body: BodyData, today: string): void {
  const inRange = (value: number | null, limits: { min: number; max: number }) => value === null || (Number.isFinite(value) && value >= limits.min && value <= limits.max);
  if (!inRange(body.weightKg, BODY_LIMITS.weightKg)) throw new DomainError('INVALID_BODY_DATA', `Weight must be ${BODY_LIMITS.weightKg.min}-${BODY_LIMITS.weightKg.max} kg.`);
  if (!inRange(body.heightCm, BODY_LIMITS.heightCm)) throw new DomainError('INVALID_BODY_DATA', `Height must be ${BODY_LIMITS.heightCm.min}-${BODY_LIMITS.heightCm.max} cm.`);
  if (body.birthYear !== null) checkBirthYear(body.birthYear, today);
  if (body.activityLevel !== null && !Object.hasOwn(ACTIVITY_FACTORS, body.activityLevel)) throw new DomainError('INVALID_BODY_DATA', 'Unknown activity level.');
}

export function isPlausibleBirthYear(birthYear: number, year: number): boolean {
  return Number.isInteger(birthYear) && birthYear <= year && birthYear >= year - 120;
}

function checkBirthYear(birthYear: number, today: string): void {
  if (!isPlausibleBirthYear(birthYear, localYear(today))) throw new DomainError('INVALID_BODY_DATA', 'The birth year is not valid.');
}

function localYear(today: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
  if (!match || Number.isNaN(Date.parse(`${today}T00:00:00Z`))) throw new DomainError('INVALID_DATE', 'today must be a YYYY-MM-DD date.');
  return Number(match[1]);
}

function clamp(value: number, min: number, max: number): number { return Math.min(max, Math.max(min, value)); }
