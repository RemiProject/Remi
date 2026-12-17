import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { FormSheet } from '@/components/ui/form-sheet';
import { AppText, Button, Card, Screen } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { Icon, type IconName } from '@/components/ui/icon';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import {
  getAccountProfile,
  removeAvatar,
  updateAccountProfile,
  uploadAvatar,
  type AccountProfile,
} from '@/services/account-service';
import { useRemyTheme } from '@/theme/provider';
import { palette, radii, spacing } from '@/theme/tokens';
import { emailVerificationMessages } from '@/i18n/email-verification';

type Action = 'first' | 'last' | 'phone' | null;

export default function ProfileScreen() {
  const auth = useAuth(),
    { language } = useLanguage(),
    ar = language === 'ar',
    { colors } = useRemyTheme();
  const [profile, setProfile] = useState<AccountProfile | null>(null),
    [action, setAction] = useState<Action>(null),
    [loadError, setLoadError] = useState('');
  useEffect(() => {
    if (auth.user)
      void getAccountProfile()
        .then(setProfile)
        .catch((e) => setLoadError(e instanceof Error ? e.message : String(e)));
  }, [auth.user]);
  if (!auth.ready)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <Screen rtl={ar}>
          <AppText>{ar ? 'جارٍ التحميل…' : 'Loading…'}</AppText>
        </Screen>
      </SafeAreaView>
    );
  if (!auth.user)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <Screen rtl={ar}>
          <Header ar={ar} />
          <Card>
            <AppText>{ar ? 'سجّل الدخول لإدارة حسابك.' : 'Sign in to manage your account.'}</AppText>
            <Button label={ar ? 'تسجيل الدخول' : 'Log in'} onPress={() => router.push('/login')} />
          </Card>
        </Screen>
      </SafeAreaView>
    );
  const current =
    profile && profile.id === auth.user.id
      ? profile
      : {
          id: auth.user.id,
          name: auth.user.name,
          firstName: null,
          lastName: null,
          email: auth.user.email,
          phoneNumber: null,
          emailVerifiedAt: auth.user.emailVerifiedAt,
          avatarUrl: null,
        };
  const names = {
      first: current.firstName ?? current.name.split(/\s+/)[0],
      last: current.lastName ?? current.name.split(/\s+/).slice(1).join(' '),
    },
    initials = (current.firstName ?? current.name)
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen rtl={ar} contentGap={spacing.lg}>
        <Header ar={ar} />
        <View
          style={{
            minHeight: 76,
            direction: ar ? 'rtl' : 'ltr',
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
          }}
        >
          <AvatarEditor key={current.id} profile={current} initials={initials} ar={ar} onProfile={setProfile} />
          <View
            style={{
              flex: 1,
              minWidth: 0,
              justifyContent: 'center',
              alignItems: ar ? 'flex-end' : 'flex-start',
              gap: 2,
            }}
          >
            <AppText
              numberOfLines={2}
              style={{
                fontSize: 19,
                lineHeight: 24,
                fontWeight: '600',
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {current.name}
            </AppText>
            <AppText
              dir="ltr"
              numberOfLines={1}
              ellipsizeMode="middle"
              style={{
                fontSize: 13,
                lineHeight: 18,
                color: colors.textSecondary,
                textAlign: ar ? 'right' : 'left',
              }}
            >
              {current.email}
            </AppText>
            <View
              style={{
                direction: ar ? 'rtl' : 'ltr',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Icon
                name={current.emailVerifiedAt ? 'verified' : 'info'}
                size={14}
                color={current.emailVerifiedAt ? colors.successText : colors.warningText}
              />
              <AppText
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: '500',
                  color: current.emailVerifiedAt ? colors.successText : colors.warningText,
                }}
              >
                {current.emailVerifiedAt
                  ? ar
                    ? 'البريد مؤكّد'
                    : 'Email verified'
                  : ar
                    ? 'البريد غير مؤكّد'
                    : 'Email not verified'}
              </AppText>
            </View>
          </View>
        </View>
        {!current.emailVerifiedAt && (
          <Button
            label={emailVerificationMessages[language].verify}
            variant="secondary"
            onPress={() => router.push('/verify-email-code')}
          />
        )}
        {loadError ? (
          <AppText accessibilityRole="alert" variant="caption" style={{ color: colors.errorText }}>
            {loadError}
          </AppText>
        ) : null}
        <Section title={ar ? 'التفاصيل الشخصية' : 'PERSONAL DETAILS'}>
          <Row
            icon="profile"
            title={ar ? 'الاسم الأول' : 'First name'}
            value={names.first}
            ar={ar}
            onPress={() => setAction('first')}
          />
          <Row
            icon="idCard"
            title={ar ? 'اسم العائلة' : 'Last name'}
            value={names.last || (ar ? 'إضافة اسم العائلة' : 'Add last name')}
            accent={!names.last}
            ar={ar}
            onPress={() => setAction('last')}
          />
          <Row
            icon="phone"
            title={ar ? 'رقم الهاتف' : 'Phone number'}
            value={current.phoneNumber || (ar ? 'إضافة رقم هاتف' : 'Add phone number')}
            accent={!current.phoneNumber}
            ar={ar}
            onPress={() => setAction('phone')}
          />
        </Section>
        <Section title={ar ? 'أمان الحساب' : 'ACCOUNT SECURITY'}>
          <Row
            icon="mail"
            title={ar ? 'عنوان البريد الإلكتروني' : 'Email address'}
            value={current.email}
            ar={ar}
            onPress={() => router.push('/account-security?mode=email')}
          />
          <Row
            icon="lock"
            title={ar ? 'كلمة المرور' : 'Password'}
            value={ar ? 'تغيير كلمة المرور' : 'Change password'}
            ar={ar}
            onPress={() => router.push('/account-security?mode=password')}
          />
          <Row
            icon="link"
            title={ar ? 'الحسابات المرتبطة' : 'Connected accounts'}
            value={ar ? 'إدارة تسجيل الدخول باستخدام Google' : 'Manage Google sign-in'}
            ar={ar}
            onPress={() => router.push('/connected-accounts')}
          />
        </Section>
        <Section title={ar ? 'الخصوصية والبيانات' : 'PRIVACY & DATA'}>
          <Row
            icon="download"
            title={ar ? 'تنزيل بياناتي' : 'Download my data'}
            value={ar ? 'طلب نسخة من بيانات Remy' : 'Request a copy of your Remy data'}
            ar={ar}
            onPress={() => router.push('/privacy-account')}
          />
          <Row
            icon="shield"
            title={ar ? 'الخصوصية والحساب' : 'Privacy & account'}
            value={ar ? 'خيارات الخصوصية وحذف الحساب' : 'Privacy choices and account deletion'}
            ar={ar}
            onPress={() => router.push('/privacy-account')}
          />
        </Section>
        <EditSheet
          key={action ?? 'closed'}
          action={action}
          profile={current}
          ar={ar}
          onClose={() => setAction(null)}
          onProfile={setProfile}
        />
      </Screen>
    </SafeAreaView>
  );
}

