import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { AdminAuditService } from './admin-audit.service.js';
import { AdminRepository } from './admin.repository.js';
import { AdminSessionGuard, type AdminRequest } from './admin-session.guard.js';
import { AdminPermissionGuard, RequireAdminPermission } from './require-admin-permission.js';

class AuditQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 50;
}

@Controller('admin/api/audit-logs')
@UseGuards(AdminSessionGuard, AdminPermissionGuard)
export class AdminAuditLogsController {
  constructor(private readonly repo: AdminRepository, private readonly audit: AdminAuditService) {}

  @Get()
  @RequireAdminPermission('audit:view')
  async list(@Query() query: AuditQueryDto, @Req() req: AdminRequest) {
    const rows = await this.repo.listAudit(query.limit);
    await this.audit.record({
      actorUserId: req.admin!.userId,
      action: 'audit.view',
      targetType: 'AdminAuditLog',
      targetId: null,
      outcome: 'SUCCESS',
      requestId: (req as AdminRequest & { id?: string }).id ?? null,
      summary: { limit: query.limit, returned: rows.length },
    });
    return {
      items: rows.map((r) => ({
        id: r.id,
        occurredAt: r.occurredAt.toISOString(),
        actorUserId: r.actorUserId,
        action: r.action,
        targetType: r.targetType,
        targetId: r.targetId,
        outcome: r.outcome,
        requestId: r.requestId,
        summary: r.summary,
      })),
    };
  }
}
