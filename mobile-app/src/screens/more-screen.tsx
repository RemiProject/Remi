import { router } from 'expo-router';
import { Platform, Pressable, View, type ViewStyle } from 'react-native';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Brand } from '@/components/brand';
import { AppText, Badge, Screen } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { APP_VERSION } from '@/data/app-version';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { palette, radii, spacing } from '@/theme/tokens';
import { getAccountProfile } from '@/services/account-service';
import { ActionConfirmDialog } from '@/components/ui/action-confirm-dialog';
import { logoutMessages } from '@/i18n/logout';

type Destination = { id: string; name: string; ar: string; icon: IconName };
const yours: Destination[] = [
  { id: 'shopping', name: 'Shopping list', ar: 'قائمة المشتريات', icon: 'shopping' },
  { id: 'planner', name: 'Meal plan', ar: 'خطة الوجبات', icon: 'mealPlan' },
];
const household: Destination[] = [{ id: 'community', name: 'Household & invitations', ar: 'الأسرة والدعوات', icon: 'community' }];
const preferences: Destination[] = [
  { id: 'notifications', name: 'Notifications', ar: 'الإشعارات', icon: 'bell' },
  { id: 'health', name: 'Nutrition & preferences', ar: 'التغذية والتفضيلات', icon: 'health' },
  { id: 'settings', name: 'Settings', ar: 'الإعدادات', icon: 'sliders' },
];
const information: Destination[] = [
  { id: 'contact', name: 'Help & feedback', ar: 'المساعدة والملاحظات', icon: 'support' },
  { id: 'about', name: 'About Remy', ar: 'حول Remy', icon: 'info' },
];

function openDestination(id: string) {
  if (id === 'contact') return router.push('/contact');
  if (id === 'about') return router.push('/about');
  if (id === 'planner') return router.push('/plan');
  return router.push({ pathname: '/feature', params: { feature: id } });
}

function Surface({ children, elevated = false }: { children: React.ReactNode; elevated?: boolean }) {
  const { colors } = useRemyTheme();
  const depth: ViewStyle = elevated ? Platform.OS === 'web'
    ? { boxShadow: `0 10px 28px ${colors.shadow}` }
    : { shadowColor: palette.Ink, shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 3 } : {};
  return <View style={{ overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...depth }}>{children}</View>;
}

function MoreRow({ title, subtitle, icon, rtl, onPress, unavailable = false, danger = false }: { title: string; subtitle?: string; icon: IconName; rtl: boolean; onPress?: () => void; unavailable?: boolean; danger?: boolean }) {
  const { colors, mode } = useRemyTheme();
  const iconColor = danger ? colors.destructive : unavailable ? colors.textSubtle : mode === 'dark' ? '#AEB8FF' : colors.primary;
  return <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityState={unavailable ? { disabled: true } : undefined}
    disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ minHeight: 64, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
      flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.md, backgroundColor: danger ? colors.destructiveSurface : pressed ? colors.pressedSurface : colors.surface })}>
    <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={21} strokeWidth={1.9} color={iconColor} /></View>
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}><AppText variant="label" style={{ textAlign: rtl ? 'right' : 'left', color: danger ? colors.destructive : unavailable ? colors.textSecondary : colors.text }}>{title}</AppText>
      {subtitle && <AppText variant="caption" muted style={{ textAlign: rtl ? 'right' : 'left' }}>{subtitle}</AppText>}</View>
    {unavailable ? <Badge tone="unavailable" label={rtl ? 'غير متاح' : 'Unavailable'} /> : <Icon name="chevron" size={16} strokeWidth={1.8} color={danger ? colors.destructive : colors.textSubtle} rtl={rtl} />}
  </Pressable>;
}

