const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');

test('the home screen widget opens Nutrition through the scheme the app actually registers', () => {
  const { expo } = JSON.parse(fs.readFileSync('app.json', 'utf8'));
  const widget = fs.readFileSync('src/widgets/remi-rings.tsx', 'utf8');
  const links = [...widget.matchAll(/widgetURL\('([^']+)'\)/g)].map(match => match[1]);
  assert.ok(links.length > 0);
  for (const link of links) {
    const url = new URL(link);
    assert.equal(url.protocol, `${expo.scheme}:`, `${link} must use the registered scheme ${expo.scheme}`);
    assert.ok(fs.existsSync(`src/app/(tabs)/${url.host}.tsx`) || fs.existsSync(`src/app/${url.host}.tsx`), `route /${url.host} exists`);
  }
});
