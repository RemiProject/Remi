import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { AdminRepository } from './admin.repository.js';
import { ADMIN_CSRF_HEADER, ADMIN_SESSION_COOKIE, ADMIN_UNSAFE_METHODS, type AdminPermission } from './admin.constants.js';
import { hashToken, parseCookieHeader, tokenMatchesHash } from './admin.tokens.js';

export interface AdminPrincipal {
  userId: string;
  sessionId: string;
  name: string;
  roleKeys: string[];
  permissions: ReadonlySet<string>;
}

export type AdminRequest = Request & { admin?: AdminPrincipal };

/**
 * Authenticates an administrative request from its HTTP-only session cookie, enforces the CSRF header on
 * state-changing methods, and loads permissions from the database on every request so that role
 * revocation and suspension take effect immediately.
 */
@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(private readonly repo: AdminRepository, private readonly config: AppConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const token = parseCookieHeader(req.headers.cookie)[ADMIN_SESSION_COOKIE];
    if (!token) throw new UnauthorizedException({ code: 'SESSION_REQUIRED' });

    const session = await this.repo.findActiveSession(hashToken(token), this.config.env.ADMIN_SESSION_IDLE_MIN);
    if (!session || session.staffStatus !== 'ACTIVE' || !session.userActive) {
      throw new UnauthorizedException({ code: 'SESSION_INVALID' });
    }

    if ((ADMIN_UNSAFE_METHODS as readonly string[]).includes(req.method)) {
      const presented = req.headers[ADMIN_CSRF_HEADER];
      if (typeof presented !== 'string' || !tokenMatchesHash(session.csrfTokenHash, presented)) {
        throw new ForbiddenException({ code: 'CSRF_INVALID' });
      }
    }

    const authz = await this.repo.loadAuthorization(session.userId);
    await this.repo.touchSession(session.sessionId);
    req.admin = {
      userId: session.userId,
      sessionId: session.sessionId,
      name: session.name,
      roleKeys: authz.roleKeys,
      permissions: new Set<AdminPermission | string>(authz.permissions),
    };
    return true;
  }
}
