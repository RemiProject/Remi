import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** 256-bit opaque token. Only its SHA-256 hash is ever stored. */
export const newOpaqueToken = (): string => randomBytes(32).toString('base64url');

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** Compares a presented token with a stored hash in constant time. */
export const tokenMatchesHash = (expectedHash: string, presented: string | undefined): boolean => {
  if (!presented) return false;
  const expected = Buffer.from(expectedHash, 'hex');
  const actual = Buffer.from(hashToken(presented), 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

/** Minimal Cookie header parser (no cookie-parser middleware is installed). */
export const parseCookieHeader = (header: string | undefined): Record<string, string> => {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 1) continue;
    const name = part.slice(0, idx).trim();
    const raw = part.slice(idx + 1).trim();
    try {
      out[name] = decodeURIComponent(raw);
    } catch {
      out[name] = raw;
    }
  }
  return out;
};
