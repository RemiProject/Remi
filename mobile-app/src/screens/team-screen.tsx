import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompactNavigationHeader } from '@/components/compact-navigation-header';
import { AppText, Screen } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { teamMembers, validProfessionalProfile, type TeamMember } from '@/data/team';
import { useLanguage } from '@/providers/language-provider';
import { openExternalUrl } from '@/services/external-url';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';
import { useMemo, useState } from 'react';

const copy = {
  en: { title: 'Project team', heading: 'The Remy team', intro: 'A multidisciplinary team developing a smarter kitchen management experience.', members: 'Team members', error: 'Could not open the profile. Please try again.', footer: 'Developed together to simplify everyday kitchen management.' },
  ar: { title: '\u0641\u0631\u064a\u0642 \u0627\u0644\u0645\u0634\u0631\u0648\u0639', heading: '\u0641\u0631\u064a\u0642 Remy', intro: '\u0641\u0631\u064a\u0642 \u0645\u062a\u0639\u062f\u062f \u0627\u0644\u062a\u062e\u0635\u0635\u0627\u062a \u064a\u0637\u0648\u0651\u0631 \u062a\u062c\u0631\u0628\u0629 \u0623\u0630\u0643\u0649 \u0644\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u0637\u0628\u062e.', members: '\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u0641\u0631\u064a\u0642', error: '\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0627\u0644\u0645\u0644\u0641. \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.', footer: '\u0637\u064f\u0648\u0651\u0631 \u0645\u0639\u064b\u0627 \u0644\u062a\u0633\u0647\u064a\u0644 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u0637\u0628\u062e \u0627\u0644\u064a\u0648\u0645\u064a\u0629.' },
} as const;

function Avatar({ member, name }: { member: TeamMember; name: string }) {
  const { colors } = useRemyTheme(); const size = 60;
  if (member.photo) return <Image source={member.photo} contentFit="cover" accessibilityLabel={name} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceMuted }} />;
  const initials = member.name.en.split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase();
  return <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted }}><AppText variant="label" style={{ fontSize: 18, color: colors.primary }}>{initials}</AppText></View>;
}

function SocialIcon({ platform, member, name, open }: { platform: 'linkedin' | 'github'; member: TeamMember; name: string; open: (url: string) => void }) {
  const { colors, mode } = useRemyTheme(); const url = member.links?.[platform]; const enabled = validProfessionalProfile(platform, url);
  const brandColor = platform === 'linkedin' ? (mode === 'dark' ? '#70B7F0' : '#0A66C2') : (mode === 'dark' ? '#F0F3F6' : '#24292F');
  const platformName = platform === 'linkedin' ? 'LinkedIn' : 'GitHub';
  return <Pressable accessibilityRole="link" accessibilityLabel={enabled ? `${name} ${platformName}` : `${name} ${platformName} profile unavailable`} accessibilityState={{ disabled: !enabled }} disabled={!enabled} onPress={() => enabled && open(url)}
    style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: enabled ? pressed ? .55 : 1 : .38 })}>
    <Icon name={platform} size={21} strokeWidth={1.8} color={enabled ? brandColor : colors.textSubtle} />
  </Pressable>;
}

function MemberRow({ member, language, open }: { member: TeamMember; language: 'en' | 'ar'; open: (url: string) => void }) {
  const rtl = language === 'ar'; const name = member.name[language] || member.name.en; const role = member.role[language] || member.role.en;
  return <View style={{ minHeight: 104, paddingVertical: spacing.md, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
    <Avatar member={member} name={name} />
    <View style={{ flex: 1, minWidth: 0, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
      <AppText style={{ fontSize: 15.5, lineHeight: 21, fontWeight: '500', textAlign: rtl ? 'right' : 'left' }}>{name}</AppText>
      <AppText muted style={{ marginTop: 2, fontSize: 12.5, lineHeight: 18, fontWeight: '400', textAlign: rtl ? 'right' : 'left' }}>{role}</AppText>
      <View style={{ marginStart: -11, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', gap: 2 }}><SocialIcon platform="linkedin" member={member} name={name} open={open} /><SocialIcon platform="github" member={member} name={name} open={open} /></View>
    </View>
  </View>;
}

export default function TeamScreen() {
  const { language } = useLanguage(); const rtl = language === 'ar'; const { colors } = useRemyTheme(); const t = copy[language]; const [error, setError] = useState('');
  const members = useMemo(() => [...teamMembers].sort((a, b) => a.order - b.order), []);
  const open = (url: string) => { setError(''); void openExternalUrl(url).catch(() => setError(t.error)); };
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}><Screen rtl={rtl} contentGap={spacing.xl}>
    <CompactNavigationHeader title={t.title} backLabel={rtl ? '\u0631\u062c\u0648\u0639' : 'Back'} rtl={rtl} fallback="/about" />
    <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm }}><Icon name="usersRound" size={28} color={colors.primary} /><AppText variant="label" accessibilityRole="header" style={{ fontSize: 21, lineHeight: 27, textAlign: 'center' }}>{t.heading}</AppText><AppText muted style={{ maxWidth: 390, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{t.intro}</AppText></View>
    <View style={{ gap: spacing.sm }}><AppText muted accessibilityRole="header" style={{ fontSize: 13, fontWeight: '500' }}>{t.members}</AppText><View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider }}>{members.map((member, index) => <View key={member.id}>{index > 0 && <View style={{ height: 1, marginStart: 76, backgroundColor: colors.divider }} />}<MemberRow member={member} language={language} open={open} /></View>)}</View></View>
    {!!error && <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>{error}</AppText>}
    <View style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}><Icon name="heart" size={15} color={colors.textSubtle} /><AppText muted style={{ maxWidth: 360, fontSize: 12, lineHeight: 17, textAlign: 'center' }}>{t.footer}</AppText></View>
  </Screen></SafeAreaView>;
}
