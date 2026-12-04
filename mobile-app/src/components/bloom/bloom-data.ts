import { shiftDate, toDayTotals, type DayTotals, type Goal } from '@/domain/nutrition-dashboard';
import { kitchenRequest } from '@/services/kitchen-api';

/**
 * One read for the whole Nutrition experience: a year of daily totals (Progress and Garden need it, Today uses its
 * last 30 days), water per day, the calorie and protein goals and the hydration preferences. Read-only; the numbers
 * come from the server and are only laid out here.
 */
export type BloomData = {
  days: DayTotals[];
  hydrationDays: { date: string; totalMl: number }[];
  goal: Goal;
  hydrationTargetMl: number | null;
  hydrationDefaultMl: number | null;
};

/** What a screen gets from useKitchenData for the shared read. */
export type KitchenState<T> = { data: T | null; error: string | null; loading: boolean; reload: () => Promise<void> };

export const BLOOM_HISTORY_DAYS = 364;

export async function loadBloom(today: string): Promise<BloomData> {
  const data = await kitchenRequest<{
    dailyNutrition: Record<string, unknown>[];
    hydrationDays: { date: string; totalMl: number }[];
    myProfile: { goal: Goal | null } | null;
    hydrationPreference: { targetMl: number | null; defaultAmountMl: number | null } | null;
  }>(`query DailyBloom($from: String!, $to: String!) {
    dailyNutrition(from: $from, to: $to) { date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount }
    hydrationDays(from: $from, to: $to) { date totalMl }
    myProfile { goal { calorieTarget proteinTargetG } }
    hydrationPreference { targetMl defaultAmountMl }
  }`, { from: shiftDate(today, -BLOOM_HISTORY_DAYS), to: today });
  return {
    days: toDayTotals(data.dailyNutrition),
    hydrationDays: data.hydrationDays,
    goal: { calorieTarget: data.myProfile?.goal?.calorieTarget ?? null, proteinTargetG: data.myProfile?.goal?.proteinTargetG ?? null },
    hydrationTargetMl: data.hydrationPreference?.targetMl ?? null,
    hydrationDefaultMl: data.hydrationPreference?.defaultAmountMl ?? null,
  };
}
