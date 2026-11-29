# Remi version 4: feature roadmap

**Request.** Twelve ideas:
- voice to add items;
- barcode and nutrition scan;
- gamify nutrition;
- nutrition log food by voice;
- gamify cooking steps;
- multi-user experience;
- study "App bite";
- onboarding that points at real buttons (TipKit);
- water and food alerts;
- goals and achievements;
- compete with friends;
- gamify health and community.

This document checks each idea against what Remi already has, merges the ones that overlap, and orders them by value. Nothing here is built yet. Effort: **S** is a day or two, **M** is about a week, **L** is more.

## What Remi already has (so we build on it, not beside it)

| Area | Already there | Where |
|---|---|---|
| Nutrition game | Fuel, Protein and Fibre rings; a streak with one rest day a week; awards for showing up and balance; celebrations that fire once; a widget | `domain/nutrition-rings.ts`, `nutrition-dashboard.ts`, [rings-and-widget.md](rings-and-widget.md) |
| Matching food names | `matchReceiptItems(names)` turns food names into catalogue items | `backend/src/modules/receipts` |
| Text recognition on the phone | Apple Vision OCR, as a local Expo module | `modules/receipt-vision` |
| Barcodes (server) | `ProductSafetyService.checkBarcode` and 79 packaged products | `backend/src/modules/safety` |
| Households | Members, invites, an active household, per-household data | `connected-household-screen.tsx`, `identity` module |
| Cooking | Full-screen cook mode with steps and timers, cooking journey and journal, the cooking mascot | `backend-cooking-screen.tsx`, `use-cooking-journey.ts` |
| Notifications | Server push (needs a paid Apple team), a reminder screen, and `expo-notifications` installed. **Local** notifications work without a paid team | `push-registration.ts`, `connected-notifications-screen.tsx` |
| Goals | Onboarding goals: quick, healthy, budget, family (max 2) | `domain/onboarding.ts` |

Not there yet: speech recognition, a camera library (receipts use the photo picker), water tracking, coach marks, friends.

## "App bite": what to take from it

