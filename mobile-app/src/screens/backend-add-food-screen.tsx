import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActionRow, AppText, Button, Chip, EmptyState, Screen, SearchField, uiStyles } from '@/components/ui/core';
import { FieldGroup, FormField } from '@/components/ui/form-field';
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
import { StudioHeader } from '@/components/add-studio/add-studio-ui';
import { useRemyTheme } from '@/theme/provider';
import { useBloomPalette } from '@/components/bloom/bloom-theme';
import { shiftDay, todayKey } from '@/services/kitchen-api';
import { AddStudioArt } from '@/components/add-studio/add-studio-art';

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
  const palette = useBloomPalette();
  const { colors } = useRemyTheme();
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [dateField, setDateField] = useState<'purchaseDate' | 'expiryDay' | null>(null);
  const step = (delta: number, label: string, hint: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={hint} disabled={saving} onPress={() => changeQuantity(delta)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <AppText variant="heading" style={{ color: palette.cobalt }}>{label}</AppText>
    </Pressable>
  );
  const dateButton = (field: 'purchaseDate' | 'expiryDay', label: string) => (
    <View style={{ flexGrow: 1, flexBasis: 130 }}>
      <Button label={draft[field] ? label + ' · ' + draft[field] : label} icon="calendar" variant="secondary" disabled={saving} onPress={() => setDateField(dateField === field ? null : field)} />
    </View>
  );
  return <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark ? palette.background : '#F8F6EE' }}>
    <Screen rtl={rtl} contentGap={16}>
      <StudioHeader title={rtl ? 'أضف مكوّناً' : 'Add an ingredient'} action="back" actionLabel={f.back} onAction={() => router.canGoBack() ? router.back() : router.replace('/kitchen')} rtl={rtl} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 24, backgroundColor: colors.marketIntro }}>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="heading">{rtl ? 'أضف إلى مطبخك' : 'Stock your kitchen'}</AppText>
          <AppText variant="caption" muted>{rtl ? 'اختر المكوّن والكمية ومكان التخزين.' : 'Find an ingredient, set the amount, and choose where to keep it.'}</AppText>
        </View>
        <AddStudioArt kind="ingredient" size={80} />
      </View>
      <SearchField value={draft.search} onChangeText={value => { if (!saving) store.change('search', value); }} placeholder={t.search} />
      {errors.food && <AppText accessibilityRole="alert">{t.choose}</AppText>}
      {draft.food && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 16, backgroundColor: palette.surface }}>
        <AddStudioArt kind="ingredient" size={44} />
        <AppText variant="label" style={{ flex: 1 }}>{catalogChoiceName(draft.food, language)}</AppText>
      </View>}
      {state.searchStatus === 'loading' && <AppText accessibilityLiveRegion="polite">{t.searching}</AppText>}
      {state.searchStatus === 'ready' && state.results.length === 0 && <AppText accessibilityLiveRegion="polite">{t.noMatch}</AppText>}
      {state.searchStatus === 'error' && <View><AppText accessibilityRole="alert">{t.searchError}</AppText><Button label={backendKitchenMessages[language].retry} disabled={saving} onPress={() => { void store.search(); }} /></View>}
      {state.results.map(food => <ActionRow key={food.id} title={catalogChoiceName(food, language)} disabled={saving} rtl={rtl} onPress={() => store.select(food)} />)}
      {state.cursor && <Button label={t.more} variant="text" disabled={saving || state.searchStatus === 'loading'} onPress={() => { void store.search(true); }} />}

      <View style={{ flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <FieldGroup label={f.quantity}>
          <View style={{ flexDirection: 'row', backgroundColor: colors.inputSurface, borderRadius: 14, borderWidth: 1, borderColor: errors.quantity ? colors.errorText : colors.inputBorder, alignItems: 'center' }}>
            {step(-1, '−', rtl ? 'إنقاص الكمية' : 'Decrease quantity')}
            <TextInput accessibilityLabel={f.quantity} value={draft.quantity} placeholder="0" placeholderTextColor={colors.placeholder} editable={!saving} keyboardType="decimal-pad" onChangeText={value => store.change('quantity', value)} style={{ minWidth: 64, maxWidth: 132, minHeight: 48, includeFontPadding: true, direction: 'ltr', textAlign: 'center', color: palette.text, fontWeight: '700' }} />
            {step(1, '+', rtl ? 'زيادة الكمية' : 'Increase quantity')}
          </View>
        </FieldGroup>
        <View style={{ flexGrow: 1, flexBasis: 128, gap: 8 }}>
          <AppText variant="label">{f.unit}</AppText>
          <Button label={draft.unit ? homeUnitLabels[language][draft.unit] : f.chooseUnit} variant="secondary" disabled={saving} onPress={() => setUnitsOpen(open => !open)} />
        </View>
      </View>
      {errors.quantity && <AppText accessibilityRole="alert">{t.quantity}</AppText>}
      {errors.unit && <AppText accessibilityRole="alert">{t.required}</AppText>}
      {unitsOpen && <View style={uiStyles.wrap}>{unitOptions.filter(unit => unit.id !== 'packs').map(unit =>
        <Chip key={unit.id} label={homeUnitLabels[language][unit.id]} selected={draft.unit === unit.id} disabled={saving} onPress={() => { store.change('unit', unit.id); setUnitsOpen(false); }} />
      )}</View>}

      <FieldGroup label={f.storage} error={errors.storage && t.required}>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {storageOptions.map((storage, index) => {
            const selected = draft.storage === storage.id;
            return <Pressable key={storage.id} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: saving }} disabled={saving} onPress={() => store.change('storage', storage.id)}
              style={{ flexGrow: 1, flexBasis: '42%', minWidth: 100, minHeight: 76, alignItems: 'center', justifyContent: 'center', padding: 5, borderRadius: 16, borderWidth: 2, borderColor: selected ? colors.successText : 'transparent', backgroundColor: colors.storageTiles[index] }}>
              <StorageArt index={index} />
              <AppText variant="caption" style={{ textAlign: 'center', color: colors.marketInk, fontWeight: selected ? '700' : '500' }}>{inventoryMessages[language][storage.id]}</AppText>
            </Pressable>;
          })}
        </View>
      </FieldGroup>

      {state.storageSource === 'suggested' && <AppText variant="caption" muted accessibilityLiveRegion="polite">{rtl ? 'مكان مقترح من إرشادات التخزين في ريمي. غيّره إن كنت تحفظه في مكان آخر.' : "Suggested from Remi's storage guidance. Change it if you keep it somewhere else."}</AppText>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {dateButton('purchaseDate', f.purchase)}
        {dateButton('expiryDay', f.expiration)}
      </View>
      {dateField && <View style={{ gap: 8, padding: 12, borderRadius: 16, backgroundColor: palette.surface }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          {[-1, 1].map(delta => <Button key={delta} label={delta < 0 ? (rtl ? 'اليوم السابق' : 'Previous day') : (rtl ? 'اليوم التالي' : 'Next day')} variant="secondary" disabled={saving} onPress={() => {
            const value = draft[dateField];
            const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(value + 'T12:00:00').getTime());
            store.change(dateField, shiftDay(valid ? value : todayKey(), delta));
          }} />)}
        </View>
        <FormField label={dateField === 'purchaseDate' ? f.purchase : f.expiration} value={draft[dateField]} hint={dateField === 'purchaseDate' ? t.purchaseHint : t.datesHint} editable={!saving} inputDirection="ltr" placeholder="YYYY-MM-DD" autoCorrect={false} onChangeText={value => store.change(dateField, value)} />
        <View style={uiStyles.wrap}>
          <Button label={rtl ? 'اليوم' : 'Today'} variant="secondary" disabled={saving} onPress={() => { store.change(dateField, todayKey()); setDateField(null); }} />
          <Button label={rtl ? 'مسح التاريخ' : 'Clear date'} variant="text" disabled={saving} onPress={() => { store.change(dateField, ''); setDateField(null); }} />
        </View>
      </View>}
      {errors.purchaseDate && <AppText accessibilityRole="alert">{f.purchase} · {t.date}</AppText>}
      {errors.expiryDay && <AppText accessibilityRole="alert">{f.expiration} · {errors.expiryDay === 'dateOrder' ? t.dateOrder : t.date}</AppText>}
      {state.error !== null && <AppText accessibilityRole="alert">{message}</AppText>}
      {completionError && <AppText accessibilityRole="alert">{backendKitchenMessages[language].error}</AppText>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving, busy: saving }} disabled={saving} onPress={() => { void save(); }} style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: saving ? colors.disabledSurface : colors.marketAction }}>
        <AppText variant="label" style={{ color: saving ? colors.disabledText : '#FFFFFF' }}>{saving ? f.saving : f.save}</AppText>
      </Pressable>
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

