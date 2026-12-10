const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { deletionAfter, mayDelete } = require('../src/domain/body-data-deletion.ts');
const { eatingPlanMessages } = require('../src/i18n/eating-plan.ts');

const PHASES = ['idle', 'confirming', 'deleting', 'done'];
const EVENTS = ['ask', 'cancel', 'confirm', 'succeeded', 'failed'];

test('deletion asks first, sends from the confirmation only, and cannot be sent twice', () => {
  const expected = {
    idle: { ask: 'confirming', cancel: 'idle', confirm: 'idle', succeeded: 'idle', failed: 'idle' },
    confirming: { ask: 'confirming', cancel: 'idle', confirm: 'deleting', succeeded: 'confirming', failed: 'confirming' },
    deleting: { ask: 'deleting', cancel: 'deleting', confirm: 'deleting', succeeded: 'done', failed: 'confirming' },
    done: { ask: 'confirming', cancel: 'done', confirm: 'done', succeeded: 'done', failed: 'done' },
  };
  for (const phase of PHASES) for (const event of EVENTS) assert.equal(deletionAfter(phase, event), expected[phase][event], `${phase} + ${event}`);
  assert.deepEqual(PHASES.filter(mayDelete), ['confirming']);
  // Two taps on Confirm: only the first sends.
  let phase = deletionAfter('idle', 'ask'), sent = 0;
  for (let tap = 0; tap < 2; tap++) if (mayDelete(phase)) { sent++; phase = deletionAfter(phase, 'confirm'); }
  assert.equal(sent, 1);
  assert.equal(phase, 'deleting');
  // A failure goes back to the confirmation card so it can be tried again; success ends the flow.
  assert.equal(deletionAfter('deleting', 'failed'), 'confirming');
  assert.equal(deletionAfter(deletionAfter('deleting', 'succeeded'), 'confirm'), 'done');
});

test('the deletion copy exists in both languages, names everything erased, and says the targets stay', () => {
  const { en, ar } = eatingPlanMessages;
  const keys = ['heading', 'intro', 'action', 'title', 'body', 'confirm', 'deleting', 'done', 'failed'];
  assert.deepEqual(Object.keys(en.deleteBodyData), keys);
  assert.deepEqual(Object.keys(ar.deleteBodyData), keys);
  for (const key of keys) {
    assert.ok(en.deleteBodyData[key].trim(), key);
    assert.doesNotMatch(en.deleteBodyData[key], /[؀-ۿ]/, key);
    assert.match(ar.deleteBodyData[key], /[؀-ۿ]/, key);
    assert.doesNotMatch(ar.deleteBodyData[key], /[0-9]/, key);
  }
  assert.equal(en.deleteBodyData.action, 'Delete my body data');
  assert.equal(ar.deleteBodyData.action, 'حذف بيانات جسمي');
  for (const item of ['height', 'weight,', 'birth year', 'sex', 'activity level', 'weight history', 'target weight', 'consent', 'daily calorie and protein targets stay', 'typed in']) {
    assert.ok(en.deleteBodyData.body.includes(item), item);
  }
  for (const item of ['طولك', 'ووزنك', 'سنة ميلادك', 'وجنسك', 'مستوى نشاطك', 'سجل وزنك', 'ووزنك المستهدف', 'موافقتك', 'تبقى أهدافك اليومية', 'أدخلتها بنفسك']) {
    assert.ok(ar.deleteBodyData.body.includes(item), item);
  }
  assert.match(en.deleteBodyData.body, /^Remi /);
  assert.match(ar.deleteBodyData.body, /ريمي/);
  assert.doesNotMatch(JSON.stringify([en.deleteBodyData, ar.deleteBodyData]), /\bRemy\b/);
});

test('the component sends deleteBodyData only from the confirmation card, once, then forgets the cached goal', () => {
  const component = fs.readFileSync('src/components/delete-body-data.tsx', 'utf8');
  assert.equal(component.match(/deleteBodyData\(kitchenRequest\)/g).length, 1);
  const confirm = component.slice(component.indexOf('const confirm = async () => {'), component.indexOf('const deleting = phase'));
  assert.match(confirm, /^const confirm = async \(\) => \{\n\s+if \(!mayDelete\(current\.current\) \|\| sending\.current\) return;\n\s+sending\.current = true; move\('confirm'\);/);
  assert.ok(confirm.indexOf('deleteBodyData(kitchenRequest)') < confirm.indexOf('forgetNutritionGoal()'));
  assert.ok(confirm.indexOf('forgetNutritionGoal()') < confirm.indexOf('await onDeleted?.()'));
  // confirm() is only reachable from the destructive button inside the confirmation card; the action button only asks.
  assert.equal(component.match(/void confirm\(\)/g).length, 1);
  const card = component.slice(component.indexOf("{phase === 'confirming' || deleting ?"), component.indexOf(': <>'));
  assert.match(card, /<Button label=\{deleting \? t\.deleting : t\.confirm\} variant="destructive" disabled=\{deleting \|\| disabled\} onPress=\{\(\) => \{ void confirm\(\); \}\} \/>/);
  assert.match(card, /<Button label=\{all\.actions\.cancel\} variant="neutral" disabled=\{deleting\}/);
  assert.match(component, /<Button label=\{t\.action\} variant="dangerText" disabled=\{disabled\} onPress=\{\(\) => \{ move\('ask'\); setMessage\(null\); \}\} \/>/);
  assert.doesNotMatch(component, /\bAlert\b|window\.confirm|confirm\(['"`]/, 'no system alert dialogs');
});

test('both screens use the confirmed flow and never call deleteBodyData themselves', () => {
  const plan = fs.readFileSync('src/screens/eating-plan-screen.tsx', 'utf8');
  const privacy = fs.readFileSync('src/screens/privacy-account-screen.tsx', 'utf8');
  for (const [name, source] of [['eating plan', plan], ['privacy', privacy]]) {
    assert.match(source, /import \{ DeleteBodyData \} from '@\/components\/delete-body-data';/, name);
    assert.doesNotMatch(source, /deleteBodyData\b/, `${name} calls the API only through the component`);
  }
  assert.match(privacy, /<DeleteBodyData \/>/);
  // Eating plan: only with consent on record; plan buttons are disabled while deleting; afterwards ask for consent again.
  assert.match(plan, /<DeleteBodyData available=\{consented\} disabled=\{action\.busy\} onRunning=\{setDeleting\} onDeleted=\{afterDeletion\} \/>/);
  assert.match(plan, /const busy = action\.busy \|\| deleting;/);
  const after = plan.slice(plan.indexOf('const afterDeletion = async () => {'), plan.indexOf('const run = '));
  assert.match(after, /setConsentGiven\(false\); setEditedBody\(null\);/);
  assert.ok(after.indexOf('await state.reload()') < after.indexOf("{ step: { kind: 'CONSENT' }, input: null }"));
});
