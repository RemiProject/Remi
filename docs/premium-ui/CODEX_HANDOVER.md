# Codex handover: premium app UI (`feat/premium-app-ui`)

Read these first: `REQUIREMENTS.md` (complete spec and approvals), `CHECKPOINT.md` (status, failing tests) and `IMPLEMENTATION_MATRIX.md`. The design direction is **approved and final**; do not create a new one. The authoritative visuals are `docs/premium-ui/concepts/index.html` (approved at `650df39`) and `concepts/icons.html` (the refined icons that replace the proposal's icon board).

## 1. Where things are

| | |
|---|---|
| Repository | `RemiProject/Remi` (GitHub) |
| Canonical checkout | `D:\Remi-Unified`. Leave its branch alone, and **never** prebuild there: its `mobile-app/android` is the owner's original-package build tree (`com.remi.cookbook.v4`) |
| This work | Worktree `D:\RP`, branch `feat/premium-app-ui`, from `main` `78189d4` |
| Widget work (yours, separately) | Branch `feat/premium-signature-widgets`. Do not mix the branches; the only shared concern is the app-side widget gallery previews |
| App | Expo Router (`mobile-app/src/app`), tabs in `src/app/(tabs)/_layout.tsx`, screens in `src/screens`, primitives in `src/components/ui/core.tsx` and the new `src/components/ui/signature.tsx`, tokens in `src/theme/tokens.ts`, icons generated into `src/components/ui/icon.tsx` from `scripts/signature-glyphs.cjs` (`node scripts/build-icons.cjs`) |

## 2. Resume safely

```powershell
cd D:\RP; git fetch origin; git switch feat/premium-app-ui; git pull --ff-only
cd mobile-app; pnpm install --frozen-lockfile --config.node-linker=hoisted   # node_modules already present in D:\RP
cd ..\backend; pnpm install --frozen-lockfile                                  # needed by the GraphQL schema tests
cd ..\mobile-app; npx tsc --noEmit; npx expo lint; node --test scripts/test-*.cjs
```

## 3. First exact task

Install the backend dependencies in `D:\RP\backend`, re-run the suite, and confirm which of the 32 failures remain. Then fix the 13 branch-caused failures listed in `CHECKPOINT.md`:
- `test-backend-add-food.cjs` 285 to 360.
- `test-voice-lifecycle.cjs` 57 to 111.
- `test-v4-navigation.cjs` 12 and 39.
- `test-kitchen.cjs` 167.

Read each test first. Keep its *behavioral* intent: units, storage, signed-out guard, search/select/clear, translated errors, save → refresh → navigate, voice lifecycle races, tab labels and order, Quick add routing. Adjust the screen where behavior regressed, and update a test only where it asserted the old markup.

## 4. Remaining tasks, in order

1. Fix the failing tests (above) until the suite is back to baseline (743/744).
2. **Barcode scanner** (`src/screens/scan-screen.tsx`): dark capture surface with lemon frame corners, `AppHeader`, a bottom sheet with "Type the barcode number" and "Say or type the product", result card styling. Keep `CameraView` (EAN-13/8, UPC-A/E), the permission flow, lookup and matching, the amount stepper and add/log actions. **No torch.**
3. **Widget settings and gallery** (`src/app/widgets.tsx`):
   - Privacy with `SwitchRow`. Keep `configure()`, so turning visibility off still clears widgets and cancels pending retries.
   - Appearance with `SegmentedControl` (system/light/dark, icons auto/sun/moon).
   - Water per tap (150/250/500) as a segmented control; selected list as a row or chips.
   - Refresh as a quiet status row.
   - Gallery cards for the five widgets: preview, name, purpose, sizes, add button. `tiles.pin(name)` returns whether Android **showed** the request; say "Request sent", never "Added", unless confirmation is observed.
   - Previews must reflect the **final native widget implementation from the widget branch**: render a small RN preview or use exported images from there. Do not copy native widget files.
4. **Receipt review** (`ReviewView` in `intake-receipt-screen.tsx`): restyle rows and loading, processing and error states without changing parse, match, include and add semantics or duplicate protection.
5. **Headers**: switch `IntakeShell` (`src/screens/intake-shell.tsx`) to `AppHeader`. Check search and settings header variants.
6. **Bottom sheet**: optional restyle of `src/components/ui/form-sheet.tsx` (handle, header, close). It is shared by other screens, so verify every consumer.
7. Apply Signature icons where the redesigned screens still show `AddStudioArt` (for example the receipt review lines).
8. **QA build** (section 5), install on an emulator (QA package only), and take screenshots of every screen in EN/AR × light/dark plus font scale 1.3.
9. **Measure** interaction effort on the device (taps and scrolls) against the table in `concepts/index.html` §8. Report measurements only.
10. Accessibility pass (TalkBack labels, switch states, focus order, contrast).
11. Docs: `VISUAL_ACCEPTANCE.md`, `REGRESSION_RESULTS.md` and the changed-file inventory; draft PR; CI green.
12. After the owner approves both branches: an integration plan, then one final `Remi-Unified.apk`. **Do not merge to main yourself.**

## 5. Build (isolated QA)

Build only from the short-path worktree. Windows MAX_PATH breaks CMake/ninja in longer paths (`D:\Remi-Signature-Build` failed, `D:\RS` worked).

```bash
cd /d/RP/mobile-app
export ANDROID_HOME="$LOCALAPPDATA/Android/Sdk" EXPO_PUBLIC_API_URL='http://127.0.0.1:3103' NODE_ENV=production CI=1 EXPO_NO_DOTENV=1 REMI_QA_ANDROID=1
export REMI_QA_GOOGLE_SERVICES='D:\Remi-QA\google-services.json'     # QA Firebase client file; never commit it
pnpm exec expo prebuild --clean --platform android --no-install
node scripts/check-widget-prebuild.cjs
cd android
./gradlew.bat :app:createBundleDebugJsAndAssets --rerun -PremiEmbedded=true -PreactNativeDevServerPort=8083 "-PreactNativeArchitectures=arm64-v8a,x86_64" --max-workers=3
./gradlew.bat :app:assembleDebug :app:assembleDebugAndroidTest -PremiEmbedded=true -PreactNativeDevServerPort=8083 "-PreactNativeArchitectures=arm64-v8a,x86_64" -Pexpo.useLegacyPackaging=true --max-workers=3
```

- The package is `com.remi.cookbook.v4.phasezero`, signed with the existing QA development certificate (SHA-1 `5e8f1606…`). It installs beside the original app, never over it.
- **Disk:** each worktree with `node_modules` plus an Android build is about 8–10 GB. D: hit 0 GB once and hung the native compile. Keep only one build worktree; check free space with `(Get-PSDrive D).Free` before building; stop stale Gradle and Kotlin daemons (`gradlew --stop`).
- **Deleting a worktree:** `git worktree remove` fails on long paths. Use `node -e "require('fs').rmSync('D:/X',{recursive:true,force:true})"` only for your own unregistered build copies.
- **Emulator:** the AVD `Remi_Signature_QA` (API 35, x86_64) exists. The widget branch has a QA-only instrumentation fixture for widgets; app screens need a signed-in QA session.

## 6. Isolated QA infrastructure for signed-in screens

Real screenshots need an authenticated session against an **isolated** API and database, never the owner's original API (port 3001, database `ai-kitchen-db`).
- Earlier phases used a QA API on port 3103 via `adb reverse` with disposable databases (`r2test`, `r2live`). There is a phase-0 isolated Postgres container (`remi-phase0-backend-b497`, 127.0.0.1:55481).
- `D:\Remi-Unified\artifacts\Resume-IsolatedApi.ps1` and the phase docs (`docs/phase1/ANDROID_BUILD.md`, `docs/phase2/*`) describe the setup. Read them; they were not re-verified here.
- The demo account helper is `mobile-app/scripts/demo-account.mjs` (local test values only).
- **Not set up in this session.**

## 7. Must stay unchanged

Google Sign-In; existing sessions; Firebase notifications; secure Wi-Fi/LAN; original database compatibility; household isolation; inventory; catalogue search; shared shopping and private quick lists; receipt processing; barcode lookup; voice purchases; recipe import; nutrition; all five native widgets and their privacy; deep links; offline and retry; duplicate-operation protection (idempotency keys in shopping and add-food).

No functional regression has been observed on a device, because none was tested. The 13 failing tests may indicate regressions until proven otherwise.

## 8. Local-only material (do not commit; do not print)

- `D:\Remi-QA\` holds the QA and original Firebase client and service files.
- Signing keys are in the Android debug and QA keystores.
- `C:\RemiRecovery\…` holds connection scripts.
- `D:\Remi-Unified\artifacts\` holds APKs and evidence; it is git-ignored.

## 9. Coordination with the widget branch

- **Shared files:** none of the app files changed here are native widget files. Possible overlap at integration: `mobile-app/plugins/*` and `native-widgets/*` (widget branch only) versus `src/app/widgets.tsx` (this branch).
- Each branch was cut from `78189d4`, so merges should be clean apart from `src/theme/tokens.ts`, if the widget branch touched it (it did not as of `6d5e2f6`).
