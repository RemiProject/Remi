import type { ImageSource } from 'expo-image';

/**
 * Team data configuration for the "Meet the team" screen.
 *
 * To add a team member:
 * 1. Add their photo to `assets/team/` (e.g. `assets/team/first-last.jpg`).
 * 2. Add an entry below with a stable `id`, localized `name` and `role`,
 *    an optional `photo` (require the asset), and optional `links`.
 * 3. If no photo is available, the app displays an initials avatar.
 * 4. Social links are only shown when valid URLs are provided.
 *
 * Configuration file: mobile-app/src/data/team.ts
 */

export type LocalizedText = { en: string; ar?: string };

export type TeamMember = {
  /** Stable identifier — use kebab-case of the person's name. */
  id: string;
  /** Full name in each supported language. */
  name: LocalizedText;
  /** Project role in each supported language. */
  role: LocalizedText;
  /** Explicit stable ordering; lower values appear first. */
  order: number;
  /** Bundled photo asset. When absent, an initials avatar is rendered. */
  photo?: ImageSource;
  /** Short professional description (1–2 sentences). */
  description?: LocalizedText;
  /** Optional detail-sheet content describing the member's verified project work. */
  contributions?: LocalizedText;
  /** Professional links — only shown when a valid URL is provided. */
  links?: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
};

/*
 * ─── Team members ─────────────────────────────────────────────────
 * Add only approved, public team details here.
 * Do not invent names, roles, photos, or social links.
 *
 * Example entry (uncomment and fill with real data):
 *
 * {
 *   id: 'first-last',
 *   order: 1,
 *   name: { en: 'First Last', ar: 'الاسم الكامل' },
 *   role: { en: 'Role', ar: 'الدور' },
 *   photo: require('../../assets/team/first-last.jpg'),
 *   description: {
 *     en: 'Short description of contributions.',
 *     ar: 'وصف قصير للمساهمات.',
 *   },
 *   links: {
 *     linkedin: 'https://linkedin.com/in/username',
 *     github: 'https://github.com/username',
 *   },
 * },
 */
export const teamMembers: readonly TeamMember[] = [
  { id: 'kareem-ahmed', order: 1, name: { en: 'Kareem Ahmed' }, role: { en: 'Web & Mobile Development', ar: 'تطوير الويب وتطبيقات الهاتف' }, links: {} },
  { id: 'youssef-abdullah', order: 2, name: { en: 'Youssef Abdullah' }, role: { en: 'AI & Hardware', ar: 'الذكاء الاصطناعي والأجهزة' }, links: {} },
  { id: 'youssef-ali', order: 3, name: { en: 'Youssef Ali' }, role: { en: 'Backend Development', ar: 'تطوير الأنظمة الخلفية' }, links: {} },
  { id: 'yahya-mohamed', order: 4, name: { en: 'Yahya Mohamed' }, role: { en: 'Data Analysis', ar: 'تحليل البيانات' }, links: {} },
  { id: 'mohamed-mahmoud', order: 5, name: { en: 'Mohamed Mahmoud' }, role: { en: 'Cloud Engineering', ar: 'هندسة الحوسبة السحابية' }, links: {} },
  { id: 'hossam-emad', order: 6, name: { en: 'Hossam Emad' }, role: { en: 'Backend & Mobile Development', ar: 'تطوير الأنظمة الخلفية وتطبيقات الهاتف' }, links: {} },
];

export function validProfessionalProfile(platform: 'linkedin' | 'github', value?: string): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const parts = url.pathname.split('/').filter(Boolean);
    return platform === 'linkedin'
      ? host === 'linkedin.com' && parts[0] === 'in' && parts.length >= 2
      : host === 'github.com' && parts.length === 1;
  } catch { return false; }
}

/*
 * ─── Project supervisors ──────────────────────────────────────────
 * Shown in a separate section below team members.
 * Hidden entirely when the array is empty.
 */
export const projectSupervisors: readonly TeamMember[] = [];
