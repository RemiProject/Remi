import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { getBackend } from './backend';
import { receiptJournal } from './receipt-journal';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const memory = new Map<string, string>();
export function pendingReceipt(owner: string) {
  return receiptJournal(Platform.OS === 'web' ? {
    read: async key => memory.get(key) ?? null,
    save: async (key, value) => { memory.set(key, value); },
    remove: async key => { memory.delete(key); },
  } : {
    read: key => SecureStore.getItemAsync(key, options),
    save: (key, value) => SecureStore.setItemAsync(key, value, options),
    remove: key => SecureStore.deleteItemAsync(key, options),
  }, getBackend().storageUrl, owner);
}
