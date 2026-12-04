import { OAuth2Client } from 'google-auth-library';
import { DomainError } from '@/shared/domain-error.js';
import { normalizeEmail } from '@/shared/normalize-email.js';

export interface VerifiedGoogleIdentity {
  subject: string;
  email: string;
  name: string | null;
  expiresAt: Date;
  authoritativeEmail: boolean;
}

/**
 * Verifies Google credentials without accepting identity fields from callers.
 * The exchange layer must separately bind and consume its one-time challenge
 * and must never link on the strength of the returned email.
 */
export class GoogleIdTokenVerifier {
  constructor(
    private readonly audiences: readonly string[],
    private readonly client = new OAuth2Client(),
  ) {}

  async verify(idToken: string, expectedNonce?: string): Promise<VerifiedGoogleIdentity> {
    if (!this.audiences.length) throw new DomainError('GOOGLE_AUTH_UNAVAILABLE', 'Google sign-in is unavailable.', 503);
    const invalid = () => new DomainError('INVALID_GOOGLE_CREDENTIAL', 'Google sign-in could not be verified.', 401);
    if (!idToken || idToken.length > 8192) throw invalid();
    const ticket = await this.client.verifyIdToken({ idToken, audience: [...this.audiences] }).catch(() => { throw invalid(); });
    const payload = ticket.getPayload();
    if (!payload || !['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)
      || !this.audiences.includes(payload.aud) || !Number.isSafeInteger(payload.exp)
      || payload.exp <= Math.floor(Date.now() / 1000) || payload.email_verified !== true
      || !payload.email || !payload.sub || !/^[\x21-\x7E]{1,255}$/.test(payload.sub)
      || (expectedNonce !== undefined && payload.nonce !== expectedNonce)) throw invalid();
    const email = normalizeEmail(payload.email);
    if (!email || email.length > 254 || !email.includes('@')) throw invalid();
    return { subject: payload.sub, email, name: payload.name?.trim() || null, expiresAt: new Date(payload.exp * 1000),
      authoritativeEmail: email.endsWith('@gmail.com') || !!payload.hd };
  }
}
