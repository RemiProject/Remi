import { shoppingLines, validShoppingItem, type ShoppingItem, type ShoppingInput } from '../domain/shopping';
import type { KeyValueStorage } from './inventory-repository';
/** Installation-wide key from before lists were kept per account. Read once, moved to the first account, then removed. */
export const SHOPPING_KEY = 'remi.cookbook.shopping-list';
/** The private Quick List of one account (or of the signed-out device). Another account on the phone never reads it. */
export const shoppingKey = (owner: string) => `${SHOPPING_KEY}:${owner}`;
export const SIGNED_OUT_OWNER = 'signed-out';
const initial = { items: [] as readonly ShoppingItem[], status: 'loading' as 'loading' | 'ready' | 'error', pending: false, writeError: false };
let sequence = 0;
export class ShoppingStore {
  private snapshot = initial;
  private listeners = new Set<() => void>();
  private reading: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private owner: string | null = null;
  private ownerRevision = 0;
  constructor(private storage: KeyValueStorage & { removeItem?(key: string): Promise<void> }) {}
  /** Binds the list to the signed-in account (null while signed out). Until the first call nothing is read. */
  setOwner = (userId: string | null) => {
    const owner = userId ?? SIGNED_OUT_OWNER;
    if (owner === this.owner) return Promise.resolve();
    this.owner = owner; this.ownerRevision++; this.reading = null;
    this.publish({ items: [], status: 'loading', pending: false, writeError: false });
    return this.hydrate();
  };
  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => initial;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private publish(changes: Partial<typeof initial>) { this.snapshot = { ...this.snapshot, ...changes }; this.listeners.forEach((listener) => listener()); }
  hydrate = () => {
    if (this.reading) return this.reading;
    if (this.snapshot.status === 'ready' || this.owner === null) return Promise.resolve();
    this.publish({ status: 'loading' });
    const owner = this.owner, revision = this.ownerRevision;
    const read = async () => {
      const own = await this.storage.getItem(shoppingKey(owner));
      if (own !== null || owner === SIGNED_OUT_OWNER) return own;
      // Same rule as the Kitchen view choice: the old installation-wide list can only belong to one account.
      const legacy = await this.storage.getItem(SHOPPING_KEY);
      if (legacy === null || revision !== this.ownerRevision) return null;
      await this.storage.setItem(shoppingKey(owner), legacy);
      await this.storage.removeItem?.(SHOPPING_KEY);
      return legacy;
    };
    const reading = read().then((raw) => {
      if (revision !== this.ownerRevision) return;
      const data = raw === null ? { version: 1, items: [] } : JSON.parse(raw);
      if (!data || typeof data !== 'object' || Array.isArray(data) || data.version !== 1 || Object.keys(data).length !== 2 || !Array.isArray(data.items) || !data.items.every(validShoppingItem) || new Set(data.items.map((item: ShoppingItem) => item.id)).size !== data.items.length) throw new Error('Invalid shopping list');
      this.publish({ items: data.items, status: 'ready', writeError: false });
    }).catch(() => { if (revision === this.ownerRevision) this.publish({ status: 'error' }); }).finally(() => { if (this.reading === reading) this.reading = null; });
    this.reading = reading;
    return reading;
  };
  private mutate(operation: (items: readonly ShoppingItem[]) => ShoppingItem[]) {
    if (this.snapshot.status !== 'ready' || this.owner === null) return Promise.reject(new Error('Shopping list not ready'));
    const owner = this.owner, revision = this.ownerRevision;
    const task = this.queue.then(async () => {
      // A change made for one account never lands in the next account's list.
      if (revision !== this.ownerRevision) throw new Error('Account changed');
      this.publish({ pending: true, writeError: false });
      try {
        const next = operation(this.snapshot.items);
        if (!next.every(validShoppingItem)) throw new Error('Invalid shopping item');
        await this.storage.setItem(shoppingKey(owner), JSON.stringify({ version: 1, items: next }));
        if (revision === this.ownerRevision) this.publish({ items: next });
      } catch (error) { if (revision === this.ownerRevision) this.publish({ writeError: true }); throw error; }
      finally { if (revision === this.ownerRevision) this.publish({ pending: false }); }
    });
    this.queue = task.catch(() => undefined); return task;
  }
  save = (input: ShoppingInput, id?: string) => this.mutate((items) => {
    const previous = id ? items.find((item) => item.id === id) : undefined;
    if (id && !previous) throw new Error('Item not found');
    const timestamp = new Date(Math.max(Date.now(), previous ? Date.parse(previous.updatedAt) : 0)).toISOString();
    let nextId: string;
    do { nextId = `shopping_${Date.now().toString(36)}_${(++sequence).toString(36)}`; } while (items.some((item) => item.id === nextId));
    const item: ShoppingItem = { ...input, id: previous?.id ?? nextId, purchased: previous?.purchased ?? false, createdAt: previous?.createdAt ?? timestamp, updatedAt: timestamp };
    return previous ? items.map((entry) => entry.id === id ? item : entry) : [...items, item];
  });
  addLines = (text: string) => {
    const inputs = shoppingLines(text);
    return this.mutate(items => {
      const timestamp = new Date().toISOString();
      const pendingNames = new Set(items.filter(item => !item.purchased).map(item => item.name.toLocaleLowerCase()));
      const added: ShoppingItem[] = [];
      for (const input of inputs) {
        const name = input.name.toLocaleLowerCase();
        if (pendingNames.has(name)) continue;
        pendingNames.add(name);
        let id: string;
        do { id = `shopping_${Date.now().toString(36)}_${(++sequence).toString(36)}`; } while (items.some(item => item.id === id));
        added.push({ ...input, id, purchased: false, createdAt: timestamp, updatedAt: timestamp });
      }
      return [...items, ...added];
    });
  };
  toggle = (id: string) => this.mutate((items) => {
    if (!items.some((item) => item.id === id)) throw new Error('Item not found');
    return items.map((item) => item.id === id ? { ...item, purchased: !item.purchased, updatedAt: new Date(Math.max(Date.now(), Date.parse(item.updatedAt))).toISOString() } : item);
  });
  remove = (id: string) => this.mutate((items) => { if (!items.some((item) => item.id === id)) throw new Error('Item not found'); return items.filter((item) => item.id !== id); });
  clearPurchased = () => this.mutate((items) => items.filter((item) => !item.purchased));
}
