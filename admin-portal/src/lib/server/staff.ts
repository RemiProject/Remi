import 'server-only';
import { cache } from 'react';
import type { AuditItem, OverviewPayload, StaffProfile } from '@/lib/api-types';
import { backendGet } from './backend';

/**
 * Permissions come from the backend on every render; the portal never trusts its own copy.
 * cache() de-duplicates the lookup within one request, so layout and page share a single call.
 */
export const getStaffProfile = cache(async (): Promise<StaffProfile | null> => {
  const r = await backendGet<StaffProfile>('/admin/api/auth/me');
  return r.status === 200 && r.data ? r.data : null;
});

export async function getOverview(): Promise<OverviewPayload | null> {
  const r = await backendGet<OverviewPayload>('/admin/api/overview');
  return r.status === 200 && r.data ? r.data : null;
}

export async function getAuditItems(limit = 50): Promise<{ ok: boolean; items: AuditItem[] }> {
  const r = await backendGet<{ items: AuditItem[] }>(`/admin/api/audit-logs?limit=${limit}`);
  return r.status === 200 && r.data ? { ok: true, items: r.data.items } : { ok: false, items: [] };
}
