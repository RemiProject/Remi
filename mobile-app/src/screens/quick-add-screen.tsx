import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Screen } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { AppHeader, FoodThumb, MethodRow, ScopeChip, SegmentedControl, SigButton, SigText, SurfaceCard, IconTile } from '@/components/ui/signature';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { useAuth } from '@/providers/auth-provider';
import { useKitchenData } from '@/screens/connected-ui';
import { loadShopping } from '@/services/kitchen-api';
import { foodName } from '@/i18n/catalog-food-names';
import { catalogLabel, localizedUnit } from '@/i18n/catalog-labels';

type Destination = 'kitchen' | 'shopping' | 'recipe';

/**
 * Add to Remi (the Add Studio). Every action routes to the existing flow; nothing is saved here.
 * Kitchen: type an ingredient, read a receipt, scan a barcode, say or type a purchase.
 * Shopping: add a needed item to the household list, or write a private device-only quick list.
 * Recipe: import a supported recipe link, reviewed before saving.
 */
export default function QuickAddScreen() {
  const { language } = useLanguage(); const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const [destination, setDestination] = useState<Destination>('kitchen');
  const close = () => router.canGoBack() ? router.back() : router.replace('/');
  const guidance = { kitchen: t('Everything you add is reviewed before it’s saved.', 'كل ما تضيفه تراجعه قبل الحفظ.'),
    shopping: t('Shared lists sync with your household. Quick lists stay on this phone.', 'القوائم المشتركة تتزامن مع أسرتك. القوائم السريعة تبقى على هذا الهاتف.'),
    recipe: t('Save recipes you actually want to cook.', 'احفظ الوصفات التي تريد طهيها فعلًا.') }[destination];
  const ate = <Pressable accessibilityRole="button" accessibilityLabel={t('Already ate something? Log it in Nutrition', 'هل أكلت شيئًا بالفعل؟ سجّله في التغذية')} onPress={() => router.push('/nutrition')}
    style={({ pressed }) => ({ minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, paddingVertical: 12, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? colors.pressedSurface : 'transparent' })}>
    <Icon name="nutrition" size={22} color={colors.bloomText} />
    <View style={{ flex: 1 }}><SigText role="supporting" color={colors.textSecondary}>{t('Already ate something?', 'هل أكلت شيئًا بالفعل؟')}</SigText><SigText role="supporting" style={{ fontWeight: '600' }}>{t('Log it in Nutrition', 'سجّله في التغذية')}</SigText></View>
    <Icon name="chevron" size={20} strokeWidth={1.9} color={colors.textTertiary} />
  </Pressable>;
  return <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.canvas }}>
    <Screen rtl={ar} contentGap={14}>
      <AppHeader variant="modal" title={t('Add to Remi', 'أضف إلى ريمي')} onClose={close} />
      <SegmentedControl label={t('What are you adding?', 'ماذا تضيف؟')} value={destination} onChange={setDestination} options={[
        { key: 'kitchen', label: t('Kitchen', 'المطبخ'), icon: 'kitchen' }, { key: 'shopping', label: t('Shopping', 'التسوق'), icon: 'shopping' }, { key: 'recipe', label: t('Recipe', 'وصفة'), icon: 'bookOpen' }]} />
      <SigText role="supporting" color={colors.textSecondary}>{guidance}</SigText>
      {destination === 'kitchen' && <>
        <SurfaceCard>
          <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile icon="kitchen" tone="brand" />
            <View style={{ flex: 1 }}><SigText role="bodyStrong">{t('Type an ingredient', 'أضف مكوّنًا')}</SigText><SigText role="supporting" color={colors.textSecondary}>{t('Search, set the amount and where it’s kept', 'ابحث وحدد الكمية ومكان الحفظ')}</SigText></View>
          </View>
          <Pressable accessibilityRole="search" accessibilityLabel={t('Search ingredients', 'ابحث عن مكوّن')} onPress={() => router.push({ pathname: '/add-ingredient', params: { focus: '1' } })}
            style={({ pressed }) => ({ marginTop: 14, minHeight: 50, borderRadius: 14, paddingHorizontal: 14, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pressed ? colors.pressedSurface : colors.inputSurface })}>
            <Icon name="search" size={20} color={colors.textTertiary} /><SigText role="body" color={colors.textTertiary}>{t('Search ingredients', 'ابحث عن مكوّن')}</SigText>
          </Pressable>
        </SurfaceCard>
        <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
          <MethodRow icon="receipt" tone="amber" title={t('Read a receipt', 'اقرأ إيصالًا')} subtitle={t('Photo or gallery, then approve each item', 'صورة أو من المعرض، ثم وافق على كل عنصر')} onPress={() => router.push('/receipt')} />
          <MethodRow divider icon="barcode" tone="lemon" title={t('Scan a barcode', 'امسح باركودًا')} subtitle={t('Look up a packaged product', 'ابحث عن منتج مغلّف')} onPress={() => router.push('/scan')} />
          <MethodRow divider icon="mic" tone="bloom" title={t('Say or type a purchase', 'قل أو اكتب مشترياتك')} subtitle={t('Speak or type a list, then review it', 'تحدّث أو اكتب قائمة ثم راجعها')} onPress={() => router.push({ pathname: '/receipt', params: { mode: 'purchase' } })} />
        </SurfaceCard>
        {ate}
      </>}
      {destination === 'shopping' && <ShoppingChoices />}
      {destination === 'recipe' && <>
        <SurfaceCard>
          <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile icon="link" tone="bloom" />
            <View style={{ flex: 1 }}><SigText role="bodyStrong">{t('Save a recipe from a link', 'احفظ وصفة من رابط')}</SigText><SigText role="supporting" color={colors.textSecondary}>{t('Works with supported recipe sites', 'يعمل مع مواقع الوصفات المدعومة')}</SigText></View>
          </View>
          <SigButton style={{ marginTop: 14 }} icon="link" label={t('Paste a recipe link', 'ألصق رابط وصفة')} onPress={() => router.push('/import-recipe')} />
        </SurfaceCard>
        <SurfaceCard style={{ paddingVertical: 8 }}>
          {([['link', t('Import', 'استيراد'), t('Remi reads the ingredients and steps', 'يقرأ ريمي المكونات والخطوات')], ['eye', t('Review', 'مراجعة'), t('Check every line before anything is saved', 'راجع كل سطر قبل أي حفظ')], ['bookOpen', t('Save', 'حفظ'), t('It joins your recipes, ready to cook', 'تنضم إلى وصفاتك جاهزة للطهي')]] as const).map(([icon, title, body]) =>
            <View key={title} style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} color={colors.textSecondary} /></View>
              <View style={{ flex: 1 }}><SigText role="supporting" style={{ fontWeight: '600' }}>{title}</SigText><SigText role="supporting" color={colors.textSecondary}>{body}</SigText></View>
            </View>)}
        </SurfaceCard>
        <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
          <MethodRow icon="bookOpen" tone="neutral" title={t('Your recipes', 'وصفاتك')} onPress={() => router.push('/recipes')} />
        </SurfaceCard>
        {ate}
      </>}
    </Screen>
  </SafeAreaView>;
}

