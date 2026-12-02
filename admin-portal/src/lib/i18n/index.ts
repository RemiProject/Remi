import { ar } from './ar';
import { en, type Messages } from './en';
import type { Locale } from '@/lib/prefs';

export type { Messages } from './en';

const dictionaries: Record<Locale, Messages> = { en, ar };

export const messagesFor = (locale: Locale): Messages => dictionaries[locale];

/** Replaces {name}-style placeholders. Unknown placeholders are left visible so gaps are obvious in review. */
export const format = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
