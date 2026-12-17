import { PrivateCleanup } from './application/services/private-cleanup.js';
import { DeleteAccountHandler } from './application/commands/delete-account/delete-account.handler.js';
import { Module } from '@nestjs/common';
import { RequestEmailVerificationCodeHandler } from './application/commands/request-email-verification-code/request-email-verification-code.handler.js';
import { VerifyEmailCodeHandler } from './application/commands/verify-email-code/verify-email-code.handler.js';
import { EmailVerificationCodeService } from './application/services/email-verification-code.service.js';
import { EMAIL_VERIFICATION_CODE_REPOSITORY } from './domain/ports/email-verification-code.repository.js';
import { PasswordResetCodeService } from './application/services/password-reset-code.service.js';
import { PASSWORD_RESET_CODE_REPOSITORY } from './domain/ports/password-reset-code.repository.js';
import { PrismaPasswordResetCodeRepository } from './infrastructure/repositories/prisma-password-reset-code.repository.js';
import { PrismaEmailVerificationCodeRepository } from './infrastructure/repositories/prisma-email-verification-code.repository.js';
import { AcceptInvitationHandler } from './application/commands/accept-invitation/accept-invitation.handler.js';
import { CreateHouseholdHandler } from './application/commands/create-household/create-household.handler.js';
import { InviteMemberHandler } from './application/commands/invite-member/invite-member.handler.js';
import { LeaveHouseholdHandler } from './application/commands/leave-household/leave-household.handler.js';
import { LoginHandler } from './application/commands/login/login.handler.js';
import { IssueDeviceSessionHandler } from './application/commands/issue-device-session/issue-device-session.handler.js';
import { LogoutAllHandler } from './application/commands/logout-all/logout-all.handler.js';
import { LogoutHandler } from './application/commands/logout/logout.handler.js';
import { RefreshAccessTokenHandler } from './application/commands/refresh-access-token/refresh-access-token.handler.js';
import { RegisterHandler } from './application/commands/register/register.handler.js';
import { RemoveMemberHandler } from './application/commands/remove-member/remove-member.handler.js';
import { RequestPasswordResetHandler } from './application/commands/request-password-reset/request-password-reset.handler.js';
import { RequestEmailVerificationHandler } from './application/commands/request-email-verification/request-email-verification.handler.js';
import { TransferOwnershipHandler } from './application/commands/transfer-ownership/transfer-ownership.handler.js';
import { ResetPasswordHandler } from './application/commands/reset-password/reset-password.handler.js';
import { RevokeInvitationHandler } from './application/commands/revoke-invitation/revoke-invitation.handler.js';
import { VerifyEmailHandler } from './application/commands/verify-email/verify-email.handler.js';
import { IdentityAuditEventsHandler } from './application/identity-audit.events-handler.js';
import { GetActiveMembershipHandler } from './application/queries/get-active-membership/get-active-membership.handler.js';
import { IsSessionActiveHandler } from './application/queries/is-session-active/is-session-active.handler.js';
import { GetMeHandler } from './application/queries/get-me/get-me.handler.js';
import { ListHouseholdInvitationsHandler } from './application/queries/list-household-invitations/list-household-invitations.handler.js';
import { ListHouseholdMembersHandler } from './application/queries/list-household-members/list-household-members.handler.js';
import { ListMyHouseholdsHandler } from './application/queries/list-my-households/list-my-households.handler.js';
import { LinkBuilder } from './application/services/link-builder.js';
import { OneTimeTokenService } from './application/services/one-time-token.service.js';
import { HOUSEHOLD_INVITATION_REPOSITORY } from './domain/ports/household-invitation.repository.js';
import { HOUSEHOLD_MEMBER_REPOSITORY } from './domain/ports/household-member.repository.js';
import { HOUSEHOLD_REPOSITORY } from './domain/ports/household.repository.js';
import { PASSWORD_HASHER } from './domain/ports/password-hasher.port.js';
import { SESSION_REPOSITORY } from './domain/ports/session.repository.js';
import { TOKEN_REPOSITORY } from './domain/ports/token.repository.js';
import { TOKEN_SIGNER } from './domain/ports/token-signer.port.js';
import { USER_REPOSITORY } from './domain/ports/user.repository.js';
import { Argon2PasswordHasher } from './infrastructure/adapters/argon2-password-hasher.js';
import { JwtTokenSigner } from './infrastructure/adapters/jwt-token-signer.js';
import { SendHouseholdInvitationEmailHandler } from './infrastructure/handlers/send-household-invitation-email.handler.js';
import { SendPasswordChangedEmailHandler } from './infrastructure/handlers/send-password-changed-email.handler.js';
import { SendPasswordResetEmailHandler } from './infrastructure/handlers/send-password-reset-email.handler.js';
import { PasswordResetLookupHandler } from './infrastructure/handlers/password-reset-lookup.handler.js';
import { EmailVerificationCodeLookupHandler } from './infrastructure/handlers/email-verification-code-lookup.handler.js';
import { ProcessEmailVerificationCodeLookupHandler } from './application/commands/process-email-verification-code-lookup/process-email-verification-code-lookup.handler.js';
import { VerificationEmailService } from './application/services/verification-email.service.js';
import { VerifyPasswordResetCodeHandler } from './application/commands/verify-password-reset-code/verify-password-reset-code.handler.js';
import { ProcessPasswordResetLookupHandler } from './application/commands/process-password-reset-lookup/process-password-reset-lookup.handler.js';
import { SendVerificationEmailHandler } from './infrastructure/handlers/send-verification-email.handler.js';
import { PrismaHouseholdInvitationRepository } from './infrastructure/repositories/prisma-household-invitation.repository.js';
import { PrismaHouseholdMemberRepository } from './infrastructure/repositories/prisma-household-member.repository.js';
import { PrismaHouseholdRepository } from './infrastructure/repositories/prisma-household.repository.js';
import { PrismaSessionRepository } from './infrastructure/repositories/prisma-session.repository.js';
import { PrismaTokenRepository } from './infrastructure/repositories/prisma-token.repository.js';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository.js';
import { AvatarResolver, AvatarUploadController } from './presentation/resolvers/avatar.resolver.js';
import { PersonalExportService } from './application/services/personal-export.service.js';
import { AvatarService } from './application/services/avatar.service.js';
import { AccountSettingsService } from './application/services/account-settings.service.js';
import { AccountSettingsResolver } from './presentation/resolvers/account-settings.resolver.js';
import { AuthResolver } from './presentation/resolvers/auth.resolver.js';
import { GoogleSessionExchange } from './application/services/google-session-exchange.js';
import { GOOGLE_ID_TOKEN_VERIFIER } from './domain/ports/google-id-token-verifier.port.js';
import { GoogleIdTokenVerifier } from './infrastructure/google-id-token-verifier.js';
import { HouseholdResolver } from './presentation/resolvers/household.resolver.js';
import { InvitationResolver } from './presentation/resolvers/invitation.resolver.js';

