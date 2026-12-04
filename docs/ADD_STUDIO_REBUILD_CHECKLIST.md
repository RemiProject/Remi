# Add Studio rebuild checklist

This is the delivery checklist for the mounted Expo Router experience opened by the pink central add control. It is deliberately route-based: a presentation component is not marked complete until the mounted route, its states, and its real backend interaction have been audited.

## Entry and Kitchen

- Barcode product review now groups product identity and provider attribution and adds quantity steppers before the existing destination actions. The barcode API supplies no image URL, so the screen uses barcode artwork. Shopping and Recipe have illustrated action rows, and Shopping links directly to the household list. Saved Quick List entries now have individual purchased-state surfaces. Native and nested route visual audits remain open.

- Following `a19b8c3`: receipt and purchase item rows have illustrated matching cues and editable quantity steppers. Barcode manual mode hides the live camera until the user switches back. Imported recipe review displays an uncropped image, source attribution, and all instructions. Quick List has a compact private editor with draft count and green Save. Resume with barcode product-review composition, saved Quick List rows, Shopping/Recipe hub tabs, nested route audit and isolated shopping quantity integration tests. Rendered verification remains pending.

- Receipt and purchase review now identify the capture mode, show the ready count above the editable rows, and keep confirmation below them. Continue with a full review-row composition and rendered verification, then barcode, imported recipe review, and Quick List. Bloom was restarted and readiness returned OK on port 3001. Isolated authenticated shopping mutation verification remains open.

- Strict UI rebuild continuation: the mounted `/receipt` capture uses a shorter illustrated layout with a dedicated purchase mode and editable speech transcript before parsing. `/import-recipe` now has a compact link composer with Paste and explicit Read. Next: receipt and purchase review/confirmation layouts, imported recipe review, full Add Ingredient and Connected Shopping compositions, followed by barcode review, hub tabs and Quick List. Native verification is pending for both updated entry screens.

- [ ] `/quick-add` — Add Food hub: safe header, Kitchen / Shopping / Recipe tabs, illustrated actions, RTL and dark mode.
- [x] `/add-ingredient` — backend ingredient entry mounted route; keep real catalogue and inventory writes while replacing the legacy stacked composition.
- [ ] `/add-ingredient` — empty, loading, search results, selected food, unit, storage, dates, keyboard and save-success states visually inspected.
- [ ] `/receipt` — capture, gallery, image preview, OCR processing, text/voice fallback, review, matching, edit, errors and confirmation.
- [ ] `/scan` — camera permission, viewport/frame, manual code, lookup, result, destination choice, unknown-product recovery and confirmation.
- [ ] `/receipt` voice/text purchase path — recording availability, editable transcript, parsed review, item editing and confirmation.

## Shopping

- Isolated authenticated GraphQL verification passed for quantity persistence, foreign-household rejection, zero and excess precision rejection, and status-only updates. The same disposable database run passed all six hydration scenarios (7/7 total).

- Shopping now shows the illustrated green summary, yellow finish action, and a quantity-edit mode in the mounted item editor. Quantity edits use the existing household-scoped mutation with positive decimal validation and no schema migration. Backend build/typecheck, all 304 backend unit tests, and mobile typecheck/lint/navigation passed. Live quantity-edit verification still requires the updated backend process. Continue with rendered shopping checks and the full receipt/purchase review composition. The current review now shows the ready count and consolidates confirmation below the editable items.

- Latest implementation: the mounted ingredient screen now uses a catalogue search bar, selected-food preview, inline quantity/unit controls, dedicated storage art, expandable date controls and a green Save action. Connected Shopping puts live progress first and opens its catalogue add flow in a dedicated modal. Continue with shopping rows, filters and finish action. The existing shopping update API supports status changes only, so quantity editing remains a separate functional gap. Next in route order: receipt review and confirmation. Visual verification is pending.

- [ ] `/feature?feature=shopping` — real connected shopping list: summary, search, filters, item states, compact composer, edit/remove and meal-plan actions.
- [ ] `/quick-shopping` — device-only list: editor, validation, saved rows, removal, empty/error/success states.

## Recipes

- [ ] `/import-recipe` — link entry, paste, loading, invalid URL/error, import preview, ingredient links, instructions, save and duplicate state.
- [ ] `/recipes/[id]` — imported recipe review destination and recovery navigation.

## Nutrition logging

- [ ] `/quick-log` — meal chooser bottom sheet and all destination actions.
- [ ] `/food-entry` — food search, selection and serving flow.
- [ ] `/food/manual` — manual food form, validation and confirmation.
- [ ] `/food-diary` — edit/delete surfaces reachable after logging.
- [ ] `/scan?for=log` — barcode-to-food-log result path.

## Cross-cutting verification

### Release QA for the approved design

- Design baseline: `f6a6545`. Visual changes are frozen.
- Passed: mobile typecheck, lint, all eight mobile verification scripts, backend typecheck, 304 backend unit tests, and 58 isolated integration cases across hydration/shopping, email verification, and password reset.
- Authenticated shopping coverage verifies quantity persistence, validation, household isolation, and status-only compatibility. Hydration coverage verifies actual persistence, timezone aggregation, ownership, preferences, undo and retry behavior.
- LAN Android bundle responded HTTP 200 on Metro 8083. Bloom readiness returned OK on 3001. PostgreSQL reported healthy.
- Release acceptance still needs a device session for camera/OCR, barcode, recipe import, inventory and diary journeys, hydration bottle animation, keyboard and safe areas, and English/Arabic in light/dark themes. Unit, API and bundle checks are not device acceptance.

- Meal review now estimates nutrients for the selected portion using catalogue density or piece weight and the backend's kitchen measure constants. Missing nutrition is disclosed, and portions without a supported conversion prompt the user to edit their choices. Next in Batch A: Food Diary editor composition, logging-screen visual audit, and authenticated persistence and gamification verification.

### Nutrition continuation

- Food Entry and Manual Log use authenticated `logMeal` with origin `UNKNOWN` via the consumption screen introduced in `217349b`. Quick Log now forwards its meal and optional date. The consumption screen initializes its date field in device-local time and retains the same request key for an unchanged retry.
- Food Entry and Manual Log now have a pre-write review with actual catalogue values per 100 g and a missing-data state. The Food Diary forwards its selected date through Quick Log. Resume Batch A with serving-specific conversions, the Food Diary editor, and authenticated persistence and gamification verification. Then continue with the receipt, voice/text and barcode routes above.

- [x] Hydration timezone aggregation and user-scoped writes (`77db36b`).
- [ ] Hydration UI sequence: target/no target; add, undo, edit, delete and restart, with visible bottle levels.
- [ ] Android/iOS safe-area audit across every route above.
- [ ] English, Arabic/RTL, light and dark-mode audit across every route above.
- [ ] Rendered screenshots captured from an available preview; physical Android marked separately if unavailable.
- [ ] Full applicable regression suite and Expo bundle verification.