"Bite" is several apps; the most-reviewed is **Bite AI** ([App Store](https://apps.apple.com/us/app/id6736922373)).
- **What it does:** it logs food by camera photo, voice, a typed description, barcode, a nutrition-label scan and a recipe link.
- **What users like:** speed. Logging takes seconds, in whatever way suits the moment.
- **What users complain about** ([reviews](https://appshunter.io/ios/app/bite-ai-photo-calorie-scanner/id6736922373/reviews)): label scans rarely work, photo estimates are often wrong and need fixing by hand, and the best features sit behind a paid tier.
- **The other Bite** ([Google Play](https://play.google.com/store/apps/details?id=com.ppv.bite)) lets AI only *identify* foods and portions, and takes the numbers from a verified database.

**Lesson for Remi:** offer several fast ways to log, but always land on Remi's verified catalogue (USDA-based nutrition), never on a guessed number. Show what was understood, and let one tap fix it. Remi already does this for receipts. Voice and barcode should feel the same.

## The plan, merged into five themes

### Theme 1: Log in seconds (highest value)

| Feature | Approach | Effort |
|---|---|---|
| **Voice, for kitchen items and the food log** (two of your ideas, one capability) | Hold a mic button and say "two tomatoes, a litre of milk and some basil". Speech becomes text **on the phone**, a small parser splits it into names and amounts, and `matchReceiptItems` maps them to the catalogue. The same review screen as receipts lets you fix anything, then adds it to the kitchen, or to today's food log from the Nutrition tab | M |
| **Barcode scan** | Add `expo-camera`, whose `CameraView` scans barcodes ([SDK 58 docs](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)). Look the code up in Remi's products first, then [Open Food Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/) **from the server** (it requires an identifying User-Agent; cache by barcode). Show the product with its nutrition, then add it to the kitchen or the log | M |
| **Nutrition-label scan** | Reuse the Vision OCR module on a photo of the label, then parse energy, protein, carbs, fat and fibre per serving. Do this after barcodes: it's the fallback when a product isn't found, and it's the feature Bite users say fails most, so it needs real-label test fixtures like the receipt parser has | M |

Technology choice for speech:
- **Recommendation:** build a small local Expo module, like `receipt-vision`, using Apple's **SpeechAnalyzer** on iOS 26 and above, with **SFSpeechRecognizer** below that ([Apple](https://developer.apple.com/videos/play/wwdc2025/277/)). Use Android's `SpeechRecognizer` on Android.
- **Why:** it runs on the device, it's private, and it costs nothing.
- **Off-the-shelf options:** `expo-speech-transcriber` ([GitHub](https://github.com/DaveyEke/expo-speech-transcriber)) uses SpeechAnalyzer, and `expo-speech-recognition` ([GitHub](https://github.com/jamsch/expo-speech-recognition)) uses SFSpeechRecognizer. Neither confirms SDK 58 support, and the module is about 150 lines.

### Theme 2: Show people where to tap

| Feature | Approach | Effort |
|---|---|---|
| **Onboarding that points at real buttons** | Apple's **TipKit** draws a popover tip anchored to a real view, with an arrow, and remembers what's been seen ([Apple](https://developer.apple.com/tipkit)). Bridge `popoverTip` through a local Expo module (or evaluate `expo-ios-popover-tip`). Android gets the same tips as a Reanimated popover. Start with three tips, each shown once and only when the screen is first used: the pink **+** (quick add), **Scan a receipt**, and **Start cooking**. Configure TipKit once at app start, not on a screen (Apple's guidance) | M |

### Theme 3: Gentle alerts

| Feature | Approach | Effort |
|---|---|---|
| **Food alerts** | A local notification the evening before food in "Use first" expires: "Spinach and yoghurt are best by tomorrow. Cook something?", opening Use first. It uses the shelf-life dates Remi already has. Local notifications need no paid team | S |
| **Water** | New: a water count on the Nutrition tab (tap to add a glass), a soft daily target you can turn off, and optional reminders at chosen times, never more than every 2 hours and quiet at night. Apple Health sync comes later (it needs HealthKit and a paid team) | M |

All alerts: off by default except food expiry, one switch each in Notifications, and they respect Do Not Disturb.

### Theme 4: Goals, achievements and play (one system, not four)

"Gamify nutrition", "gamify cooking steps", "goals and achievements" and "gamify health" become **one achievements system** that grows from the existing awards. It follows the rules already set in [rings-and-widget.md](rings-and-widget.md):
- reward balance, not restriction;
- no shame copy;
- streaks forgive a rest day;
- a setting to hide the game.

| Feature | Approach | Effort |
|---|---|---|
| **Goals** | Turn onboarding's goals (quick, healthy, budget, family) into live goals with a weekly target each: cook 3 dinners, use 5 "Use first" items, try a new cuisine, hit Protein on 4 days. Progress shows on Home and Nutrition | M |
| **Achievements** | One catalogue: the existing nutrition awards plus cooking (first recipe, 10 recipes, 5 cuisines), kitchen (food saved from waste, measured from "Use first" items cooked before expiry), and planning (a full week planned) | M |
| **Gamified cooking steps** | In cook mode: a small celebration as each step finishes, a "chef level" that grows with recipes cooked (never with speed, so nobody rushes a knife), and Remi cheering on the done card. It builds on the cooking journey and the cooking mascot | S–M |

### Theme 5: Together (multi-user, friends, community)

**Push-back, with the reason.** A friends leaderboard on calories or weight is the feature most linked to harm in the reporting on gamified nutrition apps ([AP, June 2026](https://abcnews.com/Technology/wireStory/nutrition-apps-build-healthy-habits-users-gaming-features-134335903)). Remi should never rank people on what they eat. Instead, make it **cooperative first, and competitive only on positive things.**

| Feature | Approach | Effort |
|---|---|---|
| **Multi-user household** | Households already exist. Make them feel shared: who added what, who's cooking tonight, a shared shopping list with "I'm at the shop" claiming, and the meal plan with each person's name. First, audit what the household screen already does | M |
| **Household challenges (co-op)** | The whole household works toward one weekly goal: "Use 10 items before they expire", or "cook 4 dinners together". One shared progress bar, no ranking | M |
| **Friends** | Opt-in friend links by invite code or link. You can cheer a friend's cooked recipe and join a **friendly challenge** on cooking or waste (recipes cooked, food saved, new cuisines tried). Never calories, weight or eating less. Private by default | L |
| **Community** | Later: shared recipes and a monthly community challenge ("Zero-waste November"). It needs moderation and reporting before it ships, so it comes last | L |

## Suggested order

1. **Voice and barcode logging** (Theme 1, without label scanning). This is the biggest everyday win, and it reuses the receipt pipeline.
2. **TipKit tips and food-expiry alerts** (Themes 2 and 3, the small parts). Quick, visible, low risk.
3. **Goals and achievements, plus gamified cooking** (Theme 4).
4. **Water tracking and reminders** (Theme 3).
5. **Household experience, then co-op challenges, then friends** (Theme 5), with community last.
6. **Nutrition-label scanning**, once barcodes show how many products are missing.

## Constraints to remember

- **New native code needs a native rebuild.** Speech, TipKit and the camera all do: `npx expo prebuild --platform ios --clean`, then build. A JS reload isn't enough.
- **The personal Apple team can't sign push, App Groups or HealthKit.** Local notifications, camera, speech and TipKit all work with it.
- **Every new string in English and Arabic,** and every new screen in RTL.
- **Permissions are asked at the moment of use** (mic, camera, notifications), with a plain reason. They're already declared in `app.json` for the camera.
