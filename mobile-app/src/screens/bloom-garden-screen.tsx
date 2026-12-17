import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';
import { AppText, Button, useBottomNavigationInset } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { BotanicalPlant } from '@/components/bloom/botanical-plant';
import { FlameArt, LockGlyph } from '@/components/bloom/bloom-art';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';
import type { BloomData, KitchenState } from '@/components/bloom/bloom-data';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { todayKey } from '@/services/kitchen-api';
import { levelFor, quests, type Quest } from '@/domain/nutrition-game';
import { awards, bestStreak, forgivingStreak, type Award } from '@/domain/nutrition-rings';
import { GARDEN_STAGE_COUNT, GARDEN_STAGE_NAMES, STAGE_FIRST_LEVEL, displayedGardenStage, gardenStageForLevel, newMilestone, type GardenStage } from '@/domain/garden-stage';
import { DataNotice } from './connected-ui';

/** Per-account record of the highest growth stage shown, so the plant never shrinks and each milestone is celebrated once. */
const gardenKey = (userId: string) => `remi.bloom.garden.stage.${userId}`;

/** A two-option control for the quest list: quiet, compact, and clearly a choice. */
function ScopeSwitch({ value, onChange, labels }: { value: 'daily' | 'weekly'; onChange: (value: 'daily' | 'weekly') => void; labels: [string, string] }) {
  const palette = useBloomPalette();
  const options: ['daily' | 'weekly', string][] = [['daily', labels[0]], ['weekly', labels[1]]];
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 3, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.dark ? '#1A2640' : '#ECE9DE', alignSelf: 'flex-start' }}>
    {options.map(([key, label]) => {
      const selected = key === value;
      return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => onChange(key)}
        style={{ minHeight: 36, paddingHorizontal: 16, borderRadius: BLOOM_RADIUS.pill, justifyContent: 'center', backgroundColor: selected ? palette.cobalt : 'transparent' }}>
        <AppText variant="label" style={{ fontSize: 14, fontWeight: selected ? '600' : '500', color: selected ? palette.onCobalt : palette.muted }}>{label}</AppText>
      </Pressable>;
    })}
  </View>;
}

/** Quest row: what it asks, how far it has come, and the XP it is worth. */
function QuestRow({ quest, ar }: { quest: Quest; ar: boolean }) {
  const palette = useBloomPalette();
  const { language } = useLanguage();
  const number = (value: number) => value.toLocaleString(language);
  const fraction = quest.need > 0 ? Math.min(1, quest.have / quest.need) : 0;
  const title = ar ? quest.ar : quest.en;
  const unit = quest.id === 'protein-today' || quest.id === 'fibre-today' ? ' g' : '';
  return <View accessible accessibilityLabel={`${title}. ${number(quest.have)} of ${number(quest.need)}. ${number(quest.xp)} XP${quest.done ? '. Done' : ''}`} style={{ gap: 8, paddingVertical: 4 }}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <View style={{ flex: 1, minWidth: 0, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: quest.done ? BLOOM.green : (palette.dark ? '#2A3858' : '#ECE9DE') }}>
          {quest.done ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
        </View>
        <AppText variant="label" numberOfLines={2} style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 20, color: palette.text, textAlign: ar ? 'right' : 'left' }}>{title}</AppText>
      </View>
      <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: BLOOM_RADIUS.pill, backgroundColor: quest.done ? '#DCEFE3' : BLOOM.yellow }}>
        <AppText variant="caption" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600', color: BLOOM.navy }}>+{number(quest.xp)} XP</AppText>
      </View>
    </View>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: palette.dark ? '#2A3858' : '#ECE9DE', overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(fraction * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: quest.done ? BLOOM.green : BLOOM.cobalt }} />
      </View>
      <AppText variant="caption" muted style={{ minWidth: 52, textAlign: ar ? 'left' : 'right' }}>{number(quest.have)}/{number(quest.need)}{unit}</AppText>
    </View>
  </View>;
}

