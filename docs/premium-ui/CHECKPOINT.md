# Premium app UI: checkpoint (Claude to Codex)

| | |
|---|---|
| Branch | `feat/premium-app-ui` (worktree `D:\RP`) |
| Baseline | `main` at `78189d4d6ebbebff1b590084cac25c1cdeb0de51` |
| Approved proposal | `650df396a60f146ba17cba159e139647f0c2c505` |
| Checkpoint commit | The commit that adds this file (`git log -1 -- docs/premium-ui/CHECKPOINT.md`) |
| Working tree after checkpoint | Clean; everything is committed and pushed |
| QA APK | **None built for this branch** |
| Running processes | A static docs server (`node serve.js D:\RP`, port 8767) for viewing concepts. It is stopped at checkpoint. No Gradle, Metro or emulator is running |

## Status labels

The labels used below are COMPLETE AND VERIFIED, IMPLEMENTED BUT UNVERIFIED, IN PROGRESS, NOT STARTED and BLOCKED. Here, "verified" means it typechecks and lints. **Nothing has been run on a device yet.**

| Area | Status | Notes |
|---|---|---|
| Part A proposal (HTML mockups, audit, design system) | COMPLETE AND VERIFIED | `docs/premium-ui/concepts/`, approved at `650df39` |
| Refined icon family (filled nav variants) | IMPLEMENTED BUT UNVERIFIED | `scripts/signature-glyphs.cjs` → `node scripts/build-icons.cjs` regenerates `src/components/ui/icon.tsx`. 87 glyphs (all old names kept), 6 filled. Board: `docs/premium-ui/concepts/icons.html` |
| Semantic tokens | IMPLEMENTED BUT UNVERIFIED | Added keys only (`canvas`, `surfaceSoft`, `line`, `brand*`, `lemon*`, `amber*`, `bloom*`, `fresh*`, `nav*`, `captureSurface`, `scrim`) plus `signatureType`, and `iconRoles` changed (navigation 26, stroke 1.75). The Bloom palette is **not** removed; legacy consumers are untouched |
| Shared components | IMPLEMENTED BUT UNVERIFIED | `src/components/ui/signature.tsx`: `SigText`, `AppHeader`, `SigButton`, `SegmentedControl`, `SurfaceCard`, `IconTile`, `MethodRow`, `ScopeChip`, `SectionLabel`, `SwitchRow`, `SelectionTiles`, `FilterChip`, `NoteLine`, `FoodThumb` |
| Bottom navigation (Concept C refined) | IMPLEMENTED BUT UNVERIFIED | `src/app/(tabs)/_layout.tsx`. The bar is opaque, attached to the bottom and paints the gesture inset; `TabBarClearance` = 66 + 22 + inset; the raised lemon Add is 60 dp; filled active glyph in a pill; haptic and ripple. **Causes 2 test failures** (see below) |
| Shared header | IMPLEMENTED BUT UNVERIFIED | `ConnectedScreen` uses `AppHeader` (`src/screens/connected-ui.tsx`); `IntakeShell` still uses `StudioHeader` (NOT STARTED) |
| Add to Remi (Kitchen, Shopping, Recipe) | IMPLEMENTED BUT UNVERIFIED | `src/screens/quick-add-screen.tsx` rewritten. Routes unchanged. Shopping previews the real household list (`useKitchenData(loadShopping)`). **1 test failure** |
| Add ingredient | IMPLEMENTED BUT UNVERIFIED | `src/screens/backend-add-food-screen.tsx`, presentation only. Store, save and retry are unchanged. Search autofocuses with `?focus=1`. **6 test failures** (source-shape expectations) |
| Shopping list and add-item sheet | IMPLEMENTED BUT UNVERIFIED | `src/screens/connected-shopping-screen.tsx`: summary card with tonal actions, sticky Add item footer, filter chips, `FoodThumb` rows, sheet restyle (household chip, autofocused search, result photos, result-naming button). The mutation, idempotency and list-creation code is untouched. **1 failure** (`test-kitchen.cjs:167`, settings/tabs, possibly the nav) |
| Receipt capture | IN PROGRESS | `src/screens/intake-receipt-screen.tsx`: new capture surface, primary/outline photo actions, tips card, manual row, privacy note. The review view (`ReviewView`) is not restyled |
| Voice and typed purchases | IMPLEMENTED BUT UNVERIFIED | `src/components/voice-input.tsx` final render replaced (mic card, live transcript, no waveform); purchase mode in `intake-receipt-screen.tsx`; "Read this text" becomes "Review these lines" / "Review purchases". **5 test failures** (`test-voice-lifecycle.cjs`) |
| Barcode scanner | NOT STARTED | `src/screens/scan-screen.tsx` |
| Widget settings and gallery | NOT STARTED | `src/app/widgets.tsx` |
| QA APK, screenshots, Samsung verification | NOT STARTED | |
| Draft PR | NOT STARTED | The branch is pushed |

