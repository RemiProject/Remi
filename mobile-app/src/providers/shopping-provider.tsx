import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ShoppingStore } from '@/repositories/shopping-store';
import { useAuth } from '@/providers/auth-provider';
const ShoppingContext = createContext<ShoppingStore | null>(null);
export function ShoppingProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => new ShoppingStore(AsyncStorage));
  return <ShoppingContext.Provider value={store}>{children}</ShoppingContext.Provider>;
}
export function useShopping() {
  const store = useContext(ShoppingContext);
  if (!store) throw new Error('useShopping requires ShoppingProvider');
  return { ...useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot), retry: store.hydrate, save: store.save, addLines: store.addLines, toggle: store.toggle, remove: store.remove, clearPurchased: store.clearPurchased };
}
/** Lives inside AuthProvider: keeps the private Quick List bound to whoever is signed in. */
export function ShoppingAccountBinding() {
  const store = useContext(ShoppingContext);
  const { user, ready } = useAuth();
  const owner = user?.id ?? null;
  useEffect(() => { if (store && ready) void store.setOwner(owner); }, [store, ready, owner]);
  return null;
}
