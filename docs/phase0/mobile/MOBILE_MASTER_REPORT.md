# Remi Phase 0: mobile, native and user experience track

**Status: PARTIALLY COMPLETE.** Every safely actionable code and test item is done. Physical-device acceptance did not happen because no device was attached during this session. This is a **mobile track candidate**, not an integrated release candidate. Overall Phase 0 completion depends on Codex's combined integration.

| Item | Value |
|---|---|
| Branch / worktree | `fix/phase0-mobile` in `D:\Remi-Phase0-Mobile` |
| Common baseline | `b497c412021f69dff0fb82b0ca1c107679de54fd` |
| Last code commit | `fba0c3f6472364fc7fa3cdf6101e856c1b2def8a` |
| Final branch SHA | The commit that adds this report (see the handover message); docs only after `fba0c3f` |
| Backend reference | Codex `fix/phase0-backend` at `255113e` (contract, migrations 0046–0051) |
| Merges | None. `main` and PR 40 untouched |

## What changed (15 commits: 14 code, 1 docs; mobile files only)

| Area | Fix | Commits |
|---|---|---|
| Account deletion | Google-only accounts can delete with fresh Google proof; localized errors; restart on expired, used or invalid proof; wrong linked account explained; session recheck after a lost response | `c6ff4dd`, `a1f713f`, `5b31f33` |
| Arabic content | 33 meaning-changing recipe translations corrected, with a guard test over all 1,384 steps and 400 descriptions | `34bc418` |
| Kitchen Add form | Quantity box no longer blank; storage suggested from server guidance instead of always the fridge | `1efd869`, `b989622` |
| Barcode review | Confirm reachable above the label; reason shown when disabled; mode switch always available | `d85eecf` |
| Privacy on shared phones | Push token released on any account exit; offline cache race closed; Quick List per account | `2083a53`, `ee4d00a` |
| Speech | Missing language or recognizer remembered; typing leads; on-device only | `25ccaba`, `37b17ac` |
| Receipts | Unconfirmed submission resent exactly with rows locked; refusal unlocks with a new key | `f2a2cf9` |
| Dependencies | Five in-major overrides: advisories 36 (1 critical, 12 high) → 8 moderate | `9b380fb` |
| Widget link | iOS rings widget pointed at the retired `remi-cookbook` scheme; now `remi-v4` (not device-verified) | `fba0c3f` |
| Docs | Four retired manifest images recorded | `10d2846` |

The issue register lists 18 entries (M-001 to M-018). 14 are fixed (M-018 is not device-verified), and M-013 (dependencies) is partly mitigated. M-012 (lifecycle) is a mitigation, not a root-cause fix. M-014 and M-015 are reported to Codex.

## Verification

| Check | Command (in `mobile-app`) | Result |
|---|---|---|
| Type check | `pnpm.cmd typecheck` | Clean |
| Lint | `pnpm.cmd lint` | Clean (0 errors, 0 warnings) |
| Unit, component, API-client, offline, Java lifecycle | `node --test scripts/test-*.cjs` (71 files, same as CI) | **698 tests: 697 pass, 0 fail, 1 skipped** (live-backend test gated by `REMY_TEST_API_URL`). Baseline was 673 (672 pass, 1 skipped) |
| Expo Go push guard | `node scripts/test-push-expo-go.mjs` | Pass |
| Advisories | `pnpm.cmd audit` | 8 moderate (was 36) |
| Native Android build | `scripts/build-embedded-android.ps1` | **Not produced**: Windows path-length limit in this worktree (see `APK_BUILD_REPORT.md`) |
| Physical device | — | **Not run (no device)** |

New or extended test files: `test-auth`, `test-arabic-catalog`, `test-backend-add-food`, `test-barcode-review`, `test-offline-cache`, `test-push-release`, `test-shopping`, `test-voice-lifecycle`, `test-receipt-retry`, `test-widget-link`. No test was deleted, weakened or skipped. Existing shopping tests were bound to one test account because the store now requires an account (documented in the test).

## Blockers and residual risks

1. **No review APK:** the native build fails on Windows path length from this worktree path; options in `APK_BUILD_REPORT.md`.
2. **No device:** native acceptance A–L, lifecycle matrix, performance measurements, TalkBack and screen sizes (`NATIVE_ACCEPTANCE_TEST_REPORT.md`).
3. **Google deletion end to end:** needs Codex's server and registered-package OAuth with a QA identity on an authorized installation.
4. **Lifecycle assertion:** mitigated, root cause unconfirmed.
5. **Backend follow-ups:** M-014 (revoked push rows block re-registration) and M-015 (optional storage hint).
6. **Remaining moderate advisories:** build and lint only, or not imported.

## Documents

`COORDINATION.md` · `MOBILE_ISSUE_REGISTER.csv` · `MOBILE_FEATURE_VERIFICATION.csv` (84 mobile-applicable registry rows) · `UI_FUNCTIONAL_REMEDIATION.md` · `ANDROID_STABILITY_REPORT.md` · `MOBILE_SECURITY_REPORT.md` · `MOBILE_DEPENDENCY_REPORT.md` · `LOCALIZATION_AND_ACCESSIBILITY_REPORT.md` · `MOBILE_PERFORMANCE_BASELINE.md` · `NATIVE_ACCEPTANCE_TEST_REPORT.md` · `API_DEPENDENCIES_AND_BLOCKERS.md` · `NOTIFICATIONS_HANDOVER.md` · `WIDGETS_HANDOVER.md` · `KNOWN_LIMITATIONS.md` · `APK_BUILD_REPORT.md`

## Integration handover

- Changed paths: `mobile-app/**`, `docs/phase0/mobile/**` and `docs/ingredient-image-manifest.json`. No overlap with `backend/**` or `.github/**`.
- Required backend migrations: none from mobile. Google deletion needs Codex's 0046–0051.
- After Codex builds the integration candidate, this track runs a second native acceptance pass on that exact commit when instructed.
