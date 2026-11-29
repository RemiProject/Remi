const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { placeOf, spriteOf, zoneOf, shelves, placeSummary, toUseFirst, freshness, isPlace } = require('../src/domain/kitchen-places.ts');
const { PIXEL_SHELF_ART } = require('../src/components/pixel-shelf-art.ts');

const item = (id, category, storage, quantity, days) => ({ id, foodId: id, name: id, category, quantity, backendStorageLocation: storage, days });
const days = food => food.days;

test('every sprite the shelves can ask for exists in the pixel art', () => {
  for (const category of ['Vegetables', 'Fruits', 'Dairy', 'Eggs', 'Meat', 'Poultry', 'Fish & Seafood', 'Grains', 'Legumes', 'Soy', 'Sweets', 'Beverages',
    'Spices, Herbs & Seasonings', 'Condiments, Sauces & Baking Aids', 'Oils & Fats', 'Tree Nuts', 'Peanuts', 'Seeds', null, 'Unknown'])
    assert.ok(PIXEL_SHELF_ART[spriteOf({ category, name: 'something new' })], category);
  for (const name of Object.keys(PIXEL_SHELF_ART)) assert.equal(PIXEL_SHELF_ART[name].rows.length, 48, name);
});

test('foods get a sprite that looks like them, by name first and category second', () => {
  const cases = {
    pasta: ['pasta', 'Grains'], spaghetti: ['pasta', 'Grains'], 'white rice': ['rice', 'Grains'], honey: ['honey', 'Sweets'], chocolate: ['chocolate', 'Sweets'],
    'dark chocolate': ['chocolate', 'Sweets'], onion: ['onion', 'Vegetables'], spinach: ['leafy', 'Vegetables'], tomato: ['tomato', 'Vegetables'], banana: ['banana', 'Fruits'],
    'orange juice': ['bottle', 'Beverages'], orange: ['orange', 'Fruits'], 'peanut butter': ['jam', 'Sweets'], butter: ['butter', 'Dairy'], 'butter beans': ['beans', 'Legumes'],
    'cheddar cheese': ['cheese', 'Dairy'], yogurt: ['yogurt', 'Dairy'], 'chocolate milk': ['milk', 'Dairy'], 'corned beef': ['steak', 'Meat'], 'ground beef': ['mince', 'Meat'],
    shrimp: ['shrimp', 'Fish & Seafood'], 'oyster mushroom': ['mushroom', 'Vegetables'], 'canned tuna': ['can', 'Fish & Seafood'], croissant: ['croissant', 'Grains'],
    'black pepper': ['spice', 'Spices, Herbs & Seasonings'], salt: ['salt', 'Spices, Herbs & Seasonings'], 'bell pepper': ['pepper', 'Vegetables'],
    'brand-new grain': ['bread', 'Grains'], 'mystery': ['jar', null],
  };
  for (const [name, [sprite, category]] of Object.entries(cases)) {
    assert.equal(spriteOf({ name, category }), sprite, name);
    assert.ok(PIXEL_SHELF_ART[sprite], `${sprite} is drawn`);
  }
});

test('food goes to its place and the zone a real kitchen would use', () => {
  assert.equal(placeOf({ backendStorageLocation: 'FREEZER' }), 'freezer');
  assert.equal(placeOf({ backendStorageLocation: 'SOMETHING_NEW' }), 'other');
  assert.equal(zoneOf('fridge', { category: 'Vegetables' }), 'crisper');
  assert.equal(zoneOf('fridge', { category: 'Eggs' }), 'door');
  assert.equal(zoneOf('fridge', { category: 'Dairy' }), 'top');
  // Unlisted or missing categories land on the place's last zone, never lost.
  assert.equal(zoneOf('fridge', { category: null }), 'door');
  assert.equal(zoneOf('pantry', { category: 'Sweets' }), 'bottom');
  assert.equal(isPlace('pantry'), true); assert.equal(isPlace('garage'), false);
});

