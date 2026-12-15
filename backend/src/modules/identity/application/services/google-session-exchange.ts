import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import type { Tx } from '@/platform/db/tx-context.js';
import { ResolveRegistrationReferencesQuery } from '@/modules/reference/application/queries/resolve-registration-references/resolve-registration-references.query.js';
import { isSupportedMobile, isValidUsername, normalizeUsername } from '@/modules/identity/domain/services/registration-policy.js';
import { isUniqueViolation } from '@/shared/db-errors.js';
import { PASSWORD_HASHER, type PasswordHasherPort } from '@/modules/identity/domain/ports/password-hasher.port.js';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { GOOGLE_ID_TOKEN_VERIFIER, type GoogleIdTokenVerifierPort } from '@/modules/identity/domain/ports/google-id-token-verifier.port.js';
import { SESSION_REPOSITORY, type SessionRepository } from '@/modules/identity/domain/ports/session.repository.js';
import { TOKEN_SIGNER, type AuthTokens, type TokenSignerPort } from '@/modules/identity/domain/ports/token-signer.port.js';
import { USER_REPOSITORY, type UserRepository } from '@/modules/identity/domain/ports/user.repository.js';
import { issueGoogleLoginChallenge, verifyGoogleLoginChallenge } from '@/modules/identity/domain/services/google-challenge.js';