## Exact stopping point

The last completed task was the receipt and purchase capture views; the typecheck passes after the final fix. Next in sequence were `scan-screen.tsx` and then `app/widgets.tsx`. The checkpoint was requested at that point.

## Test results at checkpoint

Command: `node --test scripts/test-*.cjs` in `D:\RP\mobile-app`. Result: **742 tests: 709 pass, 32 fail**. On the same machine, the baseline in `D:\Remi-Unified` passed 743 of 744.

- **Probably environmental (about 19).** These are GraphQL "validate against the backend schema" tests. `D:\RP\backend` has no `node_modules`, so the schema cannot be generated. They are listed by file: test-active-household:320, test-auth:31/236, test-authenticated-requests:438, test-backend-add-food:234, test-backend-kitchen:143, test-backend-recipes:163, test-backend-stock-actions:174, test-cooked-it:110, test-eating-plan-logic:20, test-eating-plan:46, test-email-verification:25, test-graphql-inventory:260, test-nutrition-targets:19, test-password-reset:33, test-plan-card:74, test-plan-fit:48/64. **Unconfirmed:** run `pnpm install` in `D:\RP\backend` and re-run them.
- **Caused by this branch (13), all to be fixed:**
  - `test-backend-add-food.cjs` 285, 307, 317, 332, 342, 360: Add ingredient UI tests that render the form with mocks. They expect the old `Button` / `Chip` / `ActionRow` structure, separate date buttons and hint placement. Fix the screen or update the tests while keeping their behavioral intent (units, storage, signed-out guard, search/select/clear, translated errors, save → refresh → navigate, hints inside the expanded controls).
  - `test-voice-lifecycle.cjs` 57, 75, 85, 97, 111: they render `VoiceInput` with mocks. The new render probably changed the node shape or labels they query (for example the old button label or the caption). Keep the lifecycle semantics: missing language remembered, recognizer-cannot-start message, late, duplicate and cancelled transcripts, permission denial and blur, network failure preserving the draft.
  - `test-v4-navigation.cjs` 12 and 39: the four-tab structure and the Add flow test (shopping versus kitchen versus local drafts). They probably assert old Add Studio strings or structure.
  - `test-kitchen.cjs` 167: language persistence updating "More, feature notices, Health and tabs". It probably reads the tab bar render (labels or `GlassMaterial`).
- **Not run:** lint on the whole app (lint was run on the changed files and is clean), clean prebuild, native build, GitHub CI.

## Important decisions

See `REQUIREMENTS.md` section D. In short:
- Concept C is opaque and attached to the bottom.
- The icons are Remi's own, with filled navigation variants.
- Selection is cobalt.
- Lemon means the primary action and the Add.
- States are honest: no waveform, no torch, "Added" only on confirmation.
- Tokens are added, never changed, so the Home and illustrated Kitchen screens stay identical.
