import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Screen } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { AddStudioArt, type AddStudioArtKind } from '@/components/add-studio/add-studio-art';
import { useLanguage } from '@/providers/language-provider';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';

type Destination = 'kitchen' | 'shopping' | 'recipe';
type Action = { title: [string, string]; body: [string, string]; art: AddStudioArtKind; accent: string; onPress: () => void };
const actions: Record<Destination, Action[]> = {
  kitchen: [
    { title: ['Type an ingredient', 'أضف مكوّناً'], body: ['Search the catalogue, choose an amount and where it belongs.', 'ابحث في الكتالوج، ثم اختر الكمية ومكان التخزين.'], art: 'ingredient', accent: '#EAF5FF', onPress: () => router.push('/add-ingredient') },
    { title: ['Read a receipt', 'اقرأ إيصالاً'], body: ['Take or choose a photo, then approve every matched item.', 'التقط أو اختر صورة، ثم وافق على كل عنصر مطابق.'], art: 'receipt', accent: '#FFF0EE', onPress: () => router.push('/receipt') },
    { title: ['Scan a barcode', 'امسح باركوداً'], body: ['Look up a packaged item before it reaches your kitchen.', 'ابحث عن منتج مغلف قبل إضافته إلى مطبخك.'], art: 'barcode', accent: '#FFF7D8', onPress: () => router.push('/scan') },
    { title: ['Say or type a purchase', 'قل أو اكتب مشترياتك'], body: ['Turn a spoken or typed list into items you can review.', 'حوّل القائمة المنطوقة أو المكتوبة إلى عناصر تراجعها.'], art: 'voice', accent: '#EEF3FF', onPress: () => router.push('/receipt') },
  ],
  shopping: [
    { title: ['Add a needed item', 'أضف عنصراً مطلوباً'], body: ['Search food and place it on your shared household list.', 'ابحث عن طعام وأضفه إلى قائمة الأسرة المشتركة.'], art: 'shopping', accent: '#EAF5FF', onPress: () => router.push({ pathname: '/feature', params: { feature: 'shopping', add: '1' } }) },
    { title: ['Write a quick list', 'اكتب قائمة سريعة'], body: ['Capture a private device-only list, one line at a time.', 'التقط قائمة خاصة بهذا الجهاز، سطراً بعد سطر.'], art: 'quickList', accent: '#FFF7D8', onPress: () => router.push('/quick-shopping') },
  ],
  recipe: [{ title: ['Save a recipe from a link', 'احفظ وصفة من رابط'], body: ['Import a supported recipe page and inspect it before saving.', 'استورد صفحة وصفة مدعومة وراجعها قبل الحفظ.'], art: 'recipe', accent: '#FFF0EE', onPress: () => router.push('/import-recipe') }],
};

function ActionCard({ action, ar, index }: { action: Action; ar: boolean; index: number }) {
  const palette = useBloomPalette(); const title = ar ? action.title[1] : action.title[0]; const body = ar ? action.body[1] : action.body[0];
  return <Pressable accessibilityRole="button" accessibilityLabel={title + '. ' + body} onPress={action.onPress} style={({ pressed }) => ({ minHeight: 132, borderRadius: BLOOM_RADIUS.card, overflow: 'hidden', flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'stretch', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline, opacity: pressed ? .9 : 1, transform: [{ scale: pressed ? .99 : 1 }] })}>
    <View style={{ width: 108, alignItems: 'center', justifyContent: 'center', backgroundColor: action.accent }}><AddStudioArt kind={action.art} size={82} /></View>
    <View style={{ flex: 1, minWidth: 0, padding: 16, justifyContent: 'center', gap: 4 }}>
      <AppText variant="caption" style={{ color: palette.cobalt, fontWeight: '600' }}>{String(index + 1).padStart(2, '0')}</AppText>
      <AppText style={{ color: palette.text, fontSize: 20, lineHeight: 25, fontWeight: '600' }}>{title}</AppText>
      <AppText numberOfLines={2} style={{ color: palette.muted, fontSize: 14, lineHeight: 20 }}>{body}</AppText>
    </View>
    <View style={{ width: 34, alignItems: 'center', justifyContent: 'center' }}><Icon name="chevron" size={19} color={palette.subtle} rtl={ar} /></View>
  </Pressable>;
}

