import { Redirect, router, usePathname } from 'expo-router';
import { useAuth } from '@/providers/auth-provider';
import { useOnboarding } from '@/providers/onboarding-provider';
import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import { Keyboard, Platform, Pressable, View, type ViewStyle } from 'react-native';
import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
// The Kitchen is a room drawn edge to edge: the status bar strip takes its wall colour.
import { BLOOM } from '@/components/bloom/bloom-theme';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText, TabBarClearance } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { iconRoles, signatureType } from '@/theme/tokens';
import * as Haptics from 'expo-haptics';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function TabButton({ children, isFocused, icon, ref, ...props }: TabTriggerSlotProps & { icon: IconName }) {
  const { colors } = useRemyTheme();
  const reduced = useReducedMotion();
  const selected = useSharedValue(isFocused ? 1 : 0);
  useEffect(() => { selected.set(withTiming(isFocused ? 1 : 0, { duration: reduced ? 0 : 200, easing: EASE_OUT })); }, [isFocused, reduced, selected]);
  // REMI SIGNATURE bar: the selected destination gets a filled glyph inside a soft pill; labels stay readable at 12.5 sp.
  const indicatorStyle = useAnimatedStyle(() => ({ opacity: selected.get(), transform: [{ scaleX: 0.72 + selected.get() * 0.28 }] }));
  const activeStyle = useAnimatedStyle(() => ({ opacity: selected.get() }));
  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - selected.get() }));
  const label = (active: boolean) => <AppText variant={active ? 'label' : 'body'} numberOfLines={1} maxFontSizeMultiplier={1.3}
    style={{ ...signatureType.nav, textAlign: 'center', color: active ? colors.navActive : colors.navInactive }}>{children}</AppText>;
  return <Pressable {...props} ref={ref as Ref<ComponentRef<typeof Pressable>>} accessibilityRole="tab" accessibilityLabel={typeof children === 'string' ? children : undefined} accessibilityState={{ selected: !!isFocused }}
    android_ripple={{ color: colors.navIndicator, borderless: true, radius: 36 }}
    style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 56, paddingTop: 6, paddingBottom: 4, alignItems: 'center', justifyContent: 'flex-start', transform: [{ scale: pressed && !reduced ? 0.96 : 1 }] })}>
    <View style={{ width: 60, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 16, backgroundColor: colors.navIndicator }, indicatorStyle]} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, inactiveStyle]}><Icon name={icon} size={iconRoles.navigation} strokeWidth={iconRoles.stroke} color={colors.navInactive} /></Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, activeStyle]}><Icon name={icon} variant="filled" cutout={colors.navIndicator} size={iconRoles.navigation} strokeWidth={iconRoles.activeStroke} color={colors.brand} /></Animated.View>
    </View>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginTop: 3, alignSelf: 'stretch', alignItems: 'center' }}>
      <Animated.View style={inactiveStyle}>{label(false)}</Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0 }, activeStyle]}>{label(true)}</Animated.View>
    </View>
  </Pressable>;
}

function QuickAddButton({ label, caption }: { label: string; caption: string }) {
  const { colors, mode } = useRemyTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  // The sculptural Add: a lemon squircle raised above the bar, ringed in the bar colour so it reads as part of it.
  const lift = Platform.OS === 'web' ? { boxShadow: `0 8px 18px ${mode === 'dark' ? 'rgba(0,0,0,.45)' : 'rgba(23,52,190,.22)'}` } as ViewStyle
    : { shadowColor: mode === 'dark' ? '#000' : colors.brand, shadowOpacity: mode === 'dark' ? 0.45 : 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6 };
  return <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
    <Animated.View style={[{ marginTop: -ADD_RAISE, width: ADD_SIZE + 10, height: ADD_SIZE + 10, borderRadius: 25, backgroundColor: colors.navBar, alignItems: 'center', justifyContent: 'center' }, animated]}>
      <View style={[{ width: ADD_SIZE, height: ADD_SIZE, borderRadius: 21 }, lift]}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { if (!reduced) void Haptics.selectionAsync().catch(() => {}); router.push('/quick-add'); }}
          onPressIn={() => scale.set(withTiming(reduced ? 1 : 0.94, { duration: 100, easing: EASE_OUT }))}
          onPressOut={() => scale.set(withTiming(1, { duration: 180, easing: EASE_OUT }))}
          style={({ pressed }) => ({ flex: 1, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lemon, opacity: pressed ? 0.9 : 1 })}>
          <Icon name="add" size={28} strokeWidth={2.4} color={colors.onLemon} />
        </Pressable>
      </View>
    </Animated.View>
    <AppText variant="label" numberOfLines={1} maxFontSizeMultiplier={1.3} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ ...signatureType.nav, marginTop: -2, textAlign: 'center', color: colors.text }}>{caption}</AppText>
  </View>;
}

