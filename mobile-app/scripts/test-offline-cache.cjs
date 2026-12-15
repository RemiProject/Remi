const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const Module = require('node:module');
const code = ts.transpileModule(fs.readFileSync('src/services/offline-cache.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const loaded = new Module('offline-cache');
loaded._compile(code.replace("require(\"@react-native-async-storage/async-storage\")", '({ default: {} })'), 'offline-cache.js');
const { createOfflineCache } = loaded.exports;

function memory() {
  const values = new Map(), gates = [];
  return {
    values, gates,
    getItem: async key => values.get(key) ?? null,
    // Each write waits until the test opens its gate, like a slow disk at the moment of sign-out.
    setItem: (key, value) => new Promise(resolve => gates.push(() => { values.set(key, value); resolve(); })),
    getAllKeys: async () => [...values.keys()],
    multiRemove: async keys => { for (const key of keys) values.delete(key); },
  };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('a write still in flight at sign-out never survives the clear', async () => {
  const storage = memory(), cache = createOfflineCache(storage);
  cache.write('user-a', 'kitchen', { items: ['milk'] });
  await tick();
  const cleared = cache.clear();
  storage.gates.shift()(); // the disk finishes the old write after sign-out began
  await cleared;
  assert.equal(storage.values.size, 0);
  assert.equal(await cache.read('user-a', 'kitchen'), null);
});

test('writes queued before sign-out but not yet started are skipped', async () => {
  const storage = memory(), cache = createOfflineCache(storage);
  cache.write('user-a', 'plan', { week: 1 });
  const cleared = cache.clear();
  await tick();
  assert.equal(storage.gates.length, 0, 'no write started for the signed-out generation');
  await cleared;
  assert.equal(storage.values.size, 0);
});

test('clearing the previous account keeps the next account\'s fresh copies and cache stays per account', async () => {
  const storage = memory(), cache = createOfflineCache(storage);
  cache.write('user-a', 'kitchen', 'a'); await tick(); storage.gates.shift()(); await tick();
  const cleared = cache.clear('user-a');
  cache.write('user-b', 'kitchen', 'b'); await tick(); storage.gates.shift()();
  await cleared; await tick();
  assert.equal(await cache.read('user-a', 'kitchen'), null);
  assert.equal(await cache.read('user-b', 'kitchen'), 'b');
  assert.equal(await cache.read('user-a', 'missing'), null);
});

test('values that cannot be serialised are ignored instead of throwing into the screen', () => {
  const cache = createOfflineCache(memory()), cyclic = {}; cyclic.self = cyclic;
  assert.doesNotThrow(() => cache.write('user-a', 'bad', cyclic));
});
