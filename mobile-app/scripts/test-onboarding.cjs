const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { defaultAnswers, validAnswers, validRecord, toggleOption, MAX_GOALS } = require('../src/domain/onboarding.ts');
const { OnboardingStore, ONBOARDING_KEY } = require('../src/repositories/onboarding-store.ts');
const { onboardingMessages } = require('../src/i18n/onboarding.ts');
const { shoppingInputsForMeals } = require('../src/utils/recipe-view.ts');
function storage(initial) { const data = new Map(initial ? [[ONBOARDING_KEY, initial]] : []); return { data, fail: false, async getItem(key) { return data.get(key) ?? null; }, async setItem(key, value) { if (this.fail) throw new Error('write'); data.set(key, value); } }; }

test('answers validate ranges, enums, goal cap and duplicates', () => {
  assert.ok(validAnswers(defaultAnswers));
  for (const bad of [{ householdSize: 0 }, { householdSize: 7 }, { householdSize: 1.5 }, { diet: 'keto' }, { allergies: ['dairy', 'dairy'] }, { goals: ['quick', 'healthy', 'budget'] }, { recipeIds: ['../x'] }, { extra: 1 }])
    assert.equal(validAnswers({ ...defaultAnswers, ...bad }), false, JSON.stringify(bad));
  assert.deepEqual(toggleOption(['quick'], 'healthy', MAX_GOALS), ['quick', 'healthy']);
  assert.deepEqual(toggleOption(['quick', 'healthy'], 'budget', MAX_GOALS), ['quick', 'healthy']);
  assert.deepEqual(toggleOption(['quick', 'healthy'], 'quick', MAX_GOALS), ['healthy']);
});

test('store: first run has no record, complete persists and survives restart; corrupt data reads as error without being overwritten', async () => {
  const memory = storage(), store = new OnboardingStore(memory); await store.hydrate();
  assert.deepEqual(store.getSnapshot(), { record: null, status: 'ready' });
  const answers = { ...defaultAnswers, goals: ['quick'], recipeIds: ['bowl'] }; await store.complete(answers, false);
  const restarted = new OnboardingStore(memory); await restarted.hydrate();
  assert.equal(restarted.getSnapshot().record.skipped, false); assert.deepEqual(restarted.getSnapshot().record.answers, answers); assert.ok(validRecord(JSON.parse(memory.data.get(ONBOARDING_KEY))));
  await assert.rejects(store.complete({ ...answers, householdSize: 0 }, false));
  const failing = storage(); failing.fail = true; const unsaved = new OnboardingStore(failing); await unsaved.hydrate(); await assert.rejects(unsaved.complete(answers, true)); assert.equal(unsaved.getSnapshot().record, null);
  for (const raw of ['bad JSON', '{"version":2}', JSON.stringify({ version: 1, completedAt: 'x', skipped: false, answers })]) {
    const broken = storage(raw), corrupt = new OnboardingStore(broken); await corrupt.hydrate(); assert.equal(corrupt.getSnapshot().status, 'error'); assert.equal(broken.data.get(ONBOARDING_KEY), raw);
  }
});

test('onboarding seeding: planned recipes become categorized items, stocked Kitchen food is skipped only once inventory is ready', () => {
  const meals = [{ recipeId: 'bowl' }, { recipeId: 'breakfast' }];
  assert.deepEqual(shoppingInputsForMeals(meals, { status: 'ready', items: [{ name: 'Brown rice' }] }, 'en').map((i) => [i.name, i.category]),
    [['Baby spinach', 'produce'], ['Greek yogurt', 'dairy'], ['Mixed berries', 'produce'], ['Rolled oats', 'pantry']]);
  assert.equal(shoppingInputsForMeals(meals, { status: 'loading', items: [{ name: 'Brown rice' }] }, 'en').length, 5);
  assert.equal(shoppingInputsForMeals([{ recipeId: 'bowl' }], { status: 'ready', items: [] }, 'ar')[0].name, 'سبانخ صغيرة');
});

test('onboarding copy has English/Arabic parity', () => {
  assert.deepEqual(Object.keys(onboardingMessages.en).sort(), Object.keys(onboardingMessages.ar).sort());
  for (const text of Object.values(onboardingMessages.ar)) assert.match(text, /[؀-ۿ]/u);
});
