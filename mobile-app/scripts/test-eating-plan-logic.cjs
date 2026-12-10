const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { BackendError } = require('../src/services/backend-core.ts');
const plan = require('../src/domain/eating-plan.ts');
const api = require('../src/services/eating-plan-api.ts');
const { arabicDigits, eatingPlanMessages, issueMessage, missingFieldsMessage } = require('../src/i18n/eating-plan.ts');

const { stepFromPreview, stepFromError, calculatedPlanInput, manualPlanInput, normalizeNumber, birthYearRange } = plan;
const YEAR = 2026;
const emptyForm = { weightKg: '', heightCm: '', birthYear: '', sex: null, activityLevel: null };
const preview = (fields) => ({ preset: 'BALANCED', goalType: null, targetSource: null, reason: null, missingFields: [], ageYears: null, restingKcal: null,
  needsKcal: null, calorieTarget: null, calorieAdjustment: null, proteinPerKg: null, proteinTargetG: null, fiberTargetG: null, ...fields });
const refused = (code, details = {}) => new BackendError('refused', 422, [code], undefined, details);

test('operations validate against the backend schema', () => {
  const { buildSchema, parse, validate } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(fs.readFileSync('../backend/schema.graphql', 'utf8'));
  for (const [name, operation] of Object.entries(api.eatingPlanOperations)) assert.deepEqual(validate(schema, parse(operation)), [], name);
  // Every preview field the app reads exists on the preview type, and the input types take what the builders send.
  const previewFields = Object.keys(schema.getType('EatingPlanPreviewType').getFields()).sort();
  assert.deepEqual(Object.keys(preview({ status: 'MANUAL' })).filter(key => key !== 'status' && key !== 'preset').concat('preset', 'status').sort(), previewFields);
  assert.deepEqual(Object.keys(schema.getType('EatingPlanInputType').getFields()).sort(), ['body', 'confirmedAdult', 'deficitKcal', 'manual', 'preset', 'proteinPerKg']);
  assert.deepEqual(Object.keys(schema.getType('EatingPlanBodyInputType').getFields()).sort(), [...plan.BODY_FIELDS].sort());
  assert.deepEqual(Object.keys(schema.getType('ManualTargetsInputType').getFields()).sort(), ['calorieTarget', 'proteinTargetG']);
  const values = (name) => schema.getType(name).getValues().map(value => value.name).sort();
  assert.deepEqual(values('EatingPlanPreset'), [...plan.EATING_PLAN_PRESETS].sort());
  assert.deepEqual(values('Gender'), [...plan.SEX_OPTIONS].sort());
  assert.deepEqual(values('ActivityLevel'), [...plan.ACTIVITY_LEVELS].sort());
  assert.deepEqual(values('EatingPlanStatus'), ['CALCULATED', 'MANUAL', 'MANUAL_REQUIRED', 'NOT_OFFERED']);
});

test('API calls send the right operation, variables and no household', async () => {
  const calls = [];
  const answers = {
    [api.eatingPlanOperations.state]: { myProfile: { bodyDataConsented: true, profile: null, goal: null } },
    [api.eatingPlanOperations.preview]: { previewEatingPlan: preview({ status: 'MANUAL' }) },
    [api.eatingPlanOperations.save]: { saveEatingPlan: { goalType: 'MAINTAIN' } },
  };
  const request = async (query, variables, householdScoped) => { calls.push({ query, variables, householdScoped }); return answers[query] ?? {}; };
  const input = { preset: 'BALANCED', manual: { calorieTarget: 2000 } };
  assert.deepEqual(await api.loadEatingPlanState(request), { bodyDataConsented: true, profile: null, goal: null });
  assert.equal((await api.previewEatingPlan(request, input)).status, 'MANUAL');
  assert.equal((await api.saveEatingPlan(request, input)).goalType, 'MAINTAIN');
  await api.recordBodyDataConsent(request);
  await api.deleteBodyData(request);
  const ops = api.eatingPlanOperations;
  assert.deepEqual(calls.map(call => [call.query, call.variables]), [[ops.state, {}], [ops.preview, { input }], [ops.save, { input }], [ops.recordConsent, {}], [ops.deleteBodyData, {}]]);
  assert.ok(calls.every(call => call.householdScoped === false));
});

