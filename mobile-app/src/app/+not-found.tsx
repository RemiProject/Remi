import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppText, Button, Screen } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { spacing } from '@/theme/tokens';

/** A link that doesn't match any route: a plain Remy page with one way back, not the framework's default screen. */
export default function NotFoundScreen() {
  const { language } = useLanguage();
  const ar = language === 'ar';
  return <SafeAreaView style={{ flex: 1 }}><Screen rtl={ar} contentGap={spacing.lg}>
    <AppText variant="title" accessibilityRole="header">{ar ? 'هذه الصفحة غير موجودة' : 'This page isn’t here'}</AppText>
    <AppText muted>{ar ? 'ربما انتقل الرابط أو كُتب بشكل مختلف. يمكنك العودة إلى مطبخك.' : 'The link may have moved or been mistyped. You can head back to your kitchen.'}</AppText>
    <Button label={ar ? 'العودة إلى الرئيسية' : 'Back to home'} onPress={() => router.replace('/')} />
  </Screen></SafeAreaView>;
}
