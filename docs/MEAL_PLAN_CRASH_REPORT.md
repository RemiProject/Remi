# Meal Plan incident and verification

14 December 2026 · Samsung SM-S948B · Android 17 · 1080 × 2340

## Symptom and diagnosis

On the previous embedded build, opening Meal Plan from More in Arabic dark mode displayed Home. Direct /plan also displayed Home. The planner alias at /feature?feature=planner rendered the planning screen in the same signed-in session. The Android process stayed at PID 17133. The scoped AndroidRuntime, ReactNativeJS and crash-buffer checks at reproduction did not show a matching fatal error. There was no render-error screen. This was a navigation failure in the observed run. A different intermittent failure cannot be excluded.

Expo Router had two routes for /plan. The root stack screen was the intended destination. The duplicate in (tabs) had no trigger among the five headless tabs. The explicit tab-qualified URL selected that invalid destination in the path inspection. The unqualified path could also select the correct stack in static parsing, so parsing alone did not prove which transition occurred on the device. Removing the hidden tab entry eliminated the collision. The same More action and direct link then reached the planner, with the alias and Eating Plans still separate. A route regression checks the single owner of /plan. No redirect or error-boundary fallback to Home was added.

## Native comparison

|Before|After|
|---|---|
|[Home after choosing Meal Plan](ui-evidence/galaxy/before-more-plan.png)|[Populated week](ui-evidence/galaxy/plan.png) and [empty week](ui-evidence/galaxy/empty.png)|
|[Shelf text at the rail](ui-evidence/galaxy/before-pantry.png)|[Readable shelf labels](ui-evidence/galaxy/pantry.png) and [expired food in QA](ui-evidence/galaxy/expired.png)|

[Save above the keyboard](ui-evidence/galaxy/keyboard.png) · [Arabic light snack and shopping controls](ui-evidence/galaxy/snack.png)

## Recovery and data handling

- Planner scope follows the authenticated identity and selected household. Date and recipe parameters reset the editor on a context change. An absent account has a sign-in prompt. Data errors offer retry.
- Weeks run Monday to Sunday. Civil-date tests cover leap years, DST, New Year and malformed dates. Incomplete records show a warning, and incomplete energy data suppresses the estimate. Empty plans keep four add actions.
- Existing planMeal now takes an optional plannedMealId. Edits update one row inside its existing household and plan transaction. Recipe visibility, valid dates, duplicate assignments and positive servings are checked. A failed replacement cannot remove the existing row. This API update requires deployment but no new database migration.
- Stock controls normalize to three decimal places, but the planner accepts two. A native test rejected 3.25 after normalization to 3.250. The fix strips insignificant trailing zeros before validation. Tests cover Arabic numerals and reject 0.001 and 1000.
- The shopping workflow uses actual recipe amounts, serving counts, stock and existing list rows. Repeating generation skips existing items.

## Device and isolated integration evidence

The pre-fix capture is in before/meal-from-more.png and before/plan-deep.png. Compare with real-readonly/plan.png and en-dark/from-more.png. The tester’s account was read-only. On the first isolated navigation attempt there was an ambiguous Home capture followed by unsolicited transitions to More and Recipes. Subsequent controlled entries showed the planner. After the registered upgrade, two observed entries through More, a direct link and resume all stayed on the planner. A repeatable new sequence would warrant further investigation.

The QA package used a separate application ID, private storage and a USB tunnel to the disposable API. The mobile services created 28 assignments covering seven dates and four periods with five serving values. Tests edited the servings, replaced a recipe, removed it, added it again and generated five distinct shopping lines. A fresh login reloaded all 28 assignments and five shopping lines. A second generation added zero lines. Integration tests also rejected foreign household access, invalid dates and out-of-range changes.

On the Galaxy the English dark editor showed the numeric keyboard and Save together. A save changed 3.25 to 4.25, replacement changed Tomato salad to Oat porridge, and confirmed removal left three slots occupied. Adding breakfast again with three servings restored the fourth slot. A force-stop and launch retained the new value. See en-dark/keyboard, edited, replaced, remove-confirm, removed, created and persisted PNGs. The shopping action correctly reported no missing items after service generation. In a second independent QA household the Arabic action generated a new five-row list directly on the Galaxy. Force-stopping and reopening the app retained those rows. See en-dark/generated-repeat.png.

Disconnecting only the disposable backend tunnel on a cold launch showed a retry state for an uncached week and the offline banner over the cached Kitchen. Restoring the tunnel and relaunching returned the populated plan. The earlier warm disconnect was inconclusive because an established connection could remain open. The device evidence matrix distinguishes the QA runs, earlier registered-package checks and untested paths.
