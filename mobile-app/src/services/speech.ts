import { requireOptionalNativeModule, type EventSubscription } from 'expo';

/** The local RemiSpeech module (modules/remi-speech): on-device speech to text. iOS and Android 12+. */
interface RemiSpeechModule {
  isSupported: boolean;
  requestPermission(): Promise<boolean>;
  start(locale: string, id?: string): Promise<void>;
  stop(id?: string): Promise<string>;
  cancel(id?: string): Promise<void>;
  addListener(event: 'onTranscript', listener: (event: { id?: string; text: string; isFinal: boolean; reason?: string }) => void): EventSubscription;
}

// Optional so Expo Go and older builds simply hide voice instead of crashing.
export const speech = requireOptionalNativeModule<RemiSpeechModule>('RemiSpeech');

/** Egyptian Arabic for the Arabic interface, US English otherwise. */
export const speechLocale = (language: 'en' | 'ar') => (language === 'ar' ? 'ar-EG' : 'en-US');
