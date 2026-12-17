# Remi verification record

See [the latest account and release checks](RELEASE_READINESS.md) for the follow-up to 03d00cf. Earlier capture counts and package hashes below describe previous builds.

14 December 2026 · Review build on feat/remi-complete-ui-refinement · No merge approval

## Galaxy S26 Ultra

Physical evidence and exceptions are recorded in [the device matrix](ANDROID_DEVICE_QA.md). These are native captures from the installed APK. The baseline section below describes the separate, earlier browser run at 3410503.

The [form inventory](FORM_SYSTEM_AUDIT.md) and [Meal Plan investigation](MEAL_PLAN_CRASH_REPORT.md) document this pass. The local native archive is artifacts/Remi-native-screenshots.zip. Device captures use separate folders for the registered build and the isolated QA installation.

## Earlier browser baseline

- Read [the screen audit](UI_SCREEN_AUDIT.md), [design system](UI_DESIGN_SYSTEM.md) and [Arabic audit](ARABIC_LOCALIZATION_AUDIT.md) together with this matrix. Evidence uses the app's own Expo web render in Chrome. No device was listed by ADB and there was no installed AVD. No Android screenshot or physical-device sign-off is represented here.
- An isolated PostgreSQL test server and separate API supplied all test writes, reference catalogue, test identities and stock. No resets, migrations, imports or account edits targeted the original database or its Docker volume. The dev API on port 3001 was restarted from the built backend after checking its schema. The prior process exposed 130 root operations and lacked verifiedGoogleProfile and linkAndLoginWithGoogle. Health and the expanded schema of 132 operations were checked after restart. Other deployments need the same backend changes for the new flow.
- New email sessions started with one newly resolved household and empty inventory. The test harness added five batches via GraphQL, including a past-date tomato and stock in the fridge, freezer, pantry and counter. A second login showed the saved inventory. A user-created recipe in the disposable account exercised recipe, cooking and removal review. No inventory was copied across accounts. Real users were not impersonated.
- Tab selection, empty-room list toggle, storage entry, stock search, stock dialogs, help category, profile edit and delete confirmation, logout confirmation, recipe filters and in-session language and theme switching were exercised. Most other routes were opened by deep link. Dialog captures stop before submitting destructive actions. No reports were sent.
- A delayed network refresh retained the previously loaded room. The ready result reflected five externally added batches on focus. With routes already loaded, disconnecting the browser preserved those five batches and showed the offline banner. A first visit to an uncached split web route while fully offline triggered the bilingual fallback because the web chunk could not be downloaded. The APK embeds its JS. Native offline startup is still pending.
- The additional 320 × 640 and 768 × 1024 captures sample small and tablet widths. The main set is 390 × 844. Large-text simulation enlarges login text in the browser using CSS. It cannot substitute for OS font scaling, TalkBack or testing Arabic input on Samsung.

## Regression results at 3410503

|Check|Result|
|---|---|
|Backend typecheck, lint, build and unit suite|Passed, 55 files and 458 tests|
|PostgreSQL integration suites|Passed, 90 tests across catalogue search 7, eating plans 22, email verification 20, password reset 31 and hydration/identity 10|
|Phase 5, 6, 7 and 10 checks|Passed, including order receipt and retries, household data isolation, history, planning or stock event processing, expiry deduplication and delivery preferences|
|Mobile scripts/test-*.cjs with REMY_TEST_API_URL pointing at the isolated API|661 passed, zero skipped, zero failed|
|Mobile typecheck, Expo lint and production web export|Passed|
|Mobile package checks|Passed transition, navigation, launch, team, logout dialog, Bloom domain, nutrition API contract and Expo Go push guard|
|Localization and UI checks|Passed resource key comparison, 24 text contrast pairs, RTL and inset guards, blank and populated room, preference restoration, identity boundaries and focus refresh|
|Google|Mobile form tests in English and Arabic. Integration covers verified profile, proof for linking, invalid and reused challenge, registration, first household, outsider denial and return. The provider verifier was replaced only in isolated integration tests. Real Credential Manager exchange remains unverified.|
|GraphQL literal scan|99 valid out of 102. Missing support submission, history and reply. Details in the route audit.|
|Android|Embedded ARM64 debug build and archive inspection passed. Runtime and install remain open.|

