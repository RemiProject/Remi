const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { BackendError } = require('../src/services/backend-core.ts');
const {
  BodyDataCheckError, WEIGHT_LOSS_FLOOR_KCAL, agreeAndSaveMeasurements, bodyDataErrorKind, bodyDataErrorMessage, bodyDataMessages,
  healthOperations, saveGoal, saveMeasurements,
} = require('../src/services/body-data.ts');

const consent = () => new BackendError('Agree to store body data before using it.', undefined, ['BODY_DATA_CONSENT_REQUIRED'], undefined, { });
const notOffered = (reason) => new BackendError('This eating plan is not available.', undefined, ['EATING_PLAN_NOT_OFFERED'], undefined, { reason });
const invalidBody = () => new BackendError('The birth date is not valid.', undefined, ['INVALID_BODY_DATA']);
const ARABIC = /[؀-ۿ]/;

test('maps each body-data and eligibility error to its message in English and Arabic', () => {
  const cases = [
    [consent(), 'BODY_DATA_CONSENT_REQUIRED', 'Agree to store body data before saving it.', 'يُرجى الموافقة على تخزين بيانات الجسم قبل حفظها.'],
    [notOffered('ADULT_CONFIRMATION_REQUIRED'), 'ADULT_CONFIRMATION_REQUIRED', 'Confirm that you are 18 or older to set nutrition goals.', 'يُرجى تأكيد أن عمرك ١٨ عامًا أو أكثر لتحديد أهداف التغذية.'],
    [notOffered('ADULTS_ONLY'), 'ADULTS_ONLY', 'Nutrition goals are available to adults only, so they cannot be set for this account yet.', 'أهداف التغذية متاحة للبالغين فقط، لذا لا يمكن تحديدها لهذا الحساب حاليًا.'],
    [notOffered('BELOW_CALORIE_FLOOR'), 'BELOW_CALORIE_FLOOR', 'For weight loss, the daily calorie target must be at least 1,200 kcal.', 'لإنقاص الوزن، يجب ألا يقل هدف السعرات اليومي عن ١٢٠٠ سعرة حرارية.'],
    [invalidBody(), 'INVALID_BODY_DATA', 'Some body data is not valid. Check the values and try again.', 'بعض بيانات الجسم غير صالحة. يُرجى التحقق من القيم والمحاولة مرة أخرى.'],
  ];
  for (const [error, kind, en, ar] of cases) {
    assert.equal(bodyDataErrorKind(error), kind);
    assert.equal(bodyDataErrorMessage(error, 'en'), en);
    assert.equal(bodyDataErrorMessage(error, 'ar'), ar);
    assert.match(ar, ARABIC);
    assert.doesNotMatch(en, ARABIC);
  }
  assert.deepEqual(Object.keys(bodyDataMessages).sort(), cases.map(([, kind]) => kind).sort());
});

test('leaves every other error to the existing message', () => {
  for (const error of [notOffered('SOMETHING_NEW'), notOffered(undefined), new BackendError('Unavailable', 503), new BackendError('x', undefined, ['EATING_PLAN_MANUAL_REQUIRED'], undefined, { reason: 'ADULTS_ONLY' }),
    new Error('Enter a whole-number calorie target.'), 'boom', null]) {
    assert.equal(bodyDataErrorKind(error), null);
    assert.equal(bodyDataErrorMessage(error, 'ar'), null);
  }
  assert.equal(bodyDataErrorMessage(new BodyDataCheckError('BELOW_CALORIE_FLOOR'), 'ar'), bodyDataMessages.BELOW_CALORIE_FLOOR.ar);
});

test('the Health operations validate against the backend schema, including confirmedAdult', () => {
  const { buildSchema, parse, validate, isInputObjectType, getNamedType } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(fs.readFileSync('../backend/schema.graphql', 'utf8'));
  for (const [name, operation] of Object.entries(healthOperations)) assert.deepEqual(validate(schema, parse(operation)), [], name);
  const goalInput = schema.getType('SetGoalInputType');
  assert.ok(isInputObjectType(goalInput));
  assert.equal(getNamedType(goalInput.getFields().confirmedAdult.type).name, 'Boolean');
  const profileInput = schema.getType('UpdateProfileInputType').getFields();
  assert.ok(profileInput.heightCm && profileInput.weightKg);
  assert.ok(schema.getType('MyProfileType').getFields().bodyDataConsented);
});

