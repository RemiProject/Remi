import { PasswordAccessNotice, usePasswordAccess } from '@/components/account/password-access';
import { useRef, useState } from 'react';
import { FormSheet } from '@/components/ui/form-sheet';
import { router } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { AccountCard, AccountRow, AccountScreen } from '@/components/account/account-ui';
import { DeleteBodyData } from '@/components/delete-body-data';
import { AppText, Button, Card } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { getAuth } from '@/services/auth';
import { googleSignInAvailable } from '@/services/google-sign-in';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { exportPersonalData, googleDeletionProof } from '@/services/account-service';
import { deletionErrorKey } from '@/services/auth-validation';
import { authMessages } from '@/i18n/auth';
import { useRemyTheme } from '@/theme/provider';

export default function PrivacyAccountScreen() {
  return <Privacy key={useAuth().user?.id} />;
}

function Privacy() {
  const access = usePasswordAccess();
  const lock = useRef(false);
  const ar = useLanguage().language === 'ar';
  const [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const [confirmingExport, setConfirmingExport] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Password accounts confirm with the password; Google-only accounts with a fresh Google confirmation.
  const deletion = access.available === true ? 'password' : access.available === false && googleSignInAvailable() ? 'google' : null;
  const download = async () => {
    if (lock.current || access.available == null || (access.available && !password)) return;
    const auth = getAuth(),
      revision = auth.getIdentityRevision();
    let uri: string | undefined;
    lock.current = true;
    setBusy(true);
    setMessage('');
    try {
      if (!FileSystem.cacheDirectory || !(await Sharing.isAvailableAsync())) {
        setMessage(ar ? 'المشاركة غير متاحة على هذا الجهاز.' : 'Sharing is unavailable on this device.');
        return;
      }
      if (revision !== auth.getIdentityRevision()) return;
      const data = await exportPersonalData(access.available ? password : null);
      setPassword('');
      if (revision !== auth.getIdentityRevision()) return;
      uri = FileSystem.cacheDirectory + 'remi-export-' + Date.now() + '.json';
      await FileSystem.writeAsStringAsync(uri, data);
      if (revision === auth.getIdentityRevision())
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: ar ? 'بياناتي في ريمي' : 'My Remi data',
        });
      setConfirmingExport(false);
    } catch {
      setMessage(
        ar
          ? 'تعذّر تصدير البيانات. تحقّق من حسابك والاتصال وحاول مجددًا.'
          : 'Export failed. Check your account and connection, then retry.',
      );
    } finally {
      if (uri)
        await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() =>
          setMessage(ar ? 'تعذّر حذف الملف المؤقت.' : 'Could not delete the temporary file.'),
        );
      setPassword('');
      lock.current = false;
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
          value={ar ? 'كيف يتعامل Remi مع معلوماتك' : 'How Remi handles your information'}
          icon="info"
          onPress={() => router.push('/legal')}
        />
        <AccountRow
          title={ar ? 'حذف الحساب' : 'Delete account'}
          value={ar ? 'حذف حسابك وبياناتك الشخصية نهائيًا' : 'Permanently remove your account and personal data'}
          icon="trash"
          disabled={!deletion}
          danger
          onPress={() => setConfirmingDelete(true)}
        />
      </AccountCard>
      <Card>
        <AppText variant="heading">{ar ? 'تنزيل بياناتي' : 'Download my data'}</AppText>
        <AppText muted>
          {ar
            ? 'ملف JSON منظّم يحتوي بيانات حسابك وبيانات ريمي التي تملكها فقط.'
            : 'A structured JSON file containing your account and user-owned Remi data only.'}
        </AppText>
        <AppText variant="caption" muted>
          {ar
            ? 'قد يتضمن الملف بيانات صحية. اختر وجهة خاصة وموثوقة.'
            : 'This file may include health information. Choose a trusted, private destination.'}
        </AppText>
        {access.available === false && googleSignInAvailable() ? (
          <Button
            label={
              busy
                ? ar
                  ? 'جارٍ التجهيز…'
                  : 'Preparing…'
                : ar
                  ? 'تأكيد الحساب عبر Google وتنزيل بياناتي'
                  : 'Verify with Google and download my data'
            }
            disabled={busy}
            onPress={() => void download()}
          />
        ) : (
          <PasswordAccessNotice access={access} />
        )}
        {access.available && (
          <Button
            label={ar ? 'تنزيل بياناتي' : 'Download my data'}
            disabled={busy}
            onPress={() => {
              setMessage('');
              setConfirmingExport(true);
            }}
          />
        )}
        {!confirmingExport && message ? <AppText accessibilityRole="alert">{message}</AppText> : null}
        {access.available && confirmingExport && (
          <FormSheet
            title={ar ? 'تنزيل بياناتي' : 'Download my data'}
            busy={busy}
            onClose={() => {
              setPassword('');
              setMessage('');
              setConfirmingExport(false);
            }}
            footer={
              <Button
                label={busy ? (ar ? 'جارٍ التجهيز…' : 'Preparing…') : ar ? 'تنزيل بياناتي' : 'Download my data'}
                disabled={busy || !password}
                onPress={() => void download()}
              />
            }
          >
            <FormField
              label={ar ? 'أكّد كلمة المرور' : 'Confirm password'}
              value={password}
              onChangeText={setPassword}
              editable={!busy}
              secureTextEntry
              inputDirection="ltr"
            />
            {message ? <AppText accessibilityRole="alert">{message}</AppText> : null}
          </FormSheet>
        )}
      </Card>
      {/* Always offered here, also for body data saved before consent existed. */}
      <DeleteBodyData />
      <DeleteAccountDialog
        key={confirmingDelete ? 'open' : 'closed'}
        method={deletion ?? 'password'}
        visible={confirmingDelete}
        ar={ar}
        onClose={() => setConfirmingDelete(false)}
      />
    </AccountScreen>
  );
}

