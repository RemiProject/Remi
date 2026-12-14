import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AdminAuditService } from './admin-audit.service.js';
import type { AdminRequest } from './admin-session.guard.js';
import type { AdminPermission } from './admin.constants.js';

const REQUIRED_PERMISSIONS = 'admin:required-permissions';

/** Every route guarded by AdminSessionGuard must declare what it needs. */
export const RequireAdminPermission = (...permissions: AdminPermission[]) => SetMetadata(REQUIRED_PERMISSIONS, permissions);

/**
 * Deny by default: a route with no declared permission is refused, and every declared permission must be held.
 * Must run after AdminSessionGuard (which populates req.admin).
 */
@Injectable()
export class AdminPermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly audit: AdminAuditService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<AdminPermission[] | undefined>(REQUIRED_PERMISSIONS, [
      context.getHandler(),
      context.getClass(),
    ]);
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const principal = req.admin;
    const granted = !!principal && !!required?.length && required.every((p) => principal.permissions.has(p));
    if (granted) return true;

    await this.audit.record({
      actorUserId: principal?.userId ?? null,
      action: 'permission.denied',
      targetType: 'route',
      targetId: `${req.method} ${req.path}`,
      outcome: 'DENIED',
      requestId: (req as Request & { id?: string }).id ?? null,
      summary: { required: required ?? [] },
    });
    throw new ForbiddenException({ code: 'FORBIDDEN' });
  }
}
