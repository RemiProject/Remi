import { describe, expect, it } from 'vitest';
import { issueGoogleLoginChallenge, verifyGoogleLoginChallenge } from '@/modules/identity/domain/services/google-challenge.js';

describe('Google login challenge', () => {
  const now = 1_790_000_000_000;
  const secret = 'test-only-google-challenge-secret';

  it('issues independent challenges with a five-minute lifetime', () => {
    const challenge = issueGoogleLoginChallenge(secret, now);
    expect(issueGoogleLoginChallenge(secret, now)).not.toBe(challenge);
    expect(() => verifyGoogleLoginChallenge(secret, challenge, now + 299_999)).not.toThrow();
    expect(() => verifyGoogleLoginChallenge(secret, challenge, now + 300_000)).toThrow();
  });

  it('rejects tampering, noncanonical encoding, and another signing key', () => {
    const challenge = issueGoogleLoginChallenge(secret, now);
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const alias = challenge.slice(0, -1) + alphabet[alphabet.indexOf(challenge.at(-1)!) + 1];
    for (const invalid of [alias, challenge.replace(/^\d/, '9'), challenge + '.extra']) {
      expect(() => verifyGoogleLoginChallenge(secret, invalid, now)).toThrow();
    }
    expect(() => verifyGoogleLoginChallenge('other-key', challenge, now)).toThrow();
  });
});
