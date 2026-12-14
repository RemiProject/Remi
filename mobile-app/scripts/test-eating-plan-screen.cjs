const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const flow = require('../src/domain/eating-plan-flow.ts');
const { eatingPlanMessages } = require('../src/i18n/eating-plan.ts');

const YEAR = 2026;
const filled = { weightKg: '72.5', heightCm: '177', birthYear: '1990', sex: 'MALE', activityLevel: 'LIGHT' };
const forms = { body: filled, manual: { calorieTarget: '2000', proteinTargetG: '' } };
const preview = (fields) => ({ status: 'CALCULATED', preset: 'BALANCED', goalType: 'MAINTAIN', targetSource: 'CALCULATED', reason: null, missingFields: [], ageYears: 36,
  restingKcal: 1700, needsKcal: 2350, calorieTarget: 2350, calorieAdjustment: 0, proteinPerKg: 1.2, proteinTargetG: 87, fiberTargetG: 33, ...fields });

test('the screen opens on the preset matching the saved goal', () => {
  assert.equal(flow.presetForGoal('MAINTAIN'), 'BALANCED');
  assert.equal(flow.presetForGoal('GAIN_MUSCLE'), 'MUSCLE_GAIN');
  assert.equal(flow.presetForGoal('LOSE_WEIGHT'), 'WEIGHT_LOSS');
  for (const other of ['CUSTOM', null, undefined, '']) assert.equal(flow.presetForGoal(other), 'BALANCED');
});

test('saved body data becomes form text; unknown values stay empty', () => {
  assert.deepEqual(flow.bodyFormFromProfile(null), flow.emptyBodyForm);
  assert.deepEqual(flow.bodyFormFromProfile({ heightCm: '177.0', weightKg: '72.50', birthYear: 1990, gender: 'FEMALE', activityLevel: 'ACTIVE' }),
    { weightKg: '72.50', heightCm: '177.0', birthYear: '1990', sex: 'FEMALE', activityLevel: 'ACTIVE' });
  assert.deepEqual(flow.bodyFormFromProfile({ heightCm: null, weightKg: null, birthYear: null, gender: 'UNKNOWN', activityLevel: null }), flow.emptyBodyForm);
});

test('plan request: body data only after consent, manual targets only in manual mode, confirmation passed through', () => {
  const options = { consented: true, confirmedAdult: false, localYear: YEAR };
  const calculated = flow.planRequest('calculate', 'BALANCED', forms, options);
  assert.deepEqual(calculated, { ok: true, input: { preset: 'BALANCED', body: { weightKg: '72.5', heightCm: '177', birthYear: 1990, sex: 'MALE', activityLevel: 'LIGHT' } } });
  // Without consent nothing body-related is sent, so the preview asks for consent instead of the backend refusing.
  assert.deepEqual(flow.planRequest('calculate', 'BALANCED', forms, { ...options, consented: false }), { ok: true, input: { preset: 'BALANCED' } });
  const manual = flow.planRequest('manual', 'WEIGHT_LOSS', forms, { ...options, confirmedAdult: true });
  assert.deepEqual(manual, { ok: true, input: { preset: 'WEIGHT_LOSS', manual: { calorieTarget: 2000 }, confirmedAdult: true } });
  assert.ok(!('body' in manual.input));
  const bad = flow.planRequest('calculate', 'BALANCED', { ...forms, body: { ...filled, birthYear: '2027' } }, options);
  assert.deepEqual(flow.issuesOf(bad), { birthYear: 'BIRTH_YEAR_RANGE' });
  assert.deepEqual(flow.issuesOf(calculated), {});
  assert.deepEqual(flow.issuesOf(flow.planRequest('manual', 'BALANCED', { ...forms, manual: flow.emptyManualForm }, options)), { form: 'TARGET_REQUIRED' });
});

test('ready figures: targets always, estimated needs only for a calculated plan, numbers in the person\'s digits', () => {
  assert.deepEqual(flow.figuresFor(preview({})).map(row => [row.key, row.value, row.unit]),
    [['calorieTarget', 2350, 'kcal'], ['proteinTargetG', 87, 'grams'], ['fiberTargetG', 33, 'grams'], ['needsKcal', 2350, 'kcal']]);
  const manual = preview({ status: 'MANUAL', targetSource: 'MANUAL', needsKcal: 2100, proteinTargetG: null, fiberTargetG: 28, calorieTarget: 1800 });
  assert.deepEqual(flow.figuresFor(manual).map(row => row.key), ['calorieTarget', 'fiberTargetG']);
  assert.equal(flow.formatFigure(2350, 'en'), '2,350');
  assert.equal(flow.formatFigure(2350.4, 'ar'), '٢٣٥٠');
  for (const key of ['calorieTarget', 'proteinTargetG', 'fiberTargetG', 'needsKcal', 'kcal', 'grams']) {
    assert.ok(eatingPlanMessages.en.figures[key] && eatingPlanMessages.ar.figures[key], key);
  }
  assert.deepEqual(Object.keys(eatingPlanMessages.ar.modes), ['calculate', 'manual']);
  assert.match(eatingPlanMessages.ar.modes.calculate, /[؀-ۿ]/);
});

