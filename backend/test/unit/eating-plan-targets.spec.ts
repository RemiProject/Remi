import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_FACTORS, adultStatus, calculatePlanTargets, fibreTargetFor, manualPlanTargets, mifflinStJeor, PROTEIN_PER_KG,
  type ActivityLevel, type BodyData, type CalculatedTargets, type CalculatePlanInput, type EatingPlanPreset,
} from '@/modules/profile/domain/eating-plan-targets.js';

const TODAY = '2026-12-03';
const body = (overrides: Partial<BodyData> = {}): BodyData =>
  ({ weightKg: 80, heightCm: 180, birthYear: 1996, sex: 'MALE', activityLevel: 'MODERATE', ...overrides });
const calc = (preset: EatingPlanPreset, overrides: Partial<CalculatePlanInput> = {}) =>
  calculatePlanTargets({ preset, body: body(), today: TODAY, ...overrides });
const calculated = (result: ReturnType<typeof calculatePlanTargets>): CalculatedTargets => {
  expect(result.status).toBe('CALCULATED');
  return result as CalculatedTargets;
};

describe('Mifflin-St Jeor and activity', () => {
  it('matches the published equation for men and women', () => {
    expect(mifflinStJeor(80, 180, 30, 'MALE')).toBe(1780); // 800 + 1125 - 150 + 5
    expect(mifflinStJeor(60, 165, 40, 'FEMALE')).toBe(1270.25); // 600 + 1031.25 - 200 - 161
  });

  it('multiplies resting energy by the activity factor', () => {
    const result = calculated(calc('BALANCED'));
    expect(result).toMatchObject({ ageYears: 30, restingKcal: 1780, needsKcal: 2759 }); // 1780 x 1.55
    const needs = (Object.keys(ACTIVITY_FACTORS) as ActivityLevel[]).map((activityLevel) => calculated(calc('BALANCED', { body: body({ activityLevel }) })).needsKcal);
    expect(needs).toEqual([2136, 2448, 2759, 3071, 3382]);
  });
});

describe('the three presets', () => {
  it('balanced keeps needs with 0.8 g protein per kg', () => {
    expect(calc('BALANCED')).toMatchObject({ status: 'CALCULATED', goalType: 'MAINTAIN', targetSource: 'CALCULATED', calorieTarget: 2759, calorieAdjustment: 0, proteinPerKg: 0.8, proteinTargetG: 64, fiberTargetG: 39 });
  });

  it('muscle gain adds 250 kcal with 1.8 g per kg by default, 1.6-2.0 allowed', () => {
    expect(calc('MUSCLE_GAIN')).toMatchObject({ goalType: 'GAIN_MUSCLE', calorieTarget: 3009, calorieAdjustment: 250, proteinPerKg: 1.8, proteinTargetG: 144, fiberTargetG: 42 });
    expect(calc('MUSCLE_GAIN', { proteinPerKg: 2.0 })).toMatchObject({ proteinTargetG: 160 });
    expect(calc('MUSCLE_GAIN', { proteinPerKg: 1.6 })).toMatchObject({ proteinTargetG: 128 });
  });

  it('weight loss takes 400 kcal off by default, 300-500 allowed, with 1.4 g per kg', () => {
    expect(calc('WEIGHT_LOSS')).toMatchObject({ goalType: 'LOSE_WEIGHT', calorieTarget: 2359, calorieAdjustment: -400, proteinPerKg: 1.4, proteinTargetG: 112, fiberTargetG: 33 });
    expect(calc('WEIGHT_LOSS', { deficitKcal: 300 })).toMatchObject({ calorieTarget: 2459, calorieAdjustment: -300 });
    expect(calc('WEIGHT_LOSS', { deficitKcal: 500, proteinPerKg: 1.2 })).toMatchObject({ calorieTarget: 2259, calorieAdjustment: -500, proteinTargetG: 96 });
  });

  it('weight loss shrinks the deficit to stay at 1,200 kcal', () => {
    // 60 kg, 165 cm, 40, woman, sedentary: needs 1524; 1524 - 400 = 1124 would cross the floor.
    const result = calculated(calc('WEIGHT_LOSS', { body: body({ weightKg: 60, heightCm: 165, birthYear: 1986, sex: 'FEMALE', activityLevel: 'SEDENTARY' }) }));
    expect(result).toMatchObject({ needsKcal: 1524, calorieTarget: 1200, calorieAdjustment: -324 });
  });

  it('weight loss is not offered when even a 300 kcal deficit would go below 1,200 kcal', () => {
    // 45 kg, 150 cm, 70, woman, sedentary: needs 1052.
    const small = body({ weightKg: 45, heightCm: 150, birthYear: 1956, sex: 'FEMALE', activityLevel: 'SEDENTARY' });
    expect(calc('WEIGHT_LOSS', { body: small })).toEqual({ status: 'NOT_OFFERED', preset: 'WEIGHT_LOSS', reason: 'BELOW_CALORIE_FLOOR' });
    expect(calc('BALANCED', { body: small })).toMatchObject({ status: 'CALCULATED', calorieTarget: 1052 });
  });

  it('fibre is 14 g per 1,000 kcal, or 25 g without a calorie target', () => {
    expect(fibreTargetFor(2000)).toBe(28);
    expect(fibreTargetFor(1200)).toBe(17); // 16.8
    expect(fibreTargetFor(null)).toBe(25);
  });
});

