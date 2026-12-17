import { recipeName } from '@/i18n/recipe-names';
import { rankRecipesBySearch } from '@/utils/recipe-search';
import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/icon';
import { RecipeArt } from '@/components/recipe-card';
import { useRemyTheme } from '@/theme/provider';
import { radii } from '@/theme/tokens';
import { AppText, Button, Card, Chip, IconButton, SearchField, uiStyles } from '@/components/ui/core';
import { FormSheet, QuantityStepper, positiveAmount } from '@/components/ui/form-sheet';
import { calendarWeek, plannedEnergy, planServings, readWeek, validPlanDay } from '@/domain/planner-week';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import {
  kitchenRequest,
  loadPlans,
  loadRecipes,
  shiftDay,
  todayKey,
  type MealPeriod,
  type PlannedMeal,
} from '@/services/kitchen-api';
import { planMeal, addPlannedMealsToShopping } from '@/services/plan-shopping';
import {
  ConnectedScreen,
  DataNotice,
  Feedback,
  useAction,
  useCopy,
  useKitchenData,
  useKitchenIdentity,
} from './connected-ui';
import { formatAmount } from '@/domain/plan-shopping';

import { useLanguage } from '@/providers/language-provider';

const periods: readonly { id: MealPeriod; icon: IconName; en: string; ar: string }[] = [
  { id: 'BREAKFAST', icon: 'clock', en: 'Breakfast', ar: 'الإفطار' },
  { id: 'LUNCH', icon: 'food', en: 'Lunch', ar: 'الغداء' },
  { id: 'DINNER', icon: 'recipe', en: 'Dinner', ar: 'العشاء' },
  { id: 'SNACK', icon: 'leaf', en: 'Snacks', ar: 'وجبات خفيفة' },
];

export function ConnectedPlannerScreen() {
  const identity = useKitchenIdentity();
  const params = useLocalSearchParams<{ focusMeal?:string; recipeId?: string; date?: string; servings?: string }>();
  return <PlannerContent key={JSON.stringify([identity, params.focusMeal, params.date, params.recipeId, params.servings])} {...params} />;
}

