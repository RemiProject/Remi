import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, Switch, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { AppText } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { layout, signatureType } from '@/theme/tokens';
import { Image } from 'expo-image';
import { ingredientImage } from '@/data/ingredient-images';

/**
 * REMI SIGNATURE · shared app primitives. Presentation only: no navigation or persistence rules live here.
 * Text always goes through AppText so DM Sans / IBM Plex Sans Arabic and font scaling apply.
 */
type Role = keyof typeof signatureType;
const strong = (role: Role) => 'fontWeight' in signatureType[role];

export function SigText({ role = 'body', color, style, children, numberOfLines, accessibilityRole }: PropsWithChildren<{ role?: Role; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number; accessibilityRole?: 'header' | 'text' | 'alert' }>) {
  const { colors } = useRemyTheme();
  const { fontWeight: _weight, ...metrics } = signatureType[role] as TextStyle;
  return <AppText variant={strong(role) ? 'label' : 'body'} numberOfLines={numberOfLines} accessibilityRole={accessibilityRole}
    style={[metrics, { color: color ?? colors.text }, style]}>{children}</AppText>;
}

export type Tone = 'brand' | 'amber' | 'lemon' | 'bloom' | 'fresh' | 'neutral';
export function useTone(tone: Tone) {
  const { colors } = useRemyTheme();
  return {
    brand: { fg: colors.brand, bg: colors.brandSoft }, amber: { fg: colors.amberText, bg: colors.amberSoft },
    lemon: { fg: colors.lemonInk, bg: colors.lemonSoft }, bloom: { fg: colors.bloomText, bg: colors.bloomSoft },
    fresh: { fg: colors.freshText, bg: colors.freshSoft }, neutral: { fg: colors.textSecondary, bg: colors.surfaceSoft },
  }[tone];
}

/** Header variants: standard (page title), detail (back + title), modal (title + close). */
export function AppHeader({ variant = 'detail', title, onBack, onClose, actions, backLabel, closeLabel }: { variant?: 'standard' | 'detail' | 'modal'; title: string; onBack?: () => void; onClose?: () => void; actions?: ReactNode; backLabel?: string; closeLabel?: string }) {
  const { colors } = useRemyTheme();
  const { language } = useLanguage(); const ar = language === 'ar';
  const hit = (icon: IconName, label: string, onPress?: () => void) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
    style={({ pressed }) => ({ width: layout.minTouchTarget, height: layout.minTouchTarget, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.pressedSurface : 'transparent' })}>
    <Icon name={icon} size={24} strokeWidth={1.9} color={colors.text} /></Pressable>;
  return <View style={{ minHeight: 56, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 2, marginHorizontal: variant === 'detail' ? -10 : 0 }}>
    {variant === 'detail' && hit('back', backLabel ?? (ar ? 'رجوع' : 'Back'), onBack)}
    <SigText role={variant === 'detail' ? 'detailTitle' : 'title'} accessibilityRole="header" numberOfLines={2} style={{ flex: 1 }}>{title}</SigText>
    {actions}
    {variant === 'modal' && <View style={{ marginEnd: -10 }}>{hit('close', closeLabel ?? (ar ? 'إغلاق' : 'Close'), onClose)}</View>}
  </View>;
}

