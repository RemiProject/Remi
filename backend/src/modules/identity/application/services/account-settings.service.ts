import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { DomainError } from '@/shared/domain-error.js';
import { normalizeEmail } from '@/shared/normalize-email.js';
import { isUniqueViolation } from '@/shared/db-errors.js';
import { PASSWORD_HASHER, type PasswordHasherPort } from '@/modules/identity/domain/ports/password-hasher.port.js';
import { SESSION_REPOSITORY, type SessionRepository } from '@/modules/identity/domain/ports/session.repository.js';
import { TOKEN_REPOSITORY, type TokenRepository } from '@/modules/identity/domain/ports/token.repository.js';
import { USER_REPOSITORY, type UserRepository } from '@/modules/identity/domain/ports/user.repository.js';
import { assertStrongPassword, isSupportedMobile } from '@/modules/identity/domain/services/registration-policy.js';
import { EmailVerificationCodeService } from '@/modules/identity/application/services/email-verification-code.service.js';
import { PasswordResetCodeService } from '@/modules/identity/application/services/password-reset-code.service.js';
import { OutboxPublisher } from '@/platform/outbox/outbox.publisher.js';
import { OutboxTopics } from '@/modules/identity/domain/outbox-topics.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';


@Injectable()
export class AccountSettingsService {
  constructor(
    private readonly transactions: TransactionRunner,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
    @Inject(TOKEN_REPOSITORY) private readonly tokens: TokenRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    private readonly resetCodes: PasswordResetCodeService,
    private readonly verification: EmailVerificationCodeService,
    private readonly outbox: OutboxPublisher,
    private readonly config: AppConfigService,
  ) {}

  async hasAccountPassword(userId: string) {
    return !!(await this.users.findById(this.transactions.db, userId))?.passwordHash;
  }

  async updateAccountProfile(userId: string, input: { firstName: string; lastName: string; phoneNumber?: string | null }) {
    const firstName = input.firstName.trim(),
      lastName = input.lastName.trim(),
      phoneNumber = input.phoneNumber?.trim() || null;
    if (!firstName || !lastName || (phoneNumber && !isSupportedMobile(phoneNumber)))
      throw new DomainError('BAD_REQUEST', 'Check name and phone.', 400);
    return this.transactions.run(
      async (tx) => {
        await tx.user.update({
          where: { id: userId, deletedAt: null },
          data: { name: firstName + ' ' + lastName, phoneNumber },
        });
        const user = await this.users.findById(tx, userId);
        if (!user) throw new DomainError('NOT_FOUND', 'User unavailable.', 404);
        return {
          id: userId,
          firstName,
          lastName,
          name: user.name,
          phoneNumber,
          email: user.email,
          emailVerifiedAt: user.emailVerifiedAt,
          timezone: user.timezone,
          languageCode: user.languageCode,
        };
      },
      { userId },
    );
  }

  changePassword(userId: string, input: { currentPassword: string; newPassword: string }) {
    assertStrongPassword(input.newPassword);
    if (input.currentPassword === input.newPassword)
      throw new DomainError('WEAK_PASSWORD', 'Choose a different password.', 400);
    return this.change(userId, input.currentPassword, { password: input.newPassword });
  }

  changeEmail(userId: string, input: { email: string; password: string }) {
    return this.change(userId, input.password, { email: normalizeEmail(input.email) });
  }

  private async change(userId: string, proof: string, change: { password: string } | { email: string }) {
    const user = await this.users.findById(this.transactions.db, userId);
    if (!user?.passwordHash || !(await this.hasher.verify(user.passwordHash, proof)))
      throw new DomainError('INVALID_CREDENTIALS', 'Check the current password.', 401);
    const hash = 'password' in change ? await this.hasher.hash(change.password) : null;
    try {
      return await this.transactions.run(
        async (tx) => {
          const [current] = await tx.$queryRaw<{ passwordHash: string | null; email: string }[]>`
          SELECT "passwordHash",email FROM "User" WHERE id=${userId}::uuid AND "deletedAt" IS NULL FOR UPDATE`;
          if (current?.passwordHash !== user.passwordHash || current.email !== user.email)
            throw new DomainError('STALE_CONTEXT', 'Account changed.', 409);
          await this.tokens.invalidateOpenForUser(tx, userId, 'PASSWORD_RESET');
          await this.resetCodes.invalidateAllWithinTransaction(tx, userId);
          if ('email' in change) {
            if (change.email === user.email) throw new DomainError('BAD_REQUEST', 'Choose a different address.', 400);
            await this.tokens.invalidateOpenForUser(tx, userId, 'EMAIL_VERIFY');
            await this.verification.invalidateWithinTransaction(tx, userId);
            await tx.user.update({ where: { id: userId }, data: { email: change.email, emailVerifiedAt: null } });
            await this.verification.issueWithinTransaction(tx, userId);
          } else if (hash) {
            await this.users.updatePassword(tx, userId, hash);
            await this.sessions.revokeAllForUser(tx, userId);
            const changedAt = new Date().toISOString();
            const from = this.config.env.MAIL_FROM;
            await this.outbox.publish(tx, {
              topic: OutboxTopics.PasswordChanged,
              dedupeKey: userId + ':' + changedAt,
              payload: {
                to: user.email,
                name: user.name,
                lang: user.languageCode,
                changedAt,
                supportEmail: (from && /<(.+)>/.exec(from)?.[1]) || from || 'support@ai-kitchen.local',
              },
            });
          }
          return true;
        },
        { userId },
      );
    } catch (error) {
      if (isUniqueViolation(error)) throw new DomainError('EMAIL_TAKEN', 'Email unavailable.', 409);
      throw error;
    }
  }
}
