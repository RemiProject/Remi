import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompactNavigationHeader } from '@/components/compact-navigation-header';
import { AppText, Button, Card, Screen } from '@/components/ui/core';
import { ingredientImages, sourcedImageCredits } from '@/data/food-images';
import { useLanguage } from '@/providers/language-provider';
import { openExternalUrl } from '@/services/external-url';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';

export default function ImageCreditsScreen() {
  const { language } = useLanguage();
  const rtl = language === 'ar';
  const { colors } = useRemyTheme();
  const [error, setError] = useState('');

  const open = (url: string) => {
    setError('');
    void openExternalUrl(url).catch(() =>
      setError(
        rtl
          ? 'تعذر فتح الرابط. حاول مرة أخرى.'
          : 'Could not open the link. Please try again.',
      ),
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Screen rtl={rtl} contentGap={spacing.xl}>
        {/* ── Header ── */}
        <CompactNavigationHeader
          title={rtl ? 'حقوق الصور' : 'Image credits'}
          backLabel={rtl ? 'رجوع' : 'Back'}
          rtl={rtl}
          fallback="/about"
        />

        {/* ── Intro ── */}
        <View style={{ gap: spacing.xs }}>
          <AppText
            accessibilityRole="header"
            style={{ fontSize: 20, lineHeight: 26, fontWeight: '600' }}
          >
            {rtl ? 'إسنادات الصور' : 'Image attributions'}
          </AppText>
          <AppText muted>
            {rtl
              ? 'الصور المستخدمة في Remy وتراخيصها.'
              : 'Images used in Remy and their licenses.'}
          </AppText>
        </View>

        {/* ── Attribution cards ── */}
        {sourcedImageCredits.map((credit) => (
          <Card key={credit.sourceUrl} style={{ padding: spacing.lg }}>
            <View
              style={{
                direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row',
                gap: spacing.md,
                alignItems: 'center',
              }}
            >
              <Image
                source={ingredientImages[credit.subject]}
                contentFit="cover"
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: radii.md,
                  backgroundColor: colors.surfaceMuted,
                }}
                accessibilityLabel={credit.subject}
              />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <AppText style={{ fontSize: 16, lineHeight: 22, fontWeight: '600' }}>
                  {credit.title}
                </AppText>
                <AppText variant="caption" muted>
                  {credit.author}
                </AppText>
                <AppText variant="caption" muted dir="ltr">
                  {credit.license}
                </AppText>
              </View>
            </View>
            <AppText variant="caption" muted>
              {rtl
                ? 'التعديلات: تم تنزيل المصدر، وتصحيح اتجاه EXIF، وحفظه بصيغة JPEG عالية الجودة.'
                : 'Changes: downloaded source, normalized EXIF orientation, and saved as high-quality JPEG.'}
            </AppText>
            <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start' }}>
              <Button
                label={rtl ? 'عرض المصدر الأصلي' : 'View original source'}
                icon="external"
                variant="text"
                onPress={() => open(credit.sourceUrl)}
              />
              <Button
                label={rtl ? 'عرض الترخيص' : 'View license'}
                icon="external"
                variant="text"
                onPress={() => open(credit.licenseUrl)}
              />
            </View>
          </Card>
        ))}

        {/* ── AI-generated note ── */}
        <View style={{ gap: spacing.xs }}>
          <AppText
            accessibilityRole="header"
            style={{ fontSize: 18, lineHeight: 24, fontWeight: '600' }}
          >
            {rtl
              ? 'الرسوم التوضيحية المنشأة بالذكاء الاصطناعي'
              : 'AI-generated illustrations'}
          </AppText>
          <AppText muted>
            {rtl
              ? 'يحدّد سجل أصول المشروع الصور المنشأة بالذكاء الاصطناعي بصورة فردية؛ ولا ننسب الصور الأخرى إليها دون تحقق.'
              : 'The project asset manifest identifies AI-generated images individually; other images are not described that way without verification.'}
          </AppText>
        </View>

        {/* ── Error banner ── */}
        {!!error && (
          <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>
            {error}
          </AppText>
        )}
      </Screen>
    </SafeAreaView>
  );
}
