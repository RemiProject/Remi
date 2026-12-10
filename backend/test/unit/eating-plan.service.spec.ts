import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProfileService } from '@/modules/profile/application/profile.service.js';
import type { NotesCipher } from '@/modules/safety/infrastructure/notes-cipher.js';
import type { SafetyProfileLoader } from '@/modules/safety/application/safety-profile.loader.js';
import { BODY_DATA_CONSENT_VERSION, EatingPlanService, localDayIn, type EatingPlanInput } from '@/modules/profile/application/eating-plan.service.js';
import type { Tx, TxScope } from '@/platform/db/tx-context.js';
import type { TransactionRunner } from '@/platform/db/transaction-runner.js';

const NOW = new Date('2026-12-03T10:00:00Z');
type Saved = { timezone: string; databaseDay?: string; weightKg: string | null; heightCm: string | null; birthYear: number | null; gender: string | null; activityLevel: string | null; consentVersion: number | null; minorRestrictionEndsYear?: number | null };
const complete: Saved = { timezone: 'Africa/Cairo', weightKg: '80.00', heightCm: '180.0', birthYear: 1996, gender: 'MALE', activityLevel: 'MODERATE', consentVersion: 1 };

function harness(saved: Saved | null = complete, previousGoal: { targetWeightKg: string | null } | null = { targetWeightKg: '75.00' }) {
  const writes: Array<{ sql: string; values: unknown[] }> = [], scopes: TxScope[] = [];
  let inserted: unknown[] | null = null;
  const tx = {
    $queryRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join('?');
      if (sql.includes('FOR UPDATE')) return saved ? [{ id: 'user' }] : [];
      if (sql.includes('FROM "User" u LEFT JOIN "UserProfile"')) return saved ? [{ ...saved, bodyDataConsentAt: NOW, bodyDataConsentVersion: saved.consentVersion, minorRestrictionEndsYear: saved.minorRestrictionEndsYear ?? null, selfConfirmedAdult: null }] : [];
      if (sql.includes('UPDATE "UserGoal" SET "endedAt"')) { writes.push({ sql, values }); return previousGoal ? [previousGoal] : []; }
      if (sql.includes('INSERT INTO "UserProfile"')) { writes.push({ sql, values }); return [{}]; }
      if (sql.includes('INSERT INTO "UserPreference"')) { writes.push({ sql, values }); return [{ preferredDifficulty: null, maxPrepTimeMin: null, hideNutritionNumbers: values[2] }]; }
      throw new Error(`Unexpected query ${sql}`);
    }),
    $queryRawUnsafe: vi.fn(async (sql: string, ...values: unknown[]) => {
      if (!sql.includes('INSERT INTO "UserGoal"')) throw new Error(`Unexpected query ${sql}`);
      writes.push({ sql, values }); inserted = values;
      return [{ goalType: values[2], targetSource: values[9] }];
    }),
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => { writes.push({ sql: strings.join('?'), values }); return 1; }),
  } as unknown as Tx;
  const transactions = { run: (fn: (t: Tx) => unknown, scope: TxScope = {}) => { scopes.push(scope); return fn(tx); } } as TransactionRunner;
  const service = new EatingPlanService(transactions);
  const profiles = new ProfileService(transactions, {} as NotesCipher, {} as SafetyProfileLoader);
  return { service, profiles, tx, writes, scopes, inserted: () => inserted, sqlOf: (part: string) => writes.filter(w => w.sql.includes(part)) };
}
const plan = (input: Partial<EatingPlanInput> = {}): EatingPlanInput => ({ preset: 'BALANCED', ...input });

