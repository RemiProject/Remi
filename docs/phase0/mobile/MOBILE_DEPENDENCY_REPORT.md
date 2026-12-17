# Mobile dependency report

Scope: `mobile-app/package.json` and `mobile-app/pnpm-lock.yaml` (the only mobile lockfile). The backend lockfile is Codex's (`docs/phase0/backend/ADVISORY_TRIAGE.csv`).

## Method

`pnpm audit --json` (npm advisory database; only package names and versions are sent) before and after. Exposure was judged from the dependency path:

- **Runtime**: shipped in the APK's JavaScript bundle.
- **Build**: runs only on the developer or CI machine while bundling or prebuilding.
- **Dev**: lint and typecheck only.

## Before (baseline `b497c41`)

36 advisory rows: 1 critical, 12 high, 16 moderate, 7 low. This matches the due-diligence count of 36 mobile rows.

| Package @ version | Path | Exposure | Rows |
|---|---|---|---|
| node-forge 1.4.0 | expo → @expo/cli | Build/dev server (HTTPS dev certs) | 23 (8 high) |
| ws 8.22.0, 7.5.13 | expo → @expo/cli, @react-native/dev-middleware | Dev server only | 2 high |
| cross-spawn 7.0.6 | eslint | Dev (lint) | 3 (1 critical, 2 high) |
| terser 5.51.2 | expo → @expo/metro → metro-minify-terser | Build (minification) | 1 moderate |
| glob 13.0.6 | expo-splash-screen → @expo/config-plugins | Build (prebuild) | 3 moderate |
| minimatch 10.2.6 | eslint-config-expo → @typescript-eslint | Dev (lint) | 2 moderate |
| css-what 6.2.2 | react-native-svg → css-select | Runtime **only if** `react-native-svg/css` is imported | 3 moderate |

No advisory touched a package that the app imports at runtime, except css-what through react-native-svg's optional CSS entry point. The app never imports that entry point (no `SvgCss`, `SvgXml` or `react-native-svg/css` usage, and the package's main index does not import `./css`).

## Change (commit `9b380fb`)

Targeted `pnpm.overrides`, each staying within the current major:

| Override | Resolved |
|---|---|
| `node-forge@<1.4.4` → `^1.4.4` | 1.4.5 |
| `ws@>=8.0.0 <8.23.0` → `^8.23.0` | 8.23.2 |
| `ws@>=7.0.0 <7.5.14` → `^7.5.14` | 7.5.15 |
| `cross-spawn@>=7.0.0 <7.1.1` → `^7.1.1` | 7.1.2 |
| `terser@>=5.0.0 <5.51.3` → `^5.51.3` | 5.51.4 |

No direct dependency, Expo SDK or React Native version changed.

## After

8 moderate, 0 high, 0 critical:

| Package | Rows | Why not fixed | Mitigation |
|---|---:|---|---|
| glob 13.0.6 | 3 | Fix needs glob 14 (new major) under `@expo/config-plugins` | Build-time only, on trusted project files; revisit with the next Expo SDK |
| minimatch 10.2.6 | 2 | Fix needs minimatch 11 (new major) under typescript-eslint | Lint only, never shipped |
| css-what 6.2.2 | 3 | Fix needs css-what 8, but css-select 5 requires ^6 | Not imported by the app (source check). The bundle check is pending a successful APK build |

## Regression after the change

`pnpm.cmd typecheck` clean, `pnpm.cmd lint` clean, `node --test scripts/test-*.cjs`: 696 tests, 695 pass, 0 fail, 1 skipped (698 / 697 at the final commit) (live-backend test, gated by `REMY_TEST_API_URL`). `node scripts/test-push-expo-go.mjs` passes. The APK attempts used the new tree; see `APK_BUILD_REPORT.md`.

## Native dependencies (Gradle)

No Gradle or CocoaPods advisory scan was run; no approved scanner is configured in this environment. Native versions come from the Expo SDK 58 and React Native 0.88.1 templates via prebuild and were not changed. This remains an open item for release.

## Local build note (not committed)

The native Android build fails from a nested pnpm layout on Windows: ninja reports "build.ninja still dirty after 100 tries" for CMake modules (nitro-modules, worklets, expo-widgets), because object paths under `node_modules/.pnpm/<package>/node_modules/<package>/android/.cxx` approach the Windows path limit. A shorter virtual-store name (`--config.virtual-store-dir-max-length=24`) was not enough.

`D:\Remi-Final` builds because its `node_modules` was installed with the **hoisted** linker (recorded in its `.modules.yaml`). This worktree was reinstalled the same way:

`pnpm.cmd install --frozen-lockfile --config.node-linker=hoisted`

This only changes the local folder layout. The lockfile is unchanged, the full test suite passes on this layout (698 tests: 697 pass, 1 skipped). The hoisted layout still did not get the native build through (see `APK_BUILD_REPORT.md`), and CI on Linux is unaffected. No Windows long-path system setting was changed.
