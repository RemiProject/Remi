# Android device QA

The [acceptance follow-up](RELEASE_READINESS.md) covers the new support keyboard checks and the separate database permission blocker. The local Remi-support-acceptance.zip holds 21 Galaxy captures. Contact support, category selection, problem reports and suggestions were inspected in English and Arabic in light and dark mode. All four corrected problem reports kept the last input above the keyboard. Native sensor review outcomes remain unconfirmed.

See [the latest account and release checks](RELEASE_READINESS.md) for the follow-up to 03d00cf. Earlier capture counts and package hashes below describe previous builds.

14 December 2026 · Samsung Galaxy S26 Ultra (SM-S948B) · Android 17 · 1080 × 2340

## Scope and evidence

All evidence in this report came from the Android app, ADB or the named tester. No browser images are used here. The local review archive is artifacts/Remi-native-screenshots.zip. Each matrix cell points to the original PNG under its mode directory. The full archive stays out of Git. A small set of account-free examples is linked from the incident report. Sample views were inspected as contact sheets with larger views for specific defects. A capture proves only the visible state. Hidden controls, screen reader traversal and every submit path still require acceptance.

|Build or run|Observed result|Limit|
|---|---|---|
|Registered app before the planner fix|More → Meal Plan and /plan landed on Home. The feature alias rendered the planner.|The process survived. No matching crash in scoped logs.|
|Registered app with the first routing fix|More opened the calendar, the day and week changed, and choosing a recipe opened serving entry. Live shopping search selected rice. No Save on the real account.|Android keyboard covered both footers at this stage.|
|Separate QA installation|com.remi.cookbook.v4.qachecks used its own Android sandbox and loopback port 4392 over ADB reverse. All generated records stayed on disposable PostgreSQL. Cold launch, resume, offline, retry state and populated planning were exercised.|This application ID is outside registered Google OAuth. Real sign-in evidence belongs to the registered app only.|
|Planner and Shopping|The [incident report](MEAL_PLAN_CRASH_REPORT.md) covers 28 assignments, edit, replacement, removal, generation and restart. Keyboard captures show meal and shopping actions above the IME.|Native generation in the second QA account created five lines. A separate first-account run checked duplicate prevention.|
|Google and accounts|Earlier on the registered build, the tester completed new registration and password-confirmed linking. A linked account and an empty Kitchen were observed after the earlier populated session. Tests cover registration, proof, logout, returning login and isolation.|No fresh real Google chooser, returning login or complete original-account reconciliation on this candidate. The real session was kept intact.|
|Camera and speech|Earlier native checks showed the dictated text “Two apples” and a barcode result with the nutrition-label notice. The tester reported matching receipt items.|The receipt result was not independently captured. No repeated live sensor input on the latest package.|
|Security and help|QA account showed password-gated security, Google status, profile, support forms and inbox. Database tests covered password proof, email verification reset, private tickets and replies.|The original server still needs the backend update. Support migration requires approval before original database use. Avatar and export remain gaps.|

## Final registered APK

Installed in place with adb install -r after removing only the temporary QA package and its reverse tunnel. The original signed-in session opened in Arabic dark. Android reported COLD in 1412 ms with no ADB reverse, and neither 8081 nor 8083 listening. More → Meal Plan worked twice. Direct /plan and foreground resume showed the empty planner. The real empty Kitchen and fridge were readable. No matching AndroidRuntime or ReactNativeJS error was observed in the new process. See registered/cold, meal-from-more, direct, resume, reentry, empty-kitchen and fridge. Real account operations were read-only.

## Additional physical checks

- The second QA account showed zero meals, zero stock and zero list rows immediately after sign-out and login. Only after checking those empty states did the QA service create an independent set of recipe fixtures and 28 assignments in the second household. The Arabic shopping button generated five rows. Cold launch and navigation through Meal Plan to the list showed all five. See additional/second-*, new-generation, new-week-restart and new-list-restart.
- All five storage interiors were captured both empty and populated. The test apple had passed its expiry date in the fridge. The other four locations contained one item each. In the first QA account the offline banner appeared over five cached items and the populated week. Restoring the tunnel recovered the same stock.
- At font scale 1.3 the English and Arabic More and planner screens, Arabic fridge, Shopping sheet and Edit profile were captured. The date range wrapped and the unavailable badge remained readable. The system setting was restored to 1.0.
- Additional Arabic dark checks covered login, signup, recovery, reset and verification forms, a signed-out planner link, and the destructive logout dialog. Some protected routes redirected to Login. No codes or Google credentials were entered in the QA package.

