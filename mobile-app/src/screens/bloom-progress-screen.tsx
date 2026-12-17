import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, G } from 'react-native-svg';
import { AppText, Button, useBottomNavigationInset } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { EmptyChartArt } from '@/components/bloom/bloom-art';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';
import type { BloomData, KitchenState } from '@/components/bloom/bloom-data';
import { eatingPlanMessages } from '@/i18n/eating-plan';
import { useLanguage } from '@/providers/language-provider';
import { todayKey } from '@/services/kitchen-api';
import { DataNotice } from './connected-ui';
import {
  PROGRESS_BUCKET_DAYS, PROGRESS_METRICS, consistency, metricAverage, progressBuckets, rangeDates, type ProgressMetric, type ProgressRange,
} from '@/domain/progress-insights';

const RANGES: readonly ProgressRange[] = ['today', 'week', 'month', 'all'];
const CHART_HEIGHT = 168;

/** The date-range control: four short labels that always fit, each with its full name for screen readers. */
function RangeSwitch({ value, onChange, short, full }: { value: ProgressRange; onChange: (value: ProgressRange) => void; short: Record<ProgressRange, [string, string]>; full: Record<ProgressRange, [string, string]> }) {
  const palette = useBloomPalette();
  const { language } = useLanguage();
  const ar = language === 'ar';
  return <View accessibilityRole="tablist" style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', padding: 3, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.dark ? '#1A2640' : '#ECE9DE' }}>
    {RANGES.map(key => {
      const selected = key === value;
      return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={ar ? full[key][1] : full[key][0]} onPress={() => onChange(key)}
        style={{ flex: 1, minHeight: 40, borderRadius: BLOOM_RADIUS.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: selected ? palette.cobalt : 'transparent' }}>
        <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: 13, lineHeight: 18, fontWeight: selected ? '600' : '500', color: selected ? palette.onCobalt : palette.muted }}>
          {ar ? short[key][1] : short[key][0]}
        </AppText>
      </Pressable>;
    })}
  </View>;
}

