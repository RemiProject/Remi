import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Card, EmptyState, SectionHeader } from '@/components/ui/core';
import { RecipeArt } from '@/components/recipe-card';
import { recipeName } from '@/i18n/recipe-names';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import { kitchenRequest } from '@/services/kitchen-api';
import { DataNotice, useKitchenData } from '@/screens/connected-ui';
import { nutritionFields } from '@/domain/nutrition';
import type { RecipeNutrition } from '@/domain/nutrition';

/** One suggestion from the backend, which already excludes recipes that fail the household's allergy or diet filters. */
export type KitchenRecipePick = {
  recipe: { id: string; name: string; imageUrl: string | null; prepTimeMin: number | null; cookTimeMin: number | null; servings: number; nutrition: RecipeNutrition | null };
  haveCount: number;
  requiredCount: number;
  missing: { foodId: string; foodName: string }[];
  safetyWarnings: string[];
};

const query = `query BloomRecipePick { recipeSuggestions(first: 5) { nodes {
  recipe { id name imageUrl prepTimeMin cookTimeMin servings ${nutritionFields} }
  haveCount requiredCount missing { foodId foodName } safetyWarnings
} } }`;

/** The top-ranked recipe the household's own kitchen can support. Every value comes from the server, nothing is estimated here. */
export async function loadKitchenRecipePick(): Promise<{ pick: KitchenRecipePick | null }> {
  const data = await kitchenRequest<{ recipeSuggestions: { nodes: KitchenRecipePick[] } }>(query);
  return { pick: data.recipeSuggestions.nodes[0] ?? null };
}

export function RecipeRecommendationCard() {
  const { language } = useLanguage();
  const { colors, mode } = useRemyTheme();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number) => value.toLocaleString(language);
  const state = useKitchenData(loadKitchenRecipePick, 'bloom-recipe-pick');
  const pick = state.data?.pick ?? null;
  const loaded = state.data !== null;
  const nutrition = pick?.recipe.nutrition ?? null;
  const prepLabel = pick?.recipe.prepTimeMin != null
    ? t(`${number(pick.recipe.prepTimeMin)} min prep`, `${number(pick.recipe.prepTimeMin)} دقيقة تحضير`)
    : t('Preparation time not recorded', 'وقت التحضير غير مسجّل');
  const nutritionLine = nutrition
    ? [`${number(nutrition.calories)} kcal`, `${number(Math.round(nutrition.proteinG))} g ${t('protein', 'بروتين')}`, `${number(Math.round(nutrition.carbsG))} g ${t('carbs', 'كربوهيدرات')}`, `${number(Math.round(nutrition.fatG))} g ${t('fat', 'دهون')}`].join(' · ')
    : t('Nutrition not available for this recipe', 'التغذية غير متوفرة لهذه الوصفة');
  const partial = nutrition && nutrition.incompleteNutrients.length > 0;
  const hasWarnings = (pick?.safetyWarnings.length ?? 0) > 0;

  return <View style={{ gap: spacing.sm, direction: ar ? 'rtl' : 'ltr' }}>
    <SectionHeader title={t('Cook from your kitchen', 'اطبخ من مطبخك')} />
    <DataNotice {...state} />
    {loaded && !pick && <EmptyState title={t('No recipe match yet', 'لا توجد وصفة مطابقة بعد')} description={t('Add ingredients to your kitchen to see recipes you can cook right now.', 'أضف مكونات إلى مطبخك لترى وصفات يمكنك طهيها الآن.')} />}
    {pick && <Card style={{ gap: spacing.md, padding: spacing.md, backgroundColor: mode === 'dark' ? '#182842' : colors.surface }}>
      <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: spacing.md, alignItems: 'center' }}>
        <View style={{ borderRadius: radii.card, overflow: 'hidden' }}>
          <RecipeArt id={pick.recipe.id} name={pick.recipe.name} width={96} height={96} radius={radii.card} uri={pick.recipe.imageUrl} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="heading" style={{ fontSize: 17 }} accessibilityRole="header">{recipeName(pick.recipe.name, language)}</AppText>
          <AppText variant="caption" muted>{prepLabel}</AppText>
          <AppText variant="caption" muted>{t(`${number(pick.haveCount)} of ${number(pick.requiredCount)} ingredients in your kitchen`, `${number(pick.haveCount)} من ${number(pick.requiredCount)} مكونات في مطبخك`)}</AppText>
        </View>
      </View>
      {pick.missing.length > 0 && <AppText variant="caption" muted>{t('Still needed: ', 'ما زال مطلوباً: ')}{pick.missing.slice(0, 4).map(item => item.foodName).join(', ')}{pick.missing.length > 4 ? ` +${number(pick.missing.length - 4)}` : ''}</AppText>}
      <AppText variant="caption" muted>{nutritionLine}{partial ? t(' (partial estimate)', ' (تقدير جزئي)') : ''}</AppText>
      <AppText variant="caption" style={{ color: hasWarnings ? colors.warningText : colors.successText }}>{hasWarnings
        ? t('Review the ingredient notes before cooking.', 'راجع ملاحظات المكونات قبل الطهي.')
        : t('Checked against your allergies and dietary preferences.', 'تم التحقق منها مقابل حساسياتك وتفضيلاتك الغذائية.')}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel={t(`View recipe: ${recipeName(pick.recipe.name, language)}`, `عرض الوصفة: ${recipeName(pick.recipe.name, language)}`)}
        onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: pick.recipe.id } })}
        style={{ minHeight: 48, borderRadius: radii.control, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.selectedSurface }}>
        <AppText variant="label" style={{ color: colors.selectedText }}>{t('View recipe', 'عرض الوصفة')}</AppText>
      </Pressable>
    </Card>}
  </View>;
}
