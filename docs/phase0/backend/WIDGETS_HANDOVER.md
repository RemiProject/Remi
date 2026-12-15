# Widget boundary for a later phase

No new widget action or endpoint is implemented. Existing widgets must use the same authenticated operations, access expiry and server-side ownership checks as the app. Keep credentials out of shared snapshots, links, logs and notification data. Use a minimal account-specific display snapshot and purge it on logout, household change, consent withdrawal and deletion. Use a locked or unavailable state for missing or stale authorization.

Never use a client-supplied account ID as authority. Resolve membership again for household actions. For a user-confirmed write, persist one key per intent scoped by account and operation, reuse it unchanged after timeout and reject changed payloads. Do not synthesize a new key automatically after an ambiguous result. Hydration already covers undo, matching concurrent retries and conflicts. Inventory receipts also reject changed item count and input details. A planned meal, checked shopping item and consumption are separate states.

Before enabling any action, test concurrent app and widget changes, expired and rotated credentials, offline restart, local-day rollover, shared devices and removal of cached sensitive data. Physical widget verification remains with mobile.
