# Remy UI audit progress

Last updated: 2026-11-29 (Africa/Cairo). Work stopped at the user's request; this is the handoff checkpoint.

## Design direction

Remy is a calm kitchen workbench for managing food, recipes, plans, shopping, nutrition, and connected household tasks. Task content leads; controls stay compact and predictable; cobalt, lemon, hot pink, the wordmark, and the mascot provide identity without decorative clutter.

## Recovered and accepted work

- Responsive gutters and centered tablet content.
- Shared type, color, spacing, radius, input, card, button, chip, focus, pressed, disabled, modal, and navigation roles.
- Subtle borders instead of excessive elevation.
- Accessible 44–48 px shared targets and compact bottom navigation.
- Improved keyboard handling, responsive Home hero/mascot, full-bleed hero spacing, and grouped More rows.
- Existing inventory, recipe, planner, shopping, nutrition, authentication, backend, and IoT behavior preserved.

## Continuation changes

- Constrained the tab shell and flex children to the viewport.
- Made planner week controls and recipe-import steppers true 44 × 44 targets.
- Replaced hard-coded planner carousel gutters with the shared responsive gutter.
- Made shopping-row removal a stable 44 px target with a semantic pressed surface.
- Constrained shared `Screen` and authentication scroll containers using border-box sizing; centered constrained footers.
- Corrected test harnesses to mock `useWindowDimensions`, `screenGutterForWidth`, and radius tokens. Production behavior was not weakened to satisfy tests.
- Added CDP capture scripts that emulate exact logical device widths and report `innerWidth` versus `scrollWidth`.

## Route checklist

Legend: **Rendered** means inspected from an actual headless browser render. **Static** means source-inspected and compiled/exported only.

- [x] `/`, `/(tabs)` — Rendered in the earlier workflow at 320, 360, 390, 430, and 768 px. Repeat authenticated exact-device capture remains.
- [x] `/kitchen`, `/(tabs)/kitchen` — Rendered at exact 320 px in signed-out/error state. Populated/search/filter states remain.
- [ ] `/add`, `/(tabs)/add` — Static; backend and local chooser variants remain.
- [ ] `/plan`, `/(tabs)/plan` — Static; empty/populated/editing states remain.
- [ ] `/nutrition`, `/(tabs)/nutrition` — Static; empty/populated/goal states remain.
- [ ] `/health`, `/(tabs)/health` — Static.
- [x] `/more`, `/(tabs)/more` — Rendered at exact 320, 360, 390, and 430 px signed out; measured without horizontal overflow.
- [x] `/login` — Rendered at exact 320 px; authenticated fixture login exercised successfully.
- [x] `/signup` — Rendered at exact 320 px (top/scrolling portion).
- [x] `/verify-email-code` — Rendered at exact 320 px.
- [x] `/forgot-password` — Rendered at exact 320 px.
- [ ] `/reset-password` — Static.
- [x] `/onboarding` — First authenticated step rendered at exact 390 px. Remaining steps remain.
- [ ] `/food-entry` — Static; backend/local variants remain.
- [ ] `/food/manual` — Static; backend/local variants, validation, and keyboard states remain.
- [ ] `/food/edit/[id]` — Static; backend-unavailable and local edit states remain.
- [ ] `/food/[id]` — Static; backend/local, missing/read-only/action-dialog states remain.
- [x] `/quick-add` — Rendered at exact 320 px.
- [x] `/quick-shopping` — Rendered at exact 320 px.
- [x] `/receipt` — Rendered at exact 320 px in signed-out gate. Intake/review states remain.
- [x] `/import-recipe` — Rendered at exact 320 px in signed-out gate. Entry/loading/error/preview/duplicate states remain.
- [ ] `/recipes/[id]` — Static; loading/error/populated/read-only states remain.
- [ ] `/cooking/[id]` — Static; progress/completed states remain.
- [ ] `/cooked-it` — Static; confirmation states remain.
- [x] `/feature` — Settings, signed-out Profile, authenticated Profile, and signed-out Recipes/error state rendered at exact 320/390 px. Other feature destinations remain.
- [x] `/legal` — Privacy policy rendered at exact 320 px. Terms remains.
- [ ] `+not-found` — Exported; remains to render.

## Associated screens and states

- [x] Profile and Settings — rendered signed out/authenticated as applicable.
- [ ] Shopping list — Static; authenticated render pending.
- [x] Recipe catalogue — signed-out/error render only; populated state pending.
- [ ] Household / IoT and Notifications — Static; authenticated renders pending.
- [ ] Saved intake photos, assistant, leftovers, and contact — Static.
- [ ] Confirmation dialogs, filter modals, stock-action dialogs, metadata editor, and remaining loading/empty/error states — Static.

## Files modified during continuation