describe('previewEatingPlan', () => {
  it('keeps a newborn restricted across the local New Year boundary', async () => {
    const h = harness({ ...complete, timezone: 'America/Los_Angeles', databaseDay: '2027-01-01', birthYear: 2027 });
    await expect(h.service.preview('user', plan({ confirmedAdult: true, manual: { calorieTarget: 1800 } }), new Date('2027-01-01T01:00:00Z')))
      .resolves.toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULTS_ONLY' });
  });
  it('calculates from the saved body data once consent is given, in a read-only transaction that writes nothing', async () => {
    const h = harness();
    await expect(h.service.preview('user', plan(), NOW)).resolves.toMatchObject({ status: 'CALCULATED', needsKcal: 2759, calorieTarget: 2759, proteinTargetG: 64 });
    expect(h.scopes).toEqual([{ userId: 'user', readOnly: true }]);
    expect(h.writes).toEqual([]);
  });

  it('never uses body data saved before consent', async () => {
    const h = harness({ ...complete, consentVersion: null });
    await expect(h.service.preview('user', plan({ confirmedAdult: true }), NOW)).resolves.toEqual({ status: 'MANUAL_REQUIRED', preset: 'BALANCED', reason: 'NO_BODY_DATA', missing: [] });
  });

  it('treats an older consent version as no consent', async () => {
    const h = harness({ ...complete, consentVersion: BODY_DATA_CONSENT_VERSION - 1 });
    await expect(h.service.preview('user', plan({ confirmedAdult: true }), NOW)).resolves.toMatchObject({ reason: 'NO_BODY_DATA' });
  });

  it('refuses body data sent without consent', async () => {
    const h = harness({ ...complete, consentVersion: null });
    await expect(h.service.preview('user', plan({ body: { weightKg: '70' } }), NOW)).rejects.toMatchObject({ code: 'BODY_DATA_CONSENT_REQUIRED', status: 403 });
  });

  it('merges sent fields over the saved ones without storing them', async () => {
    const h = harness();
    await expect(h.service.preview('user', plan({ preset: 'MUSCLE_GAIN', body: { weightKg: '90', activityLevel: 'ACTIVE' } }), NOW))
      .resolves.toMatchObject({ status: 'CALCULATED', proteinTargetG: 162 }); // 90 x 1.8
    expect(h.writes).toEqual([]);
  });

  it('previews targets typed in by hand, using the birth year only with consent', async () => {
    const consented = harness({ ...complete, birthYear: 1990 });
    await expect(consented.service.preview('user', plan({ preset: 'WEIGHT_LOSS', manual: { calorieTarget: 1600 } }), NOW)).resolves.toMatchObject({ status: 'MANUAL', calorieTarget: 1600, fiberTargetG: 22 });
    const notConsented = harness({ ...complete, birthYear: 1990, consentVersion: null });
    await expect(notConsented.service.preview('user', plan({ preset: 'WEIGHT_LOSS', manual: { calorieTarget: 1600 } }), NOW)).resolves.toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULT_CONFIRMATION_REQUIRED' });
  });

  it('works out ages from the local day in the person\'s time zone', async () => {
    // 31 December 11:00 UTC is already 1 January 2027 in Kiritimati: born 2008 has completed the entire year of the 18th birthday.
    const at = new Date('2026-12-31T11:00:00Z');
    expect(localDayIn('Pacific/Kiritimati', at)).toBe('2027-01-01');
    expect(localDayIn('Not/AZone', at)).toBe('2026-12-31');
    const kiritimati = harness({ ...complete, timezone: 'Pacific/Kiritimati', birthYear: 2008 });
    await expect(kiritimati.service.preview('user', plan({ preset: 'WEIGHT_LOSS' }), at)).resolves.toMatchObject({ status: 'CALCULATED' });
    const cairo = harness({ ...complete, birthYear: 2008 });
    await expect(cairo.service.preview('user', plan({ preset: 'WEIGHT_LOSS' }), at)).resolves.toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULTS_ONLY' });
  });

  it('rejects a deleted account and mixed or empty input', async () => {
    await expect(harness(null).service.preview('user', plan(), NOW)).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    await expect(harness().service.preview('user', plan({ manual: { calorieTarget: 1800 }, body: { weightKg: '70' } }), NOW)).rejects.toMatchObject({ code: 'INVALID_EATING_PLAN_INPUT' });
    await expect(harness().service.preview('user', plan({ manual: { calorieTarget: 1800 }, deficitKcal: 400 }), NOW)).rejects.toMatchObject({ code: 'INVALID_EATING_PLAN_INPUT' });
    await expect(harness().service.preview('user', plan({ manual: {} }), NOW)).rejects.toMatchObject({ code: 'INVALID_EATING_PLAN_INPUT' });
  });
});

