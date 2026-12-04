import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, EmptyState, Screen } from '@/components/ui/core';
import { StudioHeader } from '@/components/add-studio/add-studio-ui';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';

/** The compact market app-bar shared by receipt, barcode, and recipe intake flows. */
export function IntakeShell({ title, children }: PropsWithChildren<{ title: string }>) {
  const { user, ready, busy } = useAuth();
  const { language } = useLanguage();
  const { colors } = useRemyTheme();
  const ar = language === 'ar';
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={ar} contentGap={16}>
    <StudioHeader title={title} rtl={ar} action="back" actionLabel={ar ? 'رجوع' : 'Back'} onAction={() => router.canGoBack() ? router.back() : router.replace('/more')} />
    {!ready || busy ? <AppText>{ar ? 'جارٍ التحميل…' : 'Loading…'}</AppText> : !user ? <EmptyState title={ar ? 'سجّل الدخول إلى مطبخك' : 'Sign in to your kitchen'} description={ar ? 'تُحفظ هذه المعلومات مع حساب أسرتك.' : 'This information is saved with your household account.'} action={ar ? 'تسجيل الدخول' : 'Sign in'} onPress={() => router.push('/login')} /> : children}
  </Screen></SafeAreaView>;
}

export function intakeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not complete this action. Check your connection and try again.';
}