const CommandHandlers = [
  RequestEmailVerificationCodeHandler,
  ProcessEmailVerificationCodeLookupHandler,
  VerifyEmailCodeHandler,
  RegisterHandler,
  LoginHandler,
  IssueDeviceSessionHandler,
  RefreshAccessTokenHandler,
  LogoutHandler,
  LogoutAllHandler,
  VerifyEmailHandler,
  RequestPasswordResetHandler,
  ProcessPasswordResetLookupHandler,
  VerifyPasswordResetCodeHandler,
  ResetPasswordHandler,
  CreateHouseholdHandler,
  InviteMemberHandler,
  AcceptInvitationHandler,
  RevokeInvitationHandler,
  RemoveMemberHandler,
  LeaveHouseholdHandler,
  TransferOwnershipHandler,
  RequestEmailVerificationHandler,
  DeleteAccountHandler,
];
const QueryHandlers = [
  GetMeHandler,
  ListMyHouseholdsHandler,
  ListHouseholdMembersHandler,
  ListHouseholdInvitationsHandler,
  GetActiveMembershipHandler,
  IsSessionActiveHandler,
];
const EventHandlers = [IdentityAuditEventsHandler];
const OutboxHandlers = [
  SendVerificationEmailHandler,
  SendPasswordResetEmailHandler,
  PasswordResetLookupHandler,
  EmailVerificationCodeLookupHandler,
  SendPasswordChangedEmailHandler,
  SendHouseholdInvitationEmailHandler,
];

@Module({
  controllers: [AvatarUploadController],
  providers: [
    AvatarResolver, AvatarService, PersonalExportService, PrivateCleanup,
    GoogleSessionExchange,
    { provide: GOOGLE_ID_TOKEN_VERIFIER, useFactory: () => new GoogleIdTokenVerifier() },
    ...CommandHandlers,
    ...QueryHandlers,
    ...EventHandlers,
    ...OutboxHandlers,
    OneTimeTokenService,
    EmailVerificationCodeService,
    { provide: EMAIL_VERIFICATION_CODE_REPOSITORY, useClass: PrismaEmailVerificationCodeRepository },
    PasswordResetCodeService,
    VerificationEmailService,
    { provide: PASSWORD_RESET_CODE_REPOSITORY, useClass: PrismaPasswordResetCodeRepository },
    LinkBuilder,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: TOKEN_REPOSITORY, useClass: PrismaTokenRepository },
    { provide: SESSION_REPOSITORY, useClass: PrismaSessionRepository },
    { provide: HOUSEHOLD_REPOSITORY, useClass: PrismaHouseholdRepository },
    { provide: HOUSEHOLD_MEMBER_REPOSITORY, useClass: PrismaHouseholdMemberRepository },
    { provide: HOUSEHOLD_INVITATION_REPOSITORY, useClass: PrismaHouseholdInvitationRepository },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: TOKEN_SIGNER, useClass: JwtTokenSigner },
    AuthResolver, AccountSettingsResolver, AccountSettingsService,
    HouseholdResolver,
    InvitationResolver,
  ],
})
export class IdentityModule {}
