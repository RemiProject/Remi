import { useMemo, useState } from 'react';
import { ScrollView, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, Chip, PageHeader, SectionHeader, Segmented, useBottomNavigationInset } from '@/components/ui/core';
import { DataNotice, useKitchenData } from './connected-ui';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';
import { kitchenRequest, todayKey } from '@/services/kitchen-api';
import { shiftDate, toDayTotals, type DayTotals } from '@/domain/nutrition-dashboard';
import {
  PROGRESS_BUCKET_DAYS, PROGRESS_METRICS, PROGRESS_RANGE_DAYS, consistency, metricAverage, progressBuckets, rangeDates,
  type ProgressMetric, type ProgressRange,
} from '@/domain/progress-insights';

type ProgressData = { days: DayTotals[]; goal: { calorieTarget: number | null; proteinTargetG: number | null } | null };
const CHART_HEIGHT = 140;
const RANGES: readonly ProgressRange[] = ['today', 'week', 'month', 'all'];

async function loadProgress(): Promise<ProgressData> {
  const today = todayKey();
  const data = await kitchenRequest<{ dailyNutrition: Record<string, unknown>[]; myProfile: { goal: ProgressData['goal'] } }>(
    'query BloomProgress($from:String!,$to:String!){dailyNutrition(from:$from,to:$to){date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount} myProfile{goal{calorieTarget proteinTargetG}}}',
    { from: shiftDate(today, -(PROGRESS_RANGE_DAYS.all - 1)), to: today });
  return { days: toDayTotals(data.dailyNutrition), goal: data.myProfile.goal };
}

