# Remi: what it must do, and for whom

This is the reference for deciding what goes into Remi and what "done" means for each part. The design and code work on each page starts from here. Product truth lives in [PRODUCT.md](../PRODUCT.md); what is already built is in [README.md](../README.md) and [VERSION-3.md](../VERSION-3.md).

Priority: **Must** means the app is broken without it. **Should** means it is planned for this version. **Later** means it is out of scope for now.

## 1. Who it is for

| Person | What they want | What gets in their way today |
|---|---|---|
| **The household cook** | To know what's in the kitchen and cook something good with it tonight | Food is forgotten until it goes off, and choosing a recipe takes too long |
| **The planner** | To plan the week and shop once | Lists live in separate apps and don't know what's already at home |
| **The health-minded eater** | To see what they eat without logging every gram | Logging is slow and the numbers are guesses |
| **A household member** | To share one kitchen, one plan and one list with the people they live with | Everyone keeps their own copy, and the copies drift apart |

Everyone uses the app in **English or Arabic**, usually **standing in the kitchen with one hand free**, often in short bursts.

## 2. The core jobs

These are the five things Remi has to make easy. Every screen should serve at least one of them.

1. **Know what I have:** what's in the fridge, freezer and pantry, and what to use first.
2. **Decide what to cook:** recipes that fit what I have, my time and my goals.
3. **Cook it:** step-by-step cook mode with timers, hands-free where possible.
4. **Plan and shop:** a week of meals, and a shopping list that leaves out what I already have.
5. **See how I'm eating:** nutrition from verified data, with gentle goals.

## 3. Functional requirements by area

### Account and household
- **Must:** sign up, sign in, sign out, reset password, delete account.
- **Must:** every piece of data belongs to one household, and members see only their own household.
- **Must:** invite members and switch the active household.
- **Should:** a first-run flow that asks for at most two goals and ends on a useful screen, never an empty one.

### Kitchen (inventory)
- **Must:** add food by searching the catalogue, with quantity, unit, storage place (Fridge, Freezer, Pantry, Counter, Other) and expiry date.
- **Must:** add food from a receipt photo: show what was read, let the person fix it with one tap, then add it all in one step.
- **Must:** list everything kept, grouped or filtered by storage place, with search.
- **Must:** show what to use first (expiring in 3 days or less), in words as well as colour.
- **Must:** use, update or remove an item; the change shows straight away and survives a reload.
- **Must:** expiry estimates (USDA FoodKeeper) are labelled as estimates; the app never states that food is safe.
- **Should:** quick actions on the list itself (used some, used all, moved, thrown out) without opening the detail page.
- **Decided (stage 1 built):** the Kitchen opens as a drawn pixel-art kitchen (fridge with freezer, pantry, counter). Each place opens to zones like the real one (crisper drawer, door, shelves), filled from the food's catalogue category. A List button switches to the plain list and is remembered. Stage 2: groceries waiting on the counter with "Put away", drag to move, the shopping-list magnet. Stage 3: "Cook with it" and the empty-fridge moment.
- **Should:** dates shown in the person's language and format, never as raw `2026-11-20`.
- **Later:** barcode add, voice add (see [roadmap-v4.md](roadmap-v4.md)).

### Recipes
- **Must:** browse, search and filter (dish, time, nutrition labels) the catalogue of 400 recipes.
- **Must:** "For you" suggestions ranked by what's in the kitchen.
- **Must:** a recipe page with ingredients (marked as have or need), steps, time, servings and nutrition per serving.
- **Must:** save a recipe from a link into My recipes.
- **Should:** scale servings and update the quantities.

### Cooking
- **Must:** full-screen cook mode, one step at a time, with step timers that keep running when the screen locks.
- **Must:** the screen stays awake in cook mode.
- **Should:** after cooking, offer to take the used ingredients out of the kitchen.

### Plan and shop
- **Must:** put recipes on days and meals (breakfast, lunch, dinner, snack) for the week.
- **Must:** add a plan's missing ingredients to the shopping list, skipping what's already in the kitchen or on the list.
- **Must:** tick items off the list; ticked items can go straight into the kitchen.
- **Should:** list shared live by everyone in the household.

### Nutrition
- **Must:** values come from verified data (USDA FoodData Central), never from guesses; missing data is shown as missing.
- **Must:** a Today view and daily, weekly, monthly and all-time dashboards.
- **Should:** gentle goals and streaks that never shame the person (one rest day a week).

### Offline and reliability
- **Must:** recently loaded data stays readable offline, with a clear "offline" notice.
- **Must:** a failed request shows what went wrong and a way to try again; nothing is lost silently.
- **Must:** the app opens even when the backend can't be reached, and says so.

## 4. Accessibility requirements

These apply to every screen. A screen isn't finished until it meets them.

| Area | Requirement | How we check |
|---|---|---|
| **Screen reader** | Every control has a spoken label, role and state (selected, on, disabled). Images of food carry the food's name; decorative art is hidden. | Go through each screen with VoiceOver: every stop makes sense out of context, in a logical order |
| **Text size** | All text follows Dynamic Type up to the largest accessibility size. Rows grow taller rather than clip. Fixed rows (like Home's tabs) shrink text no more than 15% and never cut words off. | Check at default, the largest standard size, and AX3 |
| **Touch targets** | At least 44 × 44 pt, with at least 8 pt between targets. | Check in code; tap each control on a device |
| **Colour** | Text contrast at least 4.5:1 (3:1 for large text) in light and dark. Colour is never the only signal: expiry says "2 days left" or "Expired" in words. | Contrast checker on the theme tokens; view in greyscale |
| **Motion** | Reduce Motion replaces slides and scaling with fades or nothing; no essential information only in animation. Haptics and sounds can be turned off. | Turn on Reduce Motion and walk every main flow |
| **Language and direction** | Arabic is complete and right-to-left throughout: layout, icons that point a direction, numbers and dates. No letter spacing on Arabic text. | Switch to Arabic and walk every main flow |
| **One hand** | Main actions (add food, start cooking, tick an item) can be reached with one thumb, in the lower part of the screen. | Use the main flows one-handed on an iPhone 12-sized screen |
| **Cognitive load** | One main action per screen, plain words, and no jargon. Errors say what happened and what to do next. | Read each screen's copy aloud |

## 5. Quality bar

- Main screens show content (or a skeleton) within 1 second on an iPhone 12 when the backend is reachable.
- Scrolling stays smooth with 300 items in the kitchen; long lists are virtualized.
- Typecheck, lint, backend tests and app tests pass before anything is merged.

## 6. Out of scope for this version

- Social features: friends, competitions, community.
- AI estimates of portions or nutrition from photos.
- Paid tiers.

## 7. Open questions

- **Counter:** the backend has Counter as a storage place, but receipts store room-temperature food in Pantry. Should Counter appear in the app at all?
- **Shared list:** does the shopping list need to update live for every member, or is refresh-on-open enough?
