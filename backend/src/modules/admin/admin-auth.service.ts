import { Inject, Injectable, UnauthorizedException, type OnModuleInit } from '@nestjs/common';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { normalizeEmail } from '@/shared/normalize-email.js';
import { PASSWORD_HASHER, type PasswordHasherPort } from '@/modules/identity/domain/ports/password-hasher.port.js';
import { AdminAuditService } from './admin-audit.service.js';
import { AdminRepository } from './admin.repository.js';
import { hashToken, newOpaqueToken } from './admin.tokens.js';

export interface AdminLoginResult {
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
  staff: { userId: string; name: string; roleKeys: string[]; permissions: string[] };
}

/** One error for every failure: unknown email, wrong password, non-staff, suspended, unverified, MFA-blocked. */
export const INVALID_ADMIN_CREDENTIALS = 'Invalid credentials';

@Injectable()
export class AdminAuthService implements OnModuleInit {
  private dummyHash = '';

  constructor(
    private readonly config: AppConfigService,
    private readonly repo: AdminRepository,
    private readonly audit: AdminAuditService,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
  ) {}

  async onModuleInit(): Promise<void> {
    // Computed once so unknown-account logins cost the same Argon2 work as known ones.
    this.dummyHash = await this.hasher.hash(newOpaqueToken());
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.repo.revokeSession(sessionId);
  }

  async login(args: { email: string; password: string; userAgent: string | null; requestId: string | null }): Promise<AdminLoginResult> {
    const email = normalizeEmail(args.email);
    const candidate = email.length > 0 && email.length <= 254 ? await this.repo.findLoginCandidate(email) : null;
    const passwordOk = await this.hasher.verify(candidate?.passwordHash ?? this.dummyHash, args.password);

    const denial = !candidate
      ? 'unknown_account'
      : !candidate.passwordHash || !passwordOk
        ? 'invalid_password'
        : !candidate.emailVerifiedAt
          ? 'email_unverified'
          : candidate.staffStatus !== 'ACTIVE'
            ? candidate.staffStatus === 'SUSPENDED' ? 'staff_suspended' : 'not_staff'
            : candidate.mfaRequired
              ? 'mfa_not_enrolled'
              : null;

    const authz = denial || !candidate ? null : await this.repo.loadAuthorization(candidate.userId);
    const finalDenial = denial ?? (authz && authz.roleKeys.length === 0 ? 'no_active_roles' : null);

    if (finalDenial || !candidate || !authz) {
      await this.audit.record({
        actorUserId: null,
        action: 'auth.login',
        targetType: candidate ? 'User' : null,
        targetId: candidate?.userId ?? null,
        outcome: 'DENIED',
        requestId: args.requestId,
        summary: { reason: finalDenial ?? 'unknown_account' },
      });
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: INVALID_ADMIN_CREDENTIALS });
    }

    const sessionToken = newOpaqueToken();
    const csrfToken = newOpaqueToken();
    const ttl = this.config.env.ADMIN_SESSION_TTL_MIN;
    await this.repo.insertSession({
      userId: candidate.userId,
      tokenHash: hashToken(sessionToken),
      csrfTokenHash: hashToken(csrfToken),
      ttlMinutes: ttl,
      userAgent: args.userAgent ? args.userAgent.slice(0, 256) : null,
    });
    await this.audit.record({
      actorUserId: candidate.userId,
      action: 'auth.login',
      targetType: 'User',
      targetId: candidate.userId,
      outcome: 'SUCCESS',
      requestId: args.requestId,
      summary: { roles: authz.roleKeys },
    });

    return {
      sessionToken,
      csrfToken,
      expiresAt: new Date(Date.now() + ttl * 60_000),
      staff: { userId: candidate.userId, name: candidate.name, roleKeys: authz.roleKeys, permissions: authz.permissions },
    };
  }
}
