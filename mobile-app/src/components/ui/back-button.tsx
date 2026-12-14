import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useRemyTheme } from '@/theme/provider';
import { layout, radii, spacing } from '@/theme/tokens';
import { AppText } from './core';
import { Icon } from './icon';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Leaves the current screen. Uses real history when there is some (Android hardware back and iOS swipe both
 * pop the same stack), otherwise replaces with a known parent so a deep link never strands the user.
 */
export function goBackOr(fallback: string | { pathname: string; params?: Record<string, string> }) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

/**
 * The one back control for every screen header: a quiet 44 pt link with a directional arrow and a label. No
 * container or border at rest, so it reads as navigation rather than as a button. It mirrors under RTL, shows a
 * focus outline, and eases with a soft press. The arrow sits on the screen gutter (the padding is pulled back
 * by `spacing.sm`), so it lines up with the title. Use `PageHeader`'s `back` slot (or the text `Button` with
 * `icon="back"`, which renders this) rather than hand-rolling a back link.
 */
export function BackButton({ label, onPress, rtl, disabled = false, fallback = '/' }: {
  label: string; onPress?: () => void; rtl?: boolean; disabled?: boolean; fallback?: string | { pathname: string; params?: Record<string, string> };
}) {
  const { colors } = useRemyTheme();
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const press = (down: boolean) => { setPressed(down); scale.set(withTiming(down && !reduced ? 0.97 : 1, { duration: 120, easing: EASE_OUT })); };
  const handle = onPress ?? (() => goBackOr(fallback));
  return <Animated.View style={[styles.wrap, pressStyle]}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
      onPress={handle} onPressIn={() => press(true)} onPressOut={() => press(false)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      hitSlop={6} pressRetentionOffset={12}
      style={[styles.control, {
        backgroundColor: pressed && !disabled ? colors.pressedSurface : 'transparent',
        borderColor: focused ? colors.focusBorder : 'transparent',
        opacity: disabled ? 0.5 : 1,
        direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row',
      }]}>
      <Icon name="back" size={20} color={colors.primary} rtl={rtl} />
      <AppText variant="label" style={{ color: disabled ? colors.disabledText : colors.text }}>{label}</AppText>
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', maxWidth: '100%', marginStart: -spacing.sm },
  control: {
    minHeight: layout.minTouchTarget, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.sm, borderWidth: 2,
    alignItems: 'center', alignSelf: 'flex-start', gap: spacing.sm,
  },
});
