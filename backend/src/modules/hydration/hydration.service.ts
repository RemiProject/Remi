import { Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import { createHash } from 'node:crypto';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';

@Injectable()
export class HydrationService {
  constructor(private readonly transactions: TransactionRunner) {}

  async log(userId: string, amountMl: number, drankAt?: Date, idempotencyKey?: string) {
    if (!Number.isInteger(amountMl) || amountMl < 1 || amountMl > 5000) throw new DomainError('INVALID_HYDRATION_AMOUNT', 'amountMl must be between 1 and 5000.');
    const at = drankAt ?? new Date();
    if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 5 * 60_000) throw new DomainError('INVALID_HYDRATION_TIME', 'drankAt must be a valid time no more than five minutes in the future.');
    // A caller that wants retry semantics must send the original timestamp too.
    // Without it, a fresh clock value is a distinct, intentional write.
    const payload = createHash('sha256').update(JSON.stringify({ amountMl, drankAt: at.toISOString() })).digest('hex');
    const [record] = await this.transactions.run(async (tx) => {
      if (idempotencyKey) {
        // Serialize same-account/same-key submissions. This makes concurrent
        // mobile retries deterministic without globally blocking hydration.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`hydration:${userId}:${idempotencyKey}`}, 0))`;
        const prior = await tx.$queryRaw<Array<{ id: string | null; amountMl: number | null; drankAt: Date | null; payloadHash: string }>>`
          SELECT r."id", r."amountMl", r."drankAt", k."payloadHash"
          FROM "HydrationWriteKey" k LEFT JOIN "HydrationRecord" r ON r."id"=k."recordId"
          WHERE k."userId"=${userId}::uuid AND k."key"=${idempotencyKey} FOR UPDATE OF k`;
        if (prior[0]) {
          if (prior[0].payloadHash !== payload) throw new DomainError('IDEMPOTENCY_KEY_REUSED', 'The idempotency key was already used with a different hydration request.', 422);
          if (!prior[0].id || prior[0].amountMl === null || !prior[0].drankAt) throw new DomainError('IDEMPOTENCY_KEY_COMPLETED', 'This hydration request was already undone or deleted and cannot be replayed.', 409);
          return [{ id: prior[0].id, amountMl: prior[0].amountMl, drankAt: prior[0].drankAt }];
        }
      }
      const inserted = await tx.$queryRaw<Array<{ id: string; amountMl: number; drankAt: Date }>>`
      INSERT INTO "HydrationRecord" ("id", "userId", "amountMl", "drankAt") VALUES (${newId()}::uuid, ${userId}::uuid, ${amountMl}, ${at})
      RETURNING "id", "amountMl", "drankAt"`;
      if (idempotencyKey) await tx.$executeRaw`INSERT INTO "HydrationWriteKey" ("userId", "key", "payloadHash", "recordId") VALUES (${userId}::uuid, ${idempotencyKey}, ${payload}, ${inserted[0].id}::uuid)`;
      return inserted;
    }, { userId });
    return record;
  }

  preference(userId: string) { return this.transactions.run(async (tx) => (await tx.$queryRaw<Array<{ targetMl: number | null; defaultAmountMl: number | null }>>`SELECT "targetMl", "defaultAmountMl" FROM "HydrationPreference" WHERE "userId"=${userId}::uuid`)[0] ?? { targetMl: null, defaultAmountMl: null }, { userId }); }
  async setPreference(userId: string, targetMl?: number | null, defaultAmountMl?: number | null, fields: { targetMl: boolean; defaultAmountMl: boolean } = { targetMl: true, defaultAmountMl: true }) {
    return this.transactions.run(async (tx) => (await tx.$queryRaw<Array<{ targetMl: number | null; defaultAmountMl: number | null }>>`
      INSERT INTO "HydrationPreference" ("userId", "targetMl", "defaultAmountMl") VALUES (${userId}::uuid, ${targetMl ?? null}, ${defaultAmountMl ?? null})
      ON CONFLICT ("userId") DO UPDATE SET
        "targetMl"=CASE WHEN ${fields.targetMl} THEN EXCLUDED."targetMl" ELSE "HydrationPreference"."targetMl" END,
        "defaultAmountMl"=CASE WHEN ${fields.defaultAmountMl} THEN EXCLUDED."defaultAmountMl" ELSE "HydrationPreference"."defaultAmountMl" END,
        "updatedAt"=now()
      RETURNING "targetMl", "defaultAmountMl"`)[0], { userId });
  }

  async days(userId: string, from: string, to: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) throw new DomainError('INVALID_DATE_RANGE', 'from and to must be ISO dates in ascending order.');
    return this.transactions.run((tx) => tx.$queryRaw<Array<{ date: string; totalMl: number }>>`
      SELECT (h."drankAt" AT TIME ZONE u."timezone")::date::text AS "date", sum(h."amountMl")::int AS "totalMl"
      FROM "HydrationRecord" h JOIN "User" u ON u."id" = h."userId"
      WHERE h."userId" = ${userId}::uuid
        AND (h."drankAt" AT TIME ZONE u."timezone")::date >= ${from}::date
        AND (h."drankAt" AT TIME ZONE u."timezone")::date <= ${to}::date
      GROUP BY (h."drankAt" AT TIME ZONE u."timezone")::date
      ORDER BY (h."drankAt" AT TIME ZONE u."timezone")::date`, { userId });
  }

  async remove(userId: string, id: string) {
    return this.transactions.run(async (tx) => (await tx.$queryRaw<Array<{ id: string }>>`DELETE FROM "HydrationRecord" WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid RETURNING "id"`).length > 0, { userId });
  }

  async records(userId: string, from: string, to: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) throw new DomainError('INVALID_DATE_RANGE', 'from and to must be ISO dates in ascending order.');
    return this.transactions.run((tx) => tx.$queryRaw<Array<{ id: string; amountMl: number; drankAt: Date }>>`
      SELECT h."id", h."amountMl", h."drankAt" FROM "HydrationRecord" h JOIN "User" u ON u."id" = h."userId"
      WHERE h."userId"=${userId}::uuid
        AND (h."drankAt" AT TIME ZONE u."timezone")::date >= ${from}::date
        AND (h."drankAt" AT TIME ZONE u."timezone")::date <= ${to}::date
      ORDER BY h."drankAt" DESC, h."id" DESC`, { userId });
  }

  async update(userId: string, id: string, amountMl: number, drankAt?: Date) {
    if (!Number.isInteger(amountMl) || amountMl < 1 || amountMl > 5000) throw new DomainError('INVALID_HYDRATION_AMOUNT', 'amountMl must be between 1 and 5000.');
    const rows = await this.transactions.run((tx) => tx.$queryRaw<Array<{ id: string; amountMl: number; drankAt: Date }>>`UPDATE "HydrationRecord" SET "amountMl"=${amountMl}, "drankAt"=COALESCE(${drankAt ?? null}, "drankAt") WHERE "id"=${id}::uuid AND "userId"=${userId}::uuid RETURNING "id", "amountMl", "drankAt"`, { userId });
    if (!rows[0]) throw new DomainError('HYDRATION_NOT_FOUND', 'The hydration entry does not exist.', 404);
    return rows[0];
  }
}
