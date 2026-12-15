# Account deletion

Authenticated GraphQL, bearer token for the current account. Existing deleteAccount(input: DeleteAccountInput!): Boolean! and password clients remain supported. Proposed SDL additions and relaxation:

    input DeleteAccountInput { password: String, challenge: String, idToken: String }
    extend type Mutation { beginGoogleDeletion: GoogleLoginChallenge! }

Password accounts send {"input":{"password":"<current password>"}}. Google-only clients call mutation { beginGoogleDeletion { challenge nonce } }, obtain a fresh Google ID token with the returned nonce, then submit mutation Delete($input: DeleteAccountInput!) { deleteAccount(input:$input) } with {"input":{"challenge":"<unchanged challenge>","idToken":"<fresh ID token>"}}. Never reuse a login, export or link challenge. Do not persist the proof. Success {"data":{"deleteAccount":true}} means clear local account state and return to login. On INVALID_PASSWORD or INVALID_CREDENTIALS request fresh proof, on INVALID_GOOGLE_CHALLENGE restart the challenge flow. No silent retries. A password account cannot substitute Google. Re-generate type bindings after schema approval. Deploy the server and its migrations before enabling the Google option. Test with disposable identities only.
