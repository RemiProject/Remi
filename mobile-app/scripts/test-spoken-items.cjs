const fs = require('node:fs'), test = require('node:test'), assert = require('node:assert/strict'), ts = require('typescript'), path = require('node:path');
function load(file) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', code)(id => id === './receipt-parser' ? load(path.join('src/domain', 'receipt-parser.ts')) : require(id), exports);
  return exports;
}
const { parseSpokenItems, splitSpokenList } = load('src/domain/spoken-items.ts');
const brief = text => parseSpokenItems(text).items.map(i => [i.name, i.count, i.counted, i.size && `${i.size.amount} ${i.size.unit}`]);

test('an English shopping sentence becomes items with amounts', () => {
  assert.deepEqual(brief('I bought two tomatoes, a litre of milk and some basil'), [
    ['tomatoes', 2, true, null], ['milk', 1, false, '1 LITER'], ['basil', 1, false, null],
  ]);
  assert.deepEqual(brief('500g chicken breast, 2 kilos of rice, half a kilo of onions, a dozen eggs'), [
    ['chicken breast', 1, false, '500 GRAM'], ['rice', 1, false, '2 KILOGRAM'], ['onions', 1, false, '0.5 KILOGRAM'], ['eggs', 12, true, null],
  ]);
  assert.deepEqual(brief('3 bottles of water then 2 cans of tuna plus 1.5l juice'), [
    ['water', 3, true, null], ['tuna', 2, true, null], ['juice', 1, false, '1.5 LITER'],
  ]);
});

test('Egyptian Arabic, with the joined «و» and Arabic digits', () => {
  assert.deepEqual(brief('اشتريت كيلو طماطم و٢ لتر لبن وعلبة جبنة'), [
    ['طماطم', 1, false, '1 KILOGRAM'], ['لبن', 1, false, '2 LITER'], ['جبنة', 1, true, null],
  ]);
  assert.deepEqual(brief('نص كيلو بصل، تلاتة رغيف عيش وشوية نعناع'), [
    ['بصل', 1, false, '0.5 KILOGRAM'], ['عيش', 3, true, null], ['نعناع', 1, false, null],
  ]);
});

test('food log phrasing and empty input', () => {
  assert.deepEqual(brief('I ate a banana and had two cups... and 200 grams of yogurt'), [
    ['banana', 1, true, null], ['cups', 2, true, null], ['yogurt', 1, false, '200 GRAM'],
  ]);
  assert.deepEqual(brief(''), []);
  assert.deepEqual(brief('and, then, 3'), []);
  assert.deepEqual(splitSpokenList('milk & eggs'), ['milk', 'eggs']);
});

test('the result is a receipt-shaped parse the review screen accepts', () => {
  const parse = parseSpokenItems('two tomatoes');
  assert.deepEqual(Object.keys(parse).sort(), ['check', 'date', 'ignored', 'items', 'store', 'subtotal', 'total']);
  assert.equal(parse.items[0].unitPrice, null);
  assert.equal(parse.items[0].raw, 'two tomatoes');
});
