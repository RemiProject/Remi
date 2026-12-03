import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { AppText, Button, Card, PageHeader, SectionHeader, useBottomNavigationInset } from '@/components/ui/core';
import { DataNotice, useKitchenData } from './connected-ui';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';
import { kitchenRequest, todayKey } from '@/services/kitchen-api';
import { shiftDate, toDayTotals, type DayTotals } from '@/domain/nutrition-dashboard';
import { levelFor, quests } from '@/domain/nutrition-game';
import { awards } from '@/domain/nutrition-rings';
import { Medal } from '@/components/activity-rings';

type GardenData = { days: DayTotals[]; profile: { goal: { calorieTarget: number | null; proteinTargetG: number | null } | null } };
async function loadGarden(): Promise<GardenData> {
  const today = todayKey();
  const data = await kitchenRequest<{ dailyNutrition: Record<string, unknown>[]; myProfile: GardenData['profile'] }>(`query BloomGarden($from:String!,$to:String!){dailyNutrition(from:$from,to:$to){date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount} myProfile{goal{calorieTarget proteinTargetG}}}`, { from: shiftDate(today, -364), to: today });
  return { days: toDayTotals(data.dailyNutrition), profile: data.myProfile };
}
function GardenIllustration({ stage }: { stage: number }) {
  const { colors } = useRemyTheme(); const leaves = Math.max(0, stage - 1); const flower = stage >= 5;
  return <Svg width="100%" height={210} viewBox="0 0 320 210" accessibilityLabel={`Garden growth stage ${stage} of 6`}>
    <Path d="M12 180 C65 148 112 184 162 164 S260 144 308 176 L308 210 H12Z" fill={colors.successSurface} /><Path d="M160 177 C160 139 162 110 160 65" stroke={colors.successText} strokeWidth={7} strokeLinecap="round" />
    {Array.from({ length: leaves }).map((_, index) => <Path key={index} d={index % 2 ? `M160 ${145-index*18} C195 ${138-index*18} 205 ${110-index*18} 173 ${113-index*18}` : `M160 ${151-index*18} C125 ${142-index*18} 112 ${116-index*18} 147 ${118-index*18}`} fill={colors.ringFibre} />)}
    {stage === 1 && <Circle cx="160" cy="176" r="13" fill={colors.accent} />}{flower && <><Circle cx="160" cy="63" r="28" fill={colors.accent}/><Circle cx="160" cy="63" r="11" fill="#FFD65A"/></>}{stage === 6 && <><Circle cx="94" cy="162" r="8" fill={colors.accent}/><Circle cx="230" cy="165" r="9" fill={colors.ringProtein}/></>}
  </Svg>;
}
export default function BloomGardenScreen() {
  const { language } = useLanguage(); const { colors, mode } = useRemyTheme(); const bottom = useBottomNavigationInset(); const ar = language === 'ar'; const t = (en:string, arabic:string) => ar ? arabic : en;
  const state = useKitchenData(loadGarden, 'bloom-garden'); const today = todayKey();
  const view = useMemo(() => { if (!state.data) return null; const goal = { calorieTarget: state.data.profile.goal?.calorieTarget ?? null, proteinTargetG: state.data.profile.goal?.proteinTargetG ?? null }; const level = levelFor(state.data.days, goal); return { level, quests: quests(state.data.days, goal, today), collection: awards(state.data.days, goal), stage: Math.min(6, Math.max(1, Math.ceil(level.level / 3))) }; }, [state.data, today]);
  return <View style={{ flex:1, backgroundColor:colors.background }}><ScrollView contentContainerStyle={{ padding:spacing.lg, paddingBottom:bottom + spacing.xl, gap:spacing.lg }}><PageHeader title={t("Remy's Garden", 'حديقة ريمي')}/><DataNotice {...state}/>{view && <>
    <Card style={{ padding:spacing.lg, gap:spacing.sm, backgroundColor:mode==='dark'?'#183B35':'#E7F4E7', borderColor:mode==='dark'?'#183B35':'#C5E1C5' }}><AppText variant="caption" style={{color:colors.successText}}>{t(`Stage ${view.stage} of 6`, `المرحلة ${view.stage} من ٦`)}</AppText><AppText variant="heading">{t(['Seed','Sprout','Young plant','Growing plant','Flowering plant','Flourishing garden'][view.stage-1], ['بذرة','برعم','نبتة صغيرة','نبتة نامية','نبتة مزهرة','حديقة مزدهرة'][view.stage-1])}</AppText><GardenIllustration stage={view.stage}/><AppText muted>{t('Your garden grows from meals and balanced rings. A quiet day never takes anything away.', 'تنمو حديقتك من الوجبات والحلقات المتوازنة. اليوم الهادئ لا يأخذ منها شيئاً.')}</AppText></Card>
    <Card style={{gap:spacing.sm}}><SectionHeader title={t('Your rhythm', 'إيقاعك')}/><AppText variant="heading">{t(`Level ${view.level.level}`, `المستوى ${view.level.level}`)} · {view.level.xp.toLocaleString(language)} XP</AppText><View style={{height:7,borderRadius:99,overflow:'hidden',backgroundColor:colors.surfaceMuted}}><View style={{width:`${Math.round(view.level.progress*100)}%`,height:'100%',backgroundColor:colors.ringFibre}}/></View><AppText muted>{t(`${view.level.into} of ${view.level.next} XP to the next level`, `${view.level.into} من ${view.level.next} نقطة للمستوى التالي`)}</AppText></Card>
    <Card style={{gap:spacing.md}}><SectionHeader title={t('Gentle quests', 'مهام لطيفة')}/>{view.quests.slice(0,3).map(q=><View key={q.id} style={{gap:4}}><View style={{flexDirection:ar?'row-reverse':'row',justifyContent:'space-between'}}><AppText>{ar?q.ar:q.en}</AppText><AppText muted>{q.have}/{q.need}</AppText></View><View style={{height:5,borderRadius:99,overflow:'hidden',backgroundColor:colors.surfaceMuted}}><View style={{width:`${Math.round(q.have/q.need*100)}%`,height:'100%',backgroundColor:q.done?colors.successText:colors.primary}}/></View></View>)}<Button variant="secondary" label={t('Back to Daily Bloom','العودة لازدهار اليوم')} onPress={()=>router.back()} rtl={ar}/></Card>
    <Card style={{gap:spacing.sm}}><SectionHeader title={t('Achievement collection', 'مجموعة الإنجازات')} /><AppText muted>{t(`${view.collection.filter(a=>a.earned).length} of 9 discovered`, `${view.collection.filter(a=>a.earned).length} من ٩ مكتشفة`)}</AppText><View style={{flexDirection:ar?'row-reverse':'row',flexWrap:'wrap'}}>{view.collection.map(award=><Medal key={award.id} award={award} title={ar?award.ar[0]:award.en[0]} note={ar?award.ar[1]:award.en[1]} color={colors.accent} onColor={colors.onAccent} muted={colors.surfaceMuted} ink={colors.text}/>)}</View></Card>
  </>}</ScrollView></View>;
}
