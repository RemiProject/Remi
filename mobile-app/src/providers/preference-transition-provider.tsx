import { createContext, useCallback, useContext, useRef, useState, type ComponentRef, type PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

type LanguageOverlay = {
  message: string;
  colors: { backdrop: string; surface: string; text: string; accent: string; shadow: string };
};
type TransitionOptions = { languageOverlay?: LanguageOverlay };
type Transition = (work: () => void, label: string, options?: TransitionOptions) => Promise<void>;

const Context = createContext<Transition>(async work => work());
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const CROSSFADE_MS = 400;
const LANGUAGE_FADE_IN_MS = 150;
const LANGUAGE_HOLD_MS = 350;
const LANGUAGE_FADE_OUT_MS = 200;

/** Coordinates preference updates without unmounting the live application tree. */
export function PreferenceTransitionProvider({ children }: PropsWithChildren) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [languageOverlay, setLanguageOverlay] = useState<LanguageOverlay | null>(null);
  const snapshotOpacity = useSharedValue(0);
  const overlayOpacity = useSharedValue(0);
  const reduced = useReducedMotion();
  const queue = useRef<Promise<void>>(Promise.resolve());
  const snapshotStyle = useAnimatedStyle(() => ({ opacity: snapshotOpacity.get() }));
  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.get() }));

  const animateOverlay = useCallback((to: number, duration: number) => new Promise<void>(resolve => {
    overlayOpacity.set(withTiming(to, { duration, easing: Easing.bezier(0.23, 1, 0.32, 1) }, finished => {
      if (finished) runOnJS(resolve)();
    }));
  }), [overlayOpacity]);

  const runLanguageTransition = useCallback(async (work: () => void, overlay: LanguageOverlay, log: (stage: string) => void) => {
    setLanguageOverlay(overlay);
    overlayOpacity.set(reduced ? 1 : 0);
    try {
      // State must mount and paint before the language and direction are committed.
      await frame();
      await frame();
      if (!reduced) await animateOverlay(1, LANGUAGE_FADE_IN_MS);
      log('language overlay visible');

      work();
      log('preference committed');
      await frame();
      await frame();
      log('updated layout rendered');

      // A static native-driven hold remains in reduced motion so the status never flashes.
      await animateOverlay(1, LANGUAGE_HOLD_MS);
      if (!reduced) await animateOverlay(0, LANGUAGE_FADE_OUT_MS);
    } finally {
      overlayOpacity.set(0);
      setLanguageOverlay(null);
      log('language overlay dismissed');
    }
  }, [animateOverlay, overlayOpacity, reduced]);

  const runSnapshotTransition = useCallback(async (work: () => void, log: (stage: string) => void) => {
    if (reduced || !root.current) {
      work();
      log('preference committed without motion');
      return;
    }

    let uri: string | null = null;
    try {
      // Let pending segmented-control feedback land in the outgoing frame.
      await frame();
      uri = await captureRef(root, { format: 'png', quality: 1, result: 'tmpfile' });
      snapshotOpacity.set(1);
      setSnapshot(uri);
      await frame();
      log('outgoing interface captured');
    } catch (error) {
      if (__DEV__) console.warn('[preference-transition] snapshot unavailable', error);
    }

    work();
    log('preference committed');
    await frame();
    await frame();
    log('updated layout rendered');

    if (!uri) return;
    await new Promise<void>(resolve => {
      snapshotOpacity.set(withTiming(0, { duration: CROSSFADE_MS, easing: Easing.bezier(0.23, 1, 0.32, 1) }, finished => {
        if (finished) runOnJS(resolve)();
      }));
    });
    setSnapshot(null);
    releaseCapture(uri);
    log('crossfade completed');
  }, [reduced, snapshotOpacity]);

  const run = useCallback<Transition>((work, label, options) => {
    const operation = queue.current.then(async () => {
      const log = (stage: string) => { if (__DEV__) console.info(`[preference-transition] ${label}: ${stage}`, Date.now()); };
      log('transition start');
      if (options?.languageOverlay) await runLanguageTransition(work, options.languageOverlay, log);
      else await runSnapshotTransition(work, log);
    });
    queue.current = operation.catch(() => undefined);
    return operation;
  }, [runLanguageTransition, runSnapshotTransition]);

  return <Context.Provider value={run}>
    <View ref={root} collapsable={false} style={styles.root}>
      {children}
      {snapshot ? <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.snapshot, snapshotStyle]}>
        <Image source={{ uri: snapshot }} style={StyleSheet.absoluteFill} contentFit="fill" transition={0} />
      </Animated.View> : null}
      {languageOverlay ? <Animated.View
        accessibilityRole="progressbar"
        accessibilityLabel={languageOverlay.message}
        accessibilityViewIsModal
        style={[styles.languageLayer, { backgroundColor: languageOverlay.colors.backdrop }, overlayStyle]}
      >
        <View style={[styles.languageCard, {
          backgroundColor: languageOverlay.colors.surface,
          shadowColor: languageOverlay.colors.shadow,
        }]}>
          <ActivityIndicator animating={!reduced} size="small" color={languageOverlay.colors.accent} />
          <Text style={[styles.languageText, { color: languageOverlay.colors.text }]}>{languageOverlay.message}</Text>
        </View>
      </Animated.View> : null}
    </View>
  </Context.Provider>;
}

export const usePreferenceTransition = () => useContext(Context);
const styles = StyleSheet.create({
  root: { flex: 1 },
  snapshot: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10000, elevation: 10000 },
  languageLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 11000, elevation: 11000, alignItems: 'center', justifyContent: 'center' },
  languageCard: {
    width: 196,
    minHeight: 104,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    elevation: 5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
  languageText: { fontSize: 15, lineHeight: 21, fontWeight: '500', textAlign: 'center' },
});
