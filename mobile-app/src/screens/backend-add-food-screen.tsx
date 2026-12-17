import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppText, EmptyState, Screen, SearchField, uiStyles } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { AppHeader, FilterChip, FoodThumb, NoteLine, SectionLabel, SelectionTiles, SigButton, SigText, SurfaceCard } from '@/components/ui/signature';
import { FormField } from '@/components/ui/form-field';
import { storageOptions, unitOptions } from '@/domain/inventory';
import { useAuth } from '@/providers/auth-provider';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { useLanguage } from '@/providers/language-provider';
import { backendAddFoodMessages } from '@/i18n/backend-add-food';
import { backendKitchenMessages } from '@/i18n/backend-kitchen';
import { foodEntryMessages } from '@/i18n/food-entry';
import { homeUnitLabels } from '@/i18n/home';
import { inventoryMessages } from '@/i18n/inventory';
import { getAuth } from '@/services/auth';
import { BackendAddFoodStore, catalogChoiceName, type StorageSuggester } from '@/services/backend-add-food';
import { matchReceiptItems } from '@/services/receipt-api';
import type { BackendStorageLocation } from '@/domain/backend-inventory';
import { isSignedOutError } from '@/services/auth-validation';
import { feedback } from '@/services/feedback';
import { useRemyTheme } from '@/theme/provider';
import { shiftDay, todayKey } from '@/services/kitchen-api';

export default function BackendAddFoodScreen() {
  const { user, busy, ready } = useAuth();
  const { language } = useLanguage();
  const t = backendKitchenMessages[language];
  if (!ready || busy) return <Screen rtl={language === 'ar'}><AppText>{t.loading}</AppText></Screen>;
  if (!user) return <Screen rtl={language === 'ar'}><EmptyState title={t.signInTitle} description={t.signInBody} action={t.signIn} onPress={() => router.push('/login')} /></Screen>;
  // A different identity gets a fresh draft and can never retry the previous user's operation.
  return <BackendAddFoodForm key={`${user.id}:${getAuth().getIdentityRevision()}`} />;
}

