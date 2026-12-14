import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, View } from 'react-native';
import { ActionRow, AppText, Button, Card, EmptyState, IconTile, PageHeader, Screen, SectionHeader } from '@/components/ui/core';
import { BackButton } from '@/components/ui/back-button';
import { Icon } from '@/components/ui/icon';
import { FoodImage } from '@/components/food-image';
import { demoRecipes } from '@/data/kitchen-demo';
import { recipePhotos, recipeTitle } from '@/data/home-content';
import { homeMessages, homeUnitLabels } from '@/i18n/home';
import { recipeMessages, sampleSteps } from '@/i18n/recipes';
import { useInventory } from '@/providers/inventory-provider';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { ingredientMatches } from '@/utils/recipe-view';
import { radii, spacing } from '@/theme/tokens';
import { cookingMessages } from '@/i18n/cooking';
import { cookingInstructions } from '@/utils/cooking-session';
import { isBackendInventoryEnabled } from '@/services/inventory-feature';
import { BackendRecipeDetailScreen } from '@/screens/backend-recipes-screen';

export default function RecipeDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Home still links these explicit sample IDs until its backend integration (step 6).
  // Unknown/backend IDs never fall back to samples after a failed request.
  const sample = demoRecipes.some(recipe => recipe.id === id);
  return isBackendInventoryEnabled() && !sample ? <BackendRecipeDetailScreen key={id} id={id} /> : <RecipeDetail key={id} id={id} />;
}

/** Completion toggle for a step: a 44 pt target that becomes a filled check once the step is done. */
function StepToggle({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={label} onPress={onPress} hitSlop={6}
    style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: spacing.sm, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.xs,
      backgroundColor: selected ? colors.primarySoft : pressed ? colors.pressedSurface : 'transparent' })}>
    <Icon name={selected ? 'check' : 'chevron'} size={16} color={selected ? colors.primary : colors.textSecondary} />
    <AppText variant="caption" style={{ color: selected ? colors.primary : colors.textSecondary }}>{label}</AppText>
  </Pressable>;
}

function RecipeDetail({ id }: { id: string }) {
  const { language } = useLanguage();
  const { items, status, retryRead } = useInventory();
  const { colors } = useRemyTheme();
  const t = recipeMessages[language];
  const rtl = language === 'ar';
  const recipe = demoRecipes.find((entry) => entry.id === id);
  const steps = cookingInstructions(sampleSteps[language], id);
  const [completed, setCompleted] = useState<ReadonlySet<number>>(() => new Set());
  const browse = () => router.replace({ pathname: '/feature', params: { feature: 'recipes' } });
  const back = <BackButton label={t.back} rtl={rtl} onPress={() => router.canGoBack() ? router.back() : browse()} />;
  if (!recipe) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={rtl}>
    <PageHeader title={t.missing} back={back} />
    <EmptyState title={t.missing} description={t.missingBody} action={t.browse} onPress={browse} />
  </Screen></SafeAreaView>;
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={rtl}>
    <PageHeader title={recipeTitle(recipe.id, language)} subtitle={Number.isFinite(recipe.minutes) && recipe.minutes > 0 ? `${t.time}: ${recipe.minutes.toLocaleString(language)} ${t.minutes}` : undefined} back={back} />
    <FoodImage uri={recipePhotos[recipe.id]} height={200} label={t.photo} />
    <AppText variant="caption" muted>{t.sample}</AppText>
    <Button label={cookingMessages[language].start} icon="flame" disabled={!steps.length} onPress={() => router.push({ pathname: '/cooking/[id]', params: { id } })} />
    <SectionHeader title={t.ingredients} />
    <AppText variant="caption" muted>{t.quantities} {t.matchNote}</AppText>
    {status !== 'ready' && <Card><AppText accessibilityLiveRegion="polite">{status === 'error' ? t.readError : t.loading}</AppText>{status === 'error' && <Button label={t.retry} onPress={() => { void retryRead(); }} />}</Card>}
    {/* One grouped list, not a card per ingredient. */}
    <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
      {recipe.ingredients.map((ingredient, index) => {
        const matches = status === 'ready' ? ingredientMatches(ingredient, items) : [];
        return <View key={ingredient}>
          {index > 0 && <View style={{ height: 1, backgroundColor: colors.divider }} />}
          <ActionRow rtl={rtl} title={homeMessages[language][ingredient]} subtitle={status === 'ready' ? (matches.length ? t.matched : t.notMatched) : undefined} leading={<IconTile icon="leaf" tone="neutral" />}>
            {matches.map((item) => <Button key={item.id} label={`${item.name} · ${item.quantity.toLocaleString(language)} ${homeUnitLabels[language][item.unitId]}`} variant="text" onPress={() => router.push({ pathname: '/food/[id]', params: { id: item.id } })} />)}
          </ActionRow>
        </View>;
      })}
    </Card>
    <SectionHeader title={t.steps} />
    <AppText variant="caption" muted>{t.stepNote}</AppText>
    {!steps.length && <AppText muted>{cookingMessages[language].missingBody}</AppText>}
    <AppText accessibilityLiveRegion="polite" variant="label">{completed.size.toLocaleString(language)} / {steps.length.toLocaleString(language)} {t.progress}</AppText>
    <View style={{ gap: spacing.md }}>
      {steps.map((step, index) => {
        const done = completed.has(index);
        return <Card key={index} style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', opacity: done ? 0.72 : 1 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? colors.primary : colors.primarySoft }}>
            <AppText variant="label" style={{ color: done ? colors.onPrimary : colors.primary }}>{(index + 1).toLocaleString(language)}</AppText>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
            <AppText variant="caption" muted>{done ? t.completed : t.remaining}</AppText>
            <AppText>{step}</AppText>
          </View>
          <StepToggle label={done ? t.undo : t.complete} selected={done} onPress={() => setCompleted((previous) => { const next = new Set(previous); if (next.has(index)) next.delete(index); else next.add(index); return next; })} />
        </Card>;
      })}
    </View>
  </Screen></SafeAreaView>;
}
