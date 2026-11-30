import { useEffect, useSyncExternalStore } from 'react';
import { Switch, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText, uiStyles } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { feedback, feedbackSettings, type FeedbackSettings } from '@/services/feedback';
import { useRemyTheme } from '@/theme/provider';

function SettingSwitch({ value, label, onValueChange }: { value: boolean; label: string; onValueChange: (value: boolean) => void }) {
  const { colors } = useRemyTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    scale.set(0.96);
    scale.set(withTiming(1, { duration: 180, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
  }, [reduced, scale, value]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={style}><Switch value={value} accessibilityLabel={label} style={{ direction: 'ltr' }}
    trackColor={{ true: colors.primary, false: colors.surfaceMuted }} onValueChange={onValueChange} /></Animated.View>;
}

/** Sounds and haptics, each on its own switch (iOS's own control: people know what it does). */
export function FeelControls() {
  const settings = useSyncExternalStore(feedbackSettings.subscribe, feedbackSettings.get, feedbackSettings.get);
  const { language } = useLanguage(); const ar = language === 'ar';
  const rows: { key: keyof FeedbackSettings; label: string }[] = [
    { key: 'sounds', label: ar ? 'الأصوات' : 'Sounds' },
    { key: 'haptics', label: ar ? 'الاهتزاز' : 'Haptics' },
  ];
  return <View style={uiStyles.stack}>
    {rows.map(row => <View key={row.key} style={[uiStyles.row, { justifyContent: 'space-between' }]}>
      <AppText variant="label" style={uiStyles.grow}>{row.label}</AppText>
      <SettingSwitch value={settings[row.key]} label={row.label}
        onValueChange={value => { feedbackSettings.set({ [row.key]: value }); if (value) (row.key === 'sounds' ? feedback.tick : feedback.select)(); }} />
    </View>)}
  </View>;
}
