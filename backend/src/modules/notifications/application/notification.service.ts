import { UnitConverter } from '@/modules/units/units.public.js';
import { Unit } from '@/shared/food-unit.js';
import type { ReminderSettings } from '@/modules/notifications/presentation/notification.types.js';
import { Injectable } from '@nestjs/common';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import type { NotificationKind } from './notification.factory.js';

export type NotificationPlatform = 'IOS' | 'ANDROID' | 'WEB';
export type NotificationChannelName = 'PUSH' | 'EMAIL';

@Injectable()
export class NotificationService {
  constructor(private readonly transactions: TransactionRunner) {}

  async settings(userId: string): Promise<ReminderSettings> {
    return this.transactions.run(async tx => {
      const [row] = await tx.$queryRaw<{timezone:string; settings:ReminderSettings|null}[]>`
        SELECT u.timezone,s.settings FROM "User" u LEFT JOIN "NotificationSchedule" s ON s."userId"=u.id WHERE u.id=${userId}::uuid`;
      return { ...{"zone":"UTC","expiry":true,"household":true,"lowPieces":0,"lowGrams":0,"lowMl":0,"meals":false,"breakfast":"08:00","lunch":"13:00","dinner":"18:00","snack":"16:00","other":"12:00","water":false,"waterStart":"09:00","waterEnd":"20:00","intervalMinutes":120,"shopping":false,"shoppingTime":"17:00","quietStart":"","quietEnd":""}, zone: row.timezone, ...row.settings };
    }, {userId});
  }

  async saveSettings(userId: string, input: ReminderSettings) {
    const fail = () => new DomainError('INVALID_REMINDER', 'Check timezone, times, interval (30–720 minutes) and piece threshold (0–999).');
    if ([input.lowGrams,input.lowMl].some(x=>!Number.isInteger(x)||x<0||x>999999)) throw fail();
    const converter = new UnitConverter();
    const normalized = {
      ...input,
      lowKg: input.lowGrams ? converter.convert(String(input.lowGrams),Unit.GRAM,Unit.KILOGRAM,{}) : '0',
      lowLitres: input.lowMl ? converter.convert(String(input.lowMl),Unit.MILLILITER,Unit.LITER,{}) : '0',
    };
    if (input.zone.length > 80 || !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(input.zone)) throw fail();
    for (const t of [input.breakfast,input.lunch,input.dinner,input.snack,input.other,input.waterStart,input.waterEnd,input.shoppingTime]) {
      if (!validateTime(t)) throw fail();
    }
    if (input.quietStart || input.quietEnd) {
      if (!validateTime(input.quietStart) || !validateTime(input.quietEnd) || input.quietStart === input.quietEnd) throw fail();
    }
    if (input.waterStart >= input.waterEnd || input.intervalMinutes < 30 || input.intervalMinutes > 720 || input.lowPieces<0 || input.lowPieces>999) throw fail();
    return this.transactions.run(async tx => {
      const [zone] = await tx.$queryRaw<{name:string}[]>`SELECT name FROM pg_timezone_names WHERE name=${input.zone}`;
      if (!zone) throw fail();
      await tx.$executeRaw`INSERT INTO "NotificationSchedule" ("userId",settings) VALUES (${userId}::uuid,${JSON.stringify(normalized)}::jsonb)
        ON CONFLICT ("userId") DO UPDATE SET settings=excluded.settings,"updatedAt"=now()`;
      return input;
    }, {userId});
  }

  async markAll(userId:string) {
    return this.transactions.run(tx => tx.$executeRaw`UPDATE "Notification" SET "readAt"=now()
      WHERE "userId"=${userId}::uuid AND "readAt" IS NULL AND notification_visible(id)`,{userId});
  }

