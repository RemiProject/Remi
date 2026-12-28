# Remi | From receipt to kitchen

**Question for the committee**  
Can a line printed as FULL CREAM MILK become the right food in the right kitchen without quietly changing the owner's inventory?

A single line exposes four design decisions. Remi separates parsing from catalogue matching, checks household access, compares multiple labels per food and leaves addition to a second user action. The difference between a proposed litre and an existing 500 ml gives the audience an observable test of the design.

## Repository boundaries

The implementation reviewed here is in the working tree at base commit `c25388809d03b47f7a8f7181dcdb289a0d13b644`. The root README and PRODUCT describe Remi as a cooking, shopping and kitchen application. The active UI is in mobile-app. The separate frontend folder contains a placeholder. Expo and React Native supply the app, including the captured web export. The receipt route delegates to IntakeReceiptScreen. The layout and providers maintain authentication, household, language, kitchen and recipe state.

The server in backend uses NestJS with Apollo GraphQL, a Prisma transaction boundary and PostgreSQL migrations. The root module configures GraphQL depth and complexity limits, error formatting and global throttling. Bootstrap configures Helmet, CORS and transforming validation with whitelisting. Some domains use CQRS. Both access guards use queries, while the receipt resolver directly calls its application service. WebSocket subscriptions, the device image endpoint and worker processes do not carry this request.

## Traced operation

1. **Input.** The user chooses text entry. The UI prevents a second action while matching. The parser handles row amounts and prices, groups non-food lines by reason and checks the printed total. The food is 38.00, a bag is 2.00, and the printed total is 40.00. The parser keeps one litre locally. The fallback for unpriced spoken lists is skipped.
2. **Transport.** The receipt API uses kitchenRequest and authenticatedGraphql. The client resolves the selected household and sends a JSON POST to /graphql with bearer authorization and the household header. Only names are match variables. A household change during the operation can invalidate the response. The captured operation asks for the query, confidence, selected food, alternatives and existing quantities.
3. **Admission.** The GraphQL names argument is [String!]!. This query declares a limit of 30 in a 60,000 ms window. GqlAuthGuard verifies an access token and checks that its session is active. HouseholdGuard validates the household header and resolves active membership. The membership repository checks that the user has not left and the household is not deleted. The resolver forwards the resulting IDs. A household ID by itself gives no authorization.
4. **Validation and consistency.** ReceiptService.match rejects over 80 names with TOO_MANY_RECEIPT_LINES. It trims each string, retains at most 160 JavaScript string units and returns immediately for an empty array. TransactionRunner selects RepeatableRead, sets the transaction read-only and applies user and household settings locally. Eligible transaction conflicts have bounded retries.
5. **Read one, rank labels.** The SQL preserves input order using unnest with ordinality. The migration's normalization function lowercases text, applies NFKC and normalizes selected Arabic forms. Active food names, normalized aliases and active product names, including brands where needed, supply searchable labels. A lateral query keeps labels with strict_word_similarity(label, query) of at least 0.45. It groups by food ID and independently takes the maximum word and whole-string scores. These maxima can come from different labels. It orders by descending word score, then descending whole score, retaining up to four foods per input.
6. **Read two, load candidate facts.** For distinct candidate IDs, the service retrieves names, category, optional Arabic alias, units and optional shelf-life information. A shelf-life storage rule takes precedence over the category fallback. The fixture has no shelf-life rows and the dairy rule gives FRIDGE.
7. **Read three, sum stock.** The service filters for the selected household, positive quantity, no archived timestamp and a candidate ID. It sums by food and unit. The 200 and 300 ml rows belong to this household. A different household holds 900 ml. The service returns 500 ml. If there are no candidate IDs, reads two and three are skipped.
8. **Decision.** Word score ≥ 0.80 and whole score ≥ 0.40 give HIGH. Otherwise a word score ≥ 0.60 gives MEDIUM. Other scores give NONE, allowing alternatives without a selected food. Thresholds use unrounded values. The displayed scores are rounded. The exact alias scores 1.00 for both measures.
9. **Review.** The client joins the reply to the parsed row by index and restores the amount. HIGH is checked. MEDIUM needs review and starts unchecked. The screen shows one proposed litre and half a litre already present. The text-entry journey stops here.
10. **If confirmed later.** The UI constructs a submission from selected, valid positive amounts. A separate receiveReceipt mutation wraps the received lines in a write transaction. The ledger uses a per-line idempotency key, tracks the purchase and inventory movement and updates balances. The client refreshes the kitchen. No addition was executed for this film.

## Other implemented systems

- Recipe suggestions and nutrition calculations have their own services and domain rules. They are separate from receipt matching.
- The search module uses embeddings and vector distance. The device module has an Anthropic integration. Neither supplies the scores in this example. The phone's receipt image path uses separate OCR. No photo, model or external provider was involved.
- The barcode service can consult Open Food Facts and cache results. The outbox, embedding worker, notification delivery and object storage integrations have distinct lifecycles. Source presence does not establish deployment status or provider availability.
- Hardware microphone experiments and planned voice actions are outside this demonstration. The repository's release notes discuss remaining production checks. No deployment, benchmark or population accuracy claim is made.

## Evidence boundary

The browser used the existing mobile-app/dist export, whose artwork differs from the latest intake screen. Playwright intercepted requests, supplied a disposable identity and replayed the service response. The actual parser, compiled service and transaction runner were exercised independently with a PGlite PostgreSQL fixture. The three compiled SQL templates matched current TypeScript. The captured query validated against the repository GraphQL schema. The guards, Prisma client connection and production access policies were not live-tested. The visual path is an explanatory reconstruction, with the schema introduced before the scoring and stock reads. See the [evidence map](technical-evidence-map.md) for exact provenance.
