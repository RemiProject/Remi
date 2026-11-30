import { Linking } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';

export async function openExternalUrl(url: string) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Only secure web links are supported.');
  if (process.env.EXPO_OS === 'web') {
    const supported = await Linking.canOpenURL(url);
    if (!supported) throw new Error('This link cannot be opened.');
    await Linking.openURL(url);
    return;
  }
  await openBrowserAsync(url);
}
