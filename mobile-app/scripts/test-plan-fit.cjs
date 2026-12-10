// Step 6: one short "why this recipe" line on suggestion cards, from planFitReasons and planFitCautions.
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { planFitLine, planFitHasCaution, planFitFields, PLAN_FIT_SEPARATOR } = require('../src/domain/plan-fit.ts');
const { eatingPlanMessages } = require('../src/i18n/eating-plan.ts');
const { recipeReadOperations } = require('../src/repositories/graphql-recipe-repository.ts');
const { nutritionFields } = require('../src/domain/nutrition.ts');

const read = file => fs.readFileSync(file, 'utf8');
const en = eatingPlanMessages.en.planFit, ar = eatingPlanMessages.ar.planFit;
const fit = (planFitBand, planFitReasons = [], planFitCautions = []) => ({ planFitBand, planFitReasons, planFitCautions });

test('reasons and a caution make one short line in English and Arabic', () => {
  assert.equal(planFitLine(en, fit('GREAT', ['HIGH_PROTEIN', 'FITS_MEAL'])), 'High protein · Fits your meal');
  assert.equal(planFitLine(ar, fit('GREAT', ['HIGH_PROTEIN', 'FITS_MEAL'])), 'بروتين عالٍ · تناسب وجبتك');
  assert.equal(planFitLine(en, fit('GOOD', ['FITS_MEAL'], ['LARGE_PORTION'])), 'Fits your meal · Large portion');
  assert.equal(planFitLine(ar, fit('GOOD', ['FITS_MEAL'], ['LARGE_PORTION'])), 'تناسب وجبتك · حصة كبيرة');
  assert.equal(planFitLine(en, fit('FAIR', [], ['LOW_PROTEIN'])), 'Low protein');
  assert.equal(planFitLine(ar, fit('FAIR', ['HIGH_FIBRE', 'LIGHT'])), 'ألياف عالية · خفيفة');
  assert.equal(PLAN_FIT_SEPARATOR, ' · ');
});

test('the line stays short: two reasons and one caution at most, unknown codes skipped', () => {
  assert.equal(planFitLine(en, fit('GREAT', ['HIGH_PROTEIN', 'FITS_MEAL', 'HIGH_FIBRE', 'LIGHT'], ['LARGE_PORTION', 'LOW_PROTEIN'])),
    'High protein · Fits your meal · Large portion');
  assert.equal(planFitLine(en, fit('GOOD', ['NEW_REASON', 'LIGHT'], ['NEW_CAUTION'])), 'Light');
  assert.equal(planFitLine(en, fit('GOOD', ['NEW_REASON'])), null);
});

test('nothing is shown without an active plan or when the server cannot tell', () => {
  for (const band of [null, undefined, 'UNKNOWN']) {
    assert.equal(planFitLine(en, fit(band, ['HIGH_PROTEIN'], ['LARGE_PORTION'])), null, String(band));
    assert.equal(planFitHasCaution(en, fit(band, [], ['LARGE_PORTION'])), false, String(band));
  }
  assert.equal(planFitLine(en, {}), null);
  assert.equal(planFitLine(en, fit('GOOD')), null);
  // Older nodes without the fields (e.g. a cached page) show nothing.
  assert.equal(planFitLine(en, { planFitBand: 'GOOD', planFitReasons: null, planFitCautions: null }), null);
  assert.equal(planFitHasCaution(en, fit('GOOD', ['LIGHT'], ['LOW_PROTEIN'])), true);
  assert.equal(planFitHasCaution(en, fit('GOOD', ['LIGHT'])), false);
});

test('every schema reason and caution has copy in both languages; Arabic has no Western digits', () => {
  const { buildSchema } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(read('../backend/schema.graphql'));
  const values = name => schema.getType(name).getValues().map(value => value.name).sort();
  assert.deepEqual(values('RecipePlanFitBand'), ['FAIR', 'GOOD', 'GREAT', 'UNKNOWN']);
  for (const copy of [en, ar]) {
    assert.deepEqual(Object.keys(copy.reasons).sort(), values('RecipePlanFitReason'));
    assert.deepEqual(Object.keys(copy.cautions).sort(), values('RecipePlanFitCaution'));
  }
  for (const text of [...Object.values(ar.reasons), ...Object.values(ar.cautions)]) { assert.match(text, /[؀-ۿ]/); assert.doesNotMatch(text, /[0-9]/); }
  for (const text of [...Object.values(en.reasons), ...Object.values(en.cautions)]) assert.doesNotMatch(text, /[؀-ۿ]/);
  assert.equal(en.reasons.HIGH_PROTEIN, 'High protein'); assert.equal(ar.reasons.HIGH_PROTEIN, 'بروتين عالٍ');
  assert.equal(en.reasons.FITS_MEAL, 'Fits your meal'); assert.equal(ar.reasons.FITS_MEAL, 'تناسب وجبتك');
  assert.equal(en.cautions.LARGE_PORTION, 'Large portion'); assert.equal(ar.cautions.LARGE_PORTION, 'حصة كبيرة');
});

test('both suggestion queries request the plan-fit fields and validate against the backend schema', () => {
  const { buildSchema, parse, validate } = require('../../backend/node_modules/graphql');
  const schema = buildSchema(read('../backend/schema.graphql'));
  assert.equal(planFitFields, 'planFitBand planFitReasons planFitCautions');
  const card = read('src/components/bloom/recipe-recommendation-card.tsx');
  const template = card.match(/export const bloomRecipePickQuery = `([\s\S]*?)`;/)[1];
  assert.match(template, /safetyWarnings \$\{planFitFields\}/);
  const bloom = template.replace('${nutritionFields}', nutritionFields).replace('${planFitFields}', planFitFields);
  for (const [name, query] of [['RecipeSuggestions', recipeReadOperations.list], ['BloomRecipePick', bloom]]) {
    assert.match(query, /planFitBand planFitReasons planFitCautions/, name);
    assert.deepEqual(validate(schema, parse(query)), [], name);
  }
});

test('suggestion cards show the line once, on one truncated line, and keep their layout', () => {
  const card = read('src/components/recipe-card.tsx');
  assert.match(card, /\{fit && <AppText variant="caption" numberOfLines=\{1\} dir=\{textDir\}/);
  const list = read('src/screens/backend-recipes-screen.tsx');
  assert.match(list, /fit=\{planFitLine\(eatingPlanMessages\[language\]\.planFit, node\)\}/);
  const bloom = read('src/components/bloom/recipe-recommendation-card.tsx');
  assert.match(bloom, /const fit = pick \? planFitLine\(fitCopy, pick\) : null;/);
  assert.match(bloom, /\{fit \? <AppText variant="caption" numberOfLines=\{1\}/);
  // Only suggestion cards: the catalogue grid has no plan-fit data.
  assert.doesNotMatch(read('src/screens/connected-recipes-screen.tsx'), /planFit/);
});
