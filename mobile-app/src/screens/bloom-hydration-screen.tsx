import { useRef, useState } from 'react';
import { FormField } from '@/components/ui/form-field';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { WaterBottle } from '@/components/bloom/water-bottle';
import { WaterDrop } from '@/components/bloom/bloom-art';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';
import { useLanguage } from '@/providers/language-provider';
import { errorMessage, kitchenRequest, operationKey, todayKey } from '@/services/kitchen-api';
import { shiftDate } from '@/domain/nutrition-dashboard';
import { DataNotice, useKitchenData } from '@/screens/connected-ui';

type WaterRecord = { id: string; amountMl: number; drankAt: string };
type Preference = { targetMl: number | null; defaultAmountMl: number | null };
const queryRecords = 'query($from:String!,$to:String!){hydrationRecords(from:$from,to:$to){id amountMl drankAt}}';
const queryPreference = 'query{hydrationPreference{targetMl defaultAmountMl}}';

/**
 * Hydration: an illustrated bottle is the main picture, quick-add amounts are illustrated tiles, and the day's
 * entries form a timeline with edit and delete. Every request, idempotency key and validation rule is unchanged.
 */
/** Loads and changes the day's water. The view below only lays this out, so it can be rendered with any data. */
function useHydrationController() {
  const { language } = useLanguage(); const ar = language === 'ar'; const palette = useBloomPalette(); const dir = 'row' as const;
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const number = (value: number) => value.toLocaleString(language);
  const [day, setDay] = useState(todayKey()); const [amount, setAmount] = useState(''); const [target, setTarget] = useState(''); const [defaultInput, setDefaultInput] = useState('');
  const [editing, setEditing] = useState<WaterRecord | null>(null); const [busy, setBusy] = useState(false); const [last, setLast] = useState<string | null>(null); const [settingsOpen, setSettingsOpen] = useState(false);
  const pending = useRef<{ key: string; amount: number; drankAt: string } | null>(null);
  const records = useKitchenData(() => kitchenRequest<{ hydrationRecords: WaterRecord[] }>(queryRecords, { from: day, to: day }, false), `hydration:${day}`);
  const preferences = useKitchenData(() => kitchenRequest<{ hydrationPreference: Preference }>(queryPreference, undefined, false), 'hydration-preference');
  const isToday = day === todayKey(); const total = records.data?.hydrationRecords.reduce((sum, entry) => sum + entry.amountMl, 0) ?? 0;
  const defaultAmount = preferences.data?.hydrationPreference.defaultAmountMl ?? 250;
  const add = async (value: number) => {
    if (busy || !isToday || !Number.isInteger(value) || value < 1 || value > 5000) return;
    setBusy(true); const attempt = pending.current?.amount === value ? pending.current : { key: operationKey(), amount: value, drankAt: new Date().toISOString() }; pending.current = attempt;
    try { const data = await kitchenRequest<{ logHydration: WaterRecord }>('mutation($input:LogHydrationInputType!){logHydration(input:$input){id amountMl drankAt}}', { input: { amountMl: value, drankAt: attempt.drankAt, idempotencyKey: attempt.key } }, false); setLast(data.logHydration.id); setAmount(''); pending.current = null; await records.reload(); }
    catch (error) { Alert.alert(t('Could not add water', 'تعذر إضافة الماء'), errorMessage(error, language)); }
    finally { setBusy(false); }
  };
  const saveEdit = async () => { if (!editing || !/^\d+$/.test(amount)) return; setBusy(true); try { await kitchenRequest('mutation($id:String!,$input:UpdateHydrationInputType!){updateHydration(id:$id,input:$input){id}}', { id: editing.id, input: { amountMl: Number(amount) } }, false); setEditing(null); setAmount(''); await records.reload(); } catch(error){Alert.alert(t('Could not save', 'تعذّر الحفظ'),errorMessage(error,language));} finally { setBusy(false); } };
  const remove = (entry: WaterRecord) => Alert.alert(t('Delete water entry?', 'حذف سجل الماء؟'), t('This removes only this hydration record.', 'سيتم حذف سجل الترطيب هذا فقط.'), [{ text: t('Cancel', 'إلغاء'), style: 'cancel' }, { text: t('Delete', 'حذف'), style: 'destructive', onPress: () => { void (async () => { setBusy(true); try { await kitchenRequest('mutation($id:String!){removeHydration(id:$id)}', { id: entry.id }); if (last === entry.id) setLast(null); await records.reload(); } catch(error){Alert.alert(t('Could not save', 'تعذّر الحفظ'),errorMessage(error,language));} finally { setBusy(false); } })(); } }]);
  const undo = async () => { if (!last) return; setBusy(true); try { await kitchenRequest('mutation($id:String!){removeHydration(id:$id)}', { id: last }, false); setLast(null); await records.reload(); } catch(error){Alert.alert(t('Could not save', 'تعذّر الحفظ'),errorMessage(error,language));} finally { setBusy(false); } };
  const savePreference = async () => { const value = target.trim() === '' ? null : Number(target); const serving = defaultInput.trim() === '' ? undefined : Number(defaultInput); if (value !== null && (!Number.isInteger(value) || value < 100 || value > 10000)) return; if (serving !== undefined && (!Number.isInteger(serving) || serving < 1 || serving > 5000)) return; setBusy(true); try { await kitchenRequest('mutation($input:SetHydrationPreferenceInputType!){setHydrationPreference(input:$input){targetMl defaultAmountMl}}', { input: { targetMl: value, ...(serving === undefined ? {} : { defaultAmountMl: serving }) } }, false); setTarget(''); setDefaultInput(''); await preferences.reload(); } catch(error){Alert.alert(t('Could not save', 'تعذّر الحفظ'),errorMessage(error,language));} finally { setBusy(false); } };
  const goal = preferences.data?.hydrationPreference.targetMl ?? null;
  const fraction = goal ? Math.min(1, total / goal) : null;
  const tiles = [150, defaultAmount, 500].filter((value, index, values) => values.indexOf(value) === index);
  const entries = records.data?.hydrationRecords ?? [];
  const dayLabel = new Date(`${day}T12:00`).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'short' });

  return { ar, palette, dir, t, number, language, day, setDay, isToday, total, goal, fraction, defaultAmount, busy, amount, setAmount, editing, setEditing, last, entries, records, target, setTarget, defaultInput, setDefaultInput, settingsOpen, setSettingsOpen, tiles, dayLabel, add, undo, saveEdit, remove, savePreference };
}