export function SigButton({ label, onPress, kind = 'primary', icon, disabled = false, busy = false, accessibilityLabel, style }: { label: string; onPress: () => void; kind?: 'primary' | 'tonal' | 'outline' | 'text'; icon?: IconName; disabled?: boolean; busy?: boolean; accessibilityLabel?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useRemyTheme();
  const { language } = useLanguage();
  const off = disabled || busy;
  const fg = off ? colors.textTertiary : kind === 'primary' ? colors.onPrimary : kind === 'outline' ? colors.text : colors.brand;
  const bg = off ? colors.surfaceSoft : kind === 'primary' ? colors.primary : kind === 'tonal' ? colors.brandSoft : 'transparent';
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled: off, busy }} disabled={off} onPress={onPress}
    style={({ pressed }) => [{ minHeight: 50, borderRadius: 14, paddingHorizontal: 16, direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: bg, borderWidth: kind === 'outline' ? 1.5 : 0, borderColor: colors.line, opacity: pressed ? 0.86 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}>
    {icon && <Icon name={icon} size={20} strokeWidth={1.9} color={fg} />}
    <SigText role="button" color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</SigText>
  </Pressable>;
}

/** Segmented control: a raised surface thumb on an input-coloured track, optional icons. */
export function SegmentedControl<K extends string>({ options, value, onChange, label, disabled=false }: { disabled?:boolean; options: readonly { key: K; label: string; icon?: IconName }[]; value: K; onChange: (key: K) => void; label?: string }) {
  const { colors, mode } = useRemyTheme();
  const { language } = useLanguage();
  const {width,fontScale}=useWindowDimensions();
  const showIcon=width>=380 && fontScale<=1.1;
  return <View accessibilityRole="tablist" accessibilityLabel={label} style={{ direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', padding: 4, gap: 4, borderRadius: 16, backgroundColor: colors.inputSurface }}>
    {options.map(option => { const on = option.key === value; return <Pressable key={option.key} accessibilityRole="tab" disabled={disabled} accessibilityState={{ selected: on, disabled }} onPress={() => onChange(option.key)}
      style={{ flex: 1, minHeight: 48, borderRadius: 12, direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6,
        backgroundColor: on ? (mode === 'dark' ? colors.surfaceElevated : colors.surface) : 'transparent', ...(on ? { elevation: 1, shadowColor: '#0B1030', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } } : {}) }}>
      {showIcon && option.icon && <Icon name={option.icon} size={20} strokeWidth={on ? 2 : 1.75} color={on ? colors.brand : colors.textSecondary} />}
      <SigText role={on ? 'bodyStrong' : 'body'} color={on ? colors.text : colors.textSecondary} style={{ fontSize: 15, flexShrink: 1, textAlign: 'center' }}>{option.label}</SigText>
    </Pressable>; })}
  </View>;
}

export function SurfaceCard({ children, style, padded = true }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; padded?: boolean }>) {
  const { colors } = useRemyTheme();
  return <View style={[{ borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, ...(padded ? { padding: 16 } : {}) }, style]}>{children}</View>;
}

export function IconTile({ icon, tone = 'brand', size = 44 }: { icon: IconName; tone?: Tone; size?: number }) {
  const t = useTone(tone);
  return <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.32), backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={Math.round(size * 0.5)} color={t.fg} /></View>;
}

/** A full-width choice row: tinted icon tile, title, one or two supporting lines, chevron. */
export function MethodRow({ icon, tone, title, subtitle, onPress, divider = false, children, disabled }: PropsWithChildren<{ icon: IconName; tone: Tone; title: string; subtitle?: string; onPress: () => void; divider?: boolean; disabled?: boolean }>) {
  const { colors } = useRemyTheme();
  const { language } = useLanguage(); const ar = language === 'ar';
  return <View>
    {divider && <View style={{ height: 1, backgroundColor: colors.line, marginStart: 74 }} />}
    <Pressable accessibilityRole="button" accessibilityLabel={subtitle ? title + '. ' + subtitle : title} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 72, paddingHorizontal: 16, paddingVertical: 14, direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? colors.pressedSurface : 'transparent', opacity: disabled ? 0.5 : 1 })}>
      <IconTile icon={icon} tone={tone} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <SigText role="bodyStrong">{title}</SigText>
        {subtitle && <SigText role="supporting" color={colors.textSecondary}>{subtitle}</SigText>}
        {children}
      </View>
      <Icon name="chevron" size={20} strokeWidth={1.9} color={colors.textTertiary} />
    </Pressable>
  </View>;
}

export function ScopeChip({ icon, label, tone = 'brand' }: { icon: IconName; label: string; tone?: Tone }) {
  const t = useTone(tone); const { language } = useLanguage();
  return <View style={{ alignSelf: 'flex-start', marginTop: 6, direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingStart: 8, paddingEnd: 10, borderRadius: 999, backgroundColor: t.bg }}>
    <Icon name={icon} size={15} strokeWidth={2} color={t.fg} /><SigText role="meta" color={t.fg} style={{ fontWeight: '600', flexShrink:1 }}>{label}</SigText>
  </View>;
}

export function SectionLabel({ children }: PropsWithChildren) {
  const { colors } = useRemyTheme();
  return <SigText role="section" color={colors.textSecondary} accessibilityRole="header">{children}</SigText>;
}

