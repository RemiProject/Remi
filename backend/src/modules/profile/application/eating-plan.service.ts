import { Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import type { Tx } from '@/platform/db/tx-context.js';
import {
  calculatePlanTargets, manualPlanTargets,
  type ActivityLevel, type BodyData, type CalculatePlanResult, type EatingPlanPreset, type ManualTargets, type NotOffered, type Sex,
} from '@/modules/profile/domain/eating-plan-targets.js';

/** Bump when the consent wording changes; older consents then count as missing. */
export const BODY_DATA_CONSENT_VERSION = 1;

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
  weightKg: string | null; heightCm: string | null; birthYear: number | null; gender: Sex | null; activityLevel: ActivityLevel | null;
  consentVersion: number | null;
};
type State = SavedProfile & { today: string; consented: boolean };

const GOAL_COLUMNS = `"goalType"::text AS "goalType", "targetWeightKg"::text AS "targetWeightKg", "calorieTarget", "proteinTargetG", "startedAt", "endedAt",
  "targetSource"::text AS "targetSource", "fiberTargetG", "proteinPerKg"::float8 AS "proteinPerKg", "calorieAdjustment"`;

/** The person's local day as YYYY-MM-DD, for ages from the birth year. An unknown time zone falls back to UTC. */
export function localDayIn(timezone: string, now: Date): string {
  const format = (timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  try { return format(timezone); } catch { return format('UTC'); }
}

/**
 * Eating plans on top of UserGoal and UserProfile.
 * - Body data is only read or used for a calculation after the person has consented (current consent version).
 *   Body data saved before consent stays stored but is ignored here.
 * - Preview runs in a read-only transaction and stores nothing.
 * - Saving ends the active goal and starts a new one, keeping its target weight; body data sent with a calculated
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
      const state = await loadState(tx, userId, now);
      const result = evaluate(input, state);
      if (result.status === 'NOT_OFFERED') throw new DomainError('EATING_PLAN_NOT_OFFERED', 'This eating plan is not available.', 422, { reason: result.reason });
      if (result.status === 'MANUAL_REQUIRED') {
        throw new DomainError('EATING_PLAN_MANUAL_REQUIRED', 'Enter targets for this plan yourself.', 422, { reason: result.reason, missing: result.missing });
      }
      if (result.status === 'CALCULATED' && hasBodyInput(input)) await storeBody(tx, userId, state, mergedBody(state, input.body!));
      const previous = await tx.$queryRaw<Array<{ targetWeightKg: string | null }>>`
        UPDATE "UserGoal" SET "endedAt" = now() WHERE "userId" = ${userId}::uuid AND "endedAt" IS NULL RETURNING "targetWeightKg"::text AS "targetWeightKg"`;
      const calculated = result.status === 'CALCULATED' ? result : null;
      const rows = await tx.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `INSERT INTO "UserGoal" ("id", "userId", "goalType", "targetWeightKg", "calorieTarget", "proteinTargetG", "fiberTargetG", "proteinPerKg", "calorieAdjustment", "targetSource")
         VALUES ($1::uuid, $2::uuid, $3::"GoalType", $4::numeric, $5, $6, $7, $8::numeric, $9, $10::"GoalTargetSource") RETURNING ${GOAL_COLUMNS}`,
        newId(), userId, result.goalType, previous[0]?.targetWeightKg ?? null, result.calorieTarget, result.proteinTargetG, result.fiberTargetG,
        calculated?.proteinPerKg ?? null, calculated?.calorieAdjustment ?? null, result.targetSource);
      return rows[0];
    }, { userId });
  }

  /** Records consent to store and use body data, creating the profile row when there is none. */
  async recordConsent(userId: string): Promise<void> {
    await this.transactions.run((tx) => tx.$executeRaw`
      INSERT INTO "UserProfile" ("id", "userId", "bodyDataConsentAt", "bodyDataConsentVersion") VALUES (${newId()}::uuid, ${userId}::uuid, now(), ${BODY_DATA_CONSENT_VERSION})
      ON CONFLICT ("userId") DO UPDATE SET "bodyDataConsentAt" = now(), "bodyDataConsentVersion" = ${BODY_DATA_CONSENT_VERSION}, "updatedAt" = now()`, { userId });
  }

  /**
   * Clears the five body fields and the consent, and deletes the weight history. Goals keep their targets but become
   * MANUAL, and lose the figures worked out from the body (protein per kg, the calorie adjustment from needs).
   */
  async deleteBodyData(userId: string): Promise<void> {
    await this.transactions.run(async (tx) => {
      await tx.$executeRaw`UPDATE "UserProfile" SET "heightCm" = NULL, "weightKg" = NULL, "birthDate" = NULL, "gender" = NULL, "activityLevel" = NULL,
        "bodyDataConsentAt" = NULL, "bodyDataConsentVersion" = NULL, "updatedAt" = now() WHERE "userId" = ${userId}::uuid`;
      await tx.$executeRaw`DELETE FROM "UserWeightLog" WHERE "userId" = ${userId}::uuid`;
      await tx.$executeRaw`UPDATE "UserGoal" SET "targetSource" = 'MANUAL', "proteinPerKg" = NULL, "calorieAdjustment" = NULL WHERE "userId" = ${userId}::uuid`;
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
  const confirmedAdult = input.confirmedAdult === true;
  if (input.manual) {
    return manualPlanTargets({
      preset: input.preset, calorieTarget: input.manual.calorieTarget ?? null, proteinTargetG: input.manual.proteinTargetG ?? null,
      birthYear: state.consented ? state.birthYear : null, today: state.today, confirmedAdult,
    });
  }
  if (hasBodyInput(input) && !state.consented) throw new DomainError('BODY_DATA_CONSENT_REQUIRED', 'Agree to store body data before using it for a plan.', 403);
  const body = state.consented ? toBodyData(mergedBody(state, input.body ?? {})) : null;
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

async function loadState(tx: Tx, userId: string, now: Date): Promise<State> {
  const rows = await tx.$queryRaw<SavedProfile[]>`
    SELECT u."timezone", p."weightKg"::text AS "weightKg", p."heightCm"::text AS "heightCm",
      EXTRACT(YEAR FROM p."birthDate")::int AS "birthYear", p."gender"::text AS "gender", p."activityLevel"::text AS "activityLevel",
      p."bodyDataConsentVersion" AS "consentVersion"
    FROM "User" u LEFT JOIN "UserProfile" p ON p."userId" = u."id"
    WHERE u."id" = ${userId}::uuid AND u."deletedAt" IS NULL`;
  if (!rows.length) throw new DomainError('USER_NOT_FOUND', 'The account no longer exists.', 404);
  const saved = rows[0];
  return { ...saved, today: localDayIn(saved.timezone, now), consented: (saved.consentVersion ?? 0) >= BODY_DATA_CONSENT_VERSION };
}

/** Stores the merged body data (birth year as 1 January) and adds a weight-log entry when the weight changed. */
async function storeBody(tx: Tx, userId: string, state: State, body: StoredBody): Promise<void> {
  const birthDate = body.birthYear === null ? null : `${String(body.birthYear).padStart(4, '0')}-01-01`;
  await tx.$executeRaw`UPDATE "UserProfile" SET "heightCm" = ${body.heightCm}::numeric, "weightKg" = ${body.weightKg}::numeric, "birthDate" = ${birthDate}::date,
    "gender" = ${body.sex}::"Gender", "activityLevel" = ${body.activityLevel}::"ActivityLevel", "updatedAt" = now() WHERE "userId" = ${userId}::uuid`;
  if (body.weightKg !== null && (state.weightKg === null || Number(state.weightKg) !== Number(body.weightKg))) {
    await tx.$executeRaw`INSERT INTO "UserWeightLog" ("id", "userId", "weightKg") VALUES (${newId()}::uuid, ${userId}::uuid, ${body.weightKg}::numeric)`;
  }
}
