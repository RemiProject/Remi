export function authErrorKey(error: unknown): string {
  const e = error as { code?: string; codes?: string[]; status?: number } | null;
  const codes = e?.codes ?? [e?.code];
  if (codes.includes('USERNAME_TAKEN')) return 'usernameTaken';
  if (codes.includes('INVALID_USERNAME')) return 'usernameInvalid';
  if (codes.includes('INVALID_PHONE')) return 'phoneInvalid';
  if (codes.includes('WEAK_PASSWORD')) return 'passwordSignup';
  if (codes.includes('INVALID_OR_EXPIRED_TOKEN')) return 'resetExpired';
  if (codes.includes('EMAIL_NOT_VERIFIED')) return 'verifyFirst';
  if (codes.includes('INVALID_CREDENTIALS')) return 'credentials';
  if (codes.includes('INVALID_PASSWORD')) return 'deletePassword';
  if (codes.includes('INVALID_GOOGLE_CHALLENGE')) return 'deleteGoogleRestart';
  if (codes.includes('EMAIL_ALREADY_REGISTERED')) return 'alreadyRegistered';
  if (codes.includes('INVALID_TIMEZONE')) return 'timezoneInvalid';
  if (codes.includes('REFERENCE_NOT_FOUND')) return 'referencesError';
  if (codes.includes('TOO_MANY_REQUESTS') || e?.status === 429) return 'rateLimit';
  if (codes.includes('STORAGE')) return 'storageError';
  if (codes.includes('BAD_REQUEST')) return 'validationError';
  if (e?.status !== undefined && e.status >= 500) return 'serverError';
  return 'connectionError';
}
export function isEmailNotVerifiedError(error: unknown) {
  const e = error as { code?: string; codes?: string[] } | null;
  return (e?.codes ?? [e?.code]).includes('EMAIL_NOT_VERIFIED');
}
export function isSignedOutError(error: unknown) {
  const e = error as { code?: string; codes?: string[]; status?: number } | null;
  return e?.code === 'NO_SESSION' || e?.codes?.some(c => ['INVALID_REFRESH_TOKEN', 'UNAUTHENTICATED'].includes(c)) || e?.status === 401;
}
/** Deletion errors: an older server that does not know the Google deletion operation rejects the document itself. */
export function deletionErrorKey(error: unknown): string {
  const e = error as { codes?: string[] } | null;
  if (e?.codes?.includes('GRAPHQL_VALIDATION_FAILED')) return 'deleteGoogleUnavailable';
  // The Google proof failed verification or was already consumed: a new challenge and a fresh token are needed.
  if (e?.codes?.some(code => code === 'INVALID_GOOGLE_CREDENTIAL' || code === 'GOOGLE_CREDENTIAL_USED')) return 'deleteGoogleRestart';
  if (error instanceof Error && error.message === 'Google sign-in unavailable') return 'deleteGoogleUnavailable';
  return authErrorKey(error);
}
