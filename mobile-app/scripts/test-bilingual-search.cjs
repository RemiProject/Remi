// Bilingual search: every live list search matches English and Arabic names whatever the app language,
// folds Arabic spelling variants, ranks Home/Cookbook/Planner results, and keeps display names in the app language.
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);

const { normalizeSearchText, searchRank, matchesSearch, rankBySearch, SearchRank } = require('../src/utils/search-text.ts');
const { normalizeCatalogSearch } = require('../../backend/src/modules/catalog/domain/search-text.ts');
const { backendKitchenView, backendFoodName, backendFoodSearchNames } = require('../src/utils/backend-kitchen-view.ts');
const { visibleShoppingItems } = require('../src/utils/backend-shopping-view.ts');
const { recipeName } = require('../src/i18n/recipe-names.ts');
const { rankRecipesBySearch, recipeNameMatches } = require('../src/utils/recipe-search.ts');
const { foodName } = require('../src/i18n/catalog-food-names.ts');

const stock = (id, name, extra = {}) => ({ id, foodId: id, name, quantity: '1', unitId: 'kg', storageId: 'refrigerator', backendUnit: 'KILOGRAM',
  backendStorageLocation: 'FRIDGE', readOnly: false, expirationDate: '2026-06-05', version: 1, ...extra });

test('agrees with the backend normalizer on Arabic letters, marks, digits and invisible characters', () => {
  const inputs = [];
  for (let code = 0x0600; code <= 0x06ff; code++) inputs.push(`\u0628${String.fromCodePoint(code)}\u0628`);
  for (const code of [0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202e, 0x2066, 0x2069, 0x061c, 0xfeff]) inputs.push(`a${String.fromCodePoint(code)}b`);
  inputs.push('\u0623\u0631\u0632 \u0628\u0633\u0645\u062A\u064A', 'Tomato  Paste', '\uFEB7\uFE8E\uFEF1');
  const differences = inputs.filter(input => normalizeCatalogSearch(input) !== normalizeSearchText(input));
  assert.deepEqual(differences.map(input => [...input].map(char => char.codePointAt(0).toString(16)).join(' ')), []);
});

test('normalizeSearchText folds Arabic spelling variants, digits, marks, case, accents and spacing', () => {
  for (const [input, output] of [
    ['أرز', 'ارز'], ['إرز', 'ارز'], ['آرز', 'ارز'], ['ٱرز', 'ارز'],
    ['قهوة', 'قهوه'], ['مستشفى', 'مستشفي'], ['شای', 'شاي'],
    ['سُكَّر', 'سكر'], ['عـــسل', 'عسل'],
    ['٧ أب', '7 اب'], ['۱۲۳', '123'],
    ['\u2066طماطم\u2069\u200F', 'طماطم'], ['\uFEB7\uFE8E\uFEF1', 'شاي'],
    ['  Crème   BRÛLÉE ', 'creme brulee'], ['Tomato\tPASTE', 'tomato paste'],
  ]) assert.equal(normalizeSearchText(input), output, input);
  // Hamza on waw or yeh is a different letter, not a spelling variant.
  assert.equal(normalizeSearchText('مؤكد'), 'مؤكد');
  assert.equal(normalizeSearchText('جبنة رومي مائل'), 'جبنه رومي مائل');
});

