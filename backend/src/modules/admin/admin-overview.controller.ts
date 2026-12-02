import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { performance } from 'node:perf_hooks';
import { PrismaService } from '@/platform/db/prisma.service.js';
import { AdminRepository } from './admin.repository.js';
import { AdminSessionGuard, type AdminRequest } from './admin-session.guard.js';
import { AdminPermissionGuard, RequireAdminPermission } from './require-admin-permission.js';

/** One section per capability. A section the caller may not see is reported as unavailable, never guessed. */
export interface OverviewSection<T> {
  available: boolean;
  value?: T;
  reason?: 'NOT_PERMITTED' | 'NOT_MEASURED';
}

@Controller('admin/api/overview')
@UseGuards(AdminSessionGuard, AdminPermissionGuard)
export class AdminOverviewController {
  constructor(private readonly repo: AdminRepository, private readonly prisma: PrismaService) {}

  @Get()
  @RequireAdminPermission('overview:view')
  async overview(@Req() req: AdminRequest) {
    const perms = req.admin!.permissions;
    const can = (p: string) => perms.has(p);
    const section = async <T>(allowed: boolean, load: () => Promise<T>): Promise<OverviewSection<T>> =>
      allowed ? { available: true, value: await load() } : { available: false, reason: 'NOT_PERMITTED' };

    const customers = await section(can('customers:view') || can('analytics:view'), async () => ({
      totalAccounts: await this.repo.countCustomers(),
      households: await this.repo.countHouseholds(),
    }));

    const staff = await section(can('team:view'), async () => ({ activeStaff: await this.repo.countActiveStaff() }));

    const health = await section(can('health:view'), async () => {
      const started = performance.now();
      await this.prisma.$queryRaw`SELECT 1`;
      return { database: 'ok', databaseLatencyMs: Math.round(performance.now() - started) };
    });

    const recentActivity = await section(can('audit:view'), async () =>
      (await this.repo.listAudit(10)).map((row) => ({
        id: row.id,
        occurredAt: row.occurredAt.toISOString(),
        action: row.action,
        outcome: row.outcome,
        actorUserId: row.actorUserId,
      })),
    );

    // Support, issue and device metrics have no measured backend source in this phase.
    const notMeasured: OverviewSection<never> = { available: false, reason: 'NOT_MEASURED' };

    return {
      generatedAt: new Date().toISOString(),
      sections: { customers, staff, health, recentActivity, supportQueue: notMeasured, devices: notMeasured },
    };
  }
}
