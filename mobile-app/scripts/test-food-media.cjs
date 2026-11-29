// Food photos are one surface: the frame takes the photo's own proportion, nothing is drawn behind the photo, and the
// photo fills the frame with contain, so no side bands or secondary backgrounds appear.
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

const source = ts.transpileModule(fs.readFileSync('src/components/food-media.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const exported = {};
let failedState = false;
let measuredState = null;
let stateCursor = 0;
new Function('require', 'exports', source)((id) => {
  if (id === 'react') return { useState: () => { const slot = stateCursor++; return slot % 2 === 0 ? [failedState, (v) => { failedState = v; }] : [measuredState, (v) => { measuredState = v; }]; } };
  if (id === 'react/jsx-runtime') return require('react/jsx-runtime');
  if (id === 'expo-image') return { Image: 'Image' };
  if (id === 'react-native') return { View: 'View' };
  if (id === '@/components/ui/icon') return { Icon: 'Icon' };
  if (id === '@/theme/provider') return { useRemyTheme: () => ({ colors: { surfaceMuted: '#eee', textSubtle: '#666' } }) };
  if (id === '@/theme/tokens') return { radii: { card: 16 } };
  throw new Error(`unexpected import ${id}`);
}, exported);

function render(props) {
  stateCursor = 0;
  const element = exported.FoodMedia(props);
  return { frame: element.props, children: [element.props.children].flat().filter(Boolean) };
}

test('a 1:1 catalogue photo gets a square frame, so the whole dish fits with no side bands', () => {
  const { frame } = render({ source: 1, width: 170, height: 170, ratio: 1 });
  assert.equal(frame.style.width, 170);
  assert.equal(frame.style.height, 170);
});

test('the frame has no secondary background behind the photo', () => {
  const { frame } = render({ source: 1, width: 170, height: 170, ratio: 1 });
  assert.equal(frame.style.backgroundColor, undefined);
  const { children } = render({ source: 1, width: 170, height: 170, ratio: 1 });
  assert.equal(children.length, 1, 'only the photo itself, no decorative layer');
  assert.equal(children[0].type, 'Image');
});

test('the photo fills the frame and is contained, never stretched or cropped', () => {
  const { children } = render({ source: 1, width: 300, height: 300, ratio: 1 });
  assert.equal(children[0].props.contentFit, 'contain');
  assert.deepEqual([children[0].props.style.top, children[0].props.style.right, children[0].props.style.bottom, children[0].props.style.left], [0, 0, 0, 0]);
});

test('a full-width frame with a known ratio uses aspect ratio, so it follows the screen width', () => {
  const { frame } = render({ source: 1, width: '100%', height: 200, ratio: 1 });
  assert.equal(frame.style.aspectRatio, 1);
});

test('an imported photo with no known ratio keeps the given frame until it is measured', () => {
  measuredState = null;
  const { frame } = render({ source: 1, width: 170, height: 136, measure: true });
  assert.equal(frame.style.height, 136);
});

test('a measured imported photo takes its own proportion, limited to 0.6–1.6', () => {
  measuredState = 1.25;
  const { frame } = render({ source: 1, width: 200, height: 136, measure: true });
  assert.equal(frame.style.height, 160);
  measuredState = 4;
  const extreme = render({ source: 1, width: '100%', height: 136, measure: true });
  assert.equal(extreme.frame.style.aspectRatio, 1.6);
  measuredState = null;
});

test('a failed photo shows the fallback icon on the muted surface instead of an empty frame', () => {
  failedState = true;
  const { frame, children } = render({ source: 1, width: 80, height: 80, ratio: 1 });
  assert.equal(frame.style.backgroundColor, '#eee');
  assert.equal(children[0].props.children.type, 'Icon');
  failedState = false;
});
