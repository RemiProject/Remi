import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { AppText, EmptyState } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { recipeImage } from '@/components/recipe-card';
import { recipeName } from '@/i18n/recipe-names';
import { useLanguage } from '@/providers/language-provider';
import { kitchenRequest } from '@/services/kitchen-api';
import { DataNotice, useKitchenData } from '@/screens/connected-ui';
import { nutritionFields } from '@/domain/nutrition';
import type { RecipeNutrition } from '@/domain/nutrition';
import { planFitFields, planFitHasCaution, planFitLine, type PlanFit } from '@/domain/plan-fit';
import { eatingPlanMessages } from '@/i18n/eating-plan';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from './bloom-theme';

/** One suggestion from the backend, which already excludes recipes that fail the household's allergy or diet filters. */
export type KitchenRecipePick = PlanFit & {
  recipe: { id: string; name: string; imageUrl: string | null; prepTimeMin: number | null; cookTimeMin: number | null; servings: number; nutrition: RecipeNutrition | null };
  haveCount: number;
  requiredCount: number;
  missing: { foodId: string; foodName: string }[];
  safetyWarnings: string[];
};

export const bloomRecipePickQuery = `query BloomRecipePick { recipeSuggestions(first: 5) { nodes {
  recipe { id name imageUrl prepTimeMin cookTimeMin servings ${nutritionFields} }
  haveCount requiredCount missing { foodId foodName } safetyWarnings ${planFitFields}
} } }`;

/** The top-ranked recipe the household's own kitchen can support. Every value comes from the server, nothing is estimated here. */
export async function loadKitchenRecipePick(): Promise<{ pick: KitchenRecipePick | null }> {
  const data = await kitchenRequest<{ recipeSuggestions: { nodes: KitchenRecipePick[] } }>(bloomRecipePickQuery);
  return { pick: data.recipeSuggestions.nodes[0] ?? null };
}

/** A row of compact nutrition figures. Missing values are written as "not available", never as zero. */
function MetricChip({ value, label }: { value: string; label: string }) {
  const palette = useBloomPalette();
  return <View style={{ flex: 1, minWidth: 0, paddingVertical: 8, paddingHorizontal: 6, borderRadius: BLOOM_RADIUS.control, alignItems: 'center', gap: 1, backgroundColor: palette.surfaceSoft }}>
    <AppText numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 15, lineHeight: 20, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{value}</AppText>
    <AppText variant="caption" muted numberOfLines={1} style={{ fontSize: 11, lineHeight: 14 }}>{label}</AppText>
  </View>;
}

