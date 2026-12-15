import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getAuth } from './auth';

/** on: this device gets pushes. off: not allowed yet. blocked: refused in Settings. unavailable: no push in this build or platform. */
export type PushState = 'on' | 'off' | 'blocked' | 'unavailable';

const register = 'mutation RegisterDevice($platform: UserDevicePlatform!, $pushToken: String!, $appVersion: String) { registerDevice(platform: $platform, pushToken: $pushToken, appVersion: $appVersion) { id } }';

/** Expo Go does not include Android remote-push native modules. Never import expo-notifications there: its module graph reaches ExpoApplication during evaluation. */
export function canUseRemotePush(): boolean {
  return Platform.OS !== 'web' && Constants.executionEnvironment !== 'storeClient' && Constants.appOwnership !== 'expo';
}

export async function notificationsModule() {
  if (!canUseRemotePush()) return null;
  try {
    const notifications = await import('expo-notifications');
    notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
    return notifications;
  } catch {
    return null;
  }
}

/** Registers this device's push token with the account. Asks for permission only when `ask` is true (a tap, never on launch). */
export async function enablePush(ask: boolean): Promise<PushState> {
  const auth = getAuth();
  const revision = auth.getIdentityRevision();
  const Notifications = await notificationsModule();
  if (!Notifications) return 'unavailable';
  try {
    await createChannels(Notifications,channelLanguage);
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && ask && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return permission.canAskAgain ? 'off' : 'blocked';
    if (Platform.OS==='android' && Constants.expoConfig?.extra?.qaPushConfigured === false) return 'unavailable';
    const { data } = await Notifications.getDevicePushTokenAsync();
    if (auth.getIdentityRevision() !== revision) return 'unavailable';
    await auth.authenticatedGraphql(register, { platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID', pushToken: String(data), appVersion: Constants.expoConfig?.version ?? null });
    return 'on';
  } catch {
    // A build without the push entitlement, or no network: reminders stay in the app.
    return 'unavailable';
  }
}

/**
 * Releases this device's push token when the account signs out, is deleted or is signed out by the server.
 * Deleting the token on the device means notifications for the previous account can no longer reach this phone,
 * and the next account registers a fresh token instead of colliding with the old one (PUSH_TOKEN_IN_USE).
 * Never asks for permission; failures (offline, no push in this build) leave nothing to undo.
 */
export async function releasePush(): Promise<void> {
  const Notifications = await notificationsModule();
  if (!Notifications) return;
  await Promise.allSettled([
    Notifications.dismissAllNotificationsAsync?.(),
    Notifications.cancelAllScheduledNotificationsAsync?.(),
    Notifications.clearLastNotificationResponse?.(),
    Notifications.setBadgeCountAsync?.(0),
  ]);
  try { await Notifications.unregisterForNotificationsAsync(); } catch { /* best effort */ }
}

let channelLanguage='en';
export async function createChannels(api: typeof import('expo-notifications'),language:string) {
  channelLanguage=language;
  if (Platform.OS!=='android' || !api.setNotificationChannelAsync) return;
  for (const [id,en,ar] of [
    ['kitchen','Kitchen and dates','المطبخ والتواريخ'],['household','Shopping and household','التسوق والأسرة'],
    ['reminders','Meal and water reminders','تذكيرات الوجبات والمياه'],['account','Account security','أمان الحساب']
  ]) {
    await api.setNotificationChannelAsync(id,{name:language==='ar'?ar:en,importance:api.AndroidImportance.DEFAULT,lockscreenVisibility:api.AndroidNotificationVisibility.PRIVATE});
  }
}
