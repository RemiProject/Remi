'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Messages } from '@/lib/i18n';
import { LOCALES, THEMES, type Locale, type Theme } from '@/lib/prefs';

/** Language and theme switchers. Choices persist in cookies, so server rendering picks them up immediately. */
export function PreferencesControls({ locale, theme, messages }: { locale: Locale; theme: Theme; messages: Messages }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  const save = async (body: { locale?: Locale; theme?: Theme }) => {
    setError(false);
    const res = await fetch('/api/preferences', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      setError(true);
      return;
    }
    startTransition(() => router.refresh());
  };

  const themeLabel: Record<Theme, string> = {
    light: messages.shell.themeLight,
    dark: messages.shell.themeDark,
    system: messages.shell.themeSystem,
  };
  const languageLabel: Record<Locale, string> = { en: 'English', ar: 'العربية' };

  return (
    <div className="flex items-center gap-2" aria-busy={pending}>
      <label className="sr-only" htmlFor="ui-locale">
        {messages.shell.language}
      </label>
      <select
        id="ui-locale"
        value={locale}
        onChange={(e) => save({ locale: e.target.value as Locale })}
        className="h-9 rounded-lg border border-border bg-surface px-2 text-sm text-foreground"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {languageLabel[l]}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="ui-theme">
        {messages.shell.theme}
      </label>
      <select
        id="ui-theme"
        value={theme}
        onChange={(e) => save({ theme: e.target.value as Theme })}
        className="h-9 rounded-lg border border-border bg-surface px-2 text-sm text-foreground"
      >
        {THEMES.map((t) => (
          <option key={t} value={t}>
            {themeLabel[t]}
          </option>
        ))}
      </select>
      {error ? (
        <span role="alert" className="text-xs text-danger">
          {messages.shell.signOutFailed}
        </span>
      ) : null}
    </div>
  );
}