- `src/app/(tabs)/_layout.tsx`
- `src/screens/connected-planner-screen.tsx`
- `src/screens/connected-shopping-screen.tsx`
- `src/screens/import-recipe-screen.tsx`
- `src/components/ui/core.tsx`
- `src/components/auth-ui.tsx`
- `scripts/test-backend-kitchen.cjs`
- `scripts/test-kitchen.cjs`
- `scripts/capture-ui-audit.mjs`
- `scripts/capture-authenticated-ui-audit.mjs`
- `UI_AUDIT_PROGRESS.md`

## Verification status

- TypeScript: passed after the continuation changes.
- Expo lint: passed after the continuation changes.
- Production web export: passed for all 35 static routes in `dist-ui-audit-final`.
- Complete tests before harness correction: 525 passed, 6 failed, 1 skipped. All six failures were missing responsive API/token mocks.
- Targeted verification after correction: 33 passed, 0 failed (`test-backend-kitchen.cjs`, `test-kitchen.cjs`).
- Final complete run (2026-11-29, `node --test scripts/test-*.cjs`, CI env `CI=true`, `REMY_TEST_API_URL` empty): 532 tests, 531 passed, 0 failed, 1 skipped. The skip is the existing live-backend/CORS test that CI skips when the URL is empty; it was not changed.
- `pnpm run typecheck`: exit 0. `pnpm run lint`: exit 0. `expo export --platform web`: exit 0 (static export, scratch output only).
- Web preview only. No Android/iOS native run was performed in this session.
- Screenshots are under `verification/ui-audit/`.
- Exact captures use CDP device metrics. Checked widths reported `scrollWidth === innerWidth`; desktop `--window-size=320` must not be used because Edge can crop a larger minimum CSS viewport.

## Authenticated fixture and capture checkpoint

- The documented iOS fixture was created against the active development API through a temporary local port-3100-to-3000 TCP bridge.
- Random credentials remain only in ignored `verification/ios/credentials.json`. Never print or commit them.
- The audit-only web export was rebuilt with `EXPO_PUBLIC_API_URL=http://localhost:3000`, required for production-mode local login.
- Authenticated Profile and the first onboarding step were rendered.
- `scripts/capture-authenticated-ui-audit.mjs` logs in successfully. The traversal was stopped mid-run at the user's request. On resume, finish/skip onboarding through the real UI and continue captures in the same in-memory web session.

## Environment and blockers

- This copy has no `.git` metadata; historical status/diffs/commits are unavailable. Treat existing files as user-owned.
- The connected interactive browser host was unavailable; CDP-controlled headless Edge works.
- No `adb` or `emulator` command is installed/on PATH. Android emulator verification is unavailable here; iOS simulation is unavailable on Windows.
- Background audit services may need restarting: static server on 8081, Expo on 8082, CDP Edge on 9223, and the temporary fixture bridge on 3100.

## Resume tasks

1. Run the complete test suite and confirm zero failures overall.
2. Resume `scripts/capture-authenticated-ui-audit.mjs`, finish/skip onboarding, and capture populated Home, Kitchen, Recipes, Planner, Shopping, Household, Notifications, and Nutrition.
3. Render remaining public routes/states at exact 320, 360, 390, 430, and 768 logical widths.
4. Continue rendered/static audit of food add/edit/detail, recipe detail/cooking, receipt review, import preview, and dialogs.
5. Update this file after each batch, then rerun typecheck, lint, complete tests, and production export.

## Session checkpoint: 2026-11-29 verification run

- Re-ran all gates on the current tree. Results are listed under "Verification status" above.
- No route status was upgraded in this pass. Routes marked Static remain Static: no new rendered captures were taken here.
- Not done in this pass: before/after screenshots for all ~35 routes, authenticated populated-state captures, and the remaining resume tasks 2–5 below.

## Session checkpoint: 2026-11-29 repair and shared-control pass

The handoff notes above were out of date. At the start of this pass the tree did not build: `src/components/ui/core.tsx` had an unquoted `accessibilityRole=button`, and `back-button.tsx` used a `cubicBezier` value where Reanimated expects an easing function. Both are fixed. Several test harnesses also failed because they did not mock the `BackButton` module split out of `core.tsx`.

### Fixed in this pass
- `core.tsx`: `accessibilityRole="button"` (syntax error that broke typecheck, lint and five test files).
- `back-button.tsx`: `Easing.bezier` in place of `cubicBezier`. The back control is now a borderless 44 pt link (arrow + label, no tinted circle or border at rest), aligned to the gutter, with a press tint and a focus outline. It keeps RTL mirroring and the same `goBackOr` fallback.
- `theme/tokens.ts`: new `radii.control` (14). Buttons use it instead of the pill (`radii.pill`), so primary actions read as controls. Chips, search fields and segmented thumbs stay pill-shaped.
- `DESIGN.md` (repo root) updated for the button radius and the back-control style.

