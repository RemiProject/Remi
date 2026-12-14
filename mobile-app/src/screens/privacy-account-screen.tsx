import { PasswordAccessNotice, usePasswordAccess } from '@/components/account/password-access';
import { useState } from 'react';
import { FormSheet } from '@/components/ui/form-sheet';
import { router } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { AccountCard, AccountRow, AccountScreen } from '@/components/account/account-ui';
import { DeleteBodyData } from '@/components/delete-body-data';
import { AppText, Button, Card } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { exportPersonalData } from '@/services/account-service';
import { useRemyTheme } from '@/theme/provider';

export default function PrivacyAccountScreen() {
  const access = usePasswordAccess();
  const ar = useLanguage().language === 'ar';
  const [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const download = async () => {
    setBusy(true);
    setMessage('');
    try {
      const data = await exportPersonalData(password);
      if (!FileSystem.cacheDirectory)
        throw new Error(ar ? 'التنزيل غير متاح على هذا الجهاز.' : 'Downloads are unavailable on this device.');
      const uri = `${FileSystem.cacheDirectory}remy-personal-data.json`;
      await FileSystem.writeAsStringAsync(uri, data);
      if (await Sharing.isAvailableAsync())
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: ar ? 'بيانات Remy الخاصة بي' : 'My Remy data',
        });
      else setMessage(ar ? `تم حفظ الملف: ${uri}` : `Saved to ${uri}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AccountScreen title={ar ? 'الخصوصية والحساب' : 'Privacy & account'}>
      <AppText muted>
        {ar ? 'تحكّم في بياناتك الشخصية ودورة حياة حسابك.' : 'Control your personal data and account lifecycle.'}
      </AppText>
      <AccountCard>
        <AccountRow
          title={ar ? 'سياسة الخصوصية' : 'Privacy policy'}
          value={ar ? 'كيف يتعامل Remy مع معلوماتك' : 'How Remy handles your information'}
          icon="info"
          onPress={() => router.push('/legal')}
        />
        <AccountRow
          title={ar ? 'حذف الحساب' : 'Delete account'}
          value={ar ? 'حذف حسابك وبياناتك الشخصية نهائيًا' : 'Permanently remove your account and personal data'}
          icon="trash"
          disabled={!access.available}
          danger
          onPress={() => setConfirmingDelete(true)}
        />
      </AccountCard>
      <Card>
        <AppText variant="heading">{ar ? 'تنزيل بياناتي' : 'Download my data'}</AppText>
        <AppText muted>
          {ar
            ? 'ملف JSON منظّم يحتوي بيانات حسابك وبيانات Remy التي تملكها فقط.'
            : 'A structured JSON file containing your account and user-owned Remy data only.'}
        </AppText>
        <PasswordAccessNotice access={access} />
        {access.available && (
          <>
            <FormField
              label={ar ? 'أكّد كلمة المرور' : 'Confirm password'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              inputDirection="ltr"
            />
            <Button
              label={busy ? (ar ? 'جارٍ التجهيز…' : 'Preparing…') : ar ? 'تنزيل بياناتي' : 'Download my data'}
              disabled={busy || !password}
              onPress={() => void download()}
            />
          </>
        )}
        {message ? <AppText accessibilityRole="alert">{message}</AppText> : null}
      </Card>
      {/* Always offered here, also for body data saved before consent existed. */}
      <DeleteBodyData />
      <DeleteAccountDialog
        key={confirmingDelete ? 'open' : 'closed'}
        visible={confirmingDelete}
        ar={ar}
        onClose={() => setConfirmingDelete(false)}
      />
    </AccountScreen>
  );
}

function DeleteAccountDialog({ visible, ar, onClose }: { visible: boolean; ar: boolean; onClose: () => void }) {
  const auth = useAuth(),
    { colors } = useRemyTheme();
  const [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const remove = async () => {
    if (!password || busy) return;
    setBusy(true);
    setError('');
    try {
      const failure = await auth.deleteAccount(password);
      if (failure) throw new Error(failure);
      onClose();
      router.dismissTo('/more');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : ar ? 'تعذر حذف الحساب.' : 'Could not delete the account.');
    } finally {
      setBusy(false);
    }
  };
  if (!visible) return null;
  return (
    <FormSheet
      busy={busy}
      title={ar ? 'حذف الحساب نهائيًا؟' : 'Permanently delete account?'}
      onClose={onClose}
      footer={
        <Button
          label={busy ? (ar ? 'جارٍ الحذف…' : 'Deleting…') : ar ? 'احذف حسابي' : 'Delete my account'}
          variant="destructive"
          disabled={busy || !password}
          onPress={() => void remove()}
        />
      }
    >
      <AppText muted style={{ textAlign: ar ? 'right' : 'left' }}>
        {ar
          ? 'سيُحذف ملفك الشخصي وبياناتك وأهدافك وأجهزتك وجلساتك نهائيًا. أدخل كلمة المرور للمتابعة.'
          : 'Your profile, personal data, goals, devices, and sign-ins will be permanently removed. Enter your password to continue.'}
      </AppText>
      <FormField
        label={ar ? 'كلمة المرور' : 'Password'}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        inputDirection="ltr"
        editable={!busy}
      />
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>
          {error}
        </AppText>
      ) : null}
    </FormSheet>
  );
}
