'use client';

import { useState } from 'react';
import type { Messages } from '@/lib/i18n';
import type { StaffProfile } from '@/lib/api-types';

function readCookie(name: string): string | null {
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function AccountMenu({ staff, messages }: { staff: StaffProfile; messages: Messages }) {
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    setFailed(false);
    const csrf = readCookie('remy_admin_csrf');
    try {
      const res = await fetch('/admin/api/auth/logout', {
        method: 'POST',
        headers: { 'x-admin-csrf': csrf ?? '' },
      });
      if (res.status === 204 || res.status === 401) {
        window.location.replace('/login');
        return;
      }
      setFailed(true);
    } catch {
      setFailed(true);
    }
    setSigningOut(false);
  };

  const roleNames = staff.roleKeys.map((key) => messages.roles[key as keyof Messages['roles']] ?? key);

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-foreground hover:bg-surface-muted">
        <span
          aria-hidden="true"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
        >
          {staff.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden max-w-40 truncate sm:inline">{staff.name}</span>
        <span className="sr-only">{messages.shell.account}</span>
      </summary>
      <div className="absolute end-0 z-30 mt-2 w-64 rounded-xl border border-border bg-surface p-3 shadow-soft">
        <p className="text-sm font-medium text-foreground">{staff.name}</p>
        <p className="mt-1 text-xs text-muted">{roleNames.join(', ') || messages.overview.noRoles}</p>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-start text-sm text-foreground hover:bg-surface-muted disabled:opacity-60"
        >
          {signingOut ? messages.shell.signingOut : messages.shell.signOut}
        </button>
        {failed ? (
          <p role="alert" className="mt-2 text-xs text-danger">
            {messages.shell.signOutFailed}
          </p>
        ) : null}
      </div>
    </details>
  );
}