function Header({ ar }: { ar: boolean }) {
  const { colors } = useRemyTheme();
  return (
    <View
      style={{
        minHeight: 48,
        direction: ar ? 'rtl' : 'ltr',
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <Pressable
        accessibilityRole="button"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/more'))}
        style={{
          minWidth: 72,
          height: 46,
          direction: ar ? 'rtl' : 'ltr',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        }}
      >
        <Icon name="back" size={18} rtl={ar} />
        <AppText style={{ color: colors.primary }}>{ar ? 'المزيد' : 'More'}</AppText>
      </Pressable>
      <AppText
        variant="heading"
        accessibilityRole="header"
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          textAlign: 'center',
          fontSize: 23,
          lineHeight: 28,
        }}
      >
        {ar ? 'الملف الشخصي' : 'Profile'}
      </AppText>
      <View style={{ minWidth: 72, height: 46, marginStart: 'auto' }} />
    </View>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useRemyTheme();
  return (
    <View style={{ gap: 8 }}>
      <AppText
        style={{
          fontSize: 12,
          lineHeight: 16,
          fontWeight: '600',
          color: colors.textSecondary,
        }}
      >
        {title}
      </AppText>
      <View
        style={{
          overflow: 'hidden',
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        {children}
      </View>
    </View>
  );
}
function Row({
  icon,
  title,
  value,
  ar,
  onPress,
  accent,
}: {
  icon: IconName;
  title: string;
  value: string;
  ar: boolean;
  onPress?: () => void;
  accent?: boolean;
}) {
  const { colors } = useRemyTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 62,
        paddingHorizontal: spacing.md,
        paddingVertical: 10,
        direction: ar ? 'rtl' : 'ltr',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
        backgroundColor: pressed ? colors.pressedSurface : colors.surface,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={20} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText
          style={{
            fontSize: 15,
            lineHeight: 19,
            fontWeight: '600',
            textAlign: ar ? 'right' : 'left',
          }}
        >
          {title}
        </AppText>
        <AppText
          variant="caption"
          numberOfLines={2}
          style={{
            color: accent ? colors.errorText : colors.textSecondary,
            textAlign: ar ? 'right' : 'left',
          }}
        >
          {value}
        </AppText>
      </View>
      {onPress ? <Icon name="chevron" size={16} rtl={ar} color={colors.textSubtle} /> : null}
    </Pressable>
  );
}
function AvatarEditor({
  profile,
  initials,
  ar,
  onProfile,
}: {
  profile: AccountProfile;
  initials: string;
  ar: boolean;
  onProfile: (profile: AccountProfile) => void;
}) {
  const { colors } = useRemyTheme();
  const [progress, setProgress] = useState<number | null>(null);
  const active = useRef(true);
  const lock = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const failed = () =>
    Alert.alert(
      ar ? 'تعذّر تحديث الصورة' : 'Could not update picture',
      ar
        ? 'تحقّق من الاتصال واختر صورة JPEG أو PNG أو WebP بحجم لا يتجاوز ٦ ميغابايت.'
        : 'Check your connection and choose a JPEG, PNG or WebP up to 6 MB.',
    );
  const remove = async () => {
    if (!active.current || lock.current) return;
    lock.current = true;
    setProgress(0);
    try {
      await removeAvatar();
      if (active.current) onProfile({ ...profile, avatarUrl: null });
    } catch {
      if (active.current) failed();
    } finally {
      lock.current = false;
      setProgress(null);
    }
  };
  const choose = async (camera: boolean) => {
    if (!active.current || lock.current) return;
    lock.current = true;
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!active.current) return;
      if (!permission.granted) {
        Alert.alert(ar ? 'اسمح بالوصول من إعدادات الجهاز.' : 'Allow access in device settings.');
        return;
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.82,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.82,
          });
      if (result.canceled || !active.current) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 6 * 1024 * 1024) throw Error();
      setProgress(0);
      const next = await uploadAvatar(asset.uri, setProgress);
      if (active.current) onProfile(next);
    } catch {
      if (active.current) failed();
    } finally {
      lock.current = false;
      setProgress(null);
    }
  };
  const [showOptions, setShowOptions] = useState(false);
  const menu = () => setShowOptions(true);
  const close = () => setShowOptions(false);
  return (
    <>
      {showOptions && (
        <FormSheet title={ar ? 'صورة الملف الشخصي' : 'Profile picture'} busy={false} onClose={close}>
          <Button
            label={ar ? 'اختيار من الصور' : 'Choose from photos'}
            onPress={() => {
              close();
              void choose(false);
            }}
          />
          <Button
            variant="text"
            label={ar ? 'التقاط صورة' : 'Take photo'}
            onPress={() => {
              close();
              void choose(true);
            }}
          />
          {profile.avatarUrl && (
            <Button
              variant="destructive"
              label={ar ? 'إزالة الصورة' : 'Remove picture'}
              onPress={() => {
                close();
                void remove();
              }}
            />
          )}
        </FormSheet>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ar ? 'تغيير صورة الملف الشخصي' : 'Change profile picture'}
        disabled={progress !== null}
        accessibilityState={{ busy: progress !== null }}
        onPress={menu}
        style={{ width: 64, height: 64 }}
      >
        <View
          style={{
            width: 62,
            height: 62,
            overflow: 'hidden',
            borderRadius: 18,
            backgroundColor: palette['Lemon Yellow'],
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {profile.avatarUrl ? (
            <Image
              cachePolicy="none"
              source={{ uri: profile.avatarUrl }}
              style={{ width: 62, height: 62 }}
              contentFit="cover"
            />
          ) : (
            <AppText
              style={{
                fontSize: 22,
                lineHeight: 28,
                fontWeight: '600',
                color: colors.primary,
              }}
            >
              {progress === null ? initials : `${Math.round(progress * 100)}%`}
            </AppText>
          )}
        </View>
        <View
          style={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: 2,
            borderColor: colors.background,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="camera" size={13} color={colors.onPrimary} />
        </View>
      </Pressable>
    </>
  );
}
function EditSheet({
  action,
  profile,
  ar,
  onClose,
  onProfile,
}: {
  action: Action;
  profile: AccountProfile;
  ar: boolean;
  onClose: () => void;
  onProfile: (p: AccountProfile) => void;
}) {
  const parts = profile.name.trim().split(/\s+/);
  const first = profile.firstName ?? parts[0],
    last = profile.lastName ?? parts.slice(1).join(' ');
  const [value, setValue] = useState(
    action === 'first' ? first : action === 'last' ? last : (profile.phoneNumber ?? ''),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const auth = useAuth();
  if (!action) return null;
  const title =
    action === 'phone'
      ? ar
        ? 'رقم الهاتف'
        : 'Phone number'
      : action === 'first'
        ? ar
          ? 'الاسم الأول'
          : 'First name'
        : ar
          ? 'اسم العائلة'
          : 'Last name';
  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      onProfile(
        await updateAccountProfile({
          firstName: action === 'first' ? value : first,
          lastName: action === 'last' ? value : last,
          phoneNumber: action === 'phone' ? value.trim() || null : profile.phoneNumber,
        }),
      );
      await auth.restore();
      onClose();
    } catch {
      setError(ar ? 'تعذّر الحفظ. تحقّق من البيانات والاتصال.' : 'Could not save. Check your details and connection.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <FormSheet
      title={title}
      busy={busy}
      onClose={onClose}
      footer={
        <Button
          label={ar ? 'حفظ' : 'Save'}
          disabled={busy || (action !== 'phone' && !value.trim())}
          onPress={() => void submit()}
        />
      }
    >
      <FormField
        label={title}
        value={value}
        onChangeText={setValue}
        error={error}
        editable={!busy}
        keyboardType={action === 'phone' ? 'phone-pad' : 'default'}
      />
    </FormSheet>
  );
}
