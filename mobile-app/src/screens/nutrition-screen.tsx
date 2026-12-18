import { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { AppText, Button, EmptyState, PageHeader, Screen, uiStyles, useBottomNavigationInset } from '@/components/ui/core';
import { awards, forgivingStreak, ringsFor, type RingKey } from '@/domain/nutrition-rings';
import { feedback } from '@/services/feedback';
import { syncRemiWidget } from '@/services/remi-widget';
import { Icon } from '@/components/ui/icon';
import { KITCHEN, PX, PixelPanel, PixelSprite } from '@/components/kitchen/pixel';
import { Lights, WallAndFloor, WallButton, useDayPhase } from '@/components/kitchen/kitchen-scene';
import { AchievementToast, STAT } from '@/components/kitchen/nutrition-nook';
import { PixelRings } from '@/components/kitchen/pixel-font';
import { AchievementGrid, Num, PixelColumns, QuestRow, RETRO, RetroLabel, RetroTabs, RetroWindow, SegBar, StatRow } from '@/components/kitchen/retro-status';
import { levelFor, quests } from '@/domain/nutrition-game';
import { Brand } from '@/components/brand';
import { formatNumber as n } from '@/components/dashboard-charts';
import { bmi, energyShare, monthly, periodDates, shiftDate, streak, summarize, toDayTotals, weightTrend, type DayTotals, type Period } from '@/domain/nutrition-dashboard';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { kitchenRequest, todayKey } from '@/services/kitchen-api';
import { useRemyTheme } from '@/theme/provider';
import { DataNotice, useKitchenData } from './connected-ui';
import { eatingPlanMessages } from '@/i18n/eating-plan';

interface Data {
  days: DayTotals[];
  profile: { goal: { goalType: string; calorieTarget: number | null; proteinTargetG: number | null; targetWeightKg: string | null } | null; profile: { heightCm: string | null; weightKg: string | null } | null;
    allergies: unknown[]; healthConditions: unknown[]; dietaryPreferences: string[] };
  weights: { measuredAt: string; weightKg: number }[];
  overview: { firstDate: string | null; daysLogged: number; mealCount: number; avgCalories: string; avgProteinG: string; avgCarbsG: string; avgFatG: string; avgFiberG: string | null; avgSugarG: string | null; avgSodiumMg: string };
}

/** One request for the whole page: a year of daily totals, the profile, weights and the all-time summary. Periods switch locally. */
async function load(today: string): Promise<Data> {
  const r = await kitchenRequest<{ dailyNutrition: Record<string, unknown>[]; myProfile: Data['profile']; weightHistory: { measuredAt: string; weightKg: string }[]; nutritionOverview: Data['overview'] }>(
    `query Nutrition($from: String!, $to: String!) {
      dailyNutrition(from: $from, to: $to) { date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount }
      myProfile { goal { goalType calorieTarget proteinTargetG targetWeightKg } profile { heightCm weightKg } allergies { foodId } healthConditions { healthConditionId } dietaryPreferences }
      weightHistory { measuredAt weightKg }
      nutritionOverview { firstDate daysLogged mealCount avgCalories avgProteinG avgCarbsG avgFatG avgFiberG avgSugarG avgSodiumMg }
    }`, { from: shiftDate(today, -365), to: today });
  return { days: toDayTotals(r.dailyNutrition), profile: r.myProfile, weights: r.weightHistory.map(w => ({ measuredAt: String(w.measuredAt), weightKg: Number(w.weightKg) })), overview: r.nutritionOverview };
}

export default function NutritionScreen() {
  const { user, ready } = useAuth(); const { language } = useLanguage(); const ar = language === 'ar';
  const { colors } = useRemyTheme(); const reduced = useReducedMotion();
  const { width: W, height: H } = useWindowDimensions(); const nav = useBottomNavigationInset(); const phase = useDayPhase();
  const c = (en: string, arabic: string) => ar ? arabic : en;
  const [section, setSection] = useState<'today' | 'trends' | 'awards'>('today');
  const [period, setPeriod] = useState<Period>('week');
  const [allRows, setAllRows] = useState(false);
  const [selected, setSelected] = useState<string | null>(null); // a day picked in the week strip; null is today
  const [cheer, setCheer] = useState<string | null>(null);
  const today = todayKey();
  const state = useKitchenData(() => load(today), 'nutrition');

  const view = useMemo(() => {
    if (!state.data) return null;
    const { days, profile, overview } = state.data;
    const goal = { calorieTarget: profile.goal?.calorieTarget ?? null, proteinTargetG: profile.goal?.proteinTargetG ?? null };
    if (period === 'all') {
      const avg = (k: keyof Data['overview']) => Number(overview[k]) || 0;
      return { kind: 'all' as const, goal, logged: overview.daysLogged, meals: overview.mealCount, since: overview.firstDate,
        average: { calories: avg('avgCalories'), proteinG: avg('avgProteinG'), carbsG: avg('avgCarbsG'), fatG: avg('avgFatG'), fiberG: overview.avgFiberG == null ? null : avg('avgFiberG'), sugarG: overview.avgSugarG == null ? null : avg('avgSugarG'), sodiumMg: avg('avgSodiumMg') },
        months: monthly(days, today) };
    }
    return { kind: period, goal, summary: summarize(days, periodDates(today, period), goal) };
  }, [state.data, period, today]);

  // The rings, the streak and the awards: the daily game, built to reward balance and showing up.
  const game = useMemo(() => {
    if (!state.data) return null;
    const goal = { calorieTarget: state.data.profile.goal?.calorieTarget ?? null, proteinTargetG: state.data.profile.goal?.proteinTargetG ?? null };
    const byDate = new Map(state.data.days.filter(d => d.mealCount > 0).map(d => [d.date, d]));
    const week = periodDates(today, 'week').map(date => ({ date, rings: ringsFor(byDate.get(date) ?? null, goal) }));
    return { goal, byDate, week, today: ringsFor(byDate.get(today) ?? null, goal), streak: forgivingStreak(state.data.days, today), awards: awards(state.data.days, goal) };
  }, [state.data, today]);

  // Celebrate what is new since the last look: a ring closing today, or an award. One cue, then it is remembered.
  useEffect(() => {
    if (!game || !user) return;
    let live = true;
    const key = `remi.rings.seen.v1:${user.id}`;
    void AsyncStorage.getItem(key).then(raw => {
      if (!live) return;
      const seen = raw ? JSON.parse(raw) as { date: string; rings: RingKey[]; awards: string[] } : null;
      const closed = game.today.filter(r => r.closed).map(r => r.key), earned = game.awards.filter(a => a.earned).map(a => a.id);
      const newRings = seen?.date === today ? closed.filter(k => !seen.rings.includes(k)) : seen ? closed : [];
      const newAwards = seen ? earned.filter(id => !seen.awards.includes(id)) : []; // the first visit records quietly
      const award = game.awards.find(a => a.id === newAwards[0]);
      const ringName = { fuel: c('Fuel', 'الطاقة'), protein: c('Protein', 'البروتين'), fibre: c('Fibre', 'الألياف') };
      if (award) { feedback.success(); setCheer(c(`New award: ${award.en[0]}`, `وسام جديد: ${award.ar[0]}`)); }
      else if (newRings.length) { feedback.success(); setCheer(closed.length === 3 ? c('All three rings closed today!', 'أغلقت الحلقات الثلاث اليوم!') : c(`${ringName[newRings[0]]} ring closed.`, `أغلقت حلقة ${ringName[newRings[0]]}.`)); }
      void AsyncStorage.setItem(key, JSON.stringify({ date: today, rings: closed, awards: earned }));
    }).catch(() => undefined);
    return () => { live = false; };
  }, [game, user, today]); // eslint-disable-line react-hooks/exhaustive-deps

  // The home screen widget shows today's rings; refresh it whenever fresh numbers arrive.
  useEffect(() => {
    if (!game) return;
    const t = game.today, fuel = t[0];
    syncRemiWidget({ fuel: Math.min(1.5, fuel.progress), protein: Math.min(1.5, t[1].progress), fibre: Math.min(1.5, t[2].progress), closed: t.filter(r => r.closed).length,
      hasGoal: !!game.goal.calorieTarget, caloriesLeft: game.goal.calorieTarget ? Math.round(game.goal.calorieTarget - (game.byDate.get(today)?.calories ?? 0)) : 0,
      streak: game.streak.days, arabic: ar });
  }, [game, ar, today]);

  const tabs = [{ key: 'today', label: c('Today', 'اليوم') }, { key: 'week', label: c('7 days', '٧ أيام') }, { key: 'month', label: c('30 days', '٣٠ يومًا') }, { key: 'all', label: c('Last 12 months', 'آخر ١٢ شهرًا') }];
  const enter = (i: number) => reduced ? undefined : FadeInDown.duration(260).delay(i * 50);

  if (ready && !user) return <View style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={ar}>
    <PageHeader title={c('Nutrition', 'التغذية')} />
    <EmptyState title={c('Your eating, at a glance.', 'طعامك في لمحة.')} description={c('Sign in to see your days, weeks and months.', 'سجّل الدخول لترى أيامك وأسابيعك وأشهرك.')} action={c('Sign in', 'تسجيل الدخول')} onPress={() => router.push('/login')} />
  </Screen></View>;

  const data = state.data; const avg = view && (view.kind === 'all' ? view.average : view.summary.average);
  const loggedCount = view ? view.kind === 'all' ? view.logged : view.summary.logged.length : 0;
  const share = avg ? energyShare(avg) : null;
  const target = view?.goal.calorieTarget ?? null;
  const headline = !view ? 0 : view.kind === 'today' ? view.summary.days[0]?.calories ?? 0 : avg!.calories;
  const windowStart = view?.kind === 'week' || view?.kind === 'month' ? view.summary.dates[0] : view?.kind === 'today' ? today : null;
  const trend = data ? weightTrend(data.weights, windowStart) : null;
  const body = data ? bmi(Number(data.profile.profile?.heightCm) || null, trend?.latest ?? (Number(data.profile.profile?.weightKg) || null)) : null;

  const g = (v: number | null) => v == null ? '—' : `${n(v)} ${c('g', 'غ')}`, mg = (v: number) => `${n(v)} ${c('mg', 'ملغ')}`, kg = (v: number) => `${v} ${c('kg', 'كغ')}`;
  const longDate = (date: string | null) => date ? new Date(`${date}T12:00:00`).toLocaleDateString(ar ? 'ar' : 'en', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  // The one finding, read first: how the period went against the goal, or what is missing to say so.
  const finding = !view ? '' : !loggedCount ? c('Nothing logged in this period yet.', 'لا شيء مسجّل في هذه الفترة بعد.')
    : view.kind === 'today' ? (target ? (headline <= target ? c(`${n(target - headline)} kcal left for today.`, `تبقّى ${n(target - headline)} سعرة لليوم.`) : c(`${n(headline - target)} kcal over today's goal.`, `تجاوزت هدف اليوم بـ ${n(headline - target)} سعرة.`)) : c('Set a calorie goal to see what is left.', 'حدّد هدفًا للسعرات لترى ما تبقّى.'))
    : view.kind === 'all' ? c(`${n(view.logged)} ${view.logged === 1 ? 'day' : 'days'} and ${n(view.meals)} ${view.meals === 1 ? 'meal' : 'meals'} logged since ${longDate(view.since)}.`, `${n(view.logged)} يومًا و${n(view.meals)} وجبة منذ ${longDate(view.since)}.`)
    : view.summary.onTarget !== null ? c(`On target ${view.summary.onTarget} of ${loggedCount} logged ${loggedCount === 1 ? 'day' : 'days'}.`, `ضمن الهدف في ${view.summary.onTarget} من ${loggedCount} أيام مسجّلة.`)
    : c(`${loggedCount} of ${view.summary.dates.length} ${view.summary.dates.length === 1 ? 'day' : 'days'} logged.`, `${loggedCount} من ${view.summary.dates.length} أيام مسجّلة.`);

  const dayLabel = (date: string, i: number, total: number) => total <= 7 ? new Date(`${date}T12:00:00`).toLocaleDateString(ar ? 'ar' : 'en', { weekday: 'narrow' }) : i % 5 === 4 || i === 0 ? String(Number(date.slice(8))) : null;
  const goalNames: Record<string, [string, string]> = { LOSE_WEIGHT: ['Lose weight', 'إنقاص الوزن'], GAIN_MUSCLE: ['Build muscle', 'بناء العضلات'], MAINTAIN: ['Maintain', 'الحفاظ على الوزن'], CUSTOM: ['Custom', 'مخصص'] };
  const bandNames = { under: c('below the healthy range', 'أقل من المعدل الصحي'), healthy: c('healthy range', 'المعدل الصحي'), over: c('above the healthy range', 'أعلى من المعدل الصحي'), obese: c('well above the healthy range', 'أعلى بكثير من المعدل الصحي') };
  // A fall is good news when the goal is to lose weight, a rise when it is to build muscle; otherwise the change stays grey.
  const profileGoal = data?.profile.goal?.goalType;
  const goodChange = (change: number) => profileGoal === 'LOSE_WEIGHT' ? change < 0 : profileGoal === 'GAIN_MUSCLE' ? change > 0 : null;

  const fmt = (v: number) => Math.round(v).toLocaleString(ar ? 'ar' : 'en');
  const ringNames: Record<RingKey, string> = { fuel: c('Fuel', 'الطاقة'), protein: c('Protein', 'البروتين'), fibre: c('Fibre', 'الألياف') };
  const ringUnit = (key: RingKey) => key === 'fuel' ? (game?.goal.calorieTarget ? c('kcal', 'سعرة') : c('meals', 'وجبات')) : c('g', 'غ');
  const chosen = selected ?? today;
  const chosenRings = game ? game.week.find(d => d.date === chosen)?.rings ?? game.today : [];
  const closedCount = chosenRings.filter(r => r.closed).length;
  const weekday = (date: string, style: 'narrow' | 'long') => new Date(`${date}T12:00:00`).toLocaleDateString(ar ? 'ar' : 'en', style === 'long' ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'narrow' });

  const level = data && game ? levelFor(data.days, game.goal) : null;
  const questList = data && game ? quests(data.days, game.goal, today) : [];
  const overview = data?.overview;
  const tag = (en: string) => en; // bitmap labels stay Latin; Arabic falls back to the app font inside Num and RetroLabel
  const RING = { fuel: STAT.fuel.color, protein: STAT.protein.color, fibre: STAT.fibre.color };
  const macroColor = { protein: '#F8E45C', carbs: '#FF6FB5', fat: '#7FC4F2' };

  // A vintage RPG status menu, in the dining nook: the room's wall, floor, lights and sign, with navy menu windows on it.
  return <View style={{ flex: 1, backgroundColor: KITCHEN.wall }}>
    <WallAndFloor width={W} height={H} floorTop={H - nav + 10 - 34} night={phase === 'night'} />
    <Lights width={W} phase={phase} />
    <ScrollView contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 14, paddingBottom: nav + 12, gap: 14, direction: ar ? 'rtl' : 'ltr' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <PixelPanel colors={KITCHEN.wood} style={{ flex: 1, paddingHorizontal: 5 * PX, paddingVertical: 3 * PX }}>
        <AppText variant="title" accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ fontSize: 24, lineHeight: 29, color: KITCHEN.ink }}>{c('Your nutrition', 'تغذيتك')}</AppText>
        <AppText maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: '#4A2A10' }}>{c('Status, quests and records', 'الحالة والمهام والسجلات')}</AppText>
      </PixelPanel>
      <WallButton icon="profile" label={c('Your account', 'حسابك')} onPress={() => router.push({ pathname: '/feature', params: { feature: 'profile' } })} />
    </View>
    <Button label={c('Log food', 'سجّل طعامًا')} icon="add" onPress={() => router.push('/health')} />
    <RetroTabs tabs={[{ key: 'today', label: c('Status', 'الحالة') }, { key: 'awards', label: c('Quests', 'المهام') }, { key: 'trends', label: c('Records', 'السجلات') }] as const} value={section} onChange={setSection} />
    <DataNotice {...state} />
    {cheer && <AchievementToast key={cheer} text={cheer} onClose={() => setCheer(null)} closeLabel={c('Nice', 'رائع')} />}

    {section === 'today' && game && level && <Animated.View entering={enter(0)} style={{ gap: 14 }}>
      {/* The rings, in pixels: Fuel outside, then Protein, then Fibre; the week as small rings to tap through. */}
      <RetroWindow title={chosen === today ? c('Today', 'اليوم') : weekday(chosen, 'long')} ar={ar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PixelRings rings={chosenRings.map(r => ({ progress: r.progress, color: RING[r.key] }))} cells={36} size={144} track={RETRO.track}
            label={chosenRings.map(r => `${ringNames[r.key]} ${fmt(r.value)} / ${fmt(r.target)}`).join(', ')} />
          <View style={{ flex: 1, gap: 10 }}>
            {chosenRings.map(r => <View key={r.key} style={{ gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 3 * PX, height: 3 * PX, backgroundColor: RING[r.key] }} />
                <AppText maxFontSizeMultiplier={1.3} style={{ flex: 1, fontSize: 14, lineHeight: 18, fontWeight: '700', color: RETRO.text }}>{ringNames[r.key]}</AppText>
                {r.closed ? <RetroLabel text={c('Done', 'تم')} size={1.5} color={RETRO.gold} ar={ar} /> : r.over ? <RetroLabel text={c('Over', 'تجاوز')} size={1.5} color={RING.fuel} ar={ar} /> : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><Num value={`${fmt(r.value)}/${fmt(r.target)}`} size={2} ar={ar} /><AppText style={{ fontSize: 11, color: RETRO.dim }}>{ringUnit(r.key)}</AppText></View>
            </View>)}
          </View>
        </View>
        <AppText maxFontSizeMultiplier={1.3} style={{ fontSize: 13, color: RETRO.dim }}>{closedCount === 3 ? c('All three rings complete. Lovely balance.', 'اكتملت الحلقات الثلاث. توازن جميل.') : c(`${closedCount} of 3 rings complete`, `اكتملت ${closedCount} من ٣ حلقات`)}</AppText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {game.week.map(d => { const on = d.date === chosen;
            return <Pressable key={d.date} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={weekday(d.date, 'long')}
              onPress={() => { if (!on) feedback.select(); setSelected(d.date === today ? null : d.date); }} hitSlop={4}
              style={{ alignItems: 'center', gap: 4, padding: 3, borderWidth: PX, borderColor: on ? RETRO.line : 'transparent', backgroundColor: on ? '#2A3678' : 'transparent' }}>
              <AppText style={{ fontSize: 11, lineHeight: 14, fontWeight: '700', color: on ? RETRO.text : RETRO.dim }}>{weekday(d.date, 'narrow')}</AppText>
              <PixelRings rings={d.rings.map(r => ({ progress: r.progress, color: RING[r.key] }))} cells={18} size={36} track={RETRO.track} label={weekday(d.date, 'long')} />
            </Pressable>; })}
        </View>
      </RetroWindow>

      {/* The player card: level and XP from meals and closed rings, a kitchen title, the streak and trophies. */}
      <RetroWindow title={c('Player', 'اللاعب')} ar={ar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 64, height: 64, borderWidth: 2 * PX, borderColor: RETRO.line, backgroundColor: KITCHEN.pantry.fill, alignItems: 'center', justifyContent: 'center' }}>
            <Brand kind="mascot" height={48} color={KITCHEN.fridge.line} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 18, lineHeight: 23, fontWeight: '800', color: RETRO.text }}>{user?.name?.trim().split(/\s+/)[0] ?? c('Chef', 'الطاهي')}</AppText>
            <AppText numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 13, lineHeight: 17, color: RETRO.dim }}>{c(...level.title)}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><RetroLabel text={tag('LV')} color={RETRO.gold} ar={false} /><Num value={fmt(level.level)} size={3} color={RETRO.gold} ar={ar} label={c(`Level ${level.level}`, `المستوى ${level.level}`)} /></View>
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><RetroLabel text={tag('XP')} size={2} color={RETRO.dim} ar={false} /><Num value={`${level.into}/${level.next}`} size={2} color={RETRO.dim} ar={ar} /></View>
          <SegBar progress={level.progress} color={RETRO.gold} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View accessible accessibilityLabel={c(`${game.streak.days} day streak`, `${game.streak.days} أيام متتالية`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, backgroundColor: RETRO.deep, borderWidth: PX, borderColor: RETRO.inner }}>
            <PixelSprite name="flame" size={32} /><View><Num value={fmt(game.streak.days)} size={3} ar={ar} /><AppText style={{ fontSize: 11, color: RETRO.dim }}>{c('day streak', 'أيام متتالية')}</AppText></View>
          </View>
          <View accessible accessibilityLabel={c(`${game.awards.filter(a => a.earned).length} of ${game.awards.length} trophies`, `${game.awards.filter(a => a.earned).length} من ${game.awards.length} كؤوس`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, backgroundColor: RETRO.deep, borderWidth: PX, borderColor: RETRO.inner }}>
            <PixelSprite name="trophy" size={32} /><View><Num value={`${game.awards.filter(a => a.earned).length}/${game.awards.length}`} size={3} ar={ar} /><AppText style={{ fontSize: 11, color: RETRO.dim }}>{c('trophies', 'كؤوس')}</AppText></View>
          </View>
        </View>
        <AppText maxFontSizeMultiplier={1.3} style={{ fontSize: 12, lineHeight: 16, color: RETRO.dim }}>{game.streak.restUsed ? c('Rest day used this week. Log today to keep going.', 'استخدمت يوم الراحة هذا الأسبوع. سجّل اليوم لتستمر.') : c('One rest day a week is on us.', 'يوم راحة واحد في الأسبوع لا يكسر السلسلة.')}</AppText>
      </RetroWindow>

      {/* All-time stats, like the attributes on a status screen. */}
      {overview && <RetroWindow title={c('Stats', 'الإحصاءات')} ar={ar}>
        <StatRow label={c('Meals logged', 'وجبات مسجّلة')} value={fmt(overview.mealCount)} ar={ar} />
        <StatRow label={c('Days logged', 'أيام مسجّلة')} value={fmt(overview.daysLogged)} ar={ar} />
        <StatRow label={c('Average energy', 'متوسط الطاقة')} value={fmt(Number(overview.avgCalories) || 0)} note={c('kcal', 'سعرة')} ar={ar} />
        <StatRow label={c('Average protein', 'متوسط البروتين')} value={fmt(Number(overview.avgProteinG) || 0)} note={c('g', 'غ')} ar={ar} />
        <StatRow label={c('Average fibre', 'متوسط الألياف')} value={overview.avgFiberG == null ? '—' : fmt(Number(overview.avgFiberG))} note={c('g', 'غ')} ar={ar} />
        <StatRow label={c('Total XP', 'مجموع الخبرة')} value={fmt(level.xp)} ar={ar} />
      </RetroWindow>}
    </Animated.View>}

    {section === 'awards' && game && <Animated.View entering={enter(0)} style={{ gap: 14 }}>
      <RetroWindow title={c('Daily quests', 'مهام اليوم')} ar={ar}>{questList.filter(q => q.scope === 'daily').map(q => <QuestRow key={q.id} quest={q} ar={ar} />)}</RetroWindow>
      <RetroWindow title={c('Weekly quests', 'مهام الأسبوع')} ar={ar}>{questList.filter(q => q.scope === 'weekly').map(q => <QuestRow key={q.id} quest={q} ar={ar} />)}</RetroWindow>
      <RetroWindow title={c('Achievements', 'الإنجازات')} ar={ar}>
        <AchievementGrid awards={game.awards} ar={ar} title={a => ar ? a.ar[0] : a.en[0]} note={a => ar ? a.ar[1] : a.en[1]} />
      </RetroWindow>
    </Animated.View>}

    {section === 'trends' && <>
    <RetroTabs tabs={tabs as { key: Period; label: string }[]} value={period} onChange={setPeriod} />
    {finding ? <AppText style={{ color: KITCHEN.ink, fontWeight: '600' }}>{finding}</AppText> : null}
    {view && !loggedCount && <RetroWindow title={c('Nothing here yet', 'لا شيء هنا بعد')} ar={ar}><AppText style={{ color: RETRO.dim }}>{c('Cook a recipe in Remi or log food you ate out, and your days fill in.', 'اطبخ وصفة في ريمي أو سجّل طعامًا أكلته خارج المنزل، وستمتلئ أيامك.')}</AppText></RetroWindow>}

    {view && loggedCount > 0 && <>
      <Animated.View entering={enter(0)}><RetroWindow title={c('Energy', 'الطاقة')} ar={ar} sprite="bread">
        <AppText style={{ fontSize: 12, color: RETRO.dim }}>{view.kind === 'today' ? c('Eaten today', 'المتناول اليوم') : c('Average per logged day', 'المتوسط لكل يوم مسجّل')}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}><Num value={fmt(headline)} size={5} ar={ar} /><AppText style={{ fontSize: 14, color: RETRO.dim }}>{c('kcal', 'سعرة')}</AppText></View>
        {target ? <View style={{ gap: 4 }}><SegBar progress={headline / target} color={headline > target * 1.1 ? RING.fuel : RETRO.gold} /><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Num value="0" size={1.5} color={RETRO.dim} ar={ar} /><Num value={`${c('GOAL', 'الهدف')} ${fmt(target)}`} size={1.5} color={RETRO.dim} ar={ar} /></View>
          <Button label={eatingPlanMessages[language].entry.change} variant="text" onPress={() => router.push('/eating-plan')} /></View>
          : <Button label={eatingPlanMessages[language].entry.choose} onPress={() => router.push('/eating-plan')} />}
        {(view.kind === 'week' || view.kind === 'month') && <PixelColumns color={RETRO.gold} target={target}
          values={view.summary.days.map(d => d?.calories ?? null)} labels={view.summary.dates.map((d, i) => dayLabel(d, i, view.summary.dates.length))}
          label={c('Calories per day', 'السعرات لكل يوم')} />}
        {view.kind === 'all' && <PixelColumns color={RETRO.gold} target={target} values={view.months.map(m => m.calories)}
          labels={view.months.map((m, i) => i % 2 === 1 ? new Date(`${m.month}-15T12:00:00`).toLocaleDateString(ar ? 'ar' : 'en', { month: 'short' }) : null)}
          label={c('Average calories per logged day, by month', 'متوسط السعرات لكل يوم مسجّل، حسب الشهر')} />}
      </RetroWindow></Animated.View>

      <Animated.View entering={enter(1)}><RetroWindow title={c('Macros', 'العناصر الغذائية')} ar={ar} sprite="drumstick">
        {share && <View style={{ flexDirection: 'row', height: 14, borderWidth: PX, borderColor: RETRO.line }}>
          {(['protein', 'carbs', 'fat'] as const).map(k => <View key={k} style={{ flex: Math.max(0.01, share[k]), backgroundColor: macroColor[k] }} />)}
        </View>}
        {([['protein', c('Protein', 'البروتين'), avg!.proteinG, share?.protein], ['carbs', c('Carbs', 'الكربوهيدرات'), avg!.carbsG, share?.carbs], ['fat', c('Fat', 'الدهون'), avg!.fatG, share?.fat]] as const).map(([key, name, grams, pct]) =>
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 3 * PX, height: 3 * PX, backgroundColor: macroColor[key] }} />
            <View style={{ flex: 1 }}><StatRow label={name} value={g(grams)} note={pct !== undefined ? `${pct}%` : undefined} ar={ar} /></View>
          </View>)}
        {view.goal.proteinTargetG ? <View style={{ gap: 4 }}><AppText style={{ fontSize: 12, color: RETRO.dim }}>{c(`Protein goal ${view.goal.proteinTargetG} g`, `هدف البروتين ${view.goal.proteinTargetG} غ`)}</AppText><SegBar progress={avg!.proteinG / view.goal.proteinTargetG} color={macroColor.protein} /></View> : null}
      </RetroWindow></Animated.View>

      <Animated.View entering={enter(2)}><RetroWindow title={c('Habits', 'العادات')} ar={ar} sprite="flame">
        {view.kind !== 'today' && view.kind !== 'all' && <StatRow label={c('Days logged', 'الأيام المسجّلة')} value={`${loggedCount}/${view.summary.dates.length}`} ar={ar} />}
        <StatRow label={c('Meals', 'الوجبات')} value={fmt(view.kind === 'all' ? view.meals : view.summary.meals)} ar={ar} />
        {data && <StatRow label={c('Streak', 'أيام متتالية')} value={fmt(streak(data.days, today))} note={c('days', 'أيام')} ar={ar} />}
        {view.kind !== 'all' && view.summary.best && <StatRow label={c('Closest to goal', 'الأقرب للهدف')} value={fmt(view.summary.best.calories)} note={new Date(`${view.summary.best.date}T12:00:00`).toLocaleDateString(ar ? 'ar' : 'en', { weekday: 'short', day: 'numeric' })} ar={ar} />}
        <StatRow label={c('Fibre', 'الألياف')} value={g(avg!.fiberG)} ar={ar} />
        <StatRow label={c('Sugar', 'السكر')} value={g(avg!.sugarG)} ar={ar} />
        <StatRow label={c('Sodium', 'الصوديوم')} value={mg(avg!.sodiumMg)} ar={ar} />
      </RetroWindow></Animated.View>

      {(view.kind === 'week' || view.kind === 'month') && <Animated.View entering={enter(3)}><RetroWindow title={c('Daily log', 'السجل اليومي')} ar={ar} sprite="plate">
        <TableRow cells={[c('Day', 'اليوم'), c('kcal', 'سعرة'), c('Protein', 'بروتين'), c('Meals', 'وجبات')]} header />
        {[...view.summary.logged].reverse().slice(0, allRows ? undefined : 7).map(d =>
          <TableRow key={d.date} cells={[new Date(`${d.date}T12:00:00`).toLocaleDateString(ar ? 'ar' : 'en', { weekday: 'short', day: 'numeric', month: 'short' }), n(d.calories), g(d.proteinG), String(d.mealCount)]}
            highlight={target ? Math.abs(d.calories - target) > target * 0.1 : false} />)}
        {view.summary.logged.length > 7 && <Button label={allRows ? c('Show fewer', 'عرض أقل') : c(`Show all ${view.summary.logged.length}`, `عرض الكل (${view.summary.logged.length})`)} variant="text" onPress={() => setAllRows(!allRows)} />}
      </RetroWindow></Animated.View>}
    </>}

    {/* Health: weight and body, under every period. */}
    {data && <Animated.View entering={enter(4)}><RetroWindow title={c('Health', 'الصحة')} ar={ar} sprite="apple">
      {trend ? <>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <Num value={String(trend.latest)} size={4} ar={ar} /><AppText style={{ fontSize: 14, color: RETRO.dim }}>{c('kg', 'كغ')}</AppText>
          {trend.change !== null && <AppText style={{ fontSize: 12, color: goodChange(trend.change) === true ? '#8CCB9A' : goodChange(trend.change) === false ? RING.fuel : RETRO.dim }}>
            {`${trend.change > 0 ? '+' : ''}${kg(trend.change)} ${windowStart ? c('in this period', 'في هذه الفترة') : c('since your first weigh-in', 'منذ أول وزن')}`}</AppText>}
        </View>
        <PixelColumns color="#8CCB9A" target={data.profile.goal?.targetWeightKg ? Number(data.profile.goal.targetWeightKg) : null} height={80}
          values={(windowStart && trend.points.length >= 2 ? trend.points : data.weights).slice(-14).map(w => w.weightKg)} labels={[]} label={c('Weight over time', 'الوزن مع الوقت')} />
      </> : <AppText style={{ color: RETRO.dim }}>{c('Add your weight in Nutrition & preferences to follow it here.', 'أضف وزنك في التغذية والتفضيلات لتتابعه هنا.')}</AppText>}
      {body && <StatRow label="BMI" value={String(body.value)} note={bandNames[body.band]} ar={ar} />}
      <StatRow label={c('Goal', 'الهدف')} value={profileGoal ? c(...goalNames[profileGoal]) : c('Not set', 'غير محدد')} ar />
      {data.profile.goal?.targetWeightKg && <StatRow label={c('Target weight', 'الوزن المستهدف')} value={kg(Number(data.profile.goal.targetWeightKg))} ar={ar} />}
      <StatRow label={c('Allergies', 'الحساسيات')} value={String(data.profile.allergies.length)} ar={ar} />
      <StatRow label={c('Health conditions', 'الحالات الصحية')} value={String(data.profile.healthConditions.length)} ar={ar} />
      <Button label={c('Edit in Nutrition & preferences', 'تعديل في التغذية والتفضيلات')} variant="text" onPress={() => router.push('/health')} />
    </RetroWindow></Animated.View>}
    </>}

    {/* A paper note on the wall: where the numbers come from. */}
    <PixelPanel colors={KITCHEN.inside} style={{ flexDirection: 'row', gap: 10, padding: 12 }}>
      <Icon name="info" size={18} color="#4A5285" />
      <AppText variant="caption" style={[uiStyles.grow, { color: '#4A5285' }]}>{c('Totals come from meals you cook or log in Remi, using USDA values per ingredient. Days with nothing logged are left out of averages. XP, levels and quests reward logging and balance, never eating less. Not medical advice.', 'الإجماليات من الوجبات التي تطبخها أو تسجّلها في ريمي، بقيم وزارة الزراعة الأمريكية لكل مكوّن. الأيام بلا تسجيل لا تدخل في المتوسطات. الخبرة والمستويات والمهام تكافئ التسجيل والتوازن، لا تقليل الطعام. ليست نصيحة طبية.')}</AppText>
    </PixelPanel>
    </ScrollView>
  </View>;
}

/** A table row in a menu window: white figures on navy, the over-goal days in pink. */
function TableRow({ cells, header, highlight }: { cells: string[]; header?: boolean; highlight?: boolean }) {
  return <View style={{ flexDirection: 'row', minHeight: header ? 26 : 34, alignItems: 'center', borderTopWidth: header ? 0 : 1, borderColor: RETRO.inner }}>
    {cells.map((cell, i) => <AppText key={i} maxFontSizeMultiplier={1.3}
      style={{ flex: i === 0 ? 2 : 1, textAlign: i === 0 ? undefined : 'right', fontSize: header ? 12 : 14, fontWeight: header ? '700' : '400', color: header ? RETRO.dim : highlight && i === 1 ? STAT.fuel.color : RETRO.text, fontVariant: ['tabular-nums'] }}>{cell}</AppText>)}
  </View>;
}