// One case per row of the outcome table: the preview result and the matching refused save lead to the same step.
const rows = [
  ['CALCULATED: targets ready', preview({ status: 'CALCULATED', calorieTarget: 2400 }), null, 'READY'],
  ['MANUAL: typed-in targets ready', preview({ status: 'MANUAL', calorieTarget: 1800 }), null, 'READY'],
  ['minor evidence', preview({ status: 'NOT_OFFERED', reason: 'ADULTS_ONLY' }), refused('EATING_PLAN_NOT_OFFERED', { reason: 'ADULTS_ONLY' }), 'ADULTS_ONLY'],
  ['no adult evidence', preview({ status: 'NOT_OFFERED', reason: 'ADULT_CONFIRMATION_REQUIRED' }), refused('EATING_PLAN_NOT_OFFERED', { reason: 'ADULT_CONFIRMATION_REQUIRED' }), 'CONFIRM_ADULT'],
  ['weight loss under 1,200 kcal (manual or calculated)', preview({ status: 'NOT_OFFERED', reason: 'BELOW_CALORIE_FLOOR' }), refused('EATING_PLAN_NOT_OFFERED', { reason: 'BELOW_CALORIE_FLOOR' }), 'BELOW_FLOOR'],
  ['calculated without consent', preview({ status: 'MANUAL_REQUIRED', reason: 'NO_BODY_DATA' }), refused('EATING_PLAN_MANUAL_REQUIRED', { reason: 'NO_BODY_DATA', missing: [] }), 'CONSENT'],
  ['sex OTHER or PREFER_NOT_TO_SAY', preview({ status: 'MANUAL_REQUIRED', reason: 'SEX_NOT_SPECIFIED' }), refused('EATING_PLAN_MANUAL_REQUIRED', { reason: 'SEX_NOT_SPECIFIED', missing: [] }), 'MANUAL'],
  ['extreme body values', preview({ status: 'MANUAL_REQUIRED', reason: 'IMPLAUSIBLE_RESULT' }), refused('EATING_PLAN_MANUAL_REQUIRED', { reason: 'IMPLAUSIBLE_RESULT', missing: [] }), 'MANUAL'],
  ['calculation for adults only (kept for completeness)', preview({ status: 'MANUAL_REQUIRED', reason: 'CALCULATION_ADULTS_ONLY' }), refused('EATING_PLAN_MANUAL_REQUIRED', { reason: 'CALCULATION_ADULTS_ONLY' }), 'MANUAL'],
];

test('every preview outcome and refused save maps to its next step', () => {
  for (const [name, result, error, kind] of rows) {
    assert.equal(stepFromPreview(result).kind, kind, `preview: ${name}`);
    if (error) assert.equal(stepFromError(error).kind, kind, `save: ${name}`);
  }
  assert.equal(stepFromPreview(rows[0][1]).preview.calorieTarget, 2400);
  assert.equal(stepFromPreview(preview({ status: 'MANUAL_REQUIRED', reason: 'SEX_NOT_SPECIFIED' })).reason, 'SEX_NOT_SPECIFIED');
});

test('missing fields come from the preview or the refused save, in a fixed order', () => {
  const fromPreview = stepFromPreview(preview({ status: 'MANUAL_REQUIRED', reason: 'MISSING_FIELDS', missingFields: ['sex', 'weightKg', 'unknown'] }));
  assert.deepEqual(fromPreview, { kind: 'BODY_FIELDS', missing: ['weightKg', 'sex'] });
  assert.deepEqual(stepFromError(refused('EATING_PLAN_MANUAL_REQUIRED', { reason: 'MISSING_FIELDS', missing: ['activityLevel', 'birthYear'] })), { kind: 'BODY_FIELDS', missing: ['birthYear', 'activityLevel'] });
  assert.equal(stepFromPreview(preview({ status: 'MANUAL_REQUIRED', reason: 'MISSING_FIELDS', missingFields: [] })).kind, 'ERROR');
});