const ADD_SIZE = 60;
/** How far the Add squircle rises above the bar's top edge. */
const ADD_RAISE = 22;
/** Visible bar height above the system inset. */
const BAR_HEIGHT = 66;
/** Bottom space keeps scrolling content clear of the bar and the raised Add (the safe-area inset is added at runtime). */
export const TAB_BAR_CLEARANCE = BAR_HEIGHT + ADD_RAISE;

/**
 * The bar itself is the TabList. The router only registers tab triggers it can see statically, so TabList must be a
 * direct child of Tabs with TabTriggers directly inside it; wrapping it in other views silently breaks navigation.
 * Signature bar: opaque and attached to the bottom edge, extending under the gesture area, so it never sits over content.
 */
function barStyle(colors: ReturnType<typeof useRemyTheme>['colors'], inset: number, ar: boolean, hidden: boolean): ViewStyle {
  return {
    position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10, minHeight: BAR_HEIGHT + inset, paddingBottom: inset, paddingHorizontal: 6,
    direction: 'ltr', flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'flex-start',
    backgroundColor: colors.navBar, borderTopWidth: 1, borderColor: colors.navBorder, borderTopLeftRadius: 22, borderTopRightRadius: 22,
    opacity: hidden ? 0 : 1, transform: hidden ? [{ translateY: 24 }] : [],
  };
}

export default function TabLayout() {
  const { colors, mode } = useRemyTheme();
  const { language } = useLanguage();
  const { user } = useAuth();
  const onboarding = useOnboarding();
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
  // The bar paints under the gesture area itself, so the bottom edge is handled here rather than by SafeAreaView.
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, width: '100%', maxWidth: '100%', overflow: 'hidden', backgroundColor: colors.background }}>
    <View pointerEvents="none" testID="tab-status-background" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: pathname === '/' ? colors.hero : pathname === '/kitchen' ? colors.kitchenWall : pathname === '/nutrition' ? (mode === 'dark' ? BLOOM.darkBackground : BLOOM.cream) : colors.background }} />
    <TabBarClearance.Provider value={TAB_BAR_CLEARANCE + insets.bottom}><Tabs style={{ flex: 1, width: '100%', minWidth: 0 }}><Animated.View style={[{ flex: 1, width: '100%', minWidth: 0 }, contentStyle]}><TabSlot style={{ flex: 1, width: '100%', minWidth: 0 }} /></Animated.View>
      <TabList pointerEvents={keyboardUp ? 'none' : 'auto'} style={barStyle(colors, insets.bottom, ar, keyboardUp)}>
        <TabTrigger name="home" href="/" asChild><TabButton icon="home">{ar ? 'الرئيسية' : 'Home'}</TabButton></TabTrigger>
        <TabTrigger name="kitchen" href="/kitchen" asChild><TabButton icon="kitchen">{ar ? 'المطبخ' : 'Kitchen'}</TabButton></TabTrigger>
        <QuickAddButton label={ar ? 'إضافة سريعة' : 'Quick add'} caption={ar ? 'إضافة' : 'Add'} />
        <TabTrigger name="nutrition" href="/nutrition" asChild><TabButton icon="nutrition">{ar ? 'التغذية' : 'Nutrition'}</TabButton></TabTrigger>
        <TabTrigger name="more" href="/more" asChild><TabButton icon="more">{ar ? 'المزيد' : 'More'}</TabButton></TabTrigger>
      </TabList>
    </Tabs></TabBarClearance.Provider>
  </SafeAreaView>;
}

