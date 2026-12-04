import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { DomainError } from '@/shared/domain-error.js';

const lifetimeMs = 5 * 60_000;

function sign(secret: string, purpose: string, body: string): Buffer {
  return createHmac('sha256', secret).update(`remi:google:v1:${purpose}:${body}`).digest();
}

export function issueGoogleLoginChallenge(secret: string, now = Date.now(), purpose = 'login'): string {
  const body = `${now + lifetimeMs}.${randomBytes(32).toString('base64url')}`;
  return `${body}.${sign(secret, purpose, body).toString('base64url')}`;
}

export function verifyGoogleLoginChallenge(secret: string, challenge: string, now = Date.now(), purpose = 'login'): void {
  const invalid = () => new DomainError('INVALID_GOOGLE_CHALLENGE', 'Start Google sign-in again.', 401);
  if (!/^\d{13}\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(challenge)) throw invalid();
  const [expiry, random, signature] = challenge.split('.');
  const expiresAt = Number(expiry);
  if (expiresAt <= now || expiresAt > now + lifetimeMs) throw invalid();
  const expected = sign(secret, purpose, `${expiry}.${random}`);
  const decoded = Buffer.from(signature, 'base64url');
  if (decoded.toString('base64url') !== signature || !timingSafeEqual(expected, decoded)) throw invalid();
}
