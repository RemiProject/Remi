import { shiftDate, toDayTotals, type DayTotals, type Goal } from '@/domain/nutrition-dashboard';
import { kitchenRequest } from '@/services/kitchen-api';
import { DAILY_BLOOM_QUERY, goalFrom, hidesNumbers, planFrom, type NutritionGoalAnswer, type SavedPlan } from '@/services/nutrition-targets';

/**
 * One read for the whole Nutrition experience: a year of daily totals (Progress and Garden need it, Today uses its
 * last 30 days), water per day, the goal's targets (an eating plan's when saved), the hide-numbers preference and the
 * hydration preferences. Read-only; the numbers
 * come from the server and are only laid out here.
 */
export type BloomData = {
  days: DayTotals[];
  hydrationDays: { date: string; totalMl: number }[];
  goal: Goal;
  /** The saved goal for the "Your plan" card; null without one. */
  plan: SavedPlan | null;
  hydrationTargetMl: number | null;
  hydrationDefaultMl: number | null;
  /** The person's "hide nutrition numbers" preference: hide numbers shown against targets. */
  hideNumbers: boolean;
};

/** What a screen gets from useKitchenData for the shared read. */
export type KitchenState<T> = { data: T | null; error: string | null; loading: boolean; reload: () => Promise<void> };

export const BLOOM_HISTORY_DAYS = 364;

export async function loadBloom(today: string): Promise<BloomData> {
  const data = await kitchenRequest<{
    dailyNutrition: Record<string, unknown>[];
    hydrationDays: { date: string; totalMl: number }[];
    myProfile: NutritionGoalAnswer['myProfile'];
    hydrationPreference: { targetMl: number | null; defaultAmountMl: number | null } | null;
  }>(DAILY_BLOOM_QUERY, { from: shiftDate(today, -BLOOM_HISTORY_DAYS), to: today });
  return {
    days: toDayTotals(data.dailyNutrition),
    hydrationDays: data.hydrationDays,
    goal: goalFrom(data.myProfile?.goal ?? null),
    plan: planFrom(data.myProfile?.goal ?? null),
    hydrationTargetMl: data.hydrationPreference?.targetMl ?? null,
    hydrationDefaultMl: data.hydrationPreference?.defaultAmountMl ?? null,
    hideNumbers: hidesNumbers(data),
  };
}
