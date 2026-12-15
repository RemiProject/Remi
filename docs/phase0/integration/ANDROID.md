# Android build and identity

- fix/phase0-integration at 17164a6f59f7ba60b01dbcc00d4c639c8cfc1427
- D:/R0/artifacts/Remi-Phase0-Closure-arm64.apk, 156250831 bytes
- SHA-256 a73e08be31359b6dd814055e9f5759a1cce6a209052f0ac63c9ecd7f53c1f7e3
- com.remi.cookbook.v4.phasezero, version 4.0.0 (1), Android SDK 37, ARM64, embedded Debug JS. V2 signature verified using Android build-tools 37.0.0. Existing development certificate SHA-1 5e8f16062ea3cd2c4a0d547876baa6f38cabf625. No signing keys included.
- Windows, Java 23, Gradle 9.4.1, CMake 3.22.1. Physical D:/R0 with no drive substitution. Used frozen hoisted installation matching the earlier successful layout. Generated Android from Expo without reusing .cxx, Codegen or autolinking output. Checked the generated autolinking CMake for old roots. Dependency cache hard links across volumes fell back to copies. No global settings changed.

## Commands in mobile-app

```powershell
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:EXPO_PUBLIC_API_URL='http://127.0.0.1:3101'
$env:NODE_ENV='production'
$env:CI='1'
pnpm.cmd install --frozen-lockfile --config.node-linker=hoisted
pnpm.cmd exec expo prebuild --platform android --no-install
# In generated android/app/build.gradle change only applicationId from com.remi.cookbook.v4 to com.remi.cookbook.v4.phasezero
$env:EXPO_NO_DOTENV='1'
Set-Location android
.\gradlew.bat :app:createBundleDebugJsAndAssets --rerun :app:assembleDebug -PremiEmbedded=true -PreactNativeDevServerPort=8083 -PreactNativeArchitectures=arm64-v8a --max-workers=2
```

In the prior integration run the first build at three workers got beyond the old path failures but LLVM exhausted memory at app native compilation. Completed the four remaining targets using ninja.exe -j1 -C android/app/.cxx/Debug/303m6519/arm64-v8a appmodules react_codegen_rngesturehandler_codegen react_codegen_rnscreens react_codegen_rnsvg react_codegen_safeareacontext from mobile-app. Use the generated directory printed by the failing command on a different machine. The PowerShell wrapper was blocked by script policy so the Gradle commands and verification were run directly. No policy change. The closure build succeeded in 4 minutes 50 seconds. Offline :app:dependencies --configuration debugRuntimeClasspath completed in 17 seconds. ADB install -r was restricted to the phasezero package. The device SHA-256 matched the artifact.

Checked aapt badging, apksigner verify --print-certs, embedded endpoint, suggestedStorage and device base.apk SHA-256. adb reverse tcp:3101 tcp:3101 links to the isolated Nest app on the host. The QA server uses r0fresh only, with worker loops off. Reconnect the same loopback forward after USB disconnection. Never map this port to the protected service. No production or Google credentials. The package is debuggable, uses cleartext loopback and shares a URI scheme with the original. Scope test deep links explicitly to the QA package. Do not distribute publicly.
