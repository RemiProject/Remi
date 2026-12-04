# Google Sign-In implementation checklist

Baseline: `e83212d9f01c24950c36aebdac7f812fdb95ed43`.

- [x] Add a Google ID token verifier using Google's Node client and an explicit audience allowlist.
- [x] Prepare an external identity table keyed by provider and stable subject. Runtime access remains denied until the scoped exchange and management paths are implemented.
- [x] Implement the backend returning-user exchange for pre-existing subject links. A unique token digest is consumed transactionally with Remi session issuance.
- [x] Returning-user login issues a signed five-minute challenge and requires the matching nonce in the verified Google token. PostgreSQL consumes each challenge atomically, and successful exchanges clean up expired claims.
- [ ] Bind registration and linking to their own challenges, add end-to-end replay coverage, and verify that a verified email collision never automatically links an account.
- [ ] Implement passwordless registration and audit password-dependent login, deletion, reset, linking and unlinking. Add the required credential migration only with an audited rollout plan.
- [x] Android launches the passwordless profile form for an unlinked Google subject, captures consent, and submits it through the existing session store. A disposable GraphQL test with mocked provider verification covers concurrent registration and rejection of a different subject with the same email.
- [x] Connected Accounts shows Google status and supports link/unlink with current Remi password proof. Link challenges are scoped to the signed-in user, and unlink rejects accounts without a password.
- [ ] Finish Google-only recovery and deletion workflows, and verify their security and device behavior.
- [x] Hide Apple on Login and Signup. Connect the existing Google button on Android to the nonce-bound returning-user exchange and Remi session restore. Missing client configuration and Expo Go keep the button disabled.
- [ ] Complete registration/profile and account settings UI, iOS and web clients, and verify the native Android build.
- [ ] Verify against disposable databases and a restored backup before considering the original database migration.
- [ ] Run mocked and database-backed regression suites, then test live Google in an Android development build.

Continuation: implement registration and authenticated link management, then wire the platform clients. The returning-user endpoint rejects requests when no Google audience is configured. The original database has not been migrated.