function fakeRequest(...answers) {
  const calls = [];
  const request = async (query, variables, householdScoped) => {
    calls.push({ query, variables, householdScoped });
    const answer = answers.shift();
    if (answer instanceof Error) throw answer;
    return answer ?? {};
  };
  return { request, calls };
}

test('measurements: a consent refusal asks for consent; agreeing records it and retries the save once', async () => {
  const input = { heightCm: '170', weightKg: '70.5' };
  const first = fakeRequest(consent());
  assert.equal(await saveMeasurements(first.request, input), 'consent');
  assert.deepEqual(first.calls, [{ query: healthOperations.saveProfile, variables: { input }, householdScoped: false }]);

  const agreed = fakeRequest({}, {});
  await agreeAndSaveMeasurements(agreed.request, input);
  assert.deepEqual(agreed.calls.map(call => call.query), [healthOperations.recordConsent, healthOperations.saveProfile]);
  assert.deepEqual(agreed.calls[1].variables, { input });

  // A second refusal after agreeing is an error, not another consent prompt or another retry.
  const refusedAgain = fakeRequest({}, consent());
  await assert.rejects(agreeAndSaveMeasurements(refusedAgain.request, input), error => bodyDataErrorKind(error) === 'BODY_DATA_CONSENT_REQUIRED');
  assert.equal(refusedAgain.calls.length, 2);

  assert.equal(await saveMeasurements(fakeRequest({}).request, input), 'saved');
  await assert.rejects(saveMeasurements(fakeRequest(invalidBody()).request, input), error => bodyDataErrorKind(error) === 'INVALID_BODY_DATA');
});

test('goals: asks for the adult confirmation, then resends with confirmedAdult true', async () => {
  const input = { goalType: 'MAINTAIN', calorieTarget: 2000 };
  const first = fakeRequest(notOffered('ADULT_CONFIRMATION_REQUIRED'));
  assert.equal(await saveGoal(first.request, input), 'confirm');
  assert.deepEqual(first.calls, [{ query: healthOperations.saveGoal, variables: { input }, householdScoped: false }]);

  const confirmed = fakeRequest({});
  assert.equal(await saveGoal(confirmed.request, input, true), 'saved');
  assert.deepEqual(confirmed.calls[0].variables, { input: { ...input, confirmedAdult: true } });

  // After confirming, an adults-only answer is shown, never another confirmation.
  await assert.rejects(saveGoal(fakeRequest(notOffered('ADULT_CONFIRMATION_REQUIRED')).request, input, true), error => bodyDataErrorKind(error) === 'ADULT_CONFIRMATION_REQUIRED');
  await assert.rejects(saveGoal(fakeRequest(notOffered('ADULTS_ONLY')).request, input), error => bodyDataErrorKind(error) === 'ADULTS_ONLY');
  await assert.rejects(saveGoal(fakeRequest(notOffered('ADULTS_ONLY')).request, input, true), error => bodyDataErrorKind(error) === 'ADULTS_ONLY');
});

test('goals: Lose Weight under 1,200 kcal is refused on the device before any request', async () => {
  assert.equal(WEIGHT_LOSS_FLOOR_KCAL, 1200);
  const below = fakeRequest();
  await assert.rejects(saveGoal(below.request, { goalType: 'LOSE_WEIGHT', calorieTarget: 1199 }, true), error => bodyDataErrorKind(error) === 'BELOW_CALORIE_FLOOR');
  assert.equal(below.calls.length, 0);
  for (const input of [{ goalType: 'LOSE_WEIGHT', calorieTarget: 1200 }, { goalType: 'LOSE_WEIGHT' }, { goalType: 'MAINTAIN', calorieTarget: 1000 }]) {
    const ok = fakeRequest({});
    assert.equal(await saveGoal(ok.request, input), 'saved');
    assert.equal(ok.calls.length, 1);
  }
});

