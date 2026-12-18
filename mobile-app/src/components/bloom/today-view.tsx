import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, G } from 'react-native-svg';
import { AppText } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import type { Ring } from '@/domain/nutrition-rings';
import { planCardView, type PlanCardGoal } from '@/domain/plan-card';
import { eatingPlanMessages } from '@/i18n/eating-plan';
import { useLanguage } from '@/providers/language-provider';
import { AppleIcon, FlameArt, MoonIcon, SunIcon, SunriseIcon, WaterDrop } from './bloom-art';
import { BloomRings, BLOOM_RING_COLOR } from './bloom-rings';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from './bloom-theme';
import { WaterBottle } from './water-bottle';

const numberFormat = (language: 'en' | 'ar') => (value: number, digits = 0) => value.toLocaleString(language, { maximumFractionDigits: digits });

/** Seven compact day cells. The selected day is cobalt with white text; each cell shows its closed rings as dots. */
export function WeekCalendar({ dates, selected, today, closedRings, mealCounts, onSelect }: {
  dates: string[]; selected: string; today: string; closedRings: Record<string, number>; mealCounts: Record<string, number>; onSelect: (date: string) => void;
}) {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  const ringColors = [BLOOM.pink, BLOOM.yellow, BLOOM.green];
  return <View accessibilityRole="tablist" style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 6 }}>
    {dates.map(date => {
      const active = date === selected;
      const weekday = new Date(`${date}T12:00:00`).toLocaleDateString(language, { weekday: 'short' });
      const day = Number(date.slice(-2)).toLocaleString(language);
      const closed = closedRings[date] ?? 0;
      const logged = (mealCounts[date] ?? 0) > 0;
      return <Pressable key={date} accessibilityRole="tab" accessibilityState={{ selected: active }}
        accessibilityLabel={new Date(`${date}T12:00:00`).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' }) + (date === today ? (ar ? ', اليوم' : ', today') : '')}
        onPress={() => onSelect(date)}
        style={{ flex: 1, minWidth: 0, minHeight: 72, borderRadius: BLOOM_RADIUS.tile, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 8,
          backgroundColor: active ? palette.cobalt : palette.surface, borderWidth: active ? 0 : 1, borderColor: palette.hairline }}>
        <AppText variant="caption" numberOfLines={1} style={{ fontSize: 11, lineHeight: 15, color: active ? palette.onCobalt : palette.muted }}>{weekday}</AppText>
        <AppText style={{ fontSize: 17, lineHeight: 22, fontWeight: active ? '600' : '500', color: active ? palette.onCobalt : palette.text }}>{day}</AppText>
        <View style={{ flexDirection: 'row', gap: 3, height: 6, alignItems: 'center' }}>
          {logged ? Array.from({ length: Math.max(1, closed) }, (_, index) => <View key={index} style={{ width: 5, height: 5, borderRadius: 3,
            backgroundColor: closed > 0 ? ringColors[index] : (active ? palette.onCobalt : palette.subtle), opacity: closed > 0 || active ? 1 : 0.6 }} />) : null}
        </View>
      </Pressable>;
    })}
  </View>;
}

