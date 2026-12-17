import { invalidateTiles, notifyTiles } from './widget-bridge';
import { revocationJournal } from './revocation-journal';
import * as SecureStore from 'expo-secure-store';
import type { AuthStorage } from './auth-service';

const key = 'remi.cookbook.auth.session.v1';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
export const authStorage: AuthStorage = {
  invalidateWidgets: invalidateTiles, refreshWidgets: notifyTiles,
  revocations: revocationJournal(k => SecureStore.getItemAsync(k, options), (k, value) => SecureStore.setItemAsync(k, value, options)),
  read: () => SecureStore.getItemAsync(key, options),
  write: (value) => SecureStore.setItemAsync(key, value, options),
  clear: () => SecureStore.deleteItemAsync(key, options),
};
