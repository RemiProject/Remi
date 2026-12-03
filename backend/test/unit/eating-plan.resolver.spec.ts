import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import { EatingPlanResolver, toPreview } from '@/modules/profile/presentation/eating-plan.resolver.js';
import { EatingPlanInputType } from '@/modules/profile/presentation/eating-plan.types.js';
import type { EatingPlanService } from '@/modules/profile/application/eating-plan.service.js';
import type { ProfileService } from '@/modules/profile/application/profile.service.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';

const ctx = { userId: 'user-1' } as RequestContext;
function resolver() {
  const plans = {
    preview: vi.fn().mockResolvedValue({ status: 'MANUAL_REQUIRED', preset: 'BALANCED', reason: 'MISSING_FIELDS', missing: ['heightCm'] }),
    save: vi.fn().mockResolvedValue({ goalType: 'MAINTAIN' }),
    recordConsent: vi.fn().mockResolvedValue(undefined),
    deleteBodyData: vi.fn().mockResolvedValue(undefined),
    setHideNutritionNumbers: vi.fn().mockResolvedValue({ hideNutritionNumbers: true }),
  };
  const profile = { myProfile: vi.fn().mockResolvedValue({ userId: 'user-1', bodyDataConsented: true }) };
  return { plans, profile, resolver: new EatingPlanResolver(plans as unknown as EatingPlanService, profile as unknown as ProfileService) };
}

describe('EatingPlanResolver', () => {
  it('always acts for the signed-in person', async () => {
    const r = resolver();
    const input = { preset: 'BALANCED' } as EatingPlanInputType;
    await expect(r.resolver.previewEatingPlan(ctx, input)).resolves.toMatchObject({ status: 'MANUAL_REQUIRED', reason: 'MISSING_FIELDS', missingFields: ['heightCm'] });
    await r.resolver.saveEatingPlan(ctx, input);
    await r.resolver.setHideNutritionNumbers(ctx, true);
    expect(r.plans.preview).toHaveBeenCalledWith('user-1', input);
    expect(r.plans.save).toHaveBeenCalledWith('user-1', input);
    expect(r.plans.setHideNutritionNumbers).toHaveBeenCalledWith('user-1', true);
  });

  it('returns the updated profile after consent and after deleting body data', async () => {
    const r = resolver();
    await expect(r.resolver.recordBodyDataConsent(ctx)).resolves.toMatchObject({ bodyDataConsented: true });
    await r.resolver.deleteBodyData(ctx);
    expect(r.plans.recordConsent).toHaveBeenCalledWith('user-1');
    expect(r.plans.deleteBodyData).toHaveBeenCalledWith('user-1');
    expect(r.profile.myProfile).toHaveBeenCalledTimes(2);
    // Consent is written before the profile is read back.
    expect(r.plans.recordConsent.mock.invocationCallOrder[0]).toBeLessThan(r.profile.myProfile.mock.invocationCallOrder[0]);
  });
});

describe('toPreview', () => {
  const nulls = { goalType: null, targetSource: null, reason: null, missingFields: [], ageYears: null, restingKcal: null, needsKcal: null,
    calorieTarget: null, calorieAdjustment: null, proteinPerKg: null, proteinTargetG: null, fiberTargetG: null };

  it('flattens every outcome into one shape', () => {
    expect(toPreview({ status: 'CALCULATED', preset: 'WEIGHT_LOSS', goalType: 'LOSE_WEIGHT', targetSource: 'CALCULATED', ageYears: 30, restingKcal: 1780, needsKcal: 2759,
      calorieTarget: 2359, calorieAdjustment: -400, proteinPerKg: 1.4, proteinTargetG: 112, fiberTargetG: 33 }))
      .toEqual({ ...nulls, status: 'CALCULATED', preset: 'WEIGHT_LOSS', goalType: 'LOSE_WEIGHT', targetSource: 'CALCULATED', ageYears: 30, restingKcal: 1780, needsKcal: 2759,
        calorieTarget: 2359, calorieAdjustment: -400, proteinPerKg: 1.4, proteinTargetG: 112, fiberTargetG: 33 });
    expect(toPreview({ status: 'MANUAL', preset: 'BALANCED', goalType: 'MAINTAIN', targetSource: 'MANUAL', calorieTarget: null, proteinTargetG: 90, fiberTargetG: 25 }))
      .toEqual({ ...nulls, status: 'MANUAL', preset: 'BALANCED', goalType: 'MAINTAIN', targetSource: 'MANUAL', proteinTargetG: 90, fiberTargetG: 25 });
    expect(toPreview({ status: 'NOT_OFFERED', preset: 'WEIGHT_LOSS', reason: 'ADULTS_ONLY' })).toEqual({ ...nulls, status: 'NOT_OFFERED', preset: 'WEIGHT_LOSS', reason: 'ADULTS_ONLY' });
  });
});

describe('EatingPlanInputType validation', () => {
  const errors = async (plain: object) => (await validate(plainToInstance(EatingPlanInputType, plain), { whitelist: true, forbidNonWhitelisted: true }))
    .flatMap(function flat(error): string[] { return [...(error.constraints ? [error.property] : []), ...(error.children ?? []).flatMap(flat)]; });

  it('accepts a full calculated or manual plan', async () => {
    expect(await errors({ preset: 'MUSCLE_GAIN', body: { weightKg: '80.25', heightCm: '180.5', birthYear: 1996, sex: 'MALE', activityLevel: 'ACTIVE' }, proteinPerKg: 1.8, confirmedAdult: true })).toEqual([]);
    expect(await errors({ preset: 'WEIGHT_LOSS', manual: { calorieTarget: 1600, proteinTargetG: 110 }, confirmedAdult: true })).toEqual([]);
  });

  it('rejects bad decimals, years, enums, targets and unknown fields, including inside nested inputs', async () => {
    expect(await errors({ preset: 'KETO' })).toEqual(['preset']);
    expect(await errors({ preset: 'BALANCED', body: { weightKg: '80.255', heightCm: '180.55', birthYear: 1800, sex: 'X' } })).toEqual(['weightKg', 'heightCm', 'birthYear', 'sex']);
    expect(await errors({ preset: 'BALANCED', manual: { calorieTarget: 400, proteinTargetG: 1001 } })).toEqual(['calorieTarget', 'proteinTargetG']);
    expect(await errors({ preset: 'BALANCED', deficitKcal: 400.5, proteinPerKg: 1.234 })).toEqual(['proteinPerKg', 'deficitKcal']);
    expect(await errors({ preset: 'BALANCED', body: { weightKg: '80', bmi: 24 } })).toEqual(['bmi']);
  });
});