describe('when targets are entered by hand instead', () => {
  it('without body data, or with fields missing', () => {
    expect(calc('BALANCED', { body: null })).toEqual({ status: 'MANUAL_REQUIRED', preset: 'BALANCED', reason: 'NO_BODY_DATA', missing: [] });
    expect(calc('BALANCED', { body: body({ heightCm: null, activityLevel: null }) })).toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'MISSING_FIELDS', missing: ['heightCm', 'activityLevel'] });
  });

  it('when sex is other or not given, with no midpoint guess', () => {
    for (const sex of ['OTHER', 'PREFER_NOT_TO_SAY'] as const) {
      expect(calc('BALANCED', { body: body({ sex }) })).toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'SEX_NOT_SPECIFIED' });
    }
  });

  it('for minors, and for a birth year that may still be 17 until the person confirms', () => {
    expect(calc('BALANCED', { body: body({ birthYear: 2010 }), confirmedAdult: true })).toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'CALCULATION_ADULTS_ONLY' });
    expect(calc('BALANCED', { body: body({ birthYear: 2008 }) })).toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'CALCULATION_ADULTS_ONLY' });
    expect(calc('BALANCED', { body: body({ birthYear: 2008 }), confirmedAdult: true })).toMatchObject({ status: 'CALCULATED', ageYears: 18 });
  });

  it('when extreme but allowed body values give an implausible figure', () => {
    expect(calc('BALANCED', { body: body({ weightKg: 10, heightCm: 50, birthYear: 1926 }) })).toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'IMPLAUSIBLE_RESULT' });
  });
});

describe('the adult gate for weight loss', () => {
  it('reads age from the birth year alone', () => {
    expect(adultStatus(2007, TODAY)).toBe('ADULT'); // 19 this year
    expect(adultStatus(2008, TODAY)).toBe('MAYBE_ADULT'); // 18 this year, maybe not yet
    expect(adultStatus(2009, TODAY)).toBe('MINOR');
    expect(adultStatus(null, TODAY)).toBe('UNKNOWN');
  });

  it('never offers weight loss to a minor, even when they confirm', () => {
    expect(calc('WEIGHT_LOSS', { body: body({ birthYear: 2010 }), confirmedAdult: true })).toEqual({ status: 'NOT_OFFERED', preset: 'WEIGHT_LOSS', reason: 'ADULTS_ONLY' });
  });

  it('asks for confirmation when the birth year cannot prove 18', () => {
    expect(calc('WEIGHT_LOSS', { body: body({ birthYear: 2008 }) })).toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULT_CONFIRMATION_REQUIRED' });
    expect(calc('WEIGHT_LOSS', { body: body({ birthYear: 2008 }), confirmedAdult: true })).toMatchObject({ status: 'CALCULATED' });
  });

  it('applies to targets entered by hand too, with the 1,200 kcal floor', () => {
    const manual = (overrides: Partial<Parameters<typeof manualPlanTargets>[0]>) =>
      manualPlanTargets({ preset: 'WEIGHT_LOSS', calorieTarget: 1500, proteinTargetG: 100, birthYear: null, today: TODAY, ...overrides });
    expect(manual({})).toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULT_CONFIRMATION_REQUIRED' });
    expect(manual({ birthYear: 2011, confirmedAdult: true })).toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULTS_ONLY' });
    expect(manual({ confirmedAdult: true, calorieTarget: 1100 })).toMatchObject({ status: 'NOT_OFFERED', reason: 'BELOW_CALORIE_FLOOR' });
    expect(manual({ birthYear: 1990 })).toEqual({ status: 'MANUAL', preset: 'WEIGHT_LOSS', goalType: 'LOSE_WEIGHT', targetSource: 'MANUAL', calorieTarget: 1500, proteinTargetG: 100, fiberTargetG: 21 });
  });
});

