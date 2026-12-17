const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { barcodeAmountValid, barcodeReviewBlocker, barcodeReviewMessages } = require('../src/domain/barcode-review.ts');

test('a recognised package without a food match explains the next step instead of leaving a dead button', () => {
  assert.equal(barcodeReviewBlocker({ foodChosen: false, amount: '400' }), 'chooseFood');
  assert.equal(barcodeReviewBlocker({ foodChosen: true, amount: '' }), 'amount');
  assert.equal(barcodeReviewBlocker({ foodChosen: true, amount: '0' }), 'amount');
  assert.equal(barcodeReviewBlocker({ foodChosen: true, amount: '1.2345' }), 'amount');
  assert.equal(barcodeReviewBlocker({ foodChosen: true, amount: '0.5' }), null);
  assert.equal(barcodeAmountValid(' 750 '), true);
  for (const language of ['en', 'ar']) for (const key of ['packageFound', 'chooseFood', 'amount']) assert.ok(barcodeReviewMessages[language][key], `${language}.${key}`);
  assert.match(barcodeReviewMessages.ar.chooseFood, /[؀-ۿ]/u);
});

test('the review puts match, amount and confirm above the nutrition label, and the mode switch never waits for a match', () => {
  const source = fs.readFileSync('src/screens/scan-screen.tsx', 'utf8');
  const found = source.slice(source.indexOf("if (phase.name === 'found')"), source.indexOf("const scanning = phase.name === 'scanning'"));
  const confirm = found.indexOf("c('Add to kitchen', 'أضف إلى المطبخ')"), label = found.indexOf("c('Nutrition label', 'الملصق الغذائي')");
  assert.ok(confirm > 0 && label > 0 && confirm < label, 'confirm control renders before the long label');
  assert.match(found, /disabled=\{busy \|\| blocker !== null\}/);
  assert.match(found, /review\[blocker\]/, 'a disabled confirm shows why');
  assert.match(found, /variant="secondary" disabled=\{busy\}\s*\n\s*onPress=\{\(\) => \{ if \(forLog\)/, 'switching between kitchen and log is always available');
  assert.equal((found.match(/c\('In Remi this is'/g) ?? []).length, 1, 'one match section only');
});