export default function QuickAddScreen() {
  const { language } = useLanguage(); const ar = language === 'ar'; const palette = useBloomPalette(); const [destination, setDestination] = useState<Destination>('kitchen');
  const tabs: { key: Destination; en: string; ar: string; icon: IconName }[] = [{ key: 'kitchen', en: 'Kitchen', ar: 'المطبخ', icon: 'kitchen' }, { key: 'shopping', en: 'Shopping', ar: 'التسوّق', icon: 'shopping' }, { key: 'recipe', en: 'Recipe', ar: 'الوصفات', icon: 'bookOpen' }];
  const intro = destination === 'kitchen' ? (ar ? 'كل ما يدخل مطبخك، بمراجعة واضحة قبل الحفظ.' : 'Everything for your kitchen, with a clear review before it is saved.') : destination === 'shopping' ? (ar ? 'من عنصر واحد إلى قائمة أسرتك الكاملة.' : 'From one needed thing to a complete household list.') : (ar ? 'احتفظ بالوصفات التي تريد طهيها فعلاً.' : 'Keep the recipes you genuinely want to cook.');
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: palette.background }}><Screen rtl={ar} contentGap={18}>
    <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}><View style={{ flex: 1, minWidth: 0 }}><AppText style={{ color: palette.text, fontSize: 28, lineHeight: 34, fontWeight: '600' }}>{ar ? 'أضف الطعام' : 'Add food'}</AppText><AppText variant="caption" style={{ color: palette.muted }}>{ar ? 'استوديو ريمي للمطبخ اليومي' : 'Remi’s everyday kitchen studio'}</AppText></View><Button label={ar ? 'إغلاق' : 'Close'} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} /></View>
    <View accessibilityRole="tablist" style={{ flexDirection: ar ? 'row-reverse' : 'row', padding: 5, borderRadius: 22, backgroundColor: palette.dark ? '#25304A' : '#EEEFF5' }}>{tabs.map(tab => { const active = tab.key === destination; return <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setDestination(tab.key)} style={{ flex: 1, minHeight: 46, borderRadius: 18, flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: active ? BLOOM.yellow : 'transparent' }}><Icon name={tab.icon} size={18} color={active ? BLOOM.navy : palette.muted} /><AppText numberOfLines={1} style={{ color: active ? BLOOM.navy : palette.muted, fontSize: 13, fontWeight: active ? '600' : '500' }}>{ar ? tab.ar : tab.en}</AppText></Pressable>; })}</View>
    <View style={{ borderLeftWidth: ar ? 0 : 4, borderRightWidth: ar ? 4 : 0, borderColor: destination === 'kitchen' ? BLOOM.cobalt : destination === 'shopping' ? BLOOM.yellow : BLOOM.pink, paddingHorizontal: 14, gap: 3 }}><AppText style={{ color: palette.text, fontSize: 22, lineHeight: 28, fontWeight: '600' }}>{ar ? 'ابدأ بالطريقة المناسبة لك' : 'Start in the way that suits you'}</AppText><AppText style={{ color: palette.muted, fontSize: 15, lineHeight: 21 }}>{intro}</AppText></View>
    <View style={{ gap: 12 }}>{actions[destination].map((action, index) => <ActionCard key={action.title[0]} action={action} ar={ar} index={index} />)}</View>
    {destination !== 'shopping' && <Pressable accessibilityRole="button" onPress={() => router.push('/nutrition')} style={({ pressed }) => ({ minHeight: 76, borderRadius: BLOOM_RADIUS.card, padding: 14, flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 12, backgroundColor: palette.dark ? '#382A43' : '#FDEDEF', opacity: pressed ? .88 : 1 })}><View style={{ width: 48, height: 48, borderRadius: 18, backgroundColor: BLOOM.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon name="nutrition" size={24} color={BLOOM.navy} /></View><View style={{ flex: 1 }}><AppText style={{ color: palette.text, fontWeight: '600' }}>{ar ? 'هل أكلت بالفعل؟' : 'Already ate something?'}</AppText><AppText style={{ color: palette.cobalt }}>{ar ? 'سجّلها من التغذية ←' : 'Log it from Nutrition →'}</AppText></View></Pressable>}
  </Screen></SafeAreaView>;
}