test('consent refusals, invalid values and unknown answers', () => {
  assert.deepEqual(stepFromError(new BackendError('Agree first', 403, ['BODY_DATA_CONSENT_REQUIRED'])), { kind: 'CONSENT' });
  for (const code of ['INVALID_BODY_DATA', 'INVALID_EATING_PLAN_INPUT', 'INVALID_PROTEIN_PER_KG', 'INVALID_DEFICIT', 'INVALID_CALORIE_TARGET', 'INVALID_PROTEIN_TARGET']) {
    assert.deepEqual(stepFromError(refused(code)), { kind: 'INVALID', code });
  }
  for (const error of [refused('EATING_PLAN_NOT_OFFERED', { reason: 'NEW_REASON' }), refused('EATING_PLAN_MANUAL_REQUIRED', {}), new BackendError('down', 503), new Error('x'), null, 'x']) {
    assert.deepEqual(stepFromError(error), { kind: 'ERROR' });
  }
  assert.deepEqual(stepFromPreview(preview({ status: 'NOT_OFFERED', reason: 'NEW_REASON' })), { kind: 'ERROR' });
  assert.deepEqual(stepFromPreview(preview({ status: 'SOMETHING_ELSE' })), { kind: 'ERROR' });
});

test('calculated input sends only the body fields filled in, never manual targets, and confirmedAdult only when given', () => {
  assert.deepEqual(calculatedPlanInput('BALANCED', emptyForm, YEAR), { ok: true, input: { preset: 'BALANCED' } });
  const full = calculatedPlanInput('WEIGHT_LOSS', { weightKg: '72.25', heightCm: '177.5', birthYear: '1990', sex: 'FEMALE', activityLevel: 'MODERATE' }, YEAR, true);
  assert.deepEqual(full, { ok: true, input: { preset: 'WEIGHT_LOSS', body: { weightKg: '72.25', heightCm: '177.5', birthYear: 1990, sex: 'FEMALE', activityLevel: 'MODERATE' }, confirmedAdult: true } });
  assert.ok(!('manual' in full.input));
  // Sex OTHER is sent as chosen; the backend answers SEX_NOT_SPECIFIED for the calculation.
  assert.deepEqual(calculatedPlanInput('BALANCED', { ...emptyForm, sex: 'OTHER' }, YEAR).input.body, { sex: 'OTHER' });
  assert.ok(!('confirmedAdult' in calculatedPlanInput('BALANCED', emptyForm, YEAR, false).input));
});

test('device checks: weight 10-500 kg with 2 decimals, height 50-260 cm with 1 decimal, birth year in range', () => {
  const check = (fields) => calculatedPlanInput('BALANCED', { ...emptyForm, ...fields }, YEAR);
  for (const weightKg of ['10', '500', '72.25', '٧٢٫٥']) assert.equal(check({ weightKg }).ok, true, weightKg);
  for (const weightKg of ['9.99', '500.01', '72.255', '-70', 'abc', '70.']) assert.deepEqual(check({ weightKg }), { ok: false, issues: { weightKg: 'WEIGHT_RANGE' } }, weightKg);
  for (const heightCm of ['50', '260', '177.5', '١٧٧']) assert.equal(check({ heightCm }).ok, true, heightCm);
  for (const heightCm of ['49.9', '260.1', '177.55']) assert.deepEqual(check({ heightCm }), { ok: false, issues: { heightCm: 'HEIGHT_RANGE' } }, heightCm);
  assert.deepEqual(birthYearRange(YEAR), { min: 1906, max: 2026 });
  for (const birthYear of ['1906', '2026', '١٩٩٠']) assert.equal(check({ birthYear }).ok, true, birthYear);
  for (const birthYear of ['1905', '2027', '1990.5', '90']) assert.deepEqual(check({ birthYear }), { ok: false, issues: { birthYear: 'BIRTH_YEAR_RANGE' } }, birthYear);
  assert.deepEqual(birthYearRange(2010), { min: 1900, max: 2010 });
  assert.deepEqual(check({ weightKg: '5', heightCm: '300' }).issues, { weightKg: 'WEIGHT_RANGE', heightCm: 'HEIGHT_RANGE' });
  assert.equal(normalizeNumber(' ٧٢٫٥ '), '72.5');
  assert.equal(normalizeNumber('۱۸۰,۵'), '180.5');
});

