/**
 * Route registry for the Control Center. Permission strings mirror the backend vocabulary
 * (backend/src/modules/admin/admin.constants.ts). Only "live" routes are operational; everything else
 * is shown as clearly unavailable so no placeholder ever looks like working functionality.
 */
export type NavKey =
  | 'overview'
  | 'customers'
  | 'support'
  | 'issues'
  | 'suggestions'
  | 'data'
  | 'content'
  | 'devices'
  | 'analytics'
  | 'health'
  | 'team'
  | 'audit'
  | 'settings';

export type RouteStatus = 'live' | 'planned';

export interface NavItem {
  key: NavKey;
  path: string;
  /** null = visible to any signed-in staff member (overview only). */
  permission: string | null;
  status: RouteStatus;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', path: '/', permission: 'overview:view', status: 'live' },
  { key: 'customers', path: '/customers', permission: 'customers:view', status: 'planned' },
  { key: 'support', path: '/support', permission: 'support:view', status: 'planned' },
  { key: 'issues', path: '/issues', permission: 'issues:view', status: 'planned' },
  { key: 'suggestions', path: '/suggestions', permission: 'suggestions:view', status: 'planned' },
  { key: 'data', path: '/data', permission: 'data:view', status: 'planned' },
  { key: 'content', path: '/content', permission: 'content:view', status: 'planned' },
  { key: 'devices', path: '/devices', permission: 'devices:view', status: 'planned' },
  { key: 'analytics', path: '/analytics', permission: 'analytics:view', status: 'planned' },
  { key: 'health', path: '/health', permission: 'health:view', status: 'planned' },
  { key: 'team', path: '/team', permission: 'team:view', status: 'planned' },
  { key: 'audit', path: '/audit', permission: 'audit:view', status: 'live' },
  { key: 'settings', path: '/settings', permission: 'settings:view', status: 'planned' },
];

export const hasPermission = (granted: readonly string[], required: string | null): boolean =>
  required === null || granted.includes(required);

/** Only destinations the staff member is permitted to see. */
export const visibleNavItems = (granted: readonly string[]): NavItem[] =>
  NAV_ITEMS.filter((item) => hasPermission(granted, item.permission));

export const findNavItem = (section: string): NavItem | undefined =>
  NAV_ITEMS.find((item) => item.key === section);