function BackendAddFoodForm() {
  const { language } = useLanguage();
  const t = backendAddFoodMessages[language], f = foodEntryMessages[language];
  const { retry, showAdded } = useBackendKitchen();
  const { storage } = useLocalSearchParams<{ storage?: string }>();
  const [store] = useState(() => {
    const form = new BackendAddFoodStore(getAuth(), AsyncStorage, undefined, suggestStorage);
    const location = storageOptions.find(option => option.id === storage);
    if (location) form.change('storage', location.id);
    return form;
  });
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { draft, errors } = state;
  const [finishing, setFinishing] = useState(false);
  const [completionError, setCompletionError] = useState(false);
  const saving = state.saving || finishing;
  const savingRef = useRef(false);
  useEffect(() => { store.activate(); return () => store.dispose(); }, [store]);
  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setCompletionError(false);
    try {
      if (!await store.submit()) return;
      setFinishing(true);
      await retry();
      store.assertIdentity();
      feedback.success();
      showAdded();
      router.replace('/kitchen');
    } catch { setCompletionError(true); }
    finally { savingRef.current = false; setFinishing(false); }
  };
  const error = state.error as { codes?: string[] } | null;
  const message = isSignedOutError(error) ? t.signedOut : error?.codes?.includes('EMAIL_NOT_VERIFIED') ? t.verify
    : error?.codes?.includes('FORBIDDEN') ? t.forbidden : t.saveError;
  const rtl = language === 'ar';
  const changeQuantity = (delta: number) => {
    const current = Number(draft.quantity.replace(',', '.'));
    store.change('quantity', String(Math.max(0, Number.isFinite(current) ? current + delta : delta)));
  };
  const { colors } = useRemyTheme();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [dateField, setDateField] = useState<'purchaseDate' | 'expiryDay' | null>(null);
  const tr = (en: string, ar: string) => rtl ? ar : en;
  const storageIcons: Record<string, IconName> = { refrigerator: 'fridge', freezer: 'freezer', pantry: 'pantry', counter: 'counter' };
  const step = (delta: number, label: string, hint: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={hint} disabled={saving} onPress={() => changeQuantity(delta)} style={({ pressed }) => ({ width: 50, minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: pressed ? colors.pressedSurface : 'transparent' })}>
      <SigText role="title" color={colors.brand} style={{ fontWeight: '400' }}>{label}</SigText>
    </Pressable>
  );
  const dateRow = (field: 'purchaseDate' | 'expiryDay', icon: IconName, label: string, divider: boolean) => (
    <View>
      {divider && <View style={{ height: 1, backgroundColor: colors.line, marginStart: 48 }} />}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: dateField === field, disabled: saving }} disabled={saving} onPress={() => setDateField(dateField === field ? null : field)}
        style={({ pressed }) => ({ minHeight: 54, paddingHorizontal: 16, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? colors.pressedSurface : 'transparent' })}>
        <Icon name={icon} size={20} color={colors.textSecondary} />
        <SigText role="body" style={{ flex: 1 }}>{label}</SigText>
        <SigText role="body" color={draft[field] ? colors.text : colors.textTertiary} style={{ direction: 'ltr' }}>{draft[field] || tr('Not set', 'غير محدد')}</SigText>
        <Icon name={dateField === field ? 'chevronDown' : 'chevron'} size={18} strokeWidth={1.9} color={colors.textTertiary} />
      </Pressable>
      {dateField === field && <View style={{ gap: 10, paddingHorizontal: 16, paddingBottom: 14 }}>
        <FormField label={label} value={draft[field]} hint={field === 'purchaseDate' ? t.purchaseHint : t.datesHint} editable={!saving} inputDirection="ltr" placeholder="YYYY-MM-DD" autoCorrect={false} onChangeText={value => store.change(field, value)} />
        <View style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[-1, 1].map(delta => <SigButton key={delta} kind="outline" style={{ flexGrow: 1 }} label={delta < 0 ? tr('Previous day', 'اليوم السابق') : tr('Next day', 'اليوم التالي')} disabled={saving} onPress={() => {
            const value = draft[field];
            const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(value + 'T12:00:00').getTime());
            store.change(field, shiftDay(valid ? value : todayKey(), delta));
          }} />)}
        </View>
        <View style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8 }}>
          <SigButton kind="tonal" style={{ flex: 1 }} label={tr('Today', 'اليوم')} disabled={saving} onPress={() => { store.change(field, todayKey()); setDateField(null); }} />
          <SigButton kind="text" style={{ flex: 1 }} label={tr('Clear date', 'مسح التاريخ')} disabled={saving} onPress={() => { store.change(field, ''); setDateField(null); }} />
        </View>
      </View>}
    </View>
  );
  const footer = <View style={{ gap: 8 }}>
    {state.error !== null && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{message}</AppText>}
    {completionError && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{backendKitchenMessages[language].error}</AppText>}
    <SigButton icon="check" label={saving ? f.saving : tr('Add to Kitchen', 'أضف إلى المطبخ')} busy={saving} onPress={() => { void save(); }} />
  </View>;
  return <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.canvas }}>
    <Screen rtl={rtl} contentGap={18} footer={footer}>
      <AppHeader variant="detail" title={rtl ? 'أضف مكوّنًا' : 'Add ingredient'} backLabel={f.back} onBack={() => router.canGoBack() ? router.back() : router.replace('/kitchen')} />
      {draft.food ? <SurfaceCard style={{ padding: 12, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <FoodThumb name={draft.food.name} size={52} radius={12} />
        <SigText role="bodyStrong" style={{ flex: 1, fontSize: 18, lineHeight: 24 }}>{catalogChoiceName(draft.food, language)}</SigText>
        <SigButton kind="text" label={tr('Change', 'تغيير')} disabled={saving} onPress={() => store.change('search', '')} />
      </SurfaceCard> : <>
        <SearchField value={draft.search} autoFocus={focus === '1'} onChangeText={value => { if (!saving) store.change('search', value); }} placeholder={t.search} />
        {errors.food && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{t.choose}</AppText>}
        {state.searchStatus === 'loading' && <SigText role="supporting" color={colors.textSecondary}>{t.searching}</SigText>}
        {state.searchStatus === 'ready' && state.results.length === 0 && <SigText role="supporting" color={colors.textSecondary}>{t.noMatch}</SigText>}
        {state.searchStatus === 'error' && <View style={{ gap: 8 }}><AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{t.searchError}</AppText><SigButton kind="tonal" icon="retry" label={backendKitchenMessages[language].retry} disabled={saving} onPress={() => { void store.search(); }} /></View>}
        {state.results.length > 0 && <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>{state.results.map((food, index) => <View key={food.id}>
          {index > 0 && <View style={{ height: 1, backgroundColor: colors.line, marginStart: 66 }} />}
          <Pressable accessibilityRole="button" disabled={saving} onPress={() => store.select(food)} style={({ pressed }) => ({ minHeight: 58, paddingHorizontal: 12, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? colors.pressedSurface : 'transparent' })}>
            <FoodThumb name={food.name} size={40} />
            <SigText role="body" style={{ flex: 1 }}>{catalogChoiceName(food, language)}</SigText>
          </Pressable></View>)}</SurfaceCard>}
        {state.cursor && <SigButton kind="text" label={t.more} disabled={saving || state.searchStatus === 'loading'} onPress={() => { void store.search(true); }} />}
      </>}

      <View style={{ gap: 8 }}>
        <SectionLabel>{f.quantity}</SectionLabel>
        <View style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap:'wrap', gap: 10 }}>
          <View style={{ flexGrow:1,justifyContent:'space-between',direction: 'ltr', flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputSurface, borderRadius: 14, borderWidth: errors.quantity ? 1.5 : 0, borderColor: colors.errorText }}>
            {step(-1, '−', rtl ? 'إنقاص الكمية' : 'Decrease quantity')}
            <TextInput accessibilityLabel={f.quantity} value={draft.quantity} placeholder="0" placeholderTextColor={colors.placeholder} editable={!saving} keyboardType="decimal-pad" onChangeText={value => store.change('quantity', value)} style={{ minWidth: 64, maxWidth: 110, minHeight: 54, includeFontPadding: true, direction: 'ltr', textAlign: 'center', color: colors.text, fontSize: 20, fontWeight: '600' }} />
            {step(1, '+', rtl ? 'زيادة الكمية' : 'Increase quantity')}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={f.unit + ': ' + (draft.unit ? homeUnitLabels[language][draft.unit] : f.chooseUnit)} accessibilityState={{ expanded: unitsOpen, disabled: saving }} disabled={saving} onPress={() => setUnitsOpen(open => !open)}
            style={{ flexGrow: 1, flexBasis: 152, minHeight: 54, borderRadius: 14, paddingHorizontal: 14, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.inputSurface, borderWidth: errors.unit ? 1.5 : 0, borderColor: colors.errorText }}>
            <SigText role="bodyStrong" style={{ flex: 1, fontWeight: '500' }} color={draft.unit ? colors.text : colors.textTertiary}>{draft.unit ? homeUnitLabels[language][draft.unit] : f.chooseUnit}</SigText>
            <Icon name="chevronDown" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        {errors.quantity && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{t.quantity}</AppText>}
        {errors.unit && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{t.required}</AppText>}
        {unitsOpen && <View style={[uiStyles.wrap, { direction: rtl ? 'rtl' : 'ltr' }]}>{unitOptions.filter(unit => unit.id !== 'packs').map(unit =>
          <FilterChip key={unit.id} label={homeUnitLabels[language][unit.id]} selected={draft.unit === unit.id} disabled={saving} onPress={() => { store.change('unit', unit.id); setUnitsOpen(false); }} />
        )}</View>}
      </View>

      <View style={{ gap: 8 }}>
        <SectionLabel>{tr('Keep in', 'مكان الحفظ')}</SectionLabel>
        <SelectionTiles label={f.storage} value={draft.storage} disabled={saving} onChange={id => store.change('storage', id)}
          options={storageOptions.map(option => ({ key: option.id, label: option.id==='refrigerator' && !rtl ? 'Fridge' : inventoryMessages[language][option.id], icon: storageIcons[option.id] }))} />
        {errors.storage && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{t.required}</AppText>}
        {state.storageSource === 'suggested' && <NoteLine>{rtl ? 'مقترح من إرشادات التخزين في ريمي. غيّره إن كنت تحفظه في مكان آخر.' : "Suggested from Remi's storage guidance. Change it if you keep it somewhere else."}</NoteLine>}
      </View>

      <View style={{ gap: 8 }}>
        <SectionLabel>{tr('Optional details', 'تفاصيل اختيارية')}</SectionLabel>
        <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
          {dateRow('purchaseDate', 'calendar', f.purchase, false)}
          {dateRow('expiryDay', 'clock', f.expiration, true)}
        </SurfaceCard>
        {errors.purchaseDate && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{f.purchase} · {t.date}</AppText>}
        {errors.expiryDay && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{f.expiration} · {errors.expiryDay === 'dateOrder' ? t.dateOrder : t.date}</AppText>}
        <SigText role="meta" color={colors.textTertiary}>{tr('Leave the expiry empty if you’re not sure. Remi never turns an estimate into a real expiry date.', 'اترك تاريخ الانتهاء فارغًا إن لم تكن متأكدًا. ريمي لا يحوّل التقدير إلى تاريخ انتهاء حقيقي.')}</SigText>
      </View>
    </Screen>
  </SafeAreaView>;
}

/** Catalogue guidance (shelf-life data, then food category) from the existing matcher, only for the exact selected food. */
const suggestStorage: StorageSuggester = async food => {
  if (food.suggestedStorage !== undefined) return food.suggestedStorage;
  const [match] = await matchReceiptItems([food.name]);
  const option = [match?.food, ...(match?.alternatives ?? [])].find(candidate => candidate?.foodId === food.id);
  return (option?.storageLocation as BackendStorageLocation | undefined) ?? null;
};
