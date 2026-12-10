import { BackendError } from './backend-core';

/**
 * Body data and goals in the legacy Health editors. The backend now asks for body-data consent before storing
 * measurements, and for adult eligibility before any goal; these helpers turn those answers into the next step.
 * Relative imports only, so scripts/test-eating-plan.cjs can load this file directly.
 */

export const healthOperations = {
  saveProfile: 'mutation SaveProfile($input: UpdateProfileInputType!) { updateProfile(input: $input) { heightCm weightKg } }',
  saveGoal: 'mutation SaveGoal($input: SetGoalInputType!) { setGoal(input: $input) { goalType } }',
  recordConsent: 'mutation RecordBodyDataConsent { recordBodyDataConsent { bodyDataConsented } }',
} as const;

/** Same floor as the backend: a weight-loss goal never goes below 1,200 kcal a day. */
export const WEIGHT_LOSS_FLOOR_KCAL = 1200;

export type BodyDataErrorKind = 'BODY_DATA_CONSENT_REQUIRED' | 'ADULT_CONFIRMATION_REQUIRED' | 'ADULTS_ONLY' | 'BELOW_CALORIE_FLOOR' | 'INVALID_BODY_DATA';
type Language = 'en' | 'ar';

const NOT_OFFERED_REASONS = new Set<BodyDataErrorKind>(['ADULT_CONFIRMATION_REQUIRED', 'ADULTS_ONLY', 'BELOW_CALORIE_FLOOR']);

/** A check made on the device, before any request, that maps to the same message as the backend's answer. */
export class BodyDataCheckError extends Error {
  constructor(readonly kind: BodyDataErrorKind) {
    super(bodyDataMessages[kind].en);
    this.name = 'BodyDataCheckError';
  }
}

export function bodyDataErrorKind(error: unknown): BodyDataErrorKind | null {
  if (error instanceof BodyDataCheckError) return error.kind;
  if (!(error instanceof BackendError)) return null;
  if (error.codes.includes('BODY_DATA_CONSENT_REQUIRED')) return 'BODY_DATA_CONSENT_REQUIRED';
  if (error.codes.includes('INVALID_BODY_DATA')) return 'INVALID_BODY_DATA';
  const reason = error.details.reason;
  if (error.codes.includes('EATING_PLAN_NOT_OFFERED') && typeof reason === 'string' && NOT_OFFERED_REASONS.has(reason as BodyDataErrorKind)) return reason as BodyDataErrorKind;
  return null;
}

export const bodyDataMessages: Readonly<Record<BodyDataErrorKind, Readonly<Record<Language, string>>>> = {
  BODY_DATA_CONSENT_REQUIRED: {
    en: 'Agree to store body data before saving it.',
    ar: 'يُرجى الموافقة على تخزين بيانات الجسم قبل حفظها.',
  },
  ADULT_CONFIRMATION_REQUIRED: {
    en: 'Confirm that you are 18 or older to set nutrition goals.',
    ar: 'يُرجى تأكيد أن عمرك ١٨ عامًا أو أكثر لتحديد أهداف التغذية.',
  },
  ADULTS_ONLY: {
    en: 'Nutrition goals are available to adults only, so they cannot be set for this account yet.',
    ar: 'أهداف التغذية متاحة للبالغين فقط، لذا لا يمكن تحديدها لهذا الحساب حاليًا.',
  },
  BELOW_CALORIE_FLOOR: {
    en: 'For weight loss, the daily calorie target must be at least 1,200 kcal.',
    ar: 'لإنقاص الوزن، يجب ألا يقل هدف السعرات اليومي عن ١٢٠٠ سعرة حرارية.',
  },
  INVALID_BODY_DATA: {
    en: 'Some body data is not valid. Check the values and try again.',
    ar: 'بعض بيانات الجسم غير صالحة. يُرجى التحقق من القيم والمحاولة مرة أخرى.',
  },
};

/** A message in the person's language for the errors above; null for any other error. */
export function bodyDataErrorMessage(error: unknown, language: Language): string | null {
  const kind = bodyDataErrorKind(error);
  return kind ? bodyDataMessages[kind][language] : null;
}

type Request = <T>(query: string, variables?: Record<string, unknown>, householdScoped?: boolean) => Promise<T>;

/** Saves height and weight. Returns 'consent' when the person has not agreed to store body data yet. */
export async function saveMeasurements(request: Request, input: Record<string, unknown>): Promise<'saved' | 'consent'> {
  try {
    await request(healthOperations.saveProfile, { input }, false);
    return 'saved';
  } catch (error) {
    if (bodyDataErrorKind(error) === 'BODY_DATA_CONSENT_REQUIRED') return 'consent';
    throw error;
  }
}

/** After the person agrees: records consent, then retries the save exactly once. A second refusal is an error. */
export async function agreeAndSaveMeasurements(request: Request, input: Record<string, unknown>): Promise<void> {
  await request(healthOperations.recordConsent, {}, false);
  await request(healthOperations.saveProfile, { input }, false);
}

/** Starts a goal. Returns 'confirm' when the backend needs "I am 18 or older" and it was not sent. */
export async function saveGoal(request: Request, input: { goalType: string; calorieTarget?: number; proteinTargetG?: number }, confirmedAdult = false): Promise<'saved' | 'confirm'> {
  if (input.goalType === 'LOSE_WEIGHT' && input.calorieTarget !== undefined && input.calorieTarget < WEIGHT_LOSS_FLOOR_KCAL) {
    throw new BodyDataCheckError('BELOW_CALORIE_FLOOR');
  }
  try {
    await request(healthOperations.saveGoal, { input: confirmedAdult ? { ...input, confirmedAdult: true } : input }, false);
    return 'saved';
  } catch (error) {
    if (!confirmedAdult && bodyDataErrorKind(error) === 'ADULT_CONFIRMATION_REQUIRED') return 'confirm';
    throw error;
  }
}
