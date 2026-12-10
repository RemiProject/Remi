import { Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import type { Tx } from '@/platform/db/tx-context.js';
import {
  calculatePlanTargets, isPlausibleBirthYear, manualPlanTargets,
  type ActivityLevel, type BodyData, type CalculatePlanResult, type EatingPlanPreset, type ManualTargets, type NotOffered, type Sex,
} from '@/modules/profile/domain/eating-plan-targets.js';

import { activeMinorRestriction, BODY_DATA_CONSENT_VERSION, canWriteBodyValues, evaluateGoalEligibility, hasCurrentBodyConsent } from '@/modules/profile/domain/profile-policy.js';
export { BODY_DATA_CONSENT_VERSION };

/** Body fields the person sends with a plan. A field left out (or null) keeps the saved value. */
export interface EatingPlanBodyInput {
  weightKg?: string | null; heightCm?: string | null; birthYear?: number | null;
  sex?: Sex | null; activityLevel?: ActivityLevel | null;
}
export interface EatingPlanInput {
  preset: EatingPlanPreset;
  body?: EatingPlanBodyInput | null;
  /** Targets typed in by hand instead of calculated. */
  manual?: { calorieTarget?: number | null; proteinTargetG?: number | null } | null;
  confirmedAdult?: boolean | null;
  proteinPerKg?: number | null;
  deficitKcal?: number | null;
}
export type EatingPlanPreview = CalculatePlanResult | ManualTargets | NotOffered;

type SavedProfile = {
  timezone: string;
  databaseDay: string;
  weightKg: string | null; heightCm: string | null; birthYear: number | null; gender: Sex | null; activityLevel: ActivityLevel | null;
  bodyDataConsentAt: Date | null; bodyDataConsentVersion: number | null;
  selfConfirmedAdult: boolean | null; minorRestrictionEndsYear: number | null;
};
type State = SavedProfile & { today: string; localYear: number; savedBirthYear: number | null };

const GOAL_COLUMNS = `"goalType"::text AS "goalType", "targetWeightKg"::text AS "targetWeightKg", "calorieTarget", "proteinTargetG", "startedAt", "endedAt",
  "targetSource"::text AS "targetSource", "fiberTargetG", "proteinPerKg"::float8 AS "proteinPerKg", "calorieAdjustment"`;

/** The person's local day as YYYY-MM-DD, for ages from the birth year. An unknown time zone falls back to UTC. */
export function localDayIn(timezone: string, now: Date): string {
  const format = (timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  try { return format(timezone); } catch { return format('UTC'); }
}

/**
 * Eating plans on top of UserGoal and UserProfile.
 * - Calculations require current consent. Existing minor evidence also protects manual goals.
 * - Preview runs in a read-only transaction and stores nothing.
 * - Saving ends the active goal and starts a new one, keeping its target weight with consent; body data sent with a calculated
 *   plan is stored in the same transaction, and only when the plan can be calculated.
 */
@Injectable()
export class EatingPlanService {
  constructor(private readonly transactions: TransactionRunner) {}

  async preview(userId: string, input: EatingPlanInput, now = new Date()): Promise<EatingPlanPreview> {
    checkInputShape(input);
    return this.transactions.run(async (tx) => evaluate(input, await loadState(tx, userId, now)), { userId, readOnly: true });
  }

  async save(userId: string, input: EatingPlanInput, now = new Date()) {
    checkInputShape(input);
    return this.transactions.run(async (tx) => {
      await lockProfileWrites(tx, userId);
      const state = await loadState(tx, userId, now);
      const result = evaluate(input, state);
      if (result.status === 'NOT_OFFERED') throw new DomainError('EATING_PLAN_NOT_OFFERED', 'This eating plan is not available.', 422, { reason: result.reason });
      if (result.status === 'MANUAL_REQUIRED') {
        throw new DomainError('EATING_PLAN_MANUAL_REQUIRED', 'Enter targets for this plan yourself.', 422, { reason: result.reason, missing: result.missing });
      }
      if (result.status === 'CALCULATED' && hasBodyInput(input)) await storeBody(tx, userId, state, mergedBody(state, input.body!));
      if (input.confirmedAdult && !state.selfConfirmedAdult) await rememberAdultConfirmation(tx, userId);
      const previous = await tx.$queryRaw<Array<{ targetWeightKg: string | null }>>`
        UPDATE "UserGoal" SET "endedAt" = statement_timestamp() WHERE "userId" = ${userId}::uuid AND "endedAt" IS NULL RETURNING "targetWeightKg"::text AS "targetWeightKg"`;
      const calculated = result.status === 'CALCULATED' ? result : null;
      const targetWeightKg = previous[0]?.targetWeightKg ?? null;
      const rows = await tx.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `INSERT INTO "UserGoal" ("startedAt", "id", "userId", "goalType", "targetWeightKg", "calorieTarget", "proteinTargetG", "fiberTargetG", "proteinPerKg", "calorieAdjustment", "targetSource")
         VALUES (statement_timestamp(), $1::uuid, $2::uuid, $3::"GoalType", $4::numeric, $5, $6, $7, $8::numeric, $9, $10::"GoalTargetSource") RETURNING ${GOAL_COLUMNS}`,
        newId(), userId, result.goalType, canWriteBodyValues(state, { targetWeightKg }) ? targetWeightKg : null, result.calorieTarget, result.proteinTargetG, result.fiberTargetG,
        calculated?.proteinPerKg ?? null, calculated?.calorieAdjustment ?? null, result.targetSource);
      return rows[0];
    }, { userId });
  }

  /** Records consent to store and use body data, creating the profile row when there is none. */
  async recordConsent(userId: string): Promise<void> {
    await this.transactions.run(async (tx) => {
      await lockProfileWrites(tx, userId);
      await tx.$executeRaw`INSERT INTO "UserProfile" ("id", "userId", "bodyDataConsentAt", "bodyDataConsentVersion") VALUES (${newId()}::uuid, ${userId}::uuid, now(), ${BODY_DATA_CONSENT_VERSION})
        ON CONFLICT ("userId") DO UPDATE SET "bodyDataConsentAt" = now(), "bodyDataConsentVersion" = ${BODY_DATA_CONSENT_VERSION}, "updatedAt" = now()`;
    }, { userId });
  }

  /**
   * Clears the five body fields and the consent, and deletes the weight history. Goals keep their targets but become
   * MANUAL, and lose the figures worked out from the body (protein per kg, the calorie adjustment from needs).
   */
  async deleteBodyData(userId: string): Promise<void> {
    await this.transactions.run(async (tx) => {
      await lockProfileWrites(tx, userId);
      const state = await loadState(tx, userId);
      await tx.$executeRaw`UPDATE "UserProfile" SET "heightCm" = NULL, "weightKg" = NULL, "birthDate" = NULL, "gender" = NULL, "activityLevel" = NULL,
        "bodyDataConsentAt" = NULL, "bodyDataConsentVersion" = NULL, "minorRestrictionEndsYear" = ${activeMinorRestriction(state, state.localYear)}, "updatedAt" = now() WHERE "userId" = ${userId}::uuid`;
      await tx.$executeRaw`DELETE FROM "UserWeightLog" WHERE "userId" = ${userId}::uuid`;
      await tx.$executeRaw`UPDATE "UserGoal" SET "targetSource" = 'MANUAL', "proteinPerKg" = NULL, "calorieAdjustment" = NULL, "targetWeightKg" = NULL WHERE "userId" = ${userId}::uuid`;
    }, { userId });
  }

  async setHideNutritionNumbers(userId: string, hidden: boolean) {
    const rows = await this.transactions.run((tx) => tx.$queryRaw<Array<Record<string, unknown>>>`
      INSERT INTO "UserPreference" ("id", "userId", "hideNutritionNumbers") VALUES (${newId()}::uuid, ${userId}::uuid, ${hidden})
      ON CONFLICT ("userId") DO UPDATE SET "hideNutritionNumbers" = ${hidden}, "updatedAt" = now()
      RETURNING "preferredDifficulty"::text AS "preferredDifficulty", "maxPrepTimeMin", "hideNutritionNumbers"`, { userId });
    return rows[0];
  }
}

function checkInputShape(input: EatingPlanInput): void {
  if (input.manual && (hasBodyInput(input) || input.proteinPerKg != null || input.deficitKcal != null)) {
    throw new DomainError('INVALID_EATING_PLAN_INPUT', 'Send either targets entered by hand or body data for a calculation, not both.');
  }
  if (input.manual && input.manual.calorieTarget == null && input.manual.proteinTargetG == null) {
    throw new DomainError('INVALID_EATING_PLAN_INPUT', 'Enter a calorie or protein target.');
  }
}

function hasBodyInput(input: EatingPlanInput): boolean {
  return !!input.body && Object.values(input.body).some((value) => value !== undefined && value !== null);
}

/** The step 1 rules, applied to the saved (consented) profile and what the person sent. */
function evaluate(input: EatingPlanInput, state: State): EatingPlanPreview {
  if (!canWriteBodyValues(state, input.body ?? {})) throw consentRequired();
  const confirmedAdult = input.confirmedAdult === true || state.selfConfirmedAdult === true;
  const birthYear = input.body?.birthYear;
  if (birthYear != null && !isPlausibleBirthYear(birthYear, state.localYear)) {
    throw new DomainError('INVALID_BODY_DATA', 'The birth year is not valid.');
  }
  const eligibility = evaluateGoalEligibility(state, { confirmedAdult, birthYear }, state.localYear);
  if (eligibility.status !== 'ELIGIBLE') return { status: 'NOT_OFFERED', preset: input.preset, reason: eligibility.status };
  const consented = hasCurrentBodyConsent(state);
  if (input.manual) {
    return manualPlanTargets({
      preset: input.preset, calorieTarget: input.manual.calorieTarget ?? null, proteinTargetG: input.manual.proteinTargetG ?? null,
      birthYear: consented ? state.birthYear : null, today: state.today, confirmedAdult,
    });
  }
  const body = consented ? toBodyData(mergedBody(state, input.body ?? {})) : null;
  return calculatePlanTargets({
    preset: input.preset, body, today: state.today, confirmedAdult,
    proteinPerKg: input.proteinPerKg ?? undefined, deficitKcal: input.deficitKcal ?? undefined,
  });
}

type StoredBody = { weightKg: string | null; heightCm: string | null; birthYear: number | null; sex: Sex | null; activityLevel: ActivityLevel | null };

function mergedBody(state: State, input: EatingPlanBodyInput): StoredBody {
  return {
    weightKg: input.weightKg ?? state.weightKg, heightCm: input.heightCm ?? state.heightCm, birthYear: input.birthYear ?? state.birthYear,
    sex: input.sex ?? state.gender, activityLevel: input.activityLevel ?? state.activityLevel,
  };
}

function toBodyData(body: StoredBody): BodyData {
  return {
    weightKg: body.weightKg === null ? null : Number(body.weightKg), heightCm: body.heightCm === null ? null : Number(body.heightCm),
    birthYear: body.birthYear, sex: body.sex, activityLevel: body.activityLevel,
  };
}

export function consentRequired() {
  return new DomainError('BODY_DATA_CONSENT_REQUIRED', 'Agree to store body data before using it.', 403);
}

// Lock the account even when no profile exists. Read the profile in a separate statement
// after acquiring the lock so a waiting writer sees the previous transaction's changes.
export async function lockProfileWrites(tx: Tx, userId: string) {
  const accounts = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM "User" WHERE id = ${userId}::uuid AND "deletedAt" IS NULL FOR UPDATE`;
  if (!accounts.length) throw new DomainError('USER_NOT_FOUND', 'The account no longer exists.', 404);
}

export async function rememberAdultConfirmation(tx: Tx, userId: string) {
  await tx.$executeRaw`INSERT INTO "UserProfile" ("id", "userId", "selfConfirmedAdult") VALUES (${newId()}::uuid, ${userId}::uuid, true)
    ON CONFLICT ("userId") DO UPDATE SET "selfConfirmedAdult" = true, "updatedAt" = now()`;
}

export async function loadState(tx: Tx, userId: string, now = new Date()): Promise<State> {
  const rows = await tx.$queryRaw<SavedProfile[]>`
    SELECT u."timezone", to_char(CURRENT_DATE, 'YYYY-MM-DD') AS "databaseDay", p."weightKg"::text AS "weightKg", p."heightCm"::text AS "heightCm",
      CASE WHEN isfinite(p."birthDate") THEN EXTRACT(YEAR FROM p."birthDate")::int END AS "birthYear", p."gender"::text AS "gender", p."activityLevel"::text AS "activityLevel",
      p."bodyDataConsentVersion", p."bodyDataConsentAt", p."selfConfirmedAdult", p."minorRestrictionEndsYear"
    FROM "User" u LEFT JOIN "UserProfile" p ON p."userId" = u."id"
    WHERE u."id" = ${userId}::uuid AND u."deletedAt" IS NULL`;
  if (!rows.length) throw new DomainError('USER_NOT_FOUND', 'The account no longer exists.', 404);
  const saved = rows[0];
  const today = localDayIn(saved.timezone, now);
  const localYear = Number(today.slice(0, 4));
  const birthYear = saved.birthYear != null && isPlausibleBirthYear(saved.birthYear, localYear) ? saved.birthYear : null;
  const state = { ...saved, birthYear, today, localYear, savedBirthYear: birthYear };
  // A newborn's valid database date can already be January 1 while the account is still on December 31.
  if (saved.birthYear === localYear + 1 && saved.databaseDay === `${saved.birthYear}-01-01` && today.endsWith('-12-31')) {
    state.minorRestrictionEndsYear = activeMinorRestriction(state, localYear, saved.birthYear);
  }
  return state;
}

/**
 * Stores the merged body data and adds a weight-log entry when the weight changed. The exact birth date is kept
 * while the birth year stays the same; a new year is stored as 1 January of that year.
 */
async function storeBody(tx: Tx, userId: string, state: State, body: StoredBody): Promise<void> {
  const keepBirthDate = body.birthYear !== null && body.birthYear === state.savedBirthYear;
  const birthDate = body.birthYear === null ? null : `${String(body.birthYear).padStart(4, '0')}-01-01`;
  await tx.$executeRaw`UPDATE "UserProfile" SET "heightCm" = ${body.heightCm}::numeric, "weightKg" = ${body.weightKg}::numeric,
    "birthDate" = CASE WHEN ${keepBirthDate}::boolean THEN "birthDate" ELSE ${birthDate}::date END,
    "gender" = ${body.sex}::"Gender", "activityLevel" = ${body.activityLevel}::"ActivityLevel", "updatedAt" = now() WHERE "userId" = ${userId}::uuid`;
  if (body.weightKg !== null && (state.weightKg === null || Number(state.weightKg) !== Number(body.weightKg))) {
    await tx.$executeRaw`INSERT INTO "UserWeightLog" ("id", "userId", "weightKg") VALUES (${newId()}::uuid, ${userId}::uuid, ${body.weightKg}::numeric)`;
  }
}
