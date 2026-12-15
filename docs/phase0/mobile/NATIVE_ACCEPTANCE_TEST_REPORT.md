# Native acceptance test report (mobile track)

## Status: BLOCKED (no device)

`adb devices -l` returned no devices on every check this session, at the start, mid-session and before the final report. The Android SDK on this machine has no emulator or system images. Third-party emulators (MuMu, MEmu) are installed but belong to the owner's environment and were not used without permission.

**No native acceptance scenario was executed in Phase 0 by this track.** No screenshots were captured and none are presented as evidence. Prior native evidence (Galaxy SM-S948B, Android 17, 14 December 2026) remains in `docs/ANDROID_DEVICE_QA.md`, `docs/RELEASE_READINESS.md` and `docs/ui-evidence/`. It predates every Phase 0 change and does not verify them.

## Evidence separation

| Kind | This session |
|---|---|
| Physical device | None |
| Emulator | None |
| Simulated (Node harnesses, Java unit test) | 698 tests: 697 pass, 0 fail, 1 skipped |
| Build | Review APK **not produced** (see `APK_BUILD_REPORT.md`) |

## Plan to execute when a device is available

**Identity rules.**

- Use a **QA application ID** (a separate package, so the owner's `com.remi.cookbook.v4` installation and data are untouched).
- Or use a separate authorized device or profile for registered-package Google checks.
- Point the backend at this track's isolated server on **3102** via `adb reverse tcp:3102 tcp:3102`, with a disposable database and synthetic identities only. Never use 3001, 3101 or 55481.

| Scenario | Phase 0 items to confirm | Data |
|---|---|---|
| A Account lifecycle | Register, verify, login, return, reset, profile, logout. **Delete with password (wrong, then right); delete Google-only (cancel, expired challenge, success)**; lost-response recheck by toggling the network during delete | Disposable accounts |
| B Kitchen | **Add form shows the 0 placeholder; storage suggestion (rice → pantry, milk → fridge, a frozen item → freezer); a chosen place is kept**; decimals, units, dates, edit, consume, discard, restart persistence | QA household |
| C Shopping | **Quick List per account: A adds, sign out, B sees an empty list**; shared list add, check, complete, duplicates, restart | Two QA accounts |
| D Barcode | **Unmatched package shows the prompt and the reason under the disabled confirm; confirm is reachable without scrolling past the label**; Egyptian products, unknown code, permission denied | Real packs |
| E Receipt | Camera and gallery; Arabic, English and mixed receipts; **network drop during Add → lines lock → retry resends → "already added"** | Sanitized receipts |
| F Recipes/cooking/planning | **Arabic steps for fish scoring, basbousa diamonds and toasting**; timers; Cooked it; planner week | QA catalogue |
| G Nutrition/hydration | Logging, corrections, hydration undo, empty days shown as not logged | QA account |
| H Household | Invite, join, permissions, leave; another household's data is not visible | Two QA accounts |
| I Offline/sync | Airplane mode on Kitchen, Plan and Shopping; reconnect; **sign out during a slow refresh, then confirm no cached file remains** (`run-as` on the QA package) | QA |
| J Support/notifications | Ticket, reply, attachment; push permission; **sign out → token deleted → new account registers without PUSH_TOKEN_IN_USE** | QA Firebase only if available |
| K Lifecycle | Matrix in `ANDROID_STABILITY_REPORT.md` | — |
| L Language/theme | Arabic RTL and English LTR × light and dark on the screens above; **speech fallback on a phone without Arabic speech** | — |

Logs: `adb logcat -b main -b crash` filtered to the app process. Strip emails, tokens and IDs before committing.
