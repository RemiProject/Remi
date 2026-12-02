import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { LOCALE_COOKIE, SIDEBAR_COOKIE, THEME_COOKIE, LOCALES, SIDEBAR_STATES, THEMES } from '@/lib/prefs';

/** Non-sensitive staff interface preferences. Strictly validated; anything else is rejected. */
const preferenceSchema = z
  .object({
    locale: z.enum(LOCALES).optional(),
    theme: z.enum(THEMES).optional(),
    sidebar: z.enum(SIDEBAR_STATES).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'At least one preference is required.');

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function POST(request: NextRequest) {
  // Cross-site pages cannot send JSON without a preflight, which this origin does not grant.
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ error: 'JSON_REQUIRED' }, { status: 400 });
  }
  const parsed = preferenceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_PREFERENCE' }, { status: 400 });

  const jar = await cookies();
  const base = { path: '/', sameSite: 'lax' as const, maxAge: ONE_YEAR, httpOnly: false };
  if (parsed.data.locale) jar.set(LOCALE_COOKIE, parsed.data.locale, base);
  if (parsed.data.theme) jar.set(THEME_COOKIE, parsed.data.theme, base);
  if (parsed.data.sidebar) jar.set(SIDEBAR_COOKIE, parsed.data.sidebar, base);
  return new NextResponse(null, { status: 204 });
}