### Test harness corrections (no assertions weakened)
- `test-home.cjs`, `test-inventory.cjs`, `test-backend-recipes.cjs`, `test-ui-direction.cjs`, `test-button-transform.cjs`: mock `@/components/ui/back-button` / `./back-button` as the other shared modules are mocked.
- `test-inventory.cjs`: the back-control check now looks for the `BackButton` element (also inside `PageHeader`'s `back` prop). It previously looked for `icon === 'back'`, which the shared control no longer uses.
- `test-home.cjs`: the recipe-step assertions now select `StepToggle`, the checkbox the screen actually renders for each step. The screen no longer uses `Chip` for steps.

### Verification (this pass, final tree)
- `pnpm.cmd run typecheck`: exit 0.
- `pnpm.cmd run lint`: exit 0.
- `CI=true REMY_TEST_API_URL= node --test scripts/test-*.cjs`: 532 tests, 531 pass, 0 fail, 1 skipped (the existing live-backend/CORS test).
- `expo export --platform web`: exit 0 (scratch output, not committed).
- Web preview at 390 px (Browser pane, dark theme): `/signup`, `/login`, `/more` rendered; the new back control and the 14 pt button radius are visible; no horizontal overflow observed on these three.

### Still not done (honest status)
- Routes not re-rendered in this pass: all others, including the authenticated populated states. The route checklist above is unchanged for them.
- Icon system: still `expo-symbols` names via `icon.tsx`. Web renders some glyphs as fallback text (for example the select chevron shows as "v" on `/signup`), so an icon-family pass is still needed.
- Card, spacing and typography audits across screens: not started beyond the shared tokens.
- No Android hardware-back or iOS gesture verification (no device or emulator here).
- No before/after screenshot set for this pass.

## Session checkpoint: icon system and auth glyphs (2026-11-29, pass 2)

### Done
- **Icon system:** `src/components/ui/icon.tsx` now draws every glyph itself: one 24-grid outline family, same stroke, round caps and joins, rendered with `react-native-svg` (already a dependency). This replaces `expo-symbols` on the app's icon path. The same `IconName` keys are kept, so call sites did not change. A `chevronDown` glyph was added for dropdowns. Directional glyphs (`back`, `chevron`) mirror under RTL.
- **Text glyphs removed from auth:** the country dropdown `⌄`, the selected-country `✓`, and the password rules' `✓`/`○` are now icons. Shared `PasswordRule` in `src/components/auth-ui.tsx` is used by signup and forgot-password.
- **Harness corrections (no assertions weakened):** test mocks for the new icon module and `PasswordRule` in the auth, email-verification, forgot-password, receipt, cooking and UI-direction harnesses. `react-native-svg` is stubbed in the UI-direction harness.
- **Verification:** typecheck exit 0; `pnpm run lint` exit 0; `node --test scripts/test-*.cjs` (CI=true): 532 tests, 531 pass, 0 fail, 1 skipped; `expo export --platform web` exit 0.
- **Rendered at 390 px (headless Edge via `scripts/capture-ui-audit.mjs`, export built with `EXPO_PUBLIC_API_URL=http://localhost:3000`):** `/`, `/kitchen`, `/more`, `/nutrition`, `/recipes`, `/shopping`, `/feature`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email-code`, `/onboarding`, `/quick-add`, `/quick-shopping`, `/receipt`, `/import-recipe`, `/legal`, `/food-entry`, `/cooked-it`, `/add`, `/health`, `/plan`. Each capture reported `scrollWidth === innerWidth` (390). Screenshots are in `verification/ui-audit/2026-11-29-after-390/`. `/recipes` and `/shopping` are not routes (they show `+not-found`), and `/add`, `/health`, `/plan` redirect to Home while signed out.

### Not done (honest scope)
- **Authenticated and populated states:** no backend fixture is running, so Kitchen, Planner, Nutrition, Health, Shopping, Recipes and Household only render their signed-out or error states. Populated states are not verified.
- **Remaining screens:** no per-screen spacing, typography or card redesign pass has been done. The shared tokens and components are the only design changes so far.
- **Other 390 px routes not captured:** `/cooking/[id]`, `/recipes/[id]`, `/food/[id]`, `/food/manual`, `/food/edit/[id]`, `/feature?id=…` destinations, and `/cooked-it` states.
- **Widths:** only 390 px was captured in this pass. The 320, 360, 430 and 768 sets from earlier are stale and were not re-captured.
- **Text checkmarks left:** `nutrition-screen.tsx` still uses a `✓` text mark on closed rings. It renders in the system font, but it has not been converted to the icon family.
- **Template leftovers:** `src/components/ui/collapsible.tsx` and `src/components/app-tabs.web.tsx` still use `expo-symbols` (`SymbolView`). They are Expo starter files with no importers. They were left in place rather than deleted.
- **Build caveat:** a production web build without `EXPO_PUBLIC_API_URL` renders connected screens blank (the app throws "Set EXPO_PUBLIC_API_URL for this build"). That is existing behaviour, not caused by this pass, but it deserves a graceful message.
- **Native:** no Android or iOS run; hardware back and gesture behaviour is not verified.
- **Browser tooling:** the in-app Browser pane screenshot tool was unreliable; the CDP capture script was used instead.

## Session checkpoint: cards, error state, cleanup, local backend (pass 3)

### Done
- **Graceful connectivity state:** `src/components/app-error-boundary.tsx` wraps the root layout. A render failure (for example a missing `EXPO_PUBLIC_API_URL`) now shows a bilingual "can't reach your kitchen" screen with a retry, instead of a blank page. It uses fixed colours so it works even if the theme provider is what failed, and it logs the raw error without showing it.
- **Nutrition rings:** the textual `✓` is now the shared check icon (`src/screens/nutrition-screen.tsx`).
- **Unused template code removed after verifying it had no importers:** `src/template-screens/`, `src/components/ui/collapsible.tsx`, `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`, `src/components/themed-text.tsx`, `src/components/themed-view.tsx`, `src/components/hint-row.tsx`, `src/components/web-badge.tsx`.
- **Card surfaces:** one `radii.card` (16) token for cards and recipe photos. The recipe time badge uses the small radius instead of a pill.
- **Local backend (dev only):** the Postgres container (`backend/docker-compose.yml`, service `db`) and Mailpit are running. Migrations are applied and the reference seed is loaded on the local dev database `ai_kitchen` on port 5433. The API on `localhost:3000` was already running; this session used it and did not replace it. CORS allows only `http://localhost:5173`, so the preview is served on that port.
- **Test account:** a dev-only account was created through the real register and verify flow (codes read from the local Mailpit inbox). Credentials are in `verification/local-dev/credentials.json`, which is now git-ignored. The login mutation succeeds when called directly.
- **Verification:** typecheck exit 0; lint exit 0; tests 532 total, 531 pass, 0 fail, 1 skipped; web export exit 0 (built with `EXPO_PUBLIC_API_URL=http://localhost:3000`).

### Not done (honest status)
- **Populated states are not captured.** The browser login hangs at "Please wait…" in headless Edge. The API login works directly, and a fresh tab can reach the API (HTTP 200). The stuck tab was closed, but the capture still timed out. The cause is not yet diagnosed.
- **Card, spacing and per-screen layout redesign** is still limited to the shared surfaces above. No screen-by-screen spacing or composition pass has been done.
- **Fresh 320/360/430/768 captures** have not been taken in this pass. Only the earlier 390 px set exists.
- **Background API processes** (`node dist/main.js` on 3000, a static preview server on 5173, and a headless Edge with CDP on 9223) are still running. Docker containers `ai-kitchen-db-1` and `ai-kitchen-mailpit-1` are running as well.

## Session checkpoint: glass tab bar, food media, login diagnosis, populated captures (pass 4)

### Done
- **Floating glass tab bar** (`src/app/(tabs)/_layout.tsx`): the tab list is now a rounded floating bar with a translucent fill, a bright rim, a faint cobalt glow, and a lemon active-tab fill (`glassIndicator`). The fill is the fallback on native, because `expo-blur` is not bundled and no dependency was added. On web, the bar also gets a backdrop blur. Destinations, the quick-add button and safe-area handling are unchanged. Tokens `glassFill`, `glassBorder`, `glassGlow` and `glassIndicator` live in `src/theme/tokens.ts` for both themes.
- **Food photos are no longer cropped:** the new `src/components/food-media.tsx` (`FoodMedia`) fits photos with `contain` on a warm stone field. Recipe-card photos use a square frame, which matches the square catalogue photos, and no longer use `cover` with a 4:5 frame. `FoodImage`, `RecipeArt`, `RecipePlaceholder` and the intake-photo card use `contain`.
- **Browser login blocker: diagnosed, not an app bug.** Instrumented runs showed that the login POST reaches the API and returns the expected result. The "Please wait…" stall happened because headless Edge does not deliver responses for a background tab until it is brought to front (`Page.bringToFront`). A second "incorrect password" result came from stale text left in the form by earlier runs. Auth code was not changed.
- **Authenticated capture script** (`scripts/capture-authenticated-ui-audit.mjs`) now brings the tab forward, clears fields before typing, and takes its base URL, credentials file and output directory from environment variables.
- **Populated-state captures** (signed in as the dev test account, local API with the reference seed): `verification/ui-audit/2026-11-29-auth-390-v3/`. These show the signed-in Profile, Home, Household, Kitchen helper, Notifications, Food & wellbeing, Cookbook and Shopping list at 390 px. The account has no inventory, so product and inventory cards with real data have not yet been seen.
- **Breakpoint captures:** signed-out routes at 320, 360, 430 and 768 px, in fresh directories `verification/ui-audit/2026-11-29-after-<width>/`.

### Not done
- **Real inventory, recipes, planner entries, nutrition and health data** are not in the dev account, so those populated cards are unverified. Adding them through the app would write to the dev database. That was not done in this pass.
- **Per-screen layout redesign** (phase 7) is not done. Changes so far are the shared surfaces, the tab bar and the food photos.
- **Card redesign** (phase 5) is limited to the recipe card and the shared card radius. Food, product, shopping, planner, nutrition, health, household, IoT and notification cards have not been reworked.
- **Spacing audit, typography pass and button screen-level pass** are not done.
- **Android, iOS and native back gestures** are not tested; there is no emulator here.
- **Glass blur on native** is not implemented. The native fallback is the translucent fill only.

## Session checkpoint: grouped lists, not-found page, lint and harness repair (pass 5)

### Done
- **Grouped lists** (`src/components/ui/core.tsx`): `ListGroup` (one surface with hairline dividers) and `ListRow` (title, caption, trailing actions). Used for notifications (updates and email preferences) and household members. These replace one card per item, which made lists tall and repetitive.
- **Not-found route** (`src/app/+not-found.tsx`): a Remy page with a bilingual title and one "Back to home" button, replacing the framework's default black screen.
- **Lint:** the three genuine warnings (unused `Image`, `View` and `colors`/`useRemyTheme`) are removed. Expo lint reports 0 problems.
- **Harness repair (no assertions weakened):** `test-kitchen.cjs` now mocks `expo-glass-effect`, `react-native-reanimated` and `useEffect` for the glass tab bar. The tab-structure assertions follow the glass bar and quick-add component. The first assertion checks merged styles, and the second checks the quick-add label, not its child position.
- **Food images:** every `contentFit="cover"` is now `contain` (kitchen rows, Home, onboarding illustration).
- **Development data:** realistic dev-only data is in the local `ai_kitchen` database through the app's own GraphQL mutations: 12 inventory items (fresh, expiring and expired), two shopping lists, two recipes, four planned meals, and two logged meals. Seed script: `verification/local-dev/seed-dev-data.mjs`. It refuses to run for any account except the dev test account.

### Verification (this pass)
- `pnpm run typecheck`: exit 0. `pnpm run lint`: exit 0, 0 warnings.
- `node --test scripts/test-*.cjs` (CI=true): 532 total, 531 pass, 0 fail, 1 skipped (baseline preserved).
- `expo export --platform web`: exit 0.
- Populated 390 px captures: `verification/ui-audit/2026-11-29-populated-390/` (kitchen, recipes, nutrition, home, profile, more, shopping and others). Direct URL loads of `/household` and `/notifications` are not routes, so those show the not-found page; the real destinations are reached through More. Kitchen and Nutrition captured signed out on direct loads, because the session does not persist on a cold URL load. The capture script's in-app navigation logged in correctly.
- Breakpoint captures at 320, 360 and 390 px (signed out) and 430 px (partial) are in `verification/ui-audit/2026-11-29-after-<width>/`. They came from earlier builds, and the 768 px set is missing. Treat them as partial and older than this pass.

### Not done (honest status)
- **Full screen-by-screen redesign is not complete.** Per-screen composition passes, the spacing audit, the typography pass, and the card redesign for product, recipe, shopping, planner, nutrition, health, household, IoT and dashboard cards are still open. This pass changed notifications, household and the not-found page only.
- **Populated screens for recipes, planner, shopping, nutrition and health were not re-reviewed** after this pass's changes. The session-persistence issue on direct URL loads also remains.
- **Floating plates:** no isolated food assets exist in the repo, and none were created. Photos stay contained.
- **Back-button and header audit, and interactive-control pass:** not done in this pass.
- **Native testing:** none. No Android or iOS run, and no native back-gesture verification.
- **Source-review note:** the tab layout now contains a native `GlassView` path and reanimated motion. That change was made outside this session. Its tests were adapted to the new structure, without weakening assertions.

## Session checkpoint: glass bar structure and quick-add (pass 6)

### Done
- **Glass bar restructured** (`src/app/(tabs)/_layout.tsx`) into three layers: a shell that casts the shadow and owns the margins (it never clips), a clipped glass layer that carries the material (translucent fill; backdrop blur on web; native `GlassView` on iOS when available), and the tabs above it. The old full-width sheen pill is removed. A single specular line stays on the top edge. The bar is slimmer (radius 28, 6 px padding).
- **Quick-add:** now a 48 px brand-pink circle with a thin white rim and a soft pink glow, instead of a squared halo. Same destination and accessibility label.
- **Verified:** the populated-route capture of Kitchen at 390 px (`verification/ui-audit/2026-11-29-pass6-390/kitchen-390.png`) shows the compact floating bar with its glass rim. Signed-in populated states were not captured in this pass.
- **Gates:** typecheck 0; lint 0 problems; tests 532 total, 531 pass, 0 fail, 1 skipped; web export built.

### Observed, not fixed
- On a cold URL load, the first capture of `/` once showed the not-found page. A retry showed Home correctly, so this looks like a cold-start race in the router. It needs a reproduction before any change.
- Signed-out state on direct URL loads: the session does not persist on cold loads (see pass 4 notes).

### Not done
- **Card redesign** (food, beverage, recipe, product, inventory, shopping, planner, nutrition, health, IoT): not started in this pass. Recipe and inventory cards need populated captures before changing.
- **Food and beverage image layers:** no beverage assets or transparent plate assets are in the repo. The three-layer media architecture was not implemented. Photos stay contained.
- **Android glass:** no backdrop blur. The translucent fill is an approximation, not native glass. No blur dependency was added.
- **Native verification:** none (no iOS or Android runs).

## Session checkpoint: food-media layers, recipe card, Android blur (pass 7)

### Done
- **Three-layer food media** (`src/components/food-media.tsx`): an outer reserved frame that never clips; a decorative layer (a circle for `plate`, a rounded field otherwise) that clips only to its own shape; and the subject, contained in its own padded box and never clipped by the decoration. Variants: `plate` (round plates and bowls, with `float` to let the dish sit above a smaller circle), `tall` (bottles, cups, glasses, cans, cartons: generous vertical padding so tops and bases stay visible), `photo` (rectangular photographs, contained, never cropped), `thumb` (list thumbnails). A failed image shows the fallback icon.
- **Callers updated:** recipe grid cards and heroes use the matching variant. Inventory rows (`BackendFoodRow`) use the thumb variant. `FoodImage` keeps its loading and failure contract, with the stone field and fallback icon behind a contained photo.
- **Recipe card** (`src/components/recipe-card.tsx`): now a quiet surface with a hairline border. The photo sits in an 8 pt inset, the title reserves two lines so a grid shares one baseline, and time and cuisine move into a single meta line with a small clock icon. The time badge over the photo is removed.
- **Android blur:** `expo-blur` (~58.0.6, installed with `expo install`) is added. The glass bar uses `BlurView` on Android and on iOS without Liquid Glass. Native `GlassView` on iOS 26+ and CSS backdrop blur on web are unchanged. The Android fallback is still a translucent tint over a real blur, not native Liquid Glass.
- **Lockfile:** `pnpm-lock.yaml` was synced with `pnpm install --lockfile-only`. Note that `expo install` also rewrote `package-lock.json`; that file is not part of the pnpm workflow, and I could not restore its previous contents because the repo has no git history. Review or revert it before committing.
- **Tests:** new `scripts/test-food-media.cjs` (6 tests) checks layout rules for plate, floating plate, tall beverage, thumb, photo and failure states. Harness mocks were extended for `expo-blur` and the tokens module. No assertions were loosened, and the food-image contract test still runs against the same behaviour.

### Verification
- Typecheck: exit 0. Expo lint: 0 problems.
- Tests: 538 total, 537 pass, 0 fail, 1 skipped (the existing live-backend test). Baseline preserved, plus the 6 new tests.
- Web export: exit 0.
- Populated 390 px capture of Recipes (`verification/ui-audit/2026-11-29-pass7-auth-390/recipes-390.png`): the surface cards, plates shown whole, the two-line title block, and the glass bar were checked by eye. The Planner capture was checked for layout only.

### Not done
- **Card redesign is partial.** Only the recipe card and the inventory-row thumbnails changed. Food, product, shopping, planner, nutrition, health, household, IoT and dashboard card compositions still need their own passes.
- **Beverage cutouts and floating plates:** no transparent or isolated assets exist in the repo, and none were created. The `tall` and `float` layouts are implemented and covered by tests, but not shown on real beverage or plate cutouts.
- **Tab taps in the automated browser did not navigate.** Mouse and touch events from CDP did not switch tabs, so tab-by-tab populated captures could not be taken. The cause is not identified; it may be the automation or the tab component. Populated Shopping, Nutrition and Health captures are missing.
- **Back-button and header audit, and the cold-start routing issue:** not started in this pass. The earlier cold-load not-found result was not reproduced again.
- **Native:** no Android or iOS run. The Android blur and the iOS Liquid Glass path are source-level only.
- **Spacing and typography:** only the recipe card's spacing and the title block were touched.

## Session checkpoint: navigation repair, original card restoration (pass 8)

### Root cause of the broken tabs (confirmed and fixed)
- expo-router's `Tabs` finds `TabTrigger`s by scanning its React children statically: direct children, fragments and `TabList` only. Pass 6 wrapped `TabList` inside a `View` in a custom component, so the router registered no triggers. Each tab then rendered with an undefined `href` and an inert handler.
- Fix (`src/app/(tabs)/_layout.tsx`): `TabList` is a direct child of `Tabs` and the four `TabTrigger`s are direct children of it. The glass material is now an absolute, pointer-transparent layer inside the bar (`GlassMaterial`), so decorative blur, tint and rim layers never take touches.
- Verified with real pointer events on the preview: Kitchen → `/kitchen`, Nutrition → `/nutrition`, More → `/more`, Home → `/`; quick-add → `/quick-add`.
- Regression test: `scripts/test-tab-navigation-structure.cjs` (4 tests) fails if `TabList` leaves its direct-child position or a trigger loses its `name` or `href`.

### Original cards restored
- Reference: the accepted Sip Happy design in `Design/version-3-sip-happy/screenshots/` (`light-09-home-recipe-grid.png`, `light-14-home-food-photos.png`).
- Recipe card: the photo is the card's top with the white time pill on it; the name and one caption sit below. No surface wrapper, no inset, no border.
- Home "Use first" panel: back to the original pale accent fill, 20 pt radius, original 36 pt thumbnails.
- Notifications (updates and email preferences) and household members: back to one card per item.
- Photo fit: the catalogue photos use `contain` in the original 4:5 frame, so the whole plate is visible. The spare room now uses a fixed warm stone field (`#F2EADA`, the photos' own background) instead of a theme colour, so it blends into the photo. The photo is slightly smaller than the original, which is the intended trade-off.

### Verification (this pass)
- Typecheck: exit 0. Expo lint: 0 problems.
- Tests: 542 total, 541 pass, 0 fail, 1 skipped (the existing live-backend test). Baseline preserved, plus 4 new navigation tests.
- Web export: exit 0.
- Visual (web preview, signed in): `verification/ui-audit/2026-11-29-restore2-390/recipes-390.png` shows the restored card structure with whole plates. Signed-out Home at 320 and 768 px in `verification/ui-audit/2026-11-29-restore-bp/`.
- Not verified: Android and iOS devices; Settings, Profile, Shopping, Planner, Nutrition and Health populated states in this pass.

### Remaining limitations
- **Package manager:** `pnpm-lock.yaml` now includes `expo-blur`. `package-lock.json` was rewritten by `expo install` earlier, and there is no git history to restore its previous contents. Review that file before committing and remove it if the pnpm-only policy in AGENTS.md should apply.
- **Spacing and typography:** not revisited in this pass beyond the restored cards.
- **Cold-start `/` not-found:** not reproduced again in this pass.
- **Shopping and planner cards:** not changed in this pass. The earlier shopping card rows were reviewed for their structure only.

## Session checkpoint: single photo surface and frame ratio (pass 9)

### Root cause of the cream side strips (confirmed)
- All 1,200 bundled food photos (`assets/food/recipes`, `assets/food/ingredients`) are exactly 1:1 (checked from the WebP headers).
- The recipe frame was 4:5 (`height = 0.8 × width`). A 1:1 photo contained in it left bands on both sides. The cream `PHOTO_STONE` field drawn behind the photo showed through those bands as vertical strips. A theme-coloured field did the same in dark mode.
- Fix: the frame takes the photo's proportion, and nothing is drawn behind the photo. The photo is `contain`ed in a frame that matches it, so it fills the frame edge to edge. The outer radius clips its corners, so the card's curve is kept.

### Changes
- `src/components/food-media.tsx`: one surface. `ratio` fixes the frame to a known proportion. `measure` reads an imported photo's proportion on load, limited to 0.6–1.6. No decorative layer, no padding, no background behind the photo. A failed photo shows the fallback icon on the muted surface.
- `src/components/recipe-card.tsx`: catalogue photos use a 1:1 frame, so the whole dish is visible with no bands. The card keeps its original structure: photo on top with the white time pill, then name and caption. The frame is now square rather than 4:5, which makes cards taller; this is the cost of showing the full dish.
- `src/components/food-image.tsx` (detail screens): the frame takes the photo's proportion once it loads, instead of a fixed height with a theme-coloured field behind it.
- Variant props removed from callers (`plate`, `tall`, `photo`, `thumb` no longer exist). Beverage photos are contained by the same rule: no padding and no background, so bottles and cups are whole.
- `scripts/test-food-media.cjs` rewritten for the single-surface contract (7 tests). The earlier decorative-layer assertions were replaced because that design caused the strips.

### Navigation (re-verified)
- Root cause and fix from pass 8 still hold. Real pointer events on this build: Kitchen, Nutrition, More and Home navigate to their routes; quick-add opens `/quick-add`.
- Regression test: `scripts/test-tab-navigation-structure.cjs`.

### Verification (this pass)
- Typecheck: exit 0. Expo lint: 0 problems.
- Tests: 543 total, 542 pass, 0 fail, 1 skipped (baseline preserved).
- Web export: exit 0.
- Visual (signed in, 390 px): `verification/ui-audit/2026-11-29-square-390/recipes-390.png` shows whole plates on a single surface with no side strips.
- Not verified: 320, 360, 430 and 768 px in this pass; Android and iOS devices.

### Not done / limitations
- The reference screenshot mentioned in the request was not visible to me, so the strips were confirmed from the photo proportions and the rendered build, not by comparing against that image.
- Hero photos on detail screens with a full-width square frame become tall; check the recipe detail layout on device.
- Imported photos with extreme proportions beyond 0.6–1.6 stay contained with side bands. Such photos are rare and not in the bundled set.

## Session checkpoint: glass background material (pass 10)

### Changed (background material only)
- `src/app/(tabs)/_layout.tsx`: the tab list is transparent on every platform. Previously it was filled with the translucent `glassFill` colour on native, which was painted *under* the blur layer, so the blur only sampled a solid colour. The web material's fill was also about 70% opaque, which hid the backdrop blur.
- The material layer uses the lighter `glassTint` on web, on expo-blur (Android and non-Liquid-Glass iOS), and as the tint under native GlassView.
- The native drop shadow is removed: shadows only draw under a background, and the bar no longer has one. The glass rim and top highlight remain.
- `src/theme/tokens.ts`: `glassTint` lowered to 0.26 (light) and 0.30 (dark) alpha, from 0.42 and 0.50.
- Unchanged: tab registration and handlers, destinations, icons, labels, quick-add, active indicator, dimensions, positioning, safe-area handling. All decorative layers keep `pointerEvents="none"`.

### Verified
- Typecheck: exit 0. Expo lint: 0 problems. Tests: 543 total, 542 pass, 0 fail, 1 skipped.
- Tabs and quick-add, real pointer events on the preview build: Kitchen, Nutrition, More, Home, and quick-add all navigate correctly.
- Screenshots: `verification/ui-audit/2026-11-29-glass-bg-390-nav/kitchen-390.png`.

### Known limit (not fixed here, needs a decision)
- The bar is laid out below the screen content. A blur can only soften what lies behind the bar, and behind it is only the page background. So the bar currently reads as a tinted dark panel, not as frosted glass over scrolling content.
- Real see-through glass needs the bar to overlay the screens (absolute at the bottom), and each tab screen then needs bottom clearance so content can scroll past it. That changes positioning and screen layouts, which this pass was not allowed to change. Decide whether to make that change.
- The backend on port 3000 was not running when this pass started; it was restarted from the existing build.

## Session checkpoint: floating glass overlay (pass 11)

### Changed
- **Bar as an overlay** (`src/app/(tabs)/_layout.tsx`): the tab list is `position: absolute`, bottom 10 above the safe area, and horizontally inset. On tablets it is centred at 520 max width. Tab screens scroll underneath it. Tab registration is unchanged: `TabList` is still a direct child of `Tabs`, and the four `TabTrigger`s are still direct children of `TabList`. The clearance provider wraps `Tabs` (not `TabSlot`), so the router's static scan is unaffected.
- **Shared bottom clearance** (`src/components/ui/core.tsx`): `TabBarClearance` context. `Screen` pads its scroll content to `max(32, clearance)`. The tab layout provides 84 (the 64 pt bar plus its 10 pt gap plus a little air). Outside the tabs the context is 0, so nothing else moves.
- **Keyboard:** the bar fades and steps down while the keyboard is up, and stops taking touches, so it never covers a focused field.
- **Glass material:** the bar stays transparent, so the blur samples what is behind it. Native and web use the same material as before (iOS GlassView, Android and non-Liquid-Glass iOS expo-blur, web backdrop blur). The bar has no native shadow; the rim and top highlight remain.
- **Harness:** `test-kitchen.cjs` mocks the new clearance context. No assertions were loosened.

### Verified (web preview, real pointer events)
- Kitchen, Nutrition, More and Home navigate correctly; quick-add opens `/quick-add`.
- Scrolling the kitchen list (dark and light): rows pass behind the bar, the glass softens them, and the bar labels stay readable. Screenshots: `verification/ui-audit/2026-11-29-overlay-390-nav/` (`kitchen-scrolled-390.png`, `kitchen-scrolled-light-390.png`).
- End of list: the last item, "White rice", is fully visible above the bar (`kitchen-end-390.png`).
- 768 px: the bar is centred at 520 and floats (`verification/ui-audit/2026-11-29-overlay-bp/home-768.png`). 320 px capture also taken.
- Typecheck: exit 0. Expo lint: 0 problems. Tests: 543 total, 542 pass, 0 fail, 1 skipped. Web export: exit 0.

### Not verified
- Android and iOS devices: the GlassView, expo-blur and keyboard behaviour are source-level only.
- The keyboard step-aside was not exercised in the browser.
- Light-mode screenshots were captured for the kitchen only; the other tabs were checked in dark mode.
- Modal sheets (for example quick-add) sit above the bar; their own clearance was not reviewed.