export type HydrationVm = ReturnType<typeof useHydrationController>;

export function HydrationView({ vm }: { vm: HydrationVm }) {
  const { ar, palette, dir, t, number, language, day, setDay, isToday, total, goal, fraction, defaultAmount, busy, amount, setAmount, editing, setEditing, last, entries, records, target, setTarget, defaultInput, setDefaultInput, settingsOpen, setSettingsOpen, tiles, dayLabel, add, undo, saveEdit, remove, savePreference } = vm;
  return <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: palette.background }}>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16, direction: ar ? 'rtl' : 'ltr' }}>
      <View style={{ flexDirection: dir, alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Back', 'رجوع')} onPress={() => router.back()} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface }}>
          <Icon name="back" size={20} color={palette.text} rtl={ar} />
        </Pressable>
        <AppText accessibilityRole="header" style={{ fontSize: 22, lineHeight: 28, fontWeight: '600', color: palette.text }}>{t('Hydration', 'الترطيب')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      {/* Day navigation: the historical view is read-only except for editing; past days can't take new water. */}
      <View style={{ flexDirection: dir, alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Previous day', 'اليوم السابق')} onPress={() => setDay(shiftDate(day, -1))} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface }}>
          <Icon name="chevron" size={18} color={palette.text} rtl={!ar} />
        </Pressable>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <AppText variant="caption" muted>{isToday ? t('Today', 'اليوم') : t('Past day', 'يوم سابق')}</AppText>
          <AppText variant="label" style={{ color: palette.text }}>{dayLabel}</AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Next day', 'اليوم التالي')} disabled={isToday} onPress={() => setDay(shiftDate(day, 1))} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface, opacity: isToday ? 0.4 : 1 }}>
          <Icon name="chevron" size={18} color={palette.text} rtl={ar} />
        </Pressable>
      </View>
      <DataNotice {...records} />

      {/* Hero: the bottle, the amount and the honest target line. */}
      <View accessible accessibilityLabel={goal ? t(`${number(total)} of ${number(goal)} millilitres logged`, `${number(total)} من ${number(goal)} مل مسجّلة`) : t(`${number(total)} millilitres logged, no target set`, `${number(total)} مل مسجّلة، بدون هدف`)}
        style={{ borderRadius: BLOOM_RADIUS.card, backgroundColor: palette.waterSurface, padding: 20, flexDirection: dir, alignItems: 'center', gap: 18, boxShadow: palette.dark ? 'none' : '0 10px 28px rgba(117,185,232,0.22)' } as object}>
        <WaterBottle fraction={fraction ?? Math.min(1, total / 3000)} height={176} />
        <View style={{ flex: 1, minWidth: 0, gap: 6, alignItems: ar ? 'flex-end' : 'flex-start' }}>
          <AppText style={{ fontSize: 40, lineHeight: 46, fontWeight: '600', color: palette.text, fontVariant: ['tabular-nums'] }}>{number(total)}</AppText>
          <AppText variant="label" style={{ color: palette.water }}>{t('ml logged today', 'مل مسجّلة اليوم')}</AppText>
          {goal ? <View style={{ gap: 6, width: '100%' }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: palette.dark ? '#22365A' : '#FFFFFF', overflow: 'hidden' }}>
              <View style={{ width: `${Math.round((fraction ?? 0) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: palette.water }} />
            </View>
            <AppText variant="caption" muted>{t(`${Math.round((fraction ?? 0) * 100)}% of your ${number(goal)} ml target`, `${number(Math.round((fraction ?? 0) * 100))}٪ من هدفك ${number(goal)} مل`)}</AppText>
          </View> : <AppText variant="caption" muted>{t('The bottle shows logged volume on a 3 L display scale. No daily target is set.', 'تُظهر الزجاجة الحجم المسجل على مقياس عرض ٣ لترات. لا يوجد هدف يومي.')}</AppText>}
        </View>
      </View>

      {/* Quick-add: illustrated amount tiles, sized so bigger amounts look bigger. */}
      {isToday ? <View style={{ gap: 12 }}>
        <AppText variant="label" style={{ color: palette.text }}>{t('Quick add', 'إضافة سريعة')}</AppText>
        <View style={{ flexDirection: dir, gap: 10 }}>
          {tiles.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={t(`Add ${number(value)} millilitres`, `أضف ${number(value)} مل`)} disabled={busy} onPress={() => void add(value)}
            style={({ pressed }) => ({ flex: 1, minHeight: 92, borderRadius: BLOOM_RADIUS.tile, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline, opacity: busy ? 0.6 : pressed ? 0.85 : 1 })}>
            <WaterDrop size={value >= 500 ? 30 : value >= 250 ? 26 : 22} />
            <AppText style={{ fontSize: 16, fontWeight: '600', color: palette.text }}>+{number(value)} {ar ? 'مل' : 'ml'}</AppText>
          </Pressable>)}
        </View>
        <View style={{ flexDirection: dir, gap: 8, alignItems: 'center' }}>
          <View style={{flex:1}}><FormField label={t('Water (ml)', 'الماء (مل)')} value={amount} editable={!busy} onChangeText={setAmount} placeholder={t('Custom amount', 'كمية مخصصة')} keyboardType="number-pad" error={amount && !(Number(amount)>=1&&Number(amount)<=5000)?t('Enter 1–5,000 ml','أدخل من ١ إلى ٥٠٠٠ مل'):undefined}/></View>
          <Pressable accessibilityRole="button" disabled={busy || !/^\d+$/.test(amount)||Number(amount)<1||Number(amount)>5000} onPress={() => void (editing ? saveEdit() : add(Number(amount)))}
            style={{ minHeight: 48, paddingHorizontal: 16, borderRadius: BLOOM_RADIUS.control, alignItems: 'center', justifyContent: 'center', backgroundColor: !/^\d+$/.test(amount) ? palette.hairline : palette.cobalt }}>
            <AppText variant="label" style={{ color: !/^\d+$/.test(amount) ? palette.subtle : palette.onCobalt }}>{editing ? t('Save entry', 'حفظ السجل') : t('Add', 'إضافة')}</AppText>
          </Pressable>
        </View>
        {editing ? <Pressable accessibilityRole="button" onPress={() => { setEditing(null); setAmount(''); }} hitSlop={8}><AppText variant="label" style={{ color: palette.cobalt, textAlign: 'center' }}>{t('Cancel edit', 'إلغاء التعديل')}</AppText></Pressable> : null}
        {last ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => void undo()} hitSlop={8}><AppText variant="label" style={{ color: palette.cobalt, textAlign: 'center' }}>{t('Undo last addition', 'تراجع عن آخر إضافة')}</AppText></Pressable> : null}
      </View> : null}

      {/* History: a timeline of today's entries with edit and delete per record. */}
      <View style={{ gap: 12, backgroundColor: palette.surface, borderRadius: BLOOM_RADIUS.card, padding: 16 }}>
        <AppText variant="heading" style={{ color: palette.text }}>{t('Water history', 'سجل الماء')}</AppText>
        {records.data && entries.length === 0 ? <AppText muted>{t('No water logged for this day.', 'لا توجد سجلات ماء لهذا اليوم.')}</AppText> : null}
        {entries.map((entry, index) => <View key={entry.id} style={{ flexDirection: dir, alignItems: 'center', gap: 12, minHeight: 56 }}>
          <View style={{ width: 14, alignItems: 'center', alignSelf: 'stretch' }}>
            <View style={{ position: 'absolute', top: 0, bottom: index === entries.length - 1 ? '50%' : 0, width: 2, backgroundColor: palette.hairline }} />
            <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 'auto', marginBottom: 'auto', backgroundColor: palette.water }} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t(`${number(entry.amountMl)} ml at ${new Date(entry.drankAt).toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' })}${isToday ? ', edit' : ''}`, `${number(entry.amountMl)} مل`)}
            disabled={!isToday} onPress={() => { if (isToday) { setEditing(entry); setAmount(String(entry.amountMl)); } }} style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText style={{ color: palette.text, fontWeight: '500' }}>{number(entry.amountMl)} {ar ? 'مل' : 'ml'}</AppText>
            <AppText variant="caption" muted>{new Date(entry.drankAt).toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' })}{isToday ? ` · ${t('Tap to edit', 'اضغط للتعديل')}` : ''}</AppText>
          </Pressable>
          {isToday ? <View style={{ flexDirection: dir, gap: 4 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Edit this entry', 'تعديل هذا السجل')} disabled={busy} onPress={() => { setEditing(entry); setAmount(String(entry.amountMl)); }} hitSlop={6}
              style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surfaceSoft }}><Icon name="edit" size={18} color={palette.text} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Delete this entry', 'حذف هذا السجل')} disabled={busy} onPress={() => remove(entry)} hitSlop={6}
              style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surfaceSoft }}><Icon name="trash" size={18} color={BLOOM.pink} /></Pressable>
          </View> : <AppText variant="caption" muted>{t('Read only', 'للقراءة فقط')}</AppText>}
        </View>)}
      </View>

      {/* Preferences: optional target and default quick-add amount, both persisted on the server. */}
      {isToday ? <View style={{ gap: 10, backgroundColor: palette.surface, borderRadius: BLOOM_RADIUS.card, padding: 14 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: settingsOpen }} onPress={() => setSettingsOpen(open => !open)} style={{ minHeight: 44, flexDirection: dir, alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <View><AppText variant="label" style={{ color: palette.text }}>{t('Hydration settings', 'إعدادات الترطيب')}</AppText><AppText variant="caption" muted>{goal ? t(`${number(goal)} ml target`, `هدف ${number(goal)} مل`) : t('No daily target', 'لا يوجد هدف يومي')}</AppText></View>
          <Icon name="chevronDown" size={18} color={palette.muted} />
        </Pressable>
        {settingsOpen && <View style={{ gap: 12, paddingTop: 4 }}>
        <AppText variant="heading" style={{ color: palette.text }}>{t('Daily target', 'الهدف اليومي')}</AppText>
        <AppText variant="caption" muted>{t('Optional. Leave the target blank to clear it.', 'الهدف اختياري. اتركه فارغاً لمسحه.')}</AppText>
        <FormField label={t('Daily target (ml)', 'الهدف اليومي (مل)')} value={target} onChangeText={setTarget} editable={!busy} placeholder={goal ? String(goal) : t('No target', 'بدون هدف')} keyboardType="number-pad" error={target&&!(Number(target)>=100&&Number(target)<=10000)?t('Enter 100–10,000 ml','أدخل من ١٠٠ إلى ١٠٠٠٠ مل'):undefined}/>
        <FormField label={t('Default quick add (ml)', 'الكمية الافتراضية السريعة (مل)')} value={defaultInput} editable={!busy} onChangeText={setDefaultInput} placeholder={String(defaultAmount)} keyboardType="number-pad" error={defaultInput&&!(Number(defaultInput)>=1&&Number(defaultInput)<=5000)?t('Enter 1–5,000 ml','أدخل من ١ إلى ٥٠٠٠ مل'):undefined}/>
        <Pressable accessibilityRole="button" disabled={busy||!!target&&!(Number(target)>=100&&Number(target)<=10000)||!!defaultInput&&!(Number(defaultInput)>=1&&Number(defaultInput)<=5000)} onPress={() => void savePreference()} style={{ minHeight: 48, borderRadius: BLOOM_RADIUS.control, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surfaceSoft }}>
          <AppText variant="label" style={{ color: palette.text }}>{t('Save hydration preferences', 'حفظ تفضيلات الترطيب')}</AppText>
        </Pressable></View>}
      </View> : null}
    </ScrollView>
  </SafeAreaView>;
}

export default function BloomHydrationScreen() {
  return <HydrationView vm={useHydrationController()} />;
}
