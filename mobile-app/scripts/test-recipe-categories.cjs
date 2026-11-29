const fs = require('node:fs'), test = require('node:test'), assert = require('node:assert/strict'), ts = require('typescript');
function load(file) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', code)(id => id === '@/domain/nutrition' ? load('src/domain/nutrition.ts') : id === '@/domain/vegan-recipes' ? load('src/domain/vegan-recipes.ts') : require(id), exports);
  return exports;
}
const { RECIPE_CATEGORIES, inCategory, categoriesWithRecipes, sortRecipes } = load('src/domain/recipe-categories.ts');

// The real catalogue names: the second column of backend/data/recipes.csv.
const names = fs.readFileSync('../backend/data/recipes.csv', 'utf8').split('\n').slice(2).filter(Boolean).map(line => {
  const cells = []; let cell = '', quoted = false;
  for (const ch of line) { if (ch === '"') quoted = !quoted; else if (ch === ',' && !quoted) { cells.push(cell); cell = ''; } else cell += ch; }
  return cells[1];
});

test('every category the row offers has at least 5 catalogue recipes', () => {
  const shown = categoriesWithRecipes(names.map(name => ({ name })));
  assert.deepEqual(shown.map(c => c.key), RECIPE_CATEGORIES.map(c => c.key));
});

test('dishes land on the expected shelves', () => {
  assert.ok(inCategory('Ful Medames', 'breakfast') && inCategory('Ful Medames', 'vegan'));
  assert.ok(inCategory('Koshari', 'vegan') && inCategory('Koshari', 'lunch'));
  assert.ok(!inCategory('Mango Lassi', 'vegan') && inCategory('Mango Lassi', 'smoothies'), 'dairy is not vegan');
  assert.ok(!inCategory('Egyptian Grilled Chicken', 'vegan') && inCategory('Egyptian Grilled Chicken', 'lunch'));
  assert.ok(!inCategory('Koshari Tomato Sauce (Salsa)', 'lunch') && !inCategory('Rice Pudding (Roz bel Laban)', 'lunch'), 'sauces and puddings are not lunch');
  assert.ok(!inCategory('Lentil Soup', 'unknown'));
});

test('sorting keeps recipes with missing data last instead of treating it as 0', () => {
  const full = (calories, proteinG) => ({ calories, proteinG, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0, countedIngredients: 3, totalIngredients: 3, incompleteNutrients: [] });
  const recipes = [
    { name: 'B', prepTimeMin: null, cookTimeMin: null, nutrition: null },
    { name: 'A', prepTimeMin: 10, cookTimeMin: 30, nutrition: full(700, 40) },
    { name: 'C', prepTimeMin: 5, cookTimeMin: 0, nutrition: full(200, 8) },
  ];
  assert.deepEqual(sortRecipes(recipes, 'quickest').map(r => r.name), ['C', 'A', 'B']);
  assert.deepEqual(sortRecipes(recipes, 'lightest').map(r => r.name), ['C', 'A', 'B']);
  assert.deepEqual(sortRecipes(recipes, 'protein').map(r => r.name), ['A', 'C', 'B']);
  assert.deepEqual(sortRecipes(recipes, 'name').map(r => r.name), ['A', 'B', 'C']);
  assert.deepEqual(sortRecipes(recipes, 'recommended').map(r => r.name), ['B', 'A', 'C']);
});

test('every dish has a full 48 × 48 icon that only uses its own colours', () => {
  const { PIXEL_FOOD_ART } = load('src/components/pixel-food-art.ts');
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  for (const { key } of RECIPE_CATEGORIES) {
    const art = PIXEL_FOOD_ART[key];
    assert.ok(art, `${key} has no icon`);
    assert.equal(art.rows.length, 48, key);
    for (const row of art.rows) { assert.equal(row.length, 48, key); for (const ch of row) assert.ok(ch === '.' || chars.indexOf(ch) < art.colors.length, `${key}: ${ch}`); }
  }
});