Earlier harness failures were corrected before these results. Tests used normal auth throttling, reference and safety data on disposable databases, and an isolated CORS allowlist including localhost port 8081. Tests of removed navigation assumptions and fixed button heights were updated for the working Add alias and scalable minimum heights. Timed-out capture attempts were retried and mismatched route results excluded.

## Earlier Android review artifact

See [the Windows build procedure](GOOGLE_AUTH_SETUP.md). The local output is `artifacts/Remi-review-arm64.apk`. It uses com.remi.cookbook.v4 and the registered development certificate. Signing, native ARM64 runtime, camera permission, API and Web client settings, embedded fonts and images, and the embedded BuildConfig guard were checked. Gradle copied 1,268 asset files. The packaged JS was byte-for-byte equal to the generated 6,424,540-byte bundle. Source map checks included core controls, Home, the backend Kitchen and its store.

APK SHA-256 is `3942560B88FC70E86175719AC67DA537BE379DEBB631A00B6E9AD1E8D6104B02`.

## Initial checklist at 3410503 (superseded by the device matrix)

1. Install on the registered Samsung. Stop Metro and cold-launch. Verify device connectivity to the configured development API, real Google selection, new-user registration and return, password proof, expiry and logout across accounts.
2. Repeat all screens in both languages and themes, including status and navigation bars, cutout, keyboard, OS text scaling, rotation, scrolling, long Arabic labels, gestures, voice, photos, barcode, OCR, notifications, external intents and device pairing.
3. Confirm destructive and write workflows in an approved test environment, across restarts and multiple memberships. The three support operations have no matching schema fields. No ticket service or storage migration was introduced. The More menu's existing availability gates remain in place. Direct access to a route does not demonstrate a paired device or an external service.
4. Review remaining custom controls and inline copy, unknown units and uncommon catalogue entries. The Other storage interior and existing move action remain available. Manual stock entry only offers its existing supported locations. Screen coverage is broader than transaction coverage.

## Browser evidence matrix at 3410503

The local archive `artifacts/Remi-UI-screenshots.zip` includes an index.html viewer. Files are organized by before or after, starting language, starting appearance and viewport width. Selected main-screen PNGs are also linked below. Test identities use reserved .invalid addresses. Captures come from successive builds of this review, with updated list and Home images after the final layout changes. The old /add URL resolved to Home. The refresh-pending image shows a background refresh with retained data. The switch images use the starting locale in the folder name. A dash means no evidence for that combination. These are observations, not blanket passes.

The archive contains 248 before and 490 after captures. The 390-wide set includes 101 states in each language and appearance combination. Document width exceeded the viewport on 20 baseline storage captures and on none of the after captures. This check does not detect clipping inside individual components.

