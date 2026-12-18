import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

/**
 * Two switches for builds signed by a team that has not set up these capabilities yet (see docs/release.md):
 * - REMI_NO_SHARE_EXTENSION=1 builds without the iOS share extension, which needs the App Group
 *   group.com.remi.cookbook.independent registered on the Apple team. Recipes are then saved by pasting a link.
 * - REMI_NO_PUSH=1 builds without the Push Notifications entitlement. Reminders then stay inside the app.
 * - REMI_NO_WIDGETS=1 builds without the home screen widget, which also needs that App Group.
 * Run `npx expo prebuild --platform ios --clean` again after changing either.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const noShare = !!process.env.REMI_NO_SHARE_EXTENSION, noPush = !!process.env.REMI_NO_PUSH, noWidgets = !!process.env.REMI_NO_WIDGETS;
  const result = {
    ...config,
    plugins: (config.plugins ?? []).filter(plugin => !(noWidgets && Array.isArray(plugin) && plugin[0] === 'expo-widgets')).map(plugin => noShare && Array.isArray(plugin) && plugin[0] === 'expo-sharing'
      ? ['expo-sharing', { ...plugin[1], ios: { ...plugin[1]?.ios, enabled: false } }]
      : plugin),
  } as ExpoConfig;
  if (process.env.REMI_QA_ANDROID === '1') {
    const googleServicesFile = process.env.REMI_QA_GOOGLE_SERVICES;
    result.name = 'Remi QA';
    result.android = { ...result.android, package: 'com.remi.cookbook.v4.phasezero', googleServicesFile };
    result.extra = { ...result.extra, qaPushConfigured: !!googleServicesFile };
  }
  if (process.env.REMI_ORIGINAL_GOOGLE_SERVICES) {
    if (process.env.REMI_QA_ANDROID === '1' || result.android?.package !== 'com.remi.cookbook.v4')
      throw new Error('Original Firebase configuration requires the original Remi Android package.');
    result.android = { ...result.android, googleServicesFile: process.env.REMI_ORIGINAL_GOOGLE_SERVICES };
    result.plugins = [...(result.plugins ?? []), './plugins/with-original-firebase.js'];
  }
  if (process.env.EXPO_PUBLIC_REMI_USB_UPGRADE || process.env.REMI_LAN_CA) {
    if (process.env.EXPO_PUBLIC_REMI_USB_UPGRADE !== '1' || !process.env.REMI_LAN_CA || !process.env.REMI_ORIGINAL_GOOGLE_SERVICES)
      throw new Error('The paired USB upgrade requires the original Android build and its private LAN authority.');
    result.android = { ...result.android, versionCode: Math.max(result.android?.versionCode ?? 1, 4) };
    result.android = { ...result.android, allowBackup:false, blockedPermissions: [
      ...(result.android.blockedPermissions??[]),'android.permission.SYSTEM_ALERT_WINDOW',
    ] };
    result.plugins = [...(result.plugins ?? []), './plugins/with-private-lan.js'];
  }
  // Android Credential Manager autolinks. The optional config plugin requires Firebase or iOS setup.
  result.plugins = [...(result.plugins ?? []), './plugins/with-embedded-android.js', './plugins/with-remi-widgets.js'];
  // Expo applies expo-notifications even when it is left out of the plugin list, so remove its entitlement instead.
  return noPush ? withEntitlementsPlist(result, mod => { delete mod.modResults['aps-environment']; return mod; }) : result;
};
