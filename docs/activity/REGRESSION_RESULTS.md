# Regression evidence

| Check | Status | Evidence |
|---|---|---|
| Frozen dependency setup | PASSED | pnpm 10.34.8. Mobile tests need the backend GraphQL package. Installed missing backend dependencies and reran all tests. |
| Mobile | PASSED | Typecheck, Expo lint and 764 Node tests including the opt-in live test against isolated API. 0 failed, 0 skipped. This includes the activity tests and both gallery languages. |
| Backend | PASSED | Prisma generation, typecheck, lint and 516 tests in 57 files, 0 failed. Initial test expected 41 instead of 40.9 for 40.9475 g carbohydrate at one decimal. Corrected the test. |
| Database | PASSED | [CI](https://github.com/RemiProject/Remi/actions/runs/50302010115) runs against a disposable database. Profile staging copied 25 affected fields into temporary tables, updated 25, replayed 0 and rolled back. No live writes. |
| Android | PASSED | Clean generated project, Kotlin compile and embedded build with arm64-v8a and x86_64. The final incremental prebuild includes four read-only Health permissions. Six separate providers in the QA manifest. |
| Activity logic | PASSED | Observed vs missing days, distance conversion and estimate priority, optional goal parsing, corrections, missing active calories, manifest and layouts. Native privacy/interval checks in the JS suite inspect source contracts. They do not execute an Android permission flow. |
| Isolated Android 15 emulator | PASSED | Signed-in QA route, real system permission prompt, partial Steps grant, empty Health Connect store, 30-day missing history, opt-in launcher sharing, widget open, English and Arabic and two bound instances. Revoking Steps left the previous empty state on Home until reopening. Permission-required state followed. |
| Hardware and populated metrics | NOT TESTED | Owner chose emulator only. Walking, Samsung Health, wearable origin, measured steps, source overlap, supplied distance/active energy, background scheduling, physical resize and spoken TalkBack remain open. |
| Recovery on device | NOT TESTED | Full reboot, timezone or DST shift, delayed source edits, partial-provider failures, reauthorization after account switch and process death with populated data need device coverage. |
| Prior product features | PASSED for automated coverage only | Existing auth, notification, inventory, shopping, capture, recipes, planner, hydration, Nutrition and widget test suites retained. No new production Google sign-in, FCM, owner data mutation or five-widget Samsung regression. The missing Samsung alert from #49 remains unresolved. |

The Android integration uses the existing protected route rather than exposing local readings on a public URL. No fixture result is proof of real measurement.

## Combined candidate

All 1,384 shared step rows matched recipe name, order, instruction and duration in the protected database. A separate seven-field comparison matched all 707 stored nutrition profiles to the CSV. That confirms alignment to the current seed, including its unsupported zeros. No live profile edits were performed.

An intermediate package opened Home instead of Activity after process death. A direct Activity URL was not retained by the existing Android restored-task hook. The correction uses the same widget-open intent as the other providers, checks Activity ownership of the widget ID and validates the view slot before local routing. No household lookup is needed to open the protected screen. An additional regression rejects a mismatched token, unknown instance and invalid slot. The earlier package also refreshed the no-data screen while its QA API reverse mapping was removed. The mapping was restored. This is an isolated connectivity test, not a Wi-Fi or physical reboot test.

**PASSED on the routing fix.** The emulator retained two Activity bindings across the QA-only update. The installed base file matched the signed candidate hash. A warm tap opened Activity. For cold launch the prior screen was Widgets and the process was confirmed absent after backgrounding. The launcher tap opened Remi Activity and showed all three granted metrics without inventing activity. No walking measurements were available.