export function RecipeRecommendationCard({ sample }: { sample?: KitchenRecipePick | null }) {
  const { language } = useLanguage();
  const palette = useBloomPalette();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number) => value.toLocaleString(language);
  const live = useKitchenData(loadKitchenRecipePick, 'bloom-recipe-pick');
  // `sample` lets the visual preview render a known recipe without a server; the app itself never passes it.
  const state = sample === undefined ? live : { ...live, data: { pick: sample } };
  const [showMissing, setShowMissing] = useState(false);
  const pick = state.data?.pick ?? null;
  const loaded = state.data !== null;
  const nutrition = pick?.recipe.nutrition ?? null;
  const name = pick ? recipeName(pick.recipe.name, language) : '';
  const photo = pick ? recipeImage(pick.recipe.name, pick.recipe.id) ?? (pick.recipe.imageUrl ? { uri: pick.recipe.imageUrl } : undefined) : undefined;
  const prep = pick?.recipe.prepTimeMin;
  const prepLabel = prep != null ? t(`${number(prep)} min`, `${number(prep)} دقيقة`) : t('Time not recorded', 'الوقت غير مسجّل');
  const partial = nutrition && nutrition.incompleteNutrients.length > 0;
  const hasWarnings = (pick?.safetyWarnings.length ?? 0) > 0;
  const required = Math.max(1, pick?.requiredCount ?? 1), have = Math.min(required, pick?.haveCount ?? 0);
  const missingCount = pick?.missing.length ?? 0;
  // Why this recipe fits the plan: one short line, or nothing without a plan.
  const fitCopy = eatingPlanMessages[language].planFit;
  const fit = pick ? planFitLine(fitCopy, pick) : null;
  const fitCaution = !!pick && planFitHasCaution(fitCopy, pick);

  return <View style={{ gap: 10 }}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, paddingHorizontal: 2 }}>
      <AppText style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: palette.text, flexShrink: 1 }}>{t('Smart Kitchen', 'المطبخ الذكي')}</AppText>
      <AppText variant="caption" muted numberOfLines={1} style={{ flexShrink: 1 }}>{t('Cook from your kitchen', 'اطبخ من مطبخك')}</AppText>
    </View>
    <DataNotice {...state} />
    {loaded && !pick && <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, backgroundColor: palette.surface }}>
      <EmptyState title={t('No recipe match yet', 'لا توجد وصفة مطابقة بعد')} description={t('Add ingredients to your kitchen to see recipes you can cook right now.', 'أضف مكونات إلى مطبخك لترى وصفات يمكنك طهيها الآن.')} />
    </View>}
    {pick && <View style={{ borderRadius: BLOOM_RADIUS.card, overflow: 'hidden', backgroundColor: palette.surface, boxShadow: palette.dark ? 'none' : '0 10px 26px rgba(23,35,63,0.07)' } as object}>
      {/* A large photograph across the card, with the prep time pinned over its corner. */}
      <View style={{ width: '100%', aspectRatio: 16 / 9, flexShrink: 0, position: 'relative', overflow: 'hidden', backgroundColor: palette.surfaceSoft }}>
        {photo ? <Image source={photo} contentFit="contain" transition={160} accessibilityLabel={name} style={{ position: 'absolute', inset: 0 }} /> : <View accessibilityRole="image" accessibilityLabel={name} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name="recipe" size={42} color={palette.subtle} /></View>}
        <View accessibilityLabel={prepLabel} style={{ position: 'absolute', top: 12, left: ar ? undefined : 12, right: ar ? 12 : undefined, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: BLOOM_RADIUS.pill, backgroundColor: 'rgba(255,255,255,0.94)' }}>
          <Icon name="clock" size={14} color={BLOOM.navy} />
          <AppText variant="caption" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600', color: BLOOM.navy }}>{prepLabel}</AppText>
        </View>
      </View>

      <View style={{ position: 'relative', flexShrink: 0, padding: 16, gap: 12, backgroundColor: palette.surface }}>
        <View style={{ gap: 2 }}>
          <AppText accessibilityRole="header" numberOfLines={2} style={{ fontSize: 18, lineHeight: 24, fontWeight: '600', color: palette.text }}>{name}</AppText>
          {fit ? <AppText variant="caption" numberOfLines={1} muted={fitCaution} style={fitCaution ? undefined : { color: palette.cobalt }}>{fit}</AppText> : null}
        </View>

        {nutrition ? <View style={{ gap: 6 }}>
          <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8 }}>
            <MetricChip value={`${number(nutrition.calories)}`} label="kcal" />
            <MetricChip value={`${number(Math.round(nutrition.proteinG))} g`} label={t('protein', 'بروتين')} />
            <MetricChip value={`${number(Math.round(nutrition.carbsG))} g`} label={t('carbs', 'كربوهيدرات')} />
            <MetricChip value={`${number(Math.round(nutrition.fatG))} g`} label={t('fat', 'دهون')} />
          </View>
          {partial ? <AppText variant="caption" muted>{t('Partial estimate: some nutrients are not recorded for this recipe.', 'تقدير جزئي: بعض العناصر الغذائية غير مسجّلة لهذه الوصفة.')}</AppText> : null}
        </View> : <AppText variant="caption" muted>{t('Nutrition not available for this recipe', 'التغذية غير متوفرة لهذه الوصفة')}</AppText>}

        {/* Ingredient coverage: one segment per ingredient the recipe needs, filled for the ones in the kitchen. */}
        <View accessible accessibilityLabel={t(`${number(pick.haveCount)} of ${number(pick.requiredCount)} ingredients in your kitchen`, `${number(pick.haveCount)} من ${number(pick.requiredCount)} مكونات في مطبخك`)} style={{ gap: 6 }}>
          <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: Math.min(required, 12) }, (_, index) => <View key={index} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: index < have ? BLOOM.green : palette.hairline }} />)}
          </View>
          <AppText variant="caption" muted>{t(`${number(pick.haveCount)} of ${number(pick.requiredCount)} ingredients in your kitchen`, `${number(pick.haveCount)} من ${number(pick.requiredCount)} مكونات في مطبخك`)}</AppText>
        </View>

        {missingCount > 0 && <View style={{ gap: 6 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showMissing }} onPress={() => setShowMissing(open => !open)} hitSlop={8}
            style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
            <AppText variant="label" style={{ color: palette.cobalt, fontSize: 14 }}>{showMissing ? t('Hide missing ingredients', 'إخفاء المكونات الناقصة') : t(`Missing ingredients (${number(missingCount)})`, `المكونات الناقصة (${number(missingCount)})`)}</AppText>
            <Icon name="chevronDown" size={14} color={palette.cobalt} />
          </Pressable>
          {showMissing && <AppText variant="caption" muted>{pick.missing.map(item => item.foodName).join(', ')}</AppText>}
        </View>}

        <AppText variant="caption" style={{ color: hasWarnings ? palette.pink : palette.green }}>{hasWarnings
          ? t('Review the ingredient notes before cooking.', 'راجع ملاحظات المكونات قبل الطهي.')
          : t('Checked against your allergies and dietary preferences.', 'تم التحقق منها مقابل حساسياتك وتفضيلاتك الغذائية.')}</AppText>

        <Pressable accessibilityRole="button" accessibilityLabel={t(`View recipe: ${name}`, `عرض الوصفة: ${name}`)}
          onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: pick.recipe.id } })}
          style={({ pressed }) => ({ minHeight: 50, borderRadius: BLOOM_RADIUS.control, alignItems: 'center', justifyContent: 'center', backgroundColor: BLOOM.yellow, opacity: pressed ? 0.9 : 1 })}>
          <AppText variant="label" style={{ color: BLOOM.navy, fontSize: 15, fontWeight: '600' }}>{t('View recipe', 'عرض الوصفة')}</AppText>
        </Pressable>
      </View>
    </View>}
  </View>;
}
