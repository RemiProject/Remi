import { Redirect, router, usePathname } from 'expo-router';
import { useAuth } from '@/providers/auth-provider';
import { useOnboarding } from '@/providers/onboarding-provider';
import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import { Keyboard, Platform, Pressable, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
// The Kitchen is a room drawn edge to edge: the status bar strip takes its wall colour.
import { BLOOM } from '@/components/bloom/bloom-theme';
import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { BlurView } from 'expo-blur';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText, TabBarClearance } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { iconRoles, layout } from '@/theme/tokens';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function TabButton({ children, isFocused, icon, ref, ...props }: TabTriggerSlotProps & { icon: IconName }) {
  const { colors } = useRemyTheme();
  const { width } = useWindowDimensions();
  const compact = width < layout.compactBreakpoint;
  const reduced = useReducedMotion();
  const selected = useSharedValue(isFocused ? 1 : 0);
  useEffect(() => { selected.set(withTiming(isFocused ? 1 : 0, { duration: reduced ? 0 : 190, easing: EASE_OUT })); }, [isFocused, reduced, selected]);
  const indicatorStyle = useAnimatedStyle(() => ({ opacity: selected.get(), transform: [{ scale: 0.9 + selected.get() * 0.1 }] }));
  const contentStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -selected.get() }, { scale: 1 + selected.get() * 0.025 }] }));
  const activeStyle = useAnimatedStyle(() => ({ opacity: selected.get() }));
  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - selected.get() }));
  return <Pressable {...props} ref={ref as Ref<ComponentRef<typeof Pressable>>} accessibilityRole="tab" accessibilityLabel={typeof children === 'string' ? children : undefined} accessibilityState={{ selected: !!isFocused }}
    style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 2, paddingVertical: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 18,
      backgroundColor: pressed && !isFocused ? colors.glassPressed : 'transparent', transform: [{ scale: pressed && !reduced ? 0.97 : 1 }] })}>
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 3, bottom: 3, left: 3, right: 3, borderRadius: 16, backgroundColor: colors.glassIndicator,
      borderWidth: 1, borderColor: colors.glassIndicatorBorder }, indicatorStyle]} />
    <Animated.View style={[{ width: '100%', alignItems: 'center', justifyContent: 'center' }, contentStyle]}>
      <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ alignItems: 'center', justifyContent: 'center', gap: 2 }, inactiveStyle]}>
        <View style={{ width: compact ? 34 : 38, height: 25, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={compact ? 20 : iconRoles.navigation} strokeWidth={1.8} color={colors.glassInactive} />
        </View>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.2} style={{ fontSize: compact ? 10 : 11, lineHeight: 16, textAlign: 'center', color: colors.glassInactive }}>{children}</AppText>
      </Animated.View>
      <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', top: 0, right: -2, bottom: 0, left: -2, alignItems: 'center', justifyContent: 'center', gap: 2 }, activeStyle]}>
        <View style={{ width: compact ? 34 : 38, height: 25, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={compact ? 20 : iconRoles.navigation} strokeWidth={iconRoles.activeStroke} color={colors.glassActive} />
        </View>
        <AppText variant="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.2} style={{ fontSize: compact ? 10 : 11, lineHeight: 16, textAlign: 'center', color: colors.glassActive }}>{children}</AppText>
      </Animated.View>
    </Animated.View>
  </Pressable>;
}

function QuickAddButton({ label }: { label: string }) {
  const { colors } = useRemyTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const size = layout.minTouchTarget;
  // A brand-pink circle with a soft pink glow beneath it; it sits inside the bar so it can't break the rhythm of the tabs.
  const glow = Platform.OS === 'web' ? { boxShadow: `0 4px 14px ${colors.glassAddHalo}` } as ViewStyle : { shadowColor: colors.accent, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 };
  return <View style={{ flex: 1, minWidth: 0, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
    <Animated.View style={[{ width: size, height: size, borderRadius: size / 2 }, glow, animated]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push('/quick-add')}
        onPressIn={() => scale.set(withTiming(reduced ? 1 : 0.94, { duration: 100, easing: EASE_OUT }))}
        onPressOut={() => scale.set(withTiming(1, { duration: 180, easing: EASE_OUT }))}
        style={({ pressed }) => ({ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.accentText : colors.accent, borderWidth: 1, borderColor: colors.glassAddBorder })}>
        <Icon name="add" size={24} strokeWidth={2.1} color={colors.onAccent} />
      </Pressable>
    </Animated.View>
  </View>;
}

const GLASS_RADIUS = 28;
/** Gap between the bar and the bottom edge (above the safe area). */
const BAR_BOTTOM = 12;
/** Bottom space keeps scrolling content clear of the floating overlay. */
export const TAB_BAR_CLEARANCE = 84;

/**
 * The bar itself is the TabList. The router only registers tab triggers it can see statically, so TabList must be a
 * direct child of Tabs with TabTriggers directly inside it; wrapping it in other views silently breaks navigation.
 * The bar carries the margins and the soft shadow; the glass material is an absolute layer inside it.
 */
function barStyle(colors: ReturnType<typeof useRemyTheme>['colors'], side: number, ar: boolean, hidden: boolean): ViewStyle {
  const web = Platform.OS === 'web' ? { boxShadow: `0 10px 26px ${colors.glassGlow}` } as ViewStyle : {};
  return {
    // Overlay the tab content so it remains visible through the frosted material while scrolling.
    position: 'absolute', left: side, right: side, bottom: BAR_BOTTOM, zIndex: 10,
    direction: 'ltr', paddingHorizontal: 4, paddingVertical: 4, borderRadius: GLASS_RADIUS, flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center',
    // Transparent on every platform: a solid background here is painted under the blur and hides what it should sample.
    backgroundColor: 'transparent',
    opacity: hidden ? 0 : 1, transform: hidden ? [{ translateY: 24 }] : [],
    ...web,
  };
}

/**
 * The glass material, drawn as an absolute layer clipped to the rounded shape. It never receives touches: every
 * layer is pointer-transparent, so the tabs and quick-add beneath it stay tappable.
 * Layers, bottom to top: backdrop blur (web via CSS, Android and non-Liquid-Glass iOS via expo-blur), the translucent
 * tint or the native Liquid Glass surface on iOS, and one specular line along the top rim.
 */
function GlassMaterial({ colors, mode }: { colors: ReturnType<typeof useRemyTheme>['colors']; mode: 'light' | 'dark' }) {
  const nativeGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();
  const nativeBlur = !nativeGlass && Platform.OS !== 'web';
  const Material = nativeGlass ? GlassView : View;
  const webBlur = Platform.OS === 'web' ? { backdropFilter: 'blur(24px) saturate(170%)', WebkitBackdropFilter: 'blur(24px) saturate(170%)' } as ViewStyle : {};
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: GLASS_RADIUS, borderWidth: 1, borderColor: colors.glassBorder,
    overflow: 'hidden', backgroundColor: 'transparent', ...webBlur }}>
    {nativeBlur && <BlurView pointerEvents="none" intensity={55} tint={mode === 'dark' ? 'dark' : 'light'}
      blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />}
    <Material pointerEvents="none" {...(nativeGlass ? { glassEffectStyle: 'regular' as const, tintColor: colors.glassTint, colorScheme: mode } : {})}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: nativeGlass ? 'transparent' : colors.glassFill }} />
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 22, right: 22, height: 1, backgroundColor: colors.glassHighlight }} />
  </View>;
}

