# Remi v4 design audit and prototype brief

21 November 2026. Review method: native Assessment A, source inspection and a live signed-out simulator capture. This is not a complete authenticated usability study. No task-frequency analytics were supplied. Priority assumes recurring tasks are deciding dinner, maintaining ingredients, shopping and logging food.

## Outcome

Keep Remi’s identity. Change the order of work. Recommend Today-first: the next meal, food needing attention and shopping access. Put complete recipe discovery in Cook, bring Plan out of More, and make every add flow explicit about its destination. Compare Kitchen-first for waste-focused households and Cook-first for inspiration-focused users before choosing a permanent default.

The user is a household member returning around shopping or mealtime. The screen must say what food is available, what needs attention and what to do next. A successful task ends in a confirmed inventory addition, an actionable shopping list, a planned meal, a completed cooking step or a reviewed personal food log.

## Evidence and limits

- Source: `/Users/macbook/Projects/Remi-v3-ui`, including its uncommitted working state. The separate v4 snapshot lives at `/Users/macbook/Projects/Remi-v4-design`.
- Live: installed Remi 3.0.0, iPhone 18 Pro simulator, Arabic, light theme, signed out. Captured in `baseline-native.png`. Installed binary freshness against every uncommitted file is unverified.
- Archived native screenshots: `Design/version-3-sip-happy/screenshots`. Useful historical reference only. Current Kitchen/Nutrition source contains newer pixel scenes, so old captures are not evidence of their current appearance.
- Source reviewed: tab layout; Home; More; Quick Add; Kitchen; Nutrition; barcode scan; recipe detail routing; connected planner and shopping; product/design documents; roadmap.
- Strengths: distinctive approved palette and mascot; bilingual architecture; reusable controls; working foundations for household inventory, intake review, recipes, cooking and nutrition; explicit partial-data handling.
- No signed-in live session, production data mutation, backend privacy audit, camera/microphone trial, real-device accessibility run or animation performance measurement.
- No automated native accessibility score is claimed. Web detector results cannot certify a React Native application. Heuristic scores below are provisional reviewer judgments, not measurements or conversion evidence.

## Provisional heuristic assessment

Scale: 0 absent, 1 serious weakness, 2 mixed, 3 good foundations, 4 strong evidence. Scores are based on reviewed source and limited visual evidence.

| Heuristic | Score | Reason |
|---|---:|---|
| Visibility of status | 2 | Several local loaders; cross-section refresh and scope need review. |
| Match to user language | 3 | Food/meal vocabulary and Arabic support; date entry and local/shared distinction add friction. |
| User control and freedom | 2 | Back and cancellation exist; recovery for removal needs inspection. |
| Consistency | 2 | Sip Happy documentation and pixel scenes diverge. |
| Error prevention | 3 | Review stages and validation exist; destination ambiguity remains. |
| Recognition over recall | 2 | Important destinations live under More. |
| Efficiency | 2 | Multiple input methods; selection and filter complexity add effort. |
| Focus and hierarchy | 2 | Home supports several competing jobs. |
| Error recovery | 2 | Retry paths exist; end-to-end failure experience unverified. |
| Help and guidance | 2 | Contextual copy exists; task-anchored tips remain proposals. |

Cognitive load: Quick Add offers six heterogeneous actions; Home combines multiple filter systems; More groups twelve destinations. These are decision points to simplify, not proof that a universal option limit applies. Emotional valley: first-run account gate before visible value. Strongest ending: current cook completion and retained progress; keep it calm and useful.

## Prioritized improvements

Each item records evidence, consequence, change, tradeoff and an observable acceptance check. “Confirmed” means code or the stated live state supports the structural observation. Other consequences remain hypotheses for user validation.

### P1 · Put everyday destinations where users can see them

**Visible problem/evidence:** Confirmed in current tab layout: Home, Kitchen, Nutrition, More, plus Quick Add. Meal plan and Shopping live in More.

**User consequence:** Planning and shopping require remembering a hidden route.

