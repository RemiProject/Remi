import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();

export function googleSignInAvailable(): boolean {
  return Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient
    && !!clientId?.endsWith('.apps.googleusercontent.com');
}

export async function requestGoogleIdToken(nonce: string): Promise<string | null> {
  if (!googleSignInAvailable() || !clientId) throw new Error('Google sign-in unavailable');
  const { GoogleOneTapSignIn, isCancelledResponse, isSuccessResponse } = await import('react-native-nitro-google-signin');
  GoogleOneTapSignIn.configure({ webClientId: clientId, nonce, autoSelectOnSignIn: false });
  await GoogleOneTapSignIn.checkPlayServices();
  const result = await GoogleOneTapSignIn.presentExplicitSignIn();
  if (isCancelledResponse(result)) return null;
  if (!isSuccessResponse(result) || !result.data.idToken) throw new Error('Google credential unavailable');
  return result.data.idToken;
}
