import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { RemyMark, RemyWordmark } from '@/components/brand';
import { messagesFor } from '@/lib/i18n';
import { LOCALE_COOKIE, THEME_COOKIE, parseLocale, parseTheme } from '@/lib/prefs';
import { getStaffProfile } from '@/lib/server/staff';
import { PreferencesControls } from '@/components/shell/preferences-controls';
import { LoginForm } from './login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await getStaffProfile()) redirect('/');

  const jar = await cookies();
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);
  const messages = messagesFor(locale);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-end">
          <PreferencesControls locale={locale} theme={theme} messages={messages} />
        </div>
        <section className="rounded-2xl border border-border bg-surface p-8 shadow-soft">
          <div className="flex flex-col items-center gap-3 text-center">
            <RemyMark className="h-16" />
            <RemyWordmark className="h-7" />
            <div>
              <h1 className="text-xl font-semibold text-foreground">{messages.login.title}</h1>
              <p className="mt-1 text-sm text-muted">{messages.app.name}</p>
            </div>
          </div>
          <div className="mt-7">
            <LoginForm messages={messages} />
          </div>
          <div className="mt-6 space-y-2 border-t border-border pt-5 text-center text-xs text-muted">
            <p>{messages.login.subtitle}</p>
            <p>{messages.login.recovery}</p>
            <p>{messages.login.noRegistration}</p>
          </div>
        </section>
        <p className="mt-6 text-center text-xs text-muted">{messages.app.internal}</p>
      </div>
    </main>
  );
}
