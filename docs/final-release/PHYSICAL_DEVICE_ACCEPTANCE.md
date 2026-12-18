# Samsung evidence by build

| Check | Status | Evidence |
| --- | --- | --- |
| Original identity and preservation | PASS | SM-S948B, Android SDK 37, ARM64, 4.0.0 code 3. Installed hash matched preserved canonical artifact at inspection |
| Disposable QA | PASS | Separate package com.remi.cookbook.v4.phasezero code 1, initial signed-in QA build and update independently hash verified |
| Original foreground delivery | FAIL | Same-second cancellation and owner report |
| QA foreground delivery and one warm tap | PASS | [Notification record](NOTIFICATION_DELIVERY_REPORT.md) |
| Background confirmation, removed from Recents, cold tap, lock, power and retry | BLOCKED | Owner skipped additional confirmation and closed-app run. Other cases incomplete |
| Corrected QA Activity, three ranges, display and resize | PASS | [Owner retest](PHYSICAL_ACTIVITY_ACCEPTANCE.md) |
| Samsung Health reconciliation, revocation, recovery, historical completeness, background | BLOCKED | No independent longitudinal comparison |
| All six QA launcher openings | BLOCKED for independent package verification | Owner reported success, only Activity binding independently observed |
| Current Wi-Fi service | PASS for host health and TLS | Physical QA used disposable loopback |
| Release cold/warm open, account, stored history, privacy and Google session | BLOCKED | Final candidate not installed |
| Cooking, browsing, filters, private recipes, shopping, meals, nutrition and scaling | BLOCKED for production session | Unit and database results reported separately |
| RTL, English, both appearances, large text, TalkBack, One UI extremes | BLOCKED | Full matrix incomplete |
| Disconnect, reconnect, restart, reboot, performance, battery, crash and ANR soak | BLOCKED | No uninterrupted production test |

QA SHA-256 for c359ec6 is `6716d2ba40d3da5dbe897acd81b33aa11ec8e08f06883f3a01aef3f22228ded2`. For 898a8a2 it is `fabc0a5f0ceb371affb69cdc5ba0c11ff4878faed812a2cd6fc8bec610462ff2`. The owner controlled consent and placement. No reinstall of the original package, logout, reset or downgrade was performed.