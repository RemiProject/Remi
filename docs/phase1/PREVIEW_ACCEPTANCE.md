# Samsung notification previews · 15 December 2026

[Build bcfd3d2](ANDROID_BUILD.md) · SM-S948B · Android 17 · isolated Remi QA · r1live · real FCM HTTP v1. Owner-controlled lock settings remained unchanged. The native evidence column links only to cropped Android System UI captures. Tap destinations are separate app screenshots. The household screens contain disposable account addresses and were excluded.

## What appeared on the phone

All times are Cairo local. The backend generated the alerts from disposable source records and schedule changes in the isolated database using notification_expiry_generate and the ordinary worker. No Firebase console messages or local substitutes. All 15 displayed messages had one successful provider attempt. The 14 tapped events had a persisted read timestamp. One alert deliberately remained unread for the logout test.

| Time | Mode and event | Native evidence | Result |
|---|---|---|---|
| 20:27:50 | A · English private · low stock | [Threshold reached](screens/pvprivate.png) | [Whole milk](screens/pvprivatetap.png) with name and quantity omitted from the alert |
| 20:28:50 | A · English detailed · foreground | [Whole milk, 350 ml](screens/pvstock.png) | [Milk detail](screens/pvstocktap.png) · [matching inbox](screens/pvrealinbox.png) |
| 20:29:32 | A · English detailed · background | [Adana Kebab, dinner for two](screens/pvmeal.png) | [Dinner and 2 servings](screens/pvmealtap.png) · no confirmation submitted |
| 20:31:08 | A · English detailed · normally closed | [Tomato, recorded expiry in 2 days](screens/pvexpiry.png) | [December 17](screens/pvexpirytap.png) · swiped only QA from Recents, process absent and stopped=false before delivery |
| 20:31:39 | A · English detailed | [Water reminder](screens/pvwater.png) | [Hydration](screens/pvwatertap.png) · no water logged |
| 20:31:56 | A · English detailed | [1 item left to buy](screens/pvgroup.png) | [Weekend vegetables](screens/pvshoptap.png) · three carrots on one line |
| 20:33:36 | A · English detailed | [Member joined](screens/pvmember.png) | Household opened with the new member. No identity in the alert. |
| 20:34:44 | A · Arabic detailed | [Member left](screens/pvarmember.png) | Household opened with only the owner remaining. |
| 20:35:04 | A · Arabic detailed | [Estimated date in two days](screens/pvarexpiry.png) | [Potatoes](screens/pvarexpirytap.png) · explicitly estimated |
| 20:35:20 | A · Arabic detailed | [Milk, ٢٤٠ مل](screens/pvarstock.png) | [Milk detail](screens/pvarstocktap.png) |
| 20:35:40 | A · Arabic detailed | [Expanded dinner and stock alerts](screens/pvarpair.png) | [Dinner and two servings](screens/pvarmealtap.png) · catalogue recipe retains original spelling |
| 20:36:29 | A · Arabic detailed | [One item](screens/pvarshop.png) | [Correct shopping list](screens/pvarshoptap.png) |
| 20:37:04 | A · Arabic detailed | [Water stock, ٣٣٠ مل](screens/pvlock.png) | Left unread for lock and logout checks |
| 20:37:29 | A · Arabic detailed · delivered while locked | [Locked](screens/pvlock.png) · [unlocked](screens/pvunlocked.png) | [Hydration](screens/pvarwatertap.png) after owner unlock |
| 20:40:08 | C · English private | [Recorded expiry approaching](screens/pvcexpiry.png) | [Matching inbox](screens/pvcc.png) · [Apple detail](screens/pvcapple.png) |

## Privacy and delivery boundaries

[Default](screens/pvsettings.png) → [explicit opt-in](screens/pvenabled.png) → [new account default](screens/pvcprivate.png). Android reported keyguard showing during capture and absent after unlock. This Samsung allowed private content on its lock screen. Both captures show the same item and amount. Use private previews for category-only information. No independently redacted public version was observed. No claim about other lock settings, OS restrictions, force stop, iOS delivery or guaranteed receipt.

The owner unlocked the phone personally. After logout there were zero active devices for A and zero remaining QA notification records on the phone. A fresh low-stock event for A at 20:40:06 produced no push job. C signed in with a fresh registration, an empty visible inbox and private previews while A still had details enabled. C could neither fetch A’s milk notification nor mark its unread water-stock alert read. C’s own apple preview changed from private to detailed and back across two sessions, including an intervening schedule save. Both accounts finished in private mode. C remains signed into QA. Follow-up test schedules were disabled. The original package was untouched.

The English and Arabic device trials cover the six requested categories. Other categories use the same renderer and have automated coverage only for this change. No new event producers were added. [Earlier physical evidence](NATIVE_ACCEPTANCE.md) covers the previous builds and their limitations.
