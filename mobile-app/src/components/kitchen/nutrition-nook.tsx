import { Pressable } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { AppText } from '@/components/ui/core';
import type { RingKey } from '@/domain/nutrition-rings';
import { KITCHEN, PixelPanel, PixelSprite, type ArtName } from './pixel';

/** Shared pieces of the Nutrition status screen (the rest is in retro-status.tsx). */
// Bright ring colours for the navy status windows: the theme's ring colours include near-black ink, which would vanish there.
export const STAT: Record<RingKey, { color: string; sprite: ArtName }> = {
  fuel: { color: '#FF6FB5', sprite: 'bread' }, protein: { color: '#F8E45C', sprite: 'drumstick' }, fibre: { color: '#8CCB9A', sprite: 'carrot' },
};

/** "Achievement unlocked": a pixel toast with a trophy, the way games celebrate. */
export function AchievementToast({ text, onClose, closeLabel }: { text: string; onClose: () => void; closeLabel: string }) {
  const reduced = useReducedMotion();
  return <Animated.View entering={reduced ? undefined : FadeInDown.duration(220)}>
    <PixelPanel colors={{ fill: '#FFF3B8', light: '#FFFBE0', shade: '#E8C95A', line: '#7A5208' }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
      <PixelSprite name="trophy" size={32} />
      <AppText accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '700', color: '#4A3206' }}>{text}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={10}><AppText style={{ fontSize: 15, fontWeight: '800', color: KITCHEN.fridge.line }}>{closeLabel}</AppText></Pressable>
    </PixelPanel>
  </Animated.View>;
}

