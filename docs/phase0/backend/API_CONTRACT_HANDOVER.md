# Account deletion

Authenticated GraphQL, bearer token for the current account. Existing deleteAccount(input: DeleteAccountInput!): Boolean! and password clients remain supported. The implemented schema contains the following changes.

    input DeleteAccountInput { password: String, challenge: String, idToken: String }
    extend type Mutation { beginGoogleDeletion: GoogleLoginChallenge! }

Password accounts send {"input":{"password":"<current password>"}}. Google-only clients call mutation { beginGoogleDeletion { challenge nonce } }, obtain a fresh Google ID token with the returned nonce, then submit mutation Delete($input: DeleteAccountInput!) { deleteAccount(input:$input) } with {"input":{"challenge":"<unchanged challenge>","idToken":"<fresh ID token>"}}. Never reuse a login, export or link challenge. Do not persist the proof. Success {"data":{"deleteAccount":true}} means clear local account state and return to login. On INVALID_PASSWORD or INVALID_CREDENTIALS request fresh proof, on INVALID_GOOGLE_CHALLENGE restart the challenge flow. No silent retries. A password account cannot substitute Google. Regenerate type bindings from backend/schema.graphql. Deploy the server and its migrations before enabling the Google option. Test with disposable identities only.

## Proof and errors

The signed challenge expires after five minutes and is bound to the current user and deletion purpose. The response has the form {"data":{"beginGoogleDeletion":{"challenge":"<opaque signed value>","nonce":"<64 lowercase hex characters>"}}}. Pass the returned nonce to Google unchanged. It is already the SHA-256 digest of the challenge. Do not hash it again. Use the same authenticated account for both calls. No email-only matching.

INVALID_GOOGLE_CREDENTIAL means the ID token failed verification. GOOGLE_CREDENTIAL_USED means the proof was consumed. Obtain a new challenge and fresh linked-account token after either error. INVALID_CREDENTIALS includes linked-subject mismatch. Keep account state on denial. After a lost response check session state before presenting another destructive confirmation. Success revokes sessions. Physical media cleanup is asynchronous and requires an operating outbox worker.

## Behavioral changes with unchanged GraphQL types

- Serialize refresh requests across clients sharing one token. Reuse of a rotated refresh token revokes the family, including the successor. Clear expired session state and require interactive login on revocation.
- Push tokens belong to a session family. Unregister before switching accounts. Register again after login. Legacy unbound tokens can be revoked when the account logs out.
- Private receipt images are uploader-only. A peer's direct request may receive IMAGE_NOT_FOUND. Do not reuse cached or signed media URLs across accounts.
- Receipt confirmation requires a nonblank key. INVALID_IDEMPOTENCY_KEY rejects blanks. Retry with the identical key, line order, quantities, units and optional fields. IDEMPOTENCY_KEY_REUSED indicates a conflict. Reconcile the original submission before creating a new intentional receipt.

Apply 0046 through 0051 in order on approved targets before deploying this API. Rehearse privately. See the [approval and recovery steps](PENDING_MIGRATION_APPROVAL.md). Real provider and device behavior remain unverified.
