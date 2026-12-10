import { describe, expect, it } from 'vitest';
import { GraphQLISODateTime } from '@nestjs/graphql';
import { toDate, withProfileDates } from '@/modules/profile/application/profile-dates.js';

// The shape myProfile's jsonb query returns for the dev account that failed: every date is a string.
const document = () => ({
  userId: 'u',
  profile: { heightCm: '176.0', weightKg: '70.00', birthDate: '2006-01-01', gender: 'MALE', activityLevel: 'LIGHT', birthYear: 2006,
    bodyDataConsentAt: '2026-12-10T16:09:52.996125+00:00', bodyDataConsentVersion: 1 },
  goal: { goalType: 'MAINTAIN', targetSource: 'CALCULATED', calorieTarget: 2344, proteinTargetG: 56, fiberTargetG: 33, proteinPerKg: 0.8,
    calorieAdjustment: 0, targetWeightKg: null, startedAt: '2026-12-10T16:10:50.453171+00:00', endedAt: null },
  preferences: null,
  allergies: [],
  healthConditions: [{ id: 'h', healthConditionId: 'c', status: 'ACTIVE', diagnosedAt: '2020-03-04', notes: null }],
});

describe('profile dates', () => {
  it('the DateTime scalar serializes only Date objects (the cause of the failure)', () => {
    expect(GraphQLISODateTime.serialize('2006-01-01')).toBeNull();
    expect(GraphQLISODateTime.serialize(new Date('2006-01-01'))).toBe('2006-01-01T00:00:00.000Z');
  });

  it('turns every jsonb date string on the profile into a Date that serializes', () => {
    const data = withProfileDates(document());
    const serialize = (value: unknown) => GraphQLISODateTime.serialize(value);
    expect(serialize(data.profile.birthDate)).toBe('2006-01-01T00:00:00.000Z');
    expect(serialize(data.profile.bodyDataConsentAt)).toBe('2026-12-10T16:09:52.996Z');
    expect(serialize(data.goal.startedAt)).toBe('2026-12-10T16:10:50.453Z');
    expect(data.goal.endedAt).toBeNull();
    expect(serialize(data.healthConditions[0].diagnosedAt)).toBe('2020-03-04T00:00:00.000Z');
    // Everything else is unchanged.
    expect(data.goal).toMatchObject({ calorieTarget: 2344, proteinTargetG: 56, fiberTargetG: 33, targetSource: 'CALCULATED' });
    expect(data.profile).toMatchObject({ birthYear: 2006, gender: 'MALE', heightCm: '176.0' });
    expect(data.preferences).toBeNull();
  });

  it('keeps missing parts missing and drops unusable dates', () => {
    expect(withProfileDates({ profile: null, goal: null, healthConditions: [] })).toEqual({ profile: null, goal: null, healthConditions: [] });
    expect(toDate('infinity')).toBeNull();
    expect(toDate('-infinity')).toBeNull();
    expect(toDate(undefined)).toBeNull();
    const date = new Date('2026-01-01T00:00:00Z');
    expect(toDate(date)).toBe(date);
  });
});
