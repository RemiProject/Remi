import { Children } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand } from '@/components/brand';
import { CompactNavigationHeader } from '@/components/compact-navigation-header';
import { AppText, Screen } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { APP_VERSION } from '@/data/app-version';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';

const ar = {
  about: '\u062d\u0648\u0644 Remy', back: '\u0631\u062c\u0648\u0639', tagline: '\u0625\u062f\u0627\u0631\u0629 \u0630\u0643\u064a\u0629 \u0644\u0644\u0645\u0637\u0628\u062e', description: '\u0646\u0638\u0651\u0645 \u0645\u0643\u0648\u0646\u0627\u062a \u0645\u0637\u0628\u062e\u0643\u060c \u0648\u062e\u0637\u0637 \u0644\u0648\u062c\u0628\u0627\u062a\u0643\u060c \u0648\u0623\u062f\u0631 \u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u062a\u0633\u0648\u0642\u060c \u0648\u0642\u0644\u0651\u0644 \u0647\u062f\u0631 \u0627\u0644\u0637\u0639\u0627\u0645\u060c \u0643\u0644 \u0630\u0644\u0643 \u0641\u064a \u0645\u0643\u0627\u0646 \u0648\u0627\u062d\u062f.', version: '\u0627\u0644\u0625\u0635\u062f\u0627\u0631',
  legal: '\u0627\u0644\u062e\u0635\u0648\u0635\u064a\u0629 \u0648\u0627\u0644\u0634\u0624\u0648\u0646 \u0627\u0644\u0642\u0627\u0646\u0648\u0646\u064a\u0629', privacy: '\u0633\u064a\u0627\u0633\u0629 \u0627\u0644\u062e\u0635\u0648\u0635\u064a\u0629', terms: '\u0634\u0631\u0648\u0637 \u0627\u0644\u0627\u0633\u062a\u062e\u062f\u0627\u0645',
  credits: '\u062d\u0642\u0648\u0642 \u0627\u0644\u0646\u0634\u0631 \u0648\u0627\u0644\u0625\u0633\u0646\u0627\u062f', images: '\u062d\u0642\u0648\u0642 \u0627\u0644\u0635\u0648\u0631', attribution: '\u0627\u0644\u0625\u0633\u0646\u0627\u062f\u0627\u062a \u0648\u0627\u0644\u062a\u0631\u0627\u062e\u064a\u0635',
  team: '\u0641\u0631\u064a\u0642 \u0627\u0644\u0639\u0645\u0644', meet: '\u0641\u0631\u064a\u0642 \u0627\u0644\u0645\u0634\u0631\u0648\u0639', people: '\u062a\u0639\u0631\u0651\u0641 \u0639\u0644\u0649 \u0641\u0631\u064a\u0642 \u062a\u0637\u0648\u064a\u0631 \u0645\u0634\u0631\u0648\u0639 Remy.',
  info: '\u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0627\u0644\u062a\u0637\u0628\u064a\u0642', platform: '\u0646\u0638\u0627\u0645 \u0627\u0644\u062a\u0634\u063a\u064a\u0644', build: '\u0646\u0648\u0639 \u0627\u0644\u0625\u0635\u062f\u0627\u0631', development: '\u062a\u0637\u0648\u064a\u0631', footer: '\u0637\u064f\u0648\u0651\u0631 \u0644\u062a\u0633\u0647\u064a\u0644 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u0637\u0628\u062e \u0627\u0644\u064a\u0648\u0645\u064a\u0629 \u0648\u0627\u0644\u062d\u062f \u0645\u0646 \u0647\u062f\u0631 \u0627\u0644\u0637\u0639\u0627\u0645.', web: '\u0627\u0644\u0648\u064a\u0628',
} as const;

function Section({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return <View style={{ gap: spacing.sm }}><AppText accessibilityRole="header" muted style={{ fontSize: 13, lineHeight: 18, fontWeight: '500' }}>{title}</AppText>{children}</View>;
}

function Group({ children }: React.PropsWithChildren) {
  const { colors } = useRemyTheme(); const rows = Children.toArray(children).filter(Boolean);
  return <View style={{ overflow: 'hidden', borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>{rows.map((row, index) => <View key={index}>{index > 0 && <View style={{ height: 1, marginStart: 50, marginEnd: spacing.lg, backgroundColor: colors.divider }} />}{row}</View>)}</View>;
}

function AboutRow({ icon, title, subtitle, value, rtl, onPress }: { icon: IconName; title: string; subtitle?: string; value?: string; rtl: boolean; onPress?: () => void }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ minHeight: subtitle ? 64 : 54, paddingHorizontal: spacing.lg, paddingVertical: subtitle ? 10 : spacing.sm, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: pressed ? colors.pressedSurface : colors.surface })}>
    <Icon name={icon} size={21} strokeWidth={1.8} color={colors.primary} />
    <View style={{ flex: 1, minWidth: 0, gap: 3 }}><AppText style={{ fontSize: 15, lineHeight: 21, fontWeight: '400', textAlign: rtl ? 'right' : 'left' }}>{title}</AppText>{subtitle && <AppText muted style={{ fontSize: 12.5, lineHeight: 18, fontWeight: '400', textAlign: rtl ? 'right' : 'left' }}>{subtitle}</AppText>}</View>
    {value ? <AppText muted dir="ltr" style={{ maxWidth: '42%', fontSize: 13.5, lineHeight: 19, fontWeight: '400', textAlign: rtl ? 'left' : 'right' }}>{value}</AppText> : onPress ? <Icon name="chevron" size={17} strokeWidth={1.8} color={colors.textSubtle} rtl={rtl} /> : null}
  </Pressable>;
}

