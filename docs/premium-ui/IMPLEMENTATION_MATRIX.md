# Premium application implementation matrix

This tracks the integrated QA review. [Checkpoint](CHECKPOINT.md) and [handover](CODEX_HANDOVER.md) record the earlier development state. The [combined report](COMBINED_INTEGRATION.md) identifies the reviewed commits and release gates. References below are relative to mobile-app. “Emulator” means actual Android rendering or interaction. “Tests” means a controlled harness. Neither substitutes for owner sign-off.

## Checkpoint work items

| # | Area and implementation | Evidence and scope |
|---|---|---|
| 1 | Concept C in src/app/(tabs)/_layout.tsx | Emulator, all four modes. Integrated bar paints inset, filled selection, 12.5 sp labels. Navigation tests. |
| 2 | Raised lemon Add in same file | Preference-aware haptic, press feedback, quick-add route and clearance. Home captures and kitchen tests. |
| 3 | Icons in scripts/signature-glyphs.cjs and src/components/ui/icon.tsx | Generated family, navigation fills, directional marks. See icon comparison. |
| 4 | Shared AppHeader, ConnectedScreen, IntakeShell, Settings, scan and sheet | Top-level and modal back controls exercised. Legacy consumers compile. |
| 5 | Semantic roles in src/theme/tokens.ts | Light and dark surfaces, text and selected controls captured. |
| 6 | SigText and signatureType | English and Arabic rendering. Enlarged 130% test and responsive storage fix. |
| 7 | src/components/ui/signature.tsx and form-sheet.tsx | Shared choices, statuses, rows, header and sheet. WidgetPreviewCard lives with the gallery. Full mobile suite passed. |
| 8 | Add Studio · Kitchen in quick-add-screen.tsx | Search focus and capture routes tested. Nutrition shortcut retained. |
| 9 | Add Studio · Shopping | Needed-only household count and preview. Private draft route tested. |
| 10 | Add Studio · Recipe | Import and recipe destinations, no recipe published. |
| 11 | backend-add-food-screen.tsx | Search, quantity, localized storage, dates, sticky save. Disposable inventory write and error-path tests. |
| 12 | connected-shopping-screen.tsx | Needed/bought totals, actions, search and filters. Route reuse preserves pending edits. |
| 13 | Shopping sheet | Keyboard, selected result, quantity, units, actual disposable add and count. |
| 14 | intake-receipt-screen.tsx | Capture surface, typed text, real review, include/exclude and correction. Retry tests. Live photographed receipt pending. |
| 15 | scan-screen.tsx | CameraView retained. Permission, live emulated preview, manual lookup and unknown result. Physical camera acquisition pending. |
| 16 | voice-input.tsx and receipt review | Typed path and microphone interface. Lifecycle and late-event tests. Live speech quality pending. |
| 17 | src/app/widgets.tsx | Native switches, privacy, appearance, amount, list, refresh. Separate QA only. |
| 18 | Widget gallery and src/data/widget-previews.ts | All five from PR #46 renders. Android request and cancellation exercised. |
| 19 | RTL | Four-mode evidence includes Arabic alignment, flow, labels and back icons. |
| 20 | Appearance | Light and dark UI captures, System restored on emulator. |
| 21 | Accessibility | Labels and roles checked. Owner reported clear spoken QA widget labels. Exhaustive app focus traversal pending. |
| 22 | Keyboard and scaling | Emulator IME and 360 dp effective width. Sticky controls and reflow documented. |
| 23 | Navigation | Back, deep links and bilingual route tests. |
| 24 | Regression | [Failure inventory and counts](REGRESSION_RESULTS.md). No unexplained failures. |
| 25 | Native QA | Clean Expo generation, embedded ARM64/x86_64 APK, installed hash verified on both targets. |
| 26 | Hosted checks | Mobile CI green on all three source heads. See combined report. |
| 27 | Visual evidence | [Actual screenshots, scope and exceptions](VISUAL_ACCEPTANCE.md). Physical verification remains partial. |
| 28 | Integration | Separate draft PRs for both branches and combination. Awaiting acceptance before main or original-package work. |
