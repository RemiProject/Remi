import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { createBackendClient, resolveBackendUrl } from './backend-core';

export function getBackend() {
  const url = resolveBackendUrl({
    explicitUrl: process.env.EXPO_PUBLIC_API_URL,
    development: __DEV__,
    platform: Platform.OS,
    hostUri: Constants.expoConfig?.hostUri,
    webHostname: typeof window !== 'undefined' ? window.location?.hostname : undefined,
  });
  // Keep the existing SecureStore, revoke journal and household keys on the paired upgrade.
  // All network calls (including avatar uploads) still use the HTTPS origin.
  const storageUrl = Platform.OS === 'android' && process.env.EXPO_PUBLIC_REMI_USB_UPGRADE === '1' &&
    /^https:\/\/remi-[a-f0-9]{12}\.local:38443$/.test(url) ? 'http://127.0.0.1:3001' : url;
  return { url, storageUrl, ...createBackendClient(url) };
}
