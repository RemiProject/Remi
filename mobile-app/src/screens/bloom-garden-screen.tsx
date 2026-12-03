import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { AppText, Button, Card, PageHeader, SectionHeader, useBottomNavigationInset } from '@/components/ui/core';
import { BotanicalPlant } from '@/components/bloom/botanical-plant';
import { DataNotice, useKitchenData } from './connected-ui';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';
import { kitchenRequest, todayKey } from '@/services/kitchen-api';
import { shiftDate, toDayTotals, type DayTotals } from '@/domain/nutrition-dashboard';
import { levelFor, quests } from '@/domain/nutrition-game';
import { awards } from '@/domain/nutrition-rings';
import { Medal } from '@/components/activity-rings';
import {
  GARDEN_STAGE_COUNT, GARDEN_STAGE_NAMES, displayedGardenStage, gardenStageForLevel, newMilestone, type GardenStage,
} from '@/domain/garden-stage';

type GardenData = { days: DayTotals[]; profile: { goal: { calorieTarget: number | null; proteinTargetG: number | null } | null } };
async function loadGarden(): Promise<GardenData> {
  const today = todayKey();
  const data = await kitchenRequest<{ dailyNutrition: Record<string, unknown>[]; myProfile: GardenData['profile'] }>(`query BloomGarden($from:String!,$to:String!){dailyNutrition(from:$from,to:$to){date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount} myProfile{goal{calorieTarget proteinTargetG}}}`, { from: shiftDate(today, -364), to: today });
  return { days: toDayTotals(data.dailyNutrition), profile: data.myProfile };
}

/** Per-account record of the highest growth stage shown, so the plant never shrinks and each milestone is celebrated once. */
const gardenKey = (userId: string) => `remi.bloom.garden.stage.${userId}`;

