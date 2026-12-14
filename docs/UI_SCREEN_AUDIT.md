# Remi UI screen audit

See [the latest account and release checks](RELEASE_READINESS.md) for the follow-up to 03d00cf. Earlier capture counts and package hashes below describe previous builds.

14 December 2026 · Expo Router · main 6b530086b437523e20bc02ea2b85d6d154a725bb

See [native results and per-screen evidence](UI_VERIFICATION.md#galaxy-s26-ultra). The earlier web matrix is retained separately. Physical observations cover the installed review builds, with registration and password confirmation handled by the tester.

This is a review build. No row has final Android sign-off. The inventory comes from mobile-app/src/app and the runtime feature dispatcher. The route table includes the two layouts, native intent handler, single stack planner and all 16 explicit feature values. Source links point to the route or implementation. The evidence names are PNG stems in the [verification matrix](UI_VERIFICATION.md). A capture shows a rendered state. It cannot establish that every button or data mutation works.

The [form audit](FORM_SYSTEM_AUDIT.md) lists shared controls and their consumers. The [planner report](MEAL_PLAN_CRASH_REPORT.md) explains the removed duplicate route, current evidence and unresolved acceptance checks.

## Why the Kitchen disappeared

The scene, storage interiors, provider, store and routes survived from e83212d9f01c24950c36aebdac7f812fdb95ed43 to the consolidated baseline. The backend screen defaulted to list, required nonempty inventory to draw the scene, and placed the toggle under the nonempty branch. The storage route also suppressed empty shelves. A new or empty household reproduced this combination. No access to a specific returning user's records was needed. The reported account's selected household and prior preference remain unknown.

Ready now renders the preferred view even with zero stock. The room opens empty places. The list always offers a route back. Add Food opens inventory entry rather than the meal logger. The new key is remi.kitchen.view:<user id>. A valid installation-wide preference with no owner metadata is carried over once to the first restoring account. A pending read cannot override a later tap. An explicit list choice remains valid. Data is never transferred by that preference.

Membership is revalidated. With no memberships the client creates a household using the device time zone. Selection is keyed by backend and user. Concurrent lookups share resolution within an identity revision. Network, authentication, access denial and setup failures have separate recovery states. Offline snapshots require a matching user, backend and selected household. A sign-in to the isolated API created one household. A second login to the same account recovered five stock records. The production database was not used for the test.

## Shared checks by screen family

Each row below inherits the checks and open risks for its family. The route-specific column records an observation or a check to finish. Some are risks identified from code, not reproduced defects. All native insets, keyboard, large font and TalkBack checks remain open.

|Family|Structure and spacing|Type|Icons|Light|Dark|Arabic and RTL|Insets and keyboard|
|---|---|---|---|---|---|---|---|
|Shell|Stack and glass bar, protect compact widths|Short labels with font fitting|Active and inactive outlines, pink plus|Paper glass and cobalt|Navy glass and lemon|Reverse tab order once, maintain selected indicator|Four safe edges, hide bar for keyboard|
|Tab|Responsive gutters and section gaps|Title, heading, value and caption|Tappable rows with trailing chevron|Lemon header and paper|Cobalt header, muted surfaces|Bidi counts, mirrored rows and end actions|Scrollable with floating bar clearance|
|Room|Keep artwork and usable short-screen scroll|Bounded sign type, full detail and accessible labels|Storage art, list, search and add|Warm tiles and wood|Indigo tiles, darker floor, original furniture|Translated shelf and expiry labels, logical sides|Inset-aware sign, reachable sheets and search|
|Auth|Scroll through long forms and errors|Flexible titles, readable labels and helper text|Google artwork, password visibility, back|Input outline and disabled contrast|Navy fields and visible placeholder|RTL labels, LTR credentials and codes|Four safe edges, header clearance, keyboard and submit|
|Market|Existing illustrated tools, form groups and sheet spacing|Wrap labels and measurement chips|Preserve illustrated methods and scan symbols|Green, cream and yellow|Dark selection surfaces, retained light illustration panels|Units, date fields, bidi product or URL content|Keyboard and gallery return, camera cutout and sheet bottom|
|Cook|Grid widths, ingredient rows and pinned actions|Recipe titles and long instructions|Step, save and serving controls|Readable selected steps|Contrast on thumbnail fallbacks|Keep user recipe text, translate actions, mirror paging|Scroll past fixed cooking controls|
|Bloom|Date rail, bounded charts and metrics|Numerals, units and chart labels|Preserve garden, water and achievement art|Bloom cream|Bloom night and muted panels|Arabic dates, measures, segment order and legends|Scrolling, footer, tabs and numeric keyboard|
|Stack|Grouped rows, editing and inline notices|Compact title and wrapped labels|Back, previous and next, selection|Primary, selected and warning states|Elevated cards and visible dividers|One row direction, technical inputs LTR|Top and bottom edges, focus and retry|
|Help|Grouped navigation and long reading views|Paragraph line height and secondary text|Back, chevron, links and disclosure|Distinct muted and disabled text|Card and error contrast|Arabic help copy, names and addresses preserved|Long content, attachment picker and multiline input|
|Account|Profile rows, choices and confirmations|Wrap names and security prompts|Google brand, navigation and red destructive actions|Borders and danger contrast|Modal surface and destructive colors|LTR identifiers, localized choices, RTL actions|Sheet and dialog clearance, keyboard open and closed|

## Route and feature matrix

Implementation status identifies a direct edit to a route or its imported screen, a shared change, or an open limitation. The screen family above supplies the detailed design and verification plan.

|Source or parameter|Family|Purpose and behavior|Finding or follow-up|Implementation|Rendered evidence|
|---|---|---|---|---|---|
|[+native-intent](../mobile-app/src/app/+native-intent.ts)|Shell|Routes shared URLs to import and passes ordinary paths through|External link dispatch needs a real share intent|Source only|-|
|[+not-found](../mobile-app/src/app/+not-found.tsx)|Shell|Explains invalid links and returns to Home|Generic framework fallback lacked bilingual recovery|Direct edits|not-found|
|[_layout](../mobile-app/src/app/_layout.tsx)|Shell|Restores session, coordinates launch, onboarding and root stack|Status icons over scene and theme transitions|Shared controls|login, home|
|[(tabs)/_layout](../mobile-app/src/app/%28tabs%29/_layout.tsx)|Shell|Four selectable tabs and the pink central action|RTL selection, inset clearance and keyboard overlap|Direct edits|home, kitchen, nutrition, more|
|[(tabs)/index](../mobile-app/src/app/%28tabs%29/index.tsx)|Tab|Greets, searches food and recipes, filters, sorts and opens suggestions|Sparse when nothing was due, no past-date summary. Added stock shortcut and past-date count|Direct edits|home, home-returning, sort-sheet, filter-sheet|
|[(tabs)/kitchen](../mobile-app/src/app/%28tabs%29/kitchen.tsx)|Room|Displays household items, switches views and searches or filters by place and expiry|Empty ready state hid art and switch. Restored room, scoped preferences and actionable failures|Direct edits|kitchen, empty-list, kitchen-stock, search-stock, stock-list, switched-list|
|[(tabs)/more](../mobile-app/src/app/%28tabs%29/more.tsx)|Tab|Opens profile, preferences, tools, help and destructive logout|Mirrored rows and destructive contrast. Retain red logout and confirmation|Direct edits|more, logout|
|[(tabs)/nutrition](../mobile-app/src/app/%28tabs%29/nutrition.tsx)|Bloom|Shows Today, daily rings, meal and water links and date selection|RTL segmented highlight and long metric labels|Direct edits|nutrition|
|[about](../mobile-app/src/app/about.tsx)|Help|Version, privacy, help, credits and team links|Logo proportions and chevron direction|Direct edits|about|
|[account-security](../mobile-app/src/app/account-security.tsx)|Account|Opens email, password and linked-login controls|Long security titles and keyboard on nested edits|Shared controls|account-security|
|[add](../mobile-app/src/app/add.tsx)|Market|Direct Add Studio URL|Unregistered tab previously landed on Home. Moved alias to stack|Direct edits|add|
|[add-ingredient](../mobile-app/src/app/add-ingredient.tsx)|Market|Matches catalogue, chooses quantity, unit, storage, dates and saves inventory|Location handoff, date entry and light-only storage selections|Direct edits|add-ingredient, select-unit, add-from-freezer, catalog-search|
|[connected-accounts](../mobile-app/src/app/connected-accounts.tsx)|Account|Lists Google connection, links or disconnects with last-method protection|Preserve logo and confirmation. Linked state observed on the Galaxy|Shared controls|connected-accounts|
|[contact](../mobile-app/src/app/contact.tsx)|Help|Searches help and opens requests, reports or suggestions|Tight Arabic lines, mail and icon ordering|Direct edits|contact|
|[cooked-it](../mobile-app/src/app/cooked-it.tsx)|Cook|Reviews servings, meal, amounts and ingredients before consumption|Long units and missing ingredient statuses need wrapping|Shared controls|cooked-it|
|[eating-plan](../mobile-app/src/app/eating-plan.tsx)|Bloom|Chooses plan and targets with guided, preview and manual paths|Dense selection, health warning and editable numeric values|Shared controls|eating-plan|
|[edit-profile](../mobile-app/src/app/edit-profile.tsx)|Account|Edits names and phone with validation|Keep phone LTR under Arabic labels and save reachable|Shared controls|edit-profile|
|[feature](../mobile-app/src/app/feature.tsx)|Stack|Resolves feature parameter or falls back to an unavailable entry|Variable header spacing. See dispatch table below|Shared controls|feature-settings|
|[food-diary](../mobile-app/src/app/food-diary.tsx)|Bloom|Browses dates and meals, repeats, edits or removes entries|Raw unit codes and English macro suffixes. Localized quantity, calories and protein|Direct edits|food-diary|
|[food-entry](../mobile-app/src/app/food-entry.tsx)|Market|Searches food for a meal, selects amount and meal|Distinguish meal logging from stocking. Show localized units|Direct edits|food-entry|
|[food/manual](../mobile-app/src/app/food/manual.tsx)|Market|Manual meal log entry|Used as an inventory target in error. Kitchen now opens inventory entry|Direct edits|food-manual|
|[food/[id]](../mobile-app/src/app/food/%5Bid%5D.tsx)|Room|Displays batch, quantity, dates, storage and stock actions|Ownership changes, stale batch errors and long metadata|Direct edits|food, stock-use, stock-discard, stock-count, stock-mistake, stock-metadata|
|[food/edit/[id]](../mobile-app/src/app/food/edit/%5Bid%5D.tsx)|Room|Opens batch detail with stock and metadata actions, or device form when configured|Backend branch previously stopped at an unavailable screen|Direct edits|food-edit|
|[forgot-password](../mobile-app/src/app/forgot-password.tsx)|Auth|Submits email recovery request|Clipped header, LTR email, keyboard and retry|Shared controls|forgot-password|
|[garden](../mobile-app/src/app/garden.tsx)|Bloom|Shows growth, levels, streak and XP from recorded progress|Compact milestone labels and contrast on garden artwork|Direct edits|garden|
|[health](../mobile-app/src/app/health.tsx)|Stack|Shows profile, nutrition, goal, condition, allergy and diet settings|Multistep adult confirmation, long labels and numeric fields|Shared controls|health|
|[help-faq](../mobile-app/src/app/help-faq.tsx)|Help|Expands frequently asked questions by topic|Disclosure direction and multiline questions|Direct edits|help-faq|
|[help-guide](../mobile-app/src/app/help-guide.tsx)|Help|Browses guide topics and opens instructions|Row alignment and wrapped steps|Direct edits|help-guide|
|[help-search](../mobile-app/src/app/help-search.tsx)|Help|Filters guides and FAQ, opens results|Query direction, focus and empty search|Shared controls|help-search|
|[hydration](../mobile-app/src/app/hydration.tsx)|Bloom|Logs water, selects date, edits goal or default amount and removes events|Double RTL reversal and raw measurement labels|Direct edits|hydration|
|[image-credits](../mobile-app/src/app/image-credits.tsx)|Help|Lists artwork sources and external links|Long source names, URLs and attribution links|Direct edits|image-credits|
|[import-recipe](../mobile-app/src/app/import-recipe.tsx)|Market|Reads URL or shared page, previews and saves recipe|Mixed-direction URL paste and preview|Direct edits|import-recipe|
|[legal](../mobile-app/src/app/legal.tsx)|Auth|Displays privacy or terms by doc parameter|Dense Arabic paragraphs and long scroll|Shared controls|legal, legal-terms|
|[login](../mobile-app/src/app/login.tsx)|Auth|Email or username sign-in, Google exchange and recovery|Header clipping and unlinked Google flow. Add verified completion or password proof|Direct edits|login|
|[onboarding](../mobile-app/src/app/onboarding.tsx)|Auth|Collects household size, diets, goals and recipes, or skips|Persistent CTA and multistep selections on compact screens|Shared controls|onboarding, onboarding-people|
|[place/[place]](../mobile-app/src/app/place/%5Bplace%5D.tsx)|Room|Opens fridge, freezer, pantry, counter or other, selects food, uses, discards or moves stock|Empty shelves were suppressed. Restore interior, controls and live quick sheet|Direct edits|fridge, place-freezer, place-pantry, place-counter, place-other, fridge-stock, stock-sheet|
|[plan](../mobile-app/src/app/plan.tsx)|Stack|Navigates days and meal slots, selects, edits or removes a plan|[Week navigation, editor and redirect investigation](MEAL_PLAN_CRASH_REPORT.md)|Native QA and isolated writes|plan|
|[privacy-account](../mobile-app/src/app/privacy-account.tsx)|Account|Privacy policy, data export, body data and deletion confirmation|Destructive hierarchy and long confirmation text|Shared controls|privacy-account, delete-dialog|
|[progress](../mobile-app/src/app/progress.tsx)|Bloom|Selects periods and shows history, charts and goal progress|Sparse data labels and RTL legends|Direct edits|progress|
|[quick-add](../mobile-app/src/app/quick-add.tsx)|Market|Opens kitchen, shopping and meal tools including typed or spoken purchases|Tab order, icon tap areas and disabled methods|Direct edits|quick-add|
|[quick-log](../mobile-app/src/app/quick-log.tsx)|Bloom|Meal logging sheet with search and manual actions|Bottom inset, compact CTA labels and dismissal|Direct edits|quick-log|
|[quick-shopping](../mobile-app/src/app/quick-shopping.tsx)|Market|Builds quick list and routes to shopping|Keyboard, quantity and empty-list alignment|Direct edits|quick-shopping|
|[receipt](../mobile-app/src/app/receipt.tsx)|Market|Camera or gallery intake, OCR matching, selection and review before writing|Permission, category labels, totals and unmatched-line review|Direct edits|receipt|
|[recipes/[id]](../mobile-app/src/app/recipes/%5Bid%5D.tsx)|Cook|Reads real recipe, adjusts servings and opens cooking or shopping|Mixed title direction and ingredient list alignment|Shared controls|recipe|
|[reset-password](../mobile-app/src/app/reset-password.tsx)|Auth|Validates recovery token and password confirmation|Password reveal, error and keyboard overflow|Shared controls|reset-password|
|[scan](../mobile-app/src/app/scan.tsx)|Market|Camera permission, barcode lookup, product review and manual fallback|Camera overlay, close target and fallback contrast|Direct edits|scan|
|[signup](../mobile-app/src/app/signup.tsx)|Auth|Registers with consent, password or Google, then verifies identity|Long form, unavailable provider and inline validation|Direct edits|signup|
|[support-form](../mobile-app/src/app/support-form.tsx)|Help|General request, problem report or idea, with optional attachment and category|Category, private attachment check and retry-safe submission|Tested on isolated API, deployment pending|support-form, support-form-problem, support-form-idea, support-category|
|[support-requests](../mobile-app/src/app/support-requests.tsx)|Help|Filters tickets, opens messages and replies|Scoped inbox, pagination, sender labels, retry-safe messages and translated errors|Tested on isolated API, deployment pending|support-requests|
|[team](../mobile-app/src/app/team.tsx)|Help|Lists six members, roles and configured links|Bilingual names and disabled link contrast|Direct edits|team|
|[verify-email-code](../mobile-app/src/app/verify-email-code.tsx)|Auth|Accepts email verification digits and resends code|LTR code entry, Arabic digits, timers and scrolling|Shared controls|verify-email-code|
|[/feature?feature=chat](../mobile-app/src/screens/assistant-screen.tsx)|Stack|Kitchen assistant reads inventory and suggestions for prompts|Long replies, input and offline outcomes|Direct edits|feature-chat|
|[/feature?feature=leftovers](../mobile-app/src/screens/leftovers-screen.tsx)|Cook|Filters leftover records and opens cooking actions|Status chips and empty navigation|Direct edits|feature-leftovers|
|[/feature?feature=contact](../mobile-app/src/screens/contact-screen.tsx)|Help|Contact alias|Same shared contact controls|Direct edits|feature-contact|
|[/feature?feature=photos](../mobile-app/src/screens/intake-photos-screen.tsx)|Market|Archives photos, opens receipt review or manual Add Food|Inventory link previously pointed at consumption|Direct edits|feature-photos|
|[/feature?feature=notifications](../mobile-app/src/screens/connected-notifications-screen.tsx)|Stack|Reviews inbox and reminder preferences|Long switches and delivery settings|Direct edits|feature-notifications|
|[/feature?feature=community](../mobile-app/src/screens/connected-household-screen.tsx)|Stack|Compatibility alias for household|Same household roles, invitation and owner controls|Direct edits|feature-community|
|[/feature?feature=household](../mobile-app/src/screens/connected-household-screen.tsx)|Stack|Selects kitchen, invites and manages members, transfer or removal|Selection must invalidate earlier household data|Direct edits|feature-household|
|[/feature?feature=health](../mobile-app/src/screens/connected-health-screen.tsx)|Stack|Connected health alias|Same multi-section goal and profile controls|Direct edits|feature-health|
|[/feature?feature=remi-device](../mobile-app/src/screens/connected-remi-device-screen.tsx)|Stack|Pairs device using a code|LTR pairing value and feedback, hardware pending|Direct edits|feature-remi-device|
|[/feature?feature=about](../mobile-app/src/screens/about-screen.tsx)|Help|About alias|Same version and reference links|Direct edits|feature-about|
|[/feature?feature=shopping](../mobile-app/src/screens/connected-shopping-screen.tsx)|Market|Filters by aisle and status, opens editor, checks items, adds plan and manages list|Bottom sheet, search, Arabic default list name, confirmation and scoped cache|Direct edits|feature-shopping, shopping-add|
|[/feature?feature=planner](../mobile-app/src/screens/connected-planner-screen.tsx)|Stack|Planner alias|Same date and meal navigation|Direct edits|feature-planner|
|[/feature?feature=recipes](../mobile-app/src/screens/connected-recipes-screen.tsx)|Cook|Searches and browses recipes, personal recipes and import|Grid width, filter labels, status and no-match actions|Direct edits|feature-recipes|
|[/feature?feature=profile](../mobile-app/src/screens/profile-screen.tsx)|Account|Account information, inline profile edit, verification, security and Google settings|Unavailable placeholder replaced with connected accounts link|Direct edits|feature-profile, profile-edit-sheet|
|[/feature?feature=cooking](../mobile-app/src/screens/feature-preview-screen.tsx)|Cook|Explains cooking and opens recipe choice|Back and primary actions under RTL|Direct edits|feature-cooking|
|[/feature?feature=settings](../mobile-app/src/screens/feature-preview-screen.tsx)|Account|Changes language, system or explicit appearance, sound and haptics|In-place switch alignment and persisted selections|Direct edits|feature-settings, switch-language, switch-theme|
|[cooking/[id]](../mobile-app/src/app/cooking/%5Bid%5D.tsx)|Cook|Steps, ingredients, progress and completion|RTL paging, navigation and long user-entered instructions|Shared controls|cooking|

## Additional navigation and inline states

- Startup covers preference hydration, auth restoration, onboarding, signed-out redirects, post-login launch, offline banner, error boundary, not-found recovery, hardware back and reduced-motion transitions. The share intent and native lifecycle remain untested.
- Auth covers login, signup, provider cancellation, unlinked-account preview, verified profile completion, password proof for linking, conflict, expired challenge, reset, verify, resend and cooldown. The tester confirmed both Google registration and password proof on the Galaxy. No credential entry was automated.
- Onboarding covers introduction, household size, diet, goals, recipe selection, completion, skip and retry. Home covers search results, cuisine, sort, filters, recommendations, urgency and shopping results. Kitchen refreshes ready stock on focus so other household members’ changes are visible. Kitchen covers scene, list, loading, error, offline, empty, expiring, expired, storage filters, sorting, search, detail, movement and refresh.
- Add Studio has Kitchen, Shopping and Recipes selections, typed or spoken purchase review, manual food, barcode permission and product review, receipt camera/gallery, matching, skipped lines and quantity correction. Photo archive and quick list use their own paths. Native permission dialogs and OS pickers are outside the JSX inventory.
- Shopping includes list and aisle views, status tabs, editor, quantity, removal and completion. Planning includes date, slot, recipe and meal actions. Recipes include browse, personal collection, import preview, details, servings, cooking method and ingredients, completion, stock removal and leftovers.
- Nutrition includes Today, Progress, Garden, achievements, XP, streak and quest information where implemented, selected date and period, hydration preferences and events, diary repeat/edit/remove, guided or manual targets, preview and adult confirmation. No progress was simulated.
- Other states include assistant replies, reminder channels, household selection and invitation, membership controls, device pairing, profile fields, login methods, security edits, data export, body data removal, account deletion, language, appearance, sound, haptics, FAQ, support category, attachment, request statuses, reply and logout. Unknown feature values use the fallback in feature-preview-screen.
- The inventory flag defaults to backend. Legacy device branches and unlinked components are retained. Their existence in source does not prove current reachability. Conditional views, native prompts and error states without an evidence row remain open.

## Dialog, overlay and sheet source inventory

Direct JSX mount sites and native Alert calls, including shared implementations and retained legacy branches. File line references describe the review build. Counts include callers and definitions.

|File|Surface|Mount sites|
|---|---|---|
|[app/food-diary.tsx](../mobile-app/src/app/food-diary.tsx)|Meal deletion confirmation|Alert.alert L91|
|[app/quick-log.tsx](../mobile-app/src/app/quick-log.tsx)|Meal type and log options|Modal L27|
|[app/_layout.tsx](../mobile-app/src/app/_layout.tsx)|Launch handoff|LaunchOverlay L100|
|[components/backend-stock-actions.tsx](../mobile-app/src/components/backend-stock-actions.tsx)|Used, discard, fix count and mistaken batch confirmation|FormSheet L121|
|[components/recipe-browse.tsx](../mobile-app/src/components/recipe-browse.tsx)|Recipe sort and filter|Modal L103|
|[screens/account-security-screen.tsx](../mobile-app/src/screens/account-security-screen.tsx)|Email and password editor|FormSheet L116|
|[screens/bloom-hydration-screen.tsx](../mobile-app/src/screens/bloom-hydration-screen.tsx)|Water failure and delete confirmation|Alert.alert L41, Alert.alert L44, Alert.alert L45, Alert.alert L45, Alert.alert L46, Alert.alert L47|
|[screens/bloom-nutrition-screen.tsx](../mobile-app/src/screens/bloom-nutrition-screen.tsx)|Quick hydration error|Alert.alert L122|
|[screens/connected-household-screen.tsx](../mobile-app/src/screens/connected-household-screen.tsx)|Leave, member removal or transfer confirmation|Alert.alert L27|
|[screens/connected-planner-screen.tsx](../mobile-app/src/screens/connected-planner-screen.tsx)|Add, edit or replace meal and confirm removal|Alert.alert L128, FormSheet L373|
|[screens/connected-recipes-screen.tsx](../mobile-app/src/screens/connected-recipes-screen.tsx)|Household recipe removal|Alert.alert L103|
|[screens/connected-shopping-screen.tsx](../mobile-app/src/screens/connected-shopping-screen.tsx)|Shopping item sheet, quantity and list actions|Alert.alert L247, FormSheet L435, Alert.alert L701|
|[screens/food-detail-screen.tsx](../mobile-app/src/screens/food-detail-screen.tsx)|Device food confirmation|ConfirmDialog L78|
|[screens/home-screen.tsx](../mobile-app/src/screens/home-screen.tsx)|Sort or filter selector|BrowseSheet L154|
|[screens/kitchen-place-screen.tsx](../mobile-app/src/screens/kitchen-place-screen.tsx)|Live shelf item card and move actions|Modal L59, QuickSheet L136|
|[screens/kitchen-screen.tsx](../mobile-app/src/screens/kitchen-screen.tsx)|Device inventory panel|Modal L60|
|[screens/more-screen.tsx](../mobile-app/src/screens/more-screen.tsx)|Logout, busy and retry|ActionConfirmDialog L131|
|[screens/nutrition-screen.tsx](../mobile-app/src/screens/nutrition-screen.tsx)|Legacy achievement toast|AchievementToast L174|
|[screens/planner-screen.tsx](../mobile-app/src/screens/planner-screen.tsx)|Legacy planner selector|Modal L112|
|[screens/privacy-account-screen.tsx](../mobile-app/src/screens/privacy-account-screen.tsx)|Delete with password confirmation|DeleteAccountDialog L93, FormSheet L126|
|[screens/profile-screen.tsx](../mobile-app/src/screens/profile-screen.tsx)|Profile edit, validation and failure alerts|EditSheet L221, Alert.alert L391, Alert.alert L397, FormSheet L515|
|[screens/shopping-screen.tsx](../mobile-app/src/screens/shopping-screen.tsx)|Legacy shopping editor|Modal L77|
|[components/ui/action-confirm-dialog.tsx](../mobile-app/src/components/ui/action-confirm-dialog.tsx)|Shared destructive confirmation|Modal L42|
|[components/ui/confirm-dialog.tsx](../mobile-app/src/components/ui/confirm-dialog.tsx)|Shared confirmation|Modal L16|
|[components/ui/form-field.tsx](../mobile-app/src/components/ui/form-field.tsx)|Expandable calendar and time controls|TemporalPicker L160|
|[components/ui/form-sheet.tsx](../mobile-app/src/components/ui/form-sheet.tsx)|Shared modal and category radio selector|Modal L27, FormSheet L232|

## GraphQL operation inventory

The TypeScript syntax scan parsed string literals and non-interpolated templates against backend/schema.graphql. Two onboarding placeholders were excluded. All 104 operation occurrences validated against the rebuilt schema, including the support capability query and the three formerly missing operations. This is a static contract check. Composed queries, runtime authorization and persistence need separate integration coverage. No changes to the original database schema were made.

|Client source|Operations|
|---|---|
|app/food-diary.tsx|Diary, UpdateDiary, RemoveDiary|
|components/inventory-metadata-editor.tsx|EditMetadata|
|screens/assistant-screen.tsx|HelperStock, HelperRecipes, HelperRecipe|
|screens/bloom-hydration-screen.tsx|hydrationRecords, hydrationPreference, logHydration, updateHydration, removeHydration, removeHydration, setHydrationPreference|
|screens/bloom-nutrition-screen.tsx|LogWater|
|screens/connected-accounts-screen.tsx|googleAccountLinked, unlinkGoogleAccount, beginGoogleLink, linkGoogleAccount|
|screens/connected-health-screen.tsx|hydrationPreference, setHydrationPreference, LogFood, Preferences, RemoveAllergy, Conditions, healthConditions, Conditions|
|screens/connected-household-screen.tsx|myHouseholds, householdMembers, householdInvitations, RemoveMember, Transfer, Invite, Revoke, Accept, leaveHousehold|
|screens/connected-notifications-screen.tsx|Updates, notificationPreferences, ReadNotification, Preference|
|screens/connected-planner-screen.tsx|RemoveMeal|
|screens/connected-recipes-screen.tsx|NewList, AddIngredient|
|screens/connected-remi-device-screen.tsx|PairDevice|
|screens/connected-shopping-screen.tsx|CheckShopping, RemoveShopping, EditShoppingQuantity, NewList, AddShopping, FinishList|
|screens/intake-photos-screen.tsx|KitchenPhotos, KitchenPhotos|
|screens/kitchen-place-screen.tsx|MoveFood|
|screens/nutrition-screen.tsx|Nutrition|
|screens/onboarding-screen.tsx|myProfile, Prefs|
|screens/support-form-screen.tsx|SupportAvailable, submitSupportRequest|
|screens/support-requests-screen.tsx|SupportHistory, replyToSupportRequest|
|services/active-household-service.ts|CreateHousehold|
|services/auth-service.ts|Register, RegistrationReferences, RequestPasswordReset, ResetPassword, Login, Me, RefreshAccessToken, Logout, DeleteAccount, beginGoogleLogin, GoogleRegister, GoogleProfile, GoogleLinkLogin, GoogleLogin|
|services/backend-add-food.ts|AddFoodCatalog, AddKitchenFood|
|services/body-data.ts|SaveProfile, SaveGoal, RecordBodyDataConsent|
|services/cooked-it.ts|LogCookedMeal|
|services/eating-plan-api.ts|DeleteBodyData, SetHideNutritionNumbers|
|services/email-verification.ts|RequestEmailVerificationCode, VerifyEmailCode|
|services/food-log.ts|LogFood|
|services/households-service.ts|MyHouseholds|
|services/intake-media.ts|KitchenImageTicket, ConfirmKitchenImage|
|services/inventory-catalog-names.ts|CatalogArabicNames|
|services/kitchen-api.ts|FoodChoices, Plans, shoppingLists|
|services/nutrition-targets.ts|DailyBloom, NutritionGoal|
|services/password-reset.ts|VerifyPasswordResetCode|
|services/plan-shopping.ts|NewPlan, Plan, NewList, AddPlanned|
|services/push-registration.ts|RegisterDevice|
|services/receipt-api.ts|ReceiveReceipt|
|services/recipe-import-api.ts|ArchiveRecipe|
|components/account/password-access.tsx|PasswordAccess|

### Account JSON contracts

The mobile contract file lives outside the literal scan. These results use the candidate schema. The eight operations validate against the generated API schema. See [release checks](RELEASE_READINESS.md) for native and integration evidence.

|Contract|Status|
|---|---|
|profile|Schema match|
|update|Schema match|
|changeEmail|Schema match|
|changePassword|Schema match|
|exportData|Schema match|
|requestAvatar|Schema match|
|confirmAvatar|Schema match|
|removeAvatar|Schema match|