  async find(userId:string,id:string,sessionId?:string) {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !sessionId) return null;
    return this.transactions.run(async tx => {
      const [row]=await tx.$queryRaw<NotificationRow[]>`SELECT id,"householdId",type::text AS type,plan.*,"sourceId",estimated,"foodId","inventoryItemId","createdAt","readAt"
        FROM "Notification" n LEFT JOIN LATERAL notification_plan(n.id) plan ON true WHERE "userId"=${userId}::uuid AND id=${id}::uuid AND notification_visible(id)
        AND EXISTS(SELECT FROM "Session" WHERE id=${sessionId}::uuid AND "userId"=${userId}::uuid AND "revokedAt" IS NULL AND "expiresAt">now())`;
      return row ?? null;
    },{userId});
  }

  async unreadCount(userId: string): Promise<number> {
    return this.transactions.run(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ count: bigint }>>`
        SELECT count(*)::bigint AS count FROM "Notification" WHERE notification_visible(id) AND "userId" = ${userId}::uuid AND "readAt" IS NULL`;
      return Number(rows[0]?.count ?? 0n);
    }, { userId });
  }

  async devices(userId: string) {
    return this.transactions.run((tx) => tx.$queryRaw<Array<{ id: string; platform: NotificationPlatform; appVersion: string | null; lastSeenAt: Date; revokedAt: Date | null }>>`
      SELECT id, platform::text AS platform, "appVersion", "lastSeenAt", "revokedAt" FROM "UserDevice"
      WHERE "userId" = ${userId}::uuid ORDER BY "createdAt" DESC, id`, { userId });
  }

  async preferences(userId: string) {
    return this.transactions.run(async (tx) => {
      const configured = await tx.$queryRaw<Array<{ type: NotificationKind; channel: NotificationChannelName; isEnabled: boolean; quietHoursStart: string | null; quietHoursEnd: string | null; updatedAt: Date }>>`
        SELECT type::text AS type, channel::text AS channel, "isEnabled", "quietHoursStart"::text AS "quietHoursStart", "quietHoursEnd"::text AS "quietHoursEnd", "updatedAt"
        FROM "NotificationPreference" WHERE "userId" = ${userId}::uuid`;
      const byKey = new Map(configured.map((item) => [`${item.type}:${item.channel}`, item]));
      const types: NotificationKind[] = ['EXPIRY_SOON', 'LOW_STOCK', 'RECOMMENDATION_READY', 'SAFETY_REVIEW', 'PURCHASE_RECEIVED', 'MEMBER_CHANGED', 'EXPIRY_REVIEW', 'MEAL_REMINDER', 'HYDRATION_REMINDER', 'SHOPPING_REMINDER', 'HOUSEHOLD_INVITE', 'ACCOUNT_SECURITY'];
      const channels: NotificationChannelName[] = ['PUSH', 'EMAIL'];
      return types.flatMap((type) => channels.map((channel) => byKey.get(`${type}:${channel}`) ?? {
        type, channel, isEnabled: channel === 'PUSH', quietHoursStart: null, quietHoursEnd: null, updatedAt: null,
      }));
    }, { userId });
  }

  async visible(userId: string, first: number, after?: string) {
    if (!Number.isInteger(first) || first < 1 || first > 50) throw new DomainError('INVALID_PAGE_SIZE', 'first must be between 1 and 50.');
    const cursor = after ? decodeCursor(after) : null;
    return this.transactions.run(async (tx) => {
      const rows = await tx.$queryRaw<Array<NotificationRow>>`
        SELECT id, "householdId", type::text AS type, "sourceId", estimated, "foodId", "inventoryItemId", "createdAt", "readAt"
        FROM "Notification" WHERE notification_visible(id) AND "userId" = ${userId}::uuid
          AND (${cursor?.createdAt ?? null}::timestamptz IS NULL OR (date_trunc('milliseconds',"createdAt"), id) < (${cursor?.createdAt ?? null}::timestamptz, ${cursor?.id ?? null}::uuid))
        ORDER BY date_trunc('milliseconds',"createdAt") DESC, id DESC LIMIT ${first + 1}`;
      const hasNextPage = rows.length > first;
      const nodes = rows.slice(0, first);
      return { nodes, pageInfo: { hasNextPage, endCursor: nodes.length ? encodeCursor(nodes[nodes.length - 1]) : null } };
    }, { userId });
  }

  async markRead(userId: string, id: string): Promise<NotificationRow> {
    return this.transactions.run(async (tx) => {
      const rows = await tx.$queryRaw<NotificationRow[]>`
        UPDATE "Notification" SET "readAt" = COALESCE("readAt", now()) WHERE notification_visible(id) AND id = ${id}::uuid AND "userId" = ${userId}::uuid
        RETURNING id, "householdId", type::text AS type, "sourceId", estimated, "foodId", "inventoryItemId", "createdAt", "readAt"`;
      if (!rows.length) throw new DomainError('NOTIFICATION_NOT_FOUND', 'Notification not found.', 404);
      return rows[0];
    }, { userId });
  }

  async registerDevice(userId: string, platform: NotificationPlatform, pushToken: string, appVersion?: string, sessionId?: string) {
    if (!sessionId) throw new DomainError('INVALID_SESSION', 'Sign in again.', 401);
    const token = pushToken.trim();
    if (token.startsWith('retired:') || /\s/.test(token) || token.length < 16 || token.length > 4096) throw new DomainError('INVALID_PUSH_TOKEN', 'Push token must be between 16 and 4096 characters.');
    const rows = await this.transactions.run(async (tx) => {
      // Serialize per authenticated owner across replicas, while allowing token refreshes.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 5511))`;
      const [budget] = await tx.$queryRaw<{ok:boolean}[]>`
        SELECT count(*) < 60 OR coalesce(bool_or("pushToken"=${token}),false) AS ok FROM "UserDevice"
        WHERE "userId"=${userId}::uuid AND "createdAt">now()-interval '1 hour'`;
      if (!budget.ok) throw new DomainError('DEVICE_LIMIT','Try device registration later.',429);
      return tx.$queryRaw<Array<{ id: string; platform: NotificationPlatform; appVersion: string | null; lastSeenAt: Date; revokedAt: Date | null }>>`
      WITH session_scope AS (
        SELECT "familyId" FROM "Session" WHERE id=${sessionId}::uuid AND "userId"=${userId}::uuid
          AND "revokedAt" IS NULL AND "expiresAt" > now() FOR UPDATE
      )
      INSERT INTO "UserDevice" (id, "userId", platform, "pushToken", "appVersion", "lastSeenAt", "revokedAt", "sessionFamilyId")
      SELECT ${newId()}::uuid, ${userId}::uuid, ${platform}::"UserDevicePlatform", ${token}, ${appVersion ?? null}, now(), NULL, "familyId" FROM session_scope
      ON CONFLICT ("pushToken") DO UPDATE SET "sessionFamilyId" = EXCLUDED."sessionFamilyId", platform = EXCLUDED.platform, "appVersion" = EXCLUDED."appVersion", "lastSeenAt" = now(), "revokedAt" = NULL
      WHERE "UserDevice"."userId" = EXCLUDED."userId"
      RETURNING id, platform::text AS platform, "appVersion", "lastSeenAt", "revokedAt"`;
    }, { userId });
    if (!rows.length) throw new DomainError('PUSH_TOKEN_IN_USE', 'This device token is already registered to another account.', 409);
    return rows[0];
  }

  async revokeDevice(userId: string, id: string): Promise<boolean> {
    const updated = await this.transactions.run(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string }>>`
        UPDATE "UserDevice" SET "revokedAt" = COALESCE("revokedAt", now()) WHERE id = ${id}::uuid AND "userId" = ${userId}::uuid RETURNING id`;
      if (rows.length) await tx.$executeRaw`UPDATE "NotificationDelivery" SET status = 'FAILED', "failureCode" = 'device_revoked', "claimedAt" = NULL WHERE "deviceId" = ${id}::uuid AND "userId" = ${userId}::uuid AND status = 'PENDING'`;
      return rows.length > 0;
    }, { userId });
    if (!updated) throw new DomainError('DEVICE_NOT_FOUND', 'Device not found.', 404);
    return true;
  }

  async updatePreference(userId: string, type: NotificationKind, channel: NotificationChannelName, isEnabled: boolean, quietHoursStart?: string, quietHoursEnd?: string) {
    const start = validateTime(quietHoursStart);
    const end = validateTime(quietHoursEnd);
    if ((start == null) !== (end == null) || (start && end && start === end)) throw new DomainError('INVALID_QUIET_HOURS', 'Provide both quiet-hour times, and make them different.');
    const rows = await this.transactions.run((tx) => tx.$queryRaw<Array<{ type: NotificationKind; channel: NotificationChannelName; isEnabled: boolean; quietHoursStart: string | null; quietHoursEnd: string | null; updatedAt: Date }>>`
      INSERT INTO "NotificationPreference" ("userId", type, channel, "isEnabled", "quietHoursStart", "quietHoursEnd", "updatedAt")
      VALUES (${userId}::uuid, ${type}::"NotificationType", ${channel}::"NotificationChannel", ${isEnabled}, ${start}::time, ${end}::time, now())
      ON CONFLICT ("userId", type, channel) DO UPDATE SET "isEnabled" = EXCLUDED."isEnabled", "quietHoursStart" = EXCLUDED."quietHoursStart", "quietHoursEnd" = EXCLUDED."quietHoursEnd", "updatedAt" = now()
      RETURNING type::text AS type, channel::text AS channel, "isEnabled", "quietHoursStart"::text AS "quietHoursStart", "quietHoursEnd"::text AS "quietHoursEnd", "updatedAt"`, { userId });
    return rows[0];
  }
}

export interface NotificationRow {
  id: string; householdId: string; type: NotificationKind; foodId: string | null;
  inventoryItemId: string | null; createdAt: Date; readAt: Date | null;
}

function encodeCursor(row: Pick<NotificationRow, 'id' | 'createdAt'>): string {
  return Buffer.from(JSON.stringify({ id: row.id, createdAt: row.createdAt.toISOString() })).toString('base64url');
}
function decodeCursor(value: string): { id: string; createdAt: string } {
  try {
    const decoded = Buffer.from(value, 'base64url').toString();
    const cursor = JSON.parse(decoded) as { id?: string; createdAt?: string };
    if (Buffer.from(decoded).toString('base64url') !== value || !cursor.id || !/^[0-9a-f-]{36}$/i.test(cursor.id) || !cursor.createdAt || Number.isNaN(Date.parse(cursor.createdAt))) throw new Error();
    return { id: cursor.id, createdAt: cursor.createdAt };
  } catch { throw new DomainError('INVALID_CURSOR', 'The notification cursor is invalid.'); }
}
function validateTime(value?: string): string | null {
  if (value == null || value === '') return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new DomainError('INVALID_QUIET_HOURS', 'Quiet-hour times must use HH:mm.');
  return `${value}:00`;
}