describe('targets entered by hand', () => {
  it('keep the UserGoal ranges; balanced and muscle gain have no floor', () => {
    const manual = (preset: EatingPlanPreset, calorieTarget: number | null, proteinTargetG: number | null) =>
      manualPlanTargets({ preset, calorieTarget, proteinTargetG, birthYear: 2012, today: TODAY });
    expect(manual('BALANCED', 1100, null)).toMatchObject({ status: 'MANUAL', calorieTarget: 1100, fiberTargetG: 15 });
    expect(manual('MUSCLE_GAIN', null, 140)).toMatchObject({ status: 'MANUAL', goalType: 'GAIN_MUSCLE', calorieTarget: null, fiberTargetG: 25 });
    expect(() => manual('BALANCED', 499, null)).toThrow(expect.objectContaining({ code: 'INVALID_CALORIE_TARGET' }));
    expect(() => manual('BALANCED', 1500.5, null)).toThrow(expect.objectContaining({ code: 'INVALID_CALORIE_TARGET' }));
    expect(() => manual('BALANCED', null, 0)).toThrow(expect.objectContaining({ code: 'INVALID_PROTEIN_TARGET' }));
  });
});

describe('input checks', () => {
  it.each([
    ['protein outside the preset range', () => calc('MUSCLE_GAIN', { proteinPerKg: 2.5 }), 'INVALID_PROTEIN_PER_KG'],
    ['custom protein on balanced', () => calc('BALANCED', { proteinPerKg: 1.0 }), 'INVALID_PROTEIN_PER_KG'],
    ['deficit above 500', () => calc('WEIGHT_LOSS', { deficitKcal: 600 }), 'INVALID_DEFICIT'],
    ['deficit below 300', () => calc('WEIGHT_LOSS', { deficitKcal: 250 }), 'INVALID_DEFICIT'],
    ['deficit on another plan', () => calc('BALANCED', { deficitKcal: 400 }), 'INVALID_DEFICIT'],
    ['weight under 10 kg', () => calc('BALANCED', { body: body({ weightKg: 5 }) }), 'INVALID_BODY_DATA'],
    ['height over 260 cm', () => calc('BALANCED', { body: body({ heightCm: 300 }) }), 'INVALID_BODY_DATA'],
    ['birth year in the future', () => calc('BALANCED', { body: body({ birthYear: 2027 }) }), 'INVALID_BODY_DATA'],
    ['unknown activity level', () => calc('BALANCED', { body: body({ activityLevel: 'toString' as ActivityLevel }) }), 'INVALID_BODY_DATA'],
    ['a date that is not YYYY-MM-DD', () => calc('BALANCED', { today: '03/12/2026' }), 'INVALID_DATE'],
  ])('rejects %s', (_name, run, code) => {
    expect(run).toThrow(expect.objectContaining({ code }));
  });
});

