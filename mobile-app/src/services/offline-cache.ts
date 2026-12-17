import AsyncStorage from '@react-native-async-storage/async-storage';

type Storage = Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'getAllKeys' | 'multiRemove'>;

/**
 * The last data a screen loaded, kept on the phone per account so Remi still shows the kitchen, plans and lists
 * without a connection. Removed at sign-out. Writes are best effort: a full disk only costs the offline copy.
 *
 * A write still in flight when the account signs out must not land after the clear: `clear` starts a new
 * generation, waits for earlier writes, then removes everything, and writes from an older generation are skipped.
 */
const PREFIX = 'remi.offline.v1:';
export function createOfflineCache(storage: Storage) {
  let generation = 0;
  const accountGeneration = new Map<string, number>();
  const current = (userId: string) => `${generation}:${accountGeneration.get(userId) ?? 0}`;
  const inFlight = new Set<Promise<unknown>>();
  return {
    async read<T>(userId: string, key: string): Promise<T | null> {
      try { const raw = await storage.getItem(`${PREFIX}${userId}:${key}`); return raw ? JSON.parse(raw) as T : null; } catch { return null; }
    },
    write(userId: string, key: string, value: unknown) {
      const started = current(userId);
      let text: string;
      try { text = JSON.stringify(value); } catch { return; }
      const write: Promise<unknown> = Promise.resolve()
        .then(() => (started === current(userId) ? storage.setItem(`${PREFIX}${userId}:${key}`, text) : undefined))
        .catch(() => undefined)
        .finally(() => { inFlight.delete(write); });
      inFlight.add(write);
    },
    /** Every account's copies, or only one account's when another account is already signed in. */
    async clear(userId?: string) {
      if (userId) accountGeneration.set(userId, (accountGeneration.get(userId) ?? 0) + 1);
      else generation++;
      await Promise.allSettled([...inFlight]);
      const prefix = userId ? `${PREFIX}${userId}:` : PREFIX;
      try { const keys = (await storage.getAllKeys()).filter(key => key.startsWith(prefix)); if (keys.length) await storage.multiRemove(keys); } catch { /* nothing cached */ }
    },
  };
}
export const offlineCache = createOfflineCache(AsyncStorage);
