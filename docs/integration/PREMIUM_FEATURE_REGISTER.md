# Premium feature preservation register

The audit compared the accepted main, the two feature heads, the merged tree, older Git worktrees and local-only material. Retention of implementation and test coverage is separate from a hands-on retest of every screen. The [Samsung log](PREMIUM_SAMSUNG_ACCEPTANCE.md) identifies the checks actually performed.

| Area | Preserved behavior | Evidence and limits |
|---|---|---|
| Shell and Home | Premium screens, Concept C navigation, raised lemon Add action, filled active icons, Signature Modern icon family, forms and existing Home entry points | Application history, navigation tests and owner review of navigation and Add |
| Kitchen and stock | Illustrated Kitchen, inventory, catalogue, bilingual search, adjustments, expiry and low-stock alerts | Mobile contracts, isolated backend checks and retained native routes |
| Shopping | Modern household shopping lists, quantities, check and uncheck, private quick lists and household isolation | Application and widget tests, earlier disposable two-instance test |
| Recipes | Catalogue, personal recipes, imports and recipe details | Preserved routes, server tests and isolated personal recipe checks. No content audit or correction batch |
| Planning | Meal planner, planned meal links and meal details | Route contracts, native layouts and owner check of widget opens |
| Intake | Nutrition, hydration, progress and logged totals | Authenticated Nutrition routing on both Android targets and synchronized Hydration on the emulator |
| Capture | Barcode lookup, unknown-product handling, editable review and manual entry | Real packaged product matched in QA. Unknown and fallback paths have automated coverage |
| Receipts | Private capture and gallery, image processing, editable rows, quantities, retry and duplicate control | Owner reviewed actual results in QA. Final physical commit and retry remain unverified |
| Purchases | English and Arabic speech, typed fallback, transcript editing, parsing, review and cancellation | Physical owner review plus lifecycle tests for duplicate and late recognition |
| Identity | Email and Google authentication, session handling, household and account boundaries | Unchanged OAuth clients and backend, tests and retained owner session. No fresh Premium Google sign-in |
| Messaging | Original-project Firebase, scheduling, detailed and private previews, token and session scoping | Original project in APK, registration refresh and tests. New alert delivery remains open |
| Connectivity | Paired HTTPS gateway, certificate trust, scoped access, original API and database compatibility | Post-cleanup API readiness, TLS, firewall, database and owner refresh |
| Reliability | Retry and offline states, replay protection, privacy and stale household checks | Unit and integration coverage plus earlier response-loss experiment. No new phone failure injection |
| Native integration | Camera, picker, speech, push and all five Android providers with responsive layouts, actions, privacy, gallery and launcher previews | Clean prebuild, installed package inspection, emulator rendering and physical review |
| Localization and access | Arabic RTL, English LTR, system, light and dark appearance, focus, switches, spoken labels and scalable text | Owner feedback, native reapply checks and two display configurations. No claim of exhaustive One UI coverage |
| Existing platform | Phase 0 security and stability, staff restrictions, notifications, widget sync and existing hardware integration | Backend tree identical to the approved baseline. No new service, migration or hardware feature |

## Historical sources

The accepted Phase 0–2 histories and both Premium heads are reachable from main. Earlier Google work at `1ba7c34` was patch-equivalent. The older mobile work in progress at `4a3c29c` was retained separately. Local-only QR assets, configuration, design material, logs and binaries were preserved privately. No unique approved implementation was identified outside the consolidated history.

The Admin Portal foundation at `3754f03` remains separate with its repository, branch and recovery material. Its distinct staff authorization, schema and workflow assumptions require their own review. Existing approved backend staff controls remain in main. No portal deployment or import was performed.
