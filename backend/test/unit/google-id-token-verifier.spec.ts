import { describe, expect, it, vi } from 'vitest';
import type { OAuth2Client } from 'google-auth-library';
import { GoogleIdTokenVerifier } from '@/modules/identity/infrastructure/google-id-token-verifier.js';

const audience = 'remi-test.apps.googleusercontent.com';

function verifier(overrides: Record<string, unknown> = {}) {
  const verifyIdToken = vi.fn().mockResolvedValue({
    getPayload: () => ({
      sub: 'google-subject', email: 'Person@example.com', email_verified: true,
      aud: audience, iss: 'https://accounts.google.com', exp: Math.floor(Date.now() / 1000) + 300,
      ...overrides,
    }),
  });
  return { verifyIdToken, subject: new GoogleIdTokenVerifier([audience], { verifyIdToken } as unknown as OAuth2Client) };
}

describe('Google token claim handling with a mocked Google verifier', () => {
  it('passes the audience allowlist to Google’s verifier and returns the stable subject', async () => {
    const { subject, verifyIdToken } = verifier();
    await expect(subject.verify('test-token')).resolves.toMatchObject({ subject: 'google-subject', email: 'person@example.com' });
    expect(verifyIdToken).toHaveBeenCalledWith({ idToken: 'test-token', audience: [audience] });
  });

  it.each([{ sub: '' }, { email_verified: false }, { aud: 'wrong' }, { exp: 1 }, { iss: 'https://example.com' }])(
    'rejects invalid verified claims %j', async claims => {
      await expect(verifier(claims).subject.verify('test-token')).rejects.toMatchObject({ code: 'INVALID_GOOGLE_CREDENTIAL' });
    },
  );

  it('suppresses provider error details', async () => {
    const { subject, verifyIdToken } = verifier();
    verifyIdToken.mockRejectedValueOnce(new Error('sensitive provider details'));
    await expect(subject.verify('test-token')).rejects.toMatchObject({ message: 'Google sign-in could not be verified.' });
  });

  it('requires the signed nonce to match the server challenge', async () => {
    await expect(verifier({ nonce: 'other' }).subject.verify('test-token', 'challenge')).rejects.toMatchObject({ code: 'INVALID_GOOGLE_CREDENTIAL' });
    await expect(verifier({ nonce: 'challenge' }).subject.verify('test-token', 'challenge')).resolves.toMatchObject({ subject: 'google-subject' });
  });
});
