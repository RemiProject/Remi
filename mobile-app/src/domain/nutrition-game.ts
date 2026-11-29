/**
 * The Nutrition status screen's game layer, built only from what Remi already records (meals and rings), and built to
 * reward showing up and balance, never eating less:
 * - XP: 10 per meal logged and 20 per ring closed (a ring closes on balance, see nutrition-rings).
 * - Level: every 200 XP, with a kitchen title that grows with it.
 * - Quests: three for today and three for this week, each with its progress and the XP it is worth.
 */
import { ringsFor, type Ring } from './nutrition-rings';
import { periodDates, type DayTotals, type Goal } from './nutrition-dashboard';

export const XP_PER_MEAL = 10, XP_PER_RING = 20, XP_PER_LEVEL = 200;
const TITLES: readonly [number, [string, string]][] = [
  [1, ['Kitchen apprentice', 'متدرب المطبخ']], [3, ['Line cook', 'طاهٍ مساعد']], [6, ['Sous chef', 'نائب الطاهي']],
  [10, ['Head chef', 'رئيس الطهاة']], [15, ['Master chef', 'الطاهي الأستاذ']],
];

export interface Level { level: number; xp: number; into: number; next: number; progress: number; title: [string, string] }
export function levelFor(days: readonly DayTotals[], goal: Goal): Level {
  const logged = days.filter(d => d.mealCount > 0);
  const xp = logged.reduce((sum, day) => sum + day.mealCount * XP_PER_MEAL + ringsFor(day, goal).filter(r => r.closed).length * XP_PER_RING, 0);
  const level = Math.floor(xp / XP_PER_LEVEL) + 1, into = xp % XP_PER_LEVEL;
  const title = [...TITLES].reverse().find(([from]) => level >= from)![1];
  return { level, xp, into, next: XP_PER_LEVEL, progress: into / XP_PER_LEVEL, title };
}

export interface Quest { id: string; scope: 'daily' | 'weekly'; en: string; ar: string; have: number; need: number; xp: number; done: boolean }
export function quests(days: readonly DayTotals[], goal: Goal, today: string): Quest[] {
  const byDate = new Map(days.filter(d => d.mealCount > 0).map(d => [d.date, d]));
  const day = byDate.get(today) ?? null;
  const rings = ringsFor(day, goal), ring = (key: Ring['key']) => rings.find(r => r.key === key)!;
  const week = periodDates(today, 'week').map(date => byDate.get(date) ?? null);
  const weekRings = week.map(d => (d ? ringsFor(d, goal) : null));
  const q = (id: string, scope: Quest['scope'], en: string, ar: string, have: number, need: number, xp: number): Quest =>
    ({ id, scope, en, ar, have: Math.min(need, Math.max(0, have)), need, xp, done: have >= need });
  return [
    q('fibre-today', 'daily', 'Close the Fibre ring', 'أغلق حلقة الألياف', Math.floor(ring('fibre').value), ring('fibre').target, 30),
    q('protein-today', 'daily', 'Reach your protein goal', 'حقّق هدف البروتين', Math.floor(ring('protein').value), ring('protein').target, 30),
    q('meals-today', 'daily', 'Log three meals', 'سجّل ثلاث وجبات', day?.mealCount ?? 0, 3, 20),
    q('logged-week', 'weekly', 'Log food on 6 of 7 days', 'سجّل طعامًا في ٦ من ٧ أيام', week.filter(Boolean).length, 6, 100),
    q('full-week', 'weekly', 'Three full-circle days', 'ثلاثة أيام كاملة', weekRings.filter(r => r?.every(x => x.closed)).length, 3, 150),
    q('fibre-week', 'weekly', 'Close Fibre on 4 days', 'أغلق الألياف في ٤ أيام', weekRings.filter(r => r?.[2].closed).length, 4, 100),
  ];
}