function StorageArt({ index }: { index: number }) {
  return <Svg width={36} height={36} viewBox="0 0 36 36">
    {index === 0 ? <>
      <Rect x="9" y="3" width="19" height="30" rx="4" fill="#4C9FDB" />
      <Path d="M9 15h19M14 8v4m0 7v6" stroke="#EFFAFF" strokeWidth="2.5" strokeLinecap="round" />
    </> : index === 1 ? <>
      <Rect x="3" y="8" width="30" height="22" rx="4" fill="#78BCED" />
      <Path d="M3 13h30M18 16v11m-5-8 10 6m0-6-10 6" stroke="#EFFAFF" strokeWidth="2" strokeLinecap="round" />
    </> : index === 2 ? <>
      <Rect x="8" y="8" width="21" height="24" rx="5" fill="#EAA951" />
      <Rect x="8" y="4" width="21" height="6" rx="2" fill="#9F5328" />
      <Rect x="12" y="16" width="13" height="9" rx="2" fill="#FFF2BA" />
    </> : <>
      <Path d="M4 18h28c-2 9-7 13-14 13S6 27 4 18Z" fill="#EAA02C" />
      <Path d="M9 17c-2-7 2-12 7-12 3 5 3 8 1 12m2 0c1-6 6-9 11-7 0 4-3 7-7 7" fill="#33874A" />
      <Circle cx="18" cy="16" r="5" fill="#D85541" />
    </>}
  </Svg>;
}