test('searchRank: exact, prefix, word prefix (including the Arabic article), contains, or no match', () => {
  assert.equal(searchRank(['Rice'], ' RICE '), SearchRank.exact);
  assert.equal(searchRank(['Rice flour'], 'rice'), SearchRank.prefix);
  assert.equal(searchRank(['Brown rice'], 'rice'), SearchRank.wordPrefix);
  assert.equal(searchRank(['Mac-and-cheese'], 'cheese'), SearchRank.wordPrefix);
  assert.equal(searchRank(['أرز بسمتي'], 'بسمتي'), SearchRank.wordPrefix);
  assert.equal(searchRank(['صلصة الطماطم'], 'طماطم'), SearchRank.wordPrefix);
  assert.equal(searchRank(['Licorice'], 'rice'), SearchRank.contains);
  assert.equal(searchRank(['Oil'], 'rice'), null);
  // The best rank across all names wins, and an Arabic query matches with any alef/taa form.
  assert.equal(searchRank(['Long grain rice', 'أرز'], 'ارز'), SearchRank.exact);
  assert.equal(searchRank(['Coffee', 'قهوة'], 'قهوه'), SearchRank.exact);
  // Missing names are ignored; an empty query (or one that is only marks) matches everything.
  assert.equal(searchRank([null, undefined, '', 'Oil'], 'oil'), SearchRank.exact);
  assert.equal(searchRank(['Oil'], '   '), SearchRank.exact);
  assert.equal(matchesSearch(['Oil'], '\u0640\u064E'), true);
});

test('rankBySearch keeps only matches, best first, and keeps the given order for ties and empty queries', () => {
  const items = ['Licorice', 'Brown rice', 'Rice flour', 'Oil', 'Wild rice', 'Rice'];
  assert.deepEqual(rankBySearch(items, 'rice', name => [name]), ['Rice', 'Rice flour', 'Brown rice', 'Wild rice', 'Licorice']);
  const all = rankBySearch(items, '  ', name => [name]);
  assert.deepEqual(all, items);
  assert.notEqual(all, items, 'returns a copy, never the caller array');
});

test('Kitchen matches English and Arabic names in both app languages and keeps the chosen sort', () => {
  const tomato = stock('tomato', 'tomato', { expirationDate: '2026-06-05' });
  const paste = stock('paste', 'tomato paste', { expirationDate: '2026-06-01', arabicName: 'معجون طماطم' });
  const oil = stock('oil', 'olive oil', { arabicName: 'زيت زيتون' });
  const items = [tomato, paste, oil], before = JSON.stringify(items);
  for (const language of ['en', 'ar']) {
    // Arabic from the catalog alias, Arabic from the static map, and English: all match in either language.
    assert.deepEqual(backendKitchenView(items, 'زيت', 'all', 'name', false, '2026-06-01', language).map(i => i.id), ['oil'], language);
    assert.deepEqual(backendKitchenView(items, 'olive', 'all', 'name', false, '2026-06-01', language).map(i => i.id), ['oil'], language);
    assert.deepEqual(backendKitchenView([tomato], 'طماطم', 'all', 'name', false, '2026-06-01', language).map(i => i.id), ['tomato'], language);
    // Expiry sort is the user's choice: the soonest batch stays first even though "tomato" is the exact match.
    assert.deepEqual(backendKitchenView(items, 'tomato', 'all', 'expiry', false, '2026-06-01', language).map(i => i.id), ['paste', 'tomato'], language);
    assert.deepEqual(backendKitchenView(items, 'nothing', 'all', 'name', false, '2026-06-01', language), [], language);
  }
  // Name sort still orders by the displayed name.
  assert.deepEqual(backendKitchenView(items, 'tomato', 'all', 'name', false, '2026-06-01', 'en').map(i => i.id), ['tomato', 'paste']);
  // Display names stay in the app language even when the match came from the other one.
  assert.equal(backendFoodName(oil, 'en'), 'Olive oil');
  assert.equal(backendFoodName(oil, 'ar'), 'زيت زيتون');
  assert.deepEqual(backendFoodSearchNames(tomato), ['tomato', '', 'طماطم']);
  assert.equal(JSON.stringify(items), before);
});