export default function AboutScreen() {
  const { language } = useLanguage(); const rtl = language === 'ar'; const { colors } = useRemyTheme();
  const platform = Platform.select({ ios: 'iOS', android: 'Android', web: rtl ? ar.web : 'Web', default: Platform.OS }) ?? Platform.OS;
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}><Screen rtl={rtl} contentGap={0}><View style={{ marginHorizontal: 2, gap: 18 }}>
    <CompactNavigationHeader title={rtl ? ar.about : 'About Remy'} backLabel={rtl ? ar.back : 'Back'} rtl={rtl} />
    <View style={{ alignItems: 'center', paddingTop: 2, paddingBottom: 4 }}>
      <View style={{ width: 72, height: 72, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.hero }}><Brand kind="logo" height={52} color={colors.onHero} /></View>
      <AppText variant="label" style={{ marginTop: 10, fontSize: 25, lineHeight: 30, fontWeight: '600', textAlign: 'center' }}>Remy</AppText>
      <AppText style={{ marginTop: 4, fontSize: 15, lineHeight: 21, fontWeight: '500', textAlign: 'center' }}>{rtl ? ar.tagline : 'Smart kitchen management'}</AppText>
      <AppText muted style={{ marginTop: 5, maxWidth: 420, fontSize: 13.5, lineHeight: 20, fontWeight: '400', textAlign: 'center' }}>{rtl ? ar.description : 'Manage your ingredients, plan meals, organize shopping, and reduce food waste — all in one place.'}</AppText>
      <View style={{ marginTop: 10, minHeight: 25, paddingHorizontal: 11, paddingVertical: 3, borderRadius: radii.pill, justifyContent: 'center', backgroundColor: colors.surfaceMuted }}><AppText muted dir="ltr" style={{ fontSize: 12, lineHeight: 17, fontWeight: '400', textAlign: 'center' }}>{rtl ? `${ar.version} ${APP_VERSION}` : `Version ${APP_VERSION}`}</AppText></View>
    </View>
    <Section title={rtl ? ar.legal : 'Legal & privacy'}><Group><AboutRow icon="shield" title={rtl ? ar.privacy : 'Privacy policy'} subtitle={rtl ? '\u0643\u064a\u0641 \u0646\u062a\u0639\u0627\u0645\u0644 \u0645\u0639 \u0628\u064a\u0627\u0646\u0627\u062a\u0643 \u0648\u0646\u062d\u0645\u064a\u0647\u0627.' : 'How we handle and protect your data.'} rtl={rtl} onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })} /><AboutRow icon="fileText" title={rtl ? ar.terms : 'Terms of use'} subtitle={rtl ? '\u0625\u0631\u0634\u0627\u062f\u0627\u062a \u0627\u0633\u062a\u062e\u062f\u0627\u0645 Remy.' : 'Guidelines for using Remy.'} rtl={rtl} onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })} /></Group></Section>
    <Section title={rtl ? ar.credits : 'Credits'}><Group><AboutRow icon="images" title={rtl ? ar.images : 'Image credits'} subtitle={rtl ? '\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0635\u0648\u0631 \u0648\u0645\u0624\u0644\u0641\u0648\u0647\u0627 \u0648\u062a\u0631\u0627\u062e\u064a\u0635\u0647\u0627.' : 'Image sources, authors and licenses.'} rtl={rtl} onPress={() => router.push('/image-credits')} /></Group></Section>
    <Section title={rtl ? ar.team : 'Our team'}><Group><AboutRow icon="usersRound" title={rtl ? ar.meet : 'Meet the team'} subtitle={rtl ? ar.people : 'The people behind Remy.'} rtl={rtl} onPress={() => router.push('/team')} /></Group></Section>
    <Section title={rtl ? ar.info : 'App information'}><Group><AboutRow icon="smartphone" title={rtl ? ar.platform : 'Platform'} value={platform} rtl={rtl} />{__DEV__ && <AboutRow icon="layers" title={rtl ? ar.build : 'Build type'} value={rtl ? ar.development : 'Development'} rtl={rtl} />}</Group></Section>
    <View style={{ minHeight: 24, paddingTop: 4, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6 }}><Icon name="heart" size={15} strokeWidth={1.8} color={colors.textSubtle} /><AppText muted style={{ maxWidth: 390, fontSize: 12, lineHeight: 17, fontWeight: '400', textAlign: 'center' }}>{rtl ? ar.footer : 'Developed to simplify everyday kitchen management and reduce food waste.'}</AppText></View>
  </View></Screen></SafeAreaView>;
}