test('shelves keep empty zones, hide used-up food and put the most urgent first', () => {
  const items = [item('lettuce', 'Vegetables', 'FRIDGE', '1', 5), item('spinach', 'Vegetables', 'FRIDGE', '0.2', 1), item('gone', 'Vegetables', 'FRIDGE', '0', 0),
    item('rice', 'Grains', 'PANTRY', '1', null)];
  const fridge = shelves('fridge', items, days);
  assert.deepEqual(fridge.map(zone => zone.key), ['top', 'middle', 'crisper', 'door']);
  assert.deepEqual(fridge.find(zone => zone.key === 'crisper').items.map(food => food.id), ['spinach', 'lettuce']);
  assert.equal(fridge.find(zone => zone.key === 'top').items.length, 0);
});

test('place summary counts food and how much needs using', () => {
  const items = [item('a', 'Dairy', 'FRIDGE', '1', 2), item('b', 'Dairy', 'FRIDGE', '1', -1), item('c', 'Dairy', 'FRIDGE', '1', 9), item('d', 'Grains', 'PANTRY', '2', null)];
  const summary = placeSummary(items, days);
  assert.deepEqual([summary.fridge.count, summary.fridge.soon, summary.fridge.expired], [3, 1, 1]);
  assert.deepEqual(summary.fridge.items.map(food => food.id), ['b', 'a', 'c']);
  assert.equal(summary.pantry.count, 1); assert.equal(summary.freezer.count, 0);
  assert.deepEqual(toUseFirst(items, days).map(food => food.id), ['b', 'a']);
  assert.deepEqual([freshness(null), freshness(-1), freshness(0), freshness(3), freshness(4)], ['unknown', 'expired', 'soon', 'soon', 'fine']);
});

test('the kitchen greets you for the time of day, in both languages', () => {
  const { kitchenSceneMessages } = require('../src/i18n/kitchen-scene.ts');
  const { en, ar } = kitchenSceneMessages;
  assert.deepEqual([6, 13, 19, 23, 2].map(en.greeting), ['Good morning', 'Good afternoon', 'Good evening', 'Late-night snack?', 'Late-night snack?']);
  for (const hour of [6, 13, 19, 23]) assert.notEqual(ar.greeting(hour), en.greeting(hour));
});

test('stepped animations use Reanimated steps(), never a "steps(n)" string (it crashes at runtime; types allow it)', () => {
  for (const file of ['src/components/kitchen/kitchen-scene.tsx', 'src/components/kitchen/place-interior.tsx']) {
    const source = fs.readFileSync(file, 'utf8');
    assert.equal(/animationTimingFunction:\s*['"]steps\(/.test(source), false, file);
  }
});

test('batches of one food stack into one item with a count, like a game inventory', () => {
  const { stacks, stackBadge, placeSummary } = require('../src/domain/kitchen-places.ts');
  const batch = (id, foodId, quantity, unit = 'PIECE', storage = 'COUNTER', days = 2) => ({ id, foodId, name: foodId, category: 'Fruits', quantity, backendUnit: unit, backendStorageLocation: storage, days });
  const items = [batch('b1', 'banana', '2'), batch('b2', 'banana', '3'), batch('b3', 'banana', '1'), batch('a1', 'apple', '1'), batch('a2', 'apple', '1'),
    batch('r1', 'rice', '500', 'GRAM', 'PANTRY'), batch('r2', 'rice', '250', 'GRAM', 'PANTRY'), batch('m1', 'milk', '1', 'LITER', 'FRIDGE')];
  const piles = stacks(items);
  assert.deepEqual(piles.map(p => [p.item.foodId, p.items.length, p.total]), [['banana', 3, 6], ['apple', 2, 2], ['rice', 2, 750], ['milk', 1, 1]]);
  assert.deepEqual(piles.map(stackBadge), ['6', '2', 'x2', null]);
  // The same food in two places is two stacks: it really is in two places.
  assert.equal(stacks([batch('x', 'banana', '1'), batch('y', 'banana', '1', 'PIECE', 'FRIDGE')]).length, 2);
  // Places count foods, not batches.
  const summary = placeSummary(items, item => item.days);
  assert.deepEqual([summary.counter.count, summary.pantry.count, summary.fridge.count], [2, 1, 1]);
  assert.equal(summary.counter.soon, 2);
});
