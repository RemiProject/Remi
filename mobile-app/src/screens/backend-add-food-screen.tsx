import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActionRow, AppText, Button, Card, Chip, EmptyState, Screen, uiStyles } from '@/components/ui/core';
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
import { BackendAddFoodStore, catalogChoiceName } from '@/services/backend-add-food';
import { isSignedOutError } from '@/services/auth-validation';
import { feedback } from '@/services/feedback';
import { StudioHeader, StudioPanel, StudioSection } from '@/components/add-studio/add-studio-ui';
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
  const [store] = useState(() => new BackendAddFoodStore(getAuth(), AsyncStorage));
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
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}><Screen rtl={rtl} contentGap={18}>
    <StudioHeader title={rtl ? 'أضف مكوّناً' : 'Add an ingredient'} action="cancel" actionLabel={f.cancel} onAction={() => router.canGoBack() ? router.back() : router.replace('/kitchen')} rtl={rtl} />
    <StudioPanel tone="blue"><AppText style={{ fontSize: 18, fontWeight: '600' }}>{rtl ? 'أضف طعاماً إلى مطبخك' : 'Add food to your kitchen'}</AppText><AppText variant="caption" muted>{rtl ? 'ابحث أولاً، ثم اختر الكمية والتخزين.' : 'Search first, then choose quantity and storage.'}</AppText></StudioPanel>
    <StudioSection title={rtl ? 'المكوّن' : 'Ingredient'}>
    <FormField label={`${t.search} *`} value={draft.search} editable={!saving} onChangeText={value => store.change('search', value)} error={errors.food && t.choose} autoCorrect={false} />
    {draft.food && <Card><AppText variant="caption" muted>{t.selected}</AppText><AppText>{catalogChoiceName(draft.food, language)}</AppText></Card>}
    {state.searchStatus === 'loading' && <AppText accessibilityLiveRegion="polite">{t.searching}</AppText>}
    {state.searchStatus === 'ready' && state.results.length === 0 && <AppText accessibilityLiveRegion="polite">{t.noMatch}</AppText>}
    {state.searchStatus === 'error' && <Card><AppText accessibilityRole="alert">{t.searchError}</AppText><Button label={backendKitchenMessages[language].retry} disabled={saving} onPress={() => { void store.search(); }} /></Card>}
    {state.results.length > 0 && <Card style={{ padding: 0 }}>{state.results.map(food => <ActionRow key={food.id} title={catalogChoiceName(food, language)} disabled={saving} rtl={language === 'ar'} onPress={() => store.select(food)} />)}</Card>}
    {state.cursor && <Button label={t.more} variant="text" disabled={saving || state.searchStatus === 'loading'} onPress={() => { void store.search(true); }} />}
    </StudioSection>
    <StudioSection title={rtl ? 'الكمية والوحدة' : 'Quantity and unit'}>
    <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 8, alignItems: 'flex-end' }}><Pressable accessibilityRole="button" accessibilityLabel="Decrease quantity" disabled={saving} onPress={() => changeQuantity(-1)} style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E6F0FF' }}><AppText style={{ fontSize: 26, color: '#2949D8' }}>−</AppText></Pressable><View style={{ flex: 1 }}><FormField label={`${f.quantity} *`} value={draft.quantity} editable={!saving} keyboardType="decimal-pad" inputDirection="ltr" onChangeText={value => store.change('quantity', value)} error={errors.quantity && t.quantity} /></View><Pressable accessibilityRole="button" accessibilityLabel="Increase quantity" disabled={saving} onPress={() => changeQuantity(1)} style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E6F0FF' }}><AppText style={{ fontSize: 26, color: '#2949D8' }}>+</AppText></Pressable></View>
    <FieldGroup label={`${f.unit} *`} error={errors.unit && t.required}><View style={uiStyles.wrap}>
      {unitOptions.filter(unit => unit.id !== 'packs').map(unit => <Chip key={unit.id} label={homeUnitLabels[language][unit.id]} selected={draft.unit === unit.id} disabled={saving} onPress={() => store.change('unit', unit.id)} />)}
    </View></FieldGroup>
    </StudioSection><StudioSection title={rtl ? 'مكان التخزين' : 'Storage location'}>
    <FieldGroup label={`${f.storage} *`} error={errors.storage && t.required}><View style={{ flexDirection: 'row', gap: 8 }}>
      {storageOptions.map((storage, index) => <Pressable key={storage.id} accessibilityRole="radio" accessibilityState={{ selected: draft.storage === storage.id }} disabled={saving} onPress={() => store.change('storage', storage.id)} style={{ flex: 1, minHeight: 78, borderRadius: 16, padding: 8, justifyContent: 'space-between', backgroundColor: draft.storage === storage.id ? '#DFF2D9' : ['#E6F0FF', '#EAF5FF', '#FFF4CF', '#FCE8DD'][index], borderWidth: draft.storage === storage.id ? 2 : 0, borderColor: '#218C50' }}><AddStudioArt kind={index === 0 ? 'ingredient' : index === 1 ? 'barcode' : index === 2 ? 'shopping' : 'recipe'} size={34} /><AppText numberOfLines={1} style={{ fontSize: 11, fontWeight: '700' }}>{inventoryMessages[language][storage.id]}</AppText></Pressable>)}
    </View></FieldGroup></StudioSection>
    <StudioSection title={rtl ? 'تواريخ اختيارية' : 'Optional dates'}>
    <FormField label={f.purchase} value={draft.purchaseDate} editable={!saving} inputDirection="ltr" placeholder="YYYY-MM-DD" autoCorrect={false} onChangeText={value => store.change('purchaseDate', value)} error={errors.purchaseDate && t.date} hint={t.purchaseHint} />
    <FormField label={f.expiration} value={draft.expiryDay} editable={!saving} inputDirection="ltr" placeholder="YYYY-MM-DD" autoCorrect={false} onChangeText={value => store.change('expiryDay', value)} error={errors.expiryDay && (errors.expiryDay === 'dateOrder' ? t.dateOrder : t.date)} hint={t.datesHint} /></StudioSection>
    {state.error !== null && <AppText accessibilityRole="alert">{message}</AppText>}
    {completionError && <AppText accessibilityRole="alert">{backendKitchenMessages[language].error}</AppText>}
    <Button label={saving ? f.saving : f.save} disabled={saving} onPress={() => { void save(); }} />
    <AppText variant="caption" muted>{t.saved}</AppText>
    <Card><AppText variant="heading">{f.methods}</AppText>{[f.camera, f.gallery, f.receipt].map(label => <Button key={label} label={`${label} · ${t.comingSoon}`} disabled />)}</Card>
  </Screen></SafeAreaView>;
}
