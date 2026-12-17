import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Chip, useBottomNavigationInset } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { localizedUnit } from '@/i18n/catalog-labels';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';
import { kitchenRequest, shiftDay, todayKey, type Unit } from '@/services/kitchen-api';
import { DataNotice, useAction, useKitchenData } from '@/screens/connected-ui';
import { Icon } from '@/components/ui/icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBloomPalette } from '@/components/bloom/bloom-theme';

type Item = { foodId: string; foodName: string; quantity: string; unit: Unit; calories: string | null; proteinG: string | null; carbsG: string | null; fatG: string | null };
type Meal = { id: string; mealType: MealType; origin: 'HOME' | 'AWAY' | 'UNKNOWN'; name: string | null; eatenAt: string; items: Item[] };
type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK' | 'OTHER';

const MEAL_TYPES: readonly { key: MealType; en: string; ar: string }[] = [
  { key: 'BREAKFAST', en: 'Breakfast', ar: 'الفطور' },
  { key: 'LUNCH', en: 'Lunch', ar: 'الغداء' },
  { key: 'DINNER', en: 'Dinner', ar: 'العشاء' },
  { key: 'SNACK', en: 'Snack', ar: 'وجبة خفيفة' },
  { key: 'OTHER', en: 'Other', ar: 'أخرى' },
];
/** How far back a consumption date can be moved; the server keeps the same ownership rules for any date. */
const EDITABLE_DAYS_BACK = 365;
const QUANTITY = /^\d+(?:\.\d{1,3})?$/;

/** Sums one nutrient over a meal's items. Items without data are left out and flagged; they are never counted as zero. */
function total(items: Item[], key: 'calories' | 'proteinG') {
  const known = items.map(item => item[key]).filter((value): value is string => value !== null).map(Number);
  return { value: known.reduce((sum, value) => sum + value, 0), partial: known.length < items.length, none: known.length === 0 };
}

const timeOf = (iso: string) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

type Draft = { id: string; mealType: MealType; date: string; time: string; quantities: Record<string, string>; items: Item[] };

