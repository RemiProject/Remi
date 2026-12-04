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

/** Applies equally to every preset and legacy goal, for manual and calculated targets. */
export function evaluateGoalEligibility(state: EligibilityState, request: EligibilityRequest, localYear: number) {
  if (!Number.isInteger(localYear) || localYear < 1) throw new RangeError('Invalid local year');
  let restrictionEndsYear = state.minorRestrictionEndsYear;
  let hasAdultBirthYear = false;
  for (const year of [state.savedBirthYear, request.birthYear]) {
    if (year == null) continue;
    if (!Number.isInteger(year) || year < 1 || year > localYear) throw new RangeError('Invalid birth year');
    // Everyone born in this year has turned 18 by January 1 of the following year.
    const endsYear = year + ADULT_AGE + 1;
    if (localYear < endsYear) {
      restrictionEndsYear = Math.max(restrictionEndsYear ?? 0, endsYear);
    } else if (hasCurrentBodyConsent(state)) {
      hasAdultBirthYear = true;
    }
  }

  // Evaluation never persists evidence. Only an authorized write may record a restriction or declaration.
  if (restrictionEndsYear !== null && localYear < restrictionEndsYear) {
    return { status: 'ADULTS_ONLY', restrictionEndsYear } as const;
  }
  if (hasAdultBirthYear || state.selfConfirmedAdult === true || request.confirmedAdult === true) {
    return { status: 'ELIGIBLE', restrictionEndsYear: null } as const;
  }
  return { status: 'ADULT_CONFIRMATION_REQUIRED', restrictionEndsYear: null } as const;
}