export function BloomProgressPanel({ state }: { state: KitchenState<BloomData> }) {
  const { language } = useLanguage();
  const ar = language === 'ar';
  const palette = useBloomPalette();
  const bottom = useBottomNavigationInset();
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number, digits = 0) => value.toLocaleString(language, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  const today = todayKey();
  const [range, setRange] = useState<ProgressRange>('week');
  const [metricKey, setMetricKey] = useState<ProgressMetric>('calories');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  const metric = PROGRESS_METRICS.find(item => item.key === metricKey)!;
  const metricLabel = (item: (typeof PROGRESS_METRICS)[number]) => t(item.en, item.ar);
  const unitLabel = (unit: string) => ar ? ({ kcal: 'سعرة', g: 'غ', ml: 'مل', meals: 'وجبات' } as Record<string, string>)[unit] ?? unit : unit;
  const formatValue = (value: number) => `${number(value, metric.decimals)} ${unitLabel(metric.unit)}`;
  // Visible labels stay short so they always fit; the full names are what screen readers announce.
  const rangeFull: Record<ProgressRange, [string, string]> = {
    today: ['Today', 'اليوم'], week: ['Last 7 days', 'آخر ٧ أيام'], month: ['Last 30 days', 'آخر ٣٠ يوماً'], all: ['Last 12 months', 'آخر ١٢ شهراً'],
  };
  const rangeShort: Record<ProgressRange, [string, string]> = { today: ['Today', 'اليوم'], week: ['7 days', '٧ أيام'], month: ['30 days', '٣٠ يوماً'], all: ['12 months', '١٢ شهراً'] };

  const view = useMemo(() => {
    if (!state.data) return null;
    const dates = rangeDates(today, range);
    const average = metricAverage(state.data.days, dates, metricKey);
    const buckets = progressBuckets(state.data.days, dates, metricKey, PROGRESS_BUCKET_DAYS[range]);
    const insights = consistency(state.data.days, dates, today);
    // The plan's targets: calories, protein and (from an eating plan) fibre. Other metrics have no goal line.
    const goal = metricKey === 'calories' ? state.data.goal.calorieTarget : metricKey === 'proteinG' ? state.data.goal.proteinTargetG
      : metricKey === 'fiberG' ? state.data.goal.fiberTargetG ?? null : null;
    // Week of meals: how many meals were logged on each of the last seven days; null where nothing was logged.
    const byDate = new Map(state.data.days.map(day => [day.date, day]));
    const week = rangeDates(today, 'week').map(date => ({ date, meals: byDate.get(date)?.mealCount ?? 0, logged: (byDate.get(date)?.mealCount ?? 0) > 0 }));
    return { dates, average, buckets, insights, goal, week };
  }, [state.data, range, metricKey, today]);

  const buckets = view?.buckets ?? [];
  const hasLogged = !!view && view.average.loggedDays > 0 && view.average.value !== null;
  const max = Math.max(1, view?.goal ?? 0, ...buckets.map(bucket => bucket.value ?? 0));
  const activeIndex = selected !== null && selected < buckets.length ? selected : buckets.length - 1;
  const active = buckets[activeIndex];
  const dayLabel = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T12:00:00`).toLocaleDateString(language, options);
  const bucketCaption = (bucket: { start: string; end: string }) => bucket.start === bucket.end
    ? dayLabel(bucket.start, { weekday: 'short', day: 'numeric', month: 'short' })
    : `${dayLabel(bucket.start, { day: 'numeric', month: 'short' })} – ${dayLabel(bucket.end, { day: 'numeric', month: 'short' })}`;
  // Axis labels: the first and last bar, plus a few evenly spaced ones so long ranges stay readable.
  const labelEvery = buckets.length <= 8 ? 1 : Math.ceil(buckets.length / 4);
  const axisLabel = (bucket: { start: string; end: string }) => range === 'week' ? dayLabel(bucket.start, { weekday: 'short' })
    : range === 'today' ? t('Today', 'اليوم') : dayLabel(bucket.start, { day: 'numeric', month: 'short' });

  return <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: bottom + 32, gap: 16, direction: ar ? 'rtl' : 'ltr' }}>
    <DataNotice {...state} />
    {view && <>
      <RangeSwitch value={range} onChange={key => { setRange(key); setSelected(null); }} short={rangeShort} full={rangeFull} />

      {/* Metric: one compact control that opens a short list, instead of a wall of outlined buttons. */}
      <View style={{ gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t(`Metric: ${metricLabel(metric)}. Change metric`, `المقياس: ${metricLabel(metric)}. غيّر المقياس`)} accessibilityState={{ expanded: menuOpen }}
          onPress={() => setMenuOpen(open => !open)}
          style={{ minHeight: 44, alignSelf: ar ? 'flex-end' : 'flex-start', direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: metricKey === 'calories' ? BLOOM.pink : metricKey === 'proteinG' ? BLOOM.yellow : BLOOM.green }} />
          <AppText variant="label" style={{ color: palette.text, fontSize: 15 }}>{metricLabel(metric)}</AppText>
          <Icon name="chevronDown" size={16} color={palette.muted} />
        </Pressable>
        {menuOpen && <View accessibilityRole="menu" style={{ borderRadius: BLOOM_RADIUS.tile, overflow: 'hidden', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline }}>
          {PROGRESS_METRICS.map((item, index) => {
            const chosen = item.key === metricKey;
            return <Pressable key={item.key} accessibilityRole="menuitem" accessibilityState={{ selected: chosen }} onPress={() => { setMetricKey(item.key); setSelected(null); setMenuOpen(false); }}
              style={{ minHeight: 46, paddingHorizontal: 16, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: index === 0 ? 0 : 1, borderTopColor: palette.hairline, backgroundColor: chosen ? palette.surfaceSoft : 'transparent' }}>
              <AppText variant="label" style={{ color: palette.text, fontWeight: chosen ? '600' : '500' }}>{metricLabel(item)}</AppText>
              <AppText variant="caption" muted>{unitLabel(item.unit)}</AppText>
            </Pressable>;
          })}
        </View>}
      </View>

      {/* Main chart card. */}
      <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, gap: 14, backgroundColor: palette.surface, boxShadow: palette.dark ? 'none' : '0 10px 26px rgba(23,35,63,0.07)' } as object}>
        {hasLogged && view.average.value !== null ? <>
          <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <AppText variant="caption" muted>{t('Average per logged day', 'المتوسط لكل يوم مسجّل')}</AppText>
              <AppText accessibilityLabel={t(`Average ${formatValue(view.average.value)} across ${view.average.loggedDays} logged days`, `المتوسط ${formatValue(view.average.value)} عبر ${view.average.loggedDays} أيام مسجّلة`)}
                style={{ fontSize: 28, lineHeight: 34, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>
                {number(view.average.value, metric.decimals)} <AppText variant="caption" muted>{unitLabel(metric.unit)}</AppText>
              </AppText>
            </View>
            <AppText variant="caption" muted>{t(`${number(view.average.loggedDays)} logged`, `${number(view.average.loggedDays)} مسجّلة`)}</AppText>
          </View>

          {/* Chart: a y-scale with its top value, gridlines, bars, an optional goal line and date labels. */}
          <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 6 }}>
            <View style={{ width: 40, height: CHART_HEIGHT, justifyContent: 'space-between', paddingBottom: 18 }}>
              <AppText variant="caption" muted style={{ fontSize: 11, lineHeight: 14, textAlign: ar ? 'left' : 'right' }}>{number(max)}</AppText>
              <AppText variant="caption" muted style={{ fontSize: 11, lineHeight: 14, textAlign: ar ? 'left' : 'right' }}>0</AppText>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View accessibilityRole="adjustable" style={{ height: CHART_HEIGHT, borderBottomWidth: 1, borderBottomColor: palette.hairline, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'flex-end', gap: buckets.length > 20 ? 2 : 5 }}>
                {[0.5, 1].map(line => <View key={line} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: CHART_HEIGHT * (1 - line), height: 1, backgroundColor: palette.hairline }} />)}
                {view.goal !== null && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: (view.goal / max) * CHART_HEIGHT, borderTopWidth: 1.5, borderStyle: 'dashed', borderTopColor: BLOOM.yellow }} />}
                {buckets.map((bucket, index) => {
                  const isActive = index === activeIndex;
                  const height = bucket.value === null ? 0 : Math.max(4, (bucket.value / max) * CHART_HEIGHT);
                  return <Pressable key={bucket.start} accessibilityRole="button" accessibilityState={{ selected: isActive }}
                    accessibilityLabel={bucket.value === null ? t(`${bucketCaption(bucket)}: not logged`, `${bucketCaption(bucket)}: غير مسجّل`) : `${bucketCaption(bucket)}: ${formatValue(bucket.value)}`}
                    onPress={() => setSelected(index)} style={{ flex: 1, minWidth: 0, height: CHART_HEIGHT, justifyContent: 'flex-end', alignItems: 'center' }}>
                    {bucket.value === null
                      ? <View style={{ width: '60%', maxWidth: 14, height: 2, borderRadius: 1, backgroundColor: palette.subtle, opacity: 0.5 }} />
                      : <View style={{ width: '78%', maxWidth: 26, height, borderTopLeftRadius: 7, borderTopRightRadius: 7, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: isActive ? palette.cobalt : (palette.dark ? '#4A67C8' : '#AEBDF2') }} />}
                  </Pressable>;
                })}
              </View>
              {/* X axis: only some labels, so they never collide. */}
              <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', height: 20, marginTop: 4 }}>
                {buckets.map((bucket, index) => <View key={bucket.start} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
                  {index % labelEvery === 0 || index === buckets.length - 1 ? <AppText variant="caption" muted numberOfLines={1} style={{ fontSize: 10, lineHeight: 14, width: 44, textAlign: 'center' }}>{axisLabel(bucket)}</AppText> : null}
                </View>)}
              </View>
            </View>
          </View>
          {active && <AppText variant="caption" accessibilityLiveRegion="polite" muted>
            {bucketCaption(active)} · {active.value === null ? t('Not logged', 'غير مسجّل') : formatValue(active.value)}
          </AppText>}
          {view.goal !== null && <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 16, borderTopWidth: 2, borderStyle: 'dashed', borderTopColor: BLOOM.yellow }} />
            <AppText variant="caption" muted>{state.data?.hideNumbers ? eatingPlanMessages[language].hidden.goal : t(`Goal ${formatValue(view.goal)}`, `الهدف ${formatValue(view.goal)}`)}</AppText>
          </View>}
        </> : <View style={{ gap: 12 }}>
          {/* Empty: a drawn scaffold, one short line, and a compact way to log. Nothing is charted as zero. */}
          <View style={{ alignItems: 'center' }}><EmptyChartArt width={260} height={140} /></View>
          <AppText variant="heading" style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: palette.text, textAlign: 'center' }}>{t('No meals logged in this period', 'لا توجد وجبات مسجلة في هذه الفترة')}</AppText>
          <AppText variant="caption" muted style={{ textAlign: 'center' }}>{t('Your trend appears once you log a meal.', 'سيظهر اتجاهك بعد تسجيل وجبة.')}</AppText>
          <View style={{ alignSelf: 'center' }}>
            <Button variant="secondary" label={t('Log food', 'سجّل طعاماً')} icon="add" onPress={() => router.push('/food-entry')} rtl={ar} />
          </View>
        </View>}
      </View>

      {/* Consistency: three small numbers, one caption each. */}
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 10 }}>
        {[
          { label: t('Logged days', 'أيام مسجّلة'), value: `${number(view.insights.loggedDays)}/${number(view.insights.totalDays)}` },
          { label: t('Current streak', 'السلسلة الحالية'), value: t(`${number(view.insights.currentStreak)}d`, `${number(view.insights.currentStreak)} ي`) },
          { label: t('Longest run', 'أطول سلسلة'), value: t(`${number(view.insights.longestRun)}d`, `${number(view.insights.longestRun)} ي`) },
        ].map(tile => <View key={tile.label} accessible accessibilityLabel={`${tile.label}: ${tile.value}`} style={{ flex: 1, minWidth: 0, borderRadius: BLOOM_RADIUS.tile, padding: 12, gap: 4, backgroundColor: palette.surface }}>
          <AppText variant="caption" muted numberOfLines={1} style={{ fontSize: 11, lineHeight: 15 }}>{tile.label}</AppText>
          <AppText numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 19, lineHeight: 25, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{tile.value}</AppText>
        </View>)}
      </View>

      {/* This week: meals per day. Days with nothing logged are shown as an empty dot, never as a bar of zero. */}
      <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, gap: 12, backgroundColor: palette.surface }}>
        <AppText variant="heading" style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: palette.text }}>{t('This week', 'هذا الأسبوع')}</AppText>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {view.week.map(day => {
            const radius = 13, circumference = 2 * Math.PI * radius, fraction = Math.min(1, day.meals / 4);
            return <View key={day.date} accessible accessibilityLabel={`${dayLabel(day.date, { weekday: 'long' })}: ${day.logged ? t(`${number(day.meals)} meals`, `${number(day.meals)} وجبات`) : t('not logged', 'غير مسجّل')}`} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Svg width={36} height={36} viewBox="0 0 36 36">
                <Circle cx={18} cy={18} r={radius} fill="none" stroke={palette.hairline} strokeWidth={4} />
                {day.logged && <G x={18} y={18} rotation={-90}><Circle r={radius} fill="none" stroke={day.date === today ? BLOOM.cobalt : BLOOM.green} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${circumference * fraction} ${circumference}`} /></G>}
                {!day.logged && <Circle cx={18} cy={18} r={2} fill={palette.subtle} />}
              </Svg>
              <AppText variant="caption" muted style={{ fontSize: 11, lineHeight: 14 }}>{dayLabel(day.date, { weekday: 'narrow' })}</AppText>
            </View>;
          })}
        </View>
      </View>

      {/* Food diary shortcut: the detail behind every number above. */}
      <Pressable accessibilityRole="button" accessibilityLabel={t('Open Food Diary', 'افتح سجل الطعام')} onPress={() => router.push('/food-diary')}
        style={({ pressed }) => ({ minHeight: 64, borderRadius: BLOOM_RADIUS.card, padding: 14, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.surfaceSoft, opacity: pressed ? 0.9 : 1 })}>
        <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="food" size={20} color={palette.text} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <AppText variant="label" style={{ color: palette.text }}>{t('Food diary', 'سجل الطعام')}</AppText>
          <AppText variant="caption" muted numberOfLines={2}>{t('Review or edit the meals behind these numbers.', 'راجع الوجبات أو عدّلها.')}</AppText>
        </View>
        <Icon name="chevron" size={16} color={palette.subtle} rtl={ar} />
      </Pressable>
      <AppText variant="caption" muted style={{ textAlign: 'center' }}>{t(`Showing ${rangeShort[range][0]}. Days without meals are never counted as zero.`, `يعرض ${rangeShort[range][1]}. الأيام بلا وجبات لا تُحسب صفراً.`)}</AppText>
    </>}
  </ScrollView>;
}
