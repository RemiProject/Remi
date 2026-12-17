[CmdletBinding()]
param([string]$OutputDirectory, [switch]$PhaseZeroQA)
if (!$OutputDirectory) { $OutputDirectory = Join-Path $PSScriptRoot '..\..\artifacts' }
$ErrorActionPreference = 'Stop'
$mobile = (Resolve-Path "$PSScriptRoot\..").Path
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$env:ANDROID_HOME = $sdk
$tools = Get-ChildItem "$sdk\build-tools" -Directory | Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' } |
  Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (!$tools) { throw 'Install Android build tools first.' }
$tools = $tools.FullName
$values = @{}
$expectedPackage = 'com.remi.cookbook.v4'
if ($PhaseZeroQA) {
  $expectedPackage += '.phasezero'
  $env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:3101'
  $env:EXPO_NO_DOTENV = '1'
  $env:NODE_ENV = 'production'
  $gradle = "$mobile\android\app\build.gradle"
  $text = [IO.File]::ReadAllText($gradle).Replace("applicationId 'com.remi.cookbook.v4'", "applicationId '$expectedPackage'")
  if (!$text.Contains("applicationId '$expectedPackage'")) { throw 'Unexpected generated applicationId' }
  [IO.File]::WriteAllText($gradle,$text)
}
foreach ($key in 'EXPO_PUBLIC_API_URL','EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID') {
  if ($PhaseZeroQA -and $key -eq 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID') { continue }
  $value = [Environment]::GetEnvironmentVariable($key)
  if (!$value -and (Test-Path "$mobile\.env")) {
    $line = Get-Content "$mobile\.env" | Where-Object { $_ -match "^$key=" } | Select-Object -First 1
    if ($line) { $value = ($line -split '=',2)[1].Trim().Trim('"').Trim("'") }
  }
  if (!$value) { throw "Missing $key" }
  $values[$key] = $value
}
$dest = (New-Item -Force -ItemType Directory -Path $OutputDirectory).FullName
$activity = "$mobile\android\app\src\main\java\com\remi\cookbook\v4"
if (!(Select-String -Quiet -LiteralPath "$activity\MainActivity.kt" -Pattern 'ReactActivityOwner.release') -or
    (Get-FileHash "$activity\ReactActivityOwner.java").Hash -ne (Get-FileHash "$mobile\plugins\ReactActivityOwner.java").Hash) {
  throw 'Apply the embedded Expo config plugin to update the React activity delegate.'
}
Push-Location "$mobile\android"
try {
  $pkg = 'com\remi\cookbook\v4'
  if (!(Select-String -Quiet -SimpleMatch -Pattern 'useDevSupport = BuildConfig.DEBUG && !BuildConfig.REMI_EMBEDDED' -Path "app\src\main\java\$pkg\MainApplication.kt")) {
    throw 'Apply the embedded Expo config plugin before building.'
  }
  & .\gradlew.bat :app:createBundleDebugJsAndAssets --rerun :app:assembleDebug -PremiEmbedded=true -PreactNativeDevServerPort=8083 -PreactNativeArchitectures=arm64-v8a --max-workers=3
  if ($LASTEXITCODE) { throw 'Gradle failed.' }
  if (!(Select-String -Quiet -SimpleMatch -Pattern 'REMI_EMBEDDED = true' -Path "app\build\generated\source\buildConfig\debug\$pkg\BuildConfig.java")) { throw 'Embedded flag missing.' }
  $apk = (Resolve-Path 'app\build\outputs\apk\debug\app-debug.apk').Path
  $sig = & "$tools\apksigner.bat" verify --print-certs $apk
  if ($LASTEXITCODE -or !($sig -match 'SHA-1 digest: 5e8f16062ea3cd2c4a0d547876baa6f38cabf625$')) { throw 'Unexpected development certificate.' }
  $manifest = & "$tools\aapt.exe" dump badging $apk
  if ($LASTEXITCODE -or !($manifest -match "^package: name='$([regex]::Escape($expectedPackage))'") -or !($manifest -match "android.permission.CAMERA") -or !($manifest -match "android.permission.RECORD_AUDIO")) { throw 'Unexpected package or missing camera or dictation permission.' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead($apk)
  try {
    $entries = $zip.Entries.FullName
    if (!($entries -match '^lib/arm64-v8a/libhermes') -or !($entries -match '\.ttf$') -or !($entries -match '^res/drawable.*\.(png|webp|jpg)$')) { throw 'Missing native code, fonts or artwork.' }
    $bundle = $zip.GetEntry('assets/index.android.bundle')
    if (!$bundle -or $bundle.Length -lt 100000) { throw 'Missing embedded JS.' }
    $reader = [System.IO.StreamReader]::new($bundle.Open(), [System.Text.Encoding]::GetEncoding(28591))
    try { $js = $reader.ReadToEnd() } finally { $reader.Dispose() }
    foreach ($key in $values.Keys) { if (!$js.Contains($values[$key])) { throw "Bundle does not contain expected $key" } }
    Write-Output "Embedded bundle verified ($($bundle.Length) bytes), configured API values, ARM64, fonts, images, camera, microphone, package and development signature checked."
  } finally { $zip.Dispose() }
  $output = Join-Path $dest $(if ($PhaseZeroQA) { 'Remi-Phase0-QA-arm64.apk' } else { 'Remi-review-arm64.apk' })
  Copy-Item -LiteralPath $apk -Destination $output
  Get-FileHash $output -Algorithm SHA256 | Format-List
} finally { Pop-Location }
