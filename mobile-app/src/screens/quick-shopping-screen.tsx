import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Screen, uiStyles } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { Icon } from '@/components/ui/icon';
import { StudioHeader, StudioPanel, StudioSection } from '@/components/add-studio/add-studio-ui';
import { AddStudioArt } from '@/components/add-studio/add-studio-art';
import { shoppingLines } from '@/domain/shopping';
import { useShopping } from '@/providers/shopping-provider';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';

/** A private, device-only scratch list. Household shopping remains a separate real workflow. */
export default function QuickShoppingScreen() {
  const shopping = useShopping(); const { language } = useLanguage(); const ar = language === 'ar'; const { colors } = useRemyTheme();
  const [text, setText] = useState(''); const [message, setMessage] = useState(''); const lock = useRef(false);
  const [batch, setBatch] = useState(false);
  const perform = async (work: () => Promise<void>, saving = false) => {
    if (lock.current) return; lock.current = true; setMessage('');
    try { await work(); if (saving) { setText(''); Keyboard.dismiss(); setMessage(ar ? 'تم حفظ قائمتك على هذا الجهاز.' : 'Your list is saved on this device.'); } }
    catch { setMessage(ar ? 'تعذر الحفظ. احتفظنا بما كتبته؛ حاول مجددًا.' : 'Could not save. Your entries are kept; please retry.'); }
    finally { lock.current = false; }
  };
  const save = () => {
    try { shoppingLines(text); }
    catch { setMessage(ar ? 'اكتب عنصرًا في كل سطر، حتى 50 عنصرًا و100 حرف لكل عنصر.' : 'Use one item per line, up to 50 items and 100 characters each.'); return; }
    void perform(() => shopping.addLines(text), true);
  };
  const ready = shopping.status === 'ready';
  const copy = ar ? {
    title: 'قائمة سريعة', private: 'تُحفظ هذه القائمة على هذا الجهاز فقط، ولا تغيّر قائمة أسرتك المشتركة.', prompt: 'ماذا تحتاج؟', hint: 'عنصر واحد في كل سطر، حتى 50 عنصرًا.', save: 'حفظ القائمة', saved: 'العناصر المحفوظة', empty: 'ابدأ بثلاثة أشياء تحتاجها اليوم.', retry: 'حاول مجددًا', loading: 'جارٍ تحميل قائمتك…', failed: 'تعذر تحميل قائمتك.', remove: 'إزالة', back: 'رجوع', local: 'خاصة بهذا الجهاز'
  } : {
    title: 'Quick list', private: 'This list stays on this device. It does not change your shared household list.', prompt: 'What do you need?', hint: 'One item per line, up to 50 items.', save: 'Save list', saved: 'Saved items', empty: 'Start with three things you need today.', retry: 'Try again', loading: 'Loading your list…', failed: 'Could not load your list.', remove: 'Remove', back: 'Back', local: 'Private to this device'
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Screen rtl={ar} contentGap={16}>
    <StudioHeader title={copy.title} rtl={ar} action="back" actionLabel={copy.back} onAction={() => router.canGoBack() ? router.back() : router.replace('/')} />
    <StudioPanel tone="mint"><View style={[uiStyles.row, { gap: 12, alignItems: 'center' }]}><AddStudioArt kind="quickList" size={68} /><View style={{ flex: 1, gap: 2 }}><AppText variant="label">{copy.local}</AppText><AppText variant="caption" muted>{copy.private}</AppText></View></View></StudioPanel>
    <View style={{ gap: 10, backgroundColor: colors.inputSurface, borderRadius: 20, padding: 14 }}>
      <FormField label={batch ? (ar ? 'أضف عدة عناصر' : 'Add several items') : copy.prompt} hint={batch ? copy.hint : undefined} placeholder={ar ? 'مثلاً: حليب' : 'e.g. Milk'} multiline={batch} value={text} onChangeText={setText} editable={ready && !shopping.pending} maxLength={batch ? 5100 : 100} onSubmitEditing={batch ? undefined : save} />
      <Button label={batch ? (ar ? 'عنصر واحد' : 'Single item') : (ar ? 'ألصق قائمة' : 'Paste a list')} variant="text" disabled={shopping.pending || (batch && /\n/.test(text.trim()))} onPress={() => setBatch(value => !value)} />
      {batch && <AppText variant="caption" muted accessibilityLiveRegion="polite">{text.split(/\r?\n/).filter(line => line.trim()).length.toLocaleString(language)} / 50</AppText>}
      <Pressable accessibilityRole="button" disabled={!ready || shopping.pending || !text.trim()} onPress={save} style={{ minHeight: 50, borderRadius: 16, backgroundColor: '#197443', opacity: !ready || shopping.pending || !text.trim() ? 0.55 : 1, alignItems: 'center', justifyContent: 'center' }}><AppText variant="label" style={{ color: '#FFFFFF' }}>{copy.save}</AppText></Pressable>
    </View>
    {!!message && <AppText accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>{message}</AppText>}
    {!ready && <StudioPanel tone="peach"><AppText accessibilityLiveRegion="polite">{shopping.status === 'error' ? copy.failed : copy.loading}</AppText>{shopping.status === 'error' && <Button label={copy.retry} onPress={() => { void shopping.retry(); }} />}</StudioPanel>}
    {ready && <StudioSection title={copy.saved + ' · ' + shopping.items.length.toLocaleString(language)}>{shopping.items.length === 0 ? <StudioPanel tone="mint"><View style={{ alignItems: 'center', gap: 8 }}><AddStudioArt kind="shopping" size={64} /><AppText muted>{copy.empty}</AppText></View></StudioPanel> : <View style={{ gap: 8 }}>{shopping.items.map((item) => <View key={item.id} style={[uiStyles.row, { gap: 8, borderRadius: 16, paddingHorizontal: 10, backgroundColor: item.purchased ? colors.pressedSurface : colors.inputSurface }]}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={item.name} accessibilityState={{ checked: item.purchased, disabled: shopping.pending }} disabled={shopping.pending} onPress={() => { void perform(() => shopping.toggle(item.id)); }} style={{ flex: 1, minHeight: 52, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 1.5, borderColor: item.purchased ? colors.primary : colors.border, backgroundColor: item.purchased ? colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{item.purchased && <Icon name="check" size={18} color={colors.onPrimary} />}</View>
        <AppText style={{ flex: 1, textDecorationLine: item.purchased ? 'line-through' : 'none' }} muted={item.purchased}>{item.name}{item.quantity !== undefined ? ` · ${item.quantity} ${item.unit ?? ''}` : ''}</AppText>
      </Pressable><Button label={copy.remove} variant="text" disabled={shopping.pending} onPress={() => { void perform(() => shopping.remove(item.id)); }} />
    </View>)}</View>}</StudioSection>}
  </Screen></KeyboardAvoidingView></SafeAreaView>;
}
