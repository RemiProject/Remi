'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ChevronsLeft, ChevronsRight, Menu, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { StaffProfile } from '@/lib/api-types';
import type { Messages } from '@/lib/i18n';
import { visibleNavItems, type NavKey } from '@/lib/navigation';
import type { Locale, SidebarState, Theme } from '@/lib/prefs';
import { RemyMark, RemyWordmark } from '@/components/brand';
import { AccountMenu } from './account-menu';
import { PreferencesControls } from './preferences-controls';

interface ShellProps {
  staff: StaffProfile;
  messages: Messages;
  locale: Locale;
  theme: Theme;
  sidebar: SidebarState;
  children: ReactNode;
}

const pathToKey = (pathname: string): NavKey | null => {
  if (pathname === '/') return 'overview';
  const first = pathname.split('/')[1];
  return (first as NavKey) || null;
};

export function ConsoleShell({ staff, messages, locale, theme, sidebar, children }: ShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(sidebar === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = visibleNavItems(staff.permissions);
  const activeKey = pathToKey(pathname);
  const activeLabel = activeKey ? messages.nav[activeKey] : messages.app.name;

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    const value: SidebarState = next ? 'collapsed' : 'open';
    void fetch('/api/preferences', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sidebar: value }),
    });
  };

  const nav = (
    <nav aria-label={messages.shell.navigation} className="flex flex-col gap-1">
      {items.map((item) => {
        const active = item.key === activeKey;
        const label = messages.nav[item.key];
        return (
          <Link
            key={item.key}
            href={item.path}
            aria-current={active ? 'page' : undefined}
            title={collapsed ? label : undefined}
            onClick={() => setMobileOpen(false)}
            className={clsx(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
              active
                ? 'bg-accent font-semibold text-accent-foreground'
                : 'text-foreground hover:bg-surface-muted',
              item.status === 'planned' && 'opacity-80',
            )}
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{label}</span>
              {item.status === 'planned' && !collapsed ? (
                <span className="truncate text-[11px] font-normal text-muted">{messages.shell.unavailableBadge}</span>
              ) : null}
            </span>
          </Link>
        );
      })}
    </nav>
  );

  const brandBlock = (
    <div className="flex items-center gap-3 px-3 pb-4 pt-2">
      <RemyMark className="h-9" />
      {collapsed ? null : (
        <div className="min-w-0">
          <RemyWordmark className="h-5" />
          <p className="truncate text-xs font-medium text-muted">{messages.app.name}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        {messages.shell.skipToContent}
      </a>

      {/* Desktop sidebar */}
      <aside
        className={clsx(
          'sticky top-0 hidden h-screen shrink-0 flex-col border-e border-border bg-surface p-3 md:flex',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        {brandBlock}
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-muted"
        >
          {collapsed ? <ChevronsRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" /> : <ChevronsLeft aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />}
          <span>{collapsed ? messages.shell.expand : messages.shell.collapse}</span>
        </button>
      </aside>

      {/* Mobile / tablet navigation drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 md:hidden" role="presentation">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label={messages.shell.closeMenu} onClick={() => setMobileOpen(false)} />
          <div className="relative h-full w-72 max-w-[85%] overflow-y-auto border-e border-border bg-surface p-3 shadow-soft">
            <div className="flex items-center justify-between">
              {brandBlock}
              <button type="button" onClick={() => setMobileOpen(false)} aria-label={messages.shell.closeMenu} className="rounded-lg p-2 text-muted hover:bg-surface-muted">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            {nav}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={messages.shell.openMenu}
            aria-expanded={mobileOpen}
            className="rounded-lg border border-border p-2 text-foreground md:hidden"
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
          <nav aria-label={messages.shell.breadcrumb} className="min-w-0 flex-1">
            <ol className="flex items-center gap-2 text-sm text-muted">
              <li>
                <Link href="/" className="hover:text-foreground">{messages.app.name}</Link>
              </li>
              {activeKey && activeKey !== 'overview' ? (
                <li aria-current="page" className="truncate font-medium text-foreground">
                  <span aria-hidden="true" className="px-1">/</span>
                  {activeLabel}
                </li>
              ) : null}
            </ol>
          </nav>
          <PreferencesControls locale={locale} theme={theme} messages={messages} />
          <AccountMenu staff={staff} messages={messages} />
        </header>

        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