**Specific change:** Test Today / Kitchen / Cook / Plan / Nutrition; expose Shopping on Today and Plan, and household settings in the header.

**Tradeoff:** Five tabs reduce space; Shopping still needs one intermediate tap. Compare an alternate tab set with Shopping replacing Nutrition for low nutrition use.

**Observable check:** Ask people to open tonight’s plan and shopping list without guidance; record wrong first taps.

### P1 · Give Home one clear job

**Visible problem/evidence:** Home loads recipes, expiry items, upcoming meals and shopping-related recipes; categories and filters compete before upcoming meals.

**User consequence:** A returning cook must scan discovery content before the next planned action.

**Specific change:** Show tonight’s planned meal first when one exists; otherwise show one inventory-based suggestion. Keep Use first compact and provide direct Shopping access.

**Tradeoff:** Less discovery on Home. Put complete browsing in Cook.

**Observable check:** With a planned dinner, identify meal and start cooking without scrolling through the catalogue.

### P1 · Choose the destination before the input method

**Visible problem/evidence:** Quick Add groups receipt, barcode, voice, a needed item, a local quick list and recipe import. Voice routes to the receipt screen.

**User consequence:** Bought groceries, needed groceries and eaten food have different consequences but share entry points.

**Specific change:** Choose Kitchen, Food log or Shopping first. Then type, speak or scan using shared review. Name the destination in the final button.

**Tradeoff:** One extra choice for global entry; contextual entry should preselect its destination.

**Observable check:** Scan the same product from Kitchen and Nutrition; confirm destination is explicit before saving.

### P1 · Separate local lists from shared shopping

**Visible problem/evidence:** Quick Add explicitly describes quick lists as saved on this device; another action adds to household shopping.

**User consequence:** People may expect another household member to see a local list.

**Specific change:** Prefer shared shopping when signed in. Keep local drafts clearly labeled and offer explicit import with duplicate review.

**Tradeoff:** Import adds a reconciliation step. Never silently merge lists.

**Observable check:** Create a local draft then sign in; confirm its scope and review route are visible.

### P1 · Make recognition review consistent

**Visible problem/evidence:** Receipt review, voice and barcode already exist in code, while roadmap-v4 describes some as unbuilt.

**User consequence:** Inconsistent status documents obscure which flows need design fixes versus development.

**Specific change:** Use one review language: recognized name, editable quantity/unit, confidence or unmatched state, destination, date and final action. Update roadmap against code.

**Tradeoff:** Shared presentation must retain barcode-specific label facts and receipt batch editing.

**Observable check:** Unknown barcode, uncertain speech and unmatched receipt each retain original input and provide manual correction.

### P1 · Clarify expiry meaning

**Visible problem/evidence:** Kitchen has estimated dates, unknown dates and Use first; Home warns users to check food before use.

**User consequence:** A date badge can be mistaken for a safety guarantee.

**Specific change:** Keep estimated, best-before, use-by and unknown visibly distinct. Use first is prioritization, not proof of safety. Preserve source dates.

**Tradeoff:** More labels create density; show concise status in rows and detail on tap.

**Observable check:** Users can tell an estimate from a package date; unknown is never presented as fresh.

### P1 · Reduce signed-out dead space

**Visible problem/evidence:** Observed live iPhone simulator in Arabic: large hero, large sign-in card and extensive unused space; no useful food content visible.

**User consequence:** First visit explains account creation before showing product value.

**Specific change:** Shrink the sign-in block. Offer clearly labeled sample recipe exploration or a compact explanation of value plus one primary account action.

**Tradeoff:** Guest browsing is a product proposal and may require permission/data changes. Do not imply household storage works without authentication.

**Observable check:** New user can explain what Remi does after five seconds and distinguish demo content from saved content.

### P1 · Protect private versus household scope

**Visible problem/evidence:** Household inventory/planning and personal Nutrition appear in one product. Current backend privacy was not audited.

