# Technical evidence map

Paths below start at the repository root. **Captured** means an observation from the local browser, **executed** means a local fixture or source assertion, and **source** means an illustrated code path. The camera, optics and travel times are editorial devices. None is a physical topology or measured latency.

| Film time | Visible or spoken claim | Evidence and scope |
|---|---|---|
| 00–08 | Remi connects a printed name to a kitchen item | PRODUCT.md, README.md, mobile-app/assets/brand/wordmark.png and mobile-app/assets/fonts. Captured receipt route and executed example below. |
| 08–15 | Receipt entry, 38.00 milk, 2.00 bag, 40.00 total | mobile-app/src/app/receipt.tsx exports IntakeReceiptScreen. mobile-app/src/screens/intake-receipt-screen.tsx, run, reviewTyped and reviewParse. Captured offline web export using [capture.mjs](../capture.mjs). Synthetic input in [trace.mjs](../trace.mjs). |
| 15–23 | Fee and total excluded, one litre and price retained | mobile-app/src/domain/receipt-parser.ts, parseReceipt. Executed [parsed result](../public/trace.json), items[0].size, total, ignored and check. |
| 22–27 | POST /graphql, names contains one string | mobile-app/src/services/receipt-api.ts, matchQuery and matchReceiptItems. kitchen-api.ts, kitchenRequest. auth-service.ts, authenticatedGraphql. backend-core.ts, graphql. Captured [query and variables](../public/request.json). SDL validation in [verify-source.mjs](../verify-source.mjs). |
| 26–35 | Token, active session, household membership | Source in backend/src/platform/tenancy/gql-auth.guard.ts and household.guard.ts, canActivate. jwt-tokens.service.ts, verifyAccess. backend/src/modules/identity/application/queries/is-session-active and get-active-membership. Infrastructure repositories prisma-session.repository.ts and prisma-household-member.repository.ts. The browser session was a test double. |
| 35–39 | Resolver hands IDs and names to the service | backend/src/modules/receipts/presentation/receipt.resolver.ts, ReceiptResolver.matchReceiptItems. GraphQL configuration and throttling in backend/src/app.module.ts and platform/graphql/graphql-throttler.guard.ts. Source. |
| 39–43 | Trim names and reject lists over 80 | backend/src/modules/receipts/application/receipt.service.ts, MAX_RECEIPT_LINES, ReceiptService.match, lines 27–31. Source limit. The executed list has one name. |
| 43–48 | Consistent reads, Prisma and PostgreSQL | backend/src/platform/db/transaction-runner.ts, run. Read-only scope supplied by ReceiptService.match. Executed with a transaction adapter over PGlite with RepeatableRead asserted. The deployed Prisma connection was not used. |
| 47–58 | Full cream milk is a whole milk alias. FoodAlias.foodId and InventoryItem.foodId point to Food.id | backend/prisma/schema.prisma, models Food, FoodAlias, InventoryItem. Migrations 0005_catalog.sql and 0006_inventory.sql. backend/data/foods.csv, whole milk entry. The ellipsis and last four digits abbreviate a synthetic UUID common to these rows. |
| 58–63 | Search names, aliases and products | backend/src/modules/receipts/application/receipt.service.ts, first raw query, labels union. backend/prisma/migrations/0005_catalog.sql, normalize_food_alias. Executed on eight food rows and seven products. |
| 63–72 | Sixteen trigrams, threshold 0.45 | [Trace](../public/trace.json), trigrams from a separate diagnostic show_trgm call on the normalized sample. Dots represent padding spaces. The service uses strict_word_similarity and similarity directly. First SQL query, lateral filter. |
| 72–76 | Four candidates, sorted on two scores | Same query, GROUP BY foodId, independent maxima, ORDER BY, LIMIT 4. Executed reads[0] with IDs resolved via reads[1]. Figures rounded to two decimals for presentation. |
| 76–81 | Word ≥ 0.80 and whole ≥ 0.40 mean HIGH | backend/src/modules/receipts/domain/receipt-match.ts, matchConfidence. backend/test/unit/receipt-match.spec.ts contains relevant boundary cases. Executed result[0].confidence and local boundary assertions in verify-source.mjs. |
| 81–88 | Two local rows sum to 500 ml. Another 900 ml belongs to a different household | Synthetic rows in trace.mjs, household suffixes 90 and 91. ReceiptService.match third raw query, conditions on household, archivedAt, quantity and food IDs, grouped by food and unit. Executed reads[2]. |
| 88–96 | Whole milk, HIGH, FRIDGE and existing stock | ReceiptService.match, option and final queries.map. receipt-match.ts, suggestedStorage. No shelf-life fixture for this food. See result[0]. The response graphic groups selected fields and abbreviates units. |
| 96–105 | Existing stock and proposed litre differ. User can edit before confirming | mobile-app/src/domain/receipt-review.ts, buildReview, withFood and submission. Executed [review capture](../public/review.png) with service result replayed. The separate receiveReceipt operation is source only. See intake-receipt-screen.tsx, add, and backend/src/modules/inventory/application/inventory-ledger.service.ts, receiveWithinTransaction. |
| 105–120 | Expo and React Native, NestJS and GraphQL, Prisma and PostgreSQL, pg_trgm | mobile-app/package.json, mobile-app/src/app/_layout.tsx, backend/package.json, backend/src/app.module.ts, backend/prisma/schema.prisma and the receipt SQL above. Closing view groups technology by responsibility. |

## Numerical audit

| Candidate | Word score | Whole score |
|---|---:|---:|
| whole milk | 1.00 | 1.00 |
| ice cream | 0.60 | 0.30 |
| sour cream | 0.55 | 0.29 |
| heavy cream | 0.50 | 0.27 |

These values apply to the reduced catalogue. A perfect alias match does not measure general accuracy. The two-word term “whole score” refers to whole-string similarity. It is independent of the name of the winning food.

## Supporting repository review

The project README and docs/receipt-scanning.md give product context. Services outside the filmed operation include backend/src/modules/search/search.service.ts, device/device-ai.service.ts, receipts/application/barcode.service.ts, recipes/application/recipe-suggestions.service.ts and notifications/application/notification-delivery.worker.ts. Background dispatch is in backend/src/worker.ts and platform/outbox/outbox.poller.ts. No worker, cache hit, external inference, OCR or network catalogue lookup is claimed for this receipt.

The fixture harnesses adapt the project's cinematic-demo scripts. The local product sample is drawn from backend/data/products.csv, credited in the repository to Open Food Facts under ODbL. No real receipt, production data or credential appears in the captures.
