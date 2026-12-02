import { cookies } from 'next/headers';
import { Card, PageHeader } from '@/components/ui';
import { messagesFor } from '@/lib/i18n';
import { LOCALE_COOKIE, parseLocale, type Locale } from '@/lib/prefs';
import { hasPermission } from '@/lib/navigation';
import { getAuditItems, getStaffProfile } from '@/lib/server/staff';
import { ForbiddenPanel } from '../forbidden';
import { AuditTable, type AuditRow } from './audit-table';

export const dynamic = 'force-dynamic';

const formatTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(iso));

export default async function AuditPage() {
  const [staff, jar] = await Promise.all([getStaffProfile(), cookies()]);
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const m = messagesFor(locale);
  if (!staff) return null;
  if (!hasPermission(staff.permissions, 'audit:view')) return <ForbiddenPanel messages={m} />;

  const { ok, items } = await getAuditItems(50);
  const rows: AuditRow[] = items.map((item) => ({
    id: item.id,
    time: formatTime(item.occurredAt, locale),
    action: item.action,
    outcome: item.outcome,
    actor: item.actorUserId ? item.actorUserId.slice(0, 8) : '—',
    target: [item.targetType, item.targetId].filter(Boolean).join(' · ') || '—',
    request: item.requestId ?? '—',
  }));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={m.audit.title} subtitle={m.audit.subtitle} />
      <Card className="p-0">
        {ok ? (
          <AuditTable rows={rows} messages={m} emptyText={m.audit.empty} />
        ) : (
          <p role="alert" className="p-5 text-sm text-danger">
            {m.audit.loadFailed}
          </p>
        )}
      </Card>
    </div>
  );
}