/** One achievement medal. Unlocked: a coloured disc with a check. Locked: a grey, dashed disc, a lock and its progress arc. */
function Medal({ award, title, note, ar }: { award: Award; title: string; note: string; ar: boolean }) {
  const palette = useBloomPalette();
  const size = 66, r = size / 2 - 4, circumference = 2 * Math.PI * r;
  const progress = Math.min(1, award.have / award.need);
  const tint = award.icon === 'flame' ? BLOOM.pink : award.icon === 'health' ? BLOOM.green : award.icon === 'rings' ? BLOOM.cobalt : BLOOM.yellow;
  const onTint = award.icon === 'rings' ? '#FFFFFF' : BLOOM.navy;
  return <View accessible accessibilityLabel={`${title}. ${note}. ${award.earned ? 'Unlocked' : 'Locked'}`} style={{ width: '33.33%', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4 }}>
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {award.earned ? <>
          <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={tint} />
          <Circle cx={size / 2} cy={size / 2} r={size / 2 - 7} fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1.5} />
        </> : <>
          <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={palette.lockedSurface} />
          <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={palette.lockedInk} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="3 4" />
          <G x={size / 2} y={size / 2} rotation={-90}>
            <Circle r={r} fill="none" stroke={BLOOM.cobalt} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${circumference * progress} ${circumference}`} />
          </G>
        </>}
      </Svg>
      <View style={{ opacity: award.earned ? 1 : 0.82 }}>
        <Icon name={award.icon} size={24} color={award.earned ? onTint : palette.lockedInk} />
      </View>
      {award.earned ? <View style={{ position: 'absolute', right: 0, bottom: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: BLOOM.navy, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: palette.surface }}>
        <Icon name="check" size={11} color="#FFFFFF" strokeWidth={2.6} />
      </View> : <View style={{ position: 'absolute', right: 0, bottom: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.hairline }}>
        <LockGlyph size={10} color={palette.lockedInk} />
      </View>}
    </View>
    <AppText numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, fontWeight: '600', color: award.earned ? palette.text : palette.muted, textAlign: 'center' }}>{title}</AppText>
    <AppText variant="caption" muted numberOfLines={2} style={{ fontSize: 11, lineHeight: 14, textAlign: 'center' }}>{award.earned ? note : (ar ? 'مقفل' : 'Locked')}</AppText>
  </View>;
}

export function BloomGardenPanel({ state }: { state: KitchenState<BloomData> }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const palette = useBloomPalette();
  const bottom = useBottomNavigationInset();
  const reduceMotion = useReducedMotion();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number) => value.toLocaleString(language);
  const stageName = (stage: GardenStage) => t(GARDEN_STAGE_NAMES[stage - 1][0], GARDEN_STAGE_NAMES[stage - 1][1]);
  const today = todayKey();
  const userId = user?.id;
  const [scope, setScope] = useState<'daily' | 'weekly'>('daily');
  const journeyRef = useRef<ScrollViewInstance>(null);

  // undefined while the stored record loads; null when this account has no stage recorded on this device yet.
  const [stored, setStored] = useState<number | null | undefined>(undefined);
  // Highest stage whose milestone the person has already dismissed in this session.
  const [celebratedStage, setCelebratedStage] = useState<number>(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    AsyncStorage.getItem(gardenKey(userId))
      .then(value => { if (active) setStored(value === null ? null : Number(value)); })
      .catch(() => { if (active) setStored(null); });
    return () => { active = false; };
  }, [userId]);

  const view = useMemo(() => {
    if (!state.data) return null;
    const goal = state.data.goal;
    const level = levelFor(state.data.days, goal);
    return {
      level, quests: quests(state.data.days, goal, today), collection: awards(state.data.days, goal),
      levelStage: gardenStageForLevel(level.level), streak: forgivingStreak(state.data.days, today).days, best: bestStreak(state.data.days),
    };
  }, [state.data, today]);

  // The stage shown: the level's stage, held at the highest stage this account has already reached. While the stored
  // high-water mark is still loading, the level's own stage is shown, so the plant never disappears for a moment.
  const stage: GardenStage | null = view ? displayedGardenStage(view.levelStage, typeof stored === 'number' ? stored : null) : null;

  // A new stage is recorded as soon as it is shown, so it is celebrated once, never again on later visits.
  useEffect(() => {
    if (!userId || stage === null || stored === undefined) return;
    if (stored === null || stage > stored) void AsyncStorage.setItem(gardenKey(userId), String(stage)).catch(() => undefined);
  }, [userId, stage, stored]);
  const celebrating = stage !== null ? newMilestone(stored, stage) : null;
  const showCelebration = celebrating !== null && celebrating > celebratedStage;

  const sceneBackdrop = palette.dark ? '#183B35' : '#E9F5EA';
  const unlocked = view ? view.collection.filter(award => award.earned).length : 0;
  const visibleQuests = view ? view.quests.filter(quest => quest.scope === scope) : [];
  const xpLevelTitle = view ? (ar ? view.level.title[1] : view.level.title[0]) : '';

  return <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: bottom + 32, gap: 16, direction: ar ? 'rtl' : 'ltr' }}>
    <DataNotice {...state} />
    {view && stage !== null && <>
      {showCelebration && celebrating !== null && <View accessibilityLiveRegion="polite" style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, gap: 6, backgroundColor: BLOOM.yellow }}>
        <AppText variant="caption" style={{ color: BLOOM.navy, fontWeight: '600' }}>{t('Milestone', 'إنجاز')}</AppText>
        <AppText variant="heading" style={{ color: BLOOM.navy, fontSize: 18, lineHeight: 24 }}>{t(`Your plant reached ${stageName(celebrating)}`, `وصلت نبتتك إلى ${stageName(celebrating)}`)}</AppText>
        <AppText style={{ color: BLOOM.navy, fontSize: 14, lineHeight: 20 }}>{t('Every balanced meal helped it grow.', 'كل وجبة متوازنة ساعدتها على النمو.')}</AppText>
        <Button variant="neutral" label={t('Continue', 'متابعة')} onPress={() => setCelebratedStage(celebrating)} rtl={ar} />
      </View>}

      {/* The scene: a ceramic planter in soft light. The plant's stage is the picture, the name is the caption. */}
      <View style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: sceneBackdrop, padding: 8, gap: 10 }}>
        <Animated.View key={stage} entering={reduceMotion ? undefined : FadeIn.duration(700)} accessible accessibilityRole="image"
          accessibilityLabel={t(`${stageName(stage)}, growth stage ${number(stage)} of ${number(GARDEN_STAGE_COUNT)}. The plant grows from logged meals and never wilts.`, `${stageName(stage)}، مرحلة النمو ${number(stage)} من ${number(GARDEN_STAGE_COUNT)}. تنمو النبتة من الوجبات المسجلة ولا تذبل أبداً.`)}
          style={{ width: '100%', aspectRatio: 320 / 260, maxHeight: 300, alignSelf: 'center' }}>
          <BotanicalPlant stage={stage} backdrop={palette.dark ? '#1D4A41' : '#F4FBF3'} />
        </Animated.View>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingBottom: 6, gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText variant="caption" style={{ color: palette.green, fontWeight: '600' }}>{t(`Stage ${number(stage)} of ${number(GARDEN_STAGE_COUNT)}`, `المرحلة ${number(stage)} من ${number(GARDEN_STAGE_COUNT)}`)}</AppText>
            <AppText variant="heading" numberOfLines={1} style={{ fontSize: 19, lineHeight: 25, fontWeight: '600', color: palette.text }}>{stageName(stage)}</AppText>
          </View>
          <View accessibilityRole="progressbar" accessibilityLabel={t('Garden growth', 'نمو الحديقة')} accessibilityValue={{ min: 0, max: GARDEN_STAGE_COUNT, now: stage, text: t(`Stage ${stage} of ${GARDEN_STAGE_COUNT}`, `المرحلة ${number(stage)} من ${number(GARDEN_STAGE_COUNT)}`) }}
            style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 4, width: 96 }}>
            {Array.from({ length: GARDEN_STAGE_COUNT }, (_, index) => <View key={index} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: index < stage ? palette.green : (palette.dark ? '#2A4A44' : '#CFE3D3') }} />)}
          </View>
        </View>
      </View>

      <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 14, gap: 10, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <AppText variant="label" style={{ color: palette.text }}>{t('Growth journey', 'رحلة النمو')}</AppText>
          <AppText variant="caption" muted>{stage < GARDEN_STAGE_COUNT ? t(`Next: level ${number((STAGE_FIRST_LEVEL as readonly number[])[stage] ?? 12)}`, `التالي: المستوى ${number((STAGE_FIRST_LEVEL as readonly number[])[stage] ?? 12)}`) : t('All stages reached', 'اكتملت كل المراحل')}</AppText>
        </View>
        <ScrollView ref={journeyRef} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => journeyRef.current?.scrollTo({ x: Math.max(0, (stage - 1) * 72), animated: false })} contentContainerStyle={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8, paddingVertical: 2 }}>
          {Array.from({ length: GARDEN_STAGE_COUNT }, (_, index) => {
            const journeyStage = (index + 1) as GardenStage; const current = journeyStage === stage; const unlockedStage = journeyStage <= stage;
            return <View key={journeyStage} accessibilityLabel={`${stageName(journeyStage)}, ${t(`level ${STAGE_FIRST_LEVEL[index]}`, `المستوى ${number(STAGE_FIRST_LEVEL[index])}`)}`} style={{ flex: 1, minWidth: 0, gap: 4, alignItems: 'center' }}>
              <View style={{ width: 62, height: 50, borderRadius: 14, overflow: 'hidden', backgroundColor: unlockedStage ? (palette.dark ? '#193C36' : '#EDF7ED') : palette.lockedSurface, borderWidth: current ? 2 : 1, borderColor: current ? BLOOM.green : palette.hairline }}>
                <BotanicalPlant stage={journeyStage} backdrop={unlockedStage ? (palette.dark ? '#193C36' : '#EDF7ED') : palette.lockedSurface} />
              </View>
              <AppText variant="caption" numberOfLines={1} style={{ fontSize: 10, fontWeight: current ? '600' : '500', color: current ? palette.green : palette.muted }}>{stageName(journeyStage)}</AppText>
              <AppText variant="caption" numberOfLines={1} style={{ fontSize: 10, color: palette.muted }}>Lv {number(STAGE_FIRST_LEVEL[index])}</AppText>
            </View>;
          })}
        </ScrollView>
      </View>

      {/* XP surface: a cobalt card with the level, its title and a yellow progress bar. */}
      <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 18, gap: 12, backgroundColor: BLOOM.cobalt }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText variant="caption" style={{ color: '#D7E0FF' }}>{t(`Level ${number(view.level.level)}`, `المستوى ${number(view.level.level)}`)}</AppText>
            <AppText variant="heading" numberOfLines={1} style={{ fontSize: 20, lineHeight: 26, fontWeight: '600', color: '#FFFFFF' }}>{xpLevelTitle}</AppText>
          </View>
          <View style={{ alignItems: ar ? 'flex-start' : 'flex-end' }}>
            <AppText style={{ fontSize: 24, lineHeight: 30, fontWeight: '600', color: '#FFFFFF', fontVariant: ['tabular-nums'] }}>{number(view.level.xp)}</AppText>
            <AppText variant="caption" style={{ color: '#D7E0FF' }}>XP</AppText>
          </View>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={t('XP progress to next level', 'تقدم النقاط إلى المستوى التالي')} accessibilityValue={{ min: 0, max: 100, now: Math.round(view.level.progress * 100) }}
          style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(view.level.progress * 100)}%`, height: '100%', borderRadius: 5, backgroundColor: BLOOM.yellow }} />
        </View>
        <AppText variant="caption" style={{ color: '#D7E0FF' }}>{t(`${number(view.level.into)} of ${number(view.level.next)} XP to the next level`, `${number(view.level.into)} من ${number(view.level.next)} نقطة للمستوى التالي`)}</AppText>
      </View>

      {/* Summary tiles: streak and achievements, each with one number and one caption. */}
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 12 }}>
        <View accessible accessibilityLabel={t(`Current streak ${view.streak} days. Best ${view.best} days`, `السلسلة الحالية ${view.streak} أيام. الأفضل ${view.best} أيام`)} style={{ flex: 1, minWidth: 0, borderRadius: BLOOM_RADIUS.card, padding: 14, gap: 8, backgroundColor: palette.surfaceSoft }}>
          <FlameArt size={34} />
          <AppText style={{ fontSize: 22, lineHeight: 28, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{t(`${number(view.streak)} days`, `${number(view.streak)} أيام`)}</AppText>
          <AppText variant="caption" muted numberOfLines={2}>{t(`Streak · best ${number(view.best)}`, `السلسلة · الأفضل ${number(view.best)}`)}</AppText>
        </View>
        <View accessible accessibilityLabel={t(`${unlocked} of ${view.collection.length} achievements unlocked`, `${number(unlocked)} من ${number(view.collection.length)} إنجازات مفتوحة`)} style={{ flex: 1, minWidth: 0, borderRadius: BLOOM_RADIUS.card, padding: 14, gap: 8, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: BLOOM.yellow, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="award" size={18} color={BLOOM.navy} />
          </View>
          <AppText style={{ fontSize: 22, lineHeight: 28, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{number(unlocked)}<AppText variant="caption" muted> / {number(view.collection.length)}</AppText></AppText>
          <AppText variant="caption" muted numberOfLines={2}>{t('Achievements unlocked', 'إنجازات مفتوحة')}</AppText>
        </View>
      </View>

      {/* Quests: a daily / weekly switch, each quest with its progress and its XP reward. */}
      <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, gap: 12, backgroundColor: palette.surface }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <AppText variant="heading" style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: palette.text }}>{t('Quests', 'المهام')}</AppText>
          <ScopeSwitch value={scope} onChange={setScope} labels={[t('Daily', 'يومي'), t('Weekly', 'أسبوعي')]} />
        </View>
        <View style={{ gap: 14 }}>
          {visibleQuests.map(quest => <QuestRow key={quest.id} quest={quest} ar={ar} />)}
        </View>
      </View>

      {/* Achievements: nine medals, unlocked and locked clearly apart. */}
      <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 12, gap: 6, backgroundColor: palette.surface }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 4 }}>
          <AppText variant="heading" style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: palette.text }}>{t('Achievements', 'الإنجازات')}</AppText>
          <AppText variant="caption" muted>{t(`${number(unlocked)} of ${number(view.collection.length)}`, `${number(unlocked)} من ${number(view.collection.length)}`)}</AppText>
        </View>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap' }}>
          {view.collection.map(award => <Medal key={award.id} award={award} ar={ar}
            title={ar ? award.ar[0] : award.en[0]} note={ar ? award.ar[1] : award.en[1]} />)}
        </View>
      </View>
      <AppText variant="caption" muted style={{ textAlign: 'center', paddingHorizontal: 12 }}>{t('Your garden grows from meals and balanced rings. A quiet day never takes anything away.', 'تنمو حديقتك من الوجبات والحلقات المتوازنة. اليوم الهادئ لا يأخذ منها شيئاً.')}</AppText>
    </>}
  </ScrollView>;
}
