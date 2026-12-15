# APK build report: MOBILE TRACK CANDIDATE

**Status: NOT PRODUCED.** No review APK was built from `fix/phase0-mobile` in this session. Nothing on the original Samsung installation was installed, uninstalled or changed.

## Intended build

| Item | Value |
|---|---|
| Source | `fix/phase0-mobile`, app code at `fba0c3f6472364fc7fa3cdf6101e856c1b2def8a` |
| Command | `scripts/build-embedded-android.ps1 -OutputDirectory D:\Remi-Phase0-Mobile\artifacts` (prebuild, then `gradlew :app:createBundleDebugJsAndAssets --rerun :app:assembleDebug -PremiEmbedded=true -PreactNativeArchitectures=arm64-v8a`) |
| Package identity | `com.remi.cookbook.v4` (the registered package, required by the script; development certificate SHA-1 `5e8f…f625`) |
| Backend configuration | `EXPO_PUBLIC_API_URL=http://127.0.0.1:3102` (this track's reserved QA port, for `adb reverse`). Google web client ID copied from the existing local `.env` without printing it. Both live in the git-ignored `mobile-app/.env` |
| Label | Mobile track candidate. Not the integrated release candidate |

Because the script builds the registered package ID, installing its output on the owner's Galaxy would replace the original app. A future device test must use a separate authorized device or profile, or a QA application ID.

## Why it failed (all attempts in this worktree)

| Attempt | node_modules layout and path | Result |
|---|---|---|
| 1 | pnpm default (isolated), `D:\Remi-Phase0-Mobile` | CMake/ninja `build.ninja still dirty after 100 tries` (nitro-modules, worklets, expo-widgets). Object directories reach 239 of 250 characters |
| 2 | Same with `virtual-store-dir-max-length=24` | Same error |
| 3 | `node-linker=hoisted` (the layout `D:\Remi-Final` uses) | Other modules built; `react-native-nitro-google-signin` failed: `ninja: mkdir(CMakeFiles/NitroGoogleSignin.dir/D_/Remi-Phase0-Mobile/…/c++/views)`. CMake repeats the absolute source path inside the object directory, which exceeds the Windows path limit |
| 4–6 | Hoisted, through a temporary `subst R:` drive (removed afterwards) | `generateCodegenSchemaFromJavaScript` for async-storage failed with "different roots" (R: and D:). One path still resolves through `D:` |

The root cause is environmental: Windows' 260-character path limit plus this worktree's longer root (`D:\Remi-Phase0-Mobile` is 8 characters longer than `D:\Remi-Final`, and CMake repeats it). It is not caused by a code change: the JS bundle itself built (3,448 modules, 1,268 assets) during attempt 5.

## Options to produce the candidate (owner's choice)

1. Enable Windows long paths (`LongPathsEnabled=1`, a system setting this track did not change without approval), then rerun the script.
2. Build in a short-path checkout of the same commit (for example `D:\RP0M` at `fba0c3f`) or on Linux CI. This needs approval for an extra checkout.
3. Let Codex build the integrated candidate, as planned, and run native acceptance on that build.

When built, record: APK path, byte size, SHA-256, `aapt dump badging` package and SDK, `apksigner` certificate, and the bundle size. A helper script for this was prepared in the session scratchpad.
