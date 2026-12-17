# Android QA build

[Widget corrections and unified product rehearsal](CORRECTIONS_AND_INTEGRATION.md) contains the latest test results and original-package gates.

Current QA artifact is D:/R2/artifacts/Remi-Phase2-Closure-QA-arm64.apk, SHA-256 `c6a3e4ac6e060a1ec98f991ecbb56acd9e2c064c6cf8df1ef651381bde7c279d`. Use the same embedded ARM64 build command below with `-Pexpo.useLegacyPackaging=true` for this artifact. See [final closure](FINAL_CLOSURE.md) for the current build, emulator evidence and remaining Samsung checks. The report below describes the earlier Samsung baseline.

Use D:/R2/artifacts/Remi-Phase2-Stable-Widgets-QA-arm64.apk. SHA-256 `6ca0226ac1200775df69128f20afea9f58aad0f6768d7b204e9b3ef664f40199`, 156706192 bytes. The installed base APK matched. V2 Android signing verified. The QA package is com.remi.cookbook.v4.phasezero, version 4.0.0, code 1. ARM64 only. This is an embedded debug build. It uses the internal QA Firebase configuration, a local QA signing key and loopback API on port 3103 via ADB reverse. The backend must remain reachable. No Metro server is needed.

The earlier Signature design artifact at D:/R2/artifacts/Remi-Phase2-Signature-Widgets-QA-arm64.apk has digest c159ec06473e563b09c04f2cc69a0b1f2d1f1885231795472355ebd26ac61756. The Stable package supersedes that build. Both use the same QA package. Do not install over the original application.

With Android SDK, QA build configuration and production JS bundling selected in the isolated environment, run from mobile-app with the project package manager.

```
pnpm exec expo prebuild --clean --platform android --no-install
node scripts/check-widget-prebuild.cjs
cd android
gradlew.bat :app:assembleDebug -PremiEmbedded=true -PreactNativeDevServerPort=8083 -PreactNativeArchitectures=arm64-v8a --max-workers=3
```

The QA build uses REMI_QA_ANDROID=1, an external REMI_QA_GOOGLE_SERVICES file and EXPO_PUBLIC_API_URL=http://127.0.0.1:3103. Native generation completed cleanly. Gradle reported success in six minutes. A previous resource name and stale button ID were corrected before this build. The final APK has 3818 entries checked for server key material. Both the embedded endpoint and task were present. No APK or sender credentials are committed.
