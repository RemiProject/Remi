const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

// expo-router/ui's headless Tabs only registers screens for the TabTriggers inside its TabList. A route file in
// src/app/(tabs) without one resolves by URL but has no screen in the tab navigator, so navigating to it lands on Home.
const TABS = 'src/app/(tabs)';
const layout = fs.readFileSync(`${TABS}/_layout.tsx`, 'utf8');
const tabList = layout.slice(layout.indexOf('<TabList'), layout.indexOf('</TabList>'));
const triggers = new Map([...tabList.matchAll(/<TabTrigger\s+name="([^"]+)"\s+href="([^"]+)"/g)].map(match => [match[2], match[1]]));
const urlOf = (file) => { const name = file.replace(/\.tsx?$/, ''); return name === 'index' ? '/' : `/${name}`; };
const tabRoutes = fs.readdirSync(TABS).filter(file => /\.tsx?$/.test(file) && !file.startsWith('_') && !file.startsWith('+'));

// A headless tab without a trigger can silently select Home on Android.
test('Meal Plan has one resolver in the root stack', () => {
  assert.equal(tabRoutes.includes('plan.tsx'), false);
  assert.ok(fs.existsSync('src/app/plan.tsx'));
  assert.match(fs.readFileSync('src/app/_layout.tsx','utf8'), /Stack.Screen name="plan"/);
});

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(file) : /\.tsx?$/.test(entry.name) ? [file] : [];
  });
}
/** Every literal path the app navigates to: router.push/navigate/replace('/x'), href="/x" and Redirect href. */
const linkedUrls = new Set(sourceFiles('src').flatMap(file => [...fs.readFileSync(file, 'utf8')
  .matchAll(/(?:router\.(?:push|navigate|replace)\(\s*|href=\{?\s*)['"`](\/[a-z0-9-]*)(?=[?#'"`/])/g)].map(match => match[1])));

test('every route file in (tabs) has a TabTrigger', () => {
  assert.ok(triggers.size >= 4, 'the tab bar triggers were parsed');
  for (const file of tabRoutes) {
    const url = urlOf(file);
    assert.ok(triggers.has(url), file + ' needs a TabTrigger or a stack route');
    assert.ok(!fs.existsSync('src/app/' + file), 'Duplicate tab and stack path ' + url);
  }
});

test('every URL the app links to that a (tabs) file serves is a registered tab', () => {
  for (const url of linkedUrls) {
    const file = tabRoutes.find(route => urlOf(route) === url);
    if (!file || fs.existsSync(`src/app/${file}`)) continue;
    assert.ok(triggers.has(url), `${url} is linked from the app but has no TabTrigger in ${TABS}/_layout.tsx`);
  }
  assert.ok(linkedUrls.has('/health') && linkedUrls.has('/nutrition'), 'the link scan found the Nutrition and Health links');
});

test('every root-level URL the app links to has a route file', () => {
  for (const url of linkedUrls) {
    if (url === '/') continue;
    const name = url.slice(1);
    const exists = ['tsx', 'ts'].some(ext => fs.existsSync(`src/app/${name}.${ext}`) || fs.existsSync(`${TABS}/${name}.${ext}`))
      || fs.existsSync(`src/app/${name}`);
    assert.ok(exists, `${url} is linked from the app but no route file serves it`);
  }
});

test('My Health lives in the root stack, so /health and its Open eating plan button are reachable with normal Back', () => {
  assert.ok(!fs.existsSync(`${TABS}/health.tsx`));
  assert.equal(fs.readFileSync('src/app/health.tsx', 'utf8'), "export { ConnectedHealthScreen as default } from '@/screens/connected-health-screen';\n");
  const root = fs.readFileSync('src/app/_layout.tsx', 'utf8');
  const signedIn = root.slice(root.indexOf('<Stack.Protected guard={!!user}'), root.indexOf('</Stack.Protected>'));
  for (const name of ['health', 'eating-plan']) assert.match(signedIn, new RegExp(`<Stack\\.Screen name="${name}" />`), name);
  // /eating-plan is a link destination (Health and the Nutrition Energy card) served by the root stack, not a tab.
  assert.ok(linkedUrls.has('/eating-plan'), 'the app links to /eating-plan');
  assert.ok(fs.existsSync('src/app/eating-plan.tsx') && !tabRoutes.some(route => urlOf(route) === '/eating-plan'));
  // The tab bar itself is unchanged: home, kitchen, nutrition and more.
  assert.deepEqual([...triggers.values()], ['home', 'kitchen', 'nutrition', 'more']);
});
