import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/ui/core';
import { feedback } from '@/services/feedback';
import { useLanguage } from '@/providers/language-provider';
import { FlameArt, GardenGlyph, ProgressGlyph, TodayGlyph } from './bloom-art';
import { BLOOM, useBloomPalette, BLOOM_RADIUS } from './bloom-theme';

export type BloomView = 'today' | 'progress' | 'garden';
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Title, compact streak and the yellow My Health shortcut. `standalone` screens sit outside the tab bar, so they
 * take the status-bar inset themselves; tab screens already do.
 */
export function NutritionHeader({ streakDays, standalone = false, children }: { streakDays: number; standalone?: boolean; children?: React.ReactNode }) {
  const palette = useBloomPalette();
  const { language } = useLanguage();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const streakLabel = t(`${streakDays}-day streak`, `سلسلة ${streakDays.toLocaleString(language)} أيام`);
  return <SafeAreaView edges={standalone ? ['top'] : []} style={{ backgroundColor: palette.background }}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, gap: 10 }}>
      <View style={{ flex: 1, minWidth: 0, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <AppText accessibilityRole="header" numberOfLines={1} style={{ fontSize: 26, lineHeight: 32, fontWeight: '600', color: palette.text, flexShrink: 1 }}>{t('Nutrition', 'التغذية')}</AppText>
        <View accessibilityLabel={streakLabel} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ display: 'none', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.surfaceSoft }}>
          <FlameArt size={16} />
          <AppText variant="caption" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, fontWeight: '500', color: palette.text }}>{streakDays.toLocaleString(language)}</AppText>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={streakLabel + ' · ' + t('My Health', 'صحتي')} onPress={() => router.push('/health')} hitSlop={6}
        style={({ pressed }) => ({ minWidth: 48, minHeight: 48, paddingHorizontal: 8, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: BLOOM.yellow, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.96 : 1 }],
          boxShadow: '0 4px 12px rgba(255, 220, 85, 0.45)', elevation: 3 } as object)}>
        <FlameArt size={22} /><AppText variant="caption" style={{ fontSize: 12, fontWeight: '600', color: BLOOM.navy }}>{streakDays.toLocaleString(language)}</AppText>
      </Pressable>
    </View>
    {children}
  </SafeAreaView>;
}

const SEGMENTS: { key: BloomView; en: string; ar: string; glyph: (color: string) => React.ReactNode }[] = [
  { key: 'today', en: 'Today', ar: 'اليوم', glyph: color => <TodayGlyph size={18} color={color} /> },
  { key: 'progress', en: 'Progress', ar: 'التقدم', glyph: color => <ProgressGlyph size={18} color={color} /> },
  { key: 'garden', en: 'Garden', ar: 'الحديقة', glyph: color => <GardenGlyph size={18} color={color} /> },
];

/**
 * The persistent Today / Progress / Garden switch. One cobalt pill slides beneath the selected segment; the switch is
 * a plain state change, so moving between the three never pushes a screen or needs scrolling.
 */
export function NutritionSegments({ value, onChange }: { value: BloomView; onChange: (view: BloomView) => void }) {
  const palette = useBloomPalette();
  const { language } = useLanguage();
  const ar = language === 'ar';
  const reduced = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const index = Math.max(0, SEGMENTS.findIndex(segment => segment.key === value));
  const inner = Math.max(0, trackWidth - 8);
  const segmentWidth = inner / SEGMENTS.length;
  // In Arabic the first segment sits on the right, so the pill's offset counts from the far end.
  const slot = ar ? SEGMENTS.length - 1 - index : index;
  const offset = useSharedValue(0);
  useEffect(() => { offset.set(withTiming(slot * segmentWidth, { duration: reduced ? 0 : 260, easing: EASE_OUT })); }, [offset, slot, segmentWidth, reduced]);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
  return <View style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
    <View accessibilityRole="tablist" onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}
      style={{ direction: 'ltr', flexDirection: ar ? 'row-reverse' : 'row', minHeight: 56, padding: 4, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.dark ? '#1A2640' : '#ECE9DE', boxShadow: palette.dark ? 'none' : 'inset 0 1px 2px rgba(23,35,63,0.08)' } as object}>
      {trackWidth > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: segmentWidth, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.cobalt, boxShadow: '0 4px 12px rgba(41, 73, 216, 0.28)' } as object, pillStyle]} />}
      {SEGMENTS.map(segment => {
        const selected = segment.key === value;
        const color = selected ? palette.onCobalt : palette.muted;
        return <Pressable key={segment.key} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={ar ? segment.ar : segment.en}
          onPress={() => { if (!selected) { feedback.select(); onChange(segment.key); } }}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48 }}>
          {segment.glyph(color)}
          <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontSize: 14, lineHeight: 19, fontWeight: selected ? '600' : '500', color, flexShrink: 1 }}>{ar ? segment.ar : segment.en}</AppText>
        </Pressable>;
      })}
    </View>
  </View>;
}
