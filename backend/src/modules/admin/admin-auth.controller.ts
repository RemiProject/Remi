import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { AdminAuditService } from './admin-audit.service.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminSessionGuard, type AdminRequest } from './admin-session.guard.js';
import { ADMIN_CSRF_COOKIE, ADMIN_SESSION_COOKIE } from './admin.constants.js';

class AdminLoginDto {
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(256)
  password!: string;
}

/** Real environment variable (not .env): lets the integration run raise the budget without changing the default. */
const LOGIN_LIMIT_PER_MINUTE = (() => {
  const n = Number(process.env.ADMIN_LOGIN_RATE_LIMIT_PER_MIN ?? 5);
  return Number.isInteger(n) && n > 0 ? n : 5;
})();

@Controller('admin/api/auth')
export class AdminAuthController {
  constructor(
    private readonly auth: AdminAuthService,
    private readonly audit: AdminAuditService,
    private readonly config: AppConfigService,
  ) {}

  private cookieOptions(maxAgeMs: number, httpOnly: boolean) {
    return {
      httpOnly,
      sameSite: 'strict' as const,
      secure: this.config.isProduction,
      path: '/',
      maxAge: maxAgeMs,
    };
  }

  /** Brute-force protection: a tight per-client budget on top of the global throttler. */
  @Throttle({ default: { limit: LOGIN_LIMIT_PER_MINUTE, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: AdminLoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    // Requiring JSON means a cross-site HTML form cannot submit a login.
    if (!req.is('application/json')) throw new BadRequestException({ code: 'JSON_REQUIRED' });
    const result = await this.auth.login({
      email: body.email,
      password: body.password,
      userAgent: req.headers['user-agent'] ?? null,
      requestId: (req as Request & { id?: string }).id ?? null,
    });
    const maxAge = result.expiresAt.getTime() - Date.now();
    res.cookie(ADMIN_SESSION_COOKIE, result.sessionToken, this.cookieOptions(maxAge, true));
    res.cookie(ADMIN_CSRF_COOKIE, result.csrfToken, this.cookieOptions(maxAge, false));
    return { staff: result.staff, expiresAt: result.expiresAt.toISOString() };
  }

  @UseGuards(AdminSessionGuard)
  @Get('me')
  me(@Req() req: AdminRequest) {
    const p = req.admin!;
    return { userId: p.userId, name: p.name, roleKeys: p.roleKeys, permissions: [...p.permissions].sort() };
  }

  @UseGuards(AdminSessionGuard)
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: AdminRequest, @Res({ passthrough: true }) res: Response): Promise<void> {
    const p = req.admin!;
    await this.auth.revokeSession(p.sessionId);
    await this.audit.record({
      actorUserId: p.userId,
      action: 'auth.logout',
      targetType: 'AdminSession',
      targetId: p.sessionId,
      outcome: 'SUCCESS',
      requestId: (req as Request & { id?: string }).id ?? null,
      summary: {},
    });
    res.clearCookie(ADMIN_SESSION_COOKIE, { path: '/' });
    res.clearCookie(ADMIN_CSRF_COOKIE, { path: '/' });
  }
}