**User consequence:** Users may assume nutrition, allergies or weight are shared, or assume shared food is private.

**Specific change:** Display active household on shared screens. Show personal scope on Nutrition. Specify invitation permissions before acceptance.

**Tradeoff:** Requires backend authorization verification; copy alone cannot establish privacy.

**Observable check:** Two test accounts verify actual isolation before scope labels ship.

### P1 · Make cooking comfortable with occupied hands

**Visible problem/evidence:** Existing full-screen cook mode has large steps, ingredients, timers and keep-awake.

**User consequence:** Accidental gestures or an unclear completion action can interrupt cooking.

**Specific change:** Keep large labeled Previous/Next controls, persistent step count and timer access. Ingredients should return to the same step. Preserve safety instructions verbatim.

**Tradeoff:** Less room for decorative mascot and achievements.

**Observable check:** Resume a step with a timer running; check screen reader, interruption and back behavior on hardware.

### P1 · Verify text scaling and Arabic before polishing

**Visible problem/evidence:** Current app supports Arabic; live baseline confirms RTL. Many screens use dense tabs, pills and fixed visual scenes.

**User consequence:** Long translations or large text may clip controls and hide state. This is a risk, not a measured defect.

**Specific change:** Use content-sized controls, wrapping headings, directional icons and locale numbers. Test 200% text plus Arabic on compact devices.

**Tradeoff:** Rows become taller and fewer items fit. Prefer readable content over fixed scene geometry.

**Observable check:** Run every core journey at large text, RTL and dark theme with no clipped essential labels.

### P2 · Reconcile pixel scenes with Sip Happy

**Visible problem/evidence:** Current Kitchen and Nutrition import pixel scene components. DESIGN.md still describes photo cards and smooth rings.

**User consequence:** Product may feel like two apps; older screenshots no longer describe these screens.

**Specific change:** Keep pixel kitchen as a purposeful optional room view; use the same brand tokens and readable text for inventory and nutrition controls. Test list-first against scene-first.

**Tradeoff:** Scene fans may prefer the existing view. Do not remove it without feedback.

**Observable check:** Identify storage, expiry and food-log action in both modes, with equivalent access.

### P2 · Avoid three overlapping recipe filter systems

**Visible problem/evidence:** Home has categories, For you/quick/yours, sort, quick filters and search.

**User consequence:** People cannot tell which controls combine or why a result vanished.

**Specific change:** Use one search and a small intent row: From my kitchen, Quick, Saved. Put other categories in one filter sheet with active count and Clear.

**Tradeoff:** Advanced discovery gets another tap.

**Observable check:** Apply two filters; current scope and reset remain obvious with zero results.

### P2 · State why a recipe matches

**Visible problem/evidence:** Recipe suggestions depend on kitchen contents; real catalogue and illustration assets already exist.

**User consequence:** “For you” gives no actionable reason to trust a choice.

**Specific change:** Show “uses your spinach”, preparation time and ingredient shortfall only when supported by current data.

**Tradeoff:** Matching must account for quantity, substitutions and stale inventory.

**Observable check:** Show a recipe with insufficient quantity; do not claim all ingredients are available.

### P2 · Keep one clear recipe action

**Visible problem/evidence:** Recipe details contain servings, ingredients, nutrition and cooking/planning tasks.

**User consequence:** Equal visual weight makes the next action uncertain.

**Specific change:** Start cooking is primary; Plan and Save are secondary. Put serving adjustment near ingredients and expose missing-ingredient review.

**Tradeoff:** Sticky action must leave room for safe areas and long text.

**Observable check:** Change servings and confirm quantities update consistently before adding a shopping shortfall.

### P2 · Replace typed planning dates with date choice

**Visible problem/evidence:** Connected planner contains a YYYY-MM-DD form field and meal-period chips.

**User consequence:** People must translate a calendar decision into a machine format.

**Specific change:** Use week strip plus date picker. Keep chosen date and meal type next to recipe selection.

