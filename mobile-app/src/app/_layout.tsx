import { ActivityProvider } from '@/services/activity';
import { useWidgetSync } from '@/providers/widget-sync';
import { useNotifications } from '@/providers/notification-sync';
import { StartupGate } from '@/components/startup-gate';
import { LaunchProvider } from '@/components/launch/launch-context';
import { LaunchOverlay } from '@/components/launch/launch-overlay';
import { AppErrorBoundary } from '@/components/app-error-boundary';
import { OfflineBanner } from '@/components/offline-banner';
import { feedbackSettings } from '@/services/feedback';
import { ShoppingAccountBinding, ShoppingProvider } from '@/providers/shopping-provider';
import { PlannerProvider } from '@/providers/planner-provider';
import { OnboardingProvider } from '@/providers/onboarding-provider';
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RemyThemeProvider, useRemyTheme } from '@/theme/provider';
import { RemyFontProvider } from '@/theme/fonts';
import { InventoryProvider } from '@/providers/inventory-provider';
import { LanguageProvider } from '@/providers/language-provider';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { PreferenceTransitionProvider } from '@/providers/preference-transition-provider';
import { BackendKitchenProvider } from '@/providers/backend-kitchen-provider';
import { BackendRecipesProvider } from '@/providers/backend-recipes-provider';
import * as SplashScreen from 'expo-splash-screen';
import { View } from 'react-native';

// The authenticated shell is the canonical root. Guard redirects below choose the correct
// replacement when this anchor is unavailable, so an unguarded utility route can never win.
export const unstable_settings = { anchor: '(tabs)' };

// The launch welcome hides the splash once its first frame is drawn (src/components/launch).
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
// A short crossfade hides any colour or scale difference in the system's launch snapshot.
SplashScreen.setOptions({ fade: true, duration: 180 });
// The saved Sounds and Haptics choices, read once at launch.
void feedbackSettings.restore();

function Navigation() {
  useNotifications();
  useWidgetSync();
  const { colors, mode } = useRemyTheme();
  const { user } = useAuth();
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: colors.background, card: colors.surface, text: colors.text, primary: colors.primary, border: colors.border } }}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!user} redirectTo="/login">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          <Stack.Screen name="account-security" />
          <Stack.Screen name="widget-open" />
          <Stack.Screen name="widgets" />
          <Stack.Screen name="activity" />
          <Stack.Screen name="about" />
          <Stack.Screen name="connected-accounts" />
          <Stack.Screen name="cooked-it" />
          <Stack.Screen name="cooking/[id]" />
          <Stack.Screen name="contact" />
          <Stack.Screen name="help-search" />
          <Stack.Screen name="help-guide" />
          <Stack.Screen name="help-faq" />
          <Stack.Screen name="support-form" options={{ gestureEnabled: false }} />
          <Stack.Screen name="support-requests" />
          <Stack.Screen name="team" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="eating-plan" />
          <Stack.Screen name="feature" />
          <Stack.Screen name="food/[id]" />
          <Stack.Screen name="food/edit/[id]" options={{ presentation: 'modal', gestureEnabled: false }} />
          <Stack.Screen name="food/manual" options={{ presentation: 'modal', gestureEnabled: false }} />
          <Stack.Screen name="food-entry" options={{ presentation: 'modal' }} />
          <Stack.Screen name="add-ingredient" options={{ presentation: 'modal' }} />
          <Stack.Screen name="import-recipe" />
          <Stack.Screen name="image-credits" />
          <Stack.Screen name="place/[place]" />
          <Stack.Screen name="plan" />
          <Stack.Screen name="privacy-account" />
          <Stack.Screen name="quick-add" options={{ presentation: 'modal' }} />
          <Stack.Screen name="quick-log" options={{ presentation: 'transparentModal', animation: 'fade' }} />
          <Stack.Screen name="food-diary" />
          <Stack.Screen name="garden" />
          <Stack.Screen name="progress" />
          <Stack.Screen name="health" />
          <Stack.Screen name="hydration" />
          <Stack.Screen name="quick-shopping" />
          <Stack.Screen name="receipt" />
          <Stack.Screen name="recipes/[id]" />
          <Stack.Screen name="scan" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!user} redirectTo="/">
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
        <Stack.Screen name="verify-email-code" />
        <Stack.Screen name="legal" />
      </Stack>
      <OfflineBanner />
      </View>
    </ThemeProvider>
  );
}

function RootProviders() {
  return <SafeAreaProvider><PreferenceTransitionProvider><RemyThemeProvider><RemyFontProvider><LanguageProvider><InventoryProvider><PlannerProvider><ShoppingProvider><AuthProvider><ShoppingAccountBinding /><BackendKitchenProvider><BackendRecipesProvider><OnboardingProvider><LaunchProvider><StartupGate><ActivityProvider><Navigation /></ActivityProvider></StartupGate><LaunchOverlay /></LaunchProvider></OnboardingProvider></BackendRecipesProvider></BackendKitchenProvider></AuthProvider></ShoppingProvider></PlannerProvider></InventoryProvider></LanguageProvider></RemyFontProvider></RemyThemeProvider></PreferenceTransitionProvider></SafeAreaProvider>;
}

export default function RootLayout() {
  return <AppErrorBoundary><RootProviders /></AppErrorBoundary>;
}
