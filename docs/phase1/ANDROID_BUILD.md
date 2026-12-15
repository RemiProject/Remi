# Android review build

Implementation 51a8dc27d25176dc104957bb858519b36a3e8be2. Artifact D:/R1/artifacts/Remi-Phase1-Notifications-QA-arm64.apk. Size 156272747 bytes. SHA-256 5677d376d0aef49fdf87c0c4d033c8c195992b1bc6e32d41161c446a6dae71a7. This is an embedded debug QA build. No public distribution.

Physical D:/R1/mobile-app, frozen pnpm 10.34.8 hoisted install, Android SDK 37, target 36, ARM64. The clean native build exposed a helper fixed to the original Java namespace. The plugin now derives the generated namespace from MainActivity. The original helper and development certificate were preserved. Final assemble completed in 4m 51s.

```powershell
pnpm.cmd install --frozen-lockfile --config.node-linker=hoisted
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:EXPO_PUBLIC_API_URL='http://127.0.0.1:3102'
$env:NODE_ENV='production'
$env:CI='1'
$env:EXPO_NO_DOTENV='1'
$env:REMI_QA_ANDROID='1'
# Only for a separately authorized Firebase rebuild
# $env:REMI_QA_GOOGLE_SERVICES='D:/Remi-QA/google-services.json'
pnpm.cmd exec expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:createBundleDebugJsAndAssets --rerun :app:assembleDebug -PremiEmbedded=true -PreactNativeDevServerPort=8083 -PreactNativeArchitectures=arm64-v8a --max-workers=2
```

aapt confirmed Remi QA, com.remi.cookbook.v4.phasezero, version 4.0.0 (1), POST_NOTIFICATIONS, icon and arm64-v8a. apksigner verified V2 with SHA-1 5e8f16062ea3cd2c4a0d547876baa6f38cabf625. The embedded bundle contains the loopback 3102 address and saveReminderSettings. No Firebase project was supplied. For verified QA hardware, forward tcp:3102 to tcp:3102 only. Explicitly address the QA package for shared-scheme intent tests. Never install over com.remi.cookbook.v4.