**Tradeoff:** Date picker requires platform-specific behavior checks.

**Observable check:** Choose a date next month without typing a format or losing the selected recipe.

### P2 · Offer recovery for removing a planned meal

**Visible problem/evidence:** Planner renders a Remove action beneath each meal.

**User consequence:** A casual tap can remove intended dinner and break shopping expectations.

**Specific change:** Use a lower-emphasis menu action and short Undo when backend permits restoration. Explain whether shopping items change.

**Tradeoff:** Undo must preserve meal ID semantics and handle concurrent household edits.

**Observable check:** Remove then undo; verify portions, date and shopping relationship remain correct.

### P2 · Shop with fewer competing controls

**Visible problem/evidence:** Shopping has needed/all, list/aisle, search, editing and week-to-list operations.

**User consequence:** During shopping, management controls compete with checking items.

**Specific change:** Default to needed items grouped by aisle; keep checkboxes large, count visible and purchased review explicit. Management moves into a labeled menu.

**Tradeoff:** Some users prefer original list order. Retain a simple view switch.

**Observable check:** Check items with one hand; unchecked essentials stay easy to find.

### P2 · Keep purchased and stored food separate

**Visible problem/evidence:** Shopping and inventory are connected but have different facts.

**User consequence:** Checking groceries can imply exact quantity and storage without review.

**Specific change:** Make “Review bought items” explicit; confirm quantity, unit and storage before adding stock.

**Tradeoff:** A review step adds effort after shopping. Permit batch defaults with visible exceptions.

**Observable check:** Bought quantities differing from planned quantities do not silently become stock.

### P2 · Make Nutrition useful before playful

**Visible problem/evidence:** Current Nutrition includes Today, trends, awards, rings, quests, levels and retro presentation.

**User consequence:** New users may see game mechanics before understanding logging or targets.

**Specific change:** Promote Log food and today’s actual log. Keep trends and awards secondary; make game presentation optional.

**Tradeoff:** Less immediate game engagement. Preserve earned progress when hidden.

**Observable check:** Find how to correct a meal without opening awards or understanding levels.

### P2 · Distinguish missing nutrition from zero

**Visible problem/evidence:** App already has partial-data and goal handling in nutrition modules.

**User consequence:** Missing fibre or an unset target could look like poor progress.

**Specific change:** Use unavailable/partial labels and target setup. Keep consumed, planned and estimated values separate.

**Tradeoff:** Charts need more explanatory states.

**Observable check:** A missing target never renders a misleading percentage or a completed goal.

### P2 · Make household collaboration legible

**Visible problem/evidence:** Households, members and invitations exist; activity ownership is not consistently surfaced in reviewed screens.

**User consequence:** Users may repeat additions or overwrite another member’s changes.

**Specific change:** Show who changed shared items when that data exists; show sync state and active household. Propose activity history only if backend supports it.

**Tradeoff:** Extra metadata must not clutter shopping.

**Observable check:** Concurrent edit resolves without silent loss; invitations clearly name household and role.

### P2 · Show useful first actions in empty states

**Visible problem/evidence:** Some screens use poetic emptiness copy such as “A little room for something good.”

**User consequence:** Brand voice can hide the concrete task.

**Specific change:** Pair warm copy with specific next action: Plan a meal, Add ingredient, Log food. Keep Clear filters separate from true empty inventory.

**Tradeoff:** More direct wording is less lyrical.

**Observable check:** Zero inventory and zero filtered results show different recovery actions.

### P2 · Design loading and offline per screen

**Visible problem/evidence:** Home loads catalogue and plan/list data separately; Kitchen has loading, error and device notices.

**User consequence:** Whole-screen failure could hide useful data or multiply notices.

**Specific change:** Keep successful sections visible, place retry beside failed section and label last saved content. Disable writes that cannot be safely queued.

**Tradeoff:** More granular state handling.

**Observable check:** One request fails while others succeed; no duplicate error wall or fabricated success.

### P2 · Use colour semantically across themes

