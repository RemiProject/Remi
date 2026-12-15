# Regression results

See [final closure](FINAL_CLOSURE.md) for the current build, emulator evidence and remaining Samsung checks. The report below describes the earlier Samsung baseline.

| Check | Outcome |
|---|---|
| Backend units | 514 passed across 57 files |
| Isolated database suites | 96 passed across catalog, eating plans, email verification, hydration and password reset |
| Notification scheduling | Rollback SQL passed following required catalog seeding |
| Shopping concurrency | Two requests using a shared expected revision yielded one accepted update. The stale update was refused. |
| Mobile | 726 passed, 0 skipped. Included local API and GraphQL contract coverage. |
| Focused widget coverage | 21 passed. Snapshot, consent, language, date, desired state, auth invalidation, replay, ambiguous outcome, layout and native source invariants. |
| Static checks | Backend build, typecheck and lint passed. Mobile typecheck and lint passed. |
| Native | Clean Expo prebuild, provider and generated resource verification, embedded ARM64 build, package, signer and installed digest checks passed |
| Dependency audit | No known backend production vulnerability reported. Mobile audit exits nonzero with seven moderate findings. |
| FCM | Earlier Phase 2 disposable expiry alert delivered and opened the recorded tomato source. No production send. |

The APK was built from 84f807ece3966584aff6f240fc3f024e2897233d on [draft PR 43](https://github.com/RemiProject/Remi/pull/43). [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49635547194) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49635547510) passed on that source commit. The evidence commit changes documentation only. The accompanying delivery message records its exact head and CI links.

CI mobile uses its existing offline test setting. The local 726-test run used the isolated API. Native compilation and device acceptance ran locally. Unverified items remain listed in [native acceptance](NATIVE_ACCEPTANCE.md).
