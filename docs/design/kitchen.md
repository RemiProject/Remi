# The Kitchen: a room you walk into

Tapping **Kitchen** in the tab bar takes you into a kitchen, not a list. The whole screen is one cozy pixel-art room: lights strung under the ceiling, a wooden sign that greets you, the search pinned to the wall as a note, a fridge with its freezer, a window onto the real time of day, open pantry shelves, the counter with a kettle and a cupboard, and a basket on the wooden floor. Your actual food stands in each place as pixel sprites. Each place is one big button that opens its shelves.

The aim: a kitchen people want to peek into a few times a day. It should feel like a small game, but be faster to use than a list.

## 1. The references, and what we took from each

All six are kept in [kitchen-inspiration/](kitchen-inspiration/) as references only. None of their art is used in the app.

| | Reference | What we took | What we left |
|---|---|---|---|
| 1 | [Isometric retro kitchen](kitchen-inspiration/01-isometric-retro-kitchen.jpg) | **A whole room, not a panel.** Wall, floor and furniture fill the frame. A window with a view outside, a fruit bowl, tiled walls and a warm floor. | The isometric angle (it breaks the phone's straight edges and is hard to tap accurately), the TV and the dining table. |
| 2 | [Cozy warm isometric kitchen](kitchen-inspiration/02-cozy-warm-isometric-kitchen.jpg) | **Warmth and clutter that tells a story:** jars and bottles on open wooden shelves, a plant, things standing on the worktop, soft light from the window. The tall cream fridge as the anchor of the room. | The thin vector outlines and the gradient lighting. Remi stays pixel art. |
| 3 | [Colour-themed kitchen set](kitchen-inspiration/03-colour-themed-kitchen-set.jpg) | **Each furniture piece has its own colour, so it can be told apart at a glance.** Remi uses the brand's colours: white fridge, ice-blue freezer, lemon pantry, pink cupboard, warm wood. | Three different whole kitchens; Remi is one room. |
| 4 | [Front-view pixel kitchen (dimcember)](kitchen-inspiration/04-front-view-pixel-kitchen.jpg) | **The camera and the language.** A straight-on view, with pastel wall above and wooden floor below, a fridge with magnets and a fruit bowl on top, a window with a curtain, and food on shelves. The closest match to a phone screen, and the main reference. | The second table and the busy wall decoration. |
| 5 | [Top-down pixel room](kitchen-inspiration/05-top-down-pixel-room.jpg) | **Coziness from small things:** a potted plant and lights under the ceiling, and a warm frame around the room. | The top-down view and the dark surround. |
| 6 | [Pixel grocery items](kitchen-inspiration/06-pixel-grocery-items.jpg) | **Food as recognisable objects, each with one clear silhouette:** milk jug, cheese wedge, can, egg carton, jar with a cloth lid, flour sack, cereal box. Remi's sprites follow this: a flour sack with a cobalt tie, an oats box, a jam jar with a gingham lid, a can with a label band. | Words on the packaging (unreadable at 32 pt, and not translatable) and the dark brown outlines (Remi's outlines are a darker tone of each food's own colour). |

### Opening a place: references 7–10

These four references are about the inside of a fridge, and they shaped what you see when you open any place.

| | Reference | What we took | What we left |
|---|---|---|---|
| 7 | [Open-fridge board A](kitchen-inspiration/07-open-fridge-board-a.jpg) | **A packed fridge seen straight on:** glass shelves, crisper drawers at the bottom, the open door with bins of bottles. Magnets and a little calendar on the outside of the pastel fridge. | Real brand packaging and photos. |
| 8 | [Open-fridge board B](kitchen-inspiration/08-open-fridge-board-b.jpg) | **The lit interior:** a lamp at the top, a cool back wall, and food standing upright on each shelf, close together and colourful. The open fridge in a dark kitchen is a strong mood. | The painterly shading. |
| 9 | [Night lo-fi open fridge](kitchen-inspiration/09-open-fridge-night-lofi.jpg) | **The main reference for the open fridge:** shelves with a front lip, a crisper drawer whose front hides the bottom of the vegetables, door bins on the right holding eggs, sauces, jars and bottles. A small magnet. | Text on packaging; the city window. |
| 10 | [Pixel fridge search](kitchen-inspiration/10-pixel-fridge-search.jpg) | **Retro game fridges:** a fridge covered in magnets, small pixel rooms, chunky outlines, and the fridge as a character in a game world. | Isometric angles. |

## 2. What's in the room, and why it's there

| In the room | It is | Why |
|---|---|---|
| **Sign** (wooden, top) | The page title, a greeting for the time of day, and how much food you have | It names the room, and the greeting changes through the day ("Good morning", "Good evening", "Late-night snack?") |
| **Wall buttons** (List, Add) | Switch to the plain list; add food | The way out to a list is always one tap away, and the choice is remembered |
| **Search note** (pinned paper) | The search field | Search is part of the room rather than sitting on top of it; matches appear on a notepad, and tapping one opens that food's card on its shelf |
| **Fridge** (white, tall, left) | Fridge place | The biggest piece, because most fresh food lives there. The **use-first note** is stuck on its door, where it would be at home. Its food shows as magnets |
| **Freezer** (ice-blue, top of the fridge) | Freezer place | Part of the same appliance, as in a real fridge-freezer |
| **Plant and fruit bowl** (on top of the fridge) | Decor | It looks lived in; nothing to tap |
| **Window** (top right) | Decor that follows the time | Dawn, day, dusk and night skies, with the sun or the moon and stars. It changes every time you come back |
| **Pantry** (lemon, open shelves) | Pantry place | Open wooden shelves show the jars and packets, as in reference 2 |
| **Counter and cupboard** (worktop, pink cupboard) | Counter place | Fruit and bread stand on the worktop next to the kettle; the cupboard carries the label |
| **Basket** (on the floor) | Other place | Only there when something is in it |
| **Lights, wall tiles, skirting board, floor** | Decor | They make the room feel cozy; at night a navy wash dims the room so the lights and window glow |

## 2b. Opening a place

Each place opens full screen, in the same room: the tiled wall and wooden floor, a pixel Back button, and a wooden sign with the place's name, its count and how many items to use soon. Below that, the place itself, opened up:

| Place | Opened, it looks like | Zones |
|---|---|---|
| **Fridge** | A lit fridge: a lamp and a glow band at the top, a cool back wall, darker side walls for depth. Frosted white glass shelves with a front lip, a **clear plastic crisper** (pale outline, white rim, handle notch, frosted floor; the food shows through it, never under a coloured cover), and the **open door on the right** with clear bins (a white see-through lip across the bottles) | Top shelf, middle shelf, crisper drawer, and door bins |
| **Freezer** | The same lit inside, icier, with frost pixels on the walls, wire shelves and a clear meat drawer | Meat and fish drawer, shelf |
| **Pantry** | A wooden cupboard with **its lemon doors swung open** at both sides, a plank back wall and wooden shelves | Top shelf (spices, sauces, oils), grains and beans, bottom shelf |
| **Counter cupboard** | The pink cupboard under the worktop with **its doors open** and a wicker fruit basket inside | Fruit basket, on the counter |
| **Other** | A wooden crate with plank shelves | One shelf |

**How food sits on a shelf:**
- Every food is a 48 pt sprite standing on the shelf, with a soft shadow under it.
- The shelf runs under each row.
- Under each food there's a **shelf-edge tag, like a price tag:** the name, plus "Today", "2 days" or "Past date" when it matters. The tag is pink for soon and red for past its date.
- Drawers and door bins are clear, as in the references: the food stays fully in view. Only the counter's fruit basket has a low wicker front.
- Tapping a food lifts it slightly and opens its item card.

## 3. Layout

- **Edge to edge.** The wall continues up behind the status bar, and the floor runs under the floating tab bar. Only the furniture stays clear of the tab bar.
- **Positions come from the screen's own size.** Proportions, not fixed numbers, so it fits every phone from SE to Pro Max:
  - the fridge takes 46% of the width;
  - the window takes 27% of the height between the search note and the floor (between 84 and 150 pt);
  - the pantry takes 33%, and the counter takes the rest.
- **Arabic mirrors the whole room.** The fridge stands on the right.
- **The room doesn't scroll.** The places summarise what's inside, with "+N" for the rest, and opening a place shows everything.

## 4. Pixel rules

- **Sprites:** 48 × 48 art, shown at 32 pt in the room, 48 pt on shelves and 96 pt on the food card. These sizes keep every art pixel on whole screen pixels.
- **Panels:** a 2 pt pixel unit, stair-stepped corners, a cobalt outline, a light bevel top-left and a shade bottom-right.
- **Colour:** flat only, with no gradients. The sky is three flat bands.
- **Type:** the app's DM Sans, never a pixel font. Text in the room can grow up to 1.3× with Dynamic Type; the List view handles the largest sizes.
- **Sprite pipeline:** `mobile-app/scripts/build-pixel-food-art.cjs` builds every sprite. It holds 66 food sprites, 4 decor sprites, and the owner's croissant reference as-is. Foods are matched by name first, then by category (`src/domain/kitchen-places.ts`).

## 5. Interaction

- **Opening a place.** Tap a piece of furniture to open its shelves (`/place/[place]`), with zones like the real thing: crisper drawer, door, top and middle shelves.
- **The food card.** Tap a food to get its item card: the sprite at 96 pt on its own little shelf, a tilted tag for how soon to use it, then Used, Thrown away, Move to, and All details.
- **Search.** Typing in the pinned note shows matches on a notepad. Tapping a match opens that food's place with its card already open.
- **Press feel.** Pieces press in by 2% over 120 ms with a selection haptic. Reduce Motion keeps the scale still.

## 6. Accessibility

- **One clear label per piece of furniture.** For example: "Fridge, 8 items, 2 to use soon. Use first: Orange juice past date, Spinach 1 day. Open the fridge." Decor is hidden from screen readers.
- **Freshness is always in words** as well as colour.
- **Touch targets** are 44 pt or more: the wall buttons are 44 pt and the furniture is far larger.
- **The plain list is one tap away** and remembered, for speed, very large text, or anyone who doesn't want the game.

## 6b. Game-feel audit: ten improvements

Version 1 was audited against how 2D and 2.5D pixel games and engines create depth, light and feel:
- **HD-2D:** Octopath Traveler and Dragon Quest III HD-2D use pixel sprites in a lit diorama, with contact shadows, point lights, volumetric light and depth.
- **Pixel-art colour practice:** hue-shifted ramps.
- **3/4-view life sims:** Stardew Valley.
- **Cozy object games:** Unpacking, with subtractive design and rich object feedback.
- **Game-feel ("juice") principles:** squash and stretch, idle life, responsive feedback.
- **Engine habits:** Godot, Unity 2D and GameMaker. Sprites animate at low frame rates and step from frame to frame, and every object casts a shadow.

| # | Games do this | Remi v1 | Improvement | Kind |
|---|---|---|---|---|
| 1 | **Hue-shifted ramps:** shadows lean cool (blue, purple), highlights lean warm (yellow); no grey mud, no pure black | Shades were only darker or lighter versions of the same colour | Every sprite's ramp now leans its shade, deep shade and outline toward cool violet and its light and glint toward warm yellow. Applied to all sprites, the Home icons included, so the family stays one style | Art |
| 2 | **A 3/4 view** (Stardew, Eastward): you see the tops and sides of furniture, which gives volume | Flat fronts | The fridge and pantry get a top face and a darker side face; the worktop gets a visible top surface | Art |
| 3 | **Contact and drop shadows** ground every object (HD-2D contact shadows) | Furniture floated on the wall | Hard pixel shadows: on the floor under each piece, and offset onto the wall beside it | Art |
| 4 | **Light as a character:** volumetric shafts, point lights and glow | The window showed the time but no light came in | A shaft of window light falls into the room, warm by day and amber at dusk; at night, warm pools glow under the fairy lights | Art |
| 5 | **Idle life:** engines loop small animations at a low frame rate | The room was still | The kettle steams, clouds drift past the window, and the lights twinkle at night. All of it is stepped like sprite frames, and off with Reduce Motion | Motion |
| 6 | **NPC "!" emotes** say "something needs you here" without words | Only the use-first note | A pixel speech bubble with "!" bobs over any place holding food due soon (pink) or past its date (red). It's also in the screen reader label | Signifier |
| 7 | **Squash and stretch** on contact: juice | A flat 2% press | Furniture squashes slightly as it's pressed; food sprites squash and spring back | Motion |
| 8 | **Scene reveal:** lights come on when you enter or open | The place screen just appeared | Opening a place starts dark and the inside light flicks on in two steps (about 0.25 s), like opening a real fridge | Motion |
| 9 | **Inventory pop-in** | Food was simply there | Food pops onto the shelves in a quick wave (short stagger, capped), small scale-up with a fade; off with Reduce Motion | Motion |
| 10 | **RPG dialog windows:** a bevelled window with a nameplate | The item card was a plain sheet | The item card is a pixel window with a wooden nameplate carrying the food's name over its top edge | UI |

Rules kept while doing this:
- **Motion stays short.** Under 300 ms, except the ambient loops.
- **Transform and opacity only,** which keeps animation on the UI thread.
- **Reduce Motion turns off** the loops, squash and pop-in, and the reveal becomes a plain fade.
- **Nothing new carries meaning in colour or motion alone.**

Sources:
- [Unreal Engine: Octopath Traveler II and HD-2D](https://www.unrealengine.com/en-us/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style)
- [HD-2D on Wikipedia](https://en.wikipedia.org/wiki/HD-2D)
- [Pixel art colour ramps (OpenGameArt)](https://lpc.opengameart.org/node/20643)
- [Pixelorama: hue-shifted shading](https://Orama-Interactive.github.io/Pixelorama-Docs/user_manual/shading)
- [Unpacking at GDC: narrative through 1,000 items](https://www.gamedeveloper.com/gdc2022/gdc-2022-unpacking-a-narrative-through-1-000-household-items)
- [Unpacking: auditory feedback](https://www.gamedeveloper.com/marketing/auditory-tales-from-the-making-of-zen-puzzler-unpacking)
- [The 12 principles of animation in video games](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games)
- [Game feel (Wikipedia)](https://www.wikipedia.org/wiki/Game_feel)

## 6c. The Nutrition page: a vintage RPG status screen

Nutrition keeps the rings and becomes a status menu from an old 2D game. It sits in the same dining nook: tiled wall, wooden floor, fairy lights, the hanging sign and the pixel wall buttons (Log food, Account). The page is built from navy menu windows: a white double border, an inner blue rule, and a title plate across the top edge, with pixel figures throughout. The logic is unchanged: rings, the forgiving streak, awards, the cheer and widget sync.

| Tab | What it shows |
|---|---|
| **Status** | **Player card:** the mascot in a frame, your name, a kitchen title, the level in gold pixel digits, a segmented XP bar, and the streak and trophy counters with flame and trophy sprites. **Today:** the three rings drawn in pixels (Fuel outside, then Protein, then Fibre), with pixel figures and Done or Over. Below, the week as seven small pixel rings to tap through. **Stats:** all-time meals, days logged, average energy, protein and fibre, and total XP, like attributes on a status screen |
| **Quests** | **Daily quests** (close Fibre, reach protein, log three meals) and **weekly quests** (log 6 of 7 days, three full-circle days, Fibre on 4 days). Each has a check box, its XP reward in gold and a segmented progress bar. **Achievements:** gold trophies earned, grey ones locked with their progress |
| **Records** | The period as menu entries (Today, 7 days, 30 days, All time). Energy as a big pixel figure, a segmented bar against the goal and columns built from pixel blocks with a dotted goal line. Macros as a framed share bar and stat rows. Habits and the daily log table. Health with weight columns |

**The game layer** (`src/domain/nutrition-game.ts`, tested):
- **XP:** 10 per meal logged and 20 per ring closed.
- **Levels:** every 200 XP, with titles from Kitchen apprentice to Master chef.
- **The rule:** it only rewards logging and balance, never eating less. A ring closes on balance, and Fuel closes within 10% either side of the goal.

**Pixel pieces:**
- **Font:** a 3×5 bitmap font (`pixel-font.tsx`) for figures and short Latin labels. It drops thousands separators because a bitmap comma reads like a decimal point. Sentences stay in DM Sans, and Arabic falls back to the app font for figures and labels.
- **Rings:** pixel rings drawn cell by cell.
- **Bars and windows:** segmented bars, pixel-block columns, menu tabs with a gold cursor block, and an "achievement unlocked" toast.

## 6d. Stacks: one item per food

Several batches of one food in one place (bananas from two receipts) show as **one sprite with a count in its corner**, like an item stack in a game inventory:
- **Counted food** shows its total pieces ("5").
- **Weighed food** shows how many batches it has ("x2").

Places and the sign count foods, not batches. Search results list one row per food with the total. The item card shows the total and how many batches ("750 g · 2 batches · Pantry"); Used and Thrown away still take from the soonest batch first.

## 7. What's next

- A door-swing when opening the fridge, as one authored moment (with the animation skills).
- Groceries waiting on the counter after a receipt scan, with "Put away".
- Dragging food between places.
- A shopping-list magnet on the fridge.
- Seasonal touches in the window (rain, snow) and on the shelves.
