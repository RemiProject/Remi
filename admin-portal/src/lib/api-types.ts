/** Response shapes returned by the backend's /admin/api endpoints. Kept in step with the Nest controllers. */
export interface StaffProfile {
  userId: string;
  name: string;
  roleKeys: string[];
  permissions: string[];
}

export interface OverviewSection<T> {
  available: boolean;
  value?: T;
  reason?: 'NOT_PERMITTED' | 'NOT_MEASURED';
}

export interface OverviewPayload {
  generatedAt: string;
  sections: {
    customers: OverviewSection<{ totalAccounts: number; households: number }>;
    staff: OverviewSection<{ activeStaff: number }>;
    health: OverviewSection<{ database: 'ok'; databaseLatencyMs: number }>;
    recentActivity: OverviewSection<Array<{ id: string; occurredAt: string; action: string; outcome: string; actorUserId: string | null }>>;
    supportQueue: OverviewSection<never>;
    devices: OverviewSection<never>;
  };
}

export interface AuditItem {
  id: string;
  occurredAt: string;
  actorUserId: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  outcome: 'SUCCESS' | 'DENIED' | 'FAILURE';
  requestId: string | null;
  summary: Record<string, unknown>;
}
