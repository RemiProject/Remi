import { describe, expect, it } from 'vitest';
import { directionFor, parseLocale, parseSidebar, parseTheme } from './prefs';

describe('preference parsing', () => {
  it('accepts only known values and falls back to safe defaults', () => {
    expect(parseLocale('ar')).toBe('ar');
    expect(parseLocale('fr')).toBe('en');
    expect(parseLocale(undefined)).toBe('en');
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('<script>')).toBe('system');
    expect(parseSidebar('collapsed')).toBe('collapsed');
    expect(parseSidebar('weird')).toBe('open');
  });

  it('derives direction from the locale', () => {
    expect(directionFor('ar')).toBe('rtl');
    expect(directionFor('en')).toBe('ltr');
  });
});
