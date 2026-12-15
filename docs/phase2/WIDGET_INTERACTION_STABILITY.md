# Widget interaction stability

See [final closure](FINAL_CLOSURE.md) for the current build, emulator evidence and remaining Samsung checks. The report below describes the earlier Samsung baseline.

## Reproduction

On bf48d7c, Tiles.kt read a single pending flag for all providers and passed it as retry. Bento selected its idle resource even with a valid card. Each encrypted write rotated the only revision. Unrelated actions would become invalid without rebuilding every instance.

[Original Samsung capture](screens/before.mp4) shows the Water pending message on three different cards. With the QA loopback delaying a drink request by six seconds the isolated database had 30 water records before, 30 during, 31 after. Counts here are synthetic QA totals. Other trial windows included independent changes on this phone. Each measurement uses its own baseline.

## Implementation

The private encrypted document still uses one compare-and-set revision. A separate random binding token for each type survives unrelated saves. Comparison includes the account generation, owner, home, day, locale, zone, privacy, appearance, authorized card and that type’s local operation. Ordinary writes skip unchanged providers. Host update and resize callbacks restrict rendering to requested instances. A visible change uses a complete RemoteViews update with the same populated layout ID. This rebinds immutable click targets together with content and avoids carrying a stale action through a partial update.

An accepted command records the source widget ID, type, slot, account generation, owner, household, target or dose, time, day and one idempotency key. Only one operation can be pending. The initial tap rotates the affected type’s token. Replaying it fails the token check. Executing controls bind a dedicated retry slot which is inert until a recoverable result. A different write during an active operation gets a busy message and must be tapped again after the first operation finishes. It is never enqueued as an unrequested second event.

The display shows the confirmed dose or checkbox until a new snapshot arrives. Saving, undo, waiting, ambiguous and terminal information belongs to the dose pill or the affected row. Confirmed results restore normal controls. Terminal failures have no retry binding. Recoverable failures retain the original command. Losing the reply or the next read after a commit preserves the same request for reconciliation. Account and home changes, authorization failures and privacy withdrawal clear protected state. A failed refresh does not advance the one-hour freshness deadline.

The headless task reuses the authenticated client. A direct drink skips the redundant full data fetch before mutation. Undo and shopping still inspect the current record before writing. One active JS update drains coalesced refresh requests. A pending native job is reused, an active job receives a follow-up flag and an interrupted write becomes eligible for reconciliation. The React task timeout is 45 seconds. There is no permanent service. QA logs contain phase durations and affected types only.

## Physical acceptance on the Samsung

Compare [before](screens/before.mp4), [after Water](screens/waterSlow.mp4) and [after Shopping](screens/shoppingSlow.mp4). These are cropped Android screen recordings from the same launcher bounds. The artificial six-second wait was applied to the mutation only, via a temporary local proxy between the QA port and the isolated API. There was no delay in the UI code. The device clock and PC clock differ. The recordings and widget values use disposable data. The high water totals came from repeated software tests.

| Experiment | Server rows or purchased items | Result |
|---|---|---|
| Water, delayed | 30 → 30 → 31 | 7.5 L stayed visible with Saving. End frame shows 7.75 L. Only Water rendered. |
| Undo | 31 → 30 | 414 ms to observed database change. [Confirmed undo](screens/undoStable3.png) |
| Shopping, delayed | 0 → 0 → 1 | Only the potato row showed Saving. Four left until confirmation, then three. |
| Uncheck | 1 → 0 | 368 ms to observed change. Only Shopping rendered. |
| Normal warm drink | 30 → 31 | 471 ms to observed change. No full app. |
| Cold process with lost reply | 31 → 32 | Background QA process killed and absence checked. Proxy discarded two successful HTTP replies. [Retry stayed local](screens/drop3.png). |
| Reconcile | 32 → 32 | Retry with same operation restored [8 L](screens/reconcile3.png). No second event. |
| Controlled rejection | 32 → 32 | Proxy returned a GraphQL error before forwarding. [Not saved](screens/reject3.png) appeared on Water only. No real production failure induced. |
| Disconnected API in Arabic | 32 → 32 → 33 | [Waiting](screens/offlineStable3.png) survived a cold start. [Retry](screens/arabicRetry3.png) retained Arabic and confirmed one event. |
| Two rapid input taps | 33 → 34 | One accepted command and one mutation. Separate completed trials accepted new actions. |
| Offline logout and account switch | A → signed out → B → signed out → A | ADB reverse removed during logout. [Signed out](screens/logout3.png). B showed [private widgets](screens/accountB3.png) on [both pages](screens/accountB2.png). [Online exit](screens/logoutB2.png). A required [fresh consent](screens/backToA.png). |

## Timing

Measured in milliseconds. Reception includes persistence and initial rendering. Dispatch is elapsed from original intent reception until the job starts, so these columns overlap. Runtime measures job start to React context availability. Auth includes the identity request. End-to-end time is calculated to native publication, not the next display frame. Polling the database includes ADB and Docker overhead. These are individual QA samples. See [timing log](durations.txt).

| Sample | Receive | Dispatch | Runtime | Auth | Source read | Mutation | Refresh | Initial / final render | End to end |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rapid tap pair, warm | 21 | 27 | 4 | 34 | — | 23 | 52 | 5 / 7 | 276 |
| Warm add, delayed | 20 | 27 | 4 | 42 | — | 6043 | 1136 | 5 / 7 | 7346 |
| Undo, warm | 21 | 27 | 3 | 46 | 64 | 24 | 533 | 6 / 8 | 834 |
| Check, delayed | 22 | 29 | 4 | 45 | 53 | 6031 | 502 | 4 / 5 | 6785 |
| Uncheck, warm | 15 | 23 | 6 | 33 | 59 | 21 | 340 | 3 / 4 | 551 |
| Cold, lost response | 33 | 40 | 729 | 119 | — | 56 | — | 8 / 5 | 2317 to Retry |
| Cold, disconnected | 37 | 48 | 750 | 62 | — | — | — | 11 / 6 | 2141 to waiting |

React context creation and JS task startup are distinct. In the lost-response trial roughly 1.27 seconds passed between context readiness and starting the measured identity work. The cold results measure recovery paths. A clean, connected cold success was not separately timed. The delayed warm trial spent most of its time at the proxy and the following data read. Full populated view updates took 3–11 ms in these sampled actions. Earlier, Samsung stopped a job and dispatch of a subsequent attempt was observed at 19,853 ms. The launcher retained populated cards. There is no guaranteed maximum job latency.

## Scope limits

Rapid taps and retransmitted requests were observed. Exact Android PendingIntent injection, simultaneous physical instances and a controlled simultaneous foreground-app mutation were not independently exercised. The earlier server race test and code checks cover narrower cases. The controlled error was synthetic. ADB isolation does not disable the phone's entire network. The original app and database stayed outside this test.

The APK was built from 84f807ece3966584aff6f240fc3f024e2897233d on [draft PR 43](https://github.com/RemiProject/Remi/pull/43). [Backend CI](https://github.com/RemiProject/Remi/actions/runs/49635547194) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/49635547510) passed on that source commit. The evidence commit changes documentation only. The accompanying delivery message records its exact head and CI links.

Stable APK SHA-256 `6ca0226ac1200775df69128f20afea9f58aad0f6768d7b204e9b3ef664f40199`. Local results were 726 mobile tests including 21 focused tests, typechecking, lint and clean Expo prebuild plus embedded ARM64 assembly. The native diff checks in the Node suite inspect source invariants. The recordings, counts and native timing logs provide the execution evidence.
