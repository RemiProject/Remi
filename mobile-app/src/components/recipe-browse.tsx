import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Card, Chip, PageHeader, SectionHeader, uiStyles } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { PixelFoodIcon } from '@/components/pixel-food-icon';
import { RECIPE_CATEGORIES, RECIPE_SORTS, type RecipeSort } from '@/domain/recipe-categories';
import { LIGHT_KCAL } from '@/domain/nutrition';
import { feedback } from '@/services/feedback';
import { useRemyTheme } from '@/theme/provider';
import { layout, spacing } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
type Category = (typeof RECIPE_CATEGORIES)[number];
type Copy = (en: string, ar: string) => string;

/** The quick filters reuse the cookbook's own filter keys (see `filterRecipes`). */
export const QUICK_FILTERS = ['quick', 'protein', 'light'] as const;
export type QuickFilter = (typeof QUICK_FILTERS)[number];
export const quickLabel = (key: QuickFilter, c: Copy) => key === 'quick' ? c('Under 30 min', 'أقل من ٣٠ دقيقة')
  : key === 'protein' ? c('High protein', 'غني بالبروتين') : c(`Under ${LIGHT_KCAL} kcal`, `أقل من ${LIGHT_KCAL.toLocaleString('ar')} سعرة`);
const sortLabel = (key: RecipeSort, c: Copy) => ({ recommended: c('Recommended', 'المقترحة'), quickest: c('Quickest first', 'الأسرع أولاً'),
  lightest: c('Fewest calories', 'الأقل سعرات'), protein: c('Most protein', 'الأعلى بروتينًا'), name: c('A to Z', 'أبجديًا') })[key];

/**
 * A single glass layer over the page: a faint translucent fill, a hairline edge and a brighter top edge where the light catches it.
 * The page behind is flat, so a real blur would show nothing; this reads as glass without the cost.
 */
function useGlass(strong: boolean) {
  const { mode } = useRemyTheme();
  const light = mode !== 'dark';
  return {
    backgroundColor: light ? `rgba(255, 255, 255, ${strong ? 0.85 : 0.5})` : `rgba(255, 255, 255, ${strong ? 0.12 : 0.05})`,
    borderWidth: 1, borderColor: light ? 'rgba(14, 20, 64, 0.07)' : 'rgba(255, 255, 255, 0.08)', borderTopColor: light ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#0E1440', shadowOpacity: light ? 0.06 : 0, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
  } as const;
}

/** The text tabs' selection mark: a 6 pt pink dot that settles in over 150 ms. */
function Dot({ on }: { on: boolean }) {
  const { colors } = useRemyTheme();
  return <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, opacity: on ? 1 : 0, transform: [{ scale: on ? 1 : 0.4 }],
    transitionProperty: ['opacity', 'transform'], transitionDuration: '150ms', transitionTimingFunction: EASE_OUT }} />;
}

function CategoryTile({ category, selected, rtl, onPress }: { category: Category; selected: boolean; rtl: boolean; onPress: () => void }) {
  const { colors } = useRemyTheme(); const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const glass = useGlass(pressed || selected);
  // Press feel matches Chip: a 120 ms scale on press-in. Selection matches the text tabs: pink dot and a bolder label.
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={rtl ? category.ar : category.en} accessibilityState={{ selected }}
    onPress={() => { feedback.select(); onPress(); }} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} pressRetentionOffset={16}
    style={{ flex: 1, maxWidth: 64, alignItems: 'center', gap: 6, transform: [{ scale: pressed && !reduced ? 0.95 : 1 }], transitionProperty: 'transform', transitionDuration: '120ms', transitionTimingFunction: EASE_OUT }}>
    {/* 48 art pixels at 48 pt: 3 screen pixels each on 3× iPhones, so edges stay crisp. */}
    <View style={[{ width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, glass]}>
      <PixelFoodIcon name={category.key} size={48} />
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%' }}>
      {selected && <Dot on />}
      <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ flexShrink: 1, fontSize: 12, lineHeight: 16, color: selected ? colors.text : colors.textSecondary, fontWeight: selected ? '600' : '400' }}>{rtl ? category.ar : category.en}</AppText>
    </View>
  </AnimatedPressable>;
}

/** The six dish shelves, fixed across the width (no scrolling); tapping the selected one clears it. */
export function CategoryRow({ categories, value, onChange, rtl }: { categories: readonly Category[]; value: string | null; onChange: (key: string | null) => void; rtl: boolean }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4, direction: rtl ? 'rtl' : 'ltr' }}>
    {categories.map(category => <CategoryTile key={category.key} category={category} rtl={rtl}
      selected={value === category.key} onPress={() => onChange(value === category.key ? null : category.key)} />)}
  </View>;
}

