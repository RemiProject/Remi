import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AccountCard, AccountRow, AccountScreen } from '@/components/account/account-ui';
import { PasswordAccessNotice, usePasswordAccess } from '@/components/account/password-access';
import { AppText, Button } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { FormSheet } from '@/components/ui/form-sheet';
import { useLanguage } from '@/providers/language-provider';
import { useAuth } from '@/providers/auth-provider';
import { isEmailAddress, passwordRules } from '@/services/auth-form';
import { changeAccountEmail, changeAccountPassword } from '@/services/account-service';
import { errorMessage } from '@/services/kitchen-api';

export default function AccountSecurityScreen() {
  return <Security key={useAuth().user?.id} />;
}

function Security() {
  const { language } = useLanguage();
  const ar = language === 'ar';
  const auth = useAuth();
  const access = usePasswordAccess();
  const requested = useLocalSearchParams<{ mode?: string }>().mode;
  const [mode, setMode] = useState<'email' | 'password' | null>(
    requested === 'email' || requested === 'password' ? requested : null,
  );
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const validEmail = isEmailAddress(email) && email.trim().toLowerCase() !== auth.user?.email.toLowerCase();
  const strong = Object.values(passwordRules(next)).every(Boolean);
  const valid =
    access.available &&
    current.length > 0 &&
    (mode === 'email' ? validEmail : strong && next !== current && next === confirm);
  function close() {
    setMode(null);
    setEmail('');
    setCurrent('');
    setNext('');
    setConfirm('');
    setMessage('');
  }
  async function submit() {
    if (!valid || lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'email') {
        await changeAccountEmail({ email: email.trim(), password: current });
        close();
        await auth.restore();
        router.push('/verify-email-code');
      } else {
        await changeAccountPassword({ currentPassword: current, newPassword: next });
        close();
        await auth.logout();
      }
    } catch (e) {
      const codes = (e as { codes?: string[] })?.codes;
      setMessage(
        codes?.includes('INVALID_CREDENTIALS')
          ? ar
            ? 'تحقّق من كلمة المرور الحالية.'
            : 'Check your current password.'
          : codes?.includes('EMAIL_TAKEN')
            ? ar
              ? 'هذا البريد غير متاح.'
              : 'This address is unavailable.'
            : errorMessage(e, language),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const password = mode === 'password';
  const title = password
    ? ar
      ? 'تغيير كلمة المرور'
      : 'Change password'
    : ar
      ? 'تغيير البريد الإلكتروني'
      : 'Change email';
  return (
    <AccountScreen title={ar ? 'أمان الحساب' : 'Account security'}>
      <AccountCard>
        <AccountRow
          title={ar ? 'البريد الإلكتروني' : 'Email address'}
          value={auth.user?.email}
          icon="contact"
          disabled={!access.available}
          onPress={() => setMode('email')}
        />
        <AccountRow
          title={ar ? 'كلمة المرور' : 'Password'}
          value={ar ? 'تغيير كلمة المرور بأمان' : 'Change your password'}
          icon="lock"
          disabled={!access.available}
          onPress={() => setMode('password')}
        />
        <AccountRow
          title={ar ? 'الحسابات المرتبطة' : 'Connected accounts'}
          value="Google"
          icon="shield"
          onPress={() => router.push('/connected-accounts')}
        />
        <PasswordAccessNotice access={access} />
      </AccountCard>
      {mode && access.available && (
        <FormSheet
          title={title}
          onClose={close}
          busy={busy}
          footer={
            <>
              {!!message && <AppText accessibilityRole="alert">{message}</AppText>}
              <Button
                label={busy ? (ar ? 'جارٍ الحفظ…' : 'Saving…') : ar ? 'حفظ التغييرات' : 'Save changes'}
                disabled={busy || !valid}
                onPress={() => void submit()}
              />
            </>
          }
        >
          <FormField
            label={ar ? 'كلمة المرور الحالية' : 'Current password'}
            value={current}
            onChangeText={setCurrent}
            secureTextEntry
            autoComplete="current-password"
            editable={!busy}
          />
          {password ? (
            <>
              <FormField
                label={ar ? 'كلمة المرور الجديدة' : 'New password'}
                value={next}
                onChangeText={setNext}
                secureTextEntry
                autoComplete="new-password"
                editable={!busy}
                hint={
                  ar
                    ? 'من ٨ إلى ١٢٨ حرفًا، تشمل حرفًا إنجليزيًا كبيرًا ورقمًا من 0 إلى 9 ورمزًا.'
                    : '8–128 characters including an uppercase English letter, a digit and a symbol.'
                }
                error={
                  next && next === current ? (ar ? 'اختر كلمة مرور مختلفة.' : 'Use a different password.') : undefined
                }
              />
              <FormField
                label={ar ? 'تأكيد كلمة المرور الجديدة' : 'Confirm new password'}
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                editable={!busy}
                autoComplete="new-password"
                error={
                  confirm && confirm !== next
                    ? ar
                      ? 'كلمتا المرور غير متطابقتين.'
                      : 'Passwords do not match.'
                    : undefined
                }
              />
              <AppText muted>
                {ar ? 'ستحتاج إلى تسجيل الدخول مرة أخرى بعد الحفظ.' : 'Sign in again after saving.'}
              </AppText>
            </>
          ) : (
            <FormField
              label={ar ? 'البريد الإلكتروني الجديد' : 'New email address'}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              editable={!busy}
              error={
                email && !validEmail
                  ? ar
                    ? 'أدخل بريدًا صحيحًا مختلفًا.'
                    : 'Enter a different valid address.'
                  : undefined
              }
              hint={ar ? 'ستحتاج إلى تأكيد العنوان الجديد.' : 'You’ll need to verify this address.'}
            />
          )}
        </FormSheet>
      )}
    </AccountScreen>
  );
}