/** Native switch row with a visible description; the whole row toggles. */
export function SwitchRow({ title, description, value, onValueChange, disabled, divider }: { title: string; description?: string; value: boolean; onValueChange: (next: boolean) => void; disabled?: boolean; divider?: boolean }) {
  const { colors, mode } = useRemyTheme();
  const { language } = useLanguage();
  return <View>
    {divider && <View style={{ height: 1, backgroundColor: colors.line, marginStart: 16 }} />}
    <Pressable accessibilityRole="switch" accessibilityLabel={title} accessibilityHint={description} accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={() => onValueChange(!value)}
      style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, opacity: disabled ? 0.55 : 1 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}><SigText role="bodyStrong" style={{ fontWeight: '500' }}>{title}</SigText>{description && <SigText role="supporting" color={colors.textSecondary}>{description}</SigText>}</View>
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} accessibilityElementsHidden importantForAccessibility="no"
        trackColor={{ false: colors.line, true: colors.brand }} thumbColor={value && mode === 'dark' ? colors.onBrandStrong : '#FFFFFF'} ios_backgroundColor={colors.line} />
    </Pressable>
  </View>;
}

/** One row of icon tiles acting as a radio group (storage location and similar). */
export function SelectionTiles<K extends string>({ options, value, onChange, disabled, label }: { options: readonly { key: K; label: string; icon: IconName }[]; value: K | ''; onChange: (key: K) => void; disabled?: boolean; label?: string }) {
  const { colors } = useRemyTheme();
  const { language } = useLanguage();
  const {width,fontScale}=useWindowDimensions();
  const paired=fontScale>1.1 || width<370;
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {options.map(option => { const on = option.key === value; return <Pressable key={option.key} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ checked: on, disabled }} disabled={disabled} onPress={() => onChange(option.key)}
      style={({ pressed }) => ({ flexGrow: 1, flexBasis: paired ? '44%' : 70, minHeight: 76, paddingVertical:10, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4,
        backgroundColor: on ? colors.brandSoft : pressed ? colors.pressedSurface : colors.surface, borderWidth: on ? 2 : 1, borderColor: on ? colors.brand : colors.line })}>
      {on && <View style={{ position: 'absolute', top: 5, end: 5 }}><Icon name="check" size={15} strokeWidth={2.4} color={colors.brand} /></View>}
      <Icon name={option.icon} size={24} strokeWidth={on ? 2 : 1.75} color={on ? colors.brand : colors.textSecondary} />
      <SigText role={on ? 'bodyStrong' : 'body'} color={on ? colors.brand : colors.text} style={{ fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{option.label}</SigText>
    </Pressable>; })}
  </View>;
}

export function FilterChip({ label, selected, onPress, disabled }: { label: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 14, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.brand : pressed ? colors.pressedSurface : 'transparent', borderWidth: selected ? 0 : 1, borderColor: colors.line })}>
    <SigText role={selected ? 'bodyStrong' : 'body'} color={selected ? colors.onBrandStrong : colors.text} style={{ fontSize: 14, lineHeight: 18 }}>{label}</SigText>
  </Pressable>;
}

/** A calm status line for privacy notes, hints and suggestions. */
export function NoteLine({ icon = 'info', children, color }: PropsWithChildren<{ icon?: IconName; color?: string }>) {
  const { colors } = useRemyTheme(); const { language } = useLanguage();
  return <View style={{ direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
    <View style={{ paddingTop: 1 }}><Icon name={icon} size={16} color={colors.textTertiary} /></View>
    <SigText role="meta" color={color ?? colors.textSecondary} style={{ flex: 1 }}>{children}</SigText>
  </View>;
}

/** A real catalogue photo when one exists for the food name; otherwise a neutral tile (never a misleading photo). */
export function FoodThumb({ name, size = 40, radius = 10 }: { name: string; size?: number; radius?: number }) {
  const { colors } = useRemyTheme();
  const source = ingredientImage(name);
  if (!source) return <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="food" size={Math.round(size * 0.5)} color={colors.textTertiary} /></View>;
  return <Image source={source} contentFit="cover" accessibilityIgnoresInvertColors style={{ width: size, height: size, borderRadius: radius }} />;
}

export function StatusMessage({text,error=false}:{text:string;error?:boolean}) {
  const {colors}=useRemyTheme();
  const {language}=useLanguage();
  return <View style={{direction:language==='ar'?'rtl':'ltr',flexDirection:'row',alignItems:'center',padding:12,gap:10,borderRadius:14,backgroundColor:colors.surfaceSoft}}>
    <Icon name={error?'retry':'info'} size={20} color={error?colors.errorText:colors.brand} />
    <AppText accessibilityRole={error?'alert':undefined} accessibilityLiveRegion="polite" style={{flex:1,color:error?colors.errorText:colors.text}}>{text}</AppText>
  </View>;
}
