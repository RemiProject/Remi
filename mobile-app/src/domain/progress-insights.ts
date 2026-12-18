/**
 * Progress Studio calculations. Every figure is built from days that have logged meals only. A day with no logged meal
 * is "not logged", never a measured zero, so averages, chart bars and consistency counts never treat missing data as 0.
 */
import { shiftDate, type DayTotals } from './nutrition-dashboard';

export type ProgressMetric = 'calories' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG' | 'sugarG' | 'sodiumMg';
export type ProgressRange = 'today' | 'week' | 'month' | 'all';

export const PROGRESS_RANGE_DAYS: Record<ProgressRange, number> = { today: 1, week: 7, month: 30, all: 365 };
/** Days per chart bar: single days for short ranges, weekly averages for the last-12-month window. */
export const PROGRESS_BUCKET_DAYS: Record<ProgressRange, number> = { today: 1, week: 1, month: 1, all: 7 };

export const PROGRESS_METRICS: readonly { key: ProgressMetric; en: string; ar: string; unit: 'kcal' | 'g' | 'mg'; decimals: number }[] = [
  { key: 'calories', en: 'Energy', ar: 'الطاقة', unit: 'kcal', decimals: 0 },
  { key: 'proteinG', en: 'Protein', ar: 'البروتين', unit: 'g', decimals: 1 },
  { key: 'carbsG', en: 'Carbs', ar: 'الكربوهيدرات', unit: 'g', decimals: 1 },
  { key: 'fatG', en: 'Fat', ar: 'الدهون', unit: 'g', decimals: 1 },
  { key: 'fiberG', en: 'Fibre', ar: 'الألياف', unit: 'g', decimals: 1 },
  { key: 'sugarG', en: 'Sugar', ar: 'السكر', unit: 'g', decimals: 1 },
  { key: 'sodiumMg', en: 'Sodium', ar: 'الصوديوم', unit: 'mg', decimals: 0 },
];

/** The dates a range covers, oldest first, ending today. */
export function rangeDates(today: string, range: ProgressRange): string[] {
  const length = PROGRESS_RANGE_DAYS[range];
  return Array.from({ length }, (_, index) => shiftDate(today, index - length + 1));
}

const loggedByDate = (all: readonly DayTotals[]) => new Map(all.filter(day => day.mealCount > 0).map(day => [day.date, day]));

/** Average of a metric over the logged days in the dates given; null when nothing was logged. */
export function metricAverage(all: readonly DayTotals[], dates: readonly string[], metric: ProgressMetric): { value: number | null; loggedDays: number } {
  const byDate = loggedByDate(all);
  const logged = dates.map(date => byDate.get(date)).filter((day): day is DayTotals => day !== undefined && Number.isFinite(day[metric]));
  if (!logged.length) return { value: null, loggedDays: 0 };
  return { value: logged.reduce((sum, day) => sum + day[metric]!, 0) / logged.length, loggedDays: logged.length };
}

export interface ProgressBucket { start: string; end: string; value: number | null; loggedDays: number; totalDays: number }

/** Chart bars. A bucket without logged days has value null, which the chart draws as "not logged". */
export function progressBuckets(all: readonly DayTotals[], dates: readonly string[], metric: ProgressMetric, bucketDays: number): ProgressBucket[] {
  const byDate = loggedByDate(all);
  const buckets: ProgressBucket[] = [];
  for (let index = 0; index < dates.length; index += bucketDays) {
    const slice = dates.slice(index, index + bucketDays);
    const logged = slice.map(date => byDate.get(date)).filter((day): day is DayTotals => day !== undefined && Number.isFinite(day[metric]));
    buckets.push({
      start: slice[0], end: slice[slice.length - 1],
      value: logged.length ? logged.reduce((sum, day) => sum + day[metric]!, 0) / logged.length : null,
      loggedDays: logged.length, totalDays: slice.length,
    });
  }
  return buckets;
}

export interface Consistency { loggedDays: number; totalDays: number; currentStreak: number; longestRun: number }

/** Logged-day consistency inside the dates given, plus the current streak ending today (or yesterday). */
export function consistency(all: readonly DayTotals[], dates: readonly string[], today: string): Consistency {
  const byDate = loggedByDate(all);
  let longestRun = 0, run = 0, loggedDays = 0;
  for (const date of dates) {
    if (byDate.has(date)) { loggedDays++; run++; longestRun = Math.max(longestRun, run); } else run = 0;
  }
  let day = byDate.has(today) ? today : shiftDate(today, -1), currentStreak = 0;
  while (byDate.has(day)) { currentStreak++; day = shiftDate(day, -1); }
  return { loggedDays, totalDays: dates.length, currentStreak, longestRun };
}
