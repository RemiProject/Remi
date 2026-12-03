import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ActivityRings } from '@/components/activity-rings';
import { RecipeRecommendationCard } from '@/components/bloom/recipe-recommendation-card';
import { AppText, Button, Card, EmptyState, PageHeader, SectionHeader, useBottomNavigationInset } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { forgivingStreak, ringsFor, type Ring } from '@/domain/nutrition-rings';
import { shiftDate, toDayTotals, type DayTotals } from '@/domain/nutrition-dashboard';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { kitchenRequest, operationKey, todayKey } from '@/services/kitchen-api';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import { DataNotice, useKitchenData } from './connected-ui';

type BloomData = {
  days: DayTotals[];
  hydrationDays: { date: string; totalMl: number }[];
  profile: { goal: { calorieTarget: number | null; proteinTargetG: number | null } | null };
};

async function loadBloom(today: string): Promise<BloomData> {
  const data = await kitchenRequest<{
    dailyNutrition: Record<string, unknown>[];
    myProfile: BloomData['profile']; hydrationDays: BloomData['hydrationDays'];
  }>(`query DailyBloom($from: String!, $to: String!) {
    dailyNutrition(from: $from, to: $to) { date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount }
    hydrationDays(from: $from, to: $to) { date totalMl }
    myProfile { goal { calorieTarget proteinTargetG } }
  }`, { from: shiftDate(today, -30), to: today });
  return { days: toDayTotals(data.dailyNutrition), hydrationDays: data.hydrationDays, profile: data.myProfile };
}