/** Household versus private is shown on every option, and the real household list is previewed when signed in. */
function ShoppingChoices() {
  const { language } = useLanguage(); const ar = language === 'ar';
  const { colors } = useRemyTheme(); const { user } = useAuth();
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const lists = useKitchenData(loadShopping);
  const list = user ? lists.data?.find(entry => entry.status === 'ACTIVE') : undefined;
  const needed = list?.items.filter(item => item.status === 'NEEDED') ?? [];
  const n = (value: number) => value.toLocaleString(ar ? 'ar-EG' : 'en');
  return <>
    <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
      <MethodRow icon="shopping" tone="brand" title={t('Add a needed item', 'أضف عنصرًا مطلوبًا')} subtitle={t('Search food and add it to the list', 'ابحث عن طعام وأضفه إلى القائمة')} onPress={() => router.push({ pathname: '/feature', params: { feature: 'shopping', add: '1' } })}>
        <ScopeChip icon="household" tone="brand" label={list ? t('Household · ', 'الأسرة · ') + catalogLabel(list.name, language) : t('Household list', 'قائمة الأسرة')} />
      </MethodRow>
      <MethodRow divider icon="list" tone="amber" title={t('Write a quick list', 'اكتب قائمة سريعة')} subtitle={t('One line at a time, no syncing', 'سطرًا بسطر، دون مزامنة')} onPress={() => router.push('/quick-shopping')}>
        <ScopeChip icon="lock" tone="neutral" label={t('Private · This phone only', 'خاصة · هذا الهاتف فقط')} />
      </MethodRow>
    </SurfaceCard>
    <SurfaceCard>
      {list && <>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="household" size={20} color={colors.textSecondary} />
          <SigText role="supporting" style={{ flex: 1, fontWeight: '600' }} numberOfLines={1}>{catalogLabel(list.name, language)}</SigText>
          <SigText role="supporting" color={colors.textSecondary}>{n(needed.length) + t(' to buy', ' للشراء')}</SigText>
        </View>
        {needed.slice(0, 3).map(item => <View key={item.id} style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
          <FoodThumb name={item.foodName} size={32} radius={8} />
          <SigText role="body" style={{ flex: 1 }}>{foodName(item.foodName, language)}</SigText>
          <SigText role="supporting" color={colors.textSecondary}>{Number(item.quantity).toLocaleString(ar?'ar-EG':'en',{maximumFractionDigits: 6})} {localizedUnit(item.unit,language)}</SigText>
        </View>)}
        {needed.length > 3 && <SigText role="supporting" color={colors.textSecondary} style={{ paddingTop: 4 }}>{t(`and ${n(needed.length - 3)} more`, `و${n(needed.length - 3)} أخرى`)}</SigText>}
      </>}
      <SigButton kind="tonal" style={{ marginTop: list ? 10 : 0 }} label={t('Open household list', 'افتح قائمة الأسرة')} onPress={() => router.push({ pathname: '/feature', params: { feature: 'shopping' } })} />
    </SurfaceCard>
  </>;
}