|Capture|Path|EN light|EN dark|AR light|AR dark|AR 320|EN 768|
|---|---|---|---|---|---|---|---|
|about|/about|before / after|before / after|before / after|before / after|—|—|
|account-security|/account-security|before / after|before / after|before / after|before / after|after|after|
|add|/add|before / after|before / after|before / after|before / after|—|—|
|add-from-freezer|/add-ingredient?storage=freezer|after|after|after|after|—|—|
|add-ingredient|/add-ingredient|before / after|before / after|before / after|before / after|after|after|
|catalog-search|/add-ingredient?storage=freezer|after|after|after|after|—|—|
|connected-accounts|/connected-accounts|before / after|before / after|before / after|before / after|—|—|
|contact|/contact|before / after|before / after|before / after|before / after|after|after|
|cooked-it|/cooked-it?id=[id]&servings=2|after|after|after|after|after|after|
|cooking|/cooking/[id]|after|after|after|after|after|after|
|delete-dialog|/privacy-account|after|after|after|after|—|—|
|eating-plan|/eating-plan|before / after|before / after|before / after|before / after|after|after|
|edit-profile|/edit-profile|before / after|before / after|before / after|before / after|—|—|
|empty-list|/kitchen|after|after|after|after|after|after|
|feature-about|/feature?feature=about|before / after|before / after|before / after|before / after|—|—|
|feature-chat|/feature?feature=chat|before / after|before / after|before / after|before / after|—|—|
|feature-community|/feature?feature=community|before / after|before / after|before / after|before / after|—|—|
|feature-contact|/feature?feature=contact|before / after|before / after|before / after|before / after|—|—|
|feature-cooking|/feature?feature=cooking|before / after|before / after|before / after|before / after|—|—|
|feature-health|/feature?feature=health|before / after|before / after|before / after|before / after|—|—|
|feature-household|/feature?feature=household|before / after|before / after|before / after|before / after|—|—|
|feature-leftovers|/feature?feature=leftovers|before / after|before / after|before / after|before / after|—|—|
|feature-notifications|/feature?feature=notifications|before / after|before / after|before / after|before / after|—|—|
|feature-photos|/feature?feature=photos|before / after|before / after|before / after|before / after|—|—|
|feature-planner|/feature?feature=planner|before / after|before / after|before / after|before / after|—|—|
|feature-profile|/feature?feature=profile|before / after|before / after|before / after|before / after|—|—|
|feature-recipes|/feature?feature=recipes|before / after|before / after|before / after|before / after|after|after|
|feature-remi-device|/feature?feature=remi-device|before / after|before / after|before / after|before / after|—|—|
|feature-settings|/feature?feature=settings|before / after|before / after|before / after|before / after|after|after|
|feature-shopping|/feature?feature=shopping|before / after|before / after|before / after|before / after|after|after|
|filter-sheet|/|after|after|after|after|—|—|
|food|/food/[id]|after|after|after|after|after|after|
|food-diary|/food-diary|before / after|before / after|before / after|before / after|after|after|
|food-edit|/food/edit/[id]|after|after|after|after|after|after|
|food-entry|/food-entry|before / after|before / after|before / after|before / after|—|—|
|food-manual|/food/manual|before / after|before / after|before / after|before / after|—|—|
|forgot-password|/forgot-password|before / after|before / after|before / after|before / after|after|after|
|fridge|/place/fridge|[before](ui-evidence/before/en-light-390/fridge.png) / [after](ui-evidence/after/en-light-390/fridge.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/fridge.png) / [after](ui-evidence/after/ar-dark-390/fridge.png)|after|after|
|fridge-stock|/place/fridge|after|after|after|after|after|after|
|garden|/garden|before / after|before / after|before / after|before / after|—|—|
|health|/health|before / after|before / after|before / after|before / after|after|after|
|help-faq|/help-faq|before / after|before / after|before / after|before / after|—|—|
|help-guide|/help-guide|before / after|before / after|before / after|before / after|—|—|
|help-search|/help-search|before / after|before / after|before / after|before / after|after|after|
|home|/|[before](ui-evidence/before/en-light-390/home.png) / [after](ui-evidence/after/en-light-390/home.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/home.png) / [after](ui-evidence/after/ar-dark-390/home.png)|after|after|
|home-returning|/|after|after|after|after|after|after|
|hydration|/hydration|before / after|before / after|before / after|before / after|after|after|
|image-credits|/image-credits|before / after|before / after|before / after|before / after|—|—|
|import-recipe|/import-recipe|before / after|before / after|before / after|before / after|—|—|
|kitchen|/kitchen|[before](ui-evidence/before/en-light-390/kitchen.png) / [after](ui-evidence/after/en-light-390/kitchen.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/kitchen.png) / [after](ui-evidence/after/ar-dark-390/kitchen.png)|after|after|
|kitchen-stock|/kitchen|[after](ui-evidence/after/en-light-390/kitchen-stock.png)|after|after|[after](ui-evidence/after/ar-dark-390/kitchen-stock.png)|after|after|
|large-text-simulation|/login|after|after|after|after|—|—|
|legal|/legal|before / after|before / after|before / after|before / after|after|after|
|legal-terms|/legal?doc=terms|after|after|after|after|after|after|
|loaded|/kitchen|after|after|after|after|—|—|
|login|/login|[before](ui-evidence/before/en-light-390/login.png) / [after](ui-evidence/after/en-light-390/login.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/login.png) / [after](ui-evidence/after/ar-dark-390/login.png)|after|after|
|logout|/more|after|after|after|after|after|after|
|more|/more|[before](ui-evidence/before/en-light-390/more.png) / [after](ui-evidence/after/en-light-390/more.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/more.png) / [after](ui-evidence/after/ar-dark-390/more.png)|after|after|
|not-found|/no-such-route|after|after|after|after|after|after|
|nutrition|/nutrition|[before](ui-evidence/before/en-light-390/nutrition.png) / [after](ui-evidence/after/en-light-390/nutrition.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/nutrition.png) / [after](ui-evidence/after/ar-dark-390/nutrition.png)|after|after|
|offline|/kitchen|after|after|after|after|—|—|
|onboarding|/onboarding|before / after|before / after|before / after|before / after|after|after|
|onboarding-people|/onboarding|after|after|after|after|—|—|
|place-counter|/place/counter|before / after|before / after|before / after|before / after|—|—|
|place-freezer|/place/freezer|before / after|before / after|before / after|before / after|—|—|
|place-other|/place/other|before / after|before / after|before / after|before / after|—|—|
|place-pantry|/place/pantry|before / after|before / after|before / after|before / after|—|—|
|plan|/plan|before / after|before / after|before / after|before / after|—|—|
|privacy-account|/privacy-account|before / after|before / after|before / after|before / after|—|—|
|profile-edit-sheet|/feature?feature=profile|after|after|after|after|—|—|
|progress|/progress|before / after|before / after|before / after|before / after|—|—|
|quick-add|/quick-add|[before](ui-evidence/before/en-light-390/quick-add.png) / [after](ui-evidence/after/en-light-390/quick-add.png)|before / after|before / after|[before](ui-evidence/before/ar-dark-390/quick-add.png) / [after](ui-evidence/after/ar-dark-390/quick-add.png)|after|after|
|quick-log|/quick-log|before / after|before / after|before / after|before / after|—|—|
|quick-shopping|/quick-shopping|before / after|before / after|before / after|before / after|—|—|
|receipt|/receipt|before / after|before / after|before / after|before / after|—|—|
|recipe|/recipes/[id]|after|after|after|after|after|after|
|refresh-pending|/kitchen|after|after|after|after|—|—|
|reset-password|/reset-password|before / after|before / after|before / after|before / after|after|after|
|scan|/scan|before / after|before / after|before / after|before / after|—|—|
|search-stock|/kitchen|after|after|after|after|after|after|
|select-unit|/add-ingredient?storage=freezer|after|after|after|after|—|—|
|shopping-add|/feature?feature=shopping&add=1|after|after|after|after|after|after|
|signup|/signup|before / after|before / after|before / after|before / after|after|after|
|sort-sheet|/|after|after|after|after|—|—|
|stock-count|/food/[id]|after|after|after|after|—|—|
|stock-discard|/food/[id]|after|after|after|after|—|—|
|stock-list|/kitchen|[after](ui-evidence/after/en-light-390/stock-list.png)|after|after|[after](ui-evidence/after/ar-dark-390/stock-list.png)|after|after|
|stock-metadata|/food/[id]|after|after|after|after|—|—|
|stock-mistake|/food/[id]|after|after|after|after|—|—|
|stock-sheet|/place/fridge?item=[id]|[after](ui-evidence/after/en-light-390/stock-sheet.png)|after|after|[after](ui-evidence/after/ar-dark-390/stock-sheet.png)|after|after|
|stock-use|/food/[id]|after|after|after|after|—|—|
|support-category|/support-form|after|after|after|after|—|—|
|support-form|/support-form|before / after|before / after|before / after|before / after|—|—|
|support-form-idea|/support-form?kind=idea|after|after|after|after|—|—|
|support-form-problem|/support-form?kind=problem|after|after|after|after|—|—|
|support-requests|/support-requests|before / after|before / after|before / after|before / after|—|—|
|switch-language|/feature?feature=settings|after|after|after|after|after|after|
|switch-theme|/feature?feature=settings|after|after|after|after|after|after|
|switched-list|/kitchen|after|after|after|after|after|after|
|team|/team|before / after|before / after|before / after|before / after|—|—|
|verify-email-code|/verify-email-code|before / after|before / after|before / after|before / after|after|after|
