import { Redirect, usePathname } from 'expo-router';
import { useAuth } from '@/providers/auth-provider';
import { useOnboarding } from '@/providers/onboarding-provider';
import { Tabs, TabList, TabTrigger, TabSlot } from 'expo-router/ui';
import { View } from 'react-native';
import { useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavigationInsetProvider } from '@/components/ui/core';
// The Kitchen is a room drawn edge to edge: the status bar strip takes its wall colour.
import { KITCHEN } from '@/components/kitchen/pixel';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { TabButton } from '@/components/navigation-tab-button';
export default function TabLayout() {
  const { colors } = useRemyTheme(); const { language } = useLanguage(); const ar = language === 'ar';
  const { user } = useAuth(); const onboarding = useOnboarding();
  const pathname = usePathname(); const home = pathname === '/'; const insets = useSafeAreaInsets();
  const [barHeight, setBarHeight] = useState(66);
  // First signed-in run on this device goes to onboarding (plans and lists need an account). A read error just shows the app.
  if (user && onboarding.status === 'ready' && !onboarding.record) return <Redirect href="/onboarding" />;
  return <SafeAreaView edges={['top','left','right']} style={{ flex: 1, backgroundColor: colors.background }}><View pointerEvents="none" testID="tab-status-background" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: home ? colors.hero : pathname === '/kitchen' || pathname === '/nutrition' ? KITCHEN.wall : colors.background }} /><Tabs style={{ flex: 1 }}><BottomNavigationInsetProvider value={barHeight + insets.bottom + 20}><TabSlot style={{ flex: 1 }} /></BottomNavigationInsetProvider>
    <TabList onLayout={event => setBarHeight(event.nativeEvent.layout.height)} style={{ flexDirection: ar ? 'row-reverse' : 'row', position: 'absolute', bottom: insets.bottom + 10, left: 12, right: 12, padding: 6, borderRadius: 33, borderWidth: 1, borderColor: colors.divider, backgroundColor: colors.surfaceElevated, boxShadow: `0 4px 12px ${colors.shadow}` }}>
      <TabTrigger name="home" href="/" asChild><TabButton icon="home">{ar ? 'الرئيسية' : 'Home'}</TabButton></TabTrigger>
      <TabTrigger name="kitchen" href="/kitchen" asChild><TabButton icon="kitchen">{ar ? 'المطبخ' : 'Kitchen'}</TabButton></TabTrigger>
      <TabTrigger name="plan" href="/plan" asChild><TabButton icon="calendar">{ar ? 'الخطة' : 'Plan'}</TabButton></TabTrigger>
      <TabTrigger name="nutrition" href="/nutrition" asChild><TabButton icon="nutrition">{ar ? 'التغذية' : 'Nutrition'}</TabButton></TabTrigger>
      <TabTrigger name="more" href="/more" asChild><TabButton icon="more">{ar ? 'المزيد' : 'More'}</TabButton></TabTrigger>
    </TabList>
  </Tabs></SafeAreaView>;
}
