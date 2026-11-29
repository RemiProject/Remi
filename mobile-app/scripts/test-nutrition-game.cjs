const fs = require('node:fs'); const test = require('node:test'); const assert = require('node:assert/strict'); const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const g = require('../src/domain/nutrition-game.ts'); const { shiftDate } = require('../src/domain/nutrition-dashboard.ts');
const day = (date, extra = {}) => ({ date, calories: 2000, proteinG: 120, carbsG: 200, fatG: 60, fiberG: 30, sugarG: 20, sodiumMg: 1500, mealCount: 3, ...extra });
const goal = { calorieTarget: 2000, proteinTargetG: 110 };
const today = '2026-11-19';

test('XP comes from meals logged and rings closed; every 200 XP is a level with a growing title', () => {
  assert.deepEqual(g.levelFor([], goal), { level: 1, xp: 0, into: 0, next: 200, progress: 0, title: ['Kitchen apprentice', 'متدرب المطبخ'] });
  // A balanced day: 3 meals (30) + 3 rings (60) = 90 XP.
  const five = Array.from({ length: 5 }, (_, i) => day(shiftDate(today, -i)));
  const level = g.levelFor(five, goal);
  assert.deepEqual([level.xp, level.level, level.into], [450, 3, 50]);
  assert.equal(level.title[0], 'Line cook');
  // Eating less never earns more: an empty day with meals still counts meals, never rings it did not close.
  assert.equal(g.levelFor([day(today, { calories: 300, proteinG: 5, fiberG: 1, mealCount: 1 })], goal).xp, 10);
  // Days with nothing logged add nothing.
  assert.equal(g.levelFor([day(today, { mealCount: 0 })], goal).xp, 0);
});

test('quests: three for today and three for the week, with progress capped at the goal', () => {
  const week = [0, 1, 2, 3, 5].map(i => day(shiftDate(today, -i), i === 0 ? { fiberG: 12, proteinG: 120, mealCount: 2 } : {}));
  const list = g.quests(week, goal, today);
  assert.deepEqual(list.map(q => q.scope), ['daily', 'daily', 'daily', 'weekly', 'weekly', 'weekly']);
  const byId = Object.fromEntries(list.map(q => [q.id, q]));
  assert.deepEqual([byId['fibre-today'].have, byId['fibre-today'].need, byId['fibre-today'].done], [12, 25, false]);
  assert.deepEqual([byId['protein-today'].have, byId['protein-today'].done], [110, true]);
  assert.deepEqual([byId['meals-today'].have, byId['meals-today'].done], [2, false]);
  assert.deepEqual([byId['logged-week'].have, byId['logged-week'].done], [5, false]);
  // Today's partial day is not full circle; the four other balanced days are, capped at the goal of 3.
  assert.deepEqual([byId['full-week'].have, byId['full-week'].done], [3, true]);
  assert.deepEqual([byId['fibre-week'].have, byId['fibre-week'].done], [4, true]);
  assert.ok(list.every(q => q.xp > 0 && q.en && q.ar));
});
