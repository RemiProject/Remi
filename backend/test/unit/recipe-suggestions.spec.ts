import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecipeSuggestionsService, type RecipeSummary } from '@/modules/recipes/application/recipe-suggestions.service.js';
import { SafetyEvaluator, SafetyProfileLoader } from '@/modules/safety/safety.public.js';
import type { TransactionRunner } from '@/platform/db/transaction-runner.js';
import type { Tx } from '@/platform/db/tx-context.js';
import { Unit } from '@/shared/food-unit.js';
import { matchAndRankRecipes } from '@/modules/recipes/domain/recipe-matcher.js';
import type { PlanFitTargets } from '@/modules/recipes/domain/plan-fit.js';
import * as nutritionDomain from '@/modules/recipes/domain/recipe-nutrition.js';

const emptyProfile = { allergyFoodIds: [], allergyCategoryIds: [], dislikedFoodIds: [], dislikedCategoryIds: [], dietaryPreferences: [], healthConditions: [], dietaryRules: [] };
const summary = (id: string, extra: Partial<RecipeSummary> = {}): RecipeSummary => ({
  id, name: id, description: 'Recipe', householdId: null, servings: 4, prepTimeMin: 5, cookTimeMin: 10,
  difficulty: 'EASY', cuisineId: null, cuisineName: null, ...extra,
});
const item = (recipeId: string, foodId: string, extra: Record<string, unknown> = {}) => ({
  recipeId, foodId, quantity: '1', unit: Unit.GRAM, optional: false, archivedAt: null,
  gramsPerPiece: null, densityGPerMl: null, categoryIds: ['vegetables'], nutrientsPer100g: {}, ...extra,
});