function DeleteAccountDialog({
  visible,
  ar,
  method,
  onClose,
}: {
  visible: boolean;
  ar: boolean;
  method: 'password' | 'google';
  onClose: () => void;
}) {
  const auth = useAuth(),
    { colors } = useRemyTheme();
  const lock = useRef(false);
  const [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const say = (key: string) =>
    authMessages[ar ? 'ar' : 'en'][key] ?? (ar ? 'تعذر حذف الحساب. لم يُحذف شيء.' : 'Could not delete the account. Nothing was deleted.');
  const remove = async () => {
    if (lock.current || (method === 'password' && !password)) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      let failure: string | null;
      if (method === 'password') failure = await auth.deleteAccount({ password });
      else {
        // A new challenge every attempt; the proof lives only for this one request.
        const proof = await googleDeletionProof();
        failure = proof ? await auth.deleteAccount(proof) : 'deleteGoogleCancelled';
      }
      if (failure) {
        setPassword('');
        setError(say(failure));
        return;
      }
      onClose();
      router.dismissTo('/more');
    } catch (reason) {
      setError(say(deletionErrorKey(reason)));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  if (!visible) return null;
  const google = method === 'google';
  return (
    <FormSheet
      busy={busy}
      title={ar ? 'حذف الحساب نهائيًا؟' : 'Permanently delete account?'}
      onClose={onClose}
      footer={
        <Button
          label={
            busy
              ? ar
                ? 'جارٍ الحذف…'
                : 'Deleting…'
              : google
                ? ar
                  ? 'التأكيد عبر Google وحذف حسابي'
                  : 'Confirm with Google and delete'
                : ar
                  ? 'احذف حسابي'
                  : 'Delete my account'
          }
          variant="destructive"
          disabled={busy || (!google && !password)}
          onPress={() => void remove()}
        />
      }
    >
      <AppText muted style={{ textAlign: ar ? 'right' : 'left' }}>
        {google
          ? ar
            ? 'سيُحذف ملفك الشخصي وبياناتك وأهدافك وأجهزتك وجلساتك نهائيًا. هذا الحساب بلا كلمة مرور، لذا سيطلب Google تأكيد هويتك الآن.'
            : 'Your profile, personal data, goals, devices, and sign-ins will be permanently removed. This account has no password, so Google will ask you to confirm it is you.'
          : ar
            ? 'سيُحذف ملفك الشخصي وبياناتك وأهدافك وأجهزتك وجلساتك نهائيًا. أدخل كلمة المرور للمتابعة.'
            : 'Your profile, personal data, goals, devices, and sign-ins will be permanently removed. Enter your password to continue.'}
      </AppText>
      {!google && (
        <FormField
          label={ar ? 'كلمة المرور' : 'Password'}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          inputDirection="ltr"
          editable={!busy}
        />
      )}
      {error ? (
        <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.errorText }}>
          {error}
        </AppText>
      ) : null}
    </FormSheet>
  );
}
