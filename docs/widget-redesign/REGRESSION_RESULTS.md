# Regression results: Signature Modern widgets

> See the [readability follow-up](READABILITY.md) for the current layouts, measured comparisons, signed-in checks and remaining owner review. This page records the earlier handover.

Run on 2026-12-17 against branch `feat/premium-signature-widgets`, which branches from `main` at `78189d4`.

## Automated

| Check | Command | Result |
|---|---|---|
| All mobile test scripts (as CI) | `node --test scripts/test-*.cjs` | **744 tests: 743 pass, 0 fail**, 1 not run |
| Widget card, renderer and resource tests | `node --test scripts/test-widget-cards.cjs` | 15 pass (2 new: RemoteViews class allow-list and no repeated attributes or `@font`; no ring without a goal and no `"null"` text) |
| Widget recovery and link tests | `test-widget-recovery.cjs`, `test-widget-link.cjs` | 21 and 1 pass |
| Type checking | `tsc --noEmit` | Pass (exit 0) |
| Lint | `expo lint` | Pass (exit 0) |
| Verification scripts | `test:transition`, `test:navigation`, `test:launch`, `test:team`, `test:logout-dialog` | All pass |
| Nutrition API contract | `test:nutrition-api-contract` | Not run: needs a live API (`EXPO_PUBLIC_API_URL`) |
| Clean Expo prebuild | `expo prebuild --clean --platform android --no-install` | Pass |
| Generated widget resources | `node scripts/check-widget-prebuild.cjs` | Pass |
| Native build | `gradlew :app:assembleDebug :app:assembleDebugAndroidTest` (embedded, arm64-v8a and x86_64) | Pass |
| Backend regression | Not run locally | No backend, database or JavaScript file changed; GitHub CI runs the backend workflow on the PR |
| GitHub CI | On the draft PR | See the PR checks |

## On-device (Android 15 x86_64 emulator, disposable AVD)

| Check | Result |
|---|---|
| APK identity | `com.remi.cookbook.v4.phasezero`, version 4.0.0 (1), V2 signer SHA-1 `5e8f1606…`, the existing QA certificate. The installed base hash matched the artifact |
| Secret scan | 3,976 entries; no private key, service account or admin SDK material (one false positive: the library string `google_auth_service_accounts`) |
| Picker previews | All five render in the launcher picker. An earlier "Can't load widget" for Meals (a disallowed `View` class) was fixed and is now covered by a test |
| Live render, 4 modes | Five pinned instances render in EN/AR × light/dark through `Tiles.render` |
| Water tap | Receive 95 ms → pending render 21 ms → expedited job start 21 ms → headless JS start 863 ms, auth 4 ms. The fixture owner is not a real session, so the JavaScript correctly replaced the cards with **Session expired · Sign in** and left no account data on screen |
| Isolation of states | Rendering is per type through the existing `operation(s,type)` and binding signatures. Snapshots confirm that a Water pending state changes only the Water pill and a Shopping pending state changes only its row |

**Not verified in this pass:** a signed-in end-to-end round trip against the isolated QA API and database (drink, undo, check and uncheck persisting server-side, multi-instance sync, offline replay). `Tiles.kt`, `WidgetJob.kt`, the JavaScript widget services and the backend are unchanged. Only layout IDs and bindings moved, and the receive path above shows the bindings still fire. A full signed-in pass on the QA API, then on the Samsung, should come before merge.

## Performance (same emulator, same fixture, 15 fixture applications each)

| Build | Renders logged (`RemiWidgetTime render_*`) | Median | p90 | Max |
|---|---|---|---|---|
| Accepted Phase 2 Closure (`c6a3e4ac…`) | 15 | 196 ms | 256 ms | 320 ms |
| Signature Modern (`2cf71244…`) | 45 | 146 ms | 186 ms | 218 ms |

A single Water render on tap took 21 ms. The new renderer is not slower on this emulator. The Closure APK is ARM64-only and ran under translation (the render code is Kotlin, not native). **The Samsung baseline was not re-measured.**

Bitmaps: one 88 dp ring, one segment bar and one or two 96 dp concentric-ring images, plus at most three recipe crops per widget, each capped at 2.75 × its dp size. That is fewer pixels than the previous 264 × 402 glass bitmap.
