import { Children, createContext, useContext, useEffect, useState, type PropsWithChildren, type Ref, type ReactElement } from 'react';
import { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance, type RefreshControlProps, type TextProps, type TextStyle, type ViewProps, type TextInputProps } from 'react-native';
import { useRemyTheme } from '@/theme/provider';
import { useRemyFonts } from '@/theme/fonts';
import { layout, radii, spacing, typography } from '@/theme/tokens';
import Animated, { cubicBezier, useAnimatedStyle, useSharedValue, useReducedMotion, withTiming, Easing } from 'react-native-reanimated';
import { useLanguage } from '@/providers/language-provider';
import { Icon, type IconName } from './icon';
import { BackButton } from './back-button';
import { feedback } from '../../services/feedback';

type TextVariant = 'title' | 'heading' | 'body' | 'caption' | 'label' | 'brand' | 'figure' | 'cardTitle';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const ScreenDirection = createContext<boolean | undefined>(undefined);
const ScreenGutter = createContext<number>(spacing.lg);
/** Space the floating tab bar covers at the bottom of a tab screen. Provided by the tab layout; zero everywhere else. */
export const TabBarClearance = createContext<number>(0);
export const ScreenDirectionProvider = ScreenDirection.Provider;
/** Space the floating tab bar takes at the bottom, for screens that draw edge to edge. */
export const useBottomNavigationInset = () => useContext(TabBarClearance);
export const useScreenGutter = () => useContext(ScreenGutter);
export const screenGutterForWidth = (width: number) => width >= layout.tabletBreakpoint ? spacing.xl : spacing.lg;
export function AppText({ variant = 'body', muted = false, style, dir, ...props }: TextProps & { variant?: TextVariant; muted?: boolean; dir?: 'rtl' | 'ltr' }) {
  const { colors } = useRemyTheme();
  const fonts = useRemyFonts();
  const rtl = useContext(ScreenDirection);
  const { language } = useLanguage();
  const cut = variant === 'brand' || variant === 'title' || variant === 'figure' ? fonts.brand : variant === 'heading' || variant === 'cardTitle' ? fonts.heading : variant === 'label' ? fonts.label : fonts.body;
  const requestedStyle: TextStyle = { ...textStyles[variant], ...(StyleSheet.flatten(style) ?? {}) };
  const size = requestedStyle.fontSize ?? typography.body?.fontSize ?? 16;
  // A style that overrides only the point size must not inherit a shorter line box.
  const lineHeight = Math.max(requestedStyle.lineHeight ?? 0, Math.ceil(size * (language === 'ar' ? 1.52 : 1.22)));
  const rawWeight = requestedStyle.fontWeight ?? '400';
  const weight = rawWeight === 'bold' ? 700 : rawWeight === 'normal' ? 400 : Number(rawWeight) || 400;
  const arabicFamily = weight >= 700 ? fonts.arabicBold : weight >= 600 ? fonts.arabicSemibold : weight >= 500 ? fonts.arabicMedium : fonts.arabicRegular;
  const hasCustomFamily = !!requestedStyle.fontFamily;
  const family = language === 'ar' && !hasCustomFamily ? arabicFamily : cut;
  const arabicStaticFace = language === 'ar' && fonts.ready && !hasCustomFamily;
  // Static cuts carry their own weight; asking iOS for a heavier weight of a one-face family falls back to the system font.
  const display = variant !== 'body' && variant !== 'caption' && fonts.ready;
  // Native RTL layouts mirror physical alignment; keep layout physical and paragraph direction explicit.
  return <Text {...props} {...(dir && Platform.OS === 'web' ? { dir } : {})} style={[textStyles[variant], { fontFamily: family, ...(display && language !== 'ar' ? { fontWeight: '400' as const, letterSpacing: tracking[variant] ?? 0 } : {}), color: muted ? colors.textSecondary : colors.text, textAlign: 'auto' }, rtl !== undefined && { textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' }, dir && { writingDirection: dir }, Platform.OS !== 'web' && { direction: 'ltr' }, style, { lineHeight }, language === 'ar' && { letterSpacing: 0, includeFontPadding: true }, arabicStaticFace && { fontWeight: '400' }]} />;
}
export function PageHeader({ title, subtitle, subtitleDirection, action, back, compact = false }: { title: string; subtitle?: string; subtitleDirection?: 'rtl' | 'ltr'; action?: React.ReactNode; back?: React.ReactNode; compact?: boolean }) {
  if (compact) return <View style={{ minHeight: layout.headerHeight, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
    <View style={{ minWidth: layout.minTouchTarget }}>{back}</View>
    <AppText variant="heading" accessibilityRole="header" style={{ flex: 1, textAlign: 'center' }}>{title}</AppText>
    <View style={{ minWidth: layout.minTouchTarget, maxWidth: '36%' }}>{action}</View>
  </View>;
  return <View style={{ gap: spacing.xs }}>{back && <View testID="page-header-back" style={{ alignItems: 'flex-start', marginBottom: spacing.sm }}>{back}</View>}<View style={[uiStyles.row, { flexWrap: 'wrap' }]}>
    <AppText variant="title" accessibilityRole="header" style={uiStyles.grow}>{title}</AppText>{action}
  </View>{subtitle && <AppText muted dir={subtitleDirection}>{subtitle}</AppText>}</View>;
}
export function Screen({ children, rtl, scrollRef, footer, refreshControl, contentGap = spacing.xl, reserveTabBar = false, topColor }: PropsWithChildren<{ rtl?: boolean; scrollRef?: Ref<ScrollViewInstance>; footer?: React.ReactNode; refreshControl?: ReactElement<RefreshControlProps>; contentGap?: number; reserveTabBar?: boolean; topColor?: string }>) {
  const { colors } = useRemyTheme();
  const { width } = useWindowDimensions();
  const gutter = screenGutterForWidth(width);
  const tabSpace = useContext(TabBarClearance);
  const clearance = reserveTabBar ? 0 : tabSpace;
  return <ScreenDirectionProvider value={rtl}><ScreenGutter.Provider value={gutter}><View style={{ flex: 1, marginBottom: reserveTabBar ? tabSpace : 0, overflow: 'hidden', backgroundColor: colors.background }}>{topColor && <View pointerEvents="none" testID="screen-top-bounce" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%', backgroundColor: topColor }} />}<ScrollView ref={scrollRef} automaticallyAdjustContentInsets={false} contentInsetAdjustmentBehavior="never" refreshControl={refreshControl} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
    contentContainerStyle={[styles.screen, { gap: contentGap, paddingHorizontal: gutter, paddingBottom: Math.max(spacing.xxl, clearance ? clearance + spacing.lg : 0), ...(topColor && { backgroundColor: colors.background }) }, rtl !== undefined && { direction: rtl ? 'rtl' : 'ltr' }]}>{children}</ScrollView>{footer && <View style={{ width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: gutter, paddingVertical: spacing.md, backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.divider }}>{footer}</View>}</View></ScreenGutter.Provider></ScreenDirectionProvider>;
}
export function Card({ style, ...props }: ViewProps) {
  const { colors } = useRemyTheme();
  return <View {...props} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]} />;
}
export function SectionHeader({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return <View style={[uiStyles.row, { flexWrap: 'wrap' }]}><AppText variant="heading" accessibilityRole="header" style={uiStyles.grow}>{title}</AppText>
    {action && onPress && <Button label={action} onPress={onPress} variant="text" />}</View>;
}
export function Button({ label, accessibilityLabel, onPress, variant = 'primary', icon, disabled = false, rtl }: {
  label: string; accessibilityLabel?: string; onPress?: () => void; variant?: 'primary' | 'secondary' | 'neutral' | 'text' | 'destructive' | 'dangerText'; icon?: IconName; disabled?: boolean; rtl?: boolean;
}) {
  const { colors } = useRemyTheme();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const feedback = (down: boolean) => { setPressed(down); scale.set(withTiming(down && !reduced ? 0.98 : 1, { duration: 120, easing: Easing.bezier(0.23, 1, 0.32, 1) })); };
  const color = disabled ? colors.disabledText : variant === 'primary' ? colors.onPrimary : variant === 'destructive' ? colors.onDestructive : variant === 'dangerText' ? colors.destructive : variant === 'neutral' ? colors.text : colors.primary;
  const textual = variant === 'text' || variant === 'dangerText';
  // A text button with a back arrow is the header back control; render the shared pill so every screen matches.
  if (icon === 'back' && variant === 'text') return <BackButton label={label} rtl={rtl} disabled={disabled} onPress={onPress} />;
  // Text buttons keep a 48pt touch area through hitSlop instead of reserving it visually, so a heading's "See all"
  // or a card's last link doesn't push the layout apart.
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} onPressIn={() => feedback(true)} onPressOut={() => feedback(false)}
    hitSlop={textual ? { top: 8, bottom: 8, left: 4, right: 4 } : undefined} pressRetentionOffset={16}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={[styles.button, pressStyle, textual && { minHeight: layout.minTouchTarget, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm }, icon === 'back' && { alignSelf: 'flex-start' }, !textual && { borderRadius: radii.control }, {
      backgroundColor: disabled ? colors.disabledSurface : variant === 'primary' ? (pressed ? colors.primaryPressed : colors.primary) : variant === 'destructive' ? colors.destructive : pressed ? colors.pressedSurface : variant === 'secondary' ? colors.primarySoft : variant === 'neutral' ? colors.surfaceMuted : 'transparent',
      borderColor: focused ? colors.focusBorder : 'transparent',
      borderWidth: focused ? 3 : 2,
    }]}>
    {icon && <Icon name={icon} color={color} size={18} rtl={rtl} />}
    <AppText variant="label" style={{ color, flexShrink: 1, textAlign: 'center', textDecorationLine: focused ? 'underline' : 'none' }}>{label}</AppText>
  </AnimatedPressable>;
}
export function Badge({ label, tone = 'info' }: { label: string; tone?: 'info' | 'warning' | 'success' | 'unavailable' | 'error' }) {
  const { colors } = useRemyTheme();
  const backgrounds = { info: colors.surfaceMuted, warning: colors.warningSurface, success: colors.successSurface, unavailable: colors.unavailableSurface, error: colors.errorSurface };
  const foregrounds = { info: colors.textSecondary, warning: colors.warningText, success: colors.successText, unavailable: colors.unavailableText, error: colors.errorText };
  return <View style={[styles.badge, { backgroundColor: backgrounds[tone] }]}><AppText variant="caption" style={{ color: foregrounds[tone], textAlign: 'center' }}>{label.replace(/ /g, '\u00a0')}</AppText></View>;
}
export function Chip({ label, selected, onPress, disabled = false }: { label: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  const { colors } = useRemyTheme();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  // Press feedback on press-in as a CSS transition; the selection tick lands with the change it causes.
  return <AnimatedPressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={() => { feedback.select(); onPress(); }}
    onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} pressRetentionOffset={16}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={[styles.chip, { backgroundColor: disabled ? colors.disabledSurface : pressed ? colors.pressedSurface : selected ? colors.selectedSurface : colors.surface,
      borderColor: focused ? colors.focusBorder : selected ? colors.selectedBorder : colors.border, borderWidth: focused ? 3 : 1.5,
      transform: [{ scale: pressed && !reduced ? 0.96 : 1 }], transitionProperty: 'transform', transitionDuration: '120ms', transitionTimingFunction: EASE_OUT }]}>
    <AppText variant="label" style={{ color: disabled ? colors.disabledText : selected ? colors.selectedText : colors.textSecondary, flexShrink: 1 }}>{label}</AppText>
  </AnimatedPressable>;
}
export function SearchField({ onFocus, onBlur, style, ...props }: TextInputProps) {
  const { colors } = useRemyTheme();
  const fonts = useRemyFonts();
  const { language } = useLanguage();
  const [focused, setFocused] = useState(false);
  return <View style={[styles.search, { direction: language === 'ar' ? 'rtl' : 'ltr', backgroundColor: props.editable === false ? colors.disabledSurface : colors.inputSurface, borderColor: focused ? colors.focusBorder : colors.inputBorder, borderWidth: focused ? 2 : 1 }]}>
    <Icon name="search" color={colors.textSubtle} size={20} />
    <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? props.placeholder ?? (language === 'ar' ? 'بحث' : 'Search')} placeholderTextColor={colors.placeholder}
      onFocus={(event) => { setFocused(true); onFocus?.(event); }} onBlur={(event) => { setFocused(false); onBlur?.(event); }}
      style={[{ flex: 1, minHeight: layout.fieldHeight, minWidth: 0, fontSize: typography.body?.fontSize, fontFamily: language === 'ar' ? fonts.arabicRegular : fonts.body, color: colors.text, textAlign: language === 'ar' ? 'right' : 'left', writingDirection: language === 'ar' ? 'rtl' : 'ltr' }, style]} />
  </View>;
}
export function EmptyState({ title, description, action, onPress }: { title: string; description: string; action?: string; onPress?: () => void }) {
  return <View style={{ gap: spacing.md, paddingVertical: spacing.xl }}><AppText variant="heading">{title}</AppText><AppText muted>{description}</AppText>
    {action && onPress && <Button label={action} onPress={onPress} />}
  </View>;
}
export function ActionRow({ title, subtitle, icon, leading, trailing, subtitleStyle, subtitleDirection, subtitleNumberOfLines, rtl, children, onPress, disabled = false, divider = false, dense = false, accessibilityLabel }: PropsWithChildren<{
  /** Tighter vertical padding for long lists of items, such as the kitchen. */ dense?: boolean;
  title: string; subtitle?: string; icon?: IconName; leading?: React.ReactNode; trailing?: React.ReactNode; subtitleStyle?: TextProps['style']; subtitleDirection?: 'rtl' | 'ltr'; subtitleNumberOfLines?: number; rtl?: boolean; onPress?: () => void; disabled?: boolean; divider?: boolean; accessibilityLabel?: string;
}>) {
  const { colors } = useRemyTheme();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const screenRtl = useContext(ScreenDirection);
  const rowRtl = rtl ?? screenRtl ?? I18nManager.isRTL ?? false;
  const captionStyle: TextProps['style'] = { textAlign: rtl === undefined ? 'auto' : rtl ? 'right' : 'left' };
  return <AnimatedPressable accessibilityRole={onPress ? 'button' : undefined} accessibilityState={{ disabled }} accessibilityLabel={accessibilityLabel}
    disabled={disabled || !onPress} onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    onPressIn={() => { setPressed(true); scale.set(withTiming(reduced ? 1 : 0.985, { duration: 90, easing: Easing.bezier(0.23, 1, 0.32, 1) })); }}
    onPressOut={() => { setPressed(false); scale.set(withTiming(1, { duration: 120, easing: Easing.bezier(0.23, 1, 0.32, 1) })); }}
    style={[{ paddingHorizontal: dense ? spacing.md : spacing.lg, paddingVertical: dense ? spacing.md : spacing.lg, minHeight: 64, backgroundColor: pressed ? colors.pressedSurface : colors.surface,
      borderRadius: radii.sm, borderWidth: 2, borderColor: focused ? colors.focusBorder : 'transparent', ...(rtl !== undefined ? { direction: rtl ? 'rtl' : 'ltr' } : {}) }, pressStyle]}>
    {divider && <View style={{ height: 1, backgroundColor: colors.divider, marginTop: dense ? -spacing.md : -spacing.lg, marginBottom: dense ? spacing.md : spacing.lg }} />}
    <View style={[uiStyles.row, { gap: spacing.md }]}>{leading ?? (icon && <Icon name={icon} color={colors.textSecondary} size={22} />)}
      <View style={[uiStyles.grow, { gap: spacing.xs }]}><AppText variant="label" style={{ color: disabled ? colors.textSecondary : colors.text, textAlign: rtl === undefined ? 'auto' : rtl ? 'right' : 'left' }}>{title}</AppText>
        {subtitle && <AppText variant="caption" muted dir={subtitleDirection} numberOfLines={subtitleNumberOfLines} ellipsizeMode="middle" style={subtitleStyle ? [captionStyle, subtitleStyle] : captionStyle}>{subtitle}</AppText>}{children}
      </View>{trailing ?? (onPress && !disabled ? <Icon name="chevron" size={16} color={colors.textSubtle} rtl={rowRtl} /> : null)}
    </View>
  </AnimatedPressable>;
}
/**
 * An iOS-style segmented control for choosing one of a few settings: a muted track and a raised thumb that slides
 * to the choice (200 ms, strong ease-out; instant under Reduce Motion). The thumb is absolutely positioned and
 * childless, so moving it lays out nothing else.
 */
export function Segmented({ options, value, onChange, disabled = false, label }: { options: readonly { key: string; label: string }[]; value: string; onChange: (key: string) => void; disabled?: boolean; label?: string }) {
  const { colors, mode } = useRemyTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex(o => o.key === value)), segment = options.length ? (width - 6) / options.length : 0;
  const rtl = useContext(ScreenDirection) ?? false;
  const offset = 3 + (rtl ? options.length - 1 - index : index) * segment;
  const indicator = useSharedValue(offset);
  useEffect(() => {
    indicator.set(withTiming(offset, { duration: reduced ? 0 : 225, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
  }, [indicator, offset, reduced]);
  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: indicator.get() }] }));
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} onLayout={e => setWidth(e.nativeEvent.layout.width)}
    style={{ flexDirection: rtl ? 'row-reverse' : 'row', minHeight: layout.minTouchTarget, padding: 3, borderRadius: radii.md, backgroundColor: mode === 'dark' ? colors.surfaceMuted : colors.pressedSurface, direction: 'ltr', opacity: disabled ? 0.6 : 1 }}>
    {width > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 3, bottom: 3, left: 0, width: segment, borderRadius: radii.pill,
      backgroundColor: mode === 'dark' ? colors.primary : colors.surface, boxShadow: `0 2px 6px ${colors.shadow}` }, indicatorStyle]} />}
    {options.map(option => { const selected = option.key === value;
      return <Pressable key={option.key} accessibilityRole="radio" accessibilityState={{ selected, disabled }} disabled={disabled} hitSlop={4}
        onPress={() => { if (!selected) { feedback.select(); onChange(option.key); } }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <AppText variant="label" style={{ flexShrink: 1, textAlign: 'center', fontSize: 14, color: selected ? mode === 'dark' ? colors.onPrimary : colors.text : colors.textSecondary }}>{option.label}</AppText>
      </Pressable>; })}
  </View>;
}
/** Text tabs with a hot-pink dot on the selected one; scrolls sideways when the cuisines run long. */
export function TextTabs({ tabs, value, onChange, rtl, left, fixed }: { tabs: readonly { key: string; label: string }[]; value: string; onChange: (key: string) => void; rtl?: boolean; left?: ReactElement; fixed?: boolean }) {
  const { colors } = useRemyTheme();
  const gutter = useScreenGutter();
  const items = <>
    {/* `left` sits on the physical left in both directions: first in English, pushed to the far end in Arabic. */}
    {left && !rtl && left}
    {tabs.map(tab => { const selected = tab.key === value;
      return <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => { if (!selected) feedback.select(); onChange(tab.key); }} hitSlop={6}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: fixed ? 1 : 0 }}>
        {/* Tabs switch too often to animate; only the 6 pt dot settles in, in 150 ms. */}
        <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, opacity: selected ? 1 : 0, transform: [{ scale: selected ? 1 : 0.4 }],
          transitionProperty: ['opacity', 'transform'], transitionDuration: '150ms', transitionTimingFunction: EASE_OUT }} />
        {/* One size for every tab; only weight and colour mark the selected one, so words don't jump when you switch. */}
        <AppText numberOfLines={1} adjustsFontSizeToFit={fixed} minimumFontScale={0.85} style={{ flexShrink: 1, fontSize: 15, lineHeight: 21, fontWeight: selected ? '600' : '400', color: selected ? colors.text : colors.textSecondary }}>{tab.label}</AppText>
      </Pressable>; })}
    {left && rtl && <View style={{ marginStart: 'auto' }}>{left}</View>}
  </>;
  // Fixed: a few tabs spread edge to edge in the page margins, lined up with the dish icons above. Otherwise it scrolls when cuisines run long.
  if (fixed) return <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, direction: rtl ? 'rtl' : 'ltr' }}>{items}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={{ marginHorizontal: -gutter, direction: rtl ? 'rtl' : 'ltr' }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: gutter, gap: 20, alignItems: 'center' }}>{items}</ScrollView>;
}