function Section({ title, items, rtl }: { title: string; items: Destination[]; rtl: boolean }) {
  const { colors } = useRemyTheme();
  return <View style={{ gap: spacing.md }}><AppText style={{ fontSize: 17, lineHeight: 22, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{title}</AppText>
    <Surface>{items.map((item, index) => <View key={item.id}>{index > 0 && <View style={{ height: 1, marginHorizontal: spacing.lg, backgroundColor: colors.divider }} />}
      <MoreRow title={rtl ? item.ar : item.name} icon={item.icon} rtl={rtl} onPress={() => openDestination(item.id)} /></View>)}</Surface></View>;
}

function AccountCard({ rtl }: { rtl: boolean }) {
  const auth = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  useEffect(() => { if (auth.user) void getAccountProfile().then(profile => setAvatarUrl(profile.avatarUrl)).catch(() => undefined); }, [auth.user]);
  const { colors, mode } = useRemyTheme();
  const loading = !auth.ready || auth.busy;
  const title = loading ? (rtl ? 'جارٍ تحميل حسابك…' : 'Loading your account…') : auth.user?.name ?? (rtl ? 'سجّل الدخول إلى Remy' : 'Sign in to Remy');
  const subtitle = auth.user?.email ?? (rtl ? 'زامن مطبخك مع أسرتك' : 'Sync your kitchen with your household');
  return <Pressable accessibilityRole="button" accessibilityLabel={auth.user ? (rtl ? `حساب ${auth.user.name}` : `${auth.user.name} account`) : title}
    accessibilityState={{ disabled: loading }} disabled={loading} onPress={() => router.push({ pathname: '/feature', params: { feature: 'profile' } })}
    style={({ pressed }) => ({ minHeight: 108, padding: spacing.lg, borderRadius: radii.lg, flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.lg,
      backgroundColor: mode === 'dark' ? colors.primarySoft : '#F5F6FF', borderWidth: 1, borderColor: mode === 'dark' ? colors.border : '#D7DCF8', opacity: pressed ? 0.9 : 1 })}>
    <View style={{ width: 58, height: 58, flexShrink: 0, overflow: 'hidden', borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.hero }}>
      {auth.user && avatarUrl ? <Image source={{ uri: avatarUrl }} style={{ width: 58, height: 58 }} contentFit="cover" /> : <Brand kind="mascot" height={42} color={colors.onHero} />}
    </View>
    <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}><AppText style={{ fontSize: 18, lineHeight: 23, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{title}</AppText>
      <AppText variant="caption" muted dir={auth.user ? 'ltr' : undefined} numberOfLines={1} style={{ textAlign: rtl ? 'right' : 'left' }}>{subtitle}</AppText>
      {auth.user && !auth.user.emailVerifiedAt && <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start', paddingTop: spacing.xs }}><Badge tone="warning" label={rtl ? 'البريد غير مؤكّد' : 'Email not verified'} /></View>}
    </View>{!loading && <Icon name="chevron" size={18} strokeWidth={1.9} color={colors.primary} rtl={rtl} />}
  </Pressable>;
}

function AssistantCard({ rtl }: { rtl: boolean }) {
  const { colors, mode } = useRemyTheme();
  return <View style={{ gap: spacing.md }}><AppText style={{ fontSize: 17, lineHeight: 22, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{rtl ? 'مساعد Remy' : 'Remi assistant'}</AppText>
    <Surface elevated><View style={{ minHeight: 82, padding: spacing.lg, flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.md }}>
      <View style={{ width: 44, height: 44, flexShrink: 0, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft }}><Icon name="assistant" size={23} strokeWidth={1.9} color={mode === 'dark' ? '#AEB8FF' : colors.primary} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}><AppText variant="label" style={{ textAlign: rtl ? 'right' : 'left' }}>{rtl ? 'دردشة Remy' : 'Remi Chat'}</AppText>
        <AppText variant="caption" muted style={{ textAlign: rtl ? 'right' : 'left' }}>{rtl ? 'مساعد مطبخك الشخصي' : 'Your personal kitchen companion'}</AppText></View>
      <Badge tone="unavailable" label={rtl ? 'غير متاح' : 'Unavailable'} />
    </View></Surface></View>;
}

export default function MoreScreen() {
  const auth = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const { language } = useLanguage();
  const { colors } = useRemyTheme();
  const rtl = language === 'ar';
  const logoutCopy = logoutMessages[language];
  const confirmLogout = async () => {
    if (logoutBusy) return;
    setLogoutBusy(true); setLogoutError('');
    try { await auth.logout(); }
    catch { setLogoutError(logoutCopy.error); setLogoutBusy(false); }
  };
  return <><Screen rtl={rtl} contentGap={spacing.xl}>
    <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
      <AppText accessibilityRole="header" style={{ fontSize: 28, lineHeight: 34, fontWeight: '800' }}>{rtl ? 'المزيد' : 'More'}</AppText>
      <View style={{ maxWidth: 92, overflow: 'hidden' }}><Brand kind="wordmark" height={22} color={colors.logo} /></View>
    </View>
    <AccountCard rtl={rtl} /><AssistantCard rtl={rtl} />
    <Section title={rtl ? 'أدواتك' : 'Yours'} items={yours} rtl={rtl} />
    <View style={{ gap: spacing.md }}><AppText style={{ fontSize: 17, lineHeight: 22, fontWeight: '700', textAlign: rtl ? 'right' : 'left' }}>{rtl ? 'أسرتك' : 'Your household'}</AppText>
      <Surface>{household.map(item => <MoreRow key={item.id} title={rtl ? item.ar : item.name} icon={item.icon} rtl={rtl} onPress={() => openDestination(item.id)} />)}
        <View style={{ height: 1, marginHorizontal: spacing.lg, backgroundColor: colors.divider }} /><MoreRow title={rtl ? 'اقتران جهاز Remy' : 'Pair a Remy device'} icon="appliance" rtl={rtl} unavailable /></Surface></View>
    <Section title={rtl ? 'التفضيلات' : 'Preferences'} items={preferences} rtl={rtl} />
    <Section title={rtl ? 'المساعدة والمعلومات' : 'Help & information'} items={information} rtl={rtl} />
    {auth.user && <View style={{ paddingTop: spacing.lg }}><Surface><MoreRow danger title={rtl ? 'تسجيل الخروج' : 'Log out'} subtitle={rtl ? 'إنهاء الجلسة على هذا الجهاز' : 'End this session on this device'} icon="logout" rtl={rtl} onPress={() => { setLogoutError(''); setLogoutOpen(true); }} /></Surface></View>}
    <AppText variant="caption" muted style={{ textAlign: 'center', paddingTop: spacing.xs }}>{rtl ? `Remy · الإصدار ${APP_VERSION}` : `Remy · Version ${APP_VERSION}`}</AppText>
  </Screen>
    <ActionConfirmDialog visible={logoutOpen} rtl={rtl} title={logoutCopy.title} description={logoutCopy.description} support={logoutCopy.support}
      cancelLabel={logoutCopy.cancel} confirmLabel={logoutCopy.confirm} loadingLabel={logoutCopy.loading} icon="logout" busy={logoutBusy} error={logoutError || undefined}
      onCancel={() => { if (!logoutBusy) { setLogoutOpen(false); setLogoutError(''); } }} onConfirm={() => { void confirmLogout(); }} />
  </>;
}
