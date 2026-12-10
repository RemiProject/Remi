// Step 5: Nutrition and recipes use the eating plan's targets, and "hide nutrition numbers" hides only the numbers
// shown against those targets.
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const targets = require('../src/services/nutrition-targets.ts');
const api = require('../src/services/eating-plan-api.ts');
const { ringsFor, FIBRE_TARGET_G, DEFAULT_PROTEIN_G, MEALS_PER_DAY } = require('../src/domain/nutrition-rings.ts');
const { eatingPlanMessages } = require('../src/i18n/eating-plan.ts');

const read = file => fs.readFileSync(file, 'utf8');
const day = (fields = {}) => ({ date: '2026-12-10', calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0, mealCount: 0, ...fields });
const plan = { goal: { calorieTarget: 1800, proteinTargetG: 110, fiberTargetG: 32 }, preferences: { hideNutritionNumbers: true } };

test('the goal queries and the hide preference operations validate against the backend schema', () => {
  const { buildSchema, parse, validate } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(read('../backend/schema.graphql'));
  for (const [name, operation] of Object.entries({ DAILY_BLOOM_QUERY: targets.DAILY_BLOOM_QUERY, NUTRITION_GOAL_QUERY: targets.NUTRITION_GOAL_QUERY,
    state: api.eatingPlanOperations.state, setHideNutritionNumbers: api.eatingPlanOperations.setHideNutritionNumbers })) {
    assert.deepEqual(validate(schema, parse(operation)), [], name);
  }
  for (const query of [targets.DAILY_BLOOM_QUERY, targets.NUTRITION_GOAL_QUERY]) {
    assert.match(query, /goal \{ (goalType targetSource )?calorieTarget proteinTargetG fiberTargetG \}/);
    assert.match(query, /preferences \{ hideNutritionNumbers \}/);
  }
  assert.match(api.eatingPlanOperations.state, /preferences \{ hideNutritionNumbers \}/);
});

test('the saved plan supplies every target; no goal keeps today\'s defaults', () => {
  assert.deepEqual(targets.goalFrom(plan.goal), plan.goal);
  assert.deepEqual(targets.goalFrom(null), { calorieTarget: null, proteinTargetG: null, fiberTargetG: null });
  // An older goal without a fibre target.
  assert.deepEqual(targets.goalFrom({ calorieTarget: 2000, proteinTargetG: null }), { calorieTarget: 2000, proteinTargetG: null, fiberTargetG: null });

  const [fuel, protein, fibre] = ringsFor(day({ calories: 1750, proteinG: 110, fiberG: 30 }), targets.goalFrom(plan.goal));
  assert.deepEqual([fuel.target, protein.target, fibre.target], [1800, 110, 32]);
  assert.deepEqual([fuel.closed, protein.closed, fibre.closed], [true, true, false]);
  const none = ringsFor(day({ mealCount: 2, fiberG: 30 }), targets.goalFrom(null));
  assert.deepEqual(none.map(ring => ring.target), [MEALS_PER_DAY, DEFAULT_PROTEIN_G, FIBRE_TARGET_G]);
  assert.equal(none[2].closed, true);
});

test('the hide preference is read with the goal and is off until turned on', () => {
  assert.deepEqual(targets.goalWithPreference({ myProfile: plan }), { ...plan.goal, hideNumbers: true });
  assert.deepEqual(targets.goalWithPreference({ myProfile: { goal: plan.goal, preferences: null } }), { ...plan.goal, hideNumbers: false });
  assert.equal(targets.goalWithPreference({ myProfile: { goal: null, preferences: { hideNutritionNumbers: true } } }), null);
  assert.equal(targets.goalWithPreference({ myProfile: null }), null);
  assert.equal(targets.hidesNumbers({ myProfile: plan }), true);
  assert.equal(targets.hidesNumbers({ myProfile: { goal: null, preferences: null } }), false);
});

test('setHideNutritionNumbers sends the value, not household-scoped, and returns the saved value', async () => {
  const calls = [];
  const request = async (query, variables, scoped) => { calls.push({ query, variables, scoped }); return { setHideNutritionNumbers: { hideNutritionNumbers: variables.hidden } }; };
  assert.equal(await api.setHideNutritionNumbers(request, true), true);
  assert.equal(await api.setHideNutritionNumbers(request, false), false);
  assert.deepEqual(calls.map(call => [call.query, call.variables, call.scoped]), [
    [api.eatingPlanOperations.setHideNutritionNumbers, { hidden: true }, false], [api.eatingPlanOperations.setHideNutritionNumbers, { hidden: false }, false]]);
});

test('the hide switch and hidden-number copy exist in English and Modern Standard Arabic', () => {
  const en = eatingPlanMessages.en, ar = eatingPlanMessages.ar;
  assert.equal(en.hideNumbers.label, 'Hide nutrition numbers');
  assert.equal(ar.hideNumbers.label, 'إخفاء أرقام التغذية');
  for (const key of ['label', 'hint', 'failed']) { assert.ok(en.hideNumbers[key]); assert.match(ar.hideNumbers[key], /[؀-ۿ]/); }
  assert.deepEqual(Object.keys(ar.hidden).sort(), Object.keys(en.hidden).sort());
  for (const [key, text] of Object.entries(ar.hidden)) { assert.match(text, /[؀-ۿ]/, key); assert.doesNotMatch(text, /[0-9]/, key); }
  for (const [key, text] of Object.entries(en.hidden)) assert.doesNotMatch(text, /[؀-ۿ0-9]/, key);
});