**Visible problem/evidence:** Existing tokens specify lemon, cobalt, pink and accessible pink text; macro mappings already exist.

**User consequence:** New pixel palettes or one-off colours may weaken semantics or contrast.

**Specific change:** Keep cobalt for action, pink for priority, neutral text for body. Pair all status colour with text. Preserve macro mapping across screens.

**Tradeoff:** Some decorative colour gets removed.

**Observable check:** Check final resolved light/dark colours; status remains intelligible in grayscale.

### P2 · Keep touch targets larger than visible icons

**Visible problem/evidence:** Existing design specifies 44pt; planner round arrows are 40pt with hitSlop.

**User consequence:** Visual size alone does not prove usable target separation.

**Specific change:** Verify effective targets and spacing, including filter icons, steppers, close buttons and tabs. Use 48dp Android minimum.

**Tradeoff:** Controls may need additional room.

**Observable check:** Measure effective hit areas and verify neighboring targets do not overlap.

### P3 · Give settings precise names

**Visible problem/evidence:** More mixes cookbook, plan, shopping, household, profile, health, settings, help and content credits.

**User consequence:** A generic destination becomes a directory people must relearn.

**Specific change:** Move frequent tasks out; group account, household, preferences and help with task-specific labels. Keep credits and legal links discoverable.

**Tradeoff:** Relearning cost for returning users.

**Observable check:** Existing deep links still resolve and Settings retains all prior preferences.

### P3 · Keep onboarding tied to real tasks

**Visible problem/evidence:** Onboarding goals and launch presentation already exist.

**User consequence:** Additional tips could delay the first successful action.

**Specific change:** Ask only necessary setup. Anchor optional tips to first use of actual controls; stop showing completed tips. Preserve approved launch timing pending user decision.

**Tradeoff:** Some capabilities remain undiscovered until relevant.

**Observable check:** User adds first ingredient without completing unrelated goal or social setup.

### P3 · Use motion only when it explains a change

**Visible problem/evidence:** Approved launch has a deliberate minimum presentation; controls and scenes already animate. Motion was not profiled.

**User consequence:** Additional celebrations could slow repeated tasks or interfere with timers.

**Specific change:** Retain native transitions and press feedback. Limit rewards to one nonblocking acknowledgement; respect reduced motion. Load Emil skills before implementation.

**Tradeoff:** Less spectacle. No new motion proposed in this prototype.

**Observable check:** Reduced Motion still exposes all states; timer and input stay responsive.

### P3 · Treat images as illustration, not evidence

**Visible problem/evidence:** More discloses generated dish/ingredient images, with exceptions and credits.

**User consequence:** Beautiful dish art may imply an exact recipe result or obscure missing content.

**Specific change:** Keep source attribution in details, consistent aspect ratios and honest fallback tiles. Keep missing-photo layout stable.

**Tradeoff:** More small source text on detail screens.

**Observable check:** Broken image and user recipe without photo retain readable name and actions.

### P3 · Use tablet space for parallel tasks

**Visible problem/evidence:** App is adaptive but phone-oriented source dominates. Tablet rendering not inspected.

**User consequence:** A stretched phone feed wastes comparison space.

**Specific change:** Explore recipe/ingredients split view and week-plan alongside recipe picker. Preserve compact navigation on phones.

**Tradeoff:** More layout variants to maintain.

**Observable check:** Inspect portrait/landscape tablet and split-screen with keyboard open.

### P3 · Keep future community separate from core improvement

**Visible problem/evidence:** Roadmap includes friends, challenges and community alongside unfinished status documentation.

**User consequence:** Large new systems can delay everyday usability fixes.

**Specific change:** Prioritize intake, cooking, planning and shared shopping. Keep social features as optional future proposals with real permissions and moderation design.

**Tradeoff:** Fewer launch features.

**Observable check:** Every core flow works without friends, rankings or challenge participation.

## Prototype alternatives

