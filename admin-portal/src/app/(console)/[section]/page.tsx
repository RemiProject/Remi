import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { Card, PageHeader } from '@/components/ui';
import { messagesFor } from '@/lib/i18n';
import { LOCALE_COOKIE, parseLocale } from '@/lib/prefs';
import { findNavItem, hasPermission } from '@/lib/navigation';
import { getStaffProfile } from '@/lib/server/staff';
import { ForbiddenPanel } from '../forbidden';

export const dynamic = 'force-dynamic';

/**
 * Destinations planned for later phases. Each is gated by its permission (deny by default) and, once permitted,
 * shows an explicit "not yet available" state. No placeholder data is rendered.
 */
export default async function PlannedSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = findNavItem(section);
  if (!item || item.status === 'live') notFound();

  const [staff, jar] = await Promise.all([getStaffProfile(), cookies()]);
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const m = messagesFor(locale);
  if (!staff) return null;
  if (!hasPermission(staff.permissions, item.permission)) return <ForbiddenPanel messages={m} />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={m.nav[item.key]} />
      <Card>
        <p className="text-sm font-semibold text-foreground">{m.module.plannedTitle}</p>
        <p className="mt-2 text-sm text-muted">{m.module.plannedBody}</p>
      </Card>
    </div>
  );
}
