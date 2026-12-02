import { describe, expect, it } from 'vitest';
import { messagesFor, format } from './index';
import { en } from './en';

/** Every key in English must exist in Arabic, and the reverse, so no screen can silently fall back to the wrong language. */
const keysOf = (value: unknown, prefix = ''): string[] => {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysOf(v, prefix ? `${prefix}.${k}` : k));
};

describe('translations', () => {
  it('Arabic has exactly the same keys as English', () => {
    expect(keysOf(messagesFor('ar')).sort()).toEqual(keysOf(en).sort());
  });

  it('no English value is empty', () => {
    for (const key of keysOf(en)) {
      const value = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], en);
      expect(String(value).trim().length, key).toBeGreaterThan(0);
    }
  });

  it('format fills known placeholders and leaves unknown ones visible', () => {
    expect(format('Welcome, {name}', { name: 'Layla' })).toBe('Welcome, Layla');
    expect(format('Latency: {ms} ms {other}', { ms: 12 })).toBe('Latency: 12 ms {other}');
  });
});
