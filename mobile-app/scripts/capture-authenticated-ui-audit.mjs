import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.env.REMY_OUT ?? 'verification/ui-audit/authenticated');
const fixture = JSON.parse(await fs.readFile(process.env.REMY_CREDENTIALS ?? 'verification/ios/credentials.json', 'utf8'));
const targets = await fetch('http://127.0.0.1:9223/json').then(response => response.json());
const target = targets.find(entry => entry.type === 'page' && entry.url.startsWith('http://localhost:'));
if (!target?.webSocketDebuggerUrl) throw new Error('No Remy browser page is available on port 9223.');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let sequence = 0;
const pending = new Map();
const methods = new Map();
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  message.error ? request.reject(new Error(message.error.message + " (" + (methods.get(message.id) ?? "?") + ")")) : request.resolve(message.result);
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  methods.set(id, method);
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

await send('Page.enable');
// Headless Edge leaves a background tab's network responses undelivered; bring the tab forward first.
await send('Page.bringToFront');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

const navigate = async url => {
  await send('Page.navigate', { url });
  await wait(10000);
};
const click = async label => {
  const clicked = await evaluate(`(() => {
    const label = ${JSON.stringify(label)};
    const all = [...document.querySelectorAll('[role="button"],a,[role="tab"]')]; const exact = all.filter(node => node.textContent.trim() === label); const candidates = exact.length ? exact : all.filter(node => node.textContent.trim().includes(label));
    const target = candidates.sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height)[0];
    if (!target) return false;
    target.click();
    return true;
  })()`);
  if (!clicked) throw new Error(`Could not find button: ${label}`);
  await wait(2500);
};
const capture = async name => {
  await evaluate('window.scrollTo(0, 0)');
  const metrics = await evaluate('({ innerWidth, scrollWidth: document.documentElement.scrollWidth, url: location.href })');
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(path.join(root, `${name}-390.png`), Buffer.from(data, 'base64'));
  process.stdout.write(`${name} ${JSON.stringify(metrics)}\n`);
};

const base = process.env.REMY_BASE ?? 'http://localhost:8081';
await navigate(base + '/login');
const clearAndType = async (label, text) => { await evaluate(`document.querySelector('input[aria-label="${label}"]').focus()`); for (let k = 0; k < 80; k++) await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', windowsVirtualKeyCode: 8, key: 'Backspace', code: 'Backspace' }); await send('Input.insertText', { text }); };
await clearAndType('Email or username', fixture.identifier);
await clearAndType('Password', fixture.password);
process.stdout.write(`${JSON.stringify(await evaluate(`[...document.querySelectorAll('input')].map(input => input.value.length)`))}\n`);
await click('Log in');
await wait(3500);
await capture('profile');
await click('Back to More');
if ((await evaluate('location.pathname')) === '/onboarding') {
  await capture('onboarding');
  await click('Skip');
  await click('More');
}
await capture('more');

for (const [label, name] of [
  ['Home', 'home'],
  ['Kitchen', 'kitchen'],
  ['Nutrition', 'nutrition'],
  ['More', 'more-return'],
  ['The cookbook', 'recipes'],
]) {
  await click(label);
  await capture(name);
  if (name === 'recipes') await click('Back');
}

for (const [label, name] of [
  ['Meal plan', 'planner'],
  ['Shopping list', 'shopping'],
  ['Household & invitations', 'household'],
  ['Updates & reminders', 'notifications'],
]) {
  await click(label);
  await capture(name);
  await click('Back');
}

socket.close();
process.exit(0);
