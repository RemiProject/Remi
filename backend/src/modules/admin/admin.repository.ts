import { Injectable } from '@nestjs/common';
import { AdminStore } from './admin-store.js';
import { newId } from '@/shared/ids.js';

export interface LoginCandidate {
  userId: string;
  name: string;
  passwordHash: string | null;
  emailVerifiedAt: Date | null;
  staffStatus: 'ACTIVE' | 'SUSPENDED' | null;
  mfaRequired: boolean | null;
}

export interface ActiveAdminSession {
  sessionId: string;
  userId: string;
  name: string;
  csrfTokenHash: string;
  staffStatus: 'ACTIVE' | 'SUSPENDED';
  userActive: boolean;
}

export interface AdminAuthorization {
  roleKeys: string[];
  permissions: string[];
}

export interface AuditWrite {
  actorUserId: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  outcome: 'SUCCESS' | 'DENIED' | 'FAILURE';
  requestId: string | null;
  summary: Record<string, unknown>;
}

export interface AuditRow {
  id: string;
  occurredAt: Date;
  actorUserId: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  outcome: string;
  requestId: string | null;
  summary: Record<string, unknown>;
}

/** All administrative persistence. Raw SQL, matching the rest of the backend. */
@Injectable()
export class AdminRepository {
  constructor(private readonly store: AdminStore) {}
  private get prisma() { return this.store.db; }
  private get tx() { return this.store.runner; }

  async findLoginCandidate(normalizedEmail: string): Promise<LoginCandidate | null> {
    const rows = await this.prisma.$queryRaw<LoginCandidate[]>`
      SELECT u."id" AS "userId", u."name", u."passwordHash", u."emailVerifiedAt",
             s."status" AS "staffStatus", s."mfaRequired"
      FROM "User" u
      LEFT JOIN "AdminStaff" s ON s."userId" = u."id"
      WHERE lower(u."email") = ${normalizedEmail} AND u."deletedAt" IS NULL
      LIMIT 1`;
    return rows[0] ?? null;
  }

  async loadAuthorization(userId: string): Promise<AdminAuthorization> {
    const rows = await this.prisma.$queryRaw<AdminAuthorization[]>`
      SELECT COALESCE(array_agg(DISTINCT r."key"), '{}') AS "roleKeys",
             COALESCE(array_agg(DISTINCT p."permission") FILTER (WHERE p."permission" IS NOT NULL), '{}') AS "permissions"
      FROM "AdminStaffRole" sr
      JOIN "AdminRole" r ON r."id" = sr."roleId"
      LEFT JOIN "AdminRolePermission" p ON p."roleId" = r."id"
      WHERE sr."staffUserId" = ${userId}::uuid AND sr."revokedAt" IS NULL`;
    return rows[0] ?? { roleKeys: [], permissions: [] };
  }

  async findActiveSession(tokenHash: string, idleMinutes: number): Promise<ActiveAdminSession | null> {
    const rows = await this.prisma.$queryRaw<ActiveAdminSession[]>`
      SELECT ses."id" AS "sessionId", ses."staffUserId" AS "userId", u."name",
             ses."csrfTokenHash", st."status" AS "staffStatus",
             (u."deletedAt" IS NULL AND u."emailVerifiedAt" IS NOT NULL) AS "userActive"
      FROM "AdminSession" ses
      JOIN "AdminStaff" st ON st."userId" = ses."staffUserId"
      JOIN "User" u ON u."id" = ses."staffUserId"
      WHERE ses."tokenHash" = ${tokenHash}
        AND ses."revokedAt" IS NULL AND NOT st."mfaRequired" AND st."suspendedAt" IS NULL
        AND ses."expiresAt" > now()
        AND ses."lastSeenAt" > now() - make_interval(mins => ${idleMinutes}::int)`;
    return rows[0] ?? null;
  }

  async touchSession(sessionId: string): Promise<void> {
    await this.prisma.$executeRaw`UPDATE "AdminSession" SET "lastSeenAt" = now() WHERE "id" = ${sessionId}::uuid`;
  }

  async insertSession(args: {
    userId: string;
    tokenHash: string;
    csrfTokenHash: string;
    ttlMinutes: number;
    userAgent: string | null;
  }): Promise<string> {
    const id = newId();
    await this.tx.run(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "AdminSession" ("id", "staffUserId", "tokenHash", "csrfTokenHash", "expiresAt", "userAgent")
        VALUES (${id}::uuid, ${args.userId}::uuid, ${args.tokenHash}, ${args.csrfTokenHash},
                now() + make_interval(mins => ${args.ttlMinutes}::int), ${args.userAgent})`;
    }, { userId: args.userId });
    return id;
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.tx.run(async (tx) => {
      await tx.$executeRaw`UPDATE "AdminSession" SET "revokedAt" = now() WHERE "id" = ${sessionId}::uuid AND "revokedAt" IS NULL`;
    });
  }

  async insertAudit(entry: AuditWrite): Promise<void> {
    await this.tx.run(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "AdminAuditLog" ("id", "actorUserId", "action", "targetType", "targetId", "outcome", "requestId", "summary")
        VALUES (${newId()}::uuid, ${entry.actorUserId}::uuid, ${entry.action}, ${entry.targetType}, ${entry.targetId},
                ${entry.outcome}, ${entry.requestId}, ${JSON.stringify(entry.summary)}::jsonb)`;
    });
  }

  async listAudit(limit: number): Promise<AuditRow[]> {
    return this.prisma.$queryRaw<AuditRow[]>`
      SELECT "id", "occurredAt", "actorUserId", "action", "targetType", "targetId", "outcome", "requestId", "summary"
      FROM "AdminAuditLog"
      ORDER BY "occurredAt" DESC
      LIMIT ${limit}`;
  }

  async countCustomers(): Promise<number> {
    const rows = await this.prisma.$queryRaw<Array<{ n: number }>>`SELECT count(*)::int AS n FROM "User" WHERE "deletedAt" IS NULL`;
    return rows[0]?.n ?? 0;
  }

  async countHouseholds(): Promise<number> {
    const rows = await this.prisma.$queryRaw<Array<{ n: number }>>`SELECT count(*)::int AS n FROM "Household" WHERE "deletedAt" IS NULL`;
    return rows[0]?.n ?? 0;
  }

  async countActiveStaff(): Promise<number> {
    const rows = await this.prisma.$queryRaw<Array<{ n: number }>>`SELECT count(*)::int AS n FROM "AdminStaff" WHERE "status" = 'ACTIVE'`;
    return rows[0]?.n ?? 0;
  }
}
