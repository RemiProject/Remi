# Phase 2 · Remi Signature Widgets

[Widget corrections and unified product rehearsal](CORRECTIONS_AND_INTEGRATION.md) contains the latest test results and original-package gates.

See [final closure](FINAL_CLOSURE.md) for the current build, emulator evidence and remaining Samsung checks. The report below describes the earlier Samsung baseline.

**PARTIALLY COMPLETE**

The stable Android QA build fixes the observed global pending-state flicker. Start with the [before recording](screens/before.mp4), [Water under delay](screens/waterSlow.mp4), [Shopping under delay](screens/shoppingSlow.mp4) and [interaction report](WIDGET_INTERACTION_STABILITY.md). Visual acceptance remains with the owner. No merge or production deployment.

| Widget | Physical result |
|---|---|
| Water | Confirmed add, undo, rapid taps, interrupted response, retry, cold restart and offline recovery. Progress uses a real goal. |
| Shopping | Delayed check stayed on one row, uncheck restored it. Prior QA build opened the selected add input. |
| Kitchen | Distinct expiration and low-stock columns, recorded source and Add Food entry. Earlier QA tests reached actual food detail. |
| Meals | Three full recipe titles and matched imagery, Arabic destination confirmed in the Signature review. |
| Nutrition | Real daily figures with two goals, no fictitious fibre goal, privacy reset across accounts. |

[Design](SIGNATURE_WIDGETS_DESIGN.md) · [Register](WIDGET_FEATURE_REGISTER.md) · [Architecture](ARCHITECTURE.md) · [Action contracts](ACTION_CONTRACTS.md) · [Privacy](PRIVACY_AND_SECURITY.md) · [Refresh](SNAPSHOT_AND_REFRESH.md) · [Recovery](OFFLINE_AND_RECOVERY.md) · [Android build](ANDROID_BUILD.md) · [Physical evidence](NATIVE_ACCEPTANCE.md) · [Effort](UX_EFFORT_COMPARISON.md) · [Tests](TEST_RESULTS.md) · [Limitations](KNOWN_LIMITATIONS.md)

The APK was built from 84f807ece3966584aff6f240fc3f024e2897233d on [draft PR 43](https://github.com/RemiProject/Remi/pull/43). [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49635547194) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49635547510) passed on that source commit. The evidence commit changes documentation only. The accompanying delivery message records its exact head and CI links.

The protected installation, original database and earlier worktrees were excluded. No schema migration or paid service was introduced. [iOS](IOS_HANDOVER.md) remains disabled and unverified. Public release is blocked by earlier gates and pending widget review. [Phase 3](PHASE_3_HANDOVER.md) remains outside scope.
