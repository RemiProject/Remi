const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { receiptFailureOutcome } = require('../src/domain/receipt-review.ts');
const { BackendError } = require('../src/services/backend-core.ts');
const { receiptReviewCopy } = require('../src/i18n/receipt-review.ts');

test('only a server answer proves a receipt confirmation was not stored', () => {
  assert.equal(receiptFailureOutcome(new BackendError('Backend request failed.')), 'unknown', 'network or timeout');
  assert.equal(receiptFailureOutcome(new TypeError('Network request failed')), 'unknown');
  assert.equal(receiptFailureOutcome(new BackendError('x', 502)), 'unknown', 'a gateway error is not a server decision');
  for (const code of ['IDEMPOTENCY_KEY_REUSED', 'INVALID_IDEMPOTENCY_KEY', 'BAD_REQUEST', 'FORBIDDEN']) assert.equal(receiptFailureOutcome(new BackendError('x', undefined, [code])), 'rejected', code);
  assert.equal(receiptFailureOutcome(new BackendError('x', 400)), 'rejected');
});

test('an unknown outcome resends the identical submission with the same key and freezes the review', () => {
  const screen = fs.readFileSync('src/screens/intake-receipt-screen.tsx', 'utf8');
  const add = screen.slice(screen.indexOf('const add = () =>'), screen.indexOf('const restart = () =>'));
  // The submission is built once and reused: same key, items, order and purchase date on every retry.
  assert.match(add, /if \(!pending\.current\) \{[\s\S]*pending\.current = \{ input: \{ idempotencyKey: key\.current/);
  assert.match(add, /const \{ input, keys, missing \} = pending\.current;[\s\S]*receiveReceipt\(input\)/);
  assert.match(add, /receiptFailureOutcome\(failure\) === 'unknown'\) setLocked\(true\)/);
  assert.match(add, /else \{ pending\.current = null; key\.current = newKey\(\); setLocked\(false\); \}/, 'a refused submission may be edited and gets a new key');
  assert.equal((screen.match(/disabled=\{busy \|\| locked\}/g) ?? []).length, 3, 'matched rows, unmatched rows and restart are frozen while locked');
  for (const language of ['en', 'ar']) for (const key of ['saveFailed', 'saveRejected']) assert.ok(receiptReviewCopy[language][key], `${language}.${key}`);
});
