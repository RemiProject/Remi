import { parseNumber, value as activityValue } from '@/domain/activity';
import { useActivity } from '@/services/activity';
import { Icon } from '@/components/ui/icon';
import { SurfaceCard } from '@/components/ui/signature';
import { useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, EmptyState, useBottomNavigationInset } from '@/components/ui/core';
import { RecipeRecommendationCard, type KitchenRecipePick } from '@/components/bloom/recipe-recommendation-card';
import { BLOOM_GUTTER, useBloomPalette } from '@/components/bloom/bloom-theme';
import { loadBloom, type BloomData, type KitchenState } from '@/components/bloom/bloom-data';
import { NutritionHeader, NutritionSegments, type BloomView } from '@/components/bloom/nutrition-shell';
import { BentoPair, DailyBloomCard, EnergyCard, HydrationCard, LogFoodButton, MealRows, PlanCard, WeekCalendar } from '@/components/bloom/today-view';
import { forgivingStreak, ringsFor } from '@/domain/nutrition-rings';
import { shiftDate } from '@/domain/nutrition-dashboard';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { errorMessage, kitchenRequest, operationKey, todayKey } from '@/services/kitchen-api';
import { DataNotice, useKitchenData } from './connected-ui';
import { BloomGardenPanel } from './bloom-garden-screen';
import { BloomProgressPanel } from './bloom-progress-screen';

const localeDate = (date: string, language: 'en' | 'ar', options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(language, options);

/** Today: greeting, the seven-day strip, Daily Bloom, the Log food action, Energy and Hydration, meals and a recipe. */
export function BloomTodayPanel({ state, today, selectedDate, onSelectDate, loggingWater, onQuickAdd, onRefresh, recipeSample }: {
  state: KitchenState<BloomData>; today: string; selectedDate: string; onSelectDate: (date: string) => void; loggingWater: boolean; onQuickAdd: () => void; onRefresh: () => void;
  recipeSample?: KitchenRecipePick | null;
}) {
  const { language } = useLanguage();
  const palette = useBloomPalette();
  const movement=useActivity();
  const activity=movement.data?.rows?.[0];
  const distance=activityValue(activity,'v1',parseNumber(movement.settings.fields[3]));
  const bottom = useBottomNavigationInset();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;

  const todayView = useMemo(() => {
    if (!state.data) return null;
    const goal = state.data.goal;
    const byDate = new Map(state.data.days.map(day => [day.date, day]));
    const week = Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 6));
    const chosen = byDate.get(selectedDate) ?? null;
    const hydrationMl = state.data.hydrationDays.find(day => day.date === selectedDate)?.totalMl ?? 0;
    const closedRings: Record<string, number> = {};
    const mealCounts: Record<string, number> = {};
    for (const date of week) {
      const day = byDate.get(date) ?? null;
      closedRings[date] = ringsFor(day, goal).filter(ring => ring.closed).length;
      mealCounts[date] = day?.mealCount ?? 0;
    }
    const rings = ringsFor(chosen, goal);
    return { goal, week, chosen, hydrationMl, rings, closedRings, mealCounts, closedCount: rings.filter(ring => ring.closed).length };
  }, [selectedDate, state.data, today]);

  const greeting = selectedDate === today ? t('Small choices, growing well.', 'اختيارات صغيرة، ونمو جميل.') : localeDate(selectedDate, language, { weekday: 'long', day: 'numeric', month: 'long' });
  const eyebrow = localeDate(selectedDate, language, { weekday: 'long', day: 'numeric', month: 'short' });

  return <ScrollView refreshControl={<RefreshControl refreshing={state.loading && !!state.data} onRefresh={onRefresh} tintColor={palette.cobalt} />}
    contentContainerStyle={{ paddingHorizontal: BLOOM_GUTTER, paddingTop: 6, paddingBottom: bottom + 32, gap: 16, direction: ar ? 'rtl' : 'ltr' }}>
    <DataNotice {...state} />
    <Pressable accessibilityRole="button" onPress={()=>router.push('/activity')}>
      <SurfaceCard style={{flexDirection:'row',alignItems:'center',gap:14}}>
        <Icon name="walking" size={32} color={palette.cobalt}/>
        <View style={{flex:1,gap:4}}>
          <AppText style={{fontWeight:'700',fontSize:19}}>{t('Activity today','نشاط اليوم')}</AppText>
          <AppText muted>{activity?[activity.v0,distance?.n,activity.v2].map((v,i)=>(i===1 && distance?.estimated?t('Est. ','تقدير '):'')+(v?.toLocaleString(ar?'ar-EG':'en',{maximumFractionDigits:i===1?2:0})??'—')+' '+[t('steps','خطوة'),t('km','كم'),t('active kcal','سعرة نشطة')][i]).join(' · '):t('Steps, distance and active energy','الخطوات والمسافة والحرق النشط')}</AppText>
        </View><AppText>{ar?'‹':'›'}</AppText>
      </SurfaceCard>
    </Pressable>
    {todayView && <>
      {/* Editorial greeting: the date as an eyebrow, one calm line beneath it. */}
      <View style={{ gap: 2, paddingHorizontal: 2 }}>
        <AppText variant="caption" muted style={{ fontWeight: '500' }}>{eyebrow}</AppText>
        <AppText style={{ fontSize: 20, lineHeight: 26, fontWeight: '600', color: palette.text }}>{greeting}</AppText>
      </View>

      <WeekCalendar dates={todayView.week} selected={selectedDate} today={today} closedRings={todayView.closedRings} mealCounts={todayView.mealCounts} onSelect={onSelectDate} />

      <DailyBloomCard rings={todayView.rings} closedCount={todayView.closedCount} mealTarget={todayView.goal.calorieTarget === null} hideNumbers={state.data?.hideNumbers ?? false}
        label={t(`Daily Bloom: ${todayView.closedCount} of 3 rings closed`, `ازدهار اليوم: ${todayView.closedCount} من 3 حلقات مغلقة`)} />

      {/* The eating plan: its name and daily targets, or an invitation to choose one. */}
      <PlanCard plan={state.data?.plan ?? null} hideNumbers={state.data?.hideNumbers ?? false} />

      <LogFoodButton onPress={() => router.push('/food-entry')} />

      <BentoPair>
        <EnergyCard calories={todayView.chosen?.calories ?? 0} target={todayView.goal.calorieTarget} protein={todayView.chosen?.proteinG ?? 0}
          carbs={todayView.chosen?.carbsG ?? 0} fat={todayView.chosen?.fatG ?? 0} logged={(todayView.chosen?.mealCount ?? 0) > 0}
          hideNumbers={state.data?.hideNumbers ?? false} />
        <HydrationCard totalMl={todayView.hydrationMl} targetMl={state.data?.hydrationTargetMl ?? null} quickAmount={state.data?.hydrationDefaultMl ?? 250}
          busy={loggingWater} onQuickAdd={onQuickAdd} isToday={selectedDate === today} />
      </BentoPair>

      <View style={{ gap: 10 }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 2 }}>
          <AppText style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: palette.text, flexShrink: 1 }}>{t("Today's meals", 'وجبات اليوم')}</AppText>
          <Pressable accessibilityRole="button" onPress={() => router.push('/food-diary')} hitSlop={8} style={{ flexShrink: 0 }}>
            <AppText variant="label" style={{ color: palette.cobalt, fontSize: 14 }}>{t('Food diary', 'سجل الطعام')} {ar ? '←' : '→'}</AppText>
          </Pressable>
        </View>
        <MealRows />
      </View>

      <RecipeRecommendationCard sample={recipeSample} />
    </>}
  </ScrollView>;
}

