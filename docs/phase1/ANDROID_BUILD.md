# Firebase Android build

**Current build bcfd3d2** · D:/R1/artifacts/Remi-Phase1-Previews-QA-arm64.apk · 162817911 bytes · SHA-256 81988ea15c1c27597deec4ebaeba0cb6b7f2762440151d8e2b05f28acd277556. Firebase QA debug ARM64, com.remi.cookbook.v4.phasezero. Gradle succeeded. V2 signer certificate matched the previous build. The installed base hash matched twice. Checked 3720 APK entries for sender key material and sender email. No match. The second install attempt succeeded after USB reconnected. The previous APK is retained separately.

Earlier implementation 0e91a8b394d287b40a3a750c1cf3fc8817f0f805. Artifact D:/R1/artifacts/Remi-Phase1-FCM-QA-arm64.apk. Size 162816695 bytes. SHA-256 7d8e0fe0e0c7987887f3c7814539bae1157ed5e9af55a175baef1037fbc6938d. adb install -r and a second hash check of the installed base returned the same digest. Earlier aee3f4b build 156277199 bytes had SHA-256 d7b510e50a16615beb2bdf76455f5b0012e8b7e95db5c43dd42271979316fd16.

aapt verified Remi QA com.remi.cookbook.v4.phasezero 4.0.0 (1), ARM64, SDK 37, POST_NOTIFICATIONS. V2 signing verified with unchanged development certificate SHA-1 5e8f16062ea3cd2c4a0d547876baa6f38cabf625. Generated Google resources and packaged resources matched the client app identifier and remi-qa. The embedded JS contained the loopback address and rotation fix. Decompressed entries were scanned for the private PEM marker, sender identity and key fragment. No match. The signed debug APK is for isolated review only.

From the physical D:/R1/mobile-app root, use the frozen hoisted dependency layout and the existing embedded plugin. Do not set REMI_NO_PUSH. The final update used the same native tree after Firebase prebuild.

```powershell
pnpm.cmd install --frozen-lockfile --config.node-linker=hoisted
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:EXPO_PUBLIC_API_URL='http://127.0.0.1:3102'
$env:NODE_ENV='production'
$env:CI='1'
$env:EXPO_NO_DOTENV='1'
$env:REMI_QA_ANDROID='1'
$env:REMI_QA_GOOGLE_SERVICES='D:\Remi-QA\google-services.json'
pnpm.cmd exec expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:createBundleDebugJsAndAssets --rerun -PremiEmbedded=true -PreactNativeDevServerPort=8083 -PreactNativeArchitectures=arm64-v8a --max-workers=2
.\gradlew.bat :app:assembleDebug -PremiEmbedded=true -PreactNativeDevServerPort=8083 -PreactNativeArchitectures=arm64-v8a --max-workers=2
```

Check the package before any install. Forward only tcp:3102 to tcp:3102. The original application shares a URI scheme, so scope all QA intents explicitly.
