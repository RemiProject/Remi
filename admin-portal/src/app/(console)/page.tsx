import Link from 'next/link';
import { cookies } from 'next/headers';
import { Activity, ArrowRight, Database, Users } from 'lucide-react';
import { Badge, Card, PageHeader, UnavailableNote } from '@/components/ui';
import type { OverviewSection } from '@/lib/api-types';
import { format, messagesFor, type Messages } from '@/lib/i18n';
import { LOCALE_COOKIE, parseLocale, type Locale } from '@/lib/prefs';
import { NAV_ITEMS, hasPermission } from '@/lib/navigation';
import { getOverview, getStaffProfile } from '@/lib/server/staff';

export const dynamic = 'force-dynamic';

function Unavailable<T>({ section, m }: { section: OverviewSection<T>; m: Messages }) {
  return <UnavailableNote>{section.reason === 'NOT_MEASURED' ? m.overview.notMeasured : m.overview.notPermitted}</UnavailableNote>;
}

const formatTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export default async function OverviewPage() {
  const [staff, overview, jar] = await Promise.all([getStaffProfile(), getOverview(), cookies()]);
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const m = messagesFor(locale);
  if (!staff) return null; // The console layout has already redirected.

  const firstName = staff.name.split(' ')[0] ?? staff.name;
  const roleNames = staff.roleKeys.map((k) => m.roles[k as keyof Messages['roles']] ?? k);
  const shortcuts = NAV_ITEMS.filter((item) => item.key !== 'overview' && hasPermission(staff.permissions, item.permission));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={format(m.overview.welcome, { name: firstName })}
        subtitle={m.overview.welcomeSub}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {roleNames.length ? (
              roleNames.map((r) => (
                <Badge key={r} tone="accent">
                  {r}
                </Badge>
              ))
            ) : (
              <Badge>{m.overview.noRoles}</Badge>
            )}
          </div>
        }
      />

      {!overview ? (
        <Card>
          <p role="alert" className="text-sm text-danger">
            {m.overview.loadFailed}
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Card>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Users aria-hidden="true" className="h-4 w-4 text-primary" />
                {m.overview.customers}
              </div>
              {overview.sections.customers.available && overview.sections.customers.value ? (
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-muted">{m.overview.totalAccounts}</dt>
                    <dd className="mt-1 text-2xl font-semibold tabular-nums">{overview.sections.customers.value.totalAccounts.toLocaleString(locale)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{m.overview.households}</dt>
                    <dd className="mt-1 text-2xl font-semibold tabular-nums">{overview.sections.customers.value.households.toLocaleString(locale)}</dd>
                  </div>
                </dl>
              ) : (
                <Unavailable section={overview.sections.customers} m={m} />
              )}
            </Card>

            <Card>
              <div className="mb-3 text-sm font-semibold text-foreground">{m.overview.staff}</div>
              {overview.sections.staff.available && overview.sections.staff.value ? (
                <div>
                  <p className="text-xs text-muted">{m.overview.activeStaff}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{overview.sections.staff.value.activeStaff.toLocaleString(locale)}</p>
                </div>
              ) : (
                <Unavailable section={overview.sections.staff} m={m} />
              )}
            </Card>

            <Card>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Database aria-hidden="true" className="h-4 w-4 text-primary" />
                {m.overview.health}
              </div>
              {overview.sections.health.available && overview.sections.health.value ? (
                <div className="space-y-2 text-sm">
                  <p className="flex items-center gap-2">
                    <Badge tone="success">{m.overview.databaseOk}</Badge>
                    <span className="text-muted">{m.overview.database}</span>
                  </p>
                  <p className="text-muted">{format(m.overview.latency, { ms: overview.sections.health.value.databaseLatencyMs })}</p>
                </div>
              ) : (
                <Unavailable section={overview.sections.health} m={m} />
              )}
            </Card>

            <Card className="md:col-span-2 xl:col-span-2">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Activity aria-hidden="true" className="h-4 w-4 text-primary" />
                {m.overview.activity}
              </div>
              {overview.sections.recentActivity.available && overview.sections.recentActivity.value ? (
                overview.sections.recentActivity.value.length ? (
                  <ul className="divide-y divide-border">
                    {overview.sections.recentActivity.value.map((row) => (
                      <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                        <span className="font-medium text-foreground">{row.action}</span>
                        <span className="flex items-center gap-2 text-muted">
                          <Badge tone={row.outcome === 'SUCCESS' ? 'success' : 'danger'}>
                            {m.audit.outcomes[row.outcome as keyof typeof m.audit.outcomes] ?? row.outcome}
                          </Badge>
                          <time dateTime={row.occurredAt}>{formatTime(row.occurredAt, locale)}</time>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <UnavailableNote>{m.overview.noActivity}</UnavailableNote>
                )
              ) : (
                <Unavailable section={overview.sections.recentActivity} m={m} />
              )}
            </Card>

            <Card>
              <div className="mb-3 text-sm font-semibold text-foreground">{m.overview.supportQueue}</div>
              <UnavailableNote>{m.overview.notMeasured}</UnavailableNote>
            </Card>

            <Card>
              <div className="mb-3 text-sm font-semibold text-foreground">{m.overview.devices}</div>
              <UnavailableNote>{m.overview.notMeasured}</UnavailableNote>
            </Card>
          </div>

          {shortcuts.length > 0 ? (
          <section className="mt-8" aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading" className="mb-3 text-sm font-semibold text-foreground">
              {m.overview.shortcuts}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {shortcuts.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.path}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground hover:bg-surface-muted"
                  >
                    <span>{m.nav[item.key]}</span>
                    {item.status === 'live' ? (
                      <ArrowRight aria-hidden="true" className="h-4 w-4 text-muted rtl:rotate-180" />
                    ) : (
                      <span className="text-xs text-muted">{m.overview.shortcutSoon}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          ) : null}
        </>
      )}
    </div>
  );
}