/**
 * The Nutrition experience: one header, one persistent Today / Progress / Garden switch, and one panel for each. The
 * switch changes the panel in place, so the three never push new screens. `initial` picks the panel a route opens on.
 */
export default function BloomNutritionScreen({ initial = 'today', standalone = false }: { initial?: BloomView; standalone?: boolean }) {
  const { user, ready } = useAuth();
  const { language } = useLanguage();
  const palette = useBloomPalette();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const today = todayKey();
  const [view, setView] = useState<BloomView>(initial);
  const [selectedDate, setSelectedDate] = useState(today);
  const state = useKitchenData<BloomData>(() => loadBloom(today), 'bloom-daily') as KitchenState<BloomData>;
  const [loggingWater, setLoggingWater] = useState(false);

  const streakDays = useMemo(() => state.data ? forgivingStreak(state.data.days, today).days : 0, [state.data, today]);

  const addWater = async () => {
    if (selectedDate !== today || loggingWater) return;
    setLoggingWater(true);
    try {
      await kitchenRequest('mutation LogWater($input: LogHydrationInputType!) { logHydration(input: $input) { id } }',
        { input: { amountMl: state.data?.hydrationDefaultMl ?? 250, drankAt: new Date().toISOString(), idempotencyKey: operationKey() } }, false);
      await state.reload();
    } catch (error) { Alert.alert(t('Could not add water', 'تعذر إضافة الماء'), errorMessage(error, language)); }
    finally { setLoggingWater(false); }
  };

  if (ready && !user) return <View style={{ flex: 1, backgroundColor: palette.background }}>
    <NutritionHeader streakDays={0} standalone={standalone} />
    <View style={{ padding: BLOOM_GUTTER }}>
      <EmptyState title={t('Your day, gently in view.', 'يومك أمامك بهدوء.')} description={t('Sign in to view your Nutrition dashboard and log meals.', 'سجّل الدخول لعرض لوحة التغذية وتسجيل الوجبات.')} action={t('Sign in', 'تسجيل الدخول')} onPress={() => router.push('/login')} />
    </View>
  </View>;

  return <View style={{ flex: 1, backgroundColor: palette.background }}>
    <NutritionHeader streakDays={streakDays} standalone={standalone}>
      <NutritionSegments value={view} onChange={setView} />
    </NutritionHeader>

    {view === 'progress' ? <BloomProgressPanel state={state} />
      : view === 'garden' ? <BloomGardenPanel state={state} />
        : <BloomTodayPanel state={state} today={today} selectedDate={selectedDate} onSelectDate={setSelectedDate} loggingWater={loggingWater}
          onQuickAdd={() => { void addWater(); }} onRefresh={() => { void state.reload(); }} />}
  </View>;
}
