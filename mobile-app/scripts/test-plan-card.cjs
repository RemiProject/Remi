// The "Your plan" card on the Nutrition Today view: its states, its targets and its strings in both languages.
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { planCardView, PLAN_TARGET_KEYS } = require('../src/domain/plan-card.ts');
const { eatingPlanMessages } = require('../src/i18n/eating-plan.ts');
const targets = require('../src/services/nutrition-targets.ts');

const { en, ar } = eatingPlanMessages;
const calculated = { goalType: 'MAINTAIN', targetSource: 'CALCULATED', calorieTarget: 2344, proteinTargetG: 56, fiberTargetG: 33 };
const values = view => view.targets.map(target => target.value);
const labels = view => view.targets.map(target => target.label);

test('without a goal the card invites the person to choose a plan', () => {
  assert.deepEqual(planCardView(en, null, 'en', false), { kind: 'choose', eyebrow: 'Your plan', title: 'Choose an eating plan',
    body: 'Balanced, Muscle gain or Weight loss: daily calorie, protein and fibre targets that suit you.', action: 'See the plans' });
  assert.deepEqual(planCardView(ar, null, 'ar', true), { kind: 'choose', eyebrow: 'خطتك', title: 'اختر خطة تغذية',
    body: 'متوازنة أو بناء العضلات أو إنقاص الوزن: أهداف يومية للسعرات والبروتين والألياف تناسبك.', action: 'اطّلع على الخطط' });
  // The invitation names the three presets exactly as the eating-plan screen does.
  for (const copy of [en, ar]) for (const preset of Object.values(copy.presets)) assert.ok(copy.planCard.chooseBody.includes(preset.name), preset.name);
});

test('a calculated plan shows its preset name and the three daily targets', () => {
  const english = planCardView(en, calculated, 'en', false);
  assert.equal(english.kind, 'plan');
  assert.equal(english.eyebrow, 'Your plan'); assert.equal(english.title, 'Balanced'); assert.equal(english.action, 'Change');
  assert.deepEqual(english.targets.map(target => target.key), [...PLAN_TARGET_KEYS]);
  assert.deepEqual(labels(english), ['Daily calories', 'Protein', 'Fibre']);
  assert.deepEqual(values(english), ['2,344 kcal', '56 g', '33 g']);
  const arabic = planCardView(ar, calculated, 'ar', false);
  assert.equal(arabic.title, 'متوازنة'); assert.equal(arabic.action, 'تغيير');
  assert.deepEqual(labels(arabic), ['السعرات اليومية', 'البروتين', 'الألياف']);
  assert.deepEqual(values(arabic), ['٢٣٤٤ سعرة', '٥٦ جم', '٣٣ جم']);
  for (const value of values(arabic)) assert.doesNotMatch(value, /[0-9]/);
  assert.equal(planCardView(en, { ...calculated, goalType: 'GAIN_MUSCLE' }, 'en', false).title, 'Muscle gain');
  assert.equal(planCardView(ar, { ...calculated, goalType: 'LOSE_WEIGHT' }, 'ar', false).title, 'إنقاص الوزن');
});

test('typed-in targets, and older goals, show "Your targets"; a missing target says Not set', () => {
  const manual = { goalType: 'MAINTAIN', targetSource: 'MANUAL', calorieTarget: 1900, proteinTargetG: null, fiberTargetG: null };
  const english = planCardView(en, manual, 'en', false);
  assert.equal(english.title, 'Your targets');
  assert.deepEqual(values(english), ['1,900 kcal', 'Not set', 'Not set']);
  const arabic = planCardView(ar, manual, 'ar', false);
  assert.equal(arabic.title, 'أهدافك');
  assert.deepEqual(values(arabic), ['١٩٠٠ سعرة', 'غير محدد', 'غير محدد']);
  // A goal saved before eating plans has no target source.
  assert.equal(planCardView(en, { ...manual, targetSource: null }, 'en', false).title, 'Your targets');
});

test('with numbers hidden the card names the targets without numbers', () => {
  for (const [copy, language] of [[en, 'en'], [ar, 'ar']]) {
    const view = planCardView(copy, calculated, language, true);
    assert.equal(view.kind, 'plan');
    assert.deepEqual(values(view), [null, null, null]);
    assert.deepEqual(labels(view), [copy.figures.calorieTarget, copy.figures.proteinTargetG, copy.figures.fiberTargetG]);
    assert.equal(view.title, copy.presets.BALANCED.name);
  }
});

test('the card strings exist in English and Modern Standard Arabic', () => {
  assert.deepEqual(Object.keys(ar.planCard).sort(), Object.keys(en.planCard).sort());
  assert.deepEqual(en.planCard, { eyebrow: 'Your plan', yourTargets: 'Your targets', notSet: 'Not set', change: 'Change', chooseTitle: 'Choose an eating plan',
    chooseBody: 'Balanced, Muscle gain or Weight loss: daily calorie, protein and fibre targets that suit you.', chooseAction: 'See the plans' });
  for (const [key, text] of Object.entries(ar.planCard)) { assert.match(text, /[\u0600-\u06FF]/, key); assert.doesNotMatch(text, /[0-9]/, key); }
  for (const [key, text] of Object.entries(en.planCard)) assert.doesNotMatch(text, /[\u0600-\u06FF]/, key);
  assert.equal(ar.planCard.chooseTitle, 'اختر خطة تغذية');
});

test('Bloom loads the plan with its goal type and source, and the query validates against the schema', () => {
  const { buildSchema, parse, validate } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(fs.readFileSync('../backend/schema.graphql', 'utf8'));
  assert.deepEqual(validate(schema, parse(targets.DAILY_BLOOM_QUERY)), []);
  assert.match(targets.DAILY_BLOOM_QUERY, /goal \{ goalType targetSource calorieTarget proteinTargetG fiberTargetG \}/);
  assert.deepEqual(targets.planFrom({ ...calculated }), calculated);
  assert.deepEqual(targets.planFrom({ calorieTarget: 2000, proteinTargetG: null }), { goalType: null, targetSource: null, calorieTarget: 2000, proteinTargetG: null, fiberTargetG: null });
  assert.equal(targets.planFrom(null), null);
  assert.equal(targets.planFrom(undefined), null);
  const data = fs.readFileSync('src/components/bloom/bloom-data.ts', 'utf8');
  assert.match(data, /plan: planFrom\(data\.myProfile\?\.goal \?\? null\),/);
});
