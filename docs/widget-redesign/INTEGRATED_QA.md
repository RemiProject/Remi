# Integrated Signature widget QA

This extends [PR #46's visual comparison and measured text sizes](READABILITY.md). Those boards compare the handover APK with the corrected layouts. They are fixture renders. The [application gallery](../premium-ui/VISUAL_ACCEPTANCE.md) is a separate review of how those previews appear in Remi.

## Signed-in Samsung session

The owner authorized the existing **phasezero** installation only. An in-place, matching-signature update to the integrated 6450f00 APK preserved QA storage. A disposable identity signed in against the isolated service. The owner installed the missing Water widget through the gallery. Android then listed one pinned instance for each of the five providers. No original app, original widget, personal screen image or original database was used in these checks.

One UI reported 1080 × 2340 at 450 dpi. QA node bounds on the observed tall launcher positions were 690 × 798 physical pixels. These bounds measure the displayed containers. They do not measure actual glyph height or establish every host size. The owner confirmed that the manual resize and spoken labels were clear on this run.

| Check on 6450f00 | Observation |
|---|---|
| Water | Process absent before the tap, native log classified cold. 2 L → 2.25 L → 2 L. Eight previous disposable 250 ml entries retained. |
| Shopping | Checked tomato on the QA widget. Four needed → three → four on uncheck. All four returned to NEEDED on the server. |
| Kitchen | One expiring item and two low-stock items. Expiry opened the Tomato details with the expiry field. |
| Meals | Dinner featured, Breakfast and Lunch listed. Tapping Dinner opened the populated meal plan with three Oat Bowl meals. |
| Nutrition | 600 / 2,000 kcal, 30 / 100 g protein and 14 g fibre without a goal matched the API. A dashboard tap was attempted. The label probe did not establish the destination. |
| Accessibility | Owner reported clear spoken labels and resize. The QA node inspection separately found stale private root descriptions after enabling details, addressed below. |

## Timing

These are single samples in milliseconds from the QA UID's native event log. Confirmation is the time between the widget attempt and replacement of the pending action with confirmed state. It excludes any later launcher paint. Android reported cold or warm from the presence of a React context. Values are local USB-forwarded QA service results. Network and release performance may differ.

| Samsung operation | Runtime | Runtime startup | Mutation | Confirmation |
|---|---|---:|---:|---:|
| Water +250 ml | Cold |336|25|1,148|
| Water Undo | Warm |4|25|366|
| Shopping check | Warm |9|18|304|
| Shopping uncheck | Warm |3|29|363|

Eight earlier confirmations during owner interaction ranged from 312 to 356 ms. They were not used to classify the controlled cold sample. No evidence here warrants replacing the widget architecture.

## Multiple instances and interrupted response

On the signed-in Android 15 emulator with 6450f00, two Shopping widgets reflected the same change. The first check took 437 ms and the other copy restored the item in 416 ms. With the QA process absent, a loopback QA relay discarded one response after the server committed a 250 ml Water mutation. It compared the complete request digest on retry and confirmed the same returned row. Eight rows became nine. The other Water copy showed 2.25 L and Undo restored eight rows and 2 L. Cold confirmation with intentional loss took 3,181 ms. Warm Undo took 498 ms. The normal QA mapping was restored. The Samsung refreshed to 2 L when Remi QA returned to the foreground. These checks do not establish instant cross-device propagation.

## Privacy and follow-up

On One UI some Shopping, Kitchen and Meals containers still exposed “Details hidden” after their rows became visible. The prior renderer set that description only while hidden. Android can reapply updates without reinflating XML. The fix in 54cb82b assigns the localized root title every render and replaces it only for private mode. It changes no widget geometry, data paths or operation semantics. The test applies a private fixture and then the public fixture to the same inflated hierarchy in each language and theme.

On the corrected c3573f3 APK the Android snapshot harness passed 160 full-data cases at 420 dpi and 100% font, then 160 more at 480 dpi and 130% font. The test used eight dimensions, two languages, two themes and five widgets. The three privacy-sensitive families each ran the extra hide-and-restore assertions on the same inflated view, for 192 round trips across both runs. No measured line-height or ellipsis flags were found among 1,352 normal and 1,168 enlarged text measurements. This probe cannot exclude all parent crops or arbitrary long content. The emulator settings were restored.

The compiled JavaScript bundle has an identical SHA-256 across the first and corrected Samsung candidates. Only the native title reset and Android test source changed under mobile-app. The first Samsung measurements and owner feedback above were collected before this follow-up. Physical verification of every size and palette, Arabic on the corrected Samsung build, multiple instances on One UI, interrupted physical mutations and the final spoken title after a privacy cycle remain open. No owner widget was moved, resized or removed by automation.

The corrected APK was installed over QA on the Samsung. Verification confirmed the installed file hash, 4.0.0 (1) and five retained QA widget bindings. This update did not include another spoken review.

A separate signed-in check on the final emulator build verified an actual launcher transition. Turning off food details changed the Shopping container to “Shopping · Details hidden” and removed the tomato control. Re-enabling details restored “Shopping” and all four check actions. The details setting was left on as it started.