function SegmentButton({ icon, label, on, onPress }: { icon: IconName; label: string; on: boolean; onPress: () => void }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { feedback.select(); onPress(); }} hitSlop={{ top: 6, bottom: 6 }}
    style={({ pressed }) => ({ width: 44, height: 36, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}>
    <Icon name={icon} size={16} color={on ? colors.text : colors.textSecondary} />
    {/* The tabs' pink dot again: something here is switched on. */}
    {on && <View style={{ position: 'absolute', top: 6, end: 9, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />}
  </Pressable>;
}

/** Sort and filter as one glass capsule at the end of the tab row, split by a hairline like a segmented control. */
export function BrowseButtons({ sorted, filters, onSort, onFilter, c }: { sorted: boolean; filters: number; onSort: () => void; onFilter: () => void; c: Copy }) {
  const { mode } = useRemyTheme();
  const glass = useGlass(false);
  return <View style={[{ flexDirection: 'row', alignItems: 'center', height: 36, borderRadius: 18 }, glass]}>
    <SegmentButton icon="sort" label={sorted ? c('Sort, changed', 'الترتيب، تم تغييره') : c('Sort', 'الترتيب')} on={sorted} onPress={onSort} />
    <View style={{ width: 1, height: 16, backgroundColor: mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(14, 20, 64, 0.1)' }} />
    <SegmentButton icon="filter" label={filters ? c(`Filters, ${filters} on`, `التصفية، ${filters.toLocaleString('ar')} مفعّلة`) : c('Filters', 'التصفية')} on={filters > 0} onPress={onFilter} />
  </View>;
}

/** One sheet, opened on its sort part or its filter part; changes apply as you tap and the main button shows the result count. */
export function BrowseSheet({ part, onClose, sort, onSort, quick, onToggle, categories, category, onCategory, count, onClear, rtl, c }: {
  part: 'sort' | 'filter' | null; onClose: () => void; sort: RecipeSort; onSort: (sort: RecipeSort) => void; quick: readonly QuickFilter[]; onToggle: (key: QuickFilter) => void;
  categories: readonly Category[]; category: string | null; onCategory: (key: string | null) => void; count: number; onClear: () => void; rtl: boolean; c: Copy;
}) {
  const { colors } = useRemyTheme();
  const row = [uiStyles.row, { flexWrap: 'wrap' as const, gap: spacing.sm }];
  return <Modal visible={part !== null} transparent animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}>
      <Pressable accessibilityLabel={c('Close', 'إغلاق')} onPress={onClose} style={{ flex: 1, justifyContent: 'flex-end' }}><Pressable onPress={() => {}}>
      <Card accessibilityViewIsModal style={{ padding: 0, maxHeight: '90%', maxWidth: layout.maxWidth, width: '100%', alignSelf: 'center', backgroundColor: colors.modalSurface }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, direction: rtl ? 'rtl' : 'ltr' }}>
          <PageHeader title={part === 'sort' ? c('Sort by', 'الترتيب حسب') : c('Filters', 'التصفية')} action={<Button label={c('Close', 'إغلاق')} variant="text" onPress={onClose} />} />
          {part === 'sort' ? <View style={row}>{RECIPE_SORTS.map(key => <Chip key={key} label={sortLabel(key, c)} selected={sort === key} onPress={() => onSort(key)} />)}</View> : <>
            <SectionHeader title={c('Quick filters', 'تصفية سريعة')} />
            <View style={row}>{QUICK_FILTERS.map(key => <Chip key={key} label={quickLabel(key, c)} selected={quick.includes(key)} onPress={() => onToggle(key)} />)}</View>
            <SectionHeader title={c('Dish', 'نوع الطبق')} />
            <View style={row}>{categories.map(item => <Chip key={item.key} label={rtl ? item.ar : item.en} selected={category === item.key} onPress={() => onCategory(category === item.key ? null : item.key)} />)}</View>
          </>}
          <Button label={count === 1 ? c('Show 1 recipe', 'عرض وصفة واحدة') : c(`Show ${count} recipes`, `عرض ${count.toLocaleString('ar')} وصفة`)} onPress={onClose} />
          <Button label={c('Clear all', 'مسح الكل')} variant="text" onPress={onClear} />
        </ScrollView>
      </Card></Pressable></Pressable>
    </SafeAreaView>
  </Modal>;
}
