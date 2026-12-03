import { useState } from 'react';
import { Pressable, SafeAreaView, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Screen } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { useLanguage } from '@/providers/language-provider';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';

type Destination = 'kitchen' | 'shopping' | 'recipe';
type StudioCard = { title: [string, string]; body: [string, string]; icon: IconName; tone: string; onPress: () => void };

function StudioCardView({ card, ar }: { card: StudioCard; ar: boolean }) {
  const palette = useBloomPalette(); const [title, body] = ar ? [card.title[1], card.body[1]] : [card.title[0], card.body[0]];
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${body}`} onPress={card.onPress} style={({ pressed }) => ({ minHeight: 108, borderRadius: BLOOM_RADIUS.card, padding: 16, flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 14, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.hairline, opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.992 : 1 }] })}>
    <View style={{ width: 62, height: 62, borderRadius: 22, backgroundColor: card.tone, alignItems: 'center', justifyContent: 'center' }}><Icon name={card.icon} size={30} color={BLOOM.navy} /></View>
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}><AppText style={{ fontSize: 19, lineHeight: 24, fontWeight: '600', color: palette.text }}>{title}</AppText><AppText style={{ fontSize: 14, lineHeight: 20, color: palette.muted }}>{body}</AppText></View>
    <Icon name="chevron" size={22} color={palette.muted} rtl={ar} />
  </Pressable>;
}

const cards: Record<Destination, StudioCard[]> = {
  kitchen: [
    { title: ['Type an ingredient', 'إضافة مكوّن'], body: ['Choose quantity and storage.', 'اختر الكمية ومكان التخزين.'], icon: 'manual', tone: '#E4F1FF', onPress: () => router.push('/add-ingredient') },
    { title: ['Scan a receipt', 'مسح إيصال'], body: ['Review groceries before adding them to Kitchen.', 'راجع المشتريات قبل إضافتها للمطبخ.'], icon: 'receipt', tone: '#FCE8DD', onPress: () => router.push('/receipt') },
    { title: ['Scan a barcode', 'مسح باركود'], body: ['Find a packaged food and review it first.', 'اعثر على منتج مغلف وراجعه أولاً.'], icon: 'barcode', tone: '#FFF3C7', onPress: () => router.push('/scan') },
    { title: ['Say what you bought', 'قل ما اشتريت'], body: ['Use the real text or voice review flow.', 'استخدم إدخال النص أو المراجعة الصوتية الفعلية.'], icon: 'mic', tone: '#E4F1FF', onPress: () => router.push('/receipt') },
  ],
  shopping: [
    { title: ['Add a needed item', 'أضف عنصراً مطلوباً'], body: ['Add to your shared household list.', 'أضف إلى قائمة الأسرة المشتركة.'], icon: 'shopping', tone: '#E4F1FF', onPress: () => router.push({ pathname: '/feature', params: { feature: 'shopping', add: '1' } }) },
    { title: ['Quick list', 'قائمة سريعة'], body: ['A private list saved only on this device.', 'قائمة خاصة محفوظة على هذا الجهاز فقط.'], icon: 'list', tone: '#FFF3C7', onPress: () => router.push('/quick-shopping') },
  ],
  recipe: [{ title: ['Save a recipe from a link', 'احفظ وصفة من رابط'], body: ['Read a supported recipe page into My recipes.', 'اقرأ صفحة وصفة مدعومة إلى وصفاتي.'], icon: 'link', tone: '#FCE8DD', onPress: () => router.push('/import-recipe') }],
};

export default function QuickAddScreen() {
  const { language } = useLanguage(); const ar = language === 'ar'; const palette = useBloomPalette(); const [destination, setDestination] = useState<Destination>('kitchen');
  const tabs: { key: Destination; en: string; ar: string; icon: IconName }[] = [{ key: 'kitchen', en: 'Kitchen', ar: 'المطبخ', icon: 'kitchen' }, { key: 'shopping', en: 'Shopping', ar: 'التسوق', icon: 'shopping' }, { key: 'recipe', en: 'Recipe', ar: 'الوصفات', icon: 'bookOpen' }];
  return <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}><Screen rtl={ar} contentGap={16}>
    <View style={{ flexDirection: ar ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><AppText numberOfLines={1} style={{ flex: 1, fontSize: 27, lineHeight: 34, fontWeight: '600', color: palette.text }}>{ar ? 'أضف الطعام والمزيد' : 'Add food & more'}</AppText><Button label={ar ? 'إغلاق' : 'Close'} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} /></View>
    <AppText style={{ fontSize: 16, lineHeight: 23, color: palette.muted }}>{ar ? 'خطط قليلاً لمطبخ أفضل.' : 'A little planning makes a better kitchen.'}</AppText>
    <View accessibilityRole="tablist" style={{ flexDirection: ar ? 'row-reverse' : 'row', padding: 4, borderRadius: BLOOM_RADIUS.pill, backgroundColor: palette.surfaceSoft }}>{tabs.map(tab => { const selected = destination === tab.key; return <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => setDestination(tab.key)} style={{ flex: 1, minHeight: 46, borderRadius: BLOOM_RADIUS.pill, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? BLOOM.yellow : 'transparent' }}><Icon name={tab.icon} size={18} color={BLOOM.navy} /><AppText numberOfLines={1} style={{ fontWeight: selected ? '600' : '500', color: palette.text }}>{ar ? tab.ar : tab.en}</AppText></Pressable>; })}</View>
    <View style={{ gap: 12 }}>{cards[destination].map(card => <StudioCardView key={card.title[0]} card={card} ar={ar} />)}</View>
    {destination !== 'shopping' && <Pressable accessibilityRole="button" onPress={() => router.push('/nutrition')} style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, flexDirection: ar ? 'row-reverse' : 'row', gap: 12, alignItems: 'center', backgroundColor: palette.dark ? '#352D45' : '#FFF0F2' }}><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: BLOOM.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon name="nutrition" size={24} color={BLOOM.navy} /></View><View style={{ flex: 1 }}><AppText style={{ fontWeight: '600', color: palette.text }}>{ar ? 'أكلت شيئاً؟' : 'Already ate something?'}</AppText><AppText style={{ color: palette.cobalt }}>{ar ? 'سجّل وجبة من التغذية' : 'Log a meal from Nutrition'}</AppText></View><Icon name="chevron" color={palette.cobalt} rtl={ar} /></Pressable>}
  </Screen></SafeAreaView>;
}
