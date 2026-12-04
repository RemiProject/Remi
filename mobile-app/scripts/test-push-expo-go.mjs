import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/services/push-registration.ts', import.meta.url), 'utf8');
if (/^import\s+\*\s+as\s+Notifications\s+from\s+['"]expo-notifications['"]/m.test(source)) throw new Error('expo-notifications must not be eagerly imported.');
if (!source.includes("import('expo-notifications')")) throw new Error('Push registration must use a guarded lazy import.');
if (!source.includes("executionEnvironment !== 'storeClient'") || !source.includes("appOwnership !== 'expo'")) throw new Error('Push registration must explicitly exclude Expo Go.');
console.log('Expo Go push-registration guard verified.');
