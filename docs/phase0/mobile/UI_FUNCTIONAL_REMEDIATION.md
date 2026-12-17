# UI and functional remediation (mobile track)

Scope: defects in existing screens, fixed in Remi's current visual language. No redesign, no new design system, no new mandatory steps. Every fix has a regression test that runs in `node --test scripts/test-*.cjs`. Native screenshots of the fixed states are **not** available yet (no device attached this session); see `NATIVE_ACCEPTANCE_TEST_REPORT.md`.

| Issue | Screen | Before | After | Commit | Test |
|---|---|---|---|---|---|
| M-004 | Add an ingredient (`backend-add-food-screen.tsx`) | Empty quantity box between − and + (audit capture `ui/after/ar-dark-320/add-ingredient.png`) | `0` placeholder in the theme's placeholder colour. No value is invented: saving with an empty quantity still shows the existing validation message | `1efd869` | `test-backend-add-food.cjs` |
| M-005 | Add an ingredient | Fridge preselected for every food | After a food is picked, storage follows the server's existing guidance (shelf-life data first, then food category) from `matchReceiptItems` for that exact food. It is labelled as a suggestion and never overrides a place the person chose or arrived from (for example a Kitchen pantry). Offline or no guidance keeps the old default | `1efd869` | `test-backend-add-food.cjs` (3 new) |
| M-006 | Barcode product review (`scan-screen.tsx`) | Correct brand, empty food match, disabled confirm below a long nutrition label, no reason given | Order is product identity → food match, amount, actions → nutrition label. "Package found. Choose which food it is below" appears next to the product. A disabled confirm button shows the exact reason (choose a food, or an amount above 0 with ≤ 3 decimals). The − and + steppers have spoken labels | `d85eecf` | `test-barcode-review.cjs` |
| M-007 | Barcode product review | Kitchen/Log switch disabled until a match existed | The switch only waits for an in-flight save | `d85eecf` | `test-barcode-review.cjs` |
| M-002 | Delete account | Failure showed an internal key such as `deletePassword` | Localized sentence in English or Arabic, a polite live region, and the password field cleared | `c6ff4dd` | `test-auth.cjs` |
| M-001 | Delete account | Disabled for Google-only accounts | Enabled. Confirmation goes through Google with a fresh deletion challenge. Cancel, expired challenge and an older server each have their own message | `c6ff4dd` | `test-auth.cjs` |
| M-011 | Voice input (`voice-input.tsx`) | Large microphone offered again after the phone had already shown the language was missing | Compact note and a small "Try speech again" text action. The caller's typing field becomes the obvious path | `25ccaba`, `37b17ac` | `test-voice-lifecycle.cjs` |

## Reviewed without change

- **Icon-only controls.** A static scan of every `Pressable` whose children are only an icon, SVG or image found no unlabelled control. The one hit, the consent checkbox, carries its text through `children`.
- **Nutrition empty days.** `nutrition-dashboard.ts` and `bloom-progress-screen.tsx` already treat days without meals as "not logged" and average over logged days only. Missing days are not shown as zero intake.
- **Meal Plan routing.** A single owner of `/plan` is already enforced by the earlier route regression (`MEAL_PLAN_CRASH_REPORT.md`).

## Not verified in this session

Keyboard obstruction, safe areas, clipping, 200 % text and screen-size checks all need a device or emulator run. Nothing here claims those were checked.
