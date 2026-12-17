const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Drive the actual component's callbacks without a microphone or fabricated recognition claims.
const source = fs.readFileSync(path.join(__dirname, '../src/components/voice-input.tsx'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: {
  jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
} }).outputText;

function mount(permission = async () => 'granted', { startFails = false } = {}) {
  const hooks = [], starts = [], stops = [], cancels = [], drafts = [];
  let index, cleanup, emit;
  const speech = {
    addListener(name, cb) { emit = cb; return { remove() {} }; },
    async start(locale, id) { starts.push(id); if (startFails) throw new Error('no on-device recognizer'); },
    async stop(id) { stops.push(id); },
    async cancel(id) { cancels.push(id); },
  };
  const jsx = (type, props) => ({ type, ...props });
  const modules = {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: {
      useCallback: fn => fn,
      useRef: initial => hooks[index++] ??= { current: initial },
      useState(initial) {
        const n = index++;
        hooks[n] ??= initial;
        return [hooks[n], value => { hooks[n] = value; }];
      },
    },
    'expo-router': { useFocusEffect(fn) { cleanup ??= fn(); } },
    'react-native': { Platform: { OS: 'android', Version: 36 }, AppState: { currentState: 'active' },
      PermissionsAndroid: { request: permission, PERMISSIONS: {} } },
    'react-native-reanimated': { default: {}, useReducedMotion: () => true },
    '@/components/ui/core': {AppText:'AppText',Button:'Button'},'@/components/ui/icon':{Icon:'Icon'},
    '@/providers/language-provider': { useLanguage: () => ({ language: 'en' }) },
    '@/services/feedback': { feedback: { select() {} } },
    '@/services/speech': { speech, speechLocale: () => 'en-US' },
    '@/theme/provider': { useRemyTheme: () => ({ colors: {} }) },
    '@/theme/tokens': { palette: {}, spacing: {} },
  };
  const component = {};
  new Function('require', 'exports', code)(name => modules[name], component);
  const render = () => {
    index = 0;
    const items=component.VoiceInput({ onResult: text => drafts.push(text) }).children;
    return items.flatMap(item=>Array.isArray(item?.children)&&!item.accessibilityRole?item.children:[item]);
  };
  return { starts, stops, cancels, drafts, render, close: () => cleanup(), press: () => render()[0].onPress(),
    alert: () => render().find(child => child?.accessibilityRole === 'alert')?.children,
    send: (id, text, reason, isFinal = true) => emit({ id, text, reason, isFinal }) };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('late, duplicate and cancelled Android transcripts never replace the next draft', async () => {
  const h = mount();
  h.press(); h.press(); await flush();
  assert.equal(h.starts.length, 1);
  const [id] = h.starts;
  h.send(id, 'interim', '', false);
  h.press(); h.press();
  assert.deepEqual(h.stops, [id]);
  h.send(id, 'first', 'ok');
  h.send(id, 'duplicate', 'ok');
  h.press(); await flush();
  h.send(id, 'late', 'ok');
  h.send(h.starts[1], '', 'cancelled');
  assert.deepEqual(h.drafts, ['first']);
  h.press(); await flush(); h.close();
  assert.deepEqual(h.cancels, [h.starts[2]]);
});

test('permission denial and blur while requesting access never start recognition', async () => {
  const h = mount(async () => 'denied');
  h.press(); await flush();
  assert.match(h.alert(), /microphone/);
  assert.deepEqual(h.starts, []);
  const other = mount();
  other.press(); other.close(); await flush();
  assert.deepEqual(other.starts, []);
});

test('empty network failures preserve the draft and incomplete speech requires correction', async () => {
  const h = mount();
  h.press(); await flush();
  h.send(h.starts[0], '', 'network');
  assert.match(h.alert(), /Connection failed/);
  assert.deepEqual(h.drafts, []);
  h.press(); await flush();
  h.send(h.starts[1], 'partial', 'timeout');
  assert.match(h.alert(), /Partial result/);
  assert.deepEqual(h.drafts, ['partial']);
});

test('a missing speech language is remembered: typing leads and speech stays one tap away', async () => {
  const h = mount();
  h.press(); await flush();
  h.send(h.starts[0], '', 'language');
  const [note, retry] = h.render();
  assert.match(note.children, /isn't available on this phone/);
  assert.equal(retry.label, 'Try speech again');
  assert.equal(retry.variant, 'text', 'the retry is a small text action, not the large microphone');
  assert.deepEqual(h.drafts, [], 'nothing is invented as a draft');
  retry.onPress(); await flush();
  assert.equal(h.starts.length, 2, 'retrying is still possible');
  assert.equal(typeof h.render()[0].onPress, 'function', 'the microphone returns while a retry is running');
});

test('a phone whose recognizer cannot start says so instead of asking for endless retries', async () => {
  const h = mount(undefined, { startFails: true });
  h.press(); await flush();
  const [note, retry] = h.render();
  assert.match(note.children, /Type instead/);
  assert.equal(retry.label, 'Try speech again');
  assert.deepEqual(h.drafts, []);
});
