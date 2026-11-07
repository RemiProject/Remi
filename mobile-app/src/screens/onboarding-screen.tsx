import { useRef, useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Chip, ScreenDirectionProvider, uiStyles } from '@/components/ui/core';
import { FoodImage } from '@/components/food-image';
import { Icon } from '@/components/ui/icon';
import { demoRecipes } from '@/data/kitchen-demo';
import { kitchenPhoto, recipePhotos, recipeTitle } from '@/data/home-content';
import { localDateKey } from '@/domain/inventory';
import { allergies, defaultAnswers, diets, goals, MAX_GOALS, MAX_HOUSEHOLD, toggleOption, type OnboardingAnswers } from '@/domain/onboarding';
import { shiftDate, type MealPeriod } from '@/domain/planner';
import { onboardingMessages } from '@/i18n/onboarding';
import { useInventory } from '@/providers/inventory-provider';
import { useLanguage } from '@/providers/language-provider';
import { useOnboarding } from '@/providers/onboarding-provider';
import { usePlanner } from '@/providers/planner-provider';
import { useShopping } from '@/providers/shopping-provider';
import { useRemyTheme } from '@/theme/provider';
import { layout, radii, spacing } from '@/theme/tokens';
import { shoppingInputsForMeals } from '@/utils/recipe-view';

const QUESTIONS = 4; // household, diet, goals, recipes; welcome and done are not counted
const fill = (text: string, n: number, total = 0) => text.replace('{n}', String(n)).replace('{total}', String(total));

