# Google Sign-In setup

## Embedded Android development APK (Windows)

From `mobile-app`, set the ignored local API URL and public Web OAuth client ID as described below. Use JDK and Android SDK paths configured for your workstation. For a fresh Windows checkout, use the hoisted install to keep native compiler paths short.

```powershell
pnpm.cmd install --frozen-lockfile --config.node-linker=hoisted
pnpm.cmd exec expo prebuild --platform android --no-install
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/build-embedded-android.ps1
```

Run prebuild once when upgrading from 3410503 so the local Android RemiSpeech module and microphone permission are included. Preserve any local native changes and the registered signing configuration. An old generated manifest can still contain a removal directive for RECORD_AUDIO. For subsequent builds with unchanged native configuration, run just the final command. The script forces a new embedded ARM64 bundle and checks the development certificate, package, camera and microphone permissions, API URL, public OAuth client, JS, native runtime, fonts and images before copying the APK to `artifacts/Remi-review-arm64.apk` at repository root. A matching development signing configuration is required. Keep signing material and local configuration outside Git. Build inspection cannot prove launch or account selection. Test with Metro stopped on the registered Android device. This debug-only APK embeds the JS bundle and assets. Omit `-PremiEmbedded=true` for normal Metro development. Rebuild after changing public environment variables. Never use the development signing key for production.

If Android returns immediately from account selection, check for `UNREGISTERED_ON_API_CONSOLE` in device logs. Verify the Android client package and signing certificate in the same project as the Web client. Credential Manager can report this failure as cancellation. Avoid logging challenges, credentials or account details.

Use a Google Cloud project owned by the Remi team. In Google Auth Platform, configure Branding, Audience and Data Access. Add Remi's verified homepage, privacy policy and terms, choose External if this is a public app, and add team accounts as test users while the project is in testing. Request only `openid`, `email` and `profile`.

Create a Web application OAuth client for each environment. Add the exact browser origins where Remi runs, including the scheme and port, such as `http://localhost:8083` for a local web build and `https://<production-web-host>` for production. In a GIS popup flow the credential is delivered to a JavaScript callback, so a redirect URI is unnecessary. For a redirect-mode flow, register the exact HTTPS callback route before enabling it.

Create an Android OAuth client with package `com.remi.cookbook.v4` and the SHA-1 of the certificate that signs the installed build. Run `gradlew signingReport` in the generated Android project to inspect a local signing variant. Register the actual development-build certificate and the Google Play App Signing certificate separately where they differ. Do not use the upload key fingerprint for a Play-installed APK unless it is also the signing key.

Create an iOS OAuth client with bundle ID `com.remi.cookbook.v4`. The native build must include the reversed iOS client-ID callback scheme from the selected Google library setup. Remi's `remi-v4` scheme stays registered for its existing links.

Planned configuration keys (placeholders only until the exchange and native client are wired):

| Key | Development | Production |
| --- | --- | --- |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | `<development-web-id>.apps.googleusercontent.com` | `<production-web-id>.apps.googleusercontent.com` |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | `<development-ios-id>.apps.googleusercontent.com` | `<production-ios-id>.apps.googleusercontent.com` |
| `GOOGLE_ID_TOKEN_AUDIENCES` | Exact development audiences issued by the chosen SDK | Exact production audiences issued by the chosen SDK |

Android client registration is tied to package and signing certificate in Google Cloud. Configure the server/web client ID in the native SDK when requesting ID tokens for Remi's backend. Keep development and production audience allowlists separate. Public OAuth client IDs are distinct from client secrets.

Native Google Sign-In requires a custom Expo development build. Expo Go should retain the existing email authentication flow. The current branch has no end-to-end Google exchange yet.

The Android returning-user client uses Nitro Google Sign-In's explicit Credential Manager flow. `beginGoogleLogin` returns a five-minute challenge and its SHA-256 nonce. The client passes the nonce to Google and sends the challenge with the resulting ID token to `loginWithGoogle(idToken:, challenge:)`. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in the mobile build and put that exact Web client ID in `GOOGLE_ID_TOKEN_AUDIENCES` on the backend. Android uses the native account dialog and requires no browser origin or redirect URL. iOS and web are pending.

Local Expo prebuild generated an app debug keystore. Its certificate SHA-1 measured with keytool is `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`. This is a keystore measurement. Verify the assembled artifact with `apksigner verify --print-certs <development.apk>` before registering its SHA-1 for `com.remi.cookbook.v4`.