## Entry matrix

The candidate route sweeps use the populated QA account. The first three sweeps preceded the final shortening of the shopping action. The follow-up captures including the lower slots, populated interiors and dynamic routes use the final copy in all four modes. Recipe names are test content. Screen labels use the selected language. The /plan links include an empty future week and a different populated day. Some feature entries show prerequisites, loading, no data or unavailable states. The evidence does not imply completion of all states. The registered app, QA intervention checks and pre-fix screenshots are separate folders.

|PNG stem|Entry|English light|English dark|Arabic light|Arabic dark|
|---|---|---|---|---|---|
|plan|`/plan`|PNG|PNG|PNG|PNG|
|empty|`/plan?date=2026-12-28`|PNG|PNG|PNG|PNG|
|thursday|`/plan?date=2026-12-17`|PNG|PNG|PNG|PNG|
|home|`/`|PNG|PNG|PNG|PNG|
|kitchen|`/kitchen`|PNG|PNG|PNG|PNG|
|place-fridge|`/place/fridge`|PNG|PNG|PNG|PNG|
|place-pantry|`/place/pantry`|PNG|PNG|PNG|PNG|
|place-freezer|`/place/freezer`|PNG|PNG|PNG|PNG|
|place-counter|`/place/counter`|PNG|PNG|PNG|PNG|
|place-other|`/place/other`|PNG|PNG|PNG|PNG|
|add-ingredient|`/add-ingredient`|PNG|PNG|PNG|PNG|
|add|`/add`|PNG|PNG|PNG|PNG|
|quick-add|`/quick-add`|PNG|PNG|PNG|PNG|
|quick-shopping|`/quick-shopping`|PNG|PNG|PNG|PNG|
|feature-shopping|`/feature?feature=shopping`|PNG|PNG|PNG|PNG|
|feature-photos|`/feature?feature=photos`|PNG|PNG|PNG|PNG|
|receipt|`/receipt`|PNG|PNG|PNG|PNG|
|import-recipe|`/import-recipe`|PNG|PNG|PNG|PNG|
|feature-recipes|`/feature?feature=recipes`|PNG|PNG|PNG|PNG|
|feature-planner|`/feature?feature=planner`|PNG|PNG|PNG|PNG|
|feature-cooking|`/feature?feature=cooking`|PNG|PNG|PNG|PNG|
|feature-leftovers|`/feature?feature=leftovers`|PNG|PNG|PNG|PNG|
|feature-chat|`/feature?feature=chat`|PNG|PNG|PNG|PNG|
|nutrition|`/nutrition`|PNG|PNG|PNG|PNG|
|progress|`/progress`|PNG|PNG|PNG|PNG|
|garden|`/garden`|PNG|PNG|PNG|PNG|
|hydration|`/hydration`|PNG|PNG|PNG|PNG|
|food-diary|`/food-diary`|PNG|PNG|PNG|PNG|
|food-entry|`/food-entry`|PNG|PNG|PNG|PNG|
|food-manual|`/food/manual`|PNG|PNG|PNG|PNG|
|quick-log|`/quick-log`|PNG|PNG|PNG|PNG|
|eating-plan|`/eating-plan`|PNG|PNG|PNG|PNG|
|health|`/health`|PNG|PNG|PNG|PNG|
|feature-health|`/feature?feature=health`|PNG|PNG|PNG|PNG|
|more|`/more`|PNG|PNG|PNG|PNG|
|feature-notifications|`/feature?feature=notifications`|PNG|PNG|PNG|PNG|
|feature-profile|`/feature?feature=profile`|PNG|PNG|PNG|PNG|
|edit-profile|`/edit-profile`|PNG|PNG|PNG|PNG|
|account-security|`/account-security`|PNG|PNG|PNG|PNG|
|connected-accounts|`/connected-accounts`|PNG|PNG|PNG|PNG|
|privacy-account|`/privacy-account`|PNG|PNG|PNG|PNG|
|feature-household|`/feature?feature=household`|PNG|PNG|PNG|PNG|
|feature-remi-device|`/feature?feature=remi-device`|PNG|PNG|PNG|PNG|
|contact|`/contact`|PNG|PNG|PNG|PNG|
|help-guide|`/help-guide`|PNG|PNG|PNG|PNG|
|help-faq|`/help-faq`|PNG|PNG|PNG|PNG|
|help-search|`/help-search`|PNG|PNG|PNG|PNG|
|support-form|`/support-form`|PNG|PNG|PNG|PNG|
|support-form-problem|`/support-form?kind=problem`|PNG|PNG|PNG|PNG|
|support-form-idea|`/support-form?kind=idea`|PNG|PNG|PNG|PNG|
|support-requests|`/support-requests`|PNG|PNG|PNG|PNG|
|about|`/about`|PNG|PNG|PNG|PNG|
|team|`/team`|PNG|PNG|PNG|PNG|
|image-credits|`/image-credits`|PNG|PNG|PNG|PNG|
|legal|`/legal`|PNG|PNG|PNG|PNG|
|legal-terms|`/legal?doc=terms`|PNG|PNG|PNG|PNG|
|feature-settings|`/feature?feature=settings`|PNG|PNG|PNG|PNG|
|recipe|`/recipes/[id]`|PNG|PNG|PNG|PNG|
|cooking|`/cooking/[id]`|PNG|PNG|PNG|PNG|
|cooked-it|`/cooked-it?id=…&servings=1`|PNG|PNG|PNG|PNG|
|food|`/food/[id]`|PNG|PNG|PNG|PNG|
|food-edit|`/food/edit/[id]`|PNG|PNG|PNG|PNG|
|shopping-sheet|`/feature?feature=shopping&add=1`|PNG|PNG|PNG|PNG|
|password-sheet|`/account-security?mode=password`|PNG|PNG|PNG|PNG|
|purchases|`/receipt?mode=purchase`|PNG|PNG|PNG|PNG|
|feature-community|`/feature?feature=community`|PNG|PNG|PNG|PNG|
|feature-contact|`/feature?feature=contact`|PNG|PNG|PNG|PNG|
|feature-about|`/feature?feature=about`|PNG|PNG|PNG|PNG|
|from-more|`More → Meal Plan`|PNG|PNG|PNG|PNG|
|snack|`Meal Plan · lower slots`|PNG|PNG|PNG|PNG|
|populated-kitchen|`/kitchen · stock present`|PNG|PNG|PNG|PNG|
|populated-place-fridge|`/place/fridge · stock present`|PNG|PNG|PNG|PNG|
|populated-place-freezer|`/place/freezer · stock present`|PNG|PNG|PNG|PNG|
|populated-place-pantry|`/place/pantry · stock present`|PNG|PNG|PNG|PNG|
|populated-place-counter|`/place/counter · stock present`|PNG|PNG|PNG|PNG|
|populated-place-other|`/place/other · stock present`|PNG|PNG|PNG|PNG|