export default function OnboardingScreen() {
  const { language } = useLanguage();
  const { colors } = useRemyTheme();
  const t = onboardingMessages[language];
  const rtl = language === 'ar';
  const onboarding = useOnboarding();
  const planner = usePlanner();
  const shopping = useShopping();
  const inventory = useInventory();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>(defaultAnswers);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [result, setResult] = useState({ meals: 0, items: 0 });
  const guard = useRef(false);
  const plannedCount = useRef(0); // meals already written, so a retry after a failed write never plans twice
  const set = <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => setAnswers((previous) => ({ ...previous, [key]: value }));

  const run = async (operation: () => Promise<void>) => {
    if (guard.current) return;
    guard.current = true; setBusy(true); setError(false);
    try { await operation(); } catch { setError(true); } finally { guard.current = false; setBusy(false); }
  };
  const skip = () => run(async () => { await onboarding.complete(answers, true); router.replace('/'); });
  const finish = () => run(async () => {
    const today = localDateKey();
    const meals = answers.recipeIds.map((recipeId, index) => ({ recipeId, date: shiftDate(today, index), period: (recipeId === 'breakfast' ? 'breakfast' : 'dinner') as MealPeriod }));
    for (; plannedCount.current < meals.length; plannedCount.current++) { const meal = meals[plannedCount.current]; await planner.add(meal.date, meal.period, meal.recipeId); }
    const inputs = shoppingInputsForMeals(meals, inventory, language);
    const fresh = inputs.filter((input) => !shopping.items.some((item) => item.name.toLocaleLowerCase() === input.name.toLocaleLowerCase())).length;
    await shopping.addMissing(inputs);
    await onboarding.complete(answers, false);
    setResult({ meals: meals.length, items: fresh }); setStep(5);
  });

  const steps: { title: string; body: string; content?: ReactNode; cta: string; onNext: () => void; disabled?: boolean }[] = [
    { title: t.welcomeTitle, body: t.welcomeBody, cta: t.start, onNext: () => setStep(1),
      content: <View style={{ gap: spacing.md }}><View style={{ borderRadius: radii.lg, overflow: 'hidden' }}><FoodImage uri={kitchenPhoto} height={240} label={t.welcomeTitle} /></View><AppText variant="caption" muted>{t.welcomeTime}</AppText></View> },
    { title: t.householdTitle, body: t.householdBody, cta: t.next, onNext: () => setStep(2),
      content: <View style={uiStyles.wrap}>{Array.from({ length: MAX_HOUSEHOLD }, (_, index) => index + 1).map((size) =>
        <Chip key={size} label={`${size.toLocaleString(language)}${size === MAX_HOUSEHOLD ? '+' : ''} ${size === 1 ? t.person : t.people}`} selected={answers.householdSize === size} onPress={() => set('householdSize', size)} />)}</View> },
    { title: t.dietTitle, body: t.dietBody, cta: t.next, onNext: () => setStep(3),
      content: <View style={{ gap: spacing.xl }}>
        <View accessibilityRole="radiogroup" style={{ gap: spacing.sm }}>{diets.map((diet) => <Option key={diet} label={t[diet]} role="radio" selected={answers.diet === diet} onPress={() => set('diet', diet)} />)}</View>
        <View style={{ gap: spacing.md }}><AppText variant="heading" accessibilityRole="header">{t.allergiesTitle}</AppText>
          <View style={uiStyles.wrap}>{allergies.map((allergy) => <Chip key={allergy} label={t[allergy]} selected={answers.allergies.includes(allergy)} onPress={() => set('allergies', toggleOption(answers.allergies, allergy))} />)}</View></View>
      </View> },
    { title: t.goalsTitle, body: t.goalsBody, cta: t.next, onNext: () => setStep(4),
      content: <View style={{ gap: spacing.sm }}>{goals.map((goal) => { const selected = answers.goals.includes(goal);
        return <Option key={goal} label={t[goal]} role="checkbox" selected={selected} disabled={!selected && answers.goals.length >= MAX_GOALS} onPress={() => set('goals', toggleOption(answers.goals, goal, MAX_GOALS))} />; })}</View> },
    { title: t.recipesTitle, body: t.recipesBody, cta: busy ? t.saving : t.next, onNext: () => { void finish(); }, disabled: !answers.recipeIds.length,
      content: <View style={{ gap: spacing.md }}>{demoRecipes.map((recipe) => <RecipeOption key={recipe.id} title={recipeTitle(recipe.id, language)} minutes={`${recipe.minutes.toLocaleString(language)} ${t.minutes}`} photo={recipePhotos[recipe.id]} selectedLabel={t.selected}
        selected={answers.recipeIds.includes(recipe.id)} onPress={() => set('recipeIds', toggleOption(answers.recipeIds, recipe.id))} />)}
        {!answers.recipeIds.length && <AppText variant="caption" muted>{t.recipesNeeded}</AppText>}</View> },
    { title: t.doneTitle, body: t.doneBody, cta: t.openList, onNext: () => { router.replace('/'); router.push({ pathname: '/feature', params: { feature: 'shopping' } }); },
      content: <View style={{ gap: spacing.sm }}>
        <Summary icon="calendar" text={result.meals === 1 ? t.mealPlanned : fill(t.mealsPlanned, result.meals)} />
        <Summary icon="shopping" text={!result.items ? t.nothingAdded : result.items === 1 ? t.itemAdded : fill(t.itemsAdded, result.items)} />
      </View> },
  ];
  const current = steps[step];
  const done = step === steps.length - 1;
  const question = step >= 1 && step <= QUESTIONS;

  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><ScreenDirectionProvider value={rtl}>
    <View style={{ flex: 1, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', direction: rtl ? 'rtl' : 'ltr' }}>
      <View style={[uiStyles.row, { paddingHorizontal: spacing.sm, minHeight: 56 }]}>
        <View style={{ minWidth: 88 }}>{question && <Button label={t.back} icon="back" rtl={rtl} variant="text" disabled={busy} onPress={() => setStep(step - 1)} />}</View>
        <View {...(question ? { accessibilityRole: 'progressbar' as const, accessibilityLabel: fill(t.progress, step, QUESTIONS), accessibilityValue: { min: 0, max: QUESTIONS, now: step } } : { importantForAccessibility: 'no-hide-descendants' as const, accessibilityElementsHidden: true })} style={[uiStyles.row, uiStyles.grow, { gap: spacing.xs, opacity: question ? 1 : 0 }]}>
          {Array.from({ length: QUESTIONS }, (_, index) => <View key={index} style={{ flex: 1, height: 4, borderRadius: radii.pill, backgroundColor: index < step ? colors.primary : colors.border }} />)}
        </View>
        <View style={{ minWidth: 88, alignItems: 'flex-end' }}>{!done && <Button label={t.skip} variant="text" disabled={busy} onPress={() => { void skip(); }} />}</View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.xl }}>
        <View style={{ gap: spacing.sm }}><AppText variant="title" accessibilityRole="header">{current.title}</AppText><AppText muted>{current.body}</AppText></View>
        {current.content}
      </ScrollView>
      <View style={{ padding: spacing.lg, gap: spacing.sm, borderTopWidth: 1, borderColor: colors.divider }}>
        {error && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{t.error}</AppText>}
        <Button label={current.cta} disabled={busy || current.disabled} onPress={current.onNext} />
        {done && <Button label={t.goHome} variant="text" onPress={() => router.replace('/')} />}
      </View>
    </View>
  </ScreenDirectionProvider></SafeAreaView>;
}

