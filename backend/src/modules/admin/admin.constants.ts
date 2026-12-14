/**
 * Administrative permission vocabulary. Must match the `AdminPermission` seed in
 * prisma/migrations/0038_admin_control_center.sql (enforced by admin-permissions.spec.ts).
 */
export const ADMIN_PERMISSIONS = [
  'overview:view',
  'health:view',
  'customers:view',
  'customers:update',
  'customers:suspend',
  'customers:restore',
  'customers:export',
  'support:view',
  'support:reply',
  'support:assign',
  'support:resolve',
  'issues:view',
  'issues:resolve',
  'suggestions:view',
  'suggestions:resolve',
  'data:view',
  'data:export',
  'content:view',
  'content:create',
  'content:update',
  'content:delete',
  'devices:view',
  'devices:update',
  'analytics:view',
  'analytics:export',
  'team:view',
  'team:assign',
  'team:manage_permissions',
  'roles:manage',
  'audit:view',
  'settings:view',
  'settings:update',
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const ADMIN_SESSION_COOKIE = 'remy_admin_session';
export const ADMIN_CSRF_COOKIE = 'remy_admin_csrf';
export const ADMIN_CSRF_HEADER = 'x-admin-csrf';

/** Methods that change state and therefore require the CSRF header. */
export const ADMIN_UNSAFE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'] as const;
