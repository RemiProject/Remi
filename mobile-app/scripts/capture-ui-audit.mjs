import fs from 'node:fs/promises';
import path from 'node:path';

const [,, url, widthText, heightText, output] = process.argv;
if (!url || !widthText || !heightText || !output) {
  throw new Error('Usage: node scripts/capture-ui-audit.mjs <url> <width> <height> <output>');
}

const width = Number(widthText);
const height = Number(heightText);
const targets = await fetch('http://127.0.0.1:9223/json').then(response => response.json());
const target = targets.find(entry => entry.type === 'page' && (entry.url === 'about:blank' || entry.url.startsWith('http://localhost:8090')))
  ?? targets.find(entry => entry.type === 'page');
if (!target?.webSocketDebuggerUrl) throw new Error('No debuggable browser page found on port 9223.');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let sequence = 0;
const pending = new Map();
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  if (message.error) request.reject(new Error(message.error.message));
  else request.resolve(message.result);
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: true,
  screenWidth: width,
  screenHeight: height,
});
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.navigate', { url });
await new Promise(resolve => setTimeout(resolve, 5000));
const metrics = await send('Runtime.evaluate', {
  expression: `(() => {
    window.scrollTo(0, 0);
    const root = document.documentElement;
    return { innerWidth, innerHeight, scrollWidth: root.scrollWidth, scrollHeight: root.scrollHeight, scrollX, scrollY, url: location.href };
  })()`,
  returnByValue: true,
});
const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, Buffer.from(data, 'base64'));
process.stdout.write(`${JSON.stringify(metrics.result.value)}\n`);
socket.close();
process.exit(0);