export default function BloomGardenScreen() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { colors, mode } = useRemyTheme();
  const bottom = useBottomNavigationInset();
  const reduceMotion = useReducedMotion();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const stageName = (stage: GardenStage) => t(GARDEN_STAGE_NAMES[stage - 1][0], GARDEN_STAGE_NAMES[stage - 1][1]);
  const state = useKitchenData(loadGarden, 'bloom-garden');
  const today = todayKey();
  const userId = user?.id;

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
    const goal = { calorieTarget: state.data.profile.goal?.calorieTarget ?? null, proteinTargetG: state.data.profile.goal?.proteinTargetG ?? null };
    const level = levelFor(state.data.days, goal);
    return { level, quests: quests(state.data.days, goal, today), collection: awards(state.data.days, goal), levelStage: gardenStageForLevel(level.level) };
  }, [state.data, today]);

  // The stage shown: the level's stage, held at the highest stage this account has already reached.
  const stage: GardenStage | null = view && stored !== undefined ? displayedGardenStage(view.levelStage, stored) : null;

  // A new stage is recorded as soon as it is shown, so it is celebrated once, never again on later visits.
  useEffect(() => {
    if (!userId || stage === null || stored === undefined) return;
    if (stored === null || stage > stored) void AsyncStorage.setItem(gardenKey(userId), String(stage)).catch(() => undefined);
  }, [userId, stage, stored]);
  const celebrating = stage !== null ? newMilestone(stored, stage) : null;
  const showCelebration = celebrating !== null && celebrating > celebratedStage;

  const surfaceColor = mode === 'dark' ? '#183B35' : '#E7F4E7';
  const plantBackdrop = mode === 'dark' ? '#14322D' : '#EEF7EE';
  const number = (value: number) => value.toLocaleString(language);

  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottom + spacing.xl, gap: spacing.lg }}>
      <PageHeader title={t("Remy's Garden", 'حديقة ريمي')} />
      <DataNotice {...state} />
      {view && stage !== null && <>
        {showCelebration && celebrating !== null && <Card accessibilityLiveRegion="polite" style={{ gap: spacing.sm, backgroundColor: colors.selectedSurface, borderColor: colors.selectedBorder }}>
          <AppText variant="caption" style={{ color: colors.selectedText }}>{t('Milestone', 'إنجاز')}</AppText>
          <AppText variant="heading" style={{ color: colors.selectedText }}>{t(`Your plant reached ${stageName(celebrating)}`, `وصلت نبتتك إلى ${stageName(celebrating)}`)}</AppText>
          <AppText style={{ color: colors.selectedText }}>{t('Every balanced meal helped it grow.', 'كل وجبة متوازنة ساعدتها على النمو.')}</AppText>
          <Button variant="secondary" label={t('Continue', 'متابعة')} onPress={() => setCelebratedStage(celebrating)} rtl={ar} />
        </Card>}
        <Card style={{ padding: spacing.lg, gap: spacing.sm, backgroundColor: surfaceColor, borderColor: surfaceColor }}>
          <AppText variant="caption" style={{ color: colors.successText }}>{t(`Stage ${stage} of ${GARDEN_STAGE_COUNT}`, `المرحلة ${number(stage)} من ${number(GARDEN_STAGE_COUNT)}`)}</AppText>
          <AppText variant="heading">{stageName(stage)}</AppText>
          <Animated.View key={stage} entering={reduceMotion ? undefined : FadeIn.duration(700)}
            accessible accessibilityRole="image"
            accessibilityLabel={t(`${stageName(stage)}, growth stage ${stage} of ${GARDEN_STAGE_COUNT}. The plant grows from logged meals and never wilts.`, `${stageName(stage)}، مرحلة النمو ${number(stage)} من ${number(GARDEN_STAGE_COUNT)}. تنمو النبتة من الوجبات المسجلة ولا تذبل أبداً.`)}
            style={{ width: '100%', aspectRatio: 320 / 240, maxHeight: 260, alignSelf: 'center' }}>
            <BotanicalPlant stage={stage} backdrop={plantBackdrop} />
          </Animated.View>
          <View accessibilityRole="progressbar" accessibilityLabel={t('Garden growth', 'نمو الحديقة')} accessibilityValue={{ min: 0, max: GARDEN_STAGE_COUNT, now: stage, text: t(`Stage ${stage} of ${GARDEN_STAGE_COUNT}`, `المرحلة ${number(stage)} من ${number(GARDEN_STAGE_COUNT)}`) }} style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 4 }}>
            {Array.from({ length: GARDEN_STAGE_COUNT }, (_, index) => <View key={index} style={{ flex: 1, height: 6, borderRadius: 99, backgroundColor: index < stage ? colors.successText : colors.surfaceMuted }} />)}
          </View>
          <AppText muted>{t('Your garden grows from meals and balanced rings. A quiet day never takes anything away.', 'تنمو حديقتك من الوجبات والحلقات المتوازنة. اليوم الهادئ لا يأخذ منها شيئاً.')}</AppText>
        </Card>
        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title={t('Your rhythm', 'إيقاعك')} />
          <AppText variant="heading">{t(`Level ${view.level.level}`, `المستوى ${number(view.level.level)}`)} · {number(view.level.xp)} XP</AppText>
          <View accessibilityRole="progressbar" accessibilityLabel={t('XP progress to next level', 'تقدم النقاط إلى المستوى التالي')} accessibilityValue={{ min: 0, max: 100, now: Math.round(view.level.progress * 100) }} style={{ height: 7, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surfaceMuted }}>
            <View style={{ width: `${Math.round(view.level.progress * 100)}%`, height: '100%', backgroundColor: colors.ringFibre }} />
          </View>
          <AppText muted>{t(`${number(view.level.into)} of ${number(view.level.next)} XP to the next level`, `${number(view.level.into)} من ${number(view.level.next)} نقطة للمستوى التالي`)}</AppText>
        </Card>
        <Card style={{ gap: spacing.md }}>
          <SectionHeader title={t('Gentle quests', 'مهام لطيفة')} />
          {view.quests.slice(0, 3).map(q => <View key={q.id} style={{ gap: 4 }}>
            <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between' }}><AppText>{ar ? q.ar : q.en}</AppText><AppText muted>{number(q.have)}/{number(q.need)}</AppText></View>
            <View style={{ height: 5, borderRadius: 99, overflow: 'hidden', backgroundColor: colors.surfaceMuted }}><View style={{ width: `${Math.round(q.have / q.need * 100)}%`, height: '100%', backgroundColor: q.done ? colors.successText : colors.primary }} /></View>
          </View>)}
          <Button variant="secondary" label={t('Back to Daily Bloom', 'العودة لازدهار اليوم')} onPress={() => router.back()} rtl={ar} />
        </Card>
        <Card style={{ gap: spacing.sm }}>
          <SectionHeader title={t('Achievement collection', 'مجموعة الإنجازات')} />
          <AppText muted>{t(`${view.collection.filter(a => a.earned).length} of 9 discovered`, `${number(view.collection.filter(a => a.earned).length)} من ٩ مكتشفة`)}</AppText>
          <View style={{ flexDirection: ar ? 'row-reverse' : 'row', flexWrap: 'wrap' }}>{view.collection.map(award => <Medal key={award.id} award={award} title={ar ? award.ar[0] : award.en[0]} note={ar ? award.ar[1] : award.en[1]} color={colors.accent} onColor={colors.onAccent} muted={colors.surfaceMuted} ink={colors.text} />)}</View>
        </Card>
      </>}
    </ScrollView>
  </View>;
}
