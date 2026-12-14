import {
  BadRequestException, Body, Controller, Get, Header, Inject, NotFoundException, Param,
  ParseUUIDPipe, Patch, Post, Put, Req, StreamableFile, UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsIn, IsString, IsUUID, MaxLength } from 'class-validator';
import { newId } from '@/shared/ids.js';
import type { Tx } from '@/platform/db/tx-context.js';
import { OBJECT_STORAGE, type ObjectStorage } from '@/platform/storage/object-storage.port.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { AdminStore } from './admin-store.js';
import { AdminSessionGuard, type AdminRequest } from './admin-session.guard.js';
import { AdminPermissionGuard, RequireAdminPermission } from './require-admin-permission.js';

class Reply {
  @IsString() @MaxLength(5000) body!: string;
  @IsBoolean() internal!: boolean;
}
class Status {
  @IsIn(['IN_REVIEW', 'AWAITING_USER', 'RESOLVED', 'CLOSED']) status!: string;
}
class Assignment {
  @IsUUID() staffUserId!: string;
}

@Controller('admin/api/support/requests')
@UseGuards(AdminSessionGuard, AdminPermissionGuard)
export class AdminSupportController {
  constructor(private readonly store: AdminStore, private readonly config: AppConfigService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage) {}

  @Get()
  @RequireAdminPermission('support:view')
  list(@Req() req: AdminRequest) {
    return this.store.support(req, tx => tx.$queryRaw`
      SELECT id, reference, subject, status, "updatedAt" FROM "SupportRequest"
      ORDER BY "updatedAt" DESC, id LIMIT 100`);
  }

  @Get(':id')
  @RequireAdminPermission('support:view')
  read(@Req() req: AdminRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.store.support(req, async tx => {
      const [ticket] = await tx.$queryRaw<Record<string, unknown>[]>`
        SELECT id, reference, kind, category, subject, message, status, "reproductionSteps",
          diagnostics, "attachmentImageId" IS NOT NULL AS "hasAttachment"
        FROM "SupportRequest" WHERE id=${id}::uuid`;
      if (!ticket) throw new NotFoundException();
      const messages = await tx.$queryRaw`
        SELECT id, body, internal, "createdAt" FROM "SupportMessage"
        WHERE "requestId"=${id}::uuid ORDER BY "createdAt", id`;
      return { ...ticket, messages };
    });
  }

  @Get(':id/attachment')
  @Header('Content-Disposition', 'attachment; filename="support-image"')
  @RequireAdminPermission('support:view')
  async attachment(@Req() req: AdminRequest, @Param('id', ParseUUIDPipe) id: string) {
    const [image] = await this.store.support(req, tx =>
      tx.$queryRaw<{ storageKey: string; sizeBytes: number }[]>`
        SELECT i."storageKey", i."sizeBytes" FROM "SupportRequest" t JOIN "Image" i
          ON i.id=t."attachmentImageId" AND i."householdId"=t."householdId" AND i."uploadedByUserId"=t."userId"
          WHERE t.id=${id}::uuid AND i.type::text='SUPPORT'`);
    if (!image || image.sizeBytes < 1 || image.sizeBytes > this.config.env.IMAGE_MAX_BYTES) throw new NotFoundException();
    const bytes = await this.storage.readFirstBytes(image.storageKey, Number(image.sizeBytes));
    return new StreamableFile(bytes, { type: 'application/octet-stream' });
  }

  private async lock(tx: Tx, id: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id.toLowerCase()}))`;
    const [ticket] = await tx.$queryRaw<{ status: string }[]>`
      SELECT status FROM "SupportRequest" WHERE id=${id}::uuid`;
    if (!ticket) throw new NotFoundException();
    return ticket;
  }

  private async audit(tx: Tx, req: AdminRequest, action: string, id: string) {
    await tx.$executeRaw`INSERT INTO "AdminAuditLog" (id,"actorUserId",action,"targetType","targetId",outcome)
      VALUES (${newId()}::uuid,${req.admin!.userId}::uuid,${action},'SupportRequest',${id},'SUCCESS')`;
    return { id };
  }

  @Post(':id/messages')
  @RequireAdminPermission('support:view','support:reply')
  message(@Req() req: AdminRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: Reply) {
    if (!input.body.trim()) throw new BadRequestException();
    return this.store.support(req, async tx => {
      const ticket = await this.lock(tx, id);
      if (!input.internal && ['CLOSED','RESOLVED'].includes(ticket.status)) throw new BadRequestException();
      await tx.$executeRaw`INSERT INTO "SupportMessage" (id,"requestId","authorUserId",body,internal)
        VALUES (${newId()}::uuid,${id}::uuid,${req.admin!.userId}::uuid,${input.body.trim()},${input.internal})`;
      return this.audit(tx, req, input.internal ? 'support.note' : 'support.reply', id);
    });
  }

  @Patch(':id/status')
  @RequireAdminPermission('support:view','support:resolve')
  status(@Req() req: AdminRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: Status) {
    return this.store.support(req, async tx => {
      await this.lock(tx, id);
      const n = await tx.$executeRaw`UPDATE "SupportRequest" SET status=${input.status},"updatedAt"=now()
        WHERE id=${id}::uuid`;
      if (!n) throw new NotFoundException();
      return this.audit(tx, req, 'support.status.' + input.status, id);
    });
  }

  @Put(':id/assignment')
  @RequireAdminPermission('support:view','support:assign')
  assign(@Req() req: AdminRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: Assignment) {
    return this.store.support(req, async tx => {
      await this.lock(tx, id);
      const written = await tx.$executeRaw`INSERT INTO "SupportAssignment" ("requestId","staffUserId")
        SELECT ${id}::uuid, a."userId" FROM "AdminStaff" a JOIN "User" u ON u.id=a."userId"
        WHERE a."userId"=${input.staffUserId}::uuid AND a.status='ACTIVE' AND NOT a."mfaRequired"
          AND u."deletedAt" IS NULL AND u."emailVerifiedAt" IS NOT NULL
          AND EXISTS (SELECT FROM "AdminStaffRole" sr JOIN "AdminRolePermission" rp ON rp."roleId"=sr."roleId"
            WHERE sr."staffUserId"=a."userId" AND sr."revokedAt" IS NULL AND rp.permission='support:view')
        ON CONFLICT ("requestId") DO UPDATE SET "staffUserId"=EXCLUDED."staffUserId"`;
      if (!written) throw new BadRequestException();
      return this.audit(tx, req, 'support.assign', id);
    });
  }
}