**Today-first, recommended hypothesis.** Open with one next meal, compact expiry action and shopping access. Best for repeat household use. Gives discovery less first-screen space. Example page: Today.

**Kitchen-first.** Open with searchable inventory and urgency, with recipes derived from available food. Best if reducing waste is the main user goal. Adds a tap for broad discovery. Example page: Kitchen.

**Cook-first.** Open with recipe search and simple intent filters. Best for inspiration and recipe-heavy use. Makes household operations less prominent. Example page: Cookbook.

The three alternatives currently switch the entry screen in one shared shell. They are navigation/hierarchy experiments, not three separately completed visual redesigns. All retain the established palette and assets; no random direction redraw was needed. Spacing/type/layout follow Impeccable; visual direction preserves the approved Remi identity under Taste; Professional App Design supplies UX rationale. No authored animation is added.

## Example pages and connected journeys

The design lab contains twelve example pages: Today, Kitchen, Cookbook, Recipe, Meal plan, Shopping, Nutrition, Add food, Review intake, Cook mode, Household/settings and First visit. Use the page selector for all examples. Arabic, dark theme, enlarged text and generic empty/loading/error previews are available. These controls explore states; they do not certify native implementations.

- Today > Recipe > adjust servings > Start cooking > next/previous steps > finish sample.
- Today > Shopping > check items > Review bought items > confirm sample.
- Kitchen > Add food > choose destination > choose input method > review quantity/storage/date > confirm sample.
- Nutrition > Log food > choose Food log. Destination selection is illustrative: the prototype does not implement separate persistence semantics.
- First visit > Explore sample recipes. Guest access remains a proposal.

Sample buttons never call Remi’s API. Filter chips and date choices illustrate selection; they do not represent complete catalogue filtering or persisted meal planning. Servings update the sample tomato quantity; shopping checkboxes count; quantity review rejects nonpositive values. Cook instructions are illustrative, not production recipe content. Unknown nutrition is explicitly unavailable; the Nutrition page’s numbers are labeled samples. Sample kitchen totals do not claim to equal all displayed preview rows.

## References worth studying

- [Paprika iOS user guide](https://paprikaapp.com/help/v3/ios/): connected recipes, pantry, meal planning and groceries. Study the transition from a recipe or plan into a grocery list; do not copy visual styling blindly.
- [Apple Typography](https://developer.apple.com/design/human-interface-guidelines/typography): test larger text on actual devices rather than reducing type to fit.
- [Apple Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility): treat contrast, readable labels and accessible controls as part of design.
- Mob is the existing user-approved planning reference in Remi’s documents. Current Mob UI was not independently visually inspected during this audit.

## Delivery and rollout

This is an isolated v4 **design-lab build plus source snapshot**, not an installed or signed native v4 application. Production app code and native bundle identifiers remain unchanged in the snapshot, so do not run its existing install/release commands as if isolated. Use the static design lab only. Dependencies, native build products, environment files and Git metadata were excluded from the copy. No database was copied or migrated; no backend was started. The snapshot has no live credentials supplied by this task. Existing source may still contain endpoint defaults; the design lab never imports it.

Before a native v4 implementation: choose an entry direction after task trials; create a dedicated branch from a reviewed working snapshot; assign separate app ID/scheme/widget group, storage namespaces and test API/database; regenerate native configuration; verify authentication and household isolation; then implement existing components incrementally. Do not replace v3’s installed binary. Do not deploy an audit prototype.

Suggested order: navigation and Home; explicit intake destination and shared review; shared shopping; planner date/undo; Nutrition hierarchy and scope; typography/RTL/state verification; optional scene refinements. No new community backend, recommendation engine or UI dependency is needed to test these design choices.

## What to validate with users

Test five tasks: choose dinner from existing food, add a bought item, build a shopping list from a plan, correct a logged meal and resume cooking after interruption. Compare first taps, successful completion, backtracking and stated confidence. Use the same content for each direction. No invented numeric improvement target or unmeasured conversion claim.
