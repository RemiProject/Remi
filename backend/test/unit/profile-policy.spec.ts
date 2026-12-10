import { describe, expect, it } from 'vitest';
import { BODY_DATA_CONSENT_VERSION, canWriteBodyValues, evaluateGoalEligibility } from '@/modules/profile/domain/profile-policy.js';

const unknown = Object.freeze({
  savedBirthYear: null, minorRestrictionEndsYear: null, selfConfirmedAdult: null,
  bodyDataConsentAt: null, bodyDataConsentVersion: null,
});
const consent = { bodyDataConsentAt: new Date('2026-01-01Z'), bodyDataConsentVersion: BODY_DATA_CONSENT_VERSION };

describe('goal eligibility', () => {
  // Goal kind and target source cannot select a weaker policy.
  for (const goal of ['BALANCED', 'MUSCLE_GAIN', 'WEIGHT_LOSS', 'MAINTAIN', 'GAIN_MUSCLE', 'LOSE_WEIGHT', 'CUSTOM']) {
    it.each(['MANUAL', 'CALCULATED'])(goal + ' with %s targets requires adult eligibility', targetSource => {
      const request = Object.freeze({ goal, targetSource, confirmedAdult: false });
      expect(evaluateGoalEligibility(unknown, request, 2026).status).toBe('ADULT_CONFIRMATION_REQUIRED');
      const confirmed = { ...request, confirmedAdult: true };
      expect(evaluateGoalEligibility(unknown, confirmed, 2026).status).toBe('ELIGIBLE');
      expect(evaluateGoalEligibility({ ...unknown, savedBirthYear: 2012 }, confirmed, 2026).status).toBe('ADULTS_ONLY');
    });
  }

  it('recognizes a saved declaration without body data or consent', () => {
    expect(evaluateGoalEligibility({ ...unknown, selfConfirmedAdult: true }, {}, 2026).status).toBe('ELIGIBLE');
  });

  it('evaluates conflicting years without changing persisted evidence or the request', () => {
    const state = Object.freeze({ ...unknown, ...consent, savedBirthYear: 2010, selfConfirmedAdult: true, minorRestrictionEndsYear: 2031 });
    const request = Object.freeze({ birthYear: 1990, confirmedAdult: true });
    expect(evaluateGoalEligibility(state, request, 2026)).toEqual({ status: 'ADULTS_ONLY', restrictionEndsYear: 2031 });
    expect(evaluateGoalEligibility(state, { birthYear: 2015 }, 2026).restrictionEndsYear).toBe(2034);
    expect(evaluateGoalEligibility({ ...state, savedBirthYear: 1990 }, { birthYear: 2015 }, 2026).status).toBe('ADULTS_ONLY');
  });

  it('blocks the entire year of the 18th birthday and expires at the next local January 1', () => {
    const state = { ...unknown, ...consent, savedBirthYear: 2008 };
    expect(evaluateGoalEligibility(state, { confirmedAdult: true }, 2026)).toEqual({ status: 'ADULTS_ONLY', restrictionEndsYear: 2027 });
    expect(evaluateGoalEligibility(state, {}, 2027).status).toBe('ELIGIBLE');
  });

  it('keeps the restriction after body erasure and requires confirmation after expiry if no other evidence remains', () => {
    const erased = { ...unknown, minorRestrictionEndsYear: 2027 };
    expect(evaluateGoalEligibility(erased, { birthYear: 1990, confirmedAdult: true }, 2026).status).toBe('ADULTS_ONLY');
    expect(evaluateGoalEligibility(erased, {}, 2027).status).toBe('ADULT_CONFIRMATION_REQUIRED');
    expect(evaluateGoalEligibility(erased, { confirmedAdult: true }, 2027).status).toBe('ELIGIBLE');
  });

  it('does not treat unconsented legacy adult body data as approval', () => {
    expect(evaluateGoalEligibility({ ...unknown, savedBirthYear: 1990 }, {}, 2026).status).toBe('ADULT_CONFIRMATION_REQUIRED');
    expect(evaluateGoalEligibility({ ...unknown, ...consent }, { birthYear: 1990 }, 2026).status).toBe('ELIGIBLE');
  });

  it.each([NaN, 0, 2000.5, 2030])('rejects an invalid birth year %s even with confirmation', birthYear => {
    expect(() => evaluateGoalEligibility(unknown, { birthYear, confirmedAdult: true }, 2026)).toThrow(RangeError);
  });
});

describe('body-data writes', () => {
  it.each(['weightKg', 'heightCm', 'birthDate', 'birthYear', 'gender', 'sex', 'activityLevel', 'targetWeightKg'])(
    'requires explicit current consent for %s, including values carried forward', field => {
      const values = { [field]: 'value' };
      expect(canWriteBodyValues(unknown, values)).toBe(false);
      expect(canWriteBodyValues({ ...consent, bodyDataConsentAt: null }, values)).toBe(false);
      expect(canWriteBodyValues({ ...consent, bodyDataConsentVersion: BODY_DATA_CONSENT_VERSION - 1 }, values)).toBe(false);
      expect(canWriteBodyValues({ ...consent, bodyDataConsentVersion: BODY_DATA_CONSENT_VERSION + 1 }, values)).toBe(false);
      expect(canWriteBodyValues(consent, values)).toBe(true);
      expect(canWriteBodyValues(unknown, { [field]: null })).toBe(true);
    },
  );

  it('allows ordinary goal fields when no protected value is written', () => {
    const manualGoal = { calorieTarget: 2000, proteinTargetG: 80, targetWeightKg: null };
    expect(canWriteBodyValues(unknown, manualGoal)).toBe(true);
    expect(canWriteBodyValues(unknown, { ...manualGoal, targetWeightKg: '70' })).toBe(false);
  });
});
