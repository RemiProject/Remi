# Release readiness for draft PR 40

14 December 2026 · Acceptance pass from a44c662 · Review only, merge withheld

## Review build

- Local APK `artifacts/Remi-review-arm64.apk` built with `mobile-app/scripts/build-embedded-android.ps1`. SHA-256 `CED7368D0DC39BD65BFA21B0E2B7CACEBC0CD65EF94A35B68D1CDD6B476C1132`.
- After the keyboard fix, the build script checked the registered package, development certificate, embedded bundle (6,455,344 bytes), API address, Google client, ARM64, fonts, artwork, microphone and camera permissions. OAuth configuration was unchanged.
- Samsung Galaxy S26 Ultra, Android 17. On the preceding a44c662 build, updated the registered app in place with ADB. A subsequent process stop and launcher start reported COLD (1,315 ms to activity launch) with neither Metro port listening. The authenticated Arabic tabs returned. The security page showed email, password and connected accounts. Meal Plan displayed its Arabic title. Returned to Home. The corrected package was then installed with ADB in place. Its warm launch returned to the signed-in Arabic tabs. No write scenarios were run on this account.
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
- Mobile checks passed locally. 669 tests with zero skips, all eight focused package checks, typecheck and lint passed. All eight account contract documents validated against the schema.
- The first GitHub backend run failed at the account erasure scenario. The workflow now provisions a disposable object store for that step. [Backend](https://github.com/RemiProject/Remi/actions/runs/49381940118) and [mobile](https://github.com/RemiProject/Remi/actions/runs/49381939978) passed on a44c662. Local unit, integration, typecheck, lint, mobile and build checks passed again during the database rehearsal. See the checks on [draft PR 40](https://github.com/RemiProject/Remi/pull/40) for the latest CI status.

## Original database approval gate on 14 December 2026

**Blocked before applying 0046.** The reviewed file removes access needed by the existing staff policies. Do not apply this revision to the original database. The original ledger still ends at 0045 with 52 entries. No original migrations, test fixtures, resets or seeds were run.

- The preflight on a44c662 found exactly one pending migration, `0046_support_requests.sql`. Its LF-normalized SHA-256 was `fa948d3201008af538ad223eb61ff8d52ef4ccabc5edce0477f34d3da92fdb0f`. All common ledger checksums matched. The pre-existing database also has 0030 support requests, 0031 support operations, 0038 admin control center and 0038 user account profile.
- A full PostgreSQL custom-format backup, including large objects, was taken under an exported read-only repeatable-read snapshot. The local backup and per-table manifest are ACL-protected outside the versioned tree. Backup SHA-256 was `c59279960179728bb8d0fac7b01adb01f2aa249155a49c494df4a1edea2ce70f`.
- Restored with ownership and grants in one transaction on the same PostgreSQL 18 image, with no container network and a separate in-memory volume. Recreated the cluster-level NOLOGIN NOBYPASSRLS runtime role first. Counts and SHA-256 digests of sorted, individually hashed JSON rows matched for all 90 tables on restore, immediately after running only the 0046 SQL on the copy, and after rolling back test fixtures. The SQL rehearsal did not change the migration ledger. No customer data was copied to the mobile QA service.
- The source had no support requests, messages or staff users. Transactional fixtures on the private copy represented a customer, another household member and an ADMIN. These checks exercised the runtime role used by the restored policies. A separate staff client is absent from this checkout.

| Runtime test on restored schema | Before | After 0046 |
| --- | --- | --- |
| Customer sees own public reply | Yes | Yes |
| Customer sees private staff note through direct SQL | Yes, API filters | No |
| Other household member sees ticket | No | No |
| ADMIN sees customer's ticket and private note | Both | Neither |
| ADMIN can insert internal note and update subject at grant level | Both | Neither |

Post-migration customer checks on the copy returned both test tickets, one owned attachment and two public messages. The other household member saw no attachment or reply. Ordinary deletion affected zero tickets. Owner erasure removed two fixture tickets and their messages. All fixtures rolled back. The attachment test checked metadata and access, not uploading a real screenshot.

The restrictive owner and non-internal predicates override the restored admin policies. Column grants also remove internal inserts. Preserve a distinct, authenticated staff access path and test the actual staff tooling before seeking approval for any revised checksum. The live legacy database still needs the customer privacy hardening. Keep the GraphQL internal-message filter and explicit owner checks in place.

## Conditional forms and hardware acceptance

- Galaxy QA package, separate storage and test API. Reviewed Contact support, the category picker, the problem form with optional steps and diagnostic switch, and the suggestion form. The problem form could hide typed text below the keyboard. Its scroll view now accounts for keyboard height and the top safe area while focused. In all four English / Arabic and light / dark combinations the Galaxy showed the typed text and the complete field above the open keyboard. The local archive `artifacts/Remi-support-acceptance.zip` contains 16 form and picker screens from the initial review, one before capture and four corrected keyboard captures.
- On the isolated Google Play emulator, the registered package with the development certificate started Google credential selection. Remi still showed Not connected and the QA database contained no Google links. Interactive Google acceptance was deferred at the user's request. Registration, returning login, duplicate prevention, session restoration, linking and export with a live Google identity remain open. API tests use a verifier double.
- Android recorded QA camera and microphone activity. The tester reported a barcode match and matching receipt items. The observed scanner was still active and no successful product or OCR review was independently verified. The tester reported the final voice phrase matched. QA also showed inaccurate recognition and a subsequent speech error. Treat these checks as inconclusive. No receipt content, purchase or personal photos were saved as evidence.
- The separate emulator selected Remi artwork through Android's gallery, confirmed cropping and showed the uploaded image again after reopening Profile on the earlier build. Final Galaxy gallery, sharing to another app, interrupted export cleanup, accessibility sizes, conditional states outside this matrix and offline scenarios are still open.
- One QA update launch recorded a ReactHostImpl.onHostPause assertion involving two MainActivity instances. It predates the final safe-area adjustment. After the adjustment, two separate QA cold launches (1,388 and 1,367 ms) reached Contact support without a new crash. The original assertion remains unexplained.
- Retain draft status. The support migration and live sensor and identity checks have not cleared acceptance.
