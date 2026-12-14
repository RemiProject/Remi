import { useEffect, useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { Redirect, router } from 'expo-router';
import { AppText } from '@/components/ui/core';
import { AuthAction, AuthCheckbox, AuthInput, AuthLink, AuthNotice, AuthShell, AuthSocial, PasswordRule } from '@/components/auth-ui';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { getAuth } from '@/services/auth';
import { authErrorKey } from '@/services/auth-validation';
import { emptyAuthDraft, isEmailAddress, isUsername, normalizeSupportedPhone, passwordRules, validateAuthDraft, type AuthDraft } from '@/services/auth-form';
import { authMessages } from '@/i18n/auth';
import { useRemyTheme } from '@/theme/provider';
import { EmailVerificationFlow } from './email-verification-screen';
import { useLaunch } from '@/components/launch/launch-context';
import { googleSignInAvailable, requestGoogleIdToken } from '@/services/google-sign-in';

type Field = 'firstName' | 'lastName' | 'username' | 'phoneNumber' | 'email' | 'identifier' | 'password';

export default function AuthScreen({ signup = false }: { signup?: boolean }) {
  const auth = useAuth();
  const launch = useLaunch();
  const { language } = useLanguage();
  const { colors } = useRemyTheme();
  const t = authMessages[language];
  const [draft, setDraft] = useState<AuthDraft>(emptyAuthDraft);
  const [errors, setErrors] = useState<Partial<Record<keyof AuthDraft, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [hideRestoredError, setHideRestoredError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleProfile, setGoogleProfile] = useState<{ email: string; existing: boolean } | null>(null);
  const ar = language === 'ar';
  const [needsGoogleRefresh, setNeedsGoogleRefresh] = useState(false);
  const googleCredential = useRef<{ idToken: string; challenge: string } | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);
  const submitting = useRef(false);
  const signupPassword = useRef<string | null>(null);
  const unmounted = useRef(false);
  const inputs = useRef<Partial<Record<Field, TextInputInstance | null>>>({});
  useEffect(() => { unmounted.current = false; return () => { unmounted.current = true; signupPassword.current = null; googleCredential.current = null; }; }, []);

  function change<K extends keyof AuthDraft>(field: K, value: AuthDraft[K]) {
    setDraft(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
    setError(null);
    setHideRestoredError(true);
  }
  async function submit() {
    if (submitting.current || auth.busy || !auth.ready) return;
    const nextErrors = validateAuthDraft(draft, signup);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    submitting.current = true; setBusy(true); setError(null);
    try {
      if (signup) {
        // The request owns this value while it is in flight; do not leave a password in rendered form state.
        const registration = { name: `${draft.firstName.trim()} ${draft.lastName.trim()}`, username: draft.username.trim(), phoneNumber: normalizeSupportedPhone(draft.phoneNumber), email: draft.email.trim(), password: draft.password, languageCode: language };
        setDraft(previous => ({ ...previous, password: '' }));
        await getAuth().register(registration);
        if (unmounted.current) return;
        signupPassword.current = registration.password;
        setVerifying(registration.email);
      } else {
        const identifier = draft.identifier.trim();
        const password = draft.password;
        const result = await auth.loginWithResult({ identifier, password });
        if (result.ok) { setDraft(previous => ({ ...previous, password: '' })); launch.play(); router.replace('/'); }
        else if (result.reason === 'emailNotVerified') {
          setDraft(previous => ({ ...previous, password: '' }));
          router.push(isEmailAddress(identifier) ? { pathname: '/verify-email-code', params: { email: identifier } } : '/verify-email-code');
        }
        else if (result.reason === 'failed') setError(result.error);
      }
    } catch (e) { setError(authErrorKey(e)); }
    finally { submitting.current = false; setBusy(false); }
  }
  async function submitGoogle() {
    if (submitting.current || auth.busy || !auth.ready) {
      setGoogleError(language === 'ar' ? 'انتظر انتهاء التحقق من الجلسة ثم حاول مجدداً.' : 'Please wait for the session check to finish, then try again.');
      return;
    }
    submitting.current = true;
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const service = getAuth();
      const { challenge, nonce } = await service.beginGoogleLogin();
      const idToken = await requestGoogleIdToken(nonce);
      if (unmounted.current) return;
      // Credential Manager also reports some provider failures as cancellation.
      if (!idToken) {
        setGoogleError(language === 'ar'
          ? 'لم يكتمل اختيار حساب Google. إذا لم تظهر قائمة الحسابات، تحقّق من إعدادات Google لهذا الإصدار أو استخدم البريد الإلكتروني.'
          : 'Google account selection did not finish. If no accounts appeared, check Google setup for this build or sign in with email.');
        return;
      }
      try { await service.loginWithGoogle(idToken, challenge); }
      catch (error) {
        if (!(error as { codes?: string[] } | null)?.codes?.includes('GOOGLE_ACCOUNT_NOT_LINKED')) throw error;
        const profile = await service.verifiedGoogleProfile(idToken, challenge);
        if (unmounted.current) return;
        googleCredential.current = { idToken, challenge };
        setNeedsGoogleRefresh(false);
        setErrors({});
        setDraft(previous => previous.email === profile.email && googleProfile
          ? { ...previous, password: '' }
          : { ...emptyAuthDraft, email: profile.email, firstName: profile.firstName, lastName: profile.lastName, username: profile.username });
        setGoogleProfile(profile);
        return;
      }
      await auth.restore();
    } catch (error) {
      const codes = (error as { codes?: string[] } | null)?.codes ?? [];
      if (codes.includes('GOOGLE_EMAIL_PROOF_REQUIRED')) {
        setGoogleError(ar ? 'استخدم تسجيل الدخول بالبريد الإلكتروني لتأكيد هذا العنوان.' : 'Use email sign-in to verify this address.');
        return;
      }
      const unlinked = codes.includes('GOOGLE_ACCOUNT_NOT_LINKED');
      setGoogleError(unlinked
        ? (language === 'ar' ? 'حساب Google هذا غير مرتبط بريمي. استخدم البريد الإلكتروني لتسجيل الدخول أو التسجيل.' : 'This Google account is not linked to Remi. Use email to sign in or register.')
        : (language === 'ar' ? 'تعذّر تسجيل الدخول باستخدام Google. تحقق من الاتصال وحاول مجدداً.' : 'Google sign-in could not finish. Check your connection and try again.'));
    } finally {
      submitting.current = false;
      if (!unmounted.current) setGoogleBusy(false);
    }
  }
  async function finishGoogleProfile() {
    const credential = googleCredential.current;
    if (submitting.current || auth.busy || !googleProfile) return;
    if (!credential) return submitGoogle();
    if (!googleProfile.existing) {
      const invalid: typeof errors = {};
      if (!draft.firstName.trim()) invalid.firstName = 'firstNameInvalid';
      if (!isUsername(draft.username)) invalid.username = 'usernameInvalid';
      if (!normalizeSupportedPhone(draft.phoneNumber)) invalid.phoneNumber = 'phoneInvalid';
      setErrors(invalid);
      if (Object.keys(invalid).length || !draft.consent) return;
    }
    submitting.current = true;
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      if (googleProfile.existing) {
        const password = draft.password;
        setDraft(previous => ({ ...previous, password: '' }));
        await getAuth().linkAndLoginWithGoogle(credential.idToken, credential.challenge, password);
      } else await getAuth().registerWithGoogle({
        ...credential, name: [draft.firstName.trim(), draft.lastName.trim()].filter(Boolean).join(' '),
        username: draft.username.trim(), phoneNumber: normalizeSupportedPhone(draft.phoneNumber), languageCode: language, consent: draft.consent,
      });
      googleCredential.current = null;
      await auth.restore();
    } catch (error) {
      const codes = (error as { codes?: string[] } | null)?.codes ?? [];
      if (codes.some(code => ['INVALID_GOOGLE_CHALLENGE', 'GOOGLE_CREDENTIAL_USED', 'INVALID_GOOGLE_CREDENTIAL', 'GOOGLE_REGISTRATION_CONFLICT'].includes(code))) {
        googleCredential.current = null;
        setNeedsGoogleRefresh(true);
        setGoogleError(ar ? 'أعد اختيار حساب Google لتحديث بيانات الدخول.' : 'Choose your Google account again to refresh this sign-in.');
      } else if (codes.includes('INVALID_CREDENTIALS')) {
        setGoogleError(ar ? 'تحقق من كلمة مرور ريمي وحاول مجدداً.' : 'Check your Remi password and try again.');
      } else if (codes.includes('GOOGLE_LINK_VERIFICATION_REQUIRED')) {
        setGoogleError(ar ? 'أكد بريدك الإلكتروني في ريمي أولاً.' : 'Verify your Remi email first.');
      } else if (codes.includes('GOOGLE_USERNAME_UNAVAILABLE')) {
        setErrors({ username: 'usernameTaken' });
      } else if (codes.includes('GOOGLE_LINK_CONFLICT')) {
        setGoogleError(ar ? 'تعذّر الربط. راجع الحسابات المرتبطة بعد تسجيل الدخول بالبريد.' : 'Unable to link. Sign in with email and check Connected accounts.');
      } else {
        setGoogleError(language === 'ar' ? 'تحقق من البيانات أو ابدأ تسجيل Google مرة أخرى.' : 'Check your profile details or start Google sign-in again.');
      }
    } finally {
      submitting.current = false;
      if (!unmounted.current) setGoogleBusy(false);
    }
  }
  const disabled = busy || googleBusy || auth.busy || !auth.ready;
  if (verifying !== null) return <EmailVerificationFlow start={{ origin: 'signup', email: verifying }} takePassword={() => { const password = signupPassword.current; signupPassword.current = null; return password; }} onCancel={() => { signupPassword.current = null; router.dismissTo('/login'); }} />;
  if (auth.user) return <Redirect href="/" />;

  const field = (key: Field, options: { password?: boolean; placeholder?: string; maxLength?: number } = {}) => <AuthInput key={key} ltr={['identifier', 'email', 'username', 'phoneNumber'].includes(key)} label={t[key]} value={draft[key]} error={errors[key] ? t[errors[key]!] : undefined}
    inputRef={input => { inputs.current[key] = input; }} onChangeText={value => change(key, value)} editable={!disabled}
    autoCapitalize={key === 'firstName' || key === 'lastName' ? 'words' : 'none'} keyboardType={key === 'email' || key === 'identifier' ? 'email-address' : key === 'phoneNumber' ? 'phone-pad' : 'default'}
    autoComplete={key === 'password' ? (signup ? 'new-password' : 'current-password') : key === 'phoneNumber' ? 'tel' : key === 'username' ? 'username' : key === 'email' || key === 'identifier' ? 'email' : key === 'firstName' ? 'given-name' : 'family-name'}
    textContentType={key === 'password' ? (signup ? 'newPassword' : 'password') : key === 'phoneNumber' ? 'telephoneNumber' : key === 'username' ? 'username' : key === 'email' || key === 'identifier' ? 'emailAddress' : key === 'firstName' ? 'givenName' : 'familyName'}
    returnKeyType={key === 'password' ? 'done' : 'next'} onSubmitEditing={() => {
      const order: Field[] = googleProfile ? ['firstName', 'lastName', 'username', 'phoneNumber'] : signup ? ['firstName', 'lastName', 'username', 'phoneNumber', 'email', 'password'] : ['identifier', 'password'];
      const next = order.includes(key) ? order[order.indexOf(key) + 1] : undefined;
      if (next) inputs.current[next]?.focus(); else if (!googleProfile) void submit();
    }} {...options} />;
  const rules = passwordRules(draft.password);
  if (googleProfile) return <AuthShell key="google" title={googleProfile.existing ? (ar ? 'ربط حساب Google' : 'Link Google') : (ar ? 'أكمل ملفك الشخصي' : 'Complete your profile')} subtitle={googleProfile.existing
    ? (ar ? 'أدخل كلمة مرور ريمي لتأكيد ملكيتك وربط الحسابين.' : 'Confirm your Remi password to link Google to your existing account.')
    : (ar ? 'أضف بيانات حساب ريمي.' : 'Add your Remi account details.')} onBack={() => {
    if (disabled) return;
    googleCredential.current = null;
    setGoogleProfile(null);
    setDraft(emptyAuthDraft);
    setErrors({});
    setGoogleError(null);
  }}>
    <AuthInput label={t.email} value={googleProfile.email} editable={false} ltr />
    {googleProfile.existing ? <>
      {field('password', { password: true, maxLength: 128 })}
      <AuthLink label={t.forgotPassword} disabled={disabled} onPress={() => router.push('/forgot-password')} />
    </> : <>
    {field('firstName', { maxLength: 50 })}
    {field('lastName', { maxLength: 49 })}
    {field('username', { maxLength: 30 })}
    {field('phoneNumber', { maxLength: 18 })}
    <AuthCheckbox checked={draft.consent} disabled={disabled} onChange={value => change('consent', value)}>
      <AppText>{t.agreePrefix} <AppText onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })} style={{ color: colors.primary }}>{t.terms}</AppText> {t.and} <AppText onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })} style={{ color: colors.primary }}>{t.privacy}</AppText>.</AppText>
    </AuthCheckbox>
    </>}
    {googleError && <AuthNotice>{googleError}</AuthNotice>}
    <AuthAction label={googleBusy ? t.wait : needsGoogleRefresh ? (ar ? 'إعادة اختيار حساب Google' : 'Choose Google account again') : googleProfile.existing ? (ar ? 'ربط الحساب وتسجيل الدخول' : 'Link and sign in') : t.signup} busy={googleBusy} disabled={disabled || (!needsGoogleRefresh && (googleProfile.existing ? !draft.password : !draft.consent))} onPress={() => { void finishGoogleProfile(); }} />
  </AuthShell>;
  return <AuthShell title={signup ? t.signupTitle : t.loginTitle} subtitle={signup ? t.signupIntro : t.intro} onBack={signup ? () => { if (!busy) router.replace('/login'); } : undefined}>
    {!auth.ready ? <AppText>{t.restoring}</AppText> : <>
      <AuthSocial onGoogle={googleSignInAvailable() ? () => { void submitGoogle(); } : undefined} busy={googleBusy || auth.busy || busy} />
      {googleError && <AuthNotice>{googleError}</AuthNotice>}
      {signup ? <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}><View style={{ flex: 1, minWidth: 140 }}>{field('firstName', { maxLength: 50, placeholder: t.firstNamePlaceholder })}</View><View style={{ flex: 1, minWidth: 140 }}>{field('lastName', { maxLength: 50, placeholder: t.lastNamePlaceholder })}</View></View> : field('identifier', { maxLength: 254, placeholder: t.identifierPlaceholder })}
      {signup && field('username', { maxLength: 30, placeholder: t.usernamePlaceholder })}
      {signup && field('phoneNumber', { maxLength: 18, placeholder: t.phoneNumberPlaceholder })}
      {signup && field('email', { maxLength: 254, placeholder: 'you@example.com' })}
      {field('password', { password: true, maxLength: 128, placeholder: signup ? t.passwordPlaceholder : t.loginPasswordPlaceholder })}
      {signup && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 }}>{Object.entries(rules).map(([key, valid]) => <PasswordRule key={key} label={t[`rule_${key}`]} valid={valid} />)}</View>}
      {!signup && <View style={{ alignItems: language === 'ar' ? 'flex-start' : 'flex-end', marginTop: -8 }}><AuthLink label={t.forgotPassword} disabled={disabled} onPress={() => router.push('/forgot-password')} /></View>}
      {signup && <AuthCheckbox checked={draft.consent} error={errors.consent ? t[errors.consent] : undefined} disabled={disabled} onChange={value => change('consent', value)}>
        <AppText style={{ fontSize: 13, lineHeight: 20 }}>{t.agreePrefix} <AppText onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })} style={{ color: colors.primary, fontWeight: '700' }}>{t.terms}</AppText> {t.and} <AppText onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })} style={{ color: colors.primary, fontWeight: '700' }}>{t.privacy}</AppText>.</AppText>
      </AuthCheckbox>}
      {(error || (!signup && !hideRestoredError && auth.error)) && <AuthNotice>{t[error ?? auth.error!]}</AuthNotice>}
      <AuthAction label={busy || auth.busy ? t.wait : signup ? t.signup : t.login} disabled={disabled} busy={busy || auth.busy} onPress={() => void submit()} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6 }}><AppText muted style={{ fontSize: 13 }}>{signup ? t.haveAccount : t.newHere}</AppText><AuthLink label={signup ? t.login : t.signup} disabled={disabled} onPress={() => router.replace(signup ? '/login' : '/signup')} /></View>
      {!signup && auth.error && <AuthLink label={t.retry} disabled={disabled} onPress={() => void auth.restore()} />}
    </>}
  </AuthShell>;
}
