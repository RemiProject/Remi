import { useState } from 'react';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionRow, AppText, Button, Card, PageHeader, Screen, TextTabs } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';

export default function QuickAddScreen() {
  const { language } = useLanguage(); const ar = language === 'ar'; const { colors } = useRemyTheme();
  const [destination, setDestination] = useState('kitchen');
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={ar}>
    <PageHeader title={ar ? 'إضافة سريعة' : 'Add food & more'} action={<Button label={ar ? 'إغلاق' : 'Close'} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />} />
    <AppText muted>{ar ? 'اشتريت طعامًا أم تخطط للتسوق؟' : 'Just shopped, or planning your next trip?'}</AppText>
    <TextTabs tabs={[{key:'kitchen',label:ar?'المطبخ':'Kitchen'},{key:'shopping',label:ar?'المشتريات':'Shopping'},{key:'recipe',label:ar?'وصفة':'Recipe'}]} value={destination} onChange={setDestination} rtl={ar} />
    <Card style={{ padding: 0, gap: 0 }}>
      {destination === 'kitchen' && <>
      <ActionRow title={ar ? 'كتابة مكون' : 'Type an ingredient'} subtitle={ar ? 'حدد الكمية ومكان التخزين.' : 'Choose quantity and storage.'} icon="manual" rtl={ar} onPress={() => router.replace('/food/manual')} />
      <ActionRow title={ar ? 'مسح إيصال' : 'Scan a receipt'} subtitle={ar ? 'صوّر مشترياتك وراجعها قبل إضافتها للمطبخ.' : 'Capture purchased items and review them before adding to Kitchen.'} icon="receipt" rtl={ar} divider onPress={() => router.replace('/receipt')} />
      <ActionRow title={ar ? 'مسح الباركود' : 'Scan a barcode'} subtitle={ar ? 'منتج معبأ: اعرف ملصقه الغذائي وأضفه للمطبخ أو سجّله.' : 'A packed food: see its label, then add it to Kitchen or log it.'} icon="barcode" rtl={ar} divider onPress={() => router.replace('/scan')} />
      <ActionRow title={ar ? 'قل ما اشتريته' : 'Say what you bought'} subtitle={ar ? '«كيلو طماطم و٢ لتر لبن»، وتراجعها قبل الإضافة.' : '"Two kilos of tomatoes and a litre of milk", reviewed before adding.'} icon="mic" rtl={ar} divider onPress={() => router.replace('/receipt')} />
      </>}
      {destination === 'shopping' && <>
      <ActionRow title={ar ? 'إضافة عنصر تحتاجه' : 'Add a needed item'} subtitle={ar ? 'اختر الطعام والكمية لقائمة الأسرة.' : 'Choose food and quantity for your household shopping list.'} icon="shopping" rtl={ar} divider onPress={() => router.replace({ pathname: '/feature', params: { feature: 'shopping', add: '1' } })} />
      <ActionRow title={ar ? 'قائمة سريعة على هذا الجهاز' : 'Quick list on this device'} subtitle={ar ? 'مسودة محلية خاصة. لا تُشارك مع أسرتك.' : 'Private local draft. Not shared with your household.'} icon="manual" rtl={ar} divider onPress={() => router.replace('/quick-shopping')} />
      </>}
    </Card>
    {destination === 'recipe' && <Card style={{ padding: 0, gap: 0 }}>
      <ActionRow title={ar ? 'حفظ وصفة من رابط' : 'Save a recipe from a link'} subtitle={ar ? 'الصق رابط وصفة، ويحفظها ريمي في وصفاتي.' : 'Paste a recipe link and Remi keeps it in My recipes.'} icon="recipe" rtl={ar} onPress={() => router.replace('/import-recipe')} />
    </Card>}
    <AppText variant="caption" muted>{ar ? 'أكلت شيئًا؟ سجله من التغذية.' : 'Ate something? Log it from Nutrition.'}</AppText>
    <Button label={ar ? 'افتح التغذية' : 'Go to Nutrition'} variant="text" onPress={() => router.replace('/nutrition')} />
  </Screen></SafeAreaView>;
}
