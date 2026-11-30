import { View } from 'react-native';
import { AppText, Segmented, uiStyles } from '@/components/ui/core';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { appMessages } from '@/i18n/app';

export function AppearanceControls() {
  const { appearance, setAppearance, error, colors } = useRemyTheme();
  const { language } = useLanguage(); const t = appMessages[language];
  return <View style={uiStyles.stack}>
    <Segmented label={t.appearance} value={appearance} onChange={value => setAppearance(value as 'system' | 'light' | 'dark')}
      options={(['system', 'light', 'dark'] as const).map(value => ({ key: value, label: t[value] }))} />
    {error && <AppText variant="caption" accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ color: colors.errorText }}>
      {language === 'ar' ? 'تعذر حفظ تفضيل المظهر.' : 'Could not save your appearance preference.'}
    </AppText>}
  </View>;
}
