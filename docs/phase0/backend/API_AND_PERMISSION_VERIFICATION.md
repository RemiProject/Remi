# Verification by identity and boundary

| Boundary | Positive and negative checks | Evidence |
|---|---|---|
| Registration and verification | Registration inputs, one-time exchange, attempts and resend rules | auth-policy, email-verification (20) |
| Reset and session | Reset expiry and attempts, family replay denial and push revocation | password-reset (31), verify-staff-support |
| Google | Signed purpose, nonce, subject ownership, export challenge rejected on delete | google-id-token-verifier, google-challenge, verify-staff-support with stub identity |
| Erasure and export | Wrong password, requester-only replies, cleared structured names, no linked identity, queued objects, revoked session | verify-staff-support on both schemas |
| Household | Sharing and membership, owner handover, recipe copy isolation, private receipt excluded from peer archive | verify-personal-recipes-db, verify-phase0-qa and verify-staff-support |
| Staff | Customer denied, broad credential read denied, unassigned and assigned users, revoked role, bad CSRF, MFA blocked, suspended and restored staff cookie invalid | verify-staff-support |
| Health | Restricted account access, history, consent and local-day boundaries | verify-phase6, eating-plans (22), hydration (16) |
| Shopping and inventory | Intention stays separate from receiving. Partial receipt then complete receipt, concurrent retries, receipt line rollback and payload conflicts | verify-phase5, verify-phase0-qa |
| Planning and consumption | Meal logging and diary policies, allocation, FEFO, conversion and leftovers | unit suites, no full physical cooking or client confirmation test |
| Notifications | Duplicate alerts, concurrent claims, unregistered device and disabled preference | verify-phase10, notification-delivery |
| Device | Single pairing claim, simultaneous approval exclusion, invalid image and missing amounts | device-pairing, 17 static firmware documents |

A retry with server-generated purchase and expiry values previously failed because the ledger compared the new request against mutable batch dates. New stock events store an input digest. A transaction-scoped advisory lock serializes complete receipt retries. The test exercises a failed second line, two concurrent identical submissions, changed amount, storage and line count, and empty keys. Earlier events have no digest. Their comparison uses available fields and cannot reconstruct every omitted historical input. Stock additions remain distinct from meal consumption and list intent. The mobile OCR line splitter was left to Claude under the ownership rule. No backend reproduction of that line-splitting problem was established.

The registry reports the scope actually exercised. A related suite is not full feature acceptance. No claim of exhaustive permission testing for every GraphQL field, process, role or third-party service.
