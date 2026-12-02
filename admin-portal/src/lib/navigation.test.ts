import { describe, expect, it } from 'vitest';
import { NAV_ITEMS, findNavItem, hasPermission, visibleNavItems } from './navigation';

describe('role-aware navigation', () => {
  it('shows only the overview to a viewer', () => {
    expect(visibleNavItems(['overview:view']).map((i) => i.key)).toEqual(['overview']);
  });

  it('shows customer support destinations only with the matching permissions', () => {
    const keys = visibleNavItems(['overview:view', 'customers:view', 'support:view']).map((i) => i.key);
    expect(keys).toEqual(['overview', 'customers', 'support']);
    expect(keys).not.toContain('audit');
  });

  it('deny by default: no permissions means no destinations except none', () => {
    expect(visibleNavItems([])).toEqual([]);
    expect(hasPermission([], 'overview:view')).toBe(false);
  });

  it('every route has a unique key and path, and only overview and audit are live', () => {
    expect(new Set(NAV_ITEMS.map((i) => i.key)).size).toBe(NAV_ITEMS.length);
    expect(new Set(NAV_ITEMS.map((i) => i.path)).size).toBe(NAV_ITEMS.length);
    const live = NAV_ITEMS.filter((i) => i.status === 'live').map((i) => i.key).sort();
    expect(live).toEqual(['audit', 'overview']);
  });

  it('unknown sections resolve to nothing', () => {
    expect(findNavItem('../etc')).toBeUndefined();
    expect(findNavItem('audit')?.permission).toBe('audit:view');
  });
});