## Local regression results

- Mobile ran 668 tests successfully, with no skips. Transition, navigation, launch, team, logout dialog, Bloom, nutrition API contract and Expo Go push checks also passed. Both application lint and type checking passed.
- Backend ran 458 unit tests in 55 files and 95 integration tests across catalog search, eating plans, password reset, email verification and hydration with support, identity and Meal Plan. The email suite timed out under load on an earlier run. Both its repeat and the final full run passed.
- Backend build, type checking, lint, phase 5, 6, 7 and 10 verification, safety categories, personal recipes database and API checks passed. All database test writes targeted isolated PostgreSQL.
- 104 static TypeScript GraphQL operation occurrences validated. The separately checked JSON profile, update, change email and change password contracts match. Export and three avatar operations remain absent. See the [source inventory](UI_SCREEN_AUDIT.md).
- The embedded build script verified ARM64, Hermes, bundle, fonts, artwork, API, Google client, camera and microphone declarations, package com.remi.cookbook.v4 and development certificate SHA-1 5e8f16062ea3cd2c4a0d547876baa6f38cabf625. The review APK SHA-256 is FB17A2CB0C5CF3AB93311F3EB4BB74F5059D4E24FDEC0AC9A09F7EB47BD66AD0.

## Remaining acceptance

The sweep covers view states at one physical screen size. Additional sizes, TalkBack, all keyboard and error permutations, live Google returning login, household switching, a complete historical-data comparison, camera and receipt retests, full cooking, device pairing and every form submission remain open. The database migration for support is still pending review. See the PR checks for the CI status at the current head. No merge is authorized.
