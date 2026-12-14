export interface VerifiedGoogleIdentity {
  subject: string;
  email: string;
  name: string | null;
  givenName?: string;
  familyName?: string;
  expiresAt: Date;
  authoritativeEmail: boolean;
}

export interface GoogleIdTokenVerifierPort {
  verify(idToken: string, expectedNonce?: string): Promise<VerifiedGoogleIdentity>;
}

export const GOOGLE_ID_TOKEN_VERIFIER = Symbol('GOOGLE_ID_TOKEN_VERIFIER');