describe('saveEatingPlan', () => {
  it('stores a calculated goal with all its figures and keeps the previous target weight', async () => {
    const h = harness();
    await h.service.save('user', plan({ preset: 'WEIGHT_LOSS' }), NOW);
    expect(h.scopes).toEqual([{ userId: 'user' }]);
    expect(h.sqlOf('UPDATE "UserGoal" SET "endedAt"')).toHaveLength(1);
    // id, user, goalType, targetWeightKg, calories, protein, fibre, protein per kg, adjustment, source
    expect(h.inserted()!.slice(1)).toEqual(['user', 'LOSE_WEIGHT', '75.00', 2359, 112, 33, 1.4, -400, 'CALCULATED']);
    expect(h.sqlOf('UPDATE "UserProfile"')).toEqual([]);
  });

  it('stores body data sent with a calculated plan, birth year as 1 January, logging a changed weight once', async () => {
    const h = harness();
    await h.service.save('user', plan({ body: { weightKg: '78.5', birthYear: 1995 } }), NOW);
    const [profile] = h.sqlOf('UPDATE "UserProfile" SET "heightCm"');
    // heightCm, weightKg, keep the stored birth date?, the new birth date, sex, activity level.
    expect(profile.values.slice(0, 6)).toEqual(['180.0', '78.5', false, '1995-01-01', 'MALE', 'MODERATE']);
    expect(h.sqlOf('INSERT INTO "UserWeightLog"').map(w => w.values[2])).toEqual(['78.5']);
    const same = harness();
    await same.service.save('user', plan({ body: { weightKg: '80' } }), NOW);
    expect(same.sqlOf('INSERT INTO "UserWeightLog"')).toEqual([]);
    // The same birth year, left out or sent again, keeps the exact stored date.
    expect(same.sqlOf('UPDATE "UserProfile" SET "heightCm"')[0].values[2]).toBe(true);
    const again = harness();
    await again.service.save('user', plan({ body: { birthYear: complete.birthYear } }), NOW);
    expect(again.sqlOf('UPDATE "UserProfile" SET "heightCm"')[0].values[2]).toBe(true);
  });

  it('stores nothing when the plan cannot be calculated, and says why', async () => {
    const h = harness({ ...complete, gender: 'PREFER_NOT_TO_SAY' });
    await expect(h.service.save('user', plan({ body: { weightKg: '70' } }), NOW)).rejects.toMatchObject({ code: 'EATING_PLAN_MANUAL_REQUIRED', details: { reason: 'SEX_NOT_SPECIFIED', missing: [] } });
    const small = harness({ ...complete, weightKg: '45', heightCm: '150', birthYear: 1956, gender: 'FEMALE', activityLevel: 'SEDENTARY' });
    await expect(small.service.save('user', plan({ preset: 'WEIGHT_LOSS' }), NOW)).rejects.toMatchObject({ code: 'EATING_PLAN_NOT_OFFERED', details: { reason: 'BELOW_CALORIE_FLOOR' } });
    expect([...h.writes, ...small.writes]).toEqual([]);
  });

  it('stores targets typed in by hand as MANUAL, with the weight-loss floor', async () => {
    const h = harness({ ...complete, consentVersion: null }, null);
    await h.service.save('user', plan({ preset: 'MUSCLE_GAIN', confirmedAdult: true, manual: { calorieTarget: 3000, proteinTargetG: 150 } }), NOW);
    expect(h.inserted()!.slice(1)).toEqual(['user', 'GAIN_MUSCLE', null, 3000, 150, 42, null, null, 'MANUAL']);
    const low = harness();
    await expect(low.service.save('user', plan({ preset: 'WEIGHT_LOSS', manual: { calorieTarget: 1100 } }), NOW)).rejects.toMatchObject({ code: 'EATING_PLAN_NOT_OFFERED', details: { reason: 'BELOW_CALORIE_FLOOR' } });
    expect(low.writes).toEqual([]);
  });
});

describe('consent, deleting body data and hiding numbers', () => {
  it('records consent with the current version, creating the profile row if needed', async () => {
    const h = harness();
    await h.service.recordConsent('user');
    const [write] = h.sqlOf('INSERT INTO "UserProfile"');
    expect(write.sql).toContain('ON CONFLICT ("userId") DO UPDATE SET "bodyDataConsentAt" = now()');
    expect(write.values).toEqual([expect.any(String), 'user', BODY_DATA_CONSENT_VERSION, BODY_DATA_CONSENT_VERSION]);
  });

  it('clears the body fields and consent, deletes the weight log, and keeps targets as MANUAL', async () => {
    const h = harness();
    await h.service.deleteBodyData('user');
    const statements = h.writes.map(w => w.sql.replace(/\s+/g, ' '));
    expect(statements).toHaveLength(3);
    for (const field of ['heightCm', 'weightKg', 'birthDate', 'gender', 'activityLevel', 'bodyDataConsentAt', 'bodyDataConsentVersion']) {
      expect(statements[0]).toContain(`"${field}" = NULL`);
    }
    expect(statements[0]).toMatch(/^UPDATE "UserProfile"/);
    expect(statements[1]).toMatch(/^DELETE FROM "UserWeightLog" WHERE "userId" = \?::uuid/);
    expect(statements[2]).toContain(`UPDATE "UserGoal" SET "targetSource" = 'MANUAL', "proteinPerKg" = NULL, "calorieAdjustment" = NULL`);
    expect(statements[2]).not.toContain('calorieTarget');
    expect(h.writes.every(w => w.values.includes('user'))).toBe(true);
  });

  it('saves hideNutritionNumbers with an upsert', async () => {
    const h = harness();
    await expect(h.service.setHideNutritionNumbers('user', true)).resolves.toMatchObject({ hideNutritionNumbers: true });
    expect(h.sqlOf('INSERT INTO "UserPreference"')[0].sql).toContain('ON CONFLICT ("userId") DO UPDATE SET "hideNutritionNumbers"');
  });
});

