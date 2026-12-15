# Mobile security and privacy report

Static review plus regression tests. No production probing, no real accounts and no device this session.

## Fixed

| Issue | Risk | Fix | Evidence |
|---|---|---|---|
| M-008 Push token kept after sign-out | The previous account's notifications could keep reaching the phone (lock-screen exposure). The next account's registration collided | `releasePush()` deletes the device token (FCM `deleteToken`) on every account exit: sign-out, deletion or revoked session. It is awaited **before** the next account registers, so a new token is never the one deleted. Never prompts for permission | `test-push-release.cjs` |
| M-009 Offline-cache write after sign-out | The previous account's cached kitchen, plans or lists could survive sign-out on the phone | Generation-checked writes. `clear()` waits for in-flight writes, then removes them. An account switch clears only the previous account's copies | `test-offline-cache.cjs` |
| M-010 Quick List shared across accounts | The private list was visible to the next account on the same phone | Per-account storage key. A write queued for an account that has left is rejected. The legacy list moves once | `test-shopping.cjs` |
| M-001 No deletion path for Google-only accounts | Users without a password could not erase their account | Fresh-proof deletion following Codex's contract. The proof is never stored and there is no silent retry. A password account cannot substitute Google | `test-auth.cjs` |

## Reviewed, no change needed

- **Token storage.** `auth-storage.ts` uses Expo SecureStore with device-only, when-unlocked access. Web keeps a volatile variable. Refresh is never auto-retried (single-use token). Proofs (`idToken`) travel only in the GraphQL body, never in headers or logs (asserted in `test-auth.cjs`).
- **Account binding of pending work.**
  - The Add-food store, barcode review and receipt flows bind their idempotency key and household to the identity revision and reject when it changes (existing tests).
  - The new Quick List binding, push release and cache generations extend this to device-local state.
  - The app has no general offline mutation queue (registry R026: "No universal offline mutation replay"), so no queued server write can replay under another account.
- **Speech.** On-device only (`createOnDeviceSpeechRecognizer`, `EXTRA_PREFER_OFFLINE`). No cloud fallback, no paid AI dependency.
- **Deep links.** `+native-intent.ts` and the widget URL `remi-v4://nutrition` (corrected in `fba0c3f`) open in-app screens only, with no credential-bearing parameters. Verifying them on a device is pending.
- **Export file.** Written to the cache directory, shared, then deleted in `finally`, with a visible error if deletion fails (existing).

## Open items

| Item | Owner | Note |
|---|---|---|
| Revoked `UserDevice` rows still block another user re-registering the same token (`ON CONFLICT … WHERE userId = EXCLUDED.userId`) | Codex | The client mitigation normally yields a new token, but the server rule should allow takeover of revoked rows |
| HTTP base URL accepted for development builds | Release | The intended review APK configuration points at loopback `127.0.0.1:3102` for adb-reverse QA. Release builds need HTTPS only |
| Development signing on the review APK | Release | Expected for a review build, not for distribution |
| Android auto-backup of AsyncStorage (offline cache, Quick List) | Mobile, next phase | Review `allowBackup` / `dataExtractionRules` before release; not changed here to avoid altering the registered package's backup behaviour without approval |
| Cached health data minimisation | Mobile, next phase | Offline cache stores what screens load, including nutrition views |

No breach was found and no exploit work was performed.
