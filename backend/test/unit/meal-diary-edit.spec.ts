import { describe, expect, it, vi } from 'vitest';
import { MealLoggingService } from '@/modules/meals/application/meal-logging.service.js';
import { UnitConverter } from '@/modules/units/units.public.js';
import { Unit } from '@/shared/food-unit.js';
import type { Tx } from '@/platform/db/tx-context.js';
import type { TransactionRunner } from '@/platform/db/transaction-runner.js';

// Unit-level checks of the diary edit path: owner scoping, the HOME stock lock, nutrition recalculation and the
// daily-total refresh for both the old and the new day. Database-backed behaviour is covered by the integration suites.
function harness(origin: 'AWAY' | 'UNKNOWN' | 'HOME', currentDate = '2026-06-01', nextDate = '2026-06-02') {
  const insertedItems: Array<{ mealId: string; foodId: string; quantity: string; quantityG: string; calories: string | null }> = [];
  const projected: Array<{ userId: string; date: string }> = [];
  const deleted: string[] = [];
  const food = { id: 'food', name: 'Rice', gramsPerPiece: null, densityGPerMl: null,
    calories: '130.00', proteinG: '2.70', carbsG: '28.00', fatG: '0.30', fiberG: '0.40', sugarG: null, sodiumMg: null };
  const meal = { id: 'meal', userId: 'user', mealType: 'DINNER', eatenAt: new Date('2026-06-02T18:00:00Z'), origin, name: 'Dinner out', items: [] };
  const tx = {
    $queryRaw: vi.fn(async (strings: TemplateStringsArray) => {
      const sql = strings.join('?');
      if (sql.includes('FOR UPDATE')) return [{ origin, oldDate: currentDate, localDate: currentDate }];
      if (sql.includes('"localDate"')) return [{ localDate: nextDate }];
      if (sql.includes('FROM "Food"')) return [food];
      if (sql.includes('FROM "Meal" WHERE')) return [meal];
      if (sql.includes('FROM "MealItem"')) return insertedItems.map(item => ({ ...item, mealId: 'meal' }));
      throw new Error(`Unexpected query ${sql}`);
    }),
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join('?');
      if (sql.includes('DELETE FROM "MealItem"')) deleted.push(String(values[0]));
      if (sql.includes('INSERT INTO "MealItem"')) insertedItems.push({ mealId: String(values[1]), foodId: String(values[3]), quantity: String(values[4]), quantityG: String(values[6]), calories: String(values[7]) });
      if (sql.includes('INSERT INTO "UserDailyNutrition"')) projected.push({ userId: String(values[1]), date: String(values[2]) });
      return 1;
    }),
  } as unknown as Tx;
  const transactions = { run: (fn: (tx: Tx) => unknown) => fn(tx) } as TransactionRunner;
  const service = new MealLoggingService(transactions, { consumeWithinTransaction: vi.fn() } as any, new UnitConverter(), { publish: vi.fn() } as any);
  return { service, insertedItems, projected, deleted, meal };
}

describe('updateDiaryMeal', () => {
  it('reprojects the affected day after deleting a non-stock diary entry', async () => {
    const h = harness('AWAY');
    await expect(h.service.removeDiaryMeal('household', 'user', 'meal')).resolves.toBe(true);
    expect(h.projected).toEqual([{ userId: 'user', date: '2026-06-01' }]);
  });
  it('refuses kitchen (HOME) entries so stock is never reversed by an edit', async () => {
    const h = harness('HOME');
    await expect(h.service.updateDiaryMeal('household', 'user', 'meal', { mealType: 'LUNCH' })).rejects.toMatchObject({ code: 'HOME_MEAL_LOCKED' });
    expect(h.deleted).toHaveLength(0);
    expect(h.projected).toHaveLength(0);
  });

  it('recalculates servings from the food\'s current nutrition and refreshes both affected days', async () => {
    const h = harness('AWAY');
    await h.service.updateDiaryMeal('household', 'user', 'meal', {
      mealType: 'LUNCH', eatenAt: new Date('2026-06-02T13:00:00Z'), items: [{ foodId: 'food', amount: '150.000', unit: Unit.GRAM }],
    });
    expect(h.deleted).toEqual(['meal']);
    expect(h.insertedItems).toHaveLength(1);
    expect(h.insertedItems[0]).toMatchObject({ quantity: '150.000', quantityG: '150.00', calories: '195.00' });
    expect(h.projected.map(row => row.date).sort()).toEqual(['2026-06-01', '2026-06-02']);
    expect(h.projected.every(row => row.userId === 'user')).toBe(true);
  });

  it('refreshes only the one day when the consumption date does not change', async () => {
    const h = harness('UNKNOWN', '2026-06-02');
    await h.service.updateDiaryMeal('household', 'user', 'meal', { mealType: 'SNACK' });
    expect(h.deleted).toHaveLength(0);
    expect(h.projected.map(row => row.date)).toEqual(['2026-06-02']);
  });

  it('rejects a duplicate food and an invalid quantity before touching the database', async () => {
    const h = harness('AWAY');
    await expect(h.service.updateDiaryMeal('household', 'user', 'meal', { items: [
      { foodId: 'food', amount: '1.000', unit: Unit.GRAM }, { foodId: 'food', amount: '2.000', unit: Unit.GRAM },
    ] })).rejects.toMatchObject({ code: 'DUPLICATE_MEAL_FOOD' });
    await expect(h.service.updateDiaryMeal('household', 'user', 'meal', { items: [{ foodId: 'food', amount: '0.000', unit: Unit.GRAM }] }))
      .rejects.toMatchObject({ code: 'INVALID_QUANTITY' });
    expect(h.projected).toHaveLength(0);
  });
});
