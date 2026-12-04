import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { GoogleIdTokenVerifier } from '@/modules/identity/infrastructure/google-id-token-verifier.js';
import { SESSION_REPOSITORY, type SessionRepository } from '@/modules/identity/domain/ports/session.repository.js';
import { TOKEN_SIGNER, type AuthTokens, type TokenSignerPort } from '@/modules/identity/domain/ports/token-signer.port.js';
import { USER_REPOSITORY, type UserRepository } from '@/modules/identity/domain/ports/user.repository.js';
import { issueGoogleLoginChallenge, verifyGoogleLoginChallenge } from '@/modules/identity/domain/services/google-challenge.js';

@Injectable()
export class GoogleSessionExchange {
  private readonly verifier = new GoogleIdTokenVerifier(
    (process.env.GOOGLE_ID_TOKEN_AUDIENCES ?? '').split(',').map(value => value.trim()).filter(Boolean),
  );

  constructor(
    private readonly transactions: TransactionRunner,
    private readonly config: AppConfigService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(TOKEN_SIGNER) private readonly signer: TokenSignerPort,
  ) {}

  issueLoginChallenge(): { challenge: string; nonce: string } {
    const challenge = issueGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET);
    return { challenge, nonce: createHash('sha256').update(challenge).digest('hex') };
  }

  async login(idToken: string, challenge: string): Promise<AuthTokens> {
    verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge);
    const digest = createHash('sha256').update(challenge).digest('hex');
    const identity = await this.verifier.verify(idToken, digest);
    const refresh = this.signer.createRefreshToken();
    const sessionId = newId();
    const familyId = newId();
    const expiresAt = new Date(Date.now() + this.config.env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);

    return this.transactions.run(async tx => {
      await tx.$executeRaw`SELECT set_config('app.google_subject', ${identity.subject}, true)`;
      const [link] = await tx.$queryRaw<Array<{ userId: string }>>`
        SELECT "userId" FROM "ExternalIdentity" WHERE provider = 'google' AND subject = ${identity.subject}
      `;
      if (!link) throw new DomainError('GOOGLE_ACCOUNT_NOT_LINKED', 'This Google account is not linked to Remi.', 401);
      await tx.$executeRaw`SELECT set_config('app.user_id', ${link.userId}, true)`;
      const user = await this.users.findById(tx, link.userId);
      if (!user || (this.config.env.EMAIL_VERIFICATION_REQUIRED && !user.emailVerifiedAt)) {
        throw new DomainError('INVALID_GOOGLE_CREDENTIAL', 'Google sign-in could not be verified.', 401);
      }
      const consumed = await tx.$executeRaw`
        INSERT INTO "GoogleTokenExchange" ("digest", "subject", "expiresAt")
        SELECT ${digest}, ${identity.subject}, ${identity.expiresAt}
        WHERE ${identity.expiresAt} > now()
        ON CONFLICT DO NOTHING
      `;
      if (consumed !== 1) throw new DomainError('GOOGLE_CREDENTIAL_USED', 'Start Google sign-in again.', 401);
      await tx.$executeRaw`DELETE FROM "GoogleTokenExchange" WHERE "expiresAt" <= now()`;
      await this.users.touchLogin(tx, user.id);
      await this.sessions.insert(tx, { id: sessionId, userId: user.id, familyId, refreshTokenHash: refresh.hash, expiresAt, userAgent: null });
      const access = await this.signer.issueAccess(user.id, sessionId);
      return { accessToken: access.accessToken, refreshToken: refresh.raw, expiresInSeconds: access.expiresInSeconds };
    });
  }
}
