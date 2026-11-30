import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { goBackOr } from '@/components/ui/back-button';
import { useRemyTheme } from '@/theme/provider';

export function CompactNavigationHeader({ title, backLabel, rtl, fallback = '/more' }: { title: string; backLabel: string; rtl: boolean; fallback?: string }) {
  const { colors } = useRemyTheme();
  return <View style={{ height: 48, justifyContent: 'center', direction: 'ltr' }}>
    <View style={{ position: 'absolute', left: rtl ? undefined : 0, right: rtl ? 0 : undefined, zIndex: 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} hitSlop={4} onPress={() => goBackOr(fallback)} style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .55 : 1 })}><Icon name="back" size={23} strokeWidth={1.8} color={colors.primary} rtl={rtl} /></Pressable>
    </View>
    <AppText variant="label" accessibilityRole="header" style={{ fontSize: 21, lineHeight: 27, fontWeight: '600', textAlign: 'center', paddingHorizontal: 52 }}>{title}</AppText>
  </View>;
}