describe('properties', () => {
  const adultBody = fc.record({
    weightKg: fc.integer({ min: 300, max: 2500 }).map((tenths) => tenths / 10),
    heightCm: fc.integer({ min: 1400, max: 2200 }).map((tenths) => tenths / 10),
    birthYear: fc.integer({ min: 1926, max: 2007 }),
    sex: fc.constantFrom('MALE' as const, 'FEMALE' as const),
    activityLevel: fc.constantFrom(...(Object.keys(ACTIVITY_FACTORS) as ActivityLevel[])),
  });

  it('weight loss never goes below 1,200 kcal, keeps a 300-500 deficit and stays under 0.5 kg a week', () => {
    fc.assert(fc.property(adultBody, fc.integer({ min: 300, max: 500 }), (b, deficitKcal) => {
      const needs = calculated(calculatePlanTargets({ preset: 'BALANCED', body: b, today: TODAY })).needsKcal;
      const result = calculatePlanTargets({ preset: 'WEIGHT_LOSS', body: b, today: TODAY, deficitKcal });
      if (result.status === 'NOT_OFFERED') {
        expect(result.reason).toBe('BELOW_CALORIE_FLOOR');
        expect(needs - 300).toBeLessThan(1200);
        return;
      }
      const { calorieTarget, calorieAdjustment } = calculated(result);
      expect(calorieTarget).toBeGreaterThanOrEqual(1200);
      expect(-calorieAdjustment).toBeGreaterThanOrEqual(300);
      expect(-calorieAdjustment).toBeLessThanOrEqual(Math.max(300, deficitKcal));
      expect(calorieTarget).toBe(needs + calorieAdjustment);
      expect(-calorieAdjustment * 7 / 7700).toBeLessThanOrEqual(0.5);
    }));
  });

  it('balanced keeps needs, muscle gain adds exactly 250, protein stays in range, fibre follows calories', () => {
    fc.assert(fc.property(adultBody, fc.constantFrom<EatingPlanPreset>('BALANCED', 'MUSCLE_GAIN', 'WEIGHT_LOSS'), (b, preset) => {
      const result = calculatePlanTargets({ preset, body: b, today: TODAY });
      if (result.status !== 'CALCULATED') return;
      if (preset === 'BALANCED') expect(result.calorieTarget).toBe(result.needsKcal);
      if (preset === 'MUSCLE_GAIN') expect(result.calorieTarget).toBe(result.needsKcal + 250);
      const range = PROTEIN_PER_KG[preset];
      expect(result.proteinTargetG).toBeGreaterThanOrEqual(Math.floor(b.weightKg * range.min));
      expect(result.proteinTargetG).toBeLessThanOrEqual(Math.ceil(b.weightKg * range.max));
      expect(result.fiberTargetG).toBe(Math.round(result.calorieTarget * 14 / 1000));
      expect(result.calorieTarget).toBeGreaterThanOrEqual(500);
      expect(result.calorieTarget).toBeLessThanOrEqual(20000);
    }));
  });

  it('more activity never lowers needs', () => {
    const levels = Object.keys(ACTIVITY_FACTORS) as ActivityLevel[];
    fc.assert(fc.property(adultBody, (b) => {
      const needs = levels.map((activityLevel) => calculated(calculatePlanTargets({ preset: 'BALANCED', body: { ...b, activityLevel }, today: TODAY })).needsKcal);
      expect(needs).toEqual([...needs].sort((x, y) => x - y));
    }));
  });

  it('never calculates for a minor, or without male or female, whatever else is given', () => {
    fc.assert(fc.property(adultBody, fc.integer({ min: 2009, max: 2026 }), fc.boolean(), fc.constantFrom<EatingPlanPreset>('BALANCED', 'MUSCLE_GAIN', 'WEIGHT_LOSS'), (b, birthYear, confirmedAdult, preset) => {
      expect(calculatePlanTargets({ preset, body: { ...b, birthYear }, today: TODAY, confirmedAdult }).status).not.toBe('CALCULATED');
      expect(calculatePlanTargets({ preset, body: { ...b, sex: 'OTHER' }, today: TODAY, confirmedAdult }).status).not.toBe('CALCULATED');
    }));
  });
});
