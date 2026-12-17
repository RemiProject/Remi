import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Button } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { BLOOM, BLOOM_RADIUS, useBloomPalette } from '@/components/bloom/bloom-theme';

/** Shared presentation primitives for real Add Studio flows; they deliberately contain no persistence or navigation rules. */
export function StudioHeader({ title, action, actionLabel, onAction, rtl = false }: { title: string; action?: 'back' | 'close' | 'cancel'; actionLabel?: string; onAction?: () => void; rtl?: boolean }) {
  const palette = useBloomPalette();
  return <View style={{ minHeight: 52, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
    <View style={{ flex: 1, minWidth: 0, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {action === 'back' && <Pressable accessibilityRole="button" accessibilityLabel={actionLabel ?? (rtl ? 'رجوع' : 'Back')} onPress={onAction} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={21} color={palette.text} rtl={rtl} /></Pressable>}
      <AppText variant="heading" accessibilityRole="header" style={{ flex: 1, color: palette.text }}>{title}</AppText>
    </View>
    {action && action !== 'back' && <Button label={actionLabel ?? (action === 'close' ? (rtl ? 'إغلاق' : 'Close') : (rtl ? 'إلغاء' : 'Cancel'))} variant="text" onPress={onAction ?? (() => {})} />}
  </View>;
}

export function StudioPanel({ children, tone = 'surface' }: { children: ReactNode; tone?: 'surface' | 'peach' | 'blue' | 'mint' }) {
  const palette = useBloomPalette();
  const backgroundColor = tone === 'peach' ? (palette.dark ? '#3A2B36' : '#FFF0EE') : tone === 'blue' ? (palette.dark ? '#1D304C' : '#EAF5FF') : tone === 'mint' ? (palette.dark ? '#1D3A35' : '#EDF8F1') : palette.surface;
  return <View style={{ borderRadius: BLOOM_RADIUS.card, padding: 16, gap: 12, backgroundColor, borderWidth: tone === 'surface' ? 1 : 0, borderColor: palette.hairline }}>{children}</View>;
}

export function StudioSection({ title, children, caption }: { title: string; children: ReactNode; caption?: string }) {
  const palette = useBloomPalette();
  return <View style={{ gap: 10 }}><View style={{ gap: 2 }}><AppText style={{ fontSize: 18, lineHeight: 24, fontWeight: '600', color: palette.text }}>{title}</AppText>{caption && <AppText variant="caption" muted>{caption}</AppText>}</View>{children}</View>;
}

export function StudioChoice({ icon, title, subtitle, selected, onPress, disabled, rtl = false }: { icon: IconName; title: string; subtitle?: string; selected?: boolean; onPress: () => void; disabled?: boolean; rtl?: boolean }) {
  const palette = useBloomPalette();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ minHeight: 58, borderRadius: BLOOM_RADIUS.control, paddingHorizontal: 12, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: selected ? (palette.dark ? '#263A76' : '#EEF1FF') : palette.surfaceSoft, borderWidth: selected ? 2 : 1, borderColor: selected ? palette.cobalt : palette.hairline, opacity: disabled ? 0.5 : pressed ? 0.84 : 1 })}>
    <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: selected ? BLOOM.yellow : palette.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={selected ? BLOOM.navy : palette.text} /></View><View style={{ flex: 1, minWidth: 0 }}><AppText variant="label" style={{ color: palette.text }}>{title}</AppText>{subtitle && <AppText variant="caption" muted numberOfLines={1}>{subtitle}</AppText>}</View>{selected && <Icon name="check" size={18} color={palette.cobalt} />}
  </Pressable>;
}
