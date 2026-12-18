const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

function loadPush({ executionEnvironment = 'standalone', notifications }) {
  const code = ts.transpileModule(fs.readFileSync('src/services/push-registration.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {}, registered = [];
  const fake = id => {
    if (id === 'expo-constants') return { __esModule: true, default: { executionEnvironment, appOwnership: null, expoConfig: { version: '4.0.0' } } };
    if (id === 'react-native') return { Platform: { OS: 'android' } };
    if (id === './auth') return { getAuth: () => ({ getIdentityRevision: () => 1, authenticatedGraphql: async (_query, variables) => { registered.push(variables.pushToken); } }) };
    if (id === 'expo-notifications') return notifications;
    throw new Error(`unexpected ${id}`);
  };
  new Function('require', 'exports', code)(fake, exports);
  return { ...exports, registered };
}
function device() {
  let token = 1; const events = [];
  return {
    events,
    setNotificationHandler() {},
    getPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
    getDevicePushTokenAsync: async () => { events.push(`token-${token}`); return { data: `fcm-token-${token}` }; },
    unregisterForNotificationsAsync: async () => { events.push('delete'); token++; },
  };
}

test('leaving an account deletes the device token so the next account gets a fresh one', async () => {
  const notifications = device(), push = loadPush({ notifications });
  assert.equal(await push.enablePush(false), 'on');
  await push.releasePush();
  assert.equal(await push.enablePush(false), 'on');
  assert.deepEqual(push.registered, ['fcm-token-1', 'fcm-token-2'], 'the second account never reuses the first account\'s token');
  assert.deepEqual(notifications.events, ['token-1', 'delete', 'token-2']);
});

test('release is best effort and never touches push in Expo Go', async () => {
  const failing = { ...device(), unregisterForNotificationsAsync: async () => { throw new Error('offline'); } };
  await assert.doesNotReject(loadPush({ notifications: failing }).releasePush());
  const expoGo = device();
  await loadPush({ executionEnvironment: 'storeClient', notifications: expoGo }).releasePush();
  assert.deepEqual(expoGo.events, []);
});

test('the auth provider releases the old token before registering the next account', () => {
  const source = fs.readFileSync('src/providers/auth-provider.tsx', 'utf8');
  const effect = source.slice(source.indexOf('const signedIn = useRef'), source.indexOf('return <Context.Provider'));
  const release = effect.indexOf('await push.releasePush()'), enable = effect.indexOf('await push.enablePush(false)');
  assert.ok(release > 0 && enable > release, 'release is awaited before enable');
  assert.match(effect, /offlineCache\.clear\(previous\)/, 'only the previous account\'s offline copies are cleared on a switch');
  assert.match(effect, /signedIn\.current === userId/, 'a stale effect never registers for an account that already left');
});

test('offline provider release retries registration without supplying an account id', async () => {
  const notifications = { ...device(), unregisterForNotificationsAsync: async () => { throw new Error('offline'); } };
  const push = loadPush({ notifications });
  await push.enablePush(false);
  await push.releasePush();
  await push.enablePush(false);
  assert.deepEqual(push.registered, ['fcm-token-1', 'fcm-token-1']);
  assert.doesNotMatch(fs.readFileSync('src/services/push-registration.ts','utf8'), /userId:/);
});

test('a native token event does not recursively fetch tokens or register twice',async()=>{
  const native=device(), push=loadPush({notifications:native});
  await Promise.all([push.enablePush(false),push.rotatedToken('fcm-token-1')]);
  assert.deepEqual(native.events,['token-1']);
  assert.deepEqual(push.registered,['fcm-token-1']);
  await push.rotatedToken('rotated-device-token');
  assert.deepEqual(push.registered,['fcm-token-1','rotated-device-token']);
  assert.deepEqual(native.events,['token-1']);
});

test('foreground alerts use Android channel sound and respect private lock screen presentation', async () => {
  let handler;
  const channels = new Map();
  const notifications = {
    ...device(),
    AndroidImportance: { HIGH: 4, DEFAULT: 3 },
    AndroidNotificationVisibility: { PRIVATE: 0 },
    AndroidNotificationPriority: { HIGH: 'high' },
    setNotificationHandler(value) { handler = value; },
    async setNotificationChannelAsync(id, settings) { channels.set(id, settings); },
  };
  const push = loadPush({ notifications });
  assert.equal(await push.enablePush(false), 'on');
  const behavior = await handler.handleNotification();
  assert.equal(behavior.shouldPlaySound, true);
  assert.equal(behavior.shouldShowBanner, true);
  assert.equal(behavior.shouldShowList, true);
  assert.equal(behavior.priority, 'high');
  assert.deepEqual([...channels.keys()], ['kitchen','household','reminders','account']);
  for (const channel of channels.values()) {
    assert.equal(channel.importance, 4);
    assert.equal(channel.lockscreenVisibility, 0);
  }
});

test('denied notification permission never fetches a token or registers a device', async () => {
  const notifications = device();
  notifications.getPermissionsAsync = async () => ({ granted: false, canAskAgain: false });
  const push = loadPush({ notifications });
  assert.equal(await push.enablePush(false), 'blocked');
  assert.deepEqual(notifications.events, []);
  assert.deepEqual(push.registered, []);
});

test('Android unread sync never clears or rewrites system tray entries',async()=>{
  const counts=[];
  const api=loadPush({notifications:{...device(),setBadgeCountAsync:async n=>counts.push(n)}});
  await api.syncLauncherBadge(0);
  await api.syncLauncherBadge(9);
  assert.deepEqual(counts,[]);
  const source=fs.readFileSync('src/providers/notification-sync.tsx','utf8');
  assert.match(source,/syncLauncherBadge\(count\)/);
  assert.doesNotMatch(source,/setBadgeCountAsync|dismissAllNotificationsAsync/);
});
