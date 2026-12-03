import { Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';

@Injectable()
export class HydrationService {
  constructor(private readonly transactions: TransactionRunner) {}

  async log(userId: string, amountMl: number, drankAt?: Date) {
    if (!Number.isInteger(amountMl) || amountMl < 1 || amountMl > 5000) throw new DomainError('INVALID_HYDRATION_AMOUNT', 'amountMl must be between 1 and 5000.');
    const at = drankAt ?? new Date();
    if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 5 * 60_000) throw new DomainError('INVALID_HYDRATION_TIME', 'drankAt must be a valid time no more than five minutes in the future.');
    const [record] = await this.transactions.run((tx) => tx.$queryRaw<Array<{ id: string; amountMl: number; drankAt: Date }>>`
      INSERT INTO "HydrationRecord" ("id", "userId", "amountMl", "drankAt") VALUES (${newId()}::uuid, ${userId}::uuid, ${amountMl}, ${at})
      RETURNING "id", "amountMl", "drankAt"`, { userId });
    return record;
  }

  async days(userId: string, from: string, to: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) throw new DomainError('INVALID_DATE_RANGE', 'from and to must be ISO dates in ascending order.');
    return this.transactions.run((tx) => tx.$queryRaw<Array<{ date: string; totalMl: number }>>`
      SELECT "drankAt"::date::text AS "date", sum("amountMl")::int AS "totalMl" FROM "HydrationRecord"
      WHERE "userId" = ${userId}::uuid AND "drankAt" >= ${from}::date AND "drankAt" < (${to}::date + interval '1 day')
      GROUP BY "drankAt"::date ORDER BY "drankAt"::date`, { userId });
  }

  async remove(userId: string, id: string) {
    return this.transactions.run(async (tx) => (await tx.$queryRaw<Array<{ id: string }>>`DELETE FROM "HydrationRecord" WHERE "id" = ${id}::uuid AND "userId" = ${userId}::uuid RETURNING "id"`).length > 0, { userId });
  }

  async records(userId: string, from: string, to: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) throw new DomainError('INVALID_DATE_RANGE', 'from and to must be ISO dates in ascending order.');
    return this.transactions.run((tx) => tx.$queryRaw<Array<{ id: string; amountMl: number; drankAt: Date }>>`SELECT "id", "amountMl", "drankAt" FROM "HydrationRecord" WHERE "userId"=${userId}::uuid AND "drankAt" >= ${from}::date AND "drankAt" < (${to}::date + interval '1 day') ORDER BY "drankAt" DESC, "id" DESC`, { userId });
  }

  async update(userId: string, id: string, amountMl: number, drankAt?: Date) {
    if (!Number.isInteger(amountMl) || amountMl < 1 || amountMl > 5000) throw new DomainError('INVALID_HYDRATION_AMOUNT', 'amountMl must be between 1 and 5000.');
    const rows = await this.transactions.run((tx) => tx.$queryRaw<Array<{ id: string; amountMl: number; drankAt: Date }>>`UPDATE "HydrationRecord" SET "amountMl"=${amountMl}, "drankAt"=COALESCE(${drankAt ?? null}, "drankAt") WHERE "id"=${id}::uuid AND "userId"=${userId}::uuid RETURNING "id", "amountMl", "drankAt"`, { userId });
    if (!rows[0]) throw new DomainError('HYDRATION_NOT_FOUND', 'The hydration entry does not exist.', 404);
    return rows[0];
  }
}
