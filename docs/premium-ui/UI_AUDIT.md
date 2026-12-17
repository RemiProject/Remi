# Current UI audit (baseline 78189d4)

Scope: the screens named in the premium UI specification plus bottom navigation, shared headers, icons and tokens. Source: a code audit of `mobile-app/src`. You chose to proceed without screenshots, so every size and string below comes from the code, not from a photo.

## Architecture inventory

| Area | Implementation |
|---|---|
| Routing | Expo Router. Tabs in `src/app/(tabs)/_layout.tsx` (`expo-router/ui` `Tabs`, `TabList`, `TabTrigger`): Home, Kitchen, Nutrition, More, plus a central Add button that pushes `/quick-add` |
| Tab bar | Custom floating glass capsule: `expo-blur` on Android, Liquid Glass on iOS, CSS blur on web. Lemon selected indicator, pink Add circle. Overlays content (`TAB_BAR_CLEARANCE = 84`), so screens must reserve space |
| Tokens | `src/theme/tokens.ts`: `palette`, `themes.light` / `themes.dark` (about 90 semantic keys), `typography`, `iconRoles`, `spacing`, `radii`, `layout` |
| **Parallel palette** | `components/bloom/bloom-theme` (`BLOOM`, `useBloomPalette`) plus inline hex values (`#197443`, `#FFDC55`, `#EAF5FF`, `#34415D`). Used by Add Studio, Add Ingredient, Shopping and the Kitchen scene. This is a second, undocumented design system |
| Primitives | `components/ui/core.tsx`: `AppText`, `PageHeader`, `Screen`, `Card`, `SectionHeader`, `Button`, `Badge`, `Chip`, `SearchField`, `EmptyState`, `ActionRow`, `Segmented`, `TextTabs`, `IconButton`, `IconTile`, `ListGroup`, `ListRow`. Also `form-field.tsx`, `form-sheet.tsx` (a keyboard-avoiding sheet with a footer), `back-button.tsx`, `confirm-dialog.tsx` |
| Studio primitives | `components/add-studio/add-studio-ui.tsx` (`StudioHeader`, `StudioPanel`, `StudioSection`, `StudioChoice`) and `add-studio-art.tsx` (7 multi-colour scenes) |
| Icons | `components/ui/icon.tsx`: one original outline family, 73 glyphs, stroke 1.8 (2.15 active), react-native-svg. Separate multi-colour art: Add Studio scenes, `StorageArt`, `GroceryArt`, receipt capture art |
| Fonts | DM Sans (regular, plus static Display / Heading / SemiBold instances) and IBM Plex Sans Arabic, loaded via `theme/fonts.tsx` |

## Screen findings

| Screen (file) | Findings |
|---|---|
| **Bottom navigation** (`(tabs)/_layout.tsx`) | The floating translucent bar overlays content, and every screen must pad for it. The blur costs on Android. The yellow selected pill competes with every other yellow control. Labels are 10–11 sp. The pink Add uses a fourth accent unrelated to the widgets |
| **Add Food Studio** (`quick-add-screen.tsx`) | Four text layers before the first action (28 px title, subtitle, 22 px "Start in the way that suits you", 15 px paragraph). Kitchen uses a 2 × 2 grid of 152 dp cards with 76 px art, 17 px bold titles and descriptions capped at two 12 px lines. Each card has a hard-coded pastel background that is the same in dark mode. The selected segment is solid yellow. "Close" is a text button. Bloom palette |
| **Add ingredient** (`backend-add-food-screen.tsx`) | The intro card (heading, caption and 80 px art) repeats the header. Search is not focused. Quantity uses separate − / + buttons with the label in a heading style. Unit is a secondary button that reveals a wall of chips. Storage is four 76 dp illustrated tiles in two rows, each with a fixed pastel background. Dates are two large secondary buttons opening an inline panel (previous/next day, YYYY-MM-DD field, Today, Clear). Save is green (`marketAction`) at the end of the scroll |
| **Shopping list** (`connected-shopping-screen.tsx`) | A green banner with 25 px heading and basket art. Three equal tiles (Add item / From meal plan / Quick list) with 13 px captions. Search. A segmented filter with a yellow selection. A yellow full-width button under each list. The `FormSheet` for adding is keyboard-aware but visually dense (field groups and chips) |
| **Receipt** (`intake-receipt-screen.tsx`) | 160 dp art panel, then "Snap. Review. Add." and a caption, then the photo field, then Read / Save image buttons, then the typed path. The primary action sits below the art |
| **Purchases (voice / typed)** (`intake-receipt-screen.tsx`, `mode=purchase`, `voice-input.tsx`) | A 132 px microphone illustration in a tinted panel, "What did you buy?", `VoiceInput`, then a multiline field and the unclear "Read this text" action. The speech service streams interim text but exposes **no audio level** |
| **Barcode** (`scan-screen.tsx`) | `expo-camera` `CameraView` (EAN-13/8, UPC-A/E), a permission button, typed-barcode fallback, a Say or type it route. **No torch control** exists |
| **Widgets settings** (`app/widgets.tsx`) | Privacy toggles are full-width primary (yellow) or secondary buttons with "· On/Off" text. Appearance uses chips. "Refresh or retry" is a prominent button. "Add to home screen" is five identical "+ Name" buttons. `tiles.pin()` returns whether the request was shown, not whether the widget was added |

## Cross-cutting issues

1. **Two palettes.** Hard-coded pastels ignore dark mode (`#EAF5FF`, `#FFF0EE` and `#FFF7D8` cards on Night).
2. **Yellow overuse.** Yellow appears on the selected tab, selected segment, selected filter, list button and toggle "on" state, so it no longer signals anything.
3. **Header drift.** `PageHeader`, `StudioHeader` (48 dp circular back), `ConnectedScreen` titles and the Add Studio's own header all differ in size, alignment and controls.
4. **Type weight.** 700/800 headings (`title` 28/700, `figure` 32/800, studio titles 17/700) sit next to 12–13 px body copy. Hierarchy comes from boldness rather than size and space.
5. **Wasted space.** Decorative intro cards and art come before the primary action on four of the screens.
6. **Icon mix.** Clean outline glyphs sit beside multi-colour scenes, and some concepts have no glyph at all (water, counter, retry).
7. **RTL.** The code is mostly logical (`direction` props, `rtl` icon flipping). The Add Studio grid aligns art with `flex-start` / `flex-end` by language. No hard-coded left/right positions were found on the target screens apart from the absolutely positioned tab bar.
