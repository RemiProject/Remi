import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompactNavigationHeader } from '@/components/compact-navigation-header';
import { AppText, Screen } from '@/components/ui/core';
import { legal, type LegalDoc } from '@/data/legal';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';

/** Privacy and terms remain bundled for offline and pre-auth access. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const { language } = useLanguage(); const rtl = language === 'ar';
  const { colors } = useRemyTheme();
  const text = legal[(doc === 'terms' ? 'terms' : 'privacy') satisfies LegalDoc][language];
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={rtl} contentGap={spacing.lg}>
    <CompactNavigationHeader title={text.title} backLabel={rtl ? 'رجوع' : 'Back'} rtl={rtl} fallback="/" />
    <AppText variant="caption" muted dir="ltr" style={{ textAlign: rtl ? 'right' : 'left' }}>{text.updated}</AppText>
    {text.sections.map(section => <View key={section.heading} style={{ gap: spacing.sm }}>
      <AppText style={{ fontSize: 18, lineHeight: 24, fontWeight: '600' }} accessibilityRole="header">{section.heading}</AppText>
      {section.body.map(paragraph => <AppText key={paragraph} style={{ lineHeight: 25 }}>{paragraph}</AppText>)}
    </View>)}
  </Screen></SafeAreaView>;
}
