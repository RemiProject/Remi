import { ADULT_AGE } from './eating-plan-targets.js';

/** Bump when the body-data consent wording changes. */
export const BODY_DATA_CONSENT_VERSION = 1;

export interface BodyConsent {
  readonly bodyDataConsentAt: Date | null;
  readonly bodyDataConsentVersion: number | null;
}

export function hasCurrentBodyConsent(state: BodyConsent): boolean {
  return state.bodyDataConsentAt != null && state.bodyDataConsentVersion === BODY_DATA_CONSENT_VERSION;
}

/** Supply the effective values to be written, including any target weight copied from an old goal. */
const BODY_FIELDS = ['weightKg', 'heightCm', 'birthDate', 'birthYear', 'gender', 'sex', 'activityLevel', 'targetWeightKg'] as const;
type ProtectedValues = Partial<Record<typeof BODY_FIELDS[number], unknown>>;

export function canWriteBodyValues(consent: BodyConsent, values: ProtectedValues): boolean {
  // An omitted or cleared value creates no body data. Erasure never needs consent.
  return !BODY_FIELDS.some(field => values[field] != null) || hasCurrentBodyConsent(consent);
}

interface EligibilityState extends BodyConsent {
  readonly selfConfirmedAdult: boolean | null;
  readonly minorRestrictionEndsYear: number | null;
  readonly savedBirthYear: number | null;
}

interface EligibilityRequest {
  readonly birthYear?: number | null;
  readonly confirmedAdult?: boolean;
}

/** Keep only an active restriction when an existing birth year is replaced or erased. */
export function activeMinorRestriction(state: EligibilityState, localYear: number, submittedBirthYear?: number | null) {
  const youngest = Math.max(state.savedBirthYear ?? 0, submittedBirthYear ?? 0);
  const endsYear = Math.max(state.minorRestrictionEndsYear ?? 0, youngest ? youngest + ADULT_AGE + 1 : 0);
  return localYear < endsYear ? endsYear : null;
}

/** Applies equally to every preset and legacy goal, for manual and calculated targets. */
export function evaluateGoalEligibility(state: EligibilityState, request: EligibilityRequest, localYear: number) {
  if (!Number.isInteger(localYear) || localYear < 1) throw new RangeError('Invalid local year');
  for (const year of [state.savedBirthYear, request.birthYear]) {
    if (year != null && (!Number.isInteger(year) || year < 1 || year > localYear)) throw new RangeError('Invalid birth year');
  }
  const restrictionEndsYear = activeMinorRestriction(state, localYear, request.birthYear);
  const hasAdultBirthYear = (state.savedBirthYear != null || request.birthYear != null) && hasCurrentBodyConsent(state);

  // Evaluation never persists evidence. Only an authorized write may record a restriction or declaration.
  if (restrictionEndsYear !== null) {
    return { status: 'ADULTS_ONLY', restrictionEndsYear } as const;
  }
  if (hasAdultBirthYear || state.selfConfirmedAdult === true || request.confirmedAdult === true) {
    return { status: 'ELIGIBLE', restrictionEndsYear: null } as const;
  }
  return { status: 'ADULT_CONFIRMATION_REQUIRED', restrictionEndsYear: null } as const;
}
