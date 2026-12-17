import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Chip, Screen } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { AddStudioArt } from '@/components/add-studio/add-studio-art';
import { useLanguage } from '@/providers/language-provider';
import { errorMessage, operationKey, searchFoods, type CatalogFood, type Unit } from '@/services/kitchen-api';
import { submitFoodLog } from '@/services/food-log';
import { localizedUnit } from '@/i18n/catalog-labels';
import { useRemyTheme } from '@/theme/provider';

const units: Unit[] = ['GRAM', 'KILOGRAM', 'MILLILITER', 'LITER', 'PIECE', 'CUP', 'TABLESPOON', 'TEASPOON'];
const meals = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'OTHER'] as const;

// Kitchen measures match the backend's version 1 conversion constants.
const volumeMl = { MILLILITER: 1, LITER: 1000, CUP: 240, TABLESPOON: 15, TEASPOON: 5 };

function portionGrams(food: CatalogFood, quantity: string, unit: Unit): number | null {
  const factor = unit === 'GRAM' ? 1 : unit === 'KILOGRAM' ? 1000
    : unit === 'PIECE' ? Number(food.gramsPerPiece)
      : volumeMl[unit] * Number(food.densityGPerMl);
  const grams = Number(quantity) * factor;
  if (!Number.isFinite(grams) || grams <= 0) return null;
  const rounded = Math.round(Math.round(grams * 1000) / 10) / 100;
  return rounded > 0 ? rounded : null;
}