/** A 44 pt circular icon control for close, more and other glyph-only actions. Always labelled for screen readers. */
export function IconButton({ icon, label, onPress, disabled = false, tone = 'muted', rtl }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; tone?: 'muted' | 'primary'; rtl?: boolean }) {
  const { colors } = useRemyTheme();
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => ({ width: layout.minTouchTarget, height: layout.minTouchTarget, borderRadius: layout.minTouchTarget / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: pressed ? colors.pressedSurface : colors.surface, borderWidth: focused ? 2 : 1, borderColor: focused ? colors.focusBorder : colors.border, opacity: disabled ? 0.5 : 1 })}>
    <Icon name={icon} size={20} color={tone === 'primary' ? colors.primary : colors.text} rtl={rtl} />
  </Pressable>;
}
/** A soft tinted square that carries a row's icon, so list rows read as one consistent family. */
export function IconTile({ icon, tone = 'primary' }: { icon: IconName; tone?: 'primary' | 'accent' | 'neutral' }) {
  const { colors } = useRemyTheme();
  const bg = tone === 'accent' ? colors.accentSoft : tone === 'neutral' ? colors.surfaceMuted : colors.primarySoft;
  const fg = tone === 'accent' ? colors.accentText : tone === 'neutral' ? colors.textSecondary : colors.primary;
  return <View style={{ width: 40, height: 40, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}><Icon name={icon} size={20} color={fg} /></View>;
}
export const uiStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stack: { gap: spacing.lg }, grow: { flex: 1, minWidth: 0 },
});
/** Size-specific tracking: large display type tightens as it grows (never for Arabic, where spacing breaks the joins). */
const tracking: Partial<Record<TextVariant, number>> = { figure: -0.8, title: -0.5, brand: -0.3, heading: -0.2 };
const textStyles = StyleSheet.create({
  title: { ...typography.title }, figure: { ...typography.figure, fontVariant: ['tabular-nums'] },
  heading: { ...typography.heading }, cardTitle: { ...typography.cardTitle }, body: { ...typography.body },
  caption: { ...typography.caption }, label: { ...typography.label }, brand: { ...typography.brand },
});
const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.xl, maxWidth: layout.maxWidth, width: '100%', minWidth: 0, alignSelf: 'center', boxSizing: 'border-box' },
  card: { padding: spacing.lg, borderRadius: radii.card, borderWidth: 1, gap: spacing.md },
  group: { borderRadius: radii.card, borderWidth: 1, overflow: "hidden", paddingVertical: spacing.sm },
  button: { minHeight: layout.minTouchTarget, maxWidth: '100%', flexShrink: 1, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: radii.control, borderWidth: 2, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  badge: { flexShrink: 0, maxWidth: '100%', minHeight: 28, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill, alignSelf: 'center' },
  chip: { maxWidth: '100%', minHeight: layout.minTouchTarget, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderWidth: 1.5, borderRadius: radii.pill, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  search: { paddingHorizontal: spacing.md, minHeight: layout.fieldHeight, borderWidth: 1, borderRadius: radii.control, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});

/**
 * A grouped list: one surface with hairline dividers between rows, for lists whose items don't each need a card.
 * Rows are plain children; the group supplies the dividers and the outer radius.
 */
export function ListGroup({ children }: PropsWithChildren) {
  const { colors } = useRemyTheme();
  const rows = Children.toArray(children).filter(Boolean);
  return <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    {rows.map((row, index) => <View key={index}>
      {index > 0 && <View style={{ height: 1, marginHorizontal: spacing.lg, backgroundColor: colors.divider }} />}
      {row}
    </View>)}
  </View>;
}
/** A row inside a `ListGroup`: a title with an optional caption, and trailing content (buttons, chips) on the right. */
export function ListRow({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  const { colors } = useRemyTheme();
  return <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md, minHeight: layout.minTouchTarget, gap: spacing.sm }}>
    <View style={{ gap: 2 }}>
      <AppText variant="label" style={{ color: colors.text }}>{title}</AppText>
      {subtitle && <AppText variant="caption" muted>{subtitle}</AppText>}
    </View>
    {children && <View style={[uiStyles.wrap, { alignItems: 'center' }]}>{children}</View>}
  </View>;
}
