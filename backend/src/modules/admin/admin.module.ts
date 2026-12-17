import { Module } from '@nestjs/common';
import { Argon2PasswordHasher } from '@/modules/identity/infrastructure/adapters/argon2-password-hasher.js';
import { PASSWORD_HASHER } from '@/modules/identity/domain/ports/password-hasher.port.js';
import { AdminAuditLogsController } from './admin-audit-logs.controller.js';
import { AdminAuditService } from './admin-audit.service.js';
import { AdminStore } from './admin-store.js';
import { AdminSupportController } from './admin-support.controller.js';
import { AdminAuthController } from './admin-auth.controller.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminOverviewController } from './admin-overview.controller.js';
import { AdminSessionGuard } from './admin-session.guard.js';
import { AdminRepository } from './admin.repository.js';
import { AdminPermissionGuard } from './require-admin-permission.js';

/**
 * Administrative access. Deliberately separate from the customer auth endpoints: admin sessions use their own
 * table and cookies, and the customer GraphQL/mobile endpoints never accept them.
 */
@Module({
  controllers: [AdminSupportController, AdminAuthController, AdminOverviewController, AdminAuditLogsController],
  providers: [
    AdminStore,
    AdminRepository,
    AdminAuditService,
    AdminAuthService,
    AdminSessionGuard,
    AdminPermissionGuard,
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
  ],
  exports: [AdminRepository, AdminAuditService],
})
export class AdminModule {}
