import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { PermissionsAndroid, Platform, Pressable, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AppText } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { feedback } from '@/services/feedback';
import { speech, speechLocale } from '@/services/speech';
import { useRemyTheme } from '@/theme/provider';
import { palette, spacing } from '@/theme/tokens';

type State = 'idle' | 'listening' | 'finishing' | 'denied' | 'failed';

/**
 * Tap to talk, tap again when done. Shows what Remi heard as you speak, then hands the final text to onResult.
 * Renders nothing where speech isn't available (Expo Go and older builds), so callers keep their typing path.
 */
export function VoiceInput({ prompt, example, disabled, onResult }: { prompt: string; example: string; disabled?: boolean; onResult: (text: string) => void }) {
  const { language } = useLanguage(); const ar = language === 'ar';
  const { colors } = useRemyTheme(); const reduced = useReducedMotion();
  const [state, setState] = useState<State>('idle');
  const [heard, setHeard] = useState('');
  const live = useRef(false);
  const result = useRef(onResult);
  const focused = useRef(false);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    setState('idle');
    const module = speech;
    if (!module) return;
    const subscription = module.addListener('onTranscript', event => {
      if (!live.current) return;
      setHeard(event.text);
      if (event.isFinal && Platform.OS === 'android') {
        live.current = false;
        setState(event.text.trim() ? 'idle' : 'failed');
        if (event.text.trim()) result.current(event.text.trim());
      } });
    // Leaving the screen mid-sentence must release the microphone.
    return () => { focused.current = false; subscription.remove(); if (live.current) void module.cancel(); live.current = false; };
  }, []));
  const engine = speech;
  if (!engine || (Platform.OS === 'android' && Number(Platform.Version) < 31)) return null;

  const start = async () => {
    result.current = onResult;
    const allowed = Platform.OS === 'android'
      ? await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO).catch(() => 'denied') === 'granted'
      : await engine.requestPermission();
    if (!focused.current) return;
    if (!allowed) { setState('denied'); return; }
    setHeard(''); live.current = true; setState('listening'); feedback.select();
    try { await engine.start(speechLocale(language)); } catch { live.current = false; setState('failed'); }
  };
  const stop = async () => {
    setState('finishing'); feedback.select();
    const text = (await engine.stop().catch(() => heard)).trim();
    if (!live.current) return;
    live.current = false; setState(text || Platform.OS !== 'android' ? 'idle' : 'failed');
    if (text) onResult(text); else setHeard('');
  };
  const listening = state === 'listening';
  // White on pink while listening; otherwise the theme's text-on-primary (dark text on lemon in dark mode).
  const ink = listening ? '#FFFFFF' : colors.onPrimary;
  const label = listening ? (ar ? 'إنهاء التحدث' : 'Done talking') : state === 'finishing' ? (ar ? 'جارٍ الفهم…' : 'Understanding…') : prompt;
  return <View style={{ gap: spacing.sm }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy: state === 'finishing', disabled: disabled || state === 'finishing' }}
      disabled={disabled || state === 'finishing'} onPress={() => { void (listening ? stop() : start()); }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.lg, borderRadius: 28,
        backgroundColor: listening ? palette['Hot Pink'] : colors.primary, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <Animated.View style={[{ width: 12, height: 12, borderRadius: 6, backgroundColor: ink },
        listening && !reduced && { animationName: { from: { opacity: 1 }, to: { opacity: 0.25 } }, animationDuration: 700, animationDirection: 'alternate', animationIterationCount: 'infinite' }]} />
      <AppText variant="label" style={{ color: ink, flex: 1 }}>{label}</AppText>
    </Pressable>
    {(listening || state === 'finishing') && <AppText accessibilityLiveRegion="polite" style={{ minHeight: 24 }}>{heard || (ar ? 'أسمعك…' : 'Listening…')}</AppText>}
    {state === 'idle' && <AppText variant="caption" muted>{example}</AppText>}
    {state === 'denied' && <AppText accessibilityRole="alert">{ar ? 'اسمح لريمي بالميكروفون والتعرّف على الكلام من الإعدادات، أو اكتب بدلًا من ذلك.' : 'Allow Remi to use the microphone and speech recognition in Settings, or type instead.'}</AppText>}
    {state === 'failed' && <AppText accessibilityRole="alert">{ar ? 'التعرّف على الكلام غير متاح الآن. اكتب بدلًا من ذلك.' : "Speech recognition isn't available right now. Type instead."}</AppText>}
  </View>;
}
