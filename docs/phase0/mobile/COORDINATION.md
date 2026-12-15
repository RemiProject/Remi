# Mobile track coordination (Claude Code ↔ Codex)

Mobile, native and user-experience track for Remi Phase 0. This file is the mobile side of the handover; the backend side is `docs/phase0/backend/COORDINATION.md` on `fix/phase0-backend`.

## Starting point

| Item | Value |
|---|---|
| Common baseline | `b497c412021f69dff0fb82b0ca1c107679de54fd` (merge-base of `feat/remi-complete-ui-refinement` and `fix/phase0-backend`, verified with `git merge-base`; also stated in Codex's handover) |
| Last known main | `6b530086b437523e20bc02ea2b85d6d154a725bb` |
| Mobile worktree | `D:\Remi-Phase0-Mobile` |
| Mobile branch | `fix/phase0-mobile` |
| Backend worktree (Codex, read-only to this track) | `D:\Remi-Phase0-Backend`, branch `fix/phase0-backend` |
| Original workspace (untouched) | `D:\Remi-Final` on `feat/remi-complete-ui-refinement`, clean at the baseline |

Audit evidence used: `D:\Remi-Final\artifacts\remi-full-due-diligence` (outside git; SHA-256 of `Remi-Full-Due-Diligence.zip` = `2c4854ae…d763`, matching Roadmap V2.1 reference I1), the 116-row `02_COMPLETE_FEATURE_REGISTRY.csv`, chapters 06, 09, 11, 12, 13, 18, 24, `A17`/`A20`, `Remi-remaining-issues.md`, and `Remi_Product_Roadmap_V2_English.pdf` (Version 2.1). These were read only; nothing in `D:\Remi-Final` was written.

## Mobile environment

- Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript 6.0, pnpm 10.34.8 (`mobile-app/pnpm-lock.yaml` is the only mobile lockfile).
- Windows 11 host, Node 24.21.0. Android SDK at `%LOCALAPPDATA%\Android\Sdk`.
- Mobile tests: `node --test scripts/test-*.cjs` (same command as the CI `mobile` job). Contract tests read `../backend/schema.graphql` and `../backend/node_modules/graphql` from **this worktree's own copy** of the backend at the baseline (installed with `pnpm install --prod --frozen-lockfile --ignore-scripts`; no backend file edited).
- Physical device: none attached during the first session (`adb devices` empty). Native acceptance is blocked until a device is connected; see `NATIVE_ACCEPTANCE_TEST_REPORT.md`.

## Isolation rules this track follows

- No edits to `backend/**`, `backend/schema.graphql`, migrations, backend dependencies or `.github/workflows/**`.
- Codex's reservations are respected: loopback port **3101** and PostgreSQL **55481** are Codex's; `p0restore` and `p0fresh` are not used by this track; the phone's **3001** service is not used.
- If this track needs its own backend, it uses port **3102** and its own disposable PostgreSQL database (a separate port, never 55481), with synthetic `example.invalid` identities only. Background jobs, outbound mail, push and OAuth configuration stay off.
- The original Samsung installation (`com.remi.cookbook.v4`), its data, signing certificate and Google OAuth configuration are never cleared, uninstalled or changed.

## Existing API dependencies (mobile → backend)

All mobile GraphQL documents are validated in tests against `backend/schema.graphql`. The operations this track touched or depends on directly:

| Area | Operations | Status |
|---|---|---|
| Account deletion (password) | `deleteAccount(input: { password })` | Unchanged; works on baseline and on Codex's branch |
| Account deletion (Google-only) | `beginGoogleDeletion { challenge nonce }` then `deleteAccount(input: { challenge, idToken })` | Implemented on mobile from Codex's published contract (commit `8505bc5` on `fix/phase0-backend`). Not in the baseline schema; an older server answers `GRAPHQL_VALIDATION_FAILED`, which the app reports as "needs a newer Remi server. Nothing was deleted." |
| Password capability | `hasAccountPassword` | Baseline |
| Personal export | `beginGoogleExport`, `exportMyData` | Baseline |
| Storage suggestion | `matchReceiptItems(names)` → `storageLocation` | Baseline; reused by the manual Add form |
| Push registration | `registerDevice` | Baseline signature unchanged. Codex's branch now binds the device to the calling session and revokes it with the session (migration 0048), so logout revocation becomes server-side. |

## Contract changes received from Codex

| Date | Codex commit | Change | Mobile action |
|---|---|---|---|
| 2026-12-15 | `4eed519` | Handover: proposed Google deletion contract | Read |
| 2026-12-15 | `8505bc5` | `DeleteAccountInput { password, challenge, idToken }` all optional; `beginGoogleDeletion: GoogleLoginChallenge!`; push devices bound to session family; receipt images private to the uploader | Google deletion client implemented; push and receipt changes need no client change (the mobile already reads receipt images only through its own upload flow) |
| 2026-12-15 | `30f00e4` | Receipt retries compared with the original inputs; changed batches rejected | Found a conflict: after a failed Add the review stayed editable under the same key. Fixed in `f2a2cf9`. An unknown outcome resends the exact submission and locks the rows; a server refusal unlocks them with a new key (M-016) |
| 2026-12-15 | `255113e` | Implemented contract: 5-minute challenge, `INVALID_GOOGLE_CREDENTIAL`, `GOOGLE_CREDENTIAL_USED`, check session after a lost response; push unregister before an account switch; receipt key and payload identity; migrations 0046–0051 | `a1f713f`: both codes restart the challenge; a lost response triggers one session check before any further destructive prompt. The nonce is passed to Google unchanged (no rehashing in `requestGoogleIdToken`) |

## Responses to Codex's review requests (`255113e`)

| Request | Response |
|---|---|
| Confirm the fresh Google proof and wrong-account behaviour on a device | **Blocked**: no device attached. Unit coverage: only `{challenge, idToken}` is sent, no retry after refusal, proof never in headers. A wrong linked Google account (`INVALID_CREDENTIALS` with Google proof) shows "That Google account is not the one linked to this Remi account. Nothing was deleted." and keeps the account (`5b31f33`) |
| Serialize refresh | Already serialized: `refreshAccessToken` shares one in-flight `pendingRefresh` inside the serial queue, and a refresh is never auto-retried (`auth-service.ts`, existing tests) |
| Re-register push after login; unregister before switching | `2083a53`: on any account exit the device token is deleted and awaited **before** the next account's `enablePush`. Registration runs on every sign-in |
| Clear account caches on sign-out | `2083a53`: generation-checked offline cache, scoped clear on switch. `ee4d00a`: Quick List per account |
| Same complete receipt and key on retries | `f2a2cf9` (see above) |
| OCR line parser against the audit example | Re-checked: `REMI QA MARKET / APPLE 12.00 / MILK 25.00 / TOMATO 15.00 / BREAD 10.00 / TOTAL 62.00` parses to 4 priced items summing to 62.00 (`test-receipt-parser.cjs`, passing). "Milk unmatched" in the audit is a catalogue-match result, not a parser result |
| Four missing ingredient manifest paths | Decision: **retire, don't restore.** The images were removed in `14308f2` when catalogue photography replaced them, and no screen references them. Recorded in `docs/ingredient-image-manifest.json` (`10d2846`) |
| CI needs | No workflow change needed. The CI `mobile` job's `pnpm install --frozen-lockfile` honours the new `pnpm.overrides` (recorded in the lockfile). New tests are picked up by `node --test scripts/test-*.cjs` |
| Repeat the deletion document check at the final SHA | `test-auth.cjs` validates both documents on every run; see the final SHA in `MOBILE_MASTER_REPORT.md` |
| Workflow overlap | None. This branch changes only `mobile-app/**`, `docs/phase0/mobile/**` and `docs/ingredient-image-manifest.json` |

## Required backend corrections (reported to Codex)

Tracked in `API_DEPENDENCIES_AND_BLOCKERS.md`. Summary:

1. Food catalogue type has no storage hint (`Food` exposes `category` but no suggested location). The mobile now asks `matchReceiptItems`, which already computes one from shelf-life data and category. A direct `Food.suggestedStorage` field would avoid the extra request (optional, not blocking).
2. A mobile device-revoke operation is still absent (registry R083). With Codex's 0048 trigger, revocation follows session revocation, so the mobile does not need one if 0048 ships.

## Blocked verification scenarios

- Everything requiring a physical Android device (A–L in the native acceptance plan) until a device is attached.
- Google deletion end-to-end: needs Codex's server (with migrations 0046–0051) running on a disposable database **and** a registered-package build (`com.remi.cookbook.v4`) on a separate authorized device/profile with a dedicated QA Google identity. A QA package with a different application ID cannot prove registered-package OAuth.

## Native test requirements

See `ANDROID_STABILITY_REPORT.md` for the lifecycle matrix (cold/warm launch, recreation, process death, camera/gallery/Google returns, deep links) and the `ReactActivityOwner` mitigation tests.

## Integration dependencies

- Codex owns the combined integration branch. This track does not merge either branch into `main` and does not touch PR 40.
- Integration needs Codex's schema (with `beginGoogleDeletion`) so the deletion contract test validates against the real schema rather than the published delta.
- After Codex builds the integration candidate, this track repeats native acceptance against that exact commit when instructed.