export default function BloomProgressScreen() {
  const { language } = useLanguage();
  const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const bottom = useBottomNavigationInset();
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number, decimals: number) => value.toLocaleString(language, { maximumFractionDigits: decimals, minimumFractionDigits: 0 });
  const today = todayKey();
  const state = useKitchenData(loadProgress, 'bloom-progress');
  const [range, setRange] = useState<ProgressRange>('week');
  const [metricKey, setMetricKey] = useState<ProgressMetric>('calories');
  const [selected, setSelected] = useState<number | null>(null);

  const metric = PROGRESS_METRICS.find(item => item.key === metricKey)!;
  const rangeLabel: Record<ProgressRange, string> = { today: t('Today', 'اليوم'), week: t('7 days', '٧ أيام'), month: t('30 days', '٣٠ يوماً'), all: t('Last 12 months', 'آخر ١٢ شهرًا') };
  const metricLabel = (item: typeof metric) => t(item.en, item.ar);
  const formatValue = (value: number) => `${number(value, metric.decimals)} ${metric.unit}`;

  const view = useMemo(() => {
    if (!state.data) return null;
    const dates = rangeDates(today, range);
    const average = metricAverage(state.data.days, dates, metricKey);
    const bucketDays = PROGRESS_BUCKET_DAYS[range];
    const buckets = progressBuckets(state.data.days, dates, metricKey, bucketDays);
    const insights = consistency(state.data.days, dates, today);
    const goal = metricKey === 'calories' ? state.data.goal?.calorieTarget ?? null : metricKey === 'proteinG' ? state.data.goal?.proteinTargetG ?? null : null;
    return { dates, average, buckets, insights, goal, hasLogged: average.loggedDays > 0 };
  }, [state.data, range, metricKey, today]);

  const bucketsWithValues = view?.buckets ?? [];
  const max = Math.max(1, view?.goal ?? 0, ...bucketsWithValues.map(bucket => bucket.value ?? 0));
  const activeIndex = selected !== null && selected < bucketsWithValues.length ? selected : bucketsWithValues.length - 1;
  const active = bucketsWithValues[activeIndex];
  const bucketCaption = (bucket: { start: string; end: string }) => bucket.start === bucket.end
    ? new Date(`${bucket.start}T12:00:00`).toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'short' })
    : `${new Date(`${bucket.start}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' })} – ${new Date(`${bucket.end}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' })}`;

  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottom + spacing.xl, gap: spacing.lg, direction: ar ? 'rtl' : 'ltr' }}>
      <PageHeader title={t('Progress Studio', 'استوديو التقدم')} />
      <DataNotice {...state} />
      {view && <>
        <Segmented label={t('Time range', 'الفترة الزمنية')} options={RANGES.map(key => ({ key, label: rangeLabel[key] }))} value={range} onChange={key => { setRange(key as ProgressRange); setSelected(null); }} />
        <View accessibilityRole="radiogroup" style={{ flexDirection: ar ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {PROGRESS_METRICS.map(item => <Chip key={item.key} label={metricLabel(item)} selected={item.key === metricKey} onPress={() => { setMetricKey(item.key); setSelected(null); }} />)}
        </View>

        <Card style={{ gap: spacing.md }}>
          <SectionHeader title={t(`${metricLabel(metric)} trend`, `اتجاه ${metricLabel(metric)}`)} />
          {view.hasLogged && view.average.value !== null ? <>
            <View style={{ gap: 2 }}>
              <AppText variant="caption" muted>{t('Average per logged day', 'المتوسط لكل يوم مسجّل')}</AppText>
              <AppText variant="heading" accessibilityLabel={t(`Average ${formatValue(view.average.value)} across ${view.average.loggedDays} logged days`, `المتوسط ${formatValue(view.average.value)} عبر ${view.average.loggedDays} أيام مسجّلة`)}>{formatValue(view.average.value)}</AppText>
              <AppText variant="caption" muted>{t(`From ${view.average.loggedDays} logged ${view.average.loggedDays === 1 ? 'day' : 'days'}. Days without meals are not counted as zero.`, `من ${number(view.average.loggedDays, 0)} أيام مسجّلة. الأيام بلا وجبات لا تُحسب صفراً.`)}</AppText>
            </View>
            <View accessibilityRole="adjustable" style={{ height: CHART_HEIGHT + 4, flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 3 }}>
              {view.goal !== null && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: (view.goal / max) * CHART_HEIGHT, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: colors.primary }} />}
              {bucketsWithValues.map((bucket, index) => {
                const isActive = index === activeIndex;
                const height = bucket.value === null ? 2 : Math.max(3, (bucket.value / max) * CHART_HEIGHT);
                return <Pressable key={bucket.start} accessibilityRole="button" accessibilityState={{ selected: isActive }}
                  accessibilityLabel={bucket.value === null ? t(`${bucketCaption(bucket)}: not logged`, `${bucketCaption(bucket)}: غير مسجّل`) : t(`${bucketCaption(bucket)}: ${formatValue(bucket.value)}`, `${bucketCaption(bucket)}: ${formatValue(bucket.value)}`)}
                  onPress={() => setSelected(index)} style={{ flex: 1, minHeight: 44, height: CHART_HEIGHT + 4, justifyContent: 'flex-end' }}>
                  <View style={{ height, borderRadius: 4, backgroundColor: bucket.value === null ? colors.divider : isActive ? colors.primary : colors.ringFibre, opacity: bucket.value === null ? 1 : isActive ? 1 : 0.55 }} />
                </Pressable>;
              })}
            </View>
            {active && <AppText variant="caption" accessibilityLiveRegion="polite" muted>{bucketCaption(active)} · {active.value === null ? t('Not logged', 'غير مسجّل') : formatValue(active.value)}{range === 'all' ? ` · ${t(`${active.loggedDays} of ${active.totalDays} days logged`, `${number(active.loggedDays, 0)} من ${number(active.totalDays, 0)} أيام مسجّلة`)}` : ''}</AppText>}
            {view.goal !== null && <AppText variant="caption" muted>{t(`Dashed line: your ${metric.key === 'calories' ? 'energy' : 'protein'} goal, ${formatValue(view.goal)}.`, `الخط المتقطع: هدفك ${metric.key === 'calories' ? 'للطاقة' : 'للبروتين'}، ${formatValue(view.goal)}.`)}</AppText>}
          </> : <View style={{ gap: spacing.sm, paddingVertical: spacing.md }}>
            <AppText variant="heading">{t('No logged meals in this period yet', 'لا توجد وجبات مسجلة في هذه الفترة بعد')}</AppText>
            <AppText muted>{t('Log a meal and your trend will appear here. Missing days are never shown as zero.', 'سجّل وجبة وسيظهر اتجاهك هنا. الأيام الناقصة لا تظهر أبداً كصفر.')}</AppText>
            <Button variant="secondary" label={t('Log food', 'سجّل طعاماً')} onPress={() => router.push('/food-entry')} rtl={ar} />
          </View>}
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title={t('Consistency', 'الاستمرارية')} />
          <AppText variant="heading">{t(`${number(view.insights.loggedDays, 0)} of ${number(view.insights.totalDays, 0)} days logged`, `${number(view.insights.loggedDays, 0)} من ${number(view.insights.totalDays, 0)} أيام مسجّلة`)}</AppText>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: spacing.md }}>
            <View style={{ flex: 1, gap: 2 }}><AppText variant="caption" muted>{t('Current streak', 'السلسلة الحالية')}</AppText><AppText variant="label">{t(`${number(view.insights.currentStreak, 0)} days`, `${number(view.insights.currentStreak, 0)} أيام`)}</AppText></View>
            <View style={{ flex: 1, gap: 2 }}><AppText variant="caption" muted>{t('Longest run in range', 'أطول سلسلة في الفترة')}</AppText><AppText variant="label">{t(`${number(view.insights.longestRun, 0)} days`, `${number(view.insights.longestRun, 0)} أيام`)}</AppText></View>
          </View>
          <AppText muted>{t('Consistency counts days with logged food. Rest days are never penalised.', 'تحسب الاستمرارية الأيام التي سُجّل فيها طعام. أيام الراحة لا تُعاقَب.')}</AppText>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title={t('Food Diary', 'سجل الطعام')} />
          <AppText muted>{t('Review, edit or add the meals behind these numbers.', 'راجع الوجبات التي تقف وراء هذه الأرقام أو عدّلها أو أضف إليها.')}</AppText>
          <Button variant="secondary" label={t('Open Food Diary', 'افتح سجل الطعام')} onPress={() => router.push('/food-diary')} rtl={ar} />
        </Card>
      </>}
    </ScrollView>
  </View>;
}
