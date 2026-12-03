import { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, PageHeader, useBottomNavigationInset } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';
import { kitchenRequest, operationKey, todayKey } from '@/services/kitchen-api';
import { shiftDate } from '@/domain/nutrition-dashboard';
import { DataNotice, useKitchenData } from '@/screens/connected-ui';

type WaterRecord = { id: string; amountMl: number; drankAt: string };
type Preference = { targetMl: number | null; defaultAmountMl: number | null };
const queryRecords = 'query($from:String!,$to:String!){hydrationRecords(from:$from,to:$to){id amountMl drankAt}}';
const queryPreference = 'query{hydrationPreference{targetMl defaultAmountMl}}';

export default function Hydration() {
  const { language } = useLanguage(); const ar = language === 'ar'; const { colors } = useRemyTheme(); const bottom = useBottomNavigationInset();
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const [day, setDay] = useState(todayKey()); const [amount, setAmount] = useState(''); const [target, setTarget] = useState(''); const [defaultInput, setDefaultInput] = useState('');
  const [editing, setEditing] = useState<WaterRecord | null>(null); const [busy, setBusy] = useState(false); const [last, setLast] = useState<string | null>(null);
  const pending = useRef<{ key: string; amount: number; drankAt: string } | null>(null);
  const records = useKitchenData(() => kitchenRequest<{ hydrationRecords: WaterRecord[] }>(queryRecords, { from: day, to: day }), `hydration:${day}`);
  const preferences = useKitchenData(() => kitchenRequest<{ hydrationPreference: Preference }>(queryPreference), 'hydration-preference');
  const isToday = day === todayKey(); const total = records.data?.hydrationRecords.reduce((sum, entry) => sum + entry.amountMl, 0) ?? 0;
  const defaultAmount = preferences.data?.hydrationPreference.defaultAmountMl ?? 250;
  const add = async (value: number) => {
    if (busy || !isToday || !Number.isInteger(value) || value < 1 || value > 5000) return;
    setBusy(true); const attempt = pending.current?.amount === value ? pending.current : { key: operationKey(), amount: value, drankAt: new Date().toISOString() }; pending.current = attempt;
    try { const data = await kitchenRequest<{ logHydration: WaterRecord }>('mutation($input:LogHydrationInputType!){logHydration(input:$input){id amountMl drankAt}}', { input: { amountMl: value, drankAt: attempt.drankAt, idempotencyKey: attempt.key } }); setLast(data.logHydration.id); setAmount(''); pending.current = null; await records.reload(); } finally { setBusy(false); }
  };
  const saveEdit = async () => { if (!editing || !/^\d+$/.test(amount)) return; setBusy(true); try { await kitchenRequest('mutation($id:String!,$input:UpdateHydrationInputType!){updateHydration(id:$id,input:$input){id}}', { id: editing.id, input: { amountMl: Number(amount) } }); setEditing(null); setAmount(''); await records.reload(); } finally { setBusy(false); } };
  const remove = (entry: WaterRecord) => Alert.alert(t('Delete water entry?', 'حذف سجل الماء؟'), t('This removes only this hydration record.', 'سيتم حذف سجل الترطيب هذا فقط.'), [{ text: t('Cancel', 'إلغاء'), style: 'cancel' }, { text: t('Delete', 'حذف'), style: 'destructive', onPress: () => { void (async () => { setBusy(true); try { await kitchenRequest('mutation($id:String!){removeHydration(id:$id)}', { id: entry.id }); if (last === entry.id) setLast(null); await records.reload(); } finally { setBusy(false); } })(); } }]);
  const undo = async () => { if (!last) return; setBusy(true); try { await kitchenRequest('mutation($id:String!){removeHydration(id:$id)}', { id: last }); setLast(null); await records.reload(); } finally { setBusy(false); } };
  const savePreference = async () => { const value = target.trim() === '' ? null : Number(target); const serving = defaultInput.trim() === '' ? undefined : Number(defaultInput); if (value !== null && (!Number.isInteger(value) || value < 100 || value > 10000)) return; if (serving !== undefined && (!Number.isInteger(serving) || serving < 1 || serving > 5000)) return; setBusy(true); try { await kitchenRequest('mutation($input:SetHydrationPreferenceInputType!){setHydrationPreference(input:$input){targetMl defaultAmountMl}}', { input: { targetMl: value, ...(serving === undefined ? {} : { defaultAmountMl: serving }) } }); setTarget(''); setDefaultInput(''); await preferences.reload(); } finally { setBusy(false); } };
  const goal = preferences.data?.hydrationPreference.targetMl; const progress = goal ? Math.min(1, total / goal) : 0;
  return <View style={{ flex: 1, backgroundColor: colors.background }}><ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottom + spacing.xl, gap: spacing.lg }}>
    <PageHeader title={t('Hydration', 'الترطيب')} back={<Button variant="text" label={t('Back', 'رجوع')} onPress={() => router.back()} rtl={ar} />} />
    <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}><Button variant="secondary" label="‹" onPress={() => setDay(shiftDate(day, -1))} /><AppText variant="label">{new Date(`${day}T12:00`).toLocaleDateString(language, { weekday: 'short', month: 'short', day: 'numeric' })}</AppText><Button variant="secondary" disabled={!isToday} label="›" onPress={() => setDay(shiftDate(day, 1))} /></View>
    <DataNotice {...records} />
    <Card style={{ gap: spacing.md, backgroundColor: '#E5F3FA', borderColor: '#C9E5F2' }}><View accessibilityLabel={goal ? `${total} of ${goal} millilitres logged` : `${total} millilitres logged`} style={{ height: 150, borderRadius: 22, backgroundColor: '#75B9E833', justifyContent: 'flex-end', overflow: 'hidden' }}><View style={{ height: goal ? 130 * progress : Math.min(130, total / 20), backgroundColor: '#75B9E8', opacity: .72 }} /><AppText style={{ position: 'absolute', alignSelf: 'center', top: 42, fontSize: 28, fontWeight: '600' }}>{total} ml</AppText><AppText variant="caption" style={{ position: 'absolute', alignSelf: 'center', top: 80 }}>{goal ? `${Math.round(progress * 100)}% ${t('of target', 'من الهدف')}` : t('No target set', 'لم يتم تحديد هدف')}</AppText></View>
      {isToday ? <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: spacing.sm }}>{[150, defaultAmount, 500].filter((value, index, values) => values.indexOf(value) === index).map((value) => <Button key={value} label={`+${value} ml`} disabled={busy} onPress={() => void add(value)} />)}</View>
        <TextInput value={amount} onChangeText={setAmount} placeholder={t('Custom ml', 'كمية مخصصة')} keyboardType="number-pad" style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 12, color: colors.text }} />
        <Button variant="secondary" label={editing ? t('Save entry', 'حفظ السجل') : t('Add custom amount', 'أضف كمية مخصصة')} disabled={busy || !/^\d+$/.test(amount)} onPress={() => void (editing ? saveEdit() : add(Number(amount)))} />
        {editing ? <Button variant="text" label={t('Cancel edit', 'إلغاء التعديل')} onPress={() => { setEditing(null); setAmount(''); }} /> : null}
        {last ? <Button variant="text" label={t('Undo last addition', 'تراجع عن آخر إضافة')} disabled={busy} onPress={() => void undo()} /> : null}
      </View> : null}</Card>
    {isToday && <Card style={{ gap: spacing.sm }}><AppText variant="heading">{t('Daily target', 'الهدف اليومي')}</AppText><AppText variant="caption" muted>{t('Optional. Leave target blank to clear it.', 'الهدف اختياري. اتركه فارغًا لمسحه.')}</AppText><TextInput value={target} onChangeText={setTarget} placeholder={goal ? String(goal) : t('No target', 'بدون هدف')} keyboardType="number-pad" style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 12, color: colors.text }} /><AppText variant="caption" muted>{t('Default quick add (ml)', 'الكمية الافتراضية السريعة (مل)')}</AppText><TextInput value={defaultInput} onChangeText={setDefaultInput} placeholder={String(defaultAmount)} keyboardType="number-pad" style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 12, color: colors.text }} /><Button variant="secondary" label={t('Save hydration preferences', 'حفظ تفضيلات الترطيب')} disabled={busy} onPress={() => void savePreference()} /></Card>}
    <Card style={{ gap: spacing.sm }}><AppText variant="heading">{t('Water history', 'سجل الماء')}</AppText>{records.data?.hydrationRecords.length === 0 && <AppText muted>{t('No water logged for this day.', 'لا توجد سجلات ماء لهذا اليوم.')}</AppText>}{records.data?.hydrationRecords.map(entry => <View key={entry.id} style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.divider }}><Pressable accessibilityRole="button" onPress={() => { if (isToday) { setEditing(entry); setAmount(String(entry.amountMl)); } }}><AppText>{entry.amountMl} ml</AppText><AppText variant="caption" muted>{new Date(entry.drankAt).toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' })}{isToday ? ` · ${t('Edit', 'تعديل')}` : ''}</AppText></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={() => remove(entry)}><AppText style={{ color: colors.errorText }}>{t('Delete', 'حذف')}</AppText></Pressable></View>)}</Card>
  </ScrollView></View>;
}
