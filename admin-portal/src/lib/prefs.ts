export const LOCALES = ['en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];

export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];

export const SIDEBAR_STATES = ['open', 'collapsed'] as const;
export type SidebarState = (typeof SIDEBAR_STATES)[number];

/** Non-sensitive interface preferences only. Stored in cookies so the server can render the right direction and theme. */
export const LOCALE_COOKIE = 'remy_admin_locale';
export const THEME_COOKIE = 'remy_admin_theme';
export const SIDEBAR_COOKIE = 'remy_admin_sidebar';

export const parseLocale = (value: unknown): Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value) ? (value as Locale) : 'en';

export const parseTheme = (value: unknown): Theme =>
  typeof value === 'string' && (THEMES as readonly string[]).includes(value) ? (value as Theme) : 'system';

export const parseSidebar = (value: unknown): SidebarState =>
  typeof value === 'string' && (SIDEBAR_STATES as readonly string[]).includes(value) ? (value as SidebarState) : 'open';

export const directionFor = (locale: Locale): 'ltr' | 'rtl' => (locale === 'ar' ? 'rtl' : 'ltr');
