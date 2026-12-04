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

const units: Unit[] = ['GRAM', 'KILOGRAM', 'MILLILITER', 'LITER', 'PIECE', 'CUP', 'TABLESPOON', 'TEASPOON'];
const unitText: Record<Unit, string> = { GRAM: 'g', KILOGRAM: 'kg', MILLILITER: 'ml', LITER: 'L', PIECE: 'pcs', CUP: 'cups', TABLESPOON: 'tbsp', TEASPOON: 'tsp' };
const meals = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'OTHER'] as const;

/** Consumption-only catalogue flow. This deliberately calls logMeal and never inventory mutations. */
export default function FoodLogScreen({ manual = false }: { manual?: boolean }) {
  const { language } = useLanguage(); const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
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
  const search = async () => { if (!query.trim()) return; setBusy(true); setError(''); try { setResults(await searchFoods(query.trim())); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const choose = (food: CatalogFood) => { setSelected(food); setUnit(food.defaultUnit); setResults([]); setError(''); };
  const valid = /^\d+(?:[.,]\d{1,3})?$/.test(amount) && Number(amount.replace(',', '.')) > 0 && !!selected;
  const save = async () => {
    if (!selected || !valid || saving.current) return;
    const parsed = new Date(date); if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now() + 60_000) { setError(t('Choose a valid past or current date and time.', 'اختر تاريخاً ووقتاً صحيحين في الماضي أو الحاضر.')); return; }
    const draft = { mealType: meal, eatenAt: parsed.toISOString(), origin: 'UNKNOWN', name: selected.name, items: [{ foodId: selected.id, amount: amount.replace(',', '.'), unit }] };
    if (!pending.current || JSON.stringify(draft) !== JSON.stringify(Object.fromEntries(Object.entries(pending.current).filter(([field]) => field !== 'idempotencyKey')))) {
      pending.current = { ...draft, idempotencyKey: operationKey() };
    }
    saving.current = true;
    setBusy(true); setError('');
    try { await submitFoodLog(pending.current); setDone(true); }
    catch (e) { setError(errorMessage(e)); } finally { saving.current = false; setBusy(false); }
  };
  if (done) return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#F8F6EE' }}><Screen rtl={ar} contentGap={18}><View style={{ alignItems: 'center', gap: 14, paddingTop: 36 }}><AddStudioArt kind="ingredient" size={120} /><AppText style={{ fontSize: 24, fontWeight: '700', color: '#17233F' }}>{t('Food logged', 'تم تسجيل الطعام')}</AppText><AppText style={{ textAlign: 'center', color: '#34415D' }}>{t('Your nutrition record was updated. Nothing was added to Kitchen.', 'تم تحديث سجل التغذية. لم يُضف أي شيء إلى المطبخ.')}</AppText><Button label={t('View Food Diary', 'عرض سجل الطعام')} onPress={() => router.replace('/food-diary')} /><Button label={t('Log another food', 'تسجيل طعام آخر')} variant="secondary" onPress={() => { pending.current = null; setDone(false); setSelected(null); setQuery(''); setAmount('1'); }} /></View></Screen></SafeAreaView>;
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#F8F6EE' }}><Screen rtl={ar} contentGap={16}>
    <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}><AppText style={{ fontSize: 25, fontWeight: '700', color: '#17233F' }}>{manual ? t('Manual food log', 'تسجيل طعام يدوي') : t('Log food', 'سجل طعاماً')}</AppText><Button label={t('Close', 'إغلاق')} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/nutrition')} /></View>
    <View style={{ borderRadius: 22, padding: 16, backgroundColor: '#DFF2D9', flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><AppText style={{ fontSize: 18, fontWeight: '700', color: '#17233F' }}>{t('Add what you ate', 'أضف ما أكلته')}</AppText><AppText style={{ color: '#34415D', fontSize: 13 }}>{t('This is a nutrition entry only. Kitchen inventory is unchanged.', 'هذا إدخال للتغذية فقط. مخزون المطبخ لا يتغير.')}</AppText></View><AddStudioArt kind={manual ? 'voice' : 'ingredient'} size={74} /></View>
    <FormField label={t('Search the food catalogue', 'ابحث في قائمة الأطعمة')} value={query} onChangeText={setQuery} onSubmitEditing={() => { void search(); }} placeholder={t('e.g. tomato, milk', 'مثل طماطم أو حليب')} />
    <Button label={busy ? t('Searching…', 'جارٍ البحث…') : t('Search food', 'ابحث عن طعام')} disabled={busy || !query.trim()} onPress={() => { void search(); }} />
    {results.map(food => <Pressable key={food.id} accessibilityRole="button" onPress={() => choose(food)} style={{ minHeight: 56, borderRadius: 16, padding: 12, backgroundColor: '#FFFFFF', justifyContent: 'center', borderWidth: 1, borderColor: '#E5E2D6' }}><AppText style={{ fontWeight: '700', color: '#17233F' }}>{food.name}</AppText><AppText variant="caption" muted>{unitText[food.defaultUnit]}</AppText></Pressable>)}
    {selected && <View style={{ gap: 12, borderRadius: 20, padding: 14, backgroundColor: '#FFFFFF' }}><AppText style={{ fontSize: 18, fontWeight: '700' }}>{selected.name}</AppText><View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 10 }}><View style={{ flex: 1 }}><FormField label={t('Quantity', 'الكمية')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" /></View><View style={{ flex: 1, gap: 6 }}><AppText variant="label">{t('Unit', 'الوحدة')}</AppText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{units.map(value => <Chip key={value} label={unitText[value]} selected={unit === value} onPress={() => setUnit(value)} />)}</View></View></View><AppText variant="label">{t('Meal', 'الوجبة')}</AppText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{meals.map(value => <Chip key={value} label={value[0] + value.slice(1).toLowerCase()} selected={meal === value} onPress={() => setMeal(value)} />)}</View><FormField label={t('When did you eat it?', 'متى أكلته؟')} value={date} onChangeText={setDate} placeholder="YYYY-MM-DDTHH:MM" inputDirection="ltr" /></View>}
    {error !== '' && <AppText accessibilityRole="alert" style={{ color: '#B42318' }}>{error}</AppText>}
    <Button label={busy ? t('Saving…', 'جارٍ الحفظ…') : t('Log food', 'سجل الطعام')} disabled={busy || !valid} onPress={() => { void save(); }} />
  </Screen></SafeAreaView>;
}