/** Daily Bloom: a white card with three concentric rings and a legend of real values. */
export function DailyBloomCard({ rings, closedCount, label, mealTarget, hideNumbers = false }: { rings: Ring[]; closedCount: number; label: string; mealTarget: boolean; hideNumbers?: boolean }) {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = numberFormat(language);
  const legend = (ring: Ring) => {
    if (ring.key === 'fuel') {
      if (mealTarget) return { title: t('Meals', 'الوجبات'), value: `${number(ring.value)} / ${number(ring.target)}`, unit: t('meals', 'وجبات') };
      return { title: t('Energy', 'الطاقة'), value: `${number(Math.round(ring.value))} / ${number(Math.round(ring.target))}`, unit: t('kcal', 'سعرة') };
    }
    if (ring.key === 'protein') return { title: t('Protein', 'البروتين'), value: `${number(Math.round(ring.value))} / ${number(Math.round(ring.target))}`, unit: t('g', 'غ') };
    return { title: t('Fibre', 'الألياف'), value: ring.unavailable ? '—' : `${number(Math.round(ring.value))} / ${number(Math.round(ring.target))}`, unit: t('g', 'غ') };
  };
  // With numbers hidden, each ring says whether it closed instead of "value / target".
  const hidden = eatingPlanMessages[language].hidden;
  const shown = (ring: Ring) => {
    const row = legend(ring);
    // A meal count is not a calorie or gram number, so it stays.
    const keep = !hideNumbers || (ring.key === 'fuel' && mealTarget);
    return keep ? row : { title: row.title, value: ring.closed ? hidden.ringClosed : hidden.ringOpen, unit: '' };
  };
  return <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 18, backgroundColor: palette.surface, gap: 16, boxShadow: palette.dark ? 'none' : '0 12px 30px rgba(23,35,63,0.08)' } as object}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
      <AppText variant="heading" style={{ fontSize: 18, lineHeight: 24, fontWeight: '600', color: palette.text }}>{t('Daily Bloom', 'ازدهار اليوم')}</AppText>
      <AppText variant="caption" muted>{t(`${number(closedCount)} of 3 rings closed`, `${number(closedCount)} من أصل ٣ حلقات مكتملة`)}</AppText>
    </View>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 18 }}>
      <BloomRings rings={rings} size={148} stroke={13} label={label} />
      <View style={{ flex: 1, minWidth: 0, gap: 12 }}>
        {rings.map(ring => {
          const row = shown(ring);
          return <View key={ring.key} accessible accessibilityLabel={`${row.title}: ${row.value} ${row.unit}`.trim()} style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: BLOOM_RING_COLOR[ring.key] }} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="caption" muted numberOfLines={1}>{row.title}</AppText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'baseline' }}>
                <AppText dir="ltr" style={{ fontSize: 15, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{ar ? '\u2066' + row.value + '\u2069' : row.value}</AppText>
                {row.unit ? <AppText variant="caption" muted>{row.unit}</AppText> : null}
              </View>
            </View>
          </View>;
        })}
      </View>
    </View>
  </View>;
}

/** The primary action, kept outside the activity card so the rings read as information, not a button. */
export function LogFoodButton({ onPress }: { onPress: () => void }) {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => ({ minHeight: 52, borderRadius: BLOOM_RADIUS.control, backgroundColor: palette.cobalt, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
    <Icon name="add" size={20} color={palette.onCobalt} />
    <AppText variant="label" style={{ color: palette.onCobalt, fontSize: 16, fontWeight: '600' }}>{ar ? 'سجّل طعاماً' : 'Log food'}</AppText>
  </Pressable>;
}

/** A compact arc gauge toward the calorie goal: a track, a coloured arc, and no number invented beyond the goal. */
function EnergyGauge({ progress, size = 92 }: { progress: number; size?: number }) {
  const palette = useBloomPalette();
  const stroke = 9, radius = size / 2 - stroke / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const shown = Math.max(0, Math.min(1, progress));
  return <Svg width={size} height={size}>
    <G x={size / 2} y={size / 2} rotation={-90}>
      <Circle r={radius} fill="none" stroke={palette.trackPink} strokeWidth={stroke} strokeLinecap="round" />
      {shown > 0 && <Circle r={radius} fill="none" stroke={BLOOM.pink} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${circumference * shown} ${circumference}`} />}
    </G>
  </Svg>;
}

/** Energy and Hydration side by side. Equal widths, one clear number each, and no invented goal anywhere. */
/**
 * "Your plan", under Daily Bloom: the saved plan's name and its three daily targets with a Change action, or, without
 * a goal, an invitation to choose a plan. Both open /eating-plan. Targets follow the hide-numbers setting.
 */
export function PlanCard({ plan, hideNumbers = false }: { plan: PlanCardGoal | null; hideNumbers?: boolean }) {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  const view = planCardView(eatingPlanMessages[language], plan, language, hideNumbers);
  const open = () => router.push('/eating-plan');
  const card = { borderRadius: BLOOM_RADIUS.card, padding: 18, gap: 12, backgroundColor: palette.surface, boxShadow: palette.dark ? 'none' : '0 12px 30px rgba(23,35,63,0.08)' } as object;
  const eyebrow = <AppText variant="caption" muted style={{ fontWeight: '500' }}>{view.eyebrow}</AppText>;
  if (view.kind === 'choose') return <View style={card}>
    <View style={{ gap: 4 }}>
      {eyebrow}
      <AppText accessibilityRole="header" style={{ fontSize: 18, lineHeight: 24, fontWeight: '600', color: palette.text }}>{view.title}</AppText>
      <AppText variant="caption" muted>{view.body}</AppText>
    </View>
    <Pressable accessibilityRole="button" onPress={open}
      style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 16, borderRadius: BLOOM_RADIUS.control, backgroundColor: palette.cobalt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <AppText variant="label" numberOfLines={1} style={{ color: palette.onCobalt, fontSize: 15, fontWeight: '600' }}>{view.action}</AppText>
    </Pressable>
  </View>;
  return <View style={card}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {eyebrow}
        <AppText accessibilityRole="header" numberOfLines={1} style={{ fontSize: 18, lineHeight: 24, fontWeight: '600', color: palette.text }}>{view.title}</AppText>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${view.action}: ${view.eyebrow}`} onPress={open} hitSlop={8}
        style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 14, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.surfaceSoft, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
        <AppText variant="label" style={{ color: palette.cobalt, fontSize: 14 }}>{view.action}</AppText>
      </Pressable>
    </View>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8 }}>
      {view.targets.map(target => <View key={target.key} accessible accessibilityLabel={target.value ? `${target.label}: ${target.value}` : target.label}
        style={{ flex: 1, minWidth: 0, paddingVertical: 10, paddingHorizontal: 8, borderRadius: BLOOM_RADIUS.control, alignItems: 'center', gap: 2, backgroundColor: palette.surfaceSoft }}>
        {target.value ? <AppText numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 15, lineHeight: 20, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{target.value}</AppText> : null}
        <AppText variant="caption" muted numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>{target.label}</AppText>
      </View>)}
    </View>
  </View>;
}

