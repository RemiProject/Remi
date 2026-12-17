import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState, PermissionsAndroid, Platform, Pressable, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AppText, Button } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { useLanguage } from '@/providers/language-provider';
import { feedback } from '@/services/feedback';
import { speech, speechLocale } from '@/services/speech';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';

let nextSession = 0;
/** Locales this phone could not recognize during this app session (no language pack, or no on-device recognizer).
 * Remembered so the next visit leads with typing instead of a microphone that fails the same way again. */
const unavailableLocales = new Set<string>();

type State = 'asking' | 'idle' | 'listening' | 'finishing' | 'denied' | 'failed';

/**
 * Tap to talk, tap again when done. Shows what Remi heard as you speak, then hands the final text to onResult.
 * Renders nothing where speech isn't available (Expo Go and older builds), so callers keep their typing path.
 */
export function VoiceInput({ prompt, example, disabled, onResult }: { prompt: string; example: string; disabled?: boolean; onResult: (text: string) => void }) {
  const { language } = useLanguage(); const ar = language === 'ar';
  const { colors, mode } = useRemyTheme(); const reduced = useReducedMotion();
  const [state, setState] = useState<State>('idle');
  const [heard, setHeard] = useState('');
  const active = useRef<{id: string; phase: 'asking' | 'running' | 'stopping'} | null>(null);
  const result = useRef(onResult);
  const [reason, setReason] = useState('');
  const android = Platform.OS === 'android';
  const locale = useRef(speechLocale(language));
  useFocusEffect(useCallback(() => {
    locale.current = speechLocale(language);
    setState('idle');
    const module = speech;
    if (!module) return;
    const subscription = module.addListener('onTranscript', event => {
      if (!active.current || (android && event.id !== active.current.id)) return;
      setHeard(event.text);
      if (!event.isFinal || !android) return;
      active.current = null;
      const text = event.text.trim();
      setReason(event.reason ?? '');
      if (event.reason === 'language') unavailableLocales.add(locale.current);
      if (event.reason === 'cancelled') { setState('idle'); return; }
      if (event.reason === 'denied') { setState('denied'); return; }
      setState(text && event.reason === 'ok' ? 'idle' : 'failed');
      if (text) result.current(text);
    });
    return () => {
      subscription.remove();
      const current = active.current;
      active.current = null;
      if (current && current.phase !== 'asking') {
        void (android ? module.cancel(current.id) : module.cancel()).catch(() => {});
      }
    };
  }, [android, language]));
  const engine = speech;
  if (!engine || (android && Number(Platform.Version) < 31)) return null;

  const start = async () => {
    if (active.current) return;
    result.current = onResult;
    const id = String(++nextSession);
    active.current = { id, phase: 'asking' };
    setReason(''); setHeard(''); setState('asking');
    try {
      const allowed = android
        ? await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO) === 'granted'
        : await engine.requestPermission();
      if (active.current?.id !== id) return;
      if (!allowed || AppState.currentState === 'background') {
        active.current = null; setState(allowed ? 'idle' : 'denied'); return;
      }
      active.current.phase = 'running'; setState('listening'); feedback.select();
      if (android) await engine.start(locale.current, id);
      else await engine.start(locale.current);
    } catch {
      // start() rejects when the phone offers no on-device recognizer for this locale; retrying cannot fix that.
      if (active.current?.id === id) { active.current = null; unavailableLocales.add(locale.current); setReason('unavailable'); setState('failed'); }
    }
  };
  const stop = async () => {
    const current = active.current;
    if (current?.phase !== 'running') return;
    current.phase = 'stopping';
    setState('finishing'); feedback.select();
    try {
      // Android always emits a single terminal event, even when stop races auto-finalization.
      if (android) { await engine.stop(current.id); return; }
      const text = (await engine.stop()).trim();
      if (active.current !== current) return;
      active.current = null; setState(text ? 'idle' : 'failed');
      if (text) result.current(text);
    } catch {
      if (active.current !== current) return;
      active.current = null; setState('failed');
      void (android ? engine.cancel(current.id) : engine.cancel()).catch(() => {});
    }
  };
  const waiting = state === 'asking' || state === 'finishing';
  const failure = heard.trim()
    ? (ar ? 'النص غير مكتمل. راجعه وصحّحه قبل المتابعة.' : 'Partial result. Check and correct the text before continuing.')
    : reason === 'language'
      ? (ar ? 'نزّل لغة التعرّف على الكلام على الجهاز أو اكتب يدويًا.' : 'Download the on-device speech language or type instead.')
      : reason === 'unavailable'
        ? (ar ? 'لم يبدأ التعرّف على الكلام على هذا الهاتف. اكتب يدويًا أو حاول مجددًا.' : "Speech recognition didn't start on this phone. Type instead, or try again.")
      : reason === 'network'
        ? (ar ? 'تعذّر الاتصال. حاول مجددًا أو اكتب يدويًا.' : 'Connection failed. Retry or type instead.')
        : (ar ? 'تعذّر التعرّف على الكلام. حاول مجددًا أو اكتب يدويًا.' : 'Could not recognize speech. Retry or type instead.');
  const listening = state === 'listening';
  // White on pink while listening; otherwise the theme's text-on-primary (dark text on lemon in dark mode).
  const ink = listening ? '#FFFFFF' : colors.onPrimary;
  const label = listening ? (ar ? 'إنهاء التحدث' : 'Done talking') : state === 'finishing' ? (ar ? 'جارٍ الفهم…' : 'Understanding…') : prompt;
  // Once this locale is known to be missing, typing leads and speech stays one small tap away.
  const shownLocale = speechLocale(language);
  if (state !== 'listening' && state !== 'finishing' && state !== 'asking' && unavailableLocales.has(shownLocale)) {
    const arabicSpeech = shownLocale.startsWith('ar');
    return <View style={{ gap: spacing.xs }}>
      <AppText variant="caption" muted accessibilityLiveRegion="polite">{arabicSpeech
        ? (ar ? 'التعرّف على الكلام بالعربية غير متاح على هذا الهاتف الآن. اكتب بدلًا من ذلك، أو نزّل اللغة من إعدادات الهاتف.' : "Arabic speech isn't available on this phone right now. Type instead, or download it in the phone's settings.")
        : (ar ? 'التعرّف على الكلام بالإنجليزية غير متاح على هذا الهاتف الآن. اكتب بدلًا من ذلك.' : "Speech isn't available on this phone right now. Type instead.")}</AppText>
      <Button variant="text" label={ar ? 'جرّب التحدث مجددًا' : 'Try speech again'} disabled={disabled}
        onPress={() => { unavailableLocales.delete(locale.current); void start(); }} />
    </View>;
  }
  // REMI SIGNATURE capture card: one large control and the real recognizer state. No waveform is drawn,
  // because the speech engine reports no audio level; the live transcript is the honest feedback.
  const red = mode === 'dark' ? '#FF7A92' : '#D12A4A';
  const title = listening ? (ar ? 'أستمع…' : 'Listening…') : state === 'finishing' ? (ar ? 'جارٍ الفهم…' : 'Understanding…') : state === 'asking' ? (ar ? 'في انتظار الإذن…' : 'Waiting for permission…') : (ar ? 'اضغط للتحدث' : 'Tap to speak');
  return <View style={{ gap: spacing.sm }}>
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 20, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy: waiting, disabled: disabled || waiting }}
        disabled={disabled || waiting} onPress={() => { void (listening ? stop() : start()); }}
        style={({ pressed }) => ({ width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', borderWidth: listening ? 6 : 0, borderColor: red + '33',
          opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
        <Animated.View style={[{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: listening ? red : colors.primary },
          listening && !reduced && { animationName: { from: { opacity: 1 }, to: { opacity: 0.82 } }, animationDuration: 900, animationDirection: 'alternate', animationIterationCount: 'infinite' }]}>
          <Icon name={listening ? 'stop' : 'mic'} size={32} strokeWidth={2.1} color={listening ? '#FFFFFF' : ink} />
        </Animated.View>
      </Pressable>
      <AppText variant="label" accessibilityLiveRegion="polite" style={{ fontSize: 19, lineHeight: 24, color: colors.text, textAlign: 'center' }}>{title}</AppText>
      <AppText variant="body" style={{ fontSize: 14, lineHeight: 20, textAlign: 'center', color: listening ? red : colors.textSecondary }}>{listening ? (ar ? 'يسجّل · اضغط للإيقاف' : 'Recording · tap to stop') : prompt}</AppText>
    </View>
    {(listening || state === 'finishing') && <View style={{ gap: 6 }}>
      <AppText variant="label" style={{ fontSize: 15, color: colors.textSecondary }}>{ar ? 'ما يسمعه ريمي' : 'What Remi hears'}</AppText>
      <AppText accessibilityLiveRegion="polite" style={{ minHeight: 96, padding: 14, borderRadius: 16, backgroundColor: colors.inputSurface, borderWidth: 2, borderColor: colors.brand, fontSize: 16, lineHeight: 22, color: heard ? colors.text : colors.textTertiary }}>{heard || (ar ? 'أسمعك…' : 'Listening…')}</AppText>
    </View>}
    {state === 'idle' && <AppText variant="caption" style={{ fontSize: 14, lineHeight: 20, color: colors.textSecondary }}>{example}</AppText>}
    {state === 'denied' && <AppText accessibilityRole="alert">{ar ? 'اسمح لريمي بالميكروفون والتعرّف على الكلام من الإعدادات، أو اكتب بدلًا من ذلك.' : 'Allow Remi to use the microphone and speech recognition in Settings, or type instead.'}</AppText>}
    {state === 'failed' && <AppText accessibilityRole="alert">{failure}</AppText>}
  </View>;
}
