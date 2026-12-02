import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ADMIN_PERMISSIONS } from './admin.constants.js';
import { hashToken, newOpaqueToken, parseCookieHeader, tokenMatchesHash } from './admin.tokens.js';
import { sanitizeAuditSummary } from './admin-audit.service.js';

describe('admin tokens', () => {
  it('generates unique high-entropy opaque tokens', () => {
    const a = newOpaqueToken();
    const b = newOpaqueToken();
    expect(a).not.toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
  });

  it('matches only the exact token that was hashed', () => {
    const token = newOpaqueToken();
    const stored = hashToken(token);
    expect(tokenMatchesHash(stored, token)).toBe(true);
    expect(tokenMatchesHash(stored, `${token}x`)).toBe(false);
    expect(tokenMatchesHash(stored, undefined)).toBe(false);
    expect(tokenMatchesHash(stored, '')).toBe(false);
  });

  it('never stores the raw token: the hash differs from the token', () => {
    const token = newOpaqueToken();
    expect(hashToken(token)).not.toContain(token);
    expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('parses cookie headers, including encoded values and malformed pairs', () => {
    const parsed = parseCookieHeader('a=1; remy_admin_session=abc%2Bdef; ; =bad; flag');
    expect(parsed.a).toBe('1');
    expect(parsed.remy_admin_session).toBe('abc+def');
    expect(parsed.flag).toBeUndefined();
    expect(parseCookieHeader(undefined)).toEqual({});
  });
});

describe('audit summaries', () => {
  it('drops credential-like and personal keys whatever the caller passes', () => {
    const clean = sanitizeAuditSummary({
      password: 'hunter2',
      sessionToken: 'abc',
      csrfHash: 'def',
      authorization: 'Bearer x',
      email: 'person@example.com',
      mfaCode: '123456',
      reason: 'invalid_password',
      limit: 10,
    });
    expect(clean).toEqual({ reason: 'invalid_password', limit: 10 });
  });

  it('truncates long strings and caps list length', () => {
    const clean = sanitizeAuditSummary({ note: 'x'.repeat(500), roles: Array.from({ length: 80 }, (_, i) => `r${i}`) });
    expect((clean.note as string).length).toBe(200);
    expect((clean.roles as string[]).length).toBe(50);
  });
});

describe('permission vocabulary', () => {
  it('matches the AdminPermission seed in migration 0038 exactly', () => {
    const sql = readFileSync(
      fileURLToPath(new URL('../../../prisma/migrations/0038_admin_control_center.sql', import.meta.url)),
      'utf8',
    );
    const seedBlock = sql.slice(sql.indexOf('INSERT INTO "AdminPermission"'), sql.indexOf('INSERT INTO "AdminRole"'));
    const seeded = [...seedBlock.matchAll(/\('([a-z_]+:[a-z_]+)'/g)].map((m) => m[1]).sort();
    expect(seeded).toEqual([...ADMIN_PERMISSIONS].sort());
    expect(new Set(ADMIN_PERMISSIONS).size).toBe(ADMIN_PERMISSIONS.length);
  });
});