test('recipes match English and Arabic titles whatever the app language, best match first', () => {
  const recipes = [
    { id: 'molokhia', name: 'Molokhia with Chicken' },
    { id: 'broth', name: 'Chicken Broth with Vegetables' },
    { id: 'pasta', name: 'Roasted tomato pasta' },
  ];
  assert.deepEqual(rankRecipesBySearch(recipes, 'دجاج').map(r => r.id), ['broth', 'molokhia'], 'word prefix before contains');
  assert.deepEqual(rankRecipesBySearch(recipes, 'chicken').map(r => r.id), ['broth', 'molokhia'], 'prefix before word prefix');
  assert.deepEqual(rankRecipesBySearch(recipes, 'ملوخيه').map(r => r.id), ['molokhia'], 'ة/ه folded');
  assert.deepEqual(rankRecipesBySearch(recipes, 'باستا').map(r => r.id), ['pasta']);
  assert.deepEqual(rankRecipesBySearch(recipes, '').map(r => r.id), ['molokhia', 'broth', 'pasta']);
  assert(recipeNameMatches('Molokhia with Chicken', 'ملوخية'));
  assert(recipeNameMatches('Molokhia with Chicken', 'MOLOKHIA'));
  // A household recipe with one name matches only that name; titles shown stay in the app language.
  assert(recipeNameMatches('طبق العائلة', 'العائله'));
  assert(!recipeNameMatches('Family special', 'دجاج'));
  assert.equal(recipeName('Molokhia with Chicken', 'en'), 'Molokhia with Chicken');
  assert.equal(recipeName('Molokhia with Chicken', 'ar'), 'ملوخية بالدجاج');
});

test('shopping list matches both languages, applies the status filter and keeps list order', () => {
  const items = [
    { id: '1', foodName: 'olive oil', status: 'PURCHASED' },
    { id: '2', foodName: 'tomato', status: 'NEEDED' },
    { id: '3', foodName: 'tomato paste', status: 'NEEDED' },
  ];
  // "tomato paste" is صلصة طماطم in Arabic, so both tomato rows match; ة/ه is folded.
  assert.deepEqual(visibleShoppingItems(items, 'طماطم', 'NEEDED').map(i => i.id), ['2', '3']);
  assert.deepEqual(visibleShoppingItems(items, 'صلصه', 'NEEDED').map(i => i.id), ['3']);
  assert.deepEqual(visibleShoppingItems(items, ' TOMATO ', 'NEEDED').map(i => i.id), ['2', '3']);
  assert.deepEqual(visibleShoppingItems(items, 'زيت', 'NEEDED'), []);
  assert.deepEqual(visibleShoppingItems(items, 'زيت', 'ALL').map(i => i.id), ['1']);
  assert.deepEqual(visibleShoppingItems(items, '', 'ALL').map(i => i.id), ['1', '2', '3']);
  assert.deepEqual(visibleShoppingItems(items, 'زيت', 'PURCHASED').map(i => i.id), ['1']);
  assert.deepEqual(visibleShoppingItems(items, 'OLIVE', 'PURCHASED').map(i => i.id), ['1']);
  assert.deepEqual(visibleShoppingItems(items, 'طماطم', 'PURCHASED'), []);
  assert.equal(foodName('tomato', 'en'), 'tomato');
});

test('every live search uses the shared bilingual matchers, not the app language', () => {
  const source = file => fs.readFileSync(`src/${file}`, 'utf8');
  for (const file of ['screens/home-screen.tsx', 'screens/connected-recipes-screen.tsx', 'screens/connected-planner-screen.tsx']) {
    assert.match(source(file), /rankRecipesBySearch\(/, file);
  }
  assert.match(source('screens/home-screen.tsx'), /rankBySearch\(kitchen\.items, query, backendFoodSearchNames\)/);
  assert.match(source('screens/connected-recipes-screen.tsx'), /rankRecipesBySearch\(filterRecipes\(all, tab\), query\)/);
  assert.match(source('screens/connected-shopping-screen.tsx'), /visibleShoppingItems\(list\.items, query, filter\)/);
  for (const file of ['screens/home-screen.tsx', 'screens/connected-recipes-screen.tsx', 'screens/connected-planner-screen.tsx', 'screens/connected-shopping-screen.tsx']) {
    assert.doesNotMatch(source(file), /\.includes\(query|recipeNameMatches\(/, file);
  }
  // Some tests load the name maps with Node's own TypeScript support, which needs import-free modules.
  for (const file of ['i18n/recipe-names.ts', 'i18n/catalog-food-names.ts']) assert.doesNotMatch(source(file), /^import /m, file);
});