@Injectable()
export class GoogleSessionExchange {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly config: AppConfigService,
    private readonly queries: QueryBus,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(TOKEN_SIGNER) private readonly signer: TokenSignerPort,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
    @Inject(GOOGLE_ID_TOKEN_VERIFIER) private readonly verifier: GoogleIdTokenVerifierPort,
  ) {}

  async isLinked(userId: string): Promise<boolean> {
    return this.transactions.run(async tx => {
      const rows = await tx.$queryRaw<Array<{ linked: boolean }>>`
        SELECT EXISTS(SELECT 1 FROM "ExternalIdentity" WHERE provider = 'google' AND "userId" = ${userId}::uuid) AS linked
      `;
      return rows[0].linked;
    }, { userId });
  }

  async unlink(userId: string, password: string): Promise<boolean> {
    const user = await this.users.findById(this.transactions.db, userId);
    if (!user?.passwordHash) throw new DomainError('LAST_AUTH_METHOD', 'Add a password before disconnecting Google.', 409);
    if (!password || password.length > 128 || !await this.hasher.verify(user.passwordHash, password)) {
      throw new DomainError('INVALID_CREDENTIALS', 'Confirm your Remi password.', 401);
    }
    return this.transactions.run(async tx => {
      const [current] = await tx.$queryRaw<Array<{ passwordHash: string | null }>>`
        SELECT "passwordHash" FROM "User" WHERE id = ${userId}::uuid AND "deletedAt" IS NULL FOR UPDATE
      `;
      if (current?.passwordHash !== user.passwordHash) throw new DomainError('INVALID_CREDENTIALS', 'Confirm your Remi password.', 401);
      await tx.$executeRaw`DELETE FROM "ExternalIdentity" WHERE provider = 'google' AND "userId" = ${userId}::uuid`;
      return true;
    }, { userId });
  }

  private async verifiedProfile(idToken: string, challenge: string) {
    verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge);
    const digest = createHash('sha256').update(challenge).digest('hex');
    const identity = await this.verifier.verify(idToken, digest);
    if (!identity.authoritativeEmail) throw new DomainError('GOOGLE_EMAIL_PROOF_REQUIRED', 'Use email sign-in.', 400);
    return { identity, digest };
  }

  async profile(idToken: string, challenge: string) {
    const { identity } = await this.verifiedProfile(idToken, challenge);
    // Never accept a caller-supplied email or expose the stored profile.
    const existing = await this.users.findByEmail(this.transactions.db, identity.email);
    const parts = identity.name?.split(/\s+/) ?? [];
    const firstName = (identity.givenName || parts[0] || '').slice(0, 50);
    const lastName = (identity.familyName || parts.slice(1).join(' ')).slice(0, 49);
    const stem = firstName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 18) || 'remi';
    for (let i = 0; i < 5; i++) {
      const username = stem + '_' + newId().slice(-8);
      if (!await this.transactions.db.user.findUnique({ where: { username }, select: { id: true } })) {
        return { email: identity.email, firstName, lastName, username, existing: !!existing };
      }
    }
    throw new DomainError('GOOGLE_PROFILE_UNAVAILABLE', 'Try again.', 503);
  }

  async linkAndLogin(password: string, idToken: string, challenge: string): Promise<AuthTokens> {
    const { identity, digest } = await this.verifiedProfile(idToken, challenge);
    const user = await this.users.findByEmail(this.transactions.db, identity.email);
    if (!password || password.length > 128 || !user?.passwordHash ||
      !await this.hasher.verify(user.passwordHash, password)) {
      throw new DomainError('INVALID_CREDENTIALS', 'Confirm your Remi password.', 401);
    }
    return this.insertLink(user.id, user.passwordHash, identity, digest, async tx => {
      const current = await this.users.findById(tx, user.id);
      if (!current || current.email !== identity.email || (this.config.env.EMAIL_VERIFICATION_REQUIRED && !current.emailVerifiedAt)) {
        throw new DomainError('GOOGLE_LINK_VERIFICATION_REQUIRED', 'Verify your Remi email first.', 403);
      }
      return this.issueSession(tx, user.id);
    });
  }

  async link(userId: string, password: string, idToken: string, challenge: string): Promise<boolean> {
    if (!password || password.length > 128) throw new DomainError('INVALID_CREDENTIALS', 'Confirm your Remi password.', 401);
    verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge, Date.now(), 'link:' + userId);
    const digest = createHash('sha256').update(challenge).digest('hex');
    const user = await this.users.findById(this.transactions.db, userId);
    if (!user?.passwordHash || !await this.hasher.verify(user.passwordHash, password)) {
      throw new DomainError('INVALID_CREDENTIALS', 'Confirm your Remi password.', 401);
    }
    const identity = await this.verifier.verify(idToken, digest);
    return this.insertLink(userId, user.passwordHash, identity, digest, async () => true);
  }

  private async insertLink<T>(userId: string, passwordHash: string, identity: { subject: string; expiresAt: Date },
    digest: string, finish: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await this.transactions.run(async tx => {
        const [current] = await tx.$queryRaw<Array<{ passwordHash: string | null }>>`
          SELECT "passwordHash" FROM "User" WHERE id = ${userId}::uuid AND "deletedAt" IS NULL FOR UPDATE
        `;
        if (current?.passwordHash !== passwordHash) throw new DomainError('INVALID_CREDENTIALS', 'Confirm your Remi password.', 401);
        await tx.$executeRaw`SELECT set_config('app.google_subject', ${identity.subject}, true)`;
        await this.consume(tx, digest, identity.subject, identity.expiresAt);
        await tx.$executeRaw`INSERT INTO "ExternalIdentity" ("provider", "subject", "userId") VALUES ('google', ${identity.subject}, ${userId}::uuid)`;
        return finish(tx);
      }, { userId });
    } catch (error) {
      if (isUniqueViolation(error)) throw new DomainError('GOOGLE_LINK_CONFLICT', 'This Google account cannot be linked.', 409);
      throw error;
    }
  }

  async register(idToken: string, challenge: string, profile: { name: string; username: string; phoneNumber: string; languageCode: string; consent: boolean }): Promise<AuthTokens> {
    verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge);
    const digest = createHash('sha256').update(challenge).digest('hex');
    const identity = await this.verifier.verify(idToken, digest);
    const username = normalizeUsername(profile.username);
    const name = profile.name.trim();
    if (!profile.consent || !name || name.length > 100 || !isValidUsername(username)
      || !isSupportedMobile(profile.phoneNumber) || !['ar', 'en'].includes(profile.languageCode)) {
      throw new DomainError('INVALID_GOOGLE_PROFILE', 'Complete the required profile fields and consent.', 400);
    }
    if (!identity.authoritativeEmail) throw new DomainError('GOOGLE_EMAIL_PROOF_REQUIRED', 'Use email registration for this address.', 400);
    if (await this.users.findByEmail(this.transactions.db, identity.email)) {
      throw new DomainError('GOOGLE_REGISTRATION_CONFLICT', 'Restart Google sign-in.', 409);
    }
    if (await this.transactions.db.user.findUnique({ where: { username }, select: { id: true } })) {
      throw new DomainError('GOOGLE_USERNAME_UNAVAILABLE', 'Choose a different username.', 409);
    }
    const countryCode = profile.phoneNumber.startsWith('+20') ? 'EG' : 'SA';
    const timezone = countryCode === 'EG' ? 'Africa/Cairo' : 'Asia/Riyadh';
    const refs = await this.queries.execute(new ResolveRegistrationReferencesQuery(countryCode, profile.languageCode === 'ar' ? 'ar-EG' : 'en-US', profile.languageCode));
    if (!refs) throw new DomainError('INVALID_GOOGLE_PROFILE', 'Registration references are unavailable.', 400);
    const userId = newId();
    try {
      return await this.transactions.run(async tx => {
        await tx.$executeRaw`SELECT set_config('app.google_subject', ${identity.subject}, true)`;
        await this.consume(tx, digest, identity.subject, identity.expiresAt);
        await this.users.create(tx, {
          id: userId, email: identity.email, username, name, passwordHash: null, phoneNumber: profile.phoneNumber,
          countryId: refs.countryId, localeId: refs.localeId, preferredLanguageId: refs.languageId, timezone,
        });
        await this.users.markEmailVerified(tx, userId);
        await tx.$executeRaw`INSERT INTO "ExternalIdentity" ("provider", "subject", "userId", "consentAt")
          VALUES ('google', ${identity.subject}, ${userId}::uuid, now())`;
        return this.issueSession(tx, userId);
      }, { userId });
    } catch (error) {
      if (isUniqueViolation(error)) throw new DomainError('GOOGLE_REGISTRATION_CONFLICT', 'Sign in to your existing account or choose another username.', 409);
      throw error;
    }
  }

  issueDeletionChallenge(userId: string) {
    const challenge = issueGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, Date.now(), 'delete:' + userId);
    return { challenge, nonce: createHash('sha256').update(challenge).digest('hex') };
  }

  // Verify externally before starting the retryable transaction. Recheck expiry, linkage
  // and replay inside the same transaction that holds the account lock.
  async prepareDeletion(userId: string, challenge: string, idToken: string) {
    const validate = () => verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge, Date.now(), 'delete:' + userId);
    validate();
    const digest = createHash('sha256').update(challenge).digest('hex');
    const identity = await this.verifier.verify(idToken, digest);
    return async (tx: Tx) => {
      validate();
      await tx.$executeRaw`SELECT set_config('app.google_subject', ${identity.subject}, true)`;
      const [match] = await tx.$queryRaw<{id: string}[]>`
        SELECT "userId" AS id FROM "ExternalIdentity"
        WHERE provider='google' AND subject=${identity.subject} AND "userId"=${userId}::uuid`;
      if (!match) throw new DomainError('INVALID_CREDENTIALS', 'Confirm your linked account.', 403);
      await this.consume(tx, digest, identity.subject, identity.expiresAt);
    };
  }

  issueExportChallenge(userId: string) {
    const challenge = issueGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, Date.now(), 'export:' + userId);
    return {challenge, nonce:createHash('sha256').update(challenge).digest('hex')};
  }

  async verifyExport(userId:string, challenge:string, idToken:string) {
    verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge, Date.now(), 'export:' + userId);
    const digest=createHash('sha256').update(challenge).digest('hex');
    const identity=await this.verifier.verify(idToken,digest);
    await this.transactions.run(async tx=>{
      await tx.$executeRaw`SELECT set_config('app.google_subject', ${identity.subject}, true)`;
      const [match]=await tx.$queryRaw<{id:string}[]>`
        SELECT "userId" AS id FROM "ExternalIdentity"
        WHERE provider='google' AND subject=${identity.subject} AND "userId"=${userId}::uuid`;
      if (!match) throw new DomainError('INVALID_CREDENTIALS','Confirm your linked account.',403);
      await this.consume(tx,digest,identity.subject,identity.expiresAt);
    },{userId});
  }

  issueLoginChallenge(linkUserId?: string): { challenge: string; nonce: string } {
    const challenge = issueGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, Date.now(), linkUserId ? 'link:' + linkUserId : 'login');
    return { challenge, nonce: createHash('sha256').update(challenge).digest('hex') };
  }

  async login(idToken: string, challenge: string): Promise<AuthTokens> {
    verifyGoogleLoginChallenge(this.config.env.JWT_ACCESS_SECRET, challenge);
    const digest = createHash('sha256').update(challenge).digest('hex');
    const identity = await this.verifier.verify(idToken, digest);

    return this.transactions.run(async tx => {
      await tx.$executeRaw`SELECT set_config('app.google_subject', ${identity.subject}, true)`;
      const [link] = await tx.$queryRaw<Array<{ userId: string }>>`
        SELECT "userId" FROM "ExternalIdentity" WHERE provider = 'google' AND subject = ${identity.subject}
      `;
      if (!link) throw new DomainError('GOOGLE_ACCOUNT_NOT_LINKED', 'This Google account is not linked to Remi.', 401);
      await tx.$executeRaw`SELECT set_config('app.user_id', ${link.userId}, true)`;
      // Serialize against account unlink and deletion, then recheck the link.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${link.userId}::uuid FOR UPDATE`;
      const [currentLink] = await tx.$queryRaw<Array<{ userId: string }>>`
        SELECT "userId" FROM "ExternalIdentity" WHERE provider = 'google' AND subject = ${identity.subject}
      `;
      if (currentLink?.userId !== link.userId) throw new DomainError('GOOGLE_ACCOUNT_NOT_LINKED', 'This Google account is not linked to Remi.', 401);
      const user = await this.users.findById(tx, link.userId);
      if (!user || (this.config.env.EMAIL_VERIFICATION_REQUIRED && !user.emailVerifiedAt)) {
        throw new DomainError('INVALID_GOOGLE_CREDENTIAL', 'Google sign-in could not be verified.', 401);
      }
      await this.consume(tx, digest, identity.subject, identity.expiresAt);
      return this.issueSession(tx, user.id);
    });
  }

  private async consume(tx: Tx, digest: string, subject: string, expiresAt: Date) {
      const consumed = await tx.$executeRaw`
        INSERT INTO "GoogleTokenExchange" ("digest", "subject", "expiresAt")
        SELECT ${digest}, ${subject}, ${expiresAt}
        WHERE ${expiresAt} > now()
        ON CONFLICT DO NOTHING
      `;
      if (consumed !== 1) throw new DomainError('GOOGLE_CREDENTIAL_USED', 'Start Google sign-in again.', 401);
      await tx.$executeRaw`DELETE FROM "GoogleTokenExchange" WHERE "expiresAt" <= now()`;
  }

  private async issueSession(tx: Tx, userId: string): Promise<AuthTokens> {
      const refresh = this.signer.createRefreshToken();
      const sessionId = newId();
      const expiresAt = new Date(Date.now() + this.config.env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
      await this.users.touchLogin(tx, userId);
      await this.sessions.insert(tx, { id: sessionId, userId, familyId: newId(), refreshTokenHash: refresh.hash, expiresAt, userAgent: null });
      const access = await this.signer.issueAccess(userId, sessionId);
      return { accessToken: access.accessToken, refreshToken: refresh.raw, expiresInSeconds: access.expiresInSeconds };
  }
}