function PlannerContent({
  focusMeal,
  recipeId: initial,
  date,
  servings: amount,
}: {
  focusMeal?: string;
  recipeId?: string;
  date?: string;
  servings?: string;
}) {
  const { language } = useLanguage();
  const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const t = useCopy();
  const kitchen = useBackendKitchen();
  const [selected, setSelected] = useState(validPlanDay(date) ? date : todayKey());
  const [editing, setEditing] = useState(typeof initial === 'string' && !!initial);
  const [recipeId, setRecipeId] = useState(typeof initial === 'string' ? initial : '');
  const [editingId, setEditingId] = useState<string>();
  const [period, setPeriod] = useState<MealPeriod>('DINNER');
  const [servings, setServings] = useState(typeof amount === 'string' ? amount : '2');
  const [query, setQuery] = useState('');
  const days = calendarWeek(selected);
  const start = days[0],
    end = days[6];
  const state = useKitchenData(async () => ({ ...readWeek(await loadPlans(start, end)), start }), 'week:' + start);
  const catalogue = useKitchenData(
    async () => (await loadRecipes()).filter((r) => r?.id && typeof r.name === 'string'),
    'planner-recipes',
  );
  const action = useAction(state.reload);
  const recipes = catalogue.data ?? [];
  const week = state.data?.start === start ? state.data : null;
  const meals = week?.meals.filter((meal) => meal.mealDate === selected) ?? [];
  const energy = week && !week.incomplete ? plannedEnergy(meals, recipes) : null;
  const chosen = recipes.find((recipe) => recipe.id === recipeId);
  const matches = useMemo(() => rankRecipesBySearch(catalogue.data ?? [], query).slice(0, 8), [catalogue.data, query]);
  const amountText = positiveAmount(servings);
  const count = planServings(amountText);
  const duplicate = meals.some(
    (meal) => meal.id !== editingId && meal.mealType === period && meal.recipeId === recipeId,
  );
  const day = (value: string) => new Date(value + 'T12:00:00');
  const pretty = (value: string) => day(value).toLocaleDateString(language, { month: 'short', day: 'numeric' });
  const reset = () => {
    setRecipeId('');
    setEditingId(undefined);
    setServings('2');
    setQuery('');
    action.clear();
  };
  const save = async () => {
    if (!chosen || !count || duplicate) return;
    await planMeal({
      plannedMealId: editingId,
      recipeId: chosen.id,
      date: selected,
      mealType: period,
      servings: count,
    });
    setEditing(false);
    reset();
  };
  const generate = () =>
    action.run(
      async () => {
        if (kitchen.status !== 'ready') return null;
        const result = await addPlannedMealsToShopping(
          kitchen.items.map((item) => ({ foodId: item.foodId, quantity: item.quantity, unit: item.backendUnit })),
          start,
        );
        return result.added.length;
      },
      (n) =>
        n
          ? t('Ingredients added to your shopping list.', 'أُضيفت المكوّنات إلى قائمة التسوق.')
          : t('No missing ingredients for this week.', 'لا توجد مكوّنات ناقصة لهذا الأسبوع.'),
    );
  const remove = (meal: PlannedMeal, title: string) =>
    Alert.alert(t('Remove meal?', 'إزالة الوجبة؟'), title, [
      { text: t('Cancel', 'إلغاء'), style: 'cancel' },
      {
        text: t('Remove', 'إزالة'),
        style: 'destructive',
        onPress: () => {
          void action.run(
            async () => {
              const result = await kitchenRequest<{ removePlannedMeal: boolean }>(
                'mutation RemoveMeal($id: ID!) { removePlannedMeal(id: $id) }',
                { id: meal.id },
              );
              if (!result.removePlannedMeal) throw Error('Meal not removed');
            },
            t('Meal removed.', 'تمت إزالة الوجبة.'),
            'remove',
          );
        },
      },
    ]);
  const slots = meals.some((m) => m.mealType === 'OTHER')
    ? [...periods, { id: 'OTHER' as const, icon: 'food' as const, en: 'Other', ar: 'أخرى' }]
    : periods;
  const hasWeek = week?.meals.some((m) => m.mealDate >= start && m.mealDate <= end);
  return (
    <ConnectedScreen
      title={t('Meal plan', 'خطة الوجبات')}
      headerAction={<Button variant="secondary" label={t('Today', 'اليوم')} onPress={() => setSelected(todayKey())} />}
    >
      <View style={{ gap: 8 }}>
        <View style={[uiStyles.row, { justifyContent: 'space-between' }]}>
          <IconButton
            label={t('Previous week', 'الأسبوع السابق')}
            icon="back"
            rtl={ar}
            onPress={() => setSelected(shiftDay(selected, -7))}
          />
          <AppText variant="label" style={{ flex: 1, textAlign: 'center' }}>
            {pretty(start)} – {pretty(end)} · {end.slice(0, 4)}
          </AppText>
          <IconButton
            label={t('Next week', 'الأسبوع التالي')}
            icon="chevron"
            rtl={ar}
            onPress={() => setSelected(shiftDay(selected, 7))}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {days.map((date) => {
            const active = date === selected;
            const today = date === todayKey();
            const color = active ? colors.onPrimary : today ? colors.primary : colors.text;
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={day(date).toLocaleDateString(language, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
                onPress={() => setSelected(date)}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 0,
                  minHeight: 70,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  borderRadius: radii.control,
                  backgroundColor: active
                    ? colors.primary
                    : pressed
                      ? colors.pressedSurface
                      : today
                        ? colors.primarySoft
                        : colors.surface,
                })}
              >
                <AppText variant="caption" style={{ color, textAlign: 'center' }}>
                  {day(date).toLocaleDateString(language, { weekday: ar ? 'narrow' : 'short' })}
                </AppText>
                <AppText variant="label" style={{ color }}>
                  {Number(date.slice(-2)).toLocaleString(language)}
                </AppText>
                <View
                  style={{
                    height: 5,
                    width: 5,
                    borderRadius: 3,
                    backgroundColor: week?.meals.some((m) => m.mealDate === date) ? color : 'transparent',
                  }}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <DataNotice {...state} />
      {!editing && <Feedback message={action.message} />}
      {week && (
        <>
          <View style={{ gap: 4 }}>
            <AppText variant="heading">
              {day(selected).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })}
            </AppText>
            <AppText muted>
              {t(
                meals.length === 1 ? '1 planned meal' : meals.length + ' planned meals',
                'عدد الوجبات المخططة: ' + meals.length.toLocaleString(language),
              )}
              {energy !== null
                ? ' · ' +
                  t(
                    'About ' + energy.toLocaleString(language) + ' kcal across all servings',
                    'نحو ' + energy.toLocaleString(language) + ' سعرة حرارية لكل الحصص',
                  )
                : ''}
            </AppText>
            {week.incomplete && (
              <>
                <AppText accessibilityRole="alert" style={{ color: colors.warningText }}>
                  {t('Some meal details are missing.', 'بعض تفاصيل الوجبات غير متاحة.')}
                </AppText>
                <Button variant="text" label={t('Refresh', 'تحديث')} onPress={() => void state.reload()} />
              </>
            )}
          </View>
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            {[...slots].sort((a,b)=>{const period=meals.find(m=>m.id===focusMeal)?.mealType; return Number(b.id===period)-Number(a.id===period);}).map((item, index) => {
              const label = ar ? item.ar : item.en;
              const rows = meals.filter((m) => m.mealType === item.id).sort((a,b)=>Number(b.id===focusMeal)-Number(a.id===focusMeal));
              return (
                <View
                  key={item.id}
                  style={{ paddingVertical: 8, borderTopWidth: index ? 1 : 0, borderColor: colors.divider }}
                >
                  <View style={[uiStyles.row, { gap: 10 }]}>
                    <Icon name={item.icon} size={21} color={colors.primary} />
                    <View style={uiStyles.grow}>
                      <AppText variant="label">{label}</AppText>
                      {!rows.length && (
                        <AppText variant="caption" muted>
                          {t('No meal yet', 'لم تُضف وجبة بعد')}
                        </AppText>
                      )}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('Add ', 'إضافة ') + label}
                      disabled={action.busy}
                      onPress={() => {
                        reset();
                        setPeriod(item.id);
                        setEditing(true);
                      }}
                      style={({ pressed }) => ({
                        minHeight: 48,
                        minWidth: 48,
                        paddingHorizontal: 12,
                        justifyContent: 'center',
                        borderRadius: 14,
                        backgroundColor: pressed ? colors.pressedSurface : colors.primarySoft,
                      })}
                    >
                      <AppText variant="label" style={{ color: colors.primary }}>
                        {t('+ Add', 'إضافة +')}
                      </AppText>
                    </Pressable>
                  </View>
                  {rows.map((meal) => {
                    const recipe = recipes.find((r) => r.id === meal.recipeId);
                    const name = recipe?.name || meal.recipeName;
                    const title = name ? recipeName(name, language) : t('Recipe unavailable', 'الوصفة غير متاحة');
                    return (
                      <View key={meal.id} style={[uiStyles.row, { paddingVertical: 8, gap: 8 }]}>
                        <Pressable
                          accessibilityRole="button"
                          disabled={!meal.recipeId}
                          onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: meal.recipeId } })}
                          style={[uiStyles.row, uiStyles.grow, { gap: 12 }]}
                        >
                          {meal.recipeId && name ? (
                            <RecipeArt
                              id={meal.recipeId}
                              name={name}
                              uri={recipe?.imageUrl}
                              width={54}
                              height={54}
                              radius={12}
                            />
                          ) : null}
                          <View style={uiStyles.grow}>
                            <AppText variant="label">{title}</AppText>
                            {positiveAmount(String(meal.servings)) && (
                              <AppText variant="caption" muted>
                                {t('Servings: ', 'عدد الحصص: ') + Number(meal.servings).toLocaleString(language)}
                              </AppText>
                            )}
                          </View>
                        </Pressable>
                        <IconButton
                          icon="edit"
                          label={t('Edit meal', 'تعديل الوجبة') + ' ' + title}
                          disabled={action.busy}
                          onPress={() => {
                            reset();
                            setEditingId(meal.id);
                            setPeriod(meal.mealType);
                            setServings(formatAmount(String(meal.servings)));
                            setRecipeId(meal.recipeId);
                            setEditing(true);
                          }}
                        />
                        <IconButton
                          icon="trash"
                          label={t('Remove meal', 'إزالة الوجبة') + ' ' + title}
                          disabled={action.busy}
                          onPress={() => remove(meal, title)}
                        />
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </Card>
          {hasWeek && (
            <Button
              icon="shopping"
              label={t('Add missing ingredients', 'أضف المكوّنات الناقصة')}
              accessibilityLabel={t('Add missing ingredients for this week', 'أضف مكوّنات الأسبوع الناقصة')}
              disabled={action.busy || kitchen.status !== 'ready' || week.incomplete}
              onPress={() => void generate()}
            />
          )}
          <Button
            icon="shopping"
            variant="secondary"
            label={t('Open shopping list', 'فتح قائمة التسوق')}
            onPress={() => router.push('/feature?feature=shopping')}
          />
        </>
      )}
      {editing && (
        <FormSheet
          title={
            (editingId ? t('Edit meal', 'تعديل الوجبة') : t('Add a meal', 'إضافة وجبة')) + ' · ' + pretty(selected)
          }
          busy={action.busy}
          onClose={() => {
            setEditing(false);
            reset();
          }}
          footer={
            <>
              <Feedback message={action.message} />
              <Button
                disabled={!week || action.busy || !chosen || !count || duplicate}
                label={action.busy ? t('Saving…', 'جارٍ الحفظ…') : t('Save meal', 'حفظ الوجبة')}
                onPress={() =>
                  void action.run(
                    save,
                    editingId ? t('Meal updated.', 'تم تعديل الوجبة.') : t('Meal planned.', 'تمت إضافة الوجبة.'),
                  )
                }
              />
            </>
          }
        >
          <View style={uiStyles.wrap}>
            {slots.map((slot) => (
              <Chip
                key={slot.id}
                disabled={action.busy}
                selected={period === slot.id}
                label={ar ? slot.ar : slot.en}
                onPress={() => setPeriod(slot.id)}
              />
            ))}
          </View>
          <DataNotice {...catalogue} />
          {state.error && <DataNotice {...state} />}
          {chosen ? (
            <View style={uiStyles.row}>
              <AppText variant="label" style={uiStyles.grow}>
                {recipeName(chosen.name, language)}
              </AppText>
              <Button
                variant="text"
                disabled={action.busy}
                label={t('Change', 'تغيير')}
                onPress={() => setRecipeId('')}
              />
            </View>
          ) : (
            <>
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder={t('Search recipes', 'ابحث عن وصفة')}
                autoCorrect={false}
              />
              {!matches.length && !catalogue.loading && !catalogue.error && (
                <AppText muted>{t('No recipes found.', 'لم نجد وصفات.')}</AppText>
              )}
              {matches.map((recipe) => (
                <Pressable
                  key={recipe.id}
                  accessibilityRole="button"
                  onPress={() => setRecipeId(recipe.id)}
                  style={[uiStyles.row, { gap: 12, minHeight: 48 }]}
                >
                  <RecipeArt
                    id={recipe.id}
                    name={recipe.name}
                    uri={recipe.imageUrl}
                    width={44}
                    height={44}
                    radius={12}
                  />
                  <AppText style={uiStyles.grow}>{recipeName(recipe.name, language)}</AppText>
                </Pressable>
              ))}
            </>
          )}
          {duplicate && (
            <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>
              {t(
                'Already in this slot. Edit the existing meal to change servings.',
                'الوصفة موجودة بالفعل. عدّل الوجبة الحالية لتغيير عدد الحصص.',
              )}
            </AppText>
          )}
          {amountText && !count && (
            <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>
              {t('Enter 0.01 to 999.99 servings.', 'أدخل عدد حصص من ٠٫٠١ إلى ٩٩٩٫٩٩.')}
            </AppText>
          )}
          <QuantityStepper
            label={t('Servings', 'عدد الحصص')}
            value={servings}
            onChange={setServings}
            disabled={action.busy}
          />
        </FormSheet>
      )}
    </ConnectedScreen>
  );
}