test('Health screen wires the consent card and the adult confirmation through the helpers', () => {
  const code = fs.readFileSync('src/screens/connected-health-screen.tsx', 'utf8');
  // The editors use the helpers; no inline updateProfile or setGoal mutation is left on the screen.
  assert.match(code, /import \{ agreeAndSaveMeasurements, bodyDataErrorMessage, saveGoal, saveMeasurements \} from '@\/services\/body-data';/);
  assert.doesNotMatch(code, /updateProfile\(input|setGoal\(input/);
  // Measurements: a consent refusal opens the card instead of reporting success; agree retries; Not now saves nothing.
  assert.match(code, /await saveMeasurements\(kitchenRequest, profileInput\) === 'consent'\) \{ setConsentFor\(profileInput\); return false; \}/);
  assert.match(code, /await agreeAndSaveMeasurements\(kitchenRequest, consentFor\)/);
  assert.match(code, /finally \{ setConsentFor\(null\); \}/);
  assert.match(code, /label=\{copy\('Not now', 'ليس الآن'\)\} variant="text" disabled=\{action\.busy\} onPress=\{\(\) => setConsentFor\(null\)\}/);
  assert.match(code, /action\.run\(saveMeasures, saved => saved === false \? null : copy\('Measurements saved\.'/);
  for (const text of ['Store your body measurements?', 'هل تريد حفظ قياسات جسمك؟', 'Remi needs your permission to store body data', 'يحتاج ريمي إلى إذنك بتخزين بيانات الجسم', 'Agreeing is optional, and you can delete this data later.', 'الموافقة اختيارية، ويمكنك حذف هذه البيانات لاحقًا.', 'I agree, save measurements', 'أوافق، احفظ القياسات']) {
    assert.ok(code.includes(text), text);
  }
  // Goals: a confirmation refusal opens the 18+ card; confirming resends with confirmedAdult.
  assert.match(code, /await saveGoal\(kitchenRequest, goalInput, confirmedAdult\) === 'confirm'\) \{ setConfirmingAdult\(true\); return false; \}/);
  assert.match(code, /action\.run\(\(\) => saveGoals\(true\), copy\('Goals saved\.'/);
  assert.match(code, /action\.run\(\(\) => saveGoals\(\), saved => saved === false \? null : copy\('Goals saved\.'/);
  for (const text of ['Confirm you are 18 or older', 'تأكيد أن عمرك ١٨ عامًا أو أكثر', 'Remi will remember this confirmation for your account', 'سيحفظ ريمي هذا التأكيد في حسابك', 'I am 18 or older', 'عمري ١٨ عامًا أو أكثر']) {
    assert.ok(code.includes(text), text);
  }
  // The brand is Remi / ريمي in the new texts, and the whole-number checks are localized too.
  assert.doesNotMatch(code, /Remy/);
  assert.ok(code.includes("copy('Enter a whole-number calorie target.', 'أدخل هدف سعرات بعدد صحيح.')"));
  assert.ok(code.includes("copy('Enter a whole-number protein target.', 'أدخل هدف بروتين بعدد صحيح.')"));
  // Every refusal is shown in the person's language.
  assert.match(code, /const localized = \(error: unknown\) => \{ const message = bodyDataErrorMessage\(error, language\);/);
  assert.equal((code.match(/throw localized\(error\)/g) ?? []).length, 3);
});

test('useAction can skip the success message when an action only opened a further step', () => {
  const code = fs.readFileSync('src/screens/connected-ui.tsx', 'utf8');
  assert.match(code, /success\?: string \| \(\(result: unknown\) => string \| null\)/);
  assert.match(code, /const text = typeof success === 'function' \? success\(result\) : success;/);
  assert.match(code, /setMessage\(text \?\? null\)/);
});
