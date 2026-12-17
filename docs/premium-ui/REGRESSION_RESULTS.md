# Premium UI regression record

## Reproduction

All test counts refer to Node subtests, not files. The initial comparison used the same scripts on Windows in D:\RP, with the live URL unset. No mobile test scripts differed between main 78189d4 and UI checkpoint bea5fd0.

| Run | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Before backend dependencies |709|32|1|
| After frozen backend install only |727|14|1|
| After harness and feedback repair, QA backend enabled |742|0|0|

The skipped case is the opt-in live health, schema-backed catalogue, bearer guard and web CORS check. The earlier widget report's 743/744 and PR #46's 745 total include widget test additions on a different branch. The checkpoint removed no main tests. This work adds four bilingual gallery and settings cases. See the combined report for the final counts.

## Exact failure inventory

Locations use checkpoint line numbers in mobile-app/scripts/test-*.cjs. All 18 environment errors explicitly identified missing ../../backend/node_modules/graphql. Installing with pnpm.cmd install --frozen-lockfile in D:\RP\backend removed exactly the following failures.

- active-household 320, auth 31 and 236, authenticated-requests 438
- backend-add-food 234, backend-kitchen 143, backend-recipes 163, backend-stock-actions 174
- cooked-it 110, eating-plan-logic 20, eating-plan 46, email-verification 25
- graphql-inventory 260, nutrition-targets 19, password-reset 33, plan-card 74, plan-fit 48 and 64

All 14 remaining failures were reproducible before their assertions could exercise the new controls. No observed data mutation failure was reclassified as a presentation change.

| File and lines | Cause and preserved checks |
|---|---|
| backend-add-food 285,307,317,332,342,360 | Missing icon and Signature TSX mocks. Render real Signature controls and traverse sticky footers. Check localized choices, four storage radios, quantity input, signed-out guard, date hints, refresh before navigation, busy lock, translated failures, explicit Change and draft retention. |
| voice-lifecycle 57,75,85,97,111 | Missing SVG mock and nested microphone control. Drive the actual callbacks for late results, cancellation, permission races, unavailable language, retry and partial results. |
| kitchen 167 and v4-navigation 12 | Expo native haptics imported into a Node test. Central Add now uses Remi's preference-aware service. Verify bottom inset, four routes, both languages, Add push and settings back affordance. Removed an early return that prevented the Arabic iteration. |
| v4-navigation 39 | Missing Signature mocks. Drive search with focus, receipt, barcode, voice, household Add, local draft, private label, list preview filtering and recipe import. |

The first backend typecheck lacked the generated Prisma client. Running pnpm db:generate locally with an unreachable database URL, then typecheck, lint and Vitest yielded 514 passing unit tests across 57 files. No migration or schema change was needed. The first application PR run flagged state updates in a shopping effect. Route changes now update only when inputs change and preserve an open draft.

## Coverage boundary

Unit tests simulate speech events and rejected permissions. They do not establish speech quality. An Android pin request only reports whether the request was shown. The tests cover accepted and unsupported request paths. An actual sign-in, navigation, data and rendering record is separate from the render harness. No screenshot substantiates Google, Firebase or physical hardware acceptance.


## Final runs

| Source | Node passed | Failed | Skipped | Additional checks |
|---|---:|---:|---:|---|
| Application 1504a0a |746|0|0| TypeScript, full Expo lint, [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50160633712) |
| Widgets 86489db |745|0|0| See [native checks](../widget-redesign/READABILITY.md) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50154174098) |
| Integrated 6450f00 |749|0|0| TypeScript, full Expo lint, [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50160815861) |

The combined inventory is 742 checkpoint cases plus three native widget cases and four application cases. The zero-skip counts above refer to local execution with the isolated live server. Hosted CI runs its own configured checks. These totals do not include the 514 Vitest cases. Backend code is unchanged between the application and integrated trees. Backend CI is path-filtered. No cloud backend run is attributed to this mobile change.

## Repeat using isolated data

1. Use the pinned Node and pnpm setup for this repository. Install the frozen backend and mobile dependencies separately. Generate the Prisma client locally in the backend. Keep original credentials and the production database out of this shell.
2. Run pnpm typecheck, pnpm lint and the unit tests in the backend. Start an isolated API with its own database and disposable identity. Verify its environment before enabling live checks.
3. In mobile-app set REMY_TEST_API_URL to the disposable server origin. Run node --test "scripts/test-*.cjs", pnpm typecheck and pnpm lint. Inspect totals, failures **and** skips. The mobile suite includes the navigation, voice lifecycle, barcode, receipt, shopping, widget and authenticated-request regressions.
4. Follow the [combined record](COMBINED_INTEGRATION.md) for device scope. Device API routing and the host-side live test URL differ. Never redirect the QA application to the owner's service.

## Native accessibility follow-up

A real launcher can retain a content description through a RemoteViews reapply. The Samsung node inspection prompted a renderer fix and an Android reapply test. The final application sources differ from 6450f00 only in Bento.kt and the test harness. The full local mobile rerun at c3573f3 passed 749 of 749 with no skips. Full Expo lint and typecheck passed. [Corrected widget CI](https://github.com/RemiProject/Remi/actions/runs/50164754278) and [combined CI](https://github.com/RemiProject/Remi/actions/runs/50164755624) passed. Android instrumentation is accounted for in [widget QA](../widget-redesign/INTEGRATED_QA.md), separately from Node totals.
