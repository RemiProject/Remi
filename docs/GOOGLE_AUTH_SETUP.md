# Google Sign-In setup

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

No Android development signing keystore was found in the project or the local Android user directory. The SHA-1 must come from the certificate actually used for the development APK. Once that build exists, use `apksigner verify --print-certs <development.apk>` and register the printed SHA-1 for `com.remi.cookbook.v4`. Use that build's certificate, rather than a guessed debug fingerprint.