test('the /eating-plan route is registered and reachable from Health', () => {
  assert.equal(fs.readFileSync('src/app/eating-plan.tsx', 'utf8'), "export { default } from '@/screens/eating-plan-screen';\n");
  const layout = fs.readFileSync('src/app/_layout.tsx', 'utf8');
  const protectedBlock = layout.slice(layout.indexOf('<Stack.Protected guard={!!user}'), layout.indexOf('</Stack.Protected>'));
  assert.match(protectedBlock, /<Stack\.Screen name="eating-plan" \/>/);
  assert.match(fs.readFileSync('src/screens/connected-health-screen.tsx', 'utf8'), /router\.push\('\/eating-plan'\)/);
  assert.match(fs.readFileSync('scripts/test-audit-regressions.cjs', 'utf8'), /'src\/app\/eating-plan\.tsx'/);
});

test('the screen uses only the 4b modules for plans, blocks double saves, and never calls deleteBodyData itself', () => {
  const screen = fs.readFileSync('src/screens/eating-plan-screen.tsx', 'utf8');
  assert.match(screen, /from '@\/services\/eating-plan-api'/);
  assert.match(screen, /from '@\/domain\/eating-plan'/);
  assert.match(screen, /from '@\/i18n\/eating-plan'/);
  assert.match(screen, /kitchenRequest/);
  assert.doesNotMatch(screen, /deleteBodyData|mutation|query \w|setGoal|updateProfile/);
  assert.doesNotMatch(screen, /copy\(/, 'all text comes from i18n/eating-plan');
  // Save only from a READY preview, at most once, and buttons disabled while a request runs.
  assert.match(screen, /if \(step\?\.kind !== 'READY' \|\| !shown\?\.input \|\| saved\) return null;/);
  assert.match(screen, /saveEatingPlan\(kitchenRequest, shown\.input\)/);
  assert.match(screen, /<Button label=\{t\.actions\.save\} disabled=\{busy\}/);
  assert.match(screen, /<Button label=\{t\.actions\.preview\}[^>]*disabled=\{busy\}/);
  // The birth-year range uses the device's local year.
  assert.match(screen, /birthYearRange\(new Date\(\)\.getFullYear\(\)\)/);
  // Every step has its own rendering.
  for (const kind of ['READY', 'CONFIRM_ADULT', 'CONSENT', 'BODY_FIELDS', 'MANUAL', 'BELOW_FLOOR', 'INVALID', 'ADULTS_ONLY']) assert.match(screen, new RegExp(`case '${kind}'`), kind);
  assert.match(screen, /default: return <Card>\{alert\(t\.error\)\}<\/Card>;/);
});

test('only body fields that differ from the saved profile are sent', () => {
  const saved = { weightKg: '72.50', heightCm: '177.0', birthYear: 1990, gender: 'MALE', activityLevel: 'LIGHT' };
  const unchanged = { weightKg: '72.5', heightCm: '177', birthYear: '١٩٩٠', sex: 'MALE', activityLevel: 'LIGHT' };
  assert.deepEqual(flow.changedBodyFields(unchanged, saved), flow.emptyBodyForm);
  assert.deepEqual(flow.changedBodyFields({ ...unchanged, weightKg: '٧٢٫٥٠' }, saved), flow.emptyBodyForm);
  assert.deepEqual(flow.changedBodyFields({ ...unchanged, weightKg: '71', activityLevel: 'ACTIVE' }, saved),
    { ...flow.emptyBodyForm, weightKg: '71', activityLevel: 'ACTIVE' });
  // A new birth year is sent; the same one is not, so the backend keeps the exact birth date.
  assert.deepEqual(flow.changedBodyFields({ ...unchanged, birthYear: '1991' }, saved), { ...flow.emptyBodyForm, birthYear: '1991' });
  // Invalid text is still sent, so the device check reports it under its field.
  assert.deepEqual(flow.changedBodyFields({ ...unchanged, heightCm: '177.55' }, saved).heightCm, '177.55');
  // Nothing saved yet: everything filled in is sent.
  assert.deepEqual(flow.changedBodyFields(unchanged, null), unchanged);
  assert.deepEqual(flow.changedBodyFields({ ...unchanged, sex: 'FEMALE' }, { ...saved, gender: null, weightKg: null }),
    { ...flow.emptyBodyForm, weightKg: '72.5', sex: 'FEMALE' });
  const request = flow.planRequest('calculate', 'BALANCED', { body: flow.changedBodyFields(unchanged, saved), manual: flow.emptyManualForm },
    { consented: true, confirmedAdult: false, localYear: YEAR });
  assert.deepEqual(request, { ok: true, input: { preset: 'BALANCED' } });
});

test('a saved manual plan opens in manual mode with its targets filled in', () => {
  assert.deepEqual(flow.initialPlanForm({ targetSource: 'MANUAL', calorieTarget: 1800, proteinTargetG: 90 }),
    { mode: 'manual', manual: { calorieTarget: '1800', proteinTargetG: '90' } });
  assert.deepEqual(flow.initialPlanForm({ targetSource: 'MANUAL', calorieTarget: null, proteinTargetG: 120 }),
    { mode: 'manual', manual: { calorieTarget: '', proteinTargetG: '120' } });
  assert.deepEqual(flow.initialPlanForm({ targetSource: 'CALCULATED', calorieTarget: 2400, proteinTargetG: 96 }), { mode: 'calculate', manual: flow.emptyManualForm });
  assert.deepEqual(flow.initialPlanForm(null), { mode: 'calculate', manual: flow.emptyManualForm });
  const screen = fs.readFileSync('src/screens/eating-plan-screen.tsx', 'utf8');
  assert.match(screen, /const initial = initialPlanForm\(data\?\.goal \?\? null\);/);
  assert.match(screen, /const mode = chosenMode \?\? initial\.mode;/);
  assert.match(screen, /const manual = editedManual \?\? initial\.manual;/);
  assert.match(screen, /body: changedBodyFields\(body, data\?\.profile \?\? null\)/);
});

test('the Your plan card is the eating-plan entry on the Nutrition tab; the Energy card no longer links to it', () => {
  // The Nutrition tab, /garden and /progress render bloom-nutrition-screen, whose Today view shows the cards.
  assert.equal(fs.readFileSync('src/app/(tabs)/nutrition.tsx', 'utf8').trim(), "export { default } from '@/screens/bloom-nutrition-screen';");
  const screen = fs.readFileSync('src/screens/bloom-nutrition-screen.tsx', 'utf8');
  // Right under Daily Bloom, before Log food and the Energy card.
  assert.match(screen, /<DailyBloomCard [^]*?\/>\s*\{\/\*[^]*?\*\/\}\s*<PlanCard plan=\{state\.data\?\.plan \?\? null\} hideNumbers=\{state\.data\?\.hideNumbers \?\? false\} \/>\s*<LogFoodButton/);
  assert.ok(screen.indexOf('<PlanCard') < screen.indexOf('<EnergyCard'));
  assert.equal(screen.match(/<PlanCard\b/g).length, 1);

  const view = fs.readFileSync('src/components/bloom/today-view.tsx', 'utf8');
  const energy = view.slice(view.indexOf('export function EnergyCard('), view.indexOf('export function HydrationCard('));
  assert.ok(energy.length > 0, 'found EnergyCard');
  // No Change plan link and no Choose button: the caption stays, plain.
  assert.doesNotMatch(energy, /eating-plan|entry\.change|entry\.choose|<Pressable/);
  assert.match(energy, /: <AppText variant="caption" muted>\{entry\.noGoal\}<\/AppText>\}/);
  assert.doesNotMatch(energy, /My Health|صحتي|router\.push\('\/health'\)/);

  const card = view.slice(view.indexOf('export function PlanCard('), view.indexOf('export function BentoPair('));
  assert.ok(card.length > 0, 'found PlanCard');
  assert.match(card, /const view = planCardView\(eatingPlanMessages\[language\], plan, language, hideNumbers\);/);
  assert.match(card, /const open = \(\) => router\.push\('\/eating-plan'\);/);
  assert.equal(card.match(/onPress=\{open\}/g).length, 2);
  // Without a goal: a filled cobalt primary button. With one: Change, and the targets in a right-to-left aware row.
  assert.match(card, /if \(view\.kind === 'choose'\)[^]*?backgroundColor: palette\.cobalt[^]*?color: palette\.onCobalt[^]*?\{view\.action\}/);
  assert.match(card, /direction: ar \? 'rtl' : 'ltr', flexDirection: 'row', gap: 8 \}\}>\s*\{view\.targets\.map/);
  assert.match(card, /\{target\.value \? <AppText[^]*?\{target\.value\}<\/AppText> : null\}/);
  assert.doesNotMatch(card, /copy\(|\? '[^']*[\u0600-\u06FF]/);

  assert.match(fs.readFileSync('src/screens/connected-health-screen.tsx', 'utf8'), /copy\('Open eating plan', 'فتح خطة التغذية'\)[^\n]*router\.push\('\/eating-plan'\)/);
  const { en, ar } = eatingPlanMessages;
  assert.deepEqual(en.entry, { choose: 'Choose an eating plan', change: 'Change plan', noGoal: 'No calorie goal yet.' });
  assert.deepEqual(ar.entry, { choose: 'اختر خطة تغذية', change: 'تغيير الخطة', noGoal: 'لا يوجد هدف للسعرات بعد.' });
});
