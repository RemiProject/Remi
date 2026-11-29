import { requireOptionalNativeModule, type EventSubscription } from 'expo';

/** The local RemiSpeech module (modules/remi-speech): on-device speech to text. iOS only for now. */
interface RemiSpeechModule {
  isSupported: boolean;
  requestPermission(): Promise<boolean>;
  start(locale: string): Promise<void>;
  stop(): Promise<string>;
  cancel(): Promise<void>;
  addListener(event: 'onTranscript', listener: (event: { text: string; isFinal: boolean }) => void): EventSubscription;
}

// Optional so Expo Go, Android and older builds simply hide voice instead of crashing.
export const speech = requireOptionalNativeModule<RemiSpeechModule>('RemiSpeech');

/** Egyptian Arabic for the Arabic interface, US English otherwise. */
export const speechLocale = (language: 'en' | 'ar') => (language === 'ar' ? 'ar-EG' : 'en-US');
