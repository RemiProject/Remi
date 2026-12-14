# Release readiness for draft PR 40

14 December 2026 · Follow-up to 03d00cf · Review only, merge withheld

## Review build

- Local APK `artifacts/Remi-review-arm64.apk` built with `mobile-app/scripts/build-embedded-android.ps1`. SHA-256 `EB30D075209BBD7165095CDB01348E21F603D85F1E26E17EF2237AFF919C962D`.
- The build script checked the registered package, development certificate, embedded bundle (6,454,592 bytes), API address, Google client, ARM64, fonts, artwork, microphone and camera permissions. OAuth configuration was unchanged.
- Samsung Galaxy S26 Ultra, Android 17. Updated the registered app in place with ADB. A subsequent process stop and launcher start reported COLD (1,315 ms to activity launch) with neither Metro port listening. The authenticated Arabic tabs returned. The security page showed email, password and connected accounts. Meal Plan displayed its Arabic title. Returned to Home. No write scenarios were run on this account.
- API port 3001 returned ready and exposed the account, support and planner mutations with background workers off. The original database was still through 0045. No database startup migrations were run.

## Native verification matrix

The local archive `artifacts/Remi-accounts-native.zip` contains 41 native captures from the separate Galaxy QA package with its own storage and disposable API. Four folders use the names below. The QA account uses generated contact details. No original account screens, secrets, share targets or customer photos are included. Earlier application-wide coverage is in [Android device QA](ANDROID_DEVICE_QA.md).

| Evidence file | en-light | en-dark | ar-light | ar-dark |
| --- | --- | --- | --- | --- |
| profile-avatar, avatar-actions | Viewed | Viewed | Viewed | Viewed |
| security, connections, edit | Viewed | Viewed | Viewed | Viewed |
| privacy, delete-confirm | Opened | Opened | Opened | Opened |
| export, password-field | Keyboard visible | Keyboard visible | Keyboard visible | Keyboard visible |
| export-error | Preparing | Rejected | Rejected | Rejected |
| avatar-removed | — | Reloaded | — | — |

The export sheet kept the field and action above the keyboard. With a valid QA password Android opened the share chooser. Cancel returned to Remi and left zero export files in the QA cache. No external transfer was attempted. The Android alert previously hid Cancel when an avatar existed. Its replacement uses the same form sheet as the other profile actions. Upload and replacement used the API and a non-personal test image. Removal and reloading were exercised in the app. The matrix spans successive QA builds. It records only the stated interactions.

## Account and storage checks

- Requests require an authenticated session. A single-use ticket accepts a matching upload for at most 180 seconds. Confirmation binds the ticket to the user and session. Pending tickets are process-local, so a restart during upload requires reselection. Use sticky routing or shared ticket storage before scaling horizontally.
- The decoder checks type, file size, pixel count and frames. It re-encodes a 320 px JPEG without EXIF, then replaces the private object. A separate S3-compatible store passed upload, replacement, readback, malformed bytes, replay and removal tests. Account erasure requires working storage.
- Export requires password proof or a new nonce-bound Google proof for a passwordless account. Explicit user and household filters restrict the JSON to the profile, personal records, memberships, own meals, authored recipe summaries, feedback, own support text and avatar. It excludes credentials, internal notes and other household members’ data. This is a personal record export, not a household backup. Use TLS outside an isolated development network.
- Backend checks passed locally. 458 unit tests, 7 catalog, 20 verification, 31 password reset, 22 eating plans and 16 hydration/account integration tests passed. Phase 5, 6, 7 and 10, safety categories, personal recipes DB and the running API recipe scenario passed. Typecheck, lint and build passed.
- Mobile checks passed locally. 668 tests with zero skips, all eight focused package checks, typecheck and lint passed. All eight account contract documents validated against the schema.
- The first GitHub backend run failed at the account erasure scenario. The workflow now provisions a disposable object store for that step. See the checks on [draft PR 40](https://github.com/RemiProject/Remi/pull/40) for the latest CI status.

## Migration approval required

0046 is pending on the original database. A fresh disposable schema and a schema-only restore with migration metadata were exercised independently. The restore included pre-existing support tables. With an isolated account and a private note, text submission, list, reply and export worked before and after migration. The pre-migration runtime role could read the private row directly, although GraphQL filtered it. After migration the same query returned zero. Foreign ownership, forged authors, internal changes and ordinary deletion were blocked. The ticket survived and the migration runner skipped a second application. No production records were copied. Do not reuse the checksum of an earlier unreleased 0046 draft.

Keep support attachments and account-erasure release approval pending until 0046 is approved and deployed. The earlier schema lacks the full image and deletion grants. Review any staff tooling that shares the runtime role before rollout. The restricted customer role intentionally excludes staff operations.

## Remaining acceptance checks

- Google Play emulator with the registered package and development certificate reached Google sign-in. Dedicated Google credentials were unavailable. Live registration, provider logout, returning login, relaunch, linking, duplicate prevention, isolation and Google-only export still need that test. Provider-verifier doubles exercised the API flows including replay, matching email proof and cross-account denial. Existing Samsung session restoration was checked separately.
- Live camera, barcode, receipt OCR and voice retesting were unavailable. Earlier reports do not certify this APK. Gallery selection and cropping, transfer to a chosen external destination, interrupted export cleanup and live passwordless forms remain pending.
- This pass did not retest every conditional form, button, accessibility size, error and offline state across the app. No destructive actions were submitted from the physical phone. Retain draft status until final review.
