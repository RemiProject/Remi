import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { ConsoleShell } from '@/components/shell/console-shell';
import { messagesFor } from '@/lib/i18n';
import { LOCALE_COOKIE, SIDEBAR_COOKIE, THEME_COOKIE, parseLocale, parseSidebar, parseTheme } from '@/lib/prefs';
import { getStaffProfile } from '@/lib/server/staff';

export const dynamic = 'force-dynamic';

/** Route-level gate: without a valid backend session no console page renders, whatever the URL. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const staff = await getStaffProfile();
  if (!staff) redirect('/login');

  const jar = await cookies();
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  return (
    <ConsoleShell
      staff={staff}
      messages={messagesFor(locale)}
      locale={locale}
      theme={parseTheme(jar.get(THEME_COOKIE)?.value)}
      sidebar={parseSidebar(jar.get(SIDEBAR_COOKIE)?.value)}
    >
      {children}
    </ConsoleShell>
  );
}