export default function TabLayout() {
  const { colors, mode } = useRemyTheme();
  const { language } = useLanguage();
  const { user } = useAuth();
  const onboarding = useOnboarding();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [keyboardUp, setKeyboardUp] = useState(false);
  const pathname = usePathname(); const insets = useSafeAreaInsets();
  const contentProgress = useSharedValue(1);
  useEffect(() => {
    contentProgress.set(0);
    contentProgress.set(withTiming(1, { duration: reduced ? 0 : 180, easing: EASE_OUT }));
  }, [contentProgress, pathname, reduced]);
  const contentStyle = useAnimatedStyle(() => ({ opacity: 0.94 + contentProgress.get() * 0.06, transform: [{ translateY: (1 - contentProgress.get()) * 3 }] }));
  // The bar steps aside while the keyboard is up, so it never covers the field being typed in.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardUp(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const ar = language === 'ar';
  if (user && onboarding.status === 'ready' && !onboarding.record) return <Redirect href="/onboarding" />;
  const tablet = width >= layout.tabletBreakpoint;
  const side = tablet ? Math.max(24, (width - 520) / 2) : 12;
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1, width: '100%', maxWidth: '100%', overflow: 'hidden', backgroundColor: colors.background }}>
    <View pointerEvents="none" testID="tab-status-background" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: pathname === '/' ? colors.hero : pathname === '/kitchen' ? colors.kitchenWall : pathname === '/nutrition' ? (mode === 'dark' ? BLOOM.darkBackground : BLOOM.cream) : colors.background }} />
    <TabBarClearance.Provider value={TAB_BAR_CLEARANCE}><Tabs style={{ flex: 1, width: '100%', minWidth: 0 }}><Animated.View style={[{ flex: 1, width: '100%', minWidth: 0 }, contentStyle]}><TabSlot style={{ flex: 1, width: '100%', minWidth: 0 }} /></Animated.View>
      <TabList pointerEvents={keyboardUp ? 'none' : 'auto'} style={barStyle(colors, side, ar, keyboardUp)}>
        <GlassMaterial colors={colors} mode={mode} />
        <TabTrigger name="home" href="/" asChild><TabButton icon="home">{ar ? 'الرئيسية' : 'Home'}</TabButton></TabTrigger>
        <TabTrigger name="kitchen" href="/kitchen" asChild><TabButton icon="kitchen">{ar ? 'المطبخ' : 'Kitchen'}</TabButton></TabTrigger>
        <QuickAddButton label={ar ? 'إضافة سريعة' : 'Quick add'} />
        <TabTrigger name="nutrition" href="/nutrition" asChild><TabButton icon="nutrition">{ar ? 'التغذية' : 'Nutrition'}</TabButton></TabTrigger>
        <TabTrigger name="more" href="/more" asChild><TabButton icon="more">{ar ? 'المزيد' : 'More'}</TabButton></TabTrigger>
      </TabList>
    </Tabs></TabBarClearance.Provider>
  </SafeAreaView>;
}