export default function FoodDiary() {
  const { language } = useLanguage();
  const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const bloom = useBloomPalette();
  const bottom = useBottomNavigationInset();
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number, digits = 0) => value.toLocaleString(language, { maximumFractionDigits: digits });
  const [date, setDate] = useState(todayKey());
  const state = useKitchenData(() => kitchenRequest<{ mealDiary: Meal[] }>(
    'query Diary($from:String!,$to:String!){mealDiary(from:$from,to:$to){id mealType origin name eatenAt items{foodId foodName quantity unit calories proteinG carbsG fatG}}}',
    { from: date, to: date }), `bloom-diary:${date}`);
  const action = useAction(state.reload);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const today = todayKey();
  const earliest = shiftDay(today, -EDITABLE_DAYS_BACK);
  const groups = useMemo(() => MEAL_TYPES.map(type => ({ type, meals: state.data?.mealDiary.filter(meal => meal.mealType === type.key) ?? [] })), [state.data]);
  const dayLabel = new Date(`${date}T12:00:00`).toLocaleDateString(language, { weekday: 'long', month: 'short', day: 'numeric' });

  const openEdit = (meal: Meal) => {
    setDraftError(null);
    setDraft({
      id: meal.id, mealType: meal.mealType, date: todayKey(new Date(meal.eatenAt)), time: timeOf(meal.eatenAt), items: meal.items,
      quantities: Object.fromEntries(meal.items.map(item => [item.foodId, item.quantity])),
    });
  };

  const saveEdit = async () => {
    if (!draft) return;
    if (draft.date > today || draft.date < earliest) { setDraftError(t(`Choose a date from the last ${EDITABLE_DAYS_BACK} days, up to today.`, `اختر تاريخاً من آخر ${EDITABLE_DAYS_BACK} يوماً، حتى اليوم.`)); return; }
    const items = draft.items.map(item => {
      const amount = (draft.quantities[item.foodId] ?? '').trim().replace(',', '.');
      return { foodId: item.foodId, amount, unit: item.unit, ok: QUANTITY.test(amount) && Number(amount) > 0 };
    });
    if (items.some(item => !item.ok)) { setDraftError(t('Enter each serving as a positive amount, such as 150 or 1.5.', 'أدخل كل كمية كرقم موجب، مثل 150 أو 1.5.')); return; }
    setDraftError(null);
    const [y, m, d] = draft.date.split('-').map(Number);
    const [hh, mm] = draft.time.split(':').map(Number);
    const eatenAt = new Date(y, m - 1, d, hh, mm).toISOString();
    await action.run(async () => {
      await kitchenRequest('mutation UpdateDiary($id: ID!, $input: UpdateDiaryMealInputType!) { updateDiaryMeal(id: $id, input: $input) { id } }',
        { id: draft.id, input: { mealType: draft.mealType, eatenAt, items: items.map(({ foodId, amount, unit }) => ({ foodId, amount, unit })) } });
      setDraft(null);
      // Moved to another day: the diary follows the entry to its new date.
      if (draft.date !== date) setDate(draft.date);
    }, t('Entry updated. Totals are recalculated.', 'تم تحديث الإدخال، وأُعيد حساب الإجماليات.'));
  };

  const confirmDelete = (meal: Meal) => {
    Alert.alert(
      t('Delete this entry?', 'حذف هذا الإدخال؟'),
      t('This removes the diary entry and its nutrition from your totals. It cannot be undone.', 'سيُحذف هذا الإدخال وتغذيته من إجمالياتك. لا يمكن التراجع عن ذلك.'),
      [
        { text: t('Cancel', 'إلغاء'), style: 'cancel' },
        { text: t('Delete', 'حذف'), style: 'destructive', onPress: () => { void action.run(async () => { await kitchenRequest('mutation RemoveDiary($id: ID!) { removeDiaryMeal(id: $id) }', { id: meal.id }); if (draft?.id === meal.id) setDraft(null); }, t('Entry deleted.', 'حُذف الإدخال.')); } },
      ],
    );
  };

  const originLabel = (origin: Meal['origin']) => origin === 'AWAY' ? t('Eaten away', 'طعام خارج المنزل') : origin === 'UNKNOWN' ? t('Source unknown', 'مصدر غير معروف') : t('From your kitchen', 'من مطبخك');

  return <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: bloom.background }}>
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottom + spacing.xl, gap: spacing.lg, direction: ar ? 'rtl' : 'ltr' }}>
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Back', 'رجوع')} onPress={() => router.back()} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: bloom.surface }}>
          <Icon name="back" size={20} color={bloom.text} rtl={ar} />
        </Pressable>
        <AppText accessibilityRole="header" style={{ fontSize: 22, lineHeight: 28, fontWeight: '600', color: bloom.text }}>{t('Food Diary', 'سجل الطعام')}</AppText>
        <View style={{ width: 44 }} />
      </View>
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Previous day', 'اليوم السابق')} onPress={() => setDate(shiftDay(date, -1))} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: bloom.surface }}>
          <Icon name="chevron" size={18} color={bloom.text} rtl={!ar} />
        </Pressable>
        <AppText variant="label" accessibilityLiveRegion="polite" style={{ flexShrink: 1, textAlign: 'center', color: bloom.text, fontSize: 16 }}>{dayLabel}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Next day', 'اليوم التالي')} disabled={date >= today} onPress={() => setDate(shiftDay(date, 1))} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: bloom.surface, opacity: date >= today ? 0.4 : 1 }}>
          <Icon name="chevron" size={18} color={bloom.text} rtl={ar} />
        </Pressable>
      </View>
      <DataNotice {...state} />
      {action.message && <AppText accessibilityLiveRegion="polite" style={{ color: colors.successText }}>{action.message}</AppText>}
      {action.busy && <AppText accessibilityLiveRegion="polite" muted>{t('Saving…', 'جارٍ الحفظ…')}</AppText>}

      {state.data && groups.map(group => <View key={group.type.key} style={{ gap: spacing.sm }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <AppText style={{ fontSize: 17, lineHeight: 23, fontWeight: '600', color: bloom.text, flexShrink: 1 }}>{t(group.type.en, group.type.ar)}</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel={t(`Add to ${group.type.en}`, `أضف إلى ${group.type.ar}`)} disabled={action.busy} onPress={() => router.push({ pathname: '/quick-log', params: { meal: group.type.key, date } })}
            style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bloom.surfaceSoft }}>
            <Icon name="add" size={14} color={bloom.cobalt} />
            <AppText variant="label" style={{ color: bloom.cobalt, fontSize: 14 }}>{t('Add', 'إضافة')}</AppText>
          </Pressable>
        </View>
        {group.meals.length ? <View style={{ borderRadius: 24, backgroundColor: bloom.surface, overflow: 'hidden' }}>{group.meals.map(meal => {
          const kcal = total(meal.items, 'calories'), protein = total(meal.items, 'proteinG');
          const editable = meal.origin !== 'HOME';
          const isEditing = draft?.id === meal.id;
          return <View key={meal.id} style={{ padding: spacing.md, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider }}>
            <View style={{ gap: 2 }}>
              <AppText variant="label">{meal.name ?? meal.items.map(item => item.foodName).join(', ')}</AppText>
              <AppText variant="caption" muted>{originLabel(meal.origin)} · {timeOf(meal.eatenAt)}</AppText>
            </View>
            {meal.items.map(item => <AppText key={item.foodId} variant="caption" muted>{number(Number(item.quantity), 3)} {localizedUnit(item.unit, language) ?? item.unit} · {item.calories == null ? '—' : number(Number(item.calories), 1)} {t('kcal', 'سعرة')} · {item.proteinG == null ? '—' : number(Number(item.proteinG), 1)} {t('g protein', 'غ بروتين')}</AppText>)}
            <AppText variant="caption" accessibilityLabel={t(`Totals: ${kcal.none ? 'no energy data' : `${number(kcal.value)} kilocalories`}${kcal.partial ? ', partial' : ''}`, `الإجمالي: ${kcal.none ? 'لا توجد بيانات طاقة' : `${number(kcal.value)} سعرة`}`)}>
              {kcal.none ? t('Energy not available', 'الطاقة غير متوفرة') : `${number(kcal.value)} ${t('kcal', 'سعرة')}`}{kcal.partial && !kcal.none ? t(' (partial)', ' (جزئي)') : ''} · {protein.none ? t('Protein not available', 'البروتين غير متوفر') : `${number(protein.value, 1)} ${t('g protein', 'غ بروتين')}`}{protein.partial && !protein.none ? t(' (partial)', ' (جزئي)') : ''}
            </AppText>
            {editable ? <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
              <Button variant="secondary" label={isEditing ? t('Editing', 'قيد التعديل') : t('Edit', 'تعديل')} disabled={action.busy || isEditing} onPress={() => openEdit(meal)} rtl={ar} />
              <Button variant="dangerText" label={t('Delete', 'حذف')} disabled={action.busy} onPress={() => confirmDelete(meal)} rtl={ar} />
            </View> : <AppText variant="caption" style={{ color: colors.textSecondary }}>{t('Kitchen meal: changing it would alter stock, so it stays locked here.', 'وجبة من المطبخ: تعديلها يغيّر المخزون، لذلك تبقى مقفلة هنا.')}</AppText>}

            {isEditing && draft && <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
              <AppText variant="label">{t('Meal category', 'فئة الوجبة')}</AppText>
              <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>{MEAL_TYPES.map(type => <Chip key={type.key} label={t(type.en, type.ar)} selected={draft.mealType === type.key} onPress={() => setDraft({ ...draft, mealType: type.key })} />)}</View>
              <FormField picker="date" label={t('Date (YYYY-MM-DD)', 'التاريخ (YYYY-MM-DD)')} value={draft.date} onChangeText={value => setDraft({ ...draft, date: value.trim() })} />
              <FormField picker="time" label={t('Time (HH:MM)', 'الوقت (HH:MM)')} value={draft.time} onChangeText={value => setDraft({ ...draft, time: value.trim() })} />
              <AppText variant="label">{t('Servings', 'الكميات')}</AppText>
              {draft.items.map(item => <FormField key={item.foodId} label={`${item.foodName} (${item.unit.toLowerCase()})`} value={draft.quantities[item.foodId] ?? ''} keyboardType="decimal-pad" onChangeText={value => setDraft({ ...draft, quantities: { ...draft.quantities, [item.foodId]: value } })} />)}
              {draftError && <AppText accessibilityRole="alert" style={{ color: colors.warningText }}>{draftError}</AppText>}
              <Button label={action.busy ? t('Saving…', 'جارٍ الحفظ…') : t('Save changes', 'حفظ التعديلات')} disabled={action.busy} onPress={() => { void saveEdit(); }} rtl={ar} />
              <Button variant="text" label={t('Cancel', 'إلغاء')} disabled={action.busy} onPress={() => { setDraft(null); setDraftError(null); }} rtl={ar} />
            </View>}
          </View>;
        })}</View> : <View style={{ borderRadius: 24, backgroundColor: bloom.surface, padding: spacing.lg }}><AppText muted>{t('Nothing logged in this meal yet.', 'لم تُسجّل وجبات هنا بعد.')}</AppText></View>}
      </View>)}
    </ScrollView>
  </SafeAreaView>;
}