const localeDate = (date: string, language: 'en' | 'ar', options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(language, options);

function WeekStrip({ dates, selected, onSelect, language }: { dates: string[]; selected: string; onSelect: (date: string) => void; language: 'en' | 'ar' }) {
  const { colors } = useRemyTheme();
  return <View accessibilityRole="tablist" style={{ flexDirection: language === 'ar' ? 'row-reverse' : 'row', justifyContent: 'space-between', gap: 4 }}>
    {dates.map(date => {
      const active = date === selected;
      return <Pressable key={date} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={localeDate(date, language, { weekday: 'long', day: 'numeric', month: 'long' })}
        onPress={() => onSelect(date)} style={{ minWidth: 40, minHeight: 56, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: radii.control, backgroundColor: active ? colors.selectedSurface : 'transparent' }}>
        <AppText variant="caption" style={{ color: active ? colors.selectedText : colors.textSecondary }}>{localeDate(date, language, { weekday: 'narrow' })}</AppText>
        <AppText variant="label" style={{ fontSize: 15, color: active ? colors.selectedText : colors.text }}>{Number(date.slice(-2)).toLocaleString(language)}</AppText>
      </Pressable>;
    })}
  </View>;
}

function RingLegend({ rings, language }: { rings: Ring[]; language: 'en' | 'ar' }) {
  const { colors } = useRemyTheme();
  const labels = language === 'ar' ? { fuel: 'الطاقة', protein: 'البروتين', fibre: 'الألياف' } : { fuel: 'Energy', protein: 'Protein', fibre: 'Fibre' };
  const units = (ring: Ring) => ring.key === 'fuel' ? (ring.target === 3 ? (language === 'ar' ? 'وجبات' : 'meals') : 'kcal') : 'g';
  return <View style={{ flex: 1, gap: spacing.sm }}>
    {rings.map(ring => <View key={ring.key} style={{ gap: 2 }}>
      <View style={{ flexDirection: language === 'ar' ? 'row-reverse' : 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <AppText variant="label">{labels[ring.key]}</AppText>
        <AppText variant="caption" style={{ color: ring.closed ? colors.successText : colors.textSecondary }}>{Math.round(ring.value).toLocaleString(language)} / {Math.round(ring.target).toLocaleString(language)} {units(ring)}</AppText>
      </View>
      <View style={{ height: 5, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surfaceMuted }}>
        <View style={{ width: `${Math.min(100, Math.round(ring.progress * 100))}%`, height: '100%', borderRadius: 99, backgroundColor: ring.key === 'fuel' ? colors.ringFuel : ring.key === 'protein' ? colors.ringProtein : colors.ringFibre }} />
      </View>
    </View>)}
  </View>;
}

function MealRows({ ar, t }: { ar: boolean; t: (en: string, arabic: string) => string }) {
  const meals = [['Breakfast', 'الفطور', '#FBE7B7'], ['Lunch', 'الغداء', '#FCE0DB'], ['Dinner', 'العشاء', '#DCE7FA'], ['Snacks', 'الوجبات الخفيفة', '#E1F1E3']] as const;
  return <Card style={{ gap: 0, padding: 0, overflow: 'hidden' }}>{meals.map(([en, arabic, tint], index) => <View key={en} style={{ flexDirection: ar ? 'row-reverse' : 'row', minHeight: 62, alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderBottomWidth: index === meals.length - 1 ? 0 : 1, borderBottomColor: '#00000010' }}><View style={{ width: 38, height: 38, borderRadius: 14, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}><Icon name="nutrition" size={18} color="#26344B" /></View><View style={{ flex: 1, gap: 2 }}><AppText variant="label">{t(en, arabic)}</AppText><AppText variant="caption" muted>{t('Nothing logged yet', 'لم يُسجّل شيء بعد')}</AppText></View><Pressable accessibilityRole="button" accessibilityLabel={t(`Add ${en}`, `أضف إلى ${arabic}`)} onPress={() => router.push({ pathname: '/quick-log', params: { meal: en.toUpperCase() } })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#244BC6', alignItems: 'center', justifyContent: 'center' }}><Icon name="add" size={20} color="#fff" /></Pressable></View>)}</Card>;
}

export default function BloomNutritionScreen() {
  const { user, ready } = useAuth();
  const { language } = useLanguage();
  const { colors, mode } = useRemyTheme();
  const bottomInset = useBottomNavigationInset();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const today = todayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const state = useKitchenData(() => loadBloom(today), 'bloom-daily');
  const [loggingWater, setLoggingWater] = useState(false);

  const view = useMemo(() => {
    if (!state.data) return null;
    const goal = { calorieTarget: state.data.profile.goal?.calorieTarget ?? null, proteinTargetG: state.data.profile.goal?.proteinTargetG ?? null };
    const byDate = new Map(state.data.days.map(day => [day.date, day]));
    const week = Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 6));
    const chosen = byDate.get(selectedDate) ?? null;
    const hydrationMl = state.data.hydrationDays.find((day) => day.date === selectedDate)?.totalMl ?? 0;
    return { goal, week, chosen, hydrationMl, rings: ringsFor(chosen, goal), streak: forgivingStreak(state.data.days, today) };
  }, [selectedDate, state.data, today]);

  const addWater = async () => {
    if (selectedDate !== today || loggingWater) return;
    setLoggingWater(true);
    try { await kitchenRequest('mutation LogWater($input: LogHydrationInputType!) { logHydration(input: $input) { id } }', { input: { amountMl: 250, drankAt: new Date().toISOString(), idempotencyKey: operationKey() } }); await state.reload(); } finally { setLoggingWater(false); }
  };

  if (ready && !user) return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
    <PageHeader title={t('Nutrition', 'التغذية')} />
    <EmptyState title={t('Your day, gently in view.', 'يومك أمامك بهدوء.')} description={t('Sign in to view your Nutrition dashboard and log meals.', 'سجّل الدخول لعرض لوحة التغذية وتسجيل الوجبات.')} action={t('Sign in', 'تسجيل الدخول')} onPress={() => router.push('/login')} />
  </View>;

  const calories = view?.chosen?.calories ?? 0;
  const target = view?.goal.calorieTarget;
  const mealCount = view?.chosen?.mealCount ?? 0;
  const closed = view?.rings.filter(ring => ring.closed).length ?? 0;
  const greeting = selectedDate === today ? t('A little care goes a long way.', 'القليل من العناية يصنع فرقاً.') : localeDate(selectedDate, language, { weekday: 'long', day: 'numeric', month: 'long' });

  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView refreshControl={<RefreshControl refreshing={state.loading && !!state.data} onRefresh={() => { void state.reload(); }} tintColor={colors.primary} />} contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: Math.max(bottomInset + spacing.xl, 120), gap: spacing.xl, direction: ar ? 'rtl' : 'ltr' }}>
      <View style={{ gap: spacing.xs }}>
        <PageHeader title={t('Nutrition', 'التغذية')} action={<Pressable accessibilityRole="button" accessibilityLabel={t('My health', 'صحتي')} onPress={() => router.push('/health')} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}><Icon name="profile" color={colors.primary} /></Pressable>} />
        <AppText muted>{greeting}</AppText>
      </View>
      <DataNotice {...state} />
      {view && <>
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText variant="heading" style={{ fontSize: 22 }}>{t('Good food. Good mood.', 'طعام جيد. مزاج جيد.')}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={t('My health', 'صحتي')} onPress={() => router.push('/health')} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5D45D' }}><Icon name="profile" color="#26344B" /></Pressable>
          </View>
          <AppText muted>{t('Small choices make a difference.', 'الاختيارات الصغيرة تصنع فرقاً.')}</AppText>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between' }}><AppText variant="caption" style={{ color: '#D49A16' }}>{t(`${view.streak.days}-day streak`, `سلسلة ${view.streak.days} أيام`)}</AppText><AppText variant="caption" muted>{t('This week', 'هذا الأسبوع')}</AppText></View>
        </View>
        <WeekStrip dates={view.week} selected={selectedDate} onSelect={setSelectedDate} language={language} />
        <Card style={{ gap: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: mode === 'dark' ? '#182842' : colors.surface, borderColor: mode === 'dark' ? '#182842' : colors.divider }}>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
            <View style={{ flex: 1, gap: 4 }}><AppText variant="heading">{t('Daily Bloom', 'ازدهار اليوم')}</AppText><AppText muted>{t(`${closed} of 3 rings complete`, `${closed} من 3 حلقات مكتملة`)}</AppText></View>
            <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successSurface }}><Icon name="health" color={colors.successText} size={24} /></View>
          </View>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.lg }}><ActivityRings rings={view.rings} size={132} stroke={12} label={t('Daily nutrition rings', 'حلقات التغذية اليومية')} /><RingLegend rings={view.rings} language={language} /></View>
          <Button label={t('Log food', 'سجّل طعاماً')} icon="add" onPress={() => router.push('/food-entry')} rtl={ar} />
        </Card>
        <Card style={{ gap: spacing.sm, padding: spacing.lg, backgroundColor: mode === 'dark' ? '#172A45' : '#E5F3FA', borderColor: mode === 'dark' ? '#172A45' : '#C9E5F2' }}>
          <AppText variant="heading">{t('Hydration', 'الترطيب')}</AppText>
          <AppText muted>{t(`${view.hydrationMl.toLocaleString(language)} ml logged today`, `${view.hydrationMl.toLocaleString(language)} مل مسجّلة اليوم`)}</AppText>
          <Button label={loggingWater ? t('Adding…', 'جارٍ الإضافة…') : t('Add a glass · 250 ml', 'أضف كوباً · ٢٥٠ مل')} icon="add" onPress={() => { void addWater(); }} rtl={ar} />
        </Card>
        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: spacing.md }}>
          <Card style={{ flex: 1, gap: 4, padding: spacing.md }}><AppText variant="caption" muted>{t('Energy', 'الطاقة')}</AppText><AppText variant="heading">{Math.round(calories).toLocaleString(language)} kcal</AppText><AppText variant="caption" muted>{target ? t(`${Math.max(0, target - calories).toLocaleString(language)} left today`, `المتبقي اليوم ${Math.max(0, target - calories).toLocaleString(language)}`) : t('No energy goal set', 'لم يتم تحديد هدف للطاقة')}</AppText></Card>
          <Card style={{ flex: 1, gap: 4, padding: spacing.md }}><AppText variant="caption" muted>{t('Meals', 'الوجبات')}</AppText><AppText variant="heading">{mealCount.toLocaleString(language)}</AppText><AppText variant="caption" muted>{view.streak.days ? t(`${view.streak.days.toLocaleString(language)}-day rhythm`, `إيقاع ${view.streak.days.toLocaleString(language)} أيام`) : t('Start with one meal', 'ابدأ بوجبة واحدة')}</AppText></Card>
        </View>
        <View style={{ gap: spacing.sm }}><View style={{ flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}><SectionHeader title={t("Today's meals", 'وجبات اليوم')} /><Pressable accessibilityRole="button" onPress={() => router.push('/food-diary')}><AppText variant="label" style={{ color: colors.primary }}>{t('Food diary', 'سجل الطعام')}</AppText></Pressable></View><MealRows ar={ar} t={t} /></View>
        <RecipeRecommendationCard />
        <Card style={{ gap: spacing.md, padding: spacing.lg }}><SectionHeader title={t('Your journey', 'رحلتك')} /><AppText muted>{t('Your rings, streak and milestones are based on your logged meals and existing goals—not on restriction.', 'تستند الحلقات والاستمرارية والإنجازات إلى وجباتك المسجلة وأهدافك الحالية، وليس إلى الحرمان.')}</AppText><View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: spacing.sm }}><Button variant="secondary" label={t("Remy's Garden", 'حديقة ريمي')} onPress={() => router.push('/garden')} rtl={ar} /><Button variant="text" label={t('Progress Studio', 'استوديو التقدم')} onPress={() => router.push('/progress')} rtl={ar} /></View></Card>
      </>}
    </ScrollView>
  </View>;
}