export function BentoPair({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>{children}</View>;
}

export function EnergyCard({ calories, target, protein, carbs, fat, logged, hideNumbers = false }: { calories: number; target: number | null; protein: number; carbs: number; fat: number; logged: boolean; hideNumbers?: boolean }) {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = numberFormat(language);
  const progress = target ? calories / target : 0;
  const entry = eatingPlanMessages[language].entry; const hidden = eatingPlanMessages[language].hidden;
  // Numbers are hidden only where they are shown against a target; without a goal the card keeps them.
  const hide = hideNumbers && !!target;
  return <View style={{ flex: 1, minWidth: 0, minHeight: 252, borderRadius: BLOOM_RADIUS.card, padding: 14, gap: 8, justifyContent: 'space-between', backgroundColor: palette.surfaceSoft }}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
      <AppText variant="caption" muted numberOfLines={1}>{t('Energy', 'الطاقة')}</AppText>
      <FlameArt size={30} />
    </View>
    {hide ? null : <AppText style={{ fontSize: 26, lineHeight: 32, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>{logged ? number(Math.round(calories)) : '—'}<AppText variant="caption" muted> {t('kcal', 'سعرة')}</AppText></AppText>}
    {target ? <View style={{ alignItems: 'center', gap: 3 }}>
      <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
        <EnergyGauge progress={progress} size={70} />
        {hide ? null : <View style={{ position: 'absolute', alignItems: 'center' }}>
          <AppText style={{ fontSize: 15, fontWeight: '600', color: palette.text }}>{number(Math.round(Math.min(999, progress * 100)))}%</AppText>
        </View>}
      </View>
      <AppText variant="caption" muted numberOfLines={2} style={{ textAlign: 'center' }}>{logged ? (hide ? hidden.towardGoal : t(`of ${number(target)} kcal goal`, `من هدف ${number(target)} سعرة`)) : t('Nothing logged yet', 'لم يُسجّل شيء بعد')}</AppText>
    </View> : <AppText variant="caption" muted>{entry.noGoal}</AppText>}
    {logged && !hide ? <View style={{ gap: 3, borderTopWidth: 1, borderTopColor: palette.hairline, paddingTop: 8 }}>
      <AppText variant="caption" numberOfLines={1} muted>{t('Protein', 'بروتين')} {number(Math.round(protein))} {t('g', 'غ')}</AppText>
      <AppText variant="caption" numberOfLines={1} muted>{t('Carbs', 'كربوهيدرات')} {number(Math.round(carbs))} {t('g', 'غ')} · {t('Fat', 'دهون')} {number(Math.round(fat))} {t('g', 'غ')}</AppText>
    </View> : null}
  </View>;
}

export function HydrationCard({ totalMl, targetMl, quickAmount, busy, onQuickAdd, isToday }: {
  totalMl: number; targetMl: number | null; quickAmount: number; busy: boolean; onQuickAdd: () => void; isToday: boolean;
}) {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = numberFormat(language);
  const fraction = targetMl ? Math.min(1, totalMl / targetMl) : null;
  // Without a goal, the bottle represents logged volume on a disclosed 3 L display capacity, never a fabricated goal.
  const visualFraction = fraction ?? Math.min(1, totalMl / 3000);
  return <View style={{ flex: 1, minWidth: 0, minHeight: 252, borderRadius: BLOOM_RADIUS.card, backgroundColor: palette.waterSurface, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={t(`Hydration, ${number(totalMl)} millilitres logged. Open hydration details`, `الترطيب، ${number(totalMl)} مل. افتح التفاصيل`)} onPress={() => router.push('/hydration')}
      style={{ padding: 14, gap: 8, flex: 1 }}>
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <AppText variant="caption" muted numberOfLines={1}>{t('Hydration', 'الترطيب')}</AppText>
        <Icon name="chevron" size={14} color={palette.subtle} rtl={ar} />
      </View>
      <AppText style={{ fontSize: 26, lineHeight: 32, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>{number(totalMl)}<AppText variant="caption" muted> {t('ml', 'مل')}</AppText></AppText>
      <AppText variant="caption" muted numberOfLines={2}>{fraction === null ? (totalMl > 0 ? t('Logged · no target', 'مسجل · بلا هدف') : t('No target set', 'لم يتم تحديد هدف')) : t(`${Math.round(fraction * 100)}% of target`, `${number(Math.round(fraction * 100))}٪ من الهدف`)}</AppText>
      <View style={{ height: 78, alignItems: 'center', justifyContent: 'flex-end', marginTop: -2 }}>
        <WaterBottle fraction={visualFraction} height={78} />
      </View>
    </Pressable>
    {isToday ? <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t(`Add ${number(quickAmount)} millilitres of water`, `أضف ${number(quickAmount)} مل من الماء`)} disabled={busy} onPress={onQuickAdd}
        style={({ pressed }) => ({ minHeight: 40, borderRadius: BLOOM_RADIUS.control, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: palette.surface, opacity: busy ? 0.6 : pressed ? 0.85 : 1 })}>
        <WaterDrop size={16} />
        <AppText variant="label" style={{ fontSize: 14, color: palette.text }}>+{number(quickAmount)} {t('ml', 'مل')}</AppText>
      </Pressable>
    </View> : null}
  </View>;
}

const MEAL_ROWS = [
  { key: 'BREAKFAST', en: 'Breakfast', ar: 'الفطور', tint: '#FCE8DD', icon: (c: string) => <SunriseIcon size={20} color={c} /> },
  { key: 'LUNCH', en: 'Lunch', ar: 'الغداء', tint: '#FFF3C7', icon: (c: string) => <SunIcon size={20} color={c} /> },
  { key: 'DINNER', en: 'Dinner', ar: 'العشاء', tint: '#DDE6FB', icon: (c: string) => <MoonIcon size={20} color={c} /> },
  { key: 'SNACK', en: 'Snacks', ar: 'الوجبات الخفيفة', tint: '#DCEFE3', icon: (c: string) => <AppleIcon size={20} color={c} /> },
] as const;

/** Four meal rows on one grouped surface, each with its own icon and a small, balanced quick-add. */
export function MealRows() {
  const palette = useBloomPalette(); const { language } = useLanguage(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  return <View style={{ borderRadius: BLOOM_RADIUS.card, backgroundColor: palette.surface, overflow: 'hidden' }}>
    {MEAL_ROWS.map((meal, index) => <View key={meal.key} style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10,
      borderTopWidth: index === 0 ? 0 : 1, borderTopColor: palette.hairline }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: palette.dark ? '#2A3858' : meal.tint, alignItems: 'center', justifyContent: 'center' }}>
        {meal.icon(palette.dark ? BLOOM.cream : BLOOM.navy)}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="label" style={{ color: palette.text }}>{t(meal.en, meal.ar)}</AppText>
        <AppText variant="caption" muted numberOfLines={1}>{t('Tap + to add', 'اضغط + للإضافة')}</AppText>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t(`Add ${meal.en}`, `أضف ${meal.ar}`)} onPress={() => router.push({ pathname: '/quick-log', params: { meal: meal.key } })} hitSlop={8}
        style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.dark ? '#2A3858' : palette.surfaceSoft, opacity: pressed ? 0.8 : 1 })}>
        <Icon name="add" size={18} color={palette.cobalt} />
      </Pressable>
    </View>)}
  </View>;
}