function Summary({ icon, text }: { icon: 'calendar' | 'shopping'; text: string }) {
  const { colors } = useRemyTheme();
  return <View style={[uiStyles.row, { padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.successSurface }]}><Icon name={icon} size={20} color={colors.successText} /><AppText style={[uiStyles.grow, { color: colors.successText }]}>{text}</AppText></View>;
}

function Option({ label, role, selected, disabled = false, onPress }: { label: string; role: 'radio' | 'checkbox'; selected: boolean; disabled?: boolean; onPress: () => void }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [uiStyles.row, { minHeight: 56, paddingHorizontal: spacing.lg, borderRadius: radii.md, borderWidth: 2,
      borderColor: selected ? colors.selectedBorder : colors.border, backgroundColor: pressed ? colors.pressedSurface : selected ? colors.selectedSurface : colors.surface }]}>
    <AppText variant="label" style={[uiStyles.grow, { color: disabled ? colors.disabledText : colors.text }]}>{label}</AppText>
    <View style={{ width: 24, height: 24, borderRadius: role === 'radio' ? radii.pill : radii.sm, borderWidth: 2, borderColor: disabled ? colors.disabledText : colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.primary : 'transparent' }}>
      {selected && <Icon name="check" size={14} color={colors.onPrimary} />}
    </View>
  </Pressable>;
}

function RecipeOption({ title, minutes, photo, selected, selectedLabel, onPress }: { title: string; minutes: string; photo?: string; selected: boolean; selectedLabel: string; onPress: () => void }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={`${title}, ${minutes}`} accessibilityState={{ checked: selected }} onPress={onPress}
    style={({ pressed }) => ({ borderRadius: radii.lg, overflow: 'hidden', borderWidth: 2, borderColor: selected ? colors.selectedBorder : colors.border, backgroundColor: pressed ? colors.pressedSurface : colors.surface })}>
    <FoodImage uri={photo} height={150} label={title} />
    <View style={[uiStyles.row, { padding: spacing.lg }]}>
      <View style={[uiStyles.grow, { gap: spacing.xs }]}><AppText variant="label">{title}</AppText><AppText variant="caption" muted>{minutes}</AppText></View>
      {selected ? <View style={[uiStyles.row, { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.primary }]}><Icon name="check" size={14} color={colors.onPrimary} /><AppText variant="caption" style={{ color: colors.onPrimary }}>{selectedLabel}</AppText></View>
        : <View style={{ width: 24, height: 24, borderRadius: radii.sm, borderWidth: 2, borderColor: colors.primary }} />}
    </View>
  </Pressable>;
}
