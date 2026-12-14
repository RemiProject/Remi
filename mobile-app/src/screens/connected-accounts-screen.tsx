import { GoogleLogo } from '@/components/auth-ui';
import { View } from 'react-native';
import { PasswordAccessNotice, usePasswordAccess } from '@/components/account/password-access';
import { useEffect, useRef, useState } from 'react';
import { AccountCard, AccountScreen } from '@/components/account/account-ui';
import { AppText, Button } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { useLanguage } from '@/providers/language-provider';
import { useAuth } from '@/providers/auth-provider';
import { getAuth } from '@/services/auth';
import { googleSignInAvailable, requestGoogleIdToken } from '@/services/google-sign-in';

export default function ConnectedAccountsScreen() {
  return <Connection key={useAuth().user?.id} />;
}
function Connection() {
  const access = usePasswordAccess();
  const lock = useRef(false);
  const ar = useLanguage().language === 'ar';
  const userId = useAuth().user?.id;
  const [linked, setLinked] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!userId) return;
    let active = true;
    void getAuth()
      .authenticatedGraphql<{ googleAccountLinked: boolean }>('{ googleAccountLinked }')
      .then((data) => {
        if (active) setLinked(data.googleAccountLinked);
      })
      .catch(() => {
        if (active) setMessage(ar ? 'تعذّر تحميل حالة الحساب.' : 'Could not load the connection status.');
      });
    return () => {
      active = false;
    };
  }, [userId, ar]);

  async function changeLink() {
    if (lock.current || !access.available || busy || !password || linked === null || !userId) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    const currentPassword = password;
    const revision = getAuth().getIdentityRevision();
    try {
      const auth = getAuth();
      if (linked) {
        await auth.authenticatedGraphql('mutation($password:String!){unlinkGoogleAccount(password:$password)}', {
          password: currentPassword,
        });
        setLinked(false);
      } else {
        const {
          beginGoogleLink: { challenge, nonce },
        } = await auth.authenticatedGraphql<{ beginGoogleLink: { challenge: string; nonce: string } }>(
          'mutation{beginGoogleLink{challenge nonce}}',
        );
        const idToken = await requestGoogleIdToken(nonce);
        if (!idToken || revision !== auth.getIdentityRevision()) return;
        await auth.authenticatedGraphql(
          'mutation($password:String!,$idToken:String!,$challenge:String!){linkGoogleAccount(password:$password,idToken:$idToken,challenge:$challenge)}',
          { password: currentPassword, idToken, challenge },
        );
        setLinked(true);
      }
      setPassword('');
    } catch (error) {
      const last = (error as { codes?: string[] } | null)?.codes?.includes('LAST_AUTH_METHOD');
      setMessage(
        last
          ? ar
            ? 'أضف كلمة مرور قبل فصل Google.'
            : 'Add a password before disconnecting Google.'
          : ar
            ? 'تعذّر تغيير الارتباط. تحقق من كلمة المرور وحاول مجدداً.'
            : 'Could not change the connection. Check your password and try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <AccountScreen title={ar ? 'الحسابات المرتبطة' : 'Connected accounts'}>
      <AccountCard>
        <View style={{ flexDirection: ar ? 'row-reverse' : 'row', gap: 12, alignItems: 'center' }}>
          <GoogleLogo />
          <AppText variant="heading">Google</AppText>
        </View>
        <AppText muted>
          {linked === null
            ? ar
              ? 'الحالة غير متاحة'
              : 'Status unavailable'
            : linked
              ? ar
                ? 'مرتبط'
                : 'Connected'
              : ar
                ? 'غير مرتبط'
                : 'Not connected'}
        </AppText>
        <AppText muted>
          {ar
            ? 'ربط Google يتيح تسجيل الدخول ولا يؤكّد بريد ريمي تلقائيًا. يجب الاحتفاظ بطريقة دخول واحدة على الأقل.'
            : 'Google sign-in does not verify your Remi email. Keep at least one sign-in method connected.'}
        </AppText>
        <PasswordAccessNotice access={access} />
        {access.available && linked !== null && (linked || googleSignInAvailable()) && (
          <>
            <FormField
              label={ar ? 'كلمة مرور ريمي الحالية' : 'Current Remi password'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!busy}
            />
            <Button
              label={linked ? (ar ? 'افصل Google' : 'Disconnect Google') : ar ? 'اربط Google' : 'Connect Google'}
              disabled={busy || !password}
              onPress={() => {
                void changeLink();
              }}
            />
          </>
        )}
        {!!message && <AppText accessibilityRole="alert">{message}</AppText>}
      </AccountCard>
    </AccountScreen>
  );
}