function harness() {
  const data = {
    goal: null as (PlanFitTargets & { id: string }) | null,
    recipes: [summary('owned'), summary('missing')],
    ingredients: [item('owned', 'tomato'), item('missing', 'carrot')],
    batches: [{ id: 'batch', foodId: 'tomato', quantity: '2.000', unit: Unit.GRAM, estimatedExpiryAt: new Date('2026-06-03T12:00:00Z') }],
    foods: [
      { id: 'tomato', name: 'tomato', aliases: [{ id: 'alias', alias: 'طماطم', languageCode: 'ar', isPrimary: true }] },
      { id: 'carrot', name: 'carrot', aliases: [] }, { id: 'salt', name: 'salt', aliases: [] },
      { id: 'water', name: 'water', aliases: [] }, { id: 'pepper', name: 'black pepper', aliases: [] },
    ],
    timezone: 'Africa/Cairo', profile: structuredClone(emptyProfile) as any,
  };
  const queries: Array<{ sql: string; values: unknown[] }> = [];
  const tx = {
    $executeRaw: vi.fn().mockResolvedValue(1),
    $queryRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join('?'); queries.push({ sql, values });
      if (sql.includes('AS snapshot')) return [{ snapshot: data.profile }];
      // The change key: any edit to the fixture data, the day or the scope changes it, as the real aggregates do.
      if (sql.includes('AS state')) {
        const { goal, ...kitchen } = data;
        return [{ state: JSON.stringify([kitchen, values]), goal }];
      }
      if (sql.includes('FROM "Household"')) return [{ timezone: data.timezone }];
      if (sql.includes('LEFT JOIN "NutritionProfile" n ON n."foodId" = f."id"\n    WHERE ri."recipeId" = ANY')) return [];
      if (sql.includes('FROM "Recipe"')) return data.recipes;
      if (sql.includes('FROM "RecipeIngredient"')) return data.ingredients;
      if (sql.includes('FROM "InventoryItem"')) return data.batches;
      if (sql.includes('FROM "Food"')) return data.foods;
      throw new Error('Unexpected query');
    }),
  };
  const transactions = { run: vi.fn(async (fn: (db: Tx) => unknown) => fn(tx as unknown as Tx)) } as unknown as TransactionRunner;
  const profiles = new SafetyProfileLoader(transactions);
  const service = new RecipeSuggestionsService(transactions, profiles, new SafetyEvaluator());
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-06-01T21:30:00Z'));
  return { data, service, transactions, profiles, tx, queries };
}

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('RecipeSuggestionsService', () => {
  const goal = { id: 'goal', goalType: 'MAINTAIN' as const, calorieTarget: 1800, proteinTargetG: 90, fiberTargetG: 25 };
  const nutrients = (calories: number, protein: number) => ({ CALORIES: calories, PROTEIN: protein, CARBS: 20, FAT: 10, FIBER: 10, SUGAR: 0, SODIUM: 0 });

  it.each([null, 1800].flatMap(calorieTarget => [null, 90].flatMap(proteinTargetG => [null, 25].map(fiberTargetG => ({ calorieTarget, proteinTargetG, fiberTargetG })))))('handles nullable saved goal targets: %j', async targets => {
      const h = harness(); h.data.goal = { ...goal, ...targets };
      h.data.recipes = [summary('owned', { servings: 1 })];
      h.data.ingredients = [item('owned', 'tomato', { quantity: '100', nutrientsPer100g: nutrients(600, 30) })];
      const page = await h.service.list('h', 'u');
      const known = targets.calorieTarget !== null || targets.proteinTargetG !== null;
      expect(page.nodes[0].planFitBand).toBe(known ? 'GREAT' : 'UNKNOWN');
      expect(page.nodes[0].planFitCautions).toEqual([]);
      expect(page.nodes[0].planFitReasons).toEqual(known ? [
        ...(targets.proteinTargetG === null ? [] : ['HIGH_PROTEIN']),
        ...(targets.calorieTarget === null ? [] : ['FITS_MEAL']), 'HIGH_FIBRE',
      ] : []);
    });

  it.each(['CALORIES', 'PROTEIN', 'CARBS', 'FAT', 'FIBER', 'SUGAR', 'SODIUM'].flatMap(key => [null, undefined].map(value => ({ key, value }))))('never stringifies an absent nutrient: %j', async ({ key, value }) => {
      const h = harness(); h.data.goal = goal;
      h.data.recipes = [summary('owned', { servings: 1 })];
      h.data.ingredients = [item('owned', 'tomato', { quantity: '100', nutrientsPer100g: { ...nutrients(600, 30), [key]: value } })];
      const calculate = vi.spyOn(nutritionDomain, 'recipeNutrition');
      const page = await h.service.list('h', 'u');
      const per100g = calculate.mock.calls[0][1][0].per100g;
      const optional = key === 'FIBER' || key === 'SUGAR';
      expect(page.nodes[0].planFitBand).toBe(optional ? 'GREAT' : 'UNKNOWN');
      if (optional) {
        expect(per100g).not.toBeNull();
        expect(per100g![key === 'FIBER' ? 'fiberG' : 'sugarG']).toBeNull();
        expect(Object.values(per100g!)).not.toContain('undefined');
        expect(Object.values(per100g!)).not.toContain('null');
      } else expect(per100g).toBeNull();
    });

  it('ranks all eligible recipes by plan band before paging, using ingredient nutrition per serving', async () => {
    const h = harness(); h.data.goal = goal;
    h.data.recipes = [summary('a-fair', { servings: 2 }), summary('b-good'), summary('z-great', { servings: 2 })];
    h.data.ingredients = [
      item('a-fair', 'tomato', { quantity: '100', nutrientsPer100g: nutrients(2400, 2) }),
      item('b-good', 'tomato', { quantity: '100', nutrientsPer100g: nutrients(2400, 48) }),
      item('z-great', 'tomato', { quantity: '100', nutrientsPer100g: nutrients(1200, 60) }),
    ];
    h.data.batches[0].quantity = '100';
    const first = await h.service.list('h', 'u', 1);
    expect(first.nodes[0]).toMatchObject({ recipe: { id: 'z-great' }, planFitBand: 'GREAT', planFitReasons: ['HIGH_PROTEIN', 'FITS_MEAL'], planFitCautions: [] });
    const rest = await h.service.list('h', 'u', 50, first.endCursor);
    expect(rest.nodes.map(n => [n.recipe.id, n.planFitBand])).toEqual([['b-good', 'GOOD'], ['a-fair', 'FAIR']]);
    expect(rest.nodes[1].planFitCautions).toEqual(['LARGE_PORTION']);
    expect(h.queries.filter(q => q.sql.includes('FROM "RecipeIngredient" i JOIN'))).toHaveLength(1);
    // Ranking reuses the loaded nutrients; the separate nutrition loader remains page-only.
    expect(h.queries.filter(q => q.sql.includes('WHERE ri."recipeId" = ANY')).map(q => q.values))
      .toEqual([[['z-great']], [['b-good', 'a-fair']]]);
  });

  it('puts kitchen tiers before fit, then fit before exact coverage within each tier', async () => {
    const h = harness(); h.data.goal = goal;
    const specs = [
      ['all-fair', 4, 4, 2400, 2], ['three-great', 3, 4, 600, 30],
      ['four-fair', 4, 5, 2400, 2], ['half-great', 2, 4, 600, 30],
    ] as const;
    h.data.recipes = specs.map(([id]) => summary(id, { servings: 1 }));
    h.data.ingredients = []; h.data.batches = [];
    for (const [id, have, count, calories, protein] of specs) {
      for (let i = 0; i < count; i++) {
        const foodId = `${id}-${i}`;
        h.data.foods.push({ id: foodId, name: foodId, aliases: [] });
        h.data.ingredients.push(item(id, foodId, { quantity: '100', nutrientsPer100g: nutrients(calories / count, protein / count) }));
        if (i < have) h.data.batches.push({ id: foodId, foodId, quantity: '100', unit: Unit.GRAM, estimatedExpiryAt: new Date('2026-06-03T12:00:00Z') });
      }
    }
    const page = await h.service.list('h', 'u');
    expect(page.nodes.map(n => [n.recipe.id, n.coverageRatio, n.planFitBand])).toEqual([
      ['all-fair', 1, 'FAIR'], ['three-great', 0.75, 'GREAT'], ['four-fair', 0.8, 'FAIR'], ['half-great', 0.5, 'GREAT'],
    ]);
  });

  it('preserves the exact existing matcher order with no active goal', async () => {
    const h = harness();
    h.data.recipes = [summary('unknown'), summary('fast', { prepTimeMin: 0 }), summary('slow'), summary('missing'), summary('staples')];
    h.data.ingredients = [item('unknown', 'tomato', { unit: Unit.PIECE }), item('fast', 'tomato'), item('slow', 'tomato'), item('missing', 'carrot'), item('staples', 'salt')];
    const expected = matchAndRankRecipes({
      recipes: h.data.recipes.map(r => ({ ...r, ingredients: h.data.ingredients.filter(i => i.recipeId === r.id) })),
      batches: h.data.batches, householdTimezone: h.data.timezone, now: new Date(), staples: new Set(['salt', 'water', 'pepper']),
    }).map(r => r.recipeId);
    expect(expected).toEqual(['fast', 'slow', 'unknown', 'missing', 'staples']);
    const page = await h.service.list('h', 'u');
    expect(page.nodes.map(n => n.recipe.id)).toEqual(expected);
    expect(page.nodes.every(n => n.planFitBand === null && !n.planFitReasons.length && !n.planFitCautions.length)).toBe(true);
  });

  it.each([true, false])('ties UNKNOWN with FAIR and preserves existing sort keys (unknown first: %s)', async unknownFirst => {
    const h = harness(); h.data.goal = goal;
    h.data.recipes = [summary('unknown', { servings: 1, prepTimeMin: unknownFirst ? 0 : 20 }), summary('fair', { servings: 1, prepTimeMin: 10 })];
    h.data.ingredients = [item('unknown', 'tomato', { quantity: '100' }), item('fair', 'tomato', { quantity: '100', nutrientsPer100g: nutrients(2400, 2) })];
    h.data.batches[0].quantity = '100';
    const page = await h.service.list('h', 'u');
    expect(page.nodes.map(n => n.recipe.id)).toEqual(unknownFirst ? ['unknown', 'fair'] : ['fair', 'unknown']);
    expect(page.nodes.find(n => n.recipe.id === 'unknown')).toMatchObject({ planFitBand: 'UNKNOWN', planFitReasons: [], planFitCautions: [] });
  });

  it.each(['create', 'replace', 'targets', 'end'] as const)('invalidates cached ranking and old cursors on goal %s, even with unchanged results', async change => {
    const h = harness(); if (change !== 'create') h.data.goal = { ...goal };
    const first = await h.service.list('h', 'u', 1);
    await h.service.list('h', 'u');
    const heavy = () => h.queries.filter(q => q.sql.includes('FROM "RecipeIngredient" i JOIN')).length;
    expect(heavy()).toBe(1);
    if (change === 'create') h.data.goal = { ...goal };
    if (change === 'replace') h.data.goal = { ...goal, id: 'new-goal' };
    if (change === 'targets') h.data.goal!.proteinTargetG = 120;
    if (change === 'end') h.data.goal = null;
    await expect(h.service.list('h', 'u', 1, first.endCursor)).rejects.toMatchObject({ code: 'STALE_RECIPE_SUGGESTIONS_CURSOR' });
    expect(heavy()).toBe(2);
    const stateQuery = h.queries.find(q => q.sql.includes('AS state'))!;
    expect(stateQuery.sql).toContain('FROM "UserGoal" g WHERE g."userId" =');
    expect(stateQuery.sql).toContain('g."endedAt" IS NULL');
    expect(stateQuery.values).toContain('u');
  });

  it('ranks the full set before paging, enriches aliases, and uses six batched reads plus one nutrition read for the page, with no writes', async () => {
    const h = harness();
    const page = await h.service.list('household', 'user', 1);
    expect(page).toMatchObject({ totalCount: 2, hasNextPage: true, missingStapleNames: [] });
    expect(page.nodes[0]).toMatchObject({ recipe: { id: 'owned', servings: 4 }, coverageRatio: 1, haveCount: 1, requiredCount: 1,
      expiringSoon: [{ foodId: 'tomato', foodName: 'tomato', expiryDay: '2026-06-03', aliases: [{ alias: 'طماطم', languageCode: 'ar', isPrimary: true }] }], safetyWarnings: [] });
    expect(h.queries).toHaveLength(8);
    const nutrition = h.queries.filter(q => q.sql.includes('"NutritionProfile" n ON n."foodId" = f."id"\n    WHERE ri."recipeId" = ANY'));
    expect(nutrition).toHaveLength(1);
    expect(nutrition[0].values).toEqual([['owned']]); // only the returned page, never the whole catalogue
    expect(page.nodes[0].recipe).toHaveProperty('nutrition', null);
    expect(h.transactions.run).toHaveBeenCalledWith(expect.any(Function), { householdId: 'household', userId: 'user', readOnly: true });
    expect(h.tx.$executeRaw).toHaveBeenCalledTimes(1); // shared safety lock, never an inventory write
    const recipes = h.queries.find(q => q.sql.includes('FROM "Recipe" r'))!;
    expect(recipes.sql).toContain('r."householdId" IS NULL OR r."householdId" =');
    expect(recipes.values).toContain('household'); expect(recipes.sql).not.toContain('LIMIT');
    expect(h.queries.find(q => q.sql.includes('quantity > 0 ORDER BY id'))!.values).toEqual(['household']);
    expect(h.queries.filter(q => q.sql.includes('FROM "Food" f'))).toHaveLength(1);
  });

  it('reuses the ranking while nothing it depends on changes, and ranks again when the kitchen does', async () => {
    const h = harness();
    await h.service.list('household', 'user');
    const heavy = () => h.queries.filter(q => q.sql.includes('FROM "RecipeIngredient" i JOIN')).length;
    await h.service.list('household', 'user');
    expect(heavy()).toBe(1);
    h.data.batches[0].quantity = '0.500';
    await h.service.list('household', 'user');
    expect(heavy()).toBe(2);
    vi.setSystemTime(new Date('2026-06-01T21:36:00Z')); // past the five-minute limit
    await h.service.list('household', 'user');
    expect(heavy()).toBe(3);
  });

  it('reports expired-only foods separately from missing using household calendar days and the server clock', async () => {
    const h = harness(); h.data.batches[0].estimatedExpiryAt = new Date('2026-06-01T20:59:59Z');
    h.data.ingredients.push(item('missing', 'tomato', { optional: true }));
    const page = await h.service.list('h', 'u');
    expect(page.nodes.find(n => n.recipe.id === 'owned')).toMatchObject({ haveCount: 0, coverageRatio: 0, missing: [], expired: [{ foodId: 'tomato', foodName: 'tomato', status: 'EXPIRED', availableAmount: '0.000' }] });
    expect(page.nodes.find(n => n.recipe.id === 'missing')).toMatchObject({ missing: [{ foodId: 'carrot' }], expired: [], optional: [{ foodId: 'tomato', status: 'EXPIRED' }] });
    h.data.timezone = 'America/Los_Angeles';
    expect((await h.service.list('h', 'u')).nodes[0].haveCount).toBe(1);
  });

  it('returns short amounts, UNKNOWN ownership, optional ingredients and assumed staples', async () => {
    const h = harness();
    h.data.ingredients = [item('owned', 'tomato', { quantity: '3' }), item('owned', 'salt'),
      item('owned', 'carrot', { optional: true }), item('missing', 'tomato', { unit: Unit.PIECE })];
    const page = await h.service.list('h', 'u');
    expect(page.nodes[0]).toMatchObject({ recipe: { id: 'missing' }, haveCount: 1, coverageRatio: 1, unknown: [{ status: 'UNKNOWN', foodName: 'tomato' }] });
    expect(page.nodes[1]).toMatchObject({ short: [{ missingAmount: '1.000', unit: Unit.GRAM }],
      assumedStaples: [{ foodId: 'salt', status: 'ASSUMED' }], optional: [{ foodId: 'carrot', status: 'MISSING' }] });
  });

  it('uses the existing empty-record safety profile; no onboarding profile is required', async () => {
    const h = harness();
    expect((await h.service.list('h', 'u')).totalCount).toBe(2);
    expect(h.queries[0].sql).toContain('COALESCE');
  });

  it.each(['optional', 'staple'] as const)('never bypasses safety for an %s ingredient', async kind => {
    const h = harness();
    h.data.ingredients.push(item('owned', 'salt', { optional: kind === 'optional' }));
    h.data.profile.allergyFoodIds = ['salt'];
    expect((await h.service.list('h', 'u')).nodes.map(n => n.recipe.id)).toEqual(['missing']);
  });

  it('excludes category-allergy, health-AVOID and dietary-AVOID failures using the shared evaluator', async () => {
    const h = harness();
    h.data.profile.allergyCategoryIds = ['vegetables'];
    expect((await h.service.list('h', 'u')).totalCount).toBe(0);
    h.data.profile.allergyCategoryIds = [];
    h.data.profile.healthConditions = [{ status: 'ACTIVE', rules: [{ ruleType: 'AVOID', targetType: 'FOOD', foodId: 'tomato' }] }];
    expect((await h.service.list('h', 'u')).nodes.map(n => n.recipe.id)).toEqual(['missing']);
    h.data.profile.healthConditions = [];
    h.data.profile.dietaryPreferences = ['VEGAN'];
    h.data.profile.dietaryRules = [{ dietaryPreference: 'VEGAN', rule: { ruleType: 'AVOID', targetType: 'FOOD', foodId: 'carrot' } }];
    expect((await h.service.list('h', 'u')).nodes.map(n => n.recipe.id)).toEqual(['owned']);
  });

  it('retains warned recipes with stable safety codes, matching Search', async () => {
    const h = harness(); h.data.profile.dislikedFoodIds = ['tomato'];
    expect((await h.service.list('h', 'u')).nodes[0].safetyWarnings).toEqual(['DISLIKE_FOOD']);
  });

  it('fails closed for absent or archived ingredient data', async () => {
    const h = harness(); h.data.ingredients = [item('owned', 'tomato', { archivedAt: new Date() })];
    expect((await h.service.list('h', 'u')).totalCount).toBe(0);
  });

  it('surfaces profile/database failures instead of returning unfiltered suggestions', async () => {
    const h = harness(); vi.spyOn(h.profiles, 'loadInTransaction').mockRejectedValue(new Error('profile unavailable'));
    await expect(h.service.list('h', 'u')).rejects.toThrow('profile unavailable');
  });

  it('reports absent catalog staples without assuming IDs', async () => {
    const h = harness(); h.data.foods = h.data.foods.filter(f => f.id !== 'water');
    expect((await h.service.list('h', 'u')).missingStapleNames).toEqual(['water']);
  });

  it('has stable cursors across seconds and page sizes, including a last and empty page', async () => {
    const h = harness(); const first = await h.service.list('h', 'u', 1);
    vi.setSystemTime(new Date('2026-06-01T21:31:00Z'));
    const last = await h.service.list('h', 'u', 50, first.endCursor);
    expect(last).toMatchObject({ totalCount: 2, hasNextPage: false, nodes: [{ recipe: { id: 'missing' } }] });
    const end = await h.service.list('h', 'u', 1, last.endCursor);
    expect(end).toMatchObject({ nodes: [], hasNextPage: false, endCursor: null });
    expect((await h.service.list('h', 'u', 1, null)).nodes).toEqual(first.nodes);
  });

  it.each(['inventory', 'recipe', 'safety', 'day', 'household', 'user'] as const)('rejects stale cursors after a %s change', async change => {
    const h = harness(); const first = await h.service.list('h', 'u', 1);
    if (change === 'inventory') h.data.batches[0].quantity = '0.500';
    if (change === 'recipe') h.data.recipes[0].name = 'Changed';
    if (change === 'safety') h.data.profile.allergyFoodIds = ['tomato'];
    if (change === 'day') vi.setSystemTime(new Date('2026-06-02T21:30:00Z'));
    await expect(h.service.list(change === 'household' ? 'other' : 'h', change === 'user' ? 'other' : 'u', 1, first.endCursor))
      .rejects.toMatchObject({ code: 'STALE_RECIPE_SUGGESTIONS_CURSOR' });
  });

  it('rejects invalid pagination before database access', async () => {
    const h = harness();
    for (const size of [0, -1, 51, 1.5]) await expect(h.service.list('h', 'u', size)).rejects.toMatchObject({ code: 'INVALID_PAGE_SIZE' });
    for (const cursor of ['', 'garbage', Buffer.from('{}').toString('base64url')]) await expect(h.service.list('h', 'u', 1, cursor)).rejects.toMatchObject({ code: 'INVALID_CURSOR' });
    expect(h.transactions.run).not.toHaveBeenCalled();
  });
});
