# Samsung Activity

The first corrected QA install obtained the three read grants and the optional background grant. The owner reported a refresh error and an empty or stale widget. This was a real failed attempt even though permissions were granted.

Build 898a8a2 keeps today's local interval separate. Historical days use [Android calendar-period aggregation](https://developer.android.com/reference/android/health/connect/HealthConnectManager) keyed by returned local date. Maximum requests for 30 days fell from 90 to six, with separate short timeouts and a reachable retry control. Failure of one history metric is identified and need not discard today. The exact platform exception on the first device was unavailable. Source packages are shown only when supplied by the aggregate. No raw records were added or exported.

| Scenario | Result |
| --- | --- |
| Samsung grants, corrected refresh, Today, 7 days, 30 days | PASS, Android permission state plus owner retest |
| Activity widget matches app and resizes | PASS, owner observation |
| Exact cross-check against Samsung Health, Health Connect, source priority and walk delta | BLOCKED, owner confirmed ranges and widget consistency only |
| Partial grant, denial, revoke and regrant, midnight, zone change, multi-source and offline recovery | BLOCKED physically |
| Background refresh and reboot | BLOCKED physically. Refresh is opportunistic, guarded by grants, owner and visibility. Process death clears the in-memory day |
| Production APK | BLOCKED |

Steps are aggregates. Distance uses km, an optional stride-based estimate is marked, and active calories are independent of dietary goals. Missing days are excluded from means. No health values, chart images or private permissions history were uploaded.