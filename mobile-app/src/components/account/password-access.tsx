import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppText, Button } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { useAuth } from '@/providers/auth-provider';
import { getAuth } from '@/services/auth';

export function usePasswordAccess() {
  const owner = useAuth().user?.id;
  const [state, setState] = useState<{ owner: string; revision: number; value: boolean | null }>();
  const [revision, setRevision] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (!owner) return;
      let active = true;
      void getAuth()
        .authenticatedGraphql<{ hasAccountPassword: boolean }>('query PasswordAccess { hasAccountPassword }')
        .then((data) => {
          if (active) setState({ owner, revision, value: data.hasAccountPassword === true });
        })
        .catch(() => {
          if (active) setState({ owner, revision, value: null });
        });
      return () => {
        active = false;
      };
    }, [owner, revision]),
  );
  return {
    available: state && state.owner === owner && state.revision === revision ? state.value : undefined,
    retry: () => {
      setState(undefined);
      setRevision((n) => n + 1);
    },
  };
}

export function PasswordAccessNotice({ access }: { access: ReturnType<typeof usePasswordAccess> }) {
  const ar = useLanguage().language === 'ar';
  if (access.available === true) return null;
  if (access.available === undefined)
    return <AppText muted>{ar ? 'جارٍ التحقق من طرق الدخول…' : 'Checking sign-in methods…'}</AppText>;
  if (access.available === null)
    return (
      <>
        <AppText accessibilityRole="alert">
          {ar
            ? 'تعذّر التحقق من طرق الدخول. قد يحتاج الخادم إلى تحديث.'
            : 'Could not check sign-in methods. The server may need an update.'}
        </AppText>
        <Button variant="secondary" label={ar ? 'إعادة المحاولة' : 'Retry'} onPress={access.retry} />
      </>
    );
  return (
    <AppText muted>
      {ar
        ? 'لا توجد كلمة مرور لهذا الحساب. لإعدادها، سجّل الخروج واختر «نسيت كلمة المرور؟» باستخدام بريد حسابك. ستظل طريقة الدخول الحالية مرتبطة.'
        : 'This account has no password. To set one, sign out and use Forgot password with your account email. Your existing sign-in method stays connected.'}
    </AppText>
  );
}
