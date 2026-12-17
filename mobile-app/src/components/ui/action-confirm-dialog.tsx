import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, View, type ViewStyle } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useRemyTheme } from '@/theme/provider';
import { AppText, ScreenDirectionProvider } from './core';
import { Icon, type IconName } from './icon';

const OPEN_MS = 220;
const CLOSE_MS = 170;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function ActionConfirmDialog({ visible, rtl, title, description, support, cancelLabel, confirmLabel, loadingLabel, icon, busy, error, onCancel, onConfirm }: {
  visible: boolean; rtl: boolean; title: string; description: string; support: string; cancelLabel: string;
  confirmLabel: string; loadingLabel: string; icon: IconName; busy: boolean; error?: string; onCancel: () => void; onConfirm: () => void;
}) {
  const { colors } = useRemyTheme();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const [closing, setClosing] = useState(false);
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: progress.get(), transform: [{ scale: 0.96 + progress.get() * 0.04 }] }));

  useEffect(() => {
    if (!visible) return;
    progress.set(0);
    progress.set(withTiming(1, { duration: reduced ? 0 : OPEN_MS, easing: EASE_OUT }));
  }, [progress, reduced, visible]);

  const finishClose = useCallback(() => { setClosing(false); onCancel(); }, [onCancel]);
  const dismiss = useCallback(() => {
    if (busy || closing) return;
    setClosing(true);
    progress.set(withTiming(0, { duration: reduced ? 0 : CLOSE_MS, easing: EASE_OUT }, finished => {
      if (finished) runOnJS(finishClose)();
    }));
  }, [busy, closing, finishClose, progress, reduced]);

  if (!visible) return null;
  const depth: ViewStyle = Platform.OS === 'web'
    ? { boxShadow: `0 12px 32px ${colors.shadow}` }
    : { shadowColor: '#000000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 6 };
  return <ScreenDirectionProvider value={rtl}><Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent
    onRequestClose={dismiss} onDismiss={() => { progress.set(0); }}>
    <View style={{ flex: 1 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.46)' }, backdropStyle]} />
      <Pressable accessibilityRole="button" accessibilityLabel={cancelLabel} disabled={busy || closing} onPress={dismiss}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Animated.View style={[{ width: '88%', maxWidth: 340 }, cardStyle]}>
          <Pressable accessibilityViewIsModal accessibilityLabel={`${title} ${description}`} onPress={() => {}} style={[{
            width: '100%', borderRadius: 24, padding: 24, gap: 16, direction: rtl ? 'rtl' : 'ltr', backgroundColor: colors.modalSurface,
          }, depth]}>
            <View style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', alignSelf: rtl ? 'flex-end' : 'flex-start', backgroundColor: colors.destructiveSurface }}>
              <Icon name={icon} size={28} strokeWidth={1.9} color={colors.destructive} />
            </View>
            <View style={{ gap: 8 }}>
              <AppText accessibilityRole="header" style={{ fontSize: 21, lineHeight: 27, fontWeight: '600', textAlign: rtl ? 'right' : 'left' }}>{title}</AppText>
              <AppText style={{ fontSize: 15, lineHeight: 22, fontWeight: '400', textAlign: rtl ? 'right' : 'left' }}>{description}</AppText>
              <AppText muted style={{ fontSize: 13, lineHeight: 18, textAlign: rtl ? 'right' : 'left' }}>{support}</AppText>
              {error ? <AppText accessibilityRole="alert" style={{ fontSize: 13, lineHeight: 18, color: colors.errorText, textAlign: rtl ? 'right' : 'left' }}>{error}</AppText> : null}
            </View>
            <View style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', gap: 12 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={cancelLabel} accessibilityState={{ disabled: busy || closing }} disabled={busy || closing} onPress={dismiss}
                style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 8, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.pressedSurface : colors.surfaceMuted, opacity: busy || closing ? 0.6 : 1 })}>
                <AppText style={{ fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{cancelLabel}</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={busy ? loadingLabel : confirmLabel} accessibilityState={{ disabled: busy || closing, busy }} disabled={busy || closing} onPress={onConfirm}
                style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 8, borderRadius: 14, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.destructive, opacity: pressed || busy ? 0.86 : 1 })}>
                {busy && <ActivityIndicator size="small" color={colors.onDestructive} />}
                <AppText style={{ flexShrink: 1, textAlign: 'center', fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.onDestructive }}>{busy ? loadingLabel : confirmLabel}</AppText>
              </Pressable>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </View>
  </Modal></ScreenDirectionProvider>;
}
