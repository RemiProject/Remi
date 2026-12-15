# API dependencies and blockers (mobile → backend)

All mobile GraphQL documents are validated against `backend/schema.graphql` in the suite. The deletion documents are also validated against Codex's published contract delta (`test-auth.cjs`).

## Contracts this track implements against

| Contract | Source | Mobile use | Validated |
|---|---|---|---|
| `beginGoogleDeletion: GoogleLoginChallenge!` | Codex `8505bc5`, `API_CONTRACT_HANDOVER.md` | `googleDeletionProof()` in `account-service.ts` | Against baseline + delta; switches to the real schema automatically once integrated |
| `DeleteAccountInput { password, challenge, idToken }` (all optional) | Same | `{ password }` or `{ challenge, idToken }`, never both | Same |
| `INVALID_PASSWORD`, `INVALID_CREDENTIALS`, `INVALID_GOOGLE_CHALLENGE` | Same | Localized retry messages, no silent retry | Unit |
| `matchReceiptItems(names)` → `storageLocation` | Baseline | Storage suggestion for manual Add | Baseline schema |
| `registerDevice` | Baseline; session-bound in Codex 0048 | Unchanged call | Baseline schema |

## Required backend corrections (reported, not implemented here)

| ID | Request | Why | Priority |
|---|---|---|---|
| M-014 | In `registerDevice`, allow `ON CONFLICT` takeover when the existing row is **revoked**, for example `WHERE "UserDevice"."userId" = EXCLUDED."userId" OR "UserDevice"."revokedAt" IS NOT NULL` | After sign-out (revoked by 0048), another account on the same phone may receive the same token if FCM deletion failed offline, and is then refused with PUSH_TOKEN_IN_USE | High for Phase 1 |
| M-015 | Optional `Food.suggestedStorage: StorageLocation` (same rule as `receipt-match.ts`) | Removes one extra request per manual Add selection | Low |
| — | Delivery worker `NotRegistered` handling → revoke the row | The client now deletes tokens on exit; the server should clean dead tokens | Phase 1 |

## Required backend migrations for integration

None from the mobile track. The mobile changes run on the baseline server, except Google deletion, which needs Codex's server with its migrations (0046–0051 on `fix/phase0-backend` at `255113e`). On an older server the app shows "needs a newer Remi server. Nothing was deleted."

## Blocked verification

| Scenario | Blocker | What unblocks it |
|---|---|---|
| All native acceptance (A–L) | No device attached this session | Connect an Android device; use a QA application ID or a separate authorized device or profile |
| Google deletion end to end | Needs Codex's server and registered-package OAuth | Integrated candidate + QA Google identity on an authorized registered-package installation that is not the owner's |
| Backend-connected flows on this branch | No disposable backend started by this track (port 3102 reserved) | Start Codex's server build on 3102 with its own disposable DB, or test on the integration candidate |
| Push delivery | No Firebase or server credentials in the repo | Phase 1 |
