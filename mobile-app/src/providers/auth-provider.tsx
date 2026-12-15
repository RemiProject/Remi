import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { AuthStore } from '@/repositories/auth-store';
import { getAuth } from '@/services/auth';
import { offlineCache } from '@/services/offline-cache';

const Context = createContext<AuthStore | null>(null);
export function AuthProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => {
    const auth = new AuthStore(getAuth);
    // Signing out or deleting the account also removes the offline copies of that account's kitchen.
    const { logout, deleteAccount } = auth;
    auth.logout = async () => { await logout(); await offlineCache.clear(); };
    auth.deleteAccount = async (proof) => { const owner = auth.getSnapshot().user?.id; const key = await deleteAccount(proof); if (!key) { await offlineCache.clear(); if (owner) await import('@/services/pending-receipt').then(m => m.pendingReceipt(owner).purge()).catch(() => undefined); } return key; };
    return auth;
  });
  useEffect(() => {
    const retry = () => { void getAuth().retryRevocations().catch(() => undefined); };
    void store.restore();
    retry();
    const timer = setInterval(() => { if (AppState.currentState === 'active') retry(); }, 30000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') { void store.restore(); retry(); } });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [store]);
  // Keep this device's push token on the signed-in account; permission is only asked from Notifications.
  const userId = useSyncExternalStore(store.subscribe, () => store.getSnapshot().user?.id ?? null, () => null);
  const signedIn = useRef<string | null>(null);
  useEffect(() => {
    const previous = signedIn.current;
    signedIn.current = userId;
    // Any way of leaving an account (sign-out, deletion, a revoked session) releases the push token and the offline copies.
    // Release before registering the next account, so the new token is never the one being deleted.
    void import('@/services/push-registration').then(async push => {
      if (previous && previous !== userId) { await push.releasePush(); await offlineCache.clear(previous); }
      if (userId && signedIn.current === userId) await push.enablePush(false);
    });
  }, [userId]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useAuth() {
  const store = useContext(Context);
  if (!store) throw new Error('useAuth requires AuthProvider');
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return { ...snapshot, login: store.login, loginWithResult: store.loginWithResult, logout: store.logout, deleteAccount: store.deleteAccount, restore: store.restore };
}