describe('unusable historical birth dates', () => {
  // ±infinity reaches the service as NULL (the read is guarded by isfinite); the others are finite but implausible.
  const unusable = [null, 1800, -44, 99999];

  it('reads the birth year only from a finite date, so the integer cast cannot fail', async () => {
    const h = harness();
    await h.service.preview('user', plan(), NOW);
    const read = vi.mocked(h.tx.$queryRaw).mock.calls.map(([strings]) => (strings as TemplateStringsArray).join('?'))
      .find(sql => sql.includes('LEFT JOIN "UserProfile"'))!;
    expect(read.replace(/\s+/g, ' ')).toContain('CASE WHEN isfinite(p."birthDate") THEN EXTRACT(YEAR FROM p."birthDate")::int END AS "birthYear"');
    expect(read).toContain(`to_char(CURRENT_DATE, 'YYYY-MM-DD') AS "databaseDay"`);
  });

  it('treats them as no age evidence during eligibility evaluation', async () => {
    for (const birthYear of unusable) {
      const h = harness({ ...complete, birthYear });
      await expect(h.service.preview('user', plan({ manual: { calorieTarget: 2000 } }), NOW)).resolves.toMatchObject({ status: 'NOT_OFFERED', reason: 'ADULT_CONFIRMATION_REQUIRED' });
      await expect(h.service.preview('user', plan({ confirmedAdult: true, manual: { calorieTarget: 2000 } }), NOW)).resolves.toMatchObject({ status: 'MANUAL' });
    }
  });

  it('lets deleteBodyData reach every clearing statement and keeps an active restriction', async () => {
    for (const birthYear of unusable) {
      const h = harness({ ...complete, birthYear, minorRestrictionEndsYear: 2031 });
      await h.service.deleteBodyData('user');
      const statements = h.writes.map(w => w.sql.replace(/\s+/g, ' '));
      expect(statements).toHaveLength(3);
      expect(statements[0]).toMatch(/^UPDATE "UserProfile" SET .*"birthDate" = NULL/);
      expect(h.writes[0].values).toContain(2031);
      expect(statements[1]).toMatch(/^DELETE FROM "UserWeightLog"/);
      expect(statements[2]).toMatch(/^UPDATE "UserGoal" SET "targetSource" = 'MANUAL'/);
    }
  });
});

describe('legacy updateProfile birth dates', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('rejects future, impossible and out-of-range birth dates with a domain error before any write', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    // Cairo's local day is 2026-12-03; the eating-plan range is 1906..2026.
    for (const birthDate of ['2026-12-04', '2099-01-01', '2001-02-29', '1905-12-31', '0001-01-01', '2026-12-04T00:00:00Z']) {
      const h = harness({ ...complete, databaseDay: '2026-12-03' });
      await expect(h.profiles.updateProfile('user', { birthDate, weightKg: '70' })).rejects.toMatchObject({ code: 'INVALID_BODY_DATA', status: 422 });
      expect(h.writes).toEqual([]);
    }
  });

  it('rejects a date the database would still see as the future', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T11:00:00Z'), toFake: ['Date'] });
    // Already 1 January 2027 in Kiritimati, still 31 December on the database clock.
    const h = harness({ ...complete, timezone: 'Pacific/Kiritimati', databaseDay: '2026-12-31' });
    await expect(h.profiles.updateProfile('user', { birthDate: '2027-01-01' })).rejects.toMatchObject({ code: 'INVALID_BODY_DATA' });
    expect(h.writes).toEqual([]);
  });

  it('stores a valid birth date as its calendar day', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    const h = harness({ ...complete, databaseDay: '2026-12-03' });
    await h.profiles.updateProfile('user', { birthDate: '1906-01-01' });
    await h.profiles.updateProfile('user', { birthDate: '2000-02-29T23:30:00-04:00' });
    const days = h.sqlOf('INSERT INTO "UserProfile"').map(w => w.values[4]);
    expect(days).toEqual(['1906-01-01', '2000-02-29']);
  });
});