/** Consumption-only catalogue flow. This deliberately calls logMeal and never inventory mutations. */
export default function FoodLogScreen({ manual = false }: { manual?: boolean }) {
  const { language } = useLanguage(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const { colors } = useRemyTheme();
  const displayName = (food: CatalogFood) => {
    const names = food.aliases?.filter(alias => /^ar(?:[-_]|$)/i.test(alias.languageCode) && alias.alias.trim());
    return (ar && (names?.find(alias => alias.isPrimary) ?? names?.[0])?.alias) || food.name;
  };
  const [reviewEntry, setReviewEntry] = useState<Parameters<typeof submitFoodLog>[0] | null>(null);
  const [searched, setSearched] = useState(false);
  const mealLabel = (value: typeof meals[number]) => ar
    ? ['الفطور', 'الغداء', 'العشاء', 'وجبة خفيفة', 'أخرى'][meals.indexOf(value)]
    : value[0] + value.slice(1).toLowerCase();
  const [query, setQuery] = useState(''); const [results, setResults] = useState<CatalogFood[]>([]);
  const [selected, setSelected] = useState<CatalogFood | null>(null); const [amount, setAmount] = useState('1'); const [unit, setUnit] = useState<Unit>('GRAM');
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const [meal, setMeal] = useState<typeof meals[number]>(() => meals.find(value => value === params.meal) ?? 'OTHER');
  const [date, setDate] = useState(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    return params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date + local.slice(10) : local;
  });
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [done, setDone] = useState(false); const pending = useRef<Parameters<typeof submitFoodLog>[0] | null>(null);
  const saving = useRef(false);
  const search = async () => { if (!query.trim()) return; setBusy(true); setError(''); try { setResults(await searchFoods(query.trim())); setSearched(true); } catch (e) { setError(errorMessage(e, language)); } finally { setBusy(false); } };
  const choose = (food: CatalogFood) => { setSelected(food); setUnit(food.defaultUnit); setResults([]); setError(''); };
  const valid = /^\d+(?:[.,]\d{1,3})?$/.test(amount) && Number(amount.replace(',', '.')) > 0 && !!selected;
  const prepareReview = () => {
    if (!selected || !valid || saving.current) return;
    const parsed = new Date(date); if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now() + 60_000) { setError(t('Choose a valid past or current date and time.', 'اختر تاريخاً ووقتاً صحيحين في الماضي أو الحاضر.')); return; }
    const draft = { mealType: meal, eatenAt: parsed.toISOString(), origin: 'UNKNOWN', name: selected.name, items: [{ foodId: selected.id, amount: amount.replace(',', '.'), unit }] };
    if (!pending.current || JSON.stringify(draft) !== JSON.stringify(Object.fromEntries(Object.entries(pending.current).filter(([field]) => field !== 'idempotencyKey')))) {
      pending.current = { ...draft, idempotencyKey: operationKey() };
    }
    setError('');
    setReviewEntry(pending.current);
  };
  const save = async () => {
    if (!pending.current || saving.current) return;
    saving.current = true;
    setBusy(true); setError('');
    try { await submitFoodLog(pending.current); setDone(true); }
    catch (e) { setError(errorMessage(e, language)); } finally { saving.current = false; setBusy(false); }
  };
  if (done) return <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={ar} contentGap={18}><View style={{ alignItems: 'center', gap: 14, paddingTop: 36 }}><AddStudioArt kind="ingredient" size={120} /><AppText style={{ fontSize: 24, fontWeight: '700', color: colors.text }}>{t('Food logged', 'تم تسجيل الطعام')}</AppText><AppText style={{ textAlign: 'center', color: colors.textSecondary }}>{t('Your nutrition record was updated. Nothing was added to Kitchen.', 'تم تحديث سجل التغذية. لم يُضف أي شيء إلى المطبخ.')}</AppText><Button label={t('View Food Diary', 'عرض سجل الطعام')} onPress={() => router.replace('/food-diary')} /><Button label={t('Log another food', 'تسجيل طعام آخر')} variant="secondary" onPress={() => { pending.current = null; setReviewEntry(null); setSearched(false); setDone(false); setSelected(null); setQuery(''); setAmount('1'); }} /></View></Screen></SafeAreaView>;
  if (reviewEntry) {
    const entry = reviewEntry;
    const nutrition = selected?.nutrition;
    const grams = selected ? portionGrams(selected, entry.items[0].amount, unit) : null;
    return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen rtl={ar} contentGap={16}>
        <AppText variant="heading" accessibilityRole="header">{t('Review meal', 'راجع الوجبة')}</AppText>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <AddStudioArt kind="ingredient" size={88} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="heading">{selected ? displayName(selected) : entry.name}</AppText>
            <AppText>{entry.items[0].amount} {localizedUnit(unit, language)} · {mealLabel(meal)}</AppText>
            <AppText muted>{new Date(entry.eatenAt).toLocaleString(language)}</AppText>
          </View>
        </View>
        {nutrition && grams !== null ? <View style={{ gap: 8 }}>
          <AppText variant="label">{t('Estimated nutrition for this portion', 'القيم الغذائية التقديرية لهذه الحصة')}</AppText>
          {([
            [t('Energy (kcal)', 'الطاقة (سعرة)'), nutrition.caloriesPer100g],
            [t('Protein (g)', 'البروتين (غ)'), nutrition.proteinG],
            [t('Carbohydrates (g)', 'الكربوهيدرات (غ)'), nutrition.carbsG],
            [t('Fat (g)', 'الدهون (غ)'), nutrition.fatG],
          ] as const).map(([label, value]) => <View key={label} style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><AppText>{label}</AppText><AppText>{(Number(value) * grams / 100).toLocaleString(language, { maximumFractionDigits: 2 })}</AppText></View>)}
        </View> : <AppText muted>{grams === null
          ? t('Choose a larger portion or a unit with a known weight, such as grams.', 'اختر حصة أكبر أو وحدة ذات وزن معروف مثل الغرام.')
          : t('Nutrition information is unavailable for this food.', 'القيم الغذائية غير متاحة لهذا الطعام.')}</AppText>}
        {error !== '' && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{error}</AppText>}
        <Button label={busy ? t('Saving…', 'جارٍ الحفظ…') : t('Confirm food log', 'أكد تسجيل الطعام')} disabled={busy || grams === null} onPress={() => { void save(); }} />
        <Button label={t('Edit serving', 'عدّل الحصة')} variant="secondary" disabled={busy} onPress={() => { setReviewEntry(null); setError(''); }} />
      </Screen>
    </SafeAreaView>;
  }
  return <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={ar} contentGap={16}>
    <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><AppText style={{ flex: 1, fontSize: 22, fontWeight: '700', color: colors.text }}>{manual ? t('Manual food log', 'تسجيل طعام يدوي') : t('Log food', 'سجل طعاماً')}</AppText><Button label={t('Close', 'إغلاق')} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/nutrition')} /></View>
    <View style={{ borderRadius: 22, padding: 16, backgroundColor: colors.marketIntro, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><AppText style={{ fontSize: 18, fontWeight: '700', color: colors.text }}>{t('Add what you ate', 'أضف ما أكلته')}</AppText><AppText style={{ color: colors.textSecondary, fontSize: 13 }}>{t('This is a nutrition entry only. Kitchen inventory is unchanged.', 'هذا إدخال للتغذية فقط. مخزون المطبخ لا يتغير.')}</AppText></View><AddStudioArt kind={manual ? 'voice' : 'ingredient'} size={74} /></View>
    <FormField label={t('Search the food catalogue', 'ابحث في قائمة الأطعمة')} value={query} onChangeText={value => { setQuery(value); setSelected(null); setSearched(false); setResults([]); }} onSubmitEditing={() => { void search(); }} placeholder={t('e.g. tomato, milk', 'مثل طماطم أو حليب')} />
    <Button label={busy ? t('Searching…', 'جارٍ البحث…') : t('Search food', 'ابحث عن طعام')} disabled={busy || !query.trim()} onPress={() => { void search(); }} />
    {searched && !busy && !selected && results.length === 0 && <AppText accessibilityLiveRegion="polite">{t('No foods found. Try another name.', 'لم نجد أطعمة مطابقة. جرّب اسماً آخر.')}</AppText>}
    {results.map(food => <Pressable key={food.id} accessibilityRole="button" onPress={() => choose(food)} style={{ minHeight: 56, borderRadius: 16, padding: 12, backgroundColor: colors.surface, justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}><AppText style={{ fontWeight: '700', color: colors.text }}>{displayName(food)}</AppText><AppText variant="caption" muted>{localizedUnit(food.defaultUnit, language)}</AppText></Pressable>)}
    {selected && <View style={{ gap: 12, borderRadius: 20, padding: 14, backgroundColor: colors.surface }}><AppText style={{ fontSize: 18, fontWeight: '700' }}>{displayName(selected)}</AppText><View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><FormField label={t('Quantity', 'الكمية')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" /></View><View style={{ flex: 1, gap: 6 }}><AppText variant="label">{t('Unit', 'الوحدة')}</AppText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{units.map(value => <Chip key={value} label={localizedUnit(value, language)} selected={unit === value} onPress={() => setUnit(value)} />)}</View></View></View><AppText variant="label">{t('Meal', 'الوجبة')}</AppText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{meals.map(value => <Chip key={value} label={mealLabel(value)} selected={meal === value} onPress={() => setMeal(value)} />)}</View><FormField label={t('When did you eat it?', 'متى أكلته؟')} value={date} onChangeText={setDate} placeholder="YYYY-MM-DDTHH:MM" inputDirection="ltr" /></View>}
    {error !== '' && <AppText accessibilityRole="alert" style={{ color: '#B42318' }}>{error}</AppText>}
    <Button label={t('Review meal', 'راجع الوجبة')} disabled={busy || !valid} onPress={() => prepareReview()} />
  </Screen></SafeAreaView>;
}
