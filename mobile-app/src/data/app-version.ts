import Constants from 'expo-constants';

/** Runtime Expo metadata is the display source; the fallback keeps static web export readable. */
export const APP_VERSION = Constants.expoConfig?.version ?? Constants.nativeApplicationVersion ?? 'Unknown';
