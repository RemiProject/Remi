// Regression: expo-router registers tab triggers only from TabList children it can see statically. TabList must be a
// direct child of Tabs, and every TabTrigger a direct child of TabList, or taps on the bar silently do nothing.
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

const file = 'src/app/(tabs)/_layout.tsx';
const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const name = node => (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) ? node.tagName.getText(sf) : null;
// Element nodes directly under a JSX element (ignores text, expressions and whitespace).
const childElements = el => (el.children ?? []).filter(child => ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child));
const findElements = (root, tag, out = []) => {
  const visit = node => { if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) { if (name(ts.isJsxElement(node) ? node.openingElement : node) === tag) out.push(node); } ts.forEachChild(node, visit); };
  visit(root); return out;
};
const tabs = findElements(sf, 'Tabs');
test('the tab bar is wired into expo-router Tabs', () => { assert.equal(tabs.length, 1); });
test('TabList is a direct child of Tabs, so the router can register its triggers', () => {
  const lists = childElements(tabs[0]).filter(el => name(ts.isJsxElement(el) ? el.openingElement : el) === 'TabList');
  assert.equal(lists.length, 1);
});
test('every TabTrigger is a direct child of TabList, and each has a name and an href', () => {
  const list = childElements(tabs[0]).find(el => name(ts.isJsxElement(el) ? el.openingElement : el) === 'TabList');
  const triggers = childElements(list).filter(el => name(ts.isJsxElement(el) ? el.openingElement : el) === 'TabTrigger');
  assert.equal(triggers.length, 4, 'home, kitchen, nutrition and more; meal planning remains in More');
  for (const trigger of triggers) {
    const attrs = (ts.isJsxElement(trigger) ? trigger.openingElement : trigger).attributes.properties.map(p => p.name?.getText(sf));
    assert.ok(attrs.includes('name') && attrs.includes('href'), 'trigger has name and href');
  }
});
test('the quick-add control stays inside the bar, between Kitchen and Nutrition', () => {
  const list = childElements(tabs[0]).find(el => name(ts.isJsxElement(el) ? el.openingElement : el) === 'TabList');
  const order = childElements(list).map(el => name(ts.isJsxElement(el) ? el.openingElement : el));
  const quick = order.indexOf('QuickAddButton');
  assert.ok(quick > order.indexOf('TabTrigger') && quick < order.lastIndexOf('TabTrigger'));
});
