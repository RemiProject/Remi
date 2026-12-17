import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { catalogLabel } from '@/i18n/catalog-labels';
import { layout } from '@/theme/tokens';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { AppText } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { AppleIcon, MoonIcon, SunIcon, SunriseIcon } from '@/components/bloom/bloom-art';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';
import { useLanguage } from '@/providers/language-provider';

const MEAL_ICONS: Record<string, { icon: (color: string) => React.ReactNode; tint: string }> = {
  BREAKFAST: { icon: color => <SunriseIcon size={22} color={color} />, tint: '#FCE8DD' },
  LUNCH: { icon: color => <SunIcon size={22} color={color} />, tint: '#FFF3C7' },
  DINNER: { icon: color => <MoonIcon size={22} color={color} />, tint: '#DDE6FB' },
  SNACK: { icon: color => <AppleIcon size={22} color={color} />, tint: '#DCEFE3' },
};

/** Quick log: a bottom sheet with the chosen meal, and two clear ways to add food to it. */
export default function QuickLog() {
  const { meal, date } = useLocalSearchParams<{ meal?: string; date?: string }>(); const { language } = useLanguage(); const palette = useBloomPalette(); const ar = language === 'ar';
  const params = { ...(meal ? { meal } : {}), ...(date ? { date } : {}) };
  const insets = useSafeAreaInsets();
  const label = typeof meal === 'string' && Object.hasOwn(MEAL_ICONS, meal) ? ar ? catalogLabel(meal, language) : meal[0] + meal.slice(1).toLowerCase() : (ar ? 'وجبة' : 'Meal');
  const visual = typeof meal === 'string' && Object.hasOwn(MEAL_ICONS, meal) ? MEAL_ICONS[meal] : undefined;
  const dir = ar ? 'row-reverse' : 'row';
  return <Modal transparent animationType="slide" onRequestClose={() => router.back()}>
    <Pressable onPress={() => router.back()} style={{ flex: 1, backgroundColor: 'rgba(16, 25, 45, 0.45)', justifyContent: 'flex-end' }}>
      <Pressable onPress={() => undefined} style={{ backgroundColor: palette.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%' }}>
        <ScrollView contentContainerStyle={{ padding: layout.sheetPadding, paddingBottom: insets.bottom + layout.sheetPadding, gap: 16 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: palette.hairline }} />
        <View style={{ flexDirection: dir, alignItems: 'center', gap: 12 }}>
          <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: palette.dark ? '#2A3858' : visual?.tint ?? palette.surfaceSoft, alignItems: 'center', justifyContent: 'center' }}>
            {visual ? visual.icon(palette.dark ? BLOOM.cream : BLOOM.navy) : <Icon name="food" size={22} color={palette.text} />}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText accessibilityRole="header" style={{ fontSize: 19, lineHeight: 25, fontWeight: '600', color: palette.text }}>{ar ? `سجّل ${label}` : `Log ${label}`}</AppText>
            <AppText variant="caption" muted>{ar ? 'اختر طريقة الإضافة. ستراجع الكمية قبل الحفظ.' : 'Choose how to add it. You will review the portion before saving.'}</AppText>
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: '/food-entry', params })}
          style={({ pressed }) => ({ minHeight: 52, borderRadius: BLOOM_RADIUS.control, backgroundColor: palette.cobalt, flexDirection: dir, alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.9 : 1 })}>
          <Icon name="search" size={18} color={palette.onCobalt} />
          <AppText variant="label" style={{ color: palette.onCobalt, fontSize: 16, fontWeight: '600' }}>{ar ? 'ابحث عن طعام' : 'Search food'}</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: '/food/manual', params })}
          style={({ pressed }) => ({ minHeight: 52, borderRadius: BLOOM_RADIUS.control, backgroundColor: palette.surface, flexDirection: dir, alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.9 : 1 })}>
          <Icon name="manual" size={18} color={palette.text} />
          <AppText variant="label" style={{ color: palette.text, fontSize: 16 }}>{ar ? 'إضافة طعام يدوياً' : 'Add food manually'}</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="label" style={{ color: palette.cobalt }}>{ar ? 'إلغاء' : 'Cancel'}</AppText>
        </Pressable>
        </ScrollView>
      </Pressable>
    </Pressable>
  </Modal>;
}