test('Nutrition uses the plan\'s targets and hides only numbers shown against them', () => {
  const rings = read('src/domain/nutrition-rings.ts');
  assert.match(rings, /const fibreTarget = goal\.fiberTargetG \?\? FIBRE_TARGET_G;/);
  assert.match(rings, /target: fibreTarget, progress: fibre \/ fibreTarget, closed: fibre >= fibreTarget/);
  assert.match(rings, /goal\.proteinTargetG \?\? DEFAULT_PROTEIN_G/);

  const data = read('src/components/bloom/bloom-data.ts');
  assert.match(data, /kitchenRequest<[\s\S]*?>\(DAILY_BLOOM_QUERY,/);
  assert.match(data, /goal: goalFrom\(data\.myProfile\?\.goal \?\? null\)/);
  assert.match(data, /hideNumbers: hidesNumbers\(data\)/);
  assert.doesNotMatch(data, /query DailyBloom/);

  const screen = read('src/screens/bloom-nutrition-screen.tsx');
  assert.match(screen, /<DailyBloomCard [^>]*mealTarget=\{todayView\.goal\.calorieTarget === null\} hideNumbers=\{state\.data\?\.hideNumbers \?\? false\}/);
  assert.match(screen, /<EnergyCard [\s\S]*?target=\{todayView\.goal\.calorieTarget\}[\s\S]*?hideNumbers=\{state\.data\?\.hideNumbers \?\? false\} \/>/);
  assert.match(screen, /ringsFor\(chosen, goal\)/);

  const today = read('src/components/bloom/today-view.tsx');
  assert.match(today, /const keep = !hideNumbers \|\| \(ring\.key === 'fuel' && mealTarget\);/);
  assert.match(today, /hidden\.ringClosed : hidden\.ringOpen/);
  assert.match(today, /const hide = hideNumbers && !!target;/);
  assert.match(today, /\{hide \? null : <View style=\{\{ position: 'absolute'/);
  assert.match(today, /\{logged && !hide \? <View/);
  // The gauge itself (progress) is always drawn when there is a target.
  assert.match(today, /<EnergyGauge progress=\{progress\} size=\{70\} \/>/);

  const progress = read('src/screens/bloom-progress-screen.tsx');
  assert.match(progress, /metricKey === 'fiberG' \? state\.data\.goal\.fiberTargetG \?\? null/);
  assert.match(progress, /state\.data\?\.hideNumbers \? eatingPlanMessages\[language\]\.hidden\.goal/);
});

test('the recipe panel uses the same targets and hides its share-of-goal figures', () => {
  const panel = read('src/components/nutrition-panel.tsx');
  assert.match(panel, /kitchenRequest<NutritionGoalAnswer>\(NUTRITION_GOAL_QUERY, \{\}, false\)/);
  assert.match(panel, /cachedGoal = goalWithPreference\(data\)/);
  assert.match(panel, /const hideGoalNumbers = !!goal\?\.hideNumbers;/);
  assert.match(panel, /\{goalPct !== null && !hideGoalNumbers && <AppText/);
  assert.match(panel, /\{goalPct !== null && hideGoalNumbers && <View/);
  assert.doesNotMatch(panel, /query NutritionGoal/);
  // The recipe detail screen passes the shared goal to the panel.
  assert.match(read('src/screens/connected-recipes-screen.tsx'), /<NutritionPanel nutrition=\{recipe\.nutrition\} language=\{language\} goal=\{goal\} \/>/);
});

test('the eating-plan screen has the switch; it saves through the API and forgets the cached goal', () => {
  const screen = read('src/screens/eating-plan-screen.tsx');
  assert.match(screen, /<HideNutritionNumbers saved=\{!!data\.preferences\?\.hideNutritionNumbers\} disabled=\{busy\} \/>/);
  assert.doesNotMatch(screen, /mutation|query \w|setHideNutritionNumbers/);
  const control = read('src/components/hide-nutrition-numbers.tsx');
  assert.match(control, /await setHideNutritionNumbers\(kitchenRequest, next\)/);
  assert.match(control, /forgetNutritionGoal\(\);/);
  assert.match(control, /if \(lock\.current\) return;/);
  assert.match(control, /setChosen\(!next\); setFailed\(true\);/);
  assert.match(control, /accessibilityLabel=\{t\.label\}/);
  assert.doesNotMatch(control, /copy\(|\? '[^']*[؀-ۿ]/);
});

test('the food diary keeps what the person logged', () => {
  for (const file of ['src/app/food-diary.tsx', 'src/screens/food-log-screen.tsx']) {
    assert.ok(fs.existsSync(file), file);
    assert.doesNotMatch(read(file), /hideNumbers|hideNutritionNumbers|HideNutritionNumbers/, file);
  }
});
