import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { LOCALE_COOKIE, THEME_COOKIE, directionFor, parseLocale, parseTheme } from '@/lib/prefs';
import './globals.css';

export const metadata: Metadata = {
  title: 'Remy Control Center',
  description: 'Internal administration for Remy.',
  robots: { index: false, follow: false },
  icons: { icon: '/brand/logo.png' },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);
  return (
    <html lang={locale} dir={directionFor(locale)} data-theme={theme}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
