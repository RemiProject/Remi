import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppText, Button, Card, PageHeader, Screen } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';

export function AccountScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const { language } = useLanguage(), rtl = language === 'ar';
  const { colors } = useRemyTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={rtl}><PageHeader title={title} back={<Button label={rtl ? 'رجوع' : 'Back'} icon="back" rtl={rtl} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/more')} />} />{children}</Screen></SafeAreaView>;
}
export function AccountRow({ title, value, icon, onPress, danger = false, disabled = false }: { title: string; value?: string; icon: IconName; onPress?: () => void; danger?: boolean; disabled?: boolean }) {
  const { language } = useLanguage(), rtl = language === 'ar'; const { colors } = useRemyTheme();
  return <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress || disabled} onPress={onPress} style={({ pressed }) => ({ minHeight: 68, paddingVertical: spacing.md, paddingHorizontal: danger ? spacing.md : 0, marginHorizontal: danger ? -spacing.md : 0, borderRadius: danger ? 12 : 0, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: danger ? colors.destructiveSurface : 'transparent', opacity: disabled ? .62 : pressed ? .72 : 1 })}>
    <Icon name={icon} color={danger ? colors.destructive : colors.primary} /><View style={{ flex: 1, gap: 3 }}><AppText variant="label" style={{ textAlign: rtl ? 'right' : 'left', color: danger ? colors.destructive : colors.text }}>{title}</AppText>{value ? <AppText variant="caption" muted style={{ textAlign: rtl ? 'right' : 'left' }}>{value}</AppText> : null}</View>{onPress && !disabled ? <Icon name="chevron" size={16} rtl={rtl} color={danger ? colors.destructive : colors.textSubtle} /> : null}
  </Pressable>;
}
export function AccountCard({ children }: { children: React.ReactNode }) { return <Card>{children}</Card>; }
