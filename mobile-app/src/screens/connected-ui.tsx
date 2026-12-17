import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { DeviceEventEmitter, Pressable } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppText, Button, Card, EmptyState, PageHeader, Screen } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { radii } from '@/theme/tokens';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { getAuth } from '@/services/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBackend } from '@/services/backend';
import { kitchenFailure } from '@/repositories/backend-kitchen-store';
import { activeHouseholdKey, getActiveHouseholdRevision, subscribeHouseholdSelection } from '@/services/active-household-service';
import { errorMessage } from '@/services/kitchen-api';
import { connectivity } from '@/services/connectivity';
import { offlineCache } from '@/services/offline-cache';
import { feedback } from '@/services/feedback';
import Animated, { FadeInDown } from 'react-native-reanimated';

export function useKitchenIdentity() {
  const { user } = useAuth(); const auth = getAuth();
  const householdRevision = useSyncExternalStore(subscribeHouseholdSelection, () => getActiveHouseholdRevision(auth), () => 0);
  return `${user?.id}:${auth.getIdentityRevision()}:${householdRevision}`;
}
export function useCopy() { const { language } = useLanguage(); return (english: string, arabic: string) => language === 'ar' ? arabic : english; }
export function ConnectedScreen({ title, children, footer, back = true, headerAction, refreshControl }: PropsWithChildren<{ title: string; footer?: React.ReactNode; back?: boolean; headerAction?: React.ReactNode; refreshControl?: React.ComponentProps<typeof Screen>['refreshControl'] }>) {
  const { user, ready, busy } = useAuth(); const { language } = useLanguage(); const copy = useCopy();
  const leave = () => router.canGoBack() ? router.back() : router.replace('/more');
  const backControl = back ? <Pressable accessibilityRole="button" accessibilityLabel={copy('Back', 'رجوع')} onPress={leave} hitSlop={6} style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radii.control, backgroundColor: pressed ? '#00000010' : 'transparent' })}><Icon name="back" size={22} rtl={language === 'ar'} /></Pressable> : undefined;
  return <SafeAreaView edges={back ? ['top','bottom','left','right'] : []} style={{ flex: 1 }}><Screen refreshControl={refreshControl} footer={user ? footer : undefined} rtl={language === 'ar'}><PageHeader compact title={title} action={headerAction} back={backControl} />
    {!ready || busy ? <AppText>{copy('Loading your account…', 'جارٍ تحميل حسابك…')}</AppText> : !user ? <EmptyState title={copy('Your kitchen, together', 'مطبخك في مكان واحد')} description={copy('Sign in to sync recipes, plans and shopping with your household.', 'سجّل الدخول لمزامنة الوصفات والخطط والمشتريات مع أسرتك.')} action={copy('Sign in', 'تسجيل الدخول')} onPress={() => router.push('/login')} /> : children}</Screen></SafeAreaView>;
}
async function householdCacheKey(userId: string, resource: string) {
  const backend = getBackend().storageUrl;
  const id = await AsyncStorage.getItem(activeHouseholdKey(backend, userId)).catch(() => null);
  return id ? JSON.stringify([backend, id, resource]) : null;
}

/** `offlineKey` keeps the last result on the phone, shown when the server can't be reached. */
export function useKitchenData<T>(loader: () => Promise<T>, offlineKey?: string) {
  const { language } = useLanguage();
  const { user, ready, busy } = useAuth(); const revision = getAuth().getIdentityRevision();
  const [householdRevision, setHouseholdRevision] = useState(() => getActiveHouseholdRevision(getAuth()));
  useEffect(() => subscribeHouseholdSelection(() => setHouseholdRevision(getActiveHouseholdRevision(getAuth()))), []);
  const owner = user && ready && !busy ? `${user.id}:${revision}:${householdRevision}` : null;
  const [state, setState] = useState<{ owner: string | null; data: T | null; error: string | null; loading: boolean }>({ owner: null, data: null, error: null, loading: false });
  const generation = useRef(0); const loaderRef = useRef(loader); loaderRef.current = loader;
  const reload = useCallback(async () => {
    const request = ++generation.current;
    if (!owner) { setState({ owner: null, data: null, error: null, loading: false }); return; }
    setState(current => ({ owner, data: current.owner === owner ? current.data : null, error: null, loading: true }));
    try {
      const data = await loaderRef.current();
      const key = offlineKey && user ? await householdCacheKey(user.id, offlineKey) : null;
      if (request === generation.current && revision === getAuth().getIdentityRevision()) {
        setState({ owner, data, error: null, loading: false });
        if (key && user) offlineCache.write(user.id, key, data);
      }
    } catch (error) {
      const offline = connectivity.isOffline() && kitchenFailure(error) === 'network';
      const key = offline && offlineKey && user ? await householdCacheKey(user.id, offlineKey) : null;
      const saved = key && user ? await offlineCache.read<T>(user.id, key) : null;
      // Offline with a saved copy: show it; the offline banner says why it may be out of date.
      if (request === generation.current && revision === getAuth().getIdentityRevision()) setState(current => saved && current.data === null ? { owner, data: saved, error: null, loading: false }
        : { owner, data: offline && current.owner === owner ? current.data : null, error: current.owner === owner && current.data !== null && offline ? null : errorMessage(error, language), loading: false });
    }
  }, [owner, revision, offlineKey, user, language]);
  useFocusEffect(useCallback(() => {
    void reload();
    const changes = DeviceEventEmitter.addListener('remi-widget-change', () => {void reload();});
    return () => { changes.remove(); generation.current++; };
  }, [reload]));
  return { data: owner && state.owner === owner ? state.data : null, error: owner && state.owner === owner ? state.error : null, loading: !!owner && (state.owner !== owner || state.loading), reload };
}
export function DataNotice({ loading, error, reload }: { loading: boolean; error: string | null; reload: () => Promise<void> }) {
  const copy = useCopy();
  return error ? <Card><AppText accessibilityRole="alert">{error}</AppText><Button label={copy('Try again', 'حاول مجددًا')} onPress={() => { void reload(); }} /></Card> : loading ? <AppText accessibilityLiveRegion="polite" muted>{copy('Loading…', 'جارٍ التحميل…')}</AppText> : null;
}
export function useAction(reload?: () => Promise<void>) {
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null); const lock = useRef(false);
  /**
   * `cue` is the haptic and sound on success; with none, a success message still gets the success cue.
   * `success` may depend on what the action returned, e.g. null when it only opened a further step.
   */
  const run = async (action: () => Promise<unknown>, success?: string | ((result: unknown) => string | null), cue?: 'success' | 'pop' | 'remove' | 'tick') => {
    if (lock.current) return false; lock.current = true; setBusy(true); setMessage(null); const revision = getAuth().getIdentityRevision();
    try {
      const result = await action(); if (revision !== getAuth().getIdentityRevision()) return false;
      const text = typeof success === 'function' ? success(result) : success;
      if (cue) feedback[cue](); else if (text) feedback.success();
      await reload?.(); setMessage(text ?? null); return true;
    }
    catch (error) { if (revision === getAuth().getIdentityRevision()) { feedback.error(); setMessage(errorMessage(error, language)); } return false; }
    finally { lock.current = false; setBusy(false); }
  };
  return { busy, message, run, clear: () => setMessage(null) };
}
export function Feedback({ message }: { message: string | null }) {
  return message ? <Animated.View key={message} entering={FadeInDown.duration(200)}><AppText accessibilityLiveRegion="polite">{message}</AppText></Animated.View> : null;
}