test('manual input never carries body data and enforces targets and the weight-loss floor', () => {
  const ok = manualPlanInput('MUSCLE_GAIN', { calorieTarget: '3000', proteinTargetG: '150' }, true);
  assert.deepEqual(ok, { ok: true, input: { preset: 'MUSCLE_GAIN', manual: { calorieTarget: 3000, proteinTargetG: 150 }, confirmedAdult: true } });
  assert.ok(!('body' in ok.input));
  assert.deepEqual(manualPlanInput('BALANCED', { calorieTarget: '', proteinTargetG: '90' }), { ok: true, input: { preset: 'BALANCED', manual: { proteinTargetG: 90 } } });
  assert.deepEqual(manualPlanInput('BALANCED', { calorieTarget: ' ', proteinTargetG: '' }), { ok: false, issues: { form: 'TARGET_REQUIRED' } });
  assert.deepEqual(manualPlanInput('WEIGHT_LOSS', { calorieTarget: '1199', proteinTargetG: '' }), { ok: false, issues: { calorieTarget: 'BELOW_CALORIE_FLOOR' } });
  assert.equal(manualPlanInput('WEIGHT_LOSS', { calorieTarget: '1200', proteinTargetG: '' }).ok, true);
  assert.equal(manualPlanInput('BALANCED', { calorieTarget: '1000', proteinTargetG: '' }).ok, true);
  assert.deepEqual(manualPlanInput('BALANCED', { calorieTarget: '499', proteinTargetG: '1001' }).issues, { calorieTarget: 'CALORIE_RANGE', proteinTargetG: 'PROTEIN_RANGE' });
  assert.deepEqual(manualPlanInput('BALANCED', { calorieTarget: '1800.5', proteinTargetG: '0' }).issues, { calorieTarget: 'CALORIE_RANGE', proteinTargetG: 'PROTEIN_RANGE' });
  assert.equal(manualPlanInput('BALANCED', { calorieTarget: '٢٠٠٠', proteinTargetG: '' }).input.manual.calorieTarget, 2000);
});

test('copy: both languages have every message, Arabic is Arabic, and the brand is Remi / ريمي', () => {
  const { en, ar } = eatingPlanMessages;
  const keys = (value, path = '') => typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, child]) => keys(child, `${path}.${key}`)) : [path];
  assert.deepEqual(keys(ar).sort(), keys(en).sort());
  const strings = (value) => typeof value === 'string' ? [value] : typeof value === 'object' && value !== null ? Object.values(value).flatMap(strings) : [];
  for (const text of strings(en)) { assert.ok(text.trim()); assert.doesNotMatch(text, /[؀-ۿ]/, text); }
  for (const text of strings(ar)) { assert.ok(text.trim()); if (text.trim() !== '،') assert.match(text, /[؀-ۿ]/, text); }
  const all = JSON.stringify([en, ar]);
  assert.doesNotMatch(all, /\bRemy\b/);
  assert.match(all, /\bRemi\b/);
  assert.ok(all.includes('ريمي'));
  for (const language of [en, ar]) {
    for (const preset of plan.EATING_PLAN_PRESETS) assert.ok(language.presets[preset].name && language.presets[preset].description);
    for (const sex of plan.SEX_OPTIONS) assert.ok(language.sex[sex]);
    for (const level of plan.ACTIVITY_LEVELS) assert.ok(language.activity[level]);
    for (const reason of ['SEX_NOT_SPECIFIED', 'IMPLAUSIBLE_RESULT', 'CALCULATION_ADULTS_ONLY']) assert.ok(language.manual[reason]);
    for (const issue of ['WEIGHT_RANGE', 'HEIGHT_RANGE', 'BIRTH_YEAR_RANGE', 'TARGET_REQUIRED', 'CALORIE_RANGE', 'PROTEIN_RANGE', 'BELOW_CALORIE_FLOOR']) {
      assert.ok(issueMessage(language, issue, { min: 1906, max: 2026 }));
    }
  }
  assert.equal(issueMessage(en, 'BIRTH_YEAR_RANGE', birthYearRange(YEAR)), 'Enter a birth year from 1906 to 2026.');
  assert.equal(issueMessage(ar, 'BIRTH_YEAR_RANGE', birthYearRange(YEAR)), 'أدخل سنة ميلاد بين ١٩٠٦ و٢٠٢٦.');
  assert.equal(arabicDigits(1906), '١٩٠٦');
  assert.equal(arabicDigits('2,026 kcal'), '٢,٠٢٦ kcal');
  // Arabic copy never shows Western digits; the general invalid message covers a refused mixed input.
  for (const text of strings(ar)) assert.doesNotMatch(text, /[0-9]/, text);
  assert.ok(!('invalidCodes' in en) && !('invalidCodes' in ar));
  assert.equal(missingFieldsMessage(en, ['weightKg', 'sex']), 'Add the missing details to calculate your targets: Weight (kg), Sex.');
  assert.equal(missingFieldsMessage(ar, ['weightKg', 'sex']), 'أضف البيانات الناقصة لحساب أهدافك: الوزن (كجم)، الجنس.');
});
