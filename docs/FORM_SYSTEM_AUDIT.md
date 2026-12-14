# Form system audit

See [the latest account and release checks](RELEASE_READINESS.md) for the follow-up to 03d00cf. Earlier capture counts and package hashes below describe previous builds.

14 December 2026 · Draft PR 40

## Shared controls

The theme owns input surfaces, focus borders, disabled text, heights, spacing and radius. English uses DM Sans and Arabic uses IBM Plex Sans Arabic. FormField preserves the caller’s input props and ref, enables native font padding, and keeps numbers, email, phone and passwords readable in LTR. Password visibility is local to each field. FieldGroup announces validation and keeps hints with the input. Date and time controls allow text entry and inline picking. SearchField and the authentication inputs retain feature-specific behavior on the same palette.

FormSheet puts the heading, handle, cancel action, scrolling body and optional action footer in a single modal. The Android keyboard reduces its available height. The shared selector opens a radio group, and controls use accessible selected, checked or disabled states. QuantityStepper accepts localized editable quantities and exposes separate increment and decrement actions. Inventory keeps three decimal places. Meal Plan sends up to two without rounding valid user input. The shopping sheet searches the live catalogue, offers existing lists or a first-list name, keeps supported units and uses a separate quantity edit path. Stock correction still allows a zero balance.

Existing camera, image-library, attachment, voice, barcode, switch, checkbox, chip and segmented controls retain their feature integrations. The pixel Kitchen search and illustrated Fresh Market quantity field use specialized native inputs. Their presentation is deliberately local. Review of every optional control with assistive technology remains open.

## Evidence key

The table lists TSX call sites, including shared and legacy components. A mode count means a Galaxy entry capture exists for the named surface in the [device matrix](ANDROID_DEVICE_QA.md). It does not verify every field, expanded state, mutation or shortcut. Sources without direct entry evidence remain open. Some feature paths can show an empty state or access guard. See [Meal Plan findings](MEAL_PLAN_CRASH_REPORT.md) for the native interaction and isolated database checks.

The isolated API supports password capability, name and phone updates, email change with verification reset, and password change with current password proof and session revocation. The local API now includes these operations. Passwordless accounts are not asked for a current password. Google linking never substitutes for Remi verification. Avatar and export now have authenticated endpoints and native confirmation sheets. No user account data was edited in this pass.

|Source|Controls used|Implementation|Native entry evidence|
|---|---|---|---|
|[app/food-diary.tsx](../mobile-app/src/app/food-diary.tsx)|Chip, FormField|Shared inputs or feature controls|food-diary · 4/4|
|[app/quick-log.tsx](../mobile-app/src/app/quick-log.tsx)|Feature action|Shared inputs or feature controls|quick-log · 4/4|
|[components/appearance-controls.tsx](../mobile-app/src/components/appearance-controls.tsx)|Segmented|Shared inputs or feature controls|feature-settings · 4/4|
|[components/auth-ui.tsx](../mobile-app/src/components/auth-ui.tsx)|TextInput|Auth controls|Source only|
|[components/backend-stock-actions.tsx](../mobile-app/src/components/backend-stock-actions.tsx)|FormSheet, FormField, FieldGroup, Chip|Shared sheet or selector|Source only|
|[components/feel-controls.tsx](../mobile-app/src/components/feel-controls.tsx)|Switch, SettingSwitch|Shared inputs or feature controls|feature-settings · 4/4|
|[components/food-card.tsx](../mobile-app/src/components/food-card.tsx)|ManagedFoodPhoto|Shared inputs or feature controls|Source only|
|[components/food-photo-field.tsx](../mobile-app/src/components/food-photo-field.tsx)|ManagedFoodPhoto|Shared inputs or feature controls|Source only|
|[components/hide-nutrition-numbers.tsx](../mobile-app/src/components/hide-nutrition-numbers.tsx)|Switch|Shared inputs or feature controls|Source only|
|[components/inventory-metadata-editor.tsx](../mobile-app/src/components/inventory-metadata-editor.tsx)|Chip, FormField|Shared inputs or feature controls|Source only|
|[components/language-controls.tsx](../mobile-app/src/components/language-controls.tsx)|Segmented|Shared inputs or feature controls|feature-settings · 4/4|
|[components/recipe-browse.tsx](../mobile-app/src/components/recipe-browse.tsx)|SegmentButton, Chip|Shared inputs or feature controls|Source only|
|[components/voice-food-log.tsx](../mobile-app/src/components/voice-food-log.tsx)|VoiceInput, Chip, FormField|Shared inputs or feature controls|Source only|
|[screens/account-security-screen.tsx](../mobile-app/src/screens/account-security-screen.tsx)|FormSheet, FormField|Shared sheet or selector|account-security · 4/4|
|[screens/assistant-screen.tsx](../mobile-app/src/screens/assistant-screen.tsx)|Chip, FormField|Shared inputs or feature controls|feature-chat · 4/4|
|[screens/auth-screen.tsx](../mobile-app/src/screens/auth-screen.tsx)|AuthInput, AuthCheckbox|Auth controls|QA password login|
|[screens/backend-add-food-screen.tsx](../mobile-app/src/screens/backend-add-food-screen.tsx)|BackendAddFoodForm, SearchField, FieldGroup, TextInput, Chip, FormField|Illustration-specific inline control|add-ingredient · 4/4|
|[screens/backend-kitchen-screen.tsx](../mobile-app/src/screens/backend-kitchen-screen.tsx)|SearchField, Chip|Shared inputs or feature controls|kitchen · 4/4|
|[screens/backend-recipes-screen.tsx](../mobile-app/src/screens/backend-recipes-screen.tsx)|RefreshControl|Shared inputs or feature controls|feature-recipes · 4/4|
|[screens/bloom-garden-screen.tsx](../mobile-app/src/screens/bloom-garden-screen.tsx)|ScopeSwitch|Shared inputs or feature controls|garden · 4/4|
|[screens/bloom-hydration-screen.tsx](../mobile-app/src/screens/bloom-hydration-screen.tsx)|FormField|Shared inputs or feature controls|hydration · 4/4|
|[screens/bloom-nutrition-screen.tsx](../mobile-app/src/screens/bloom-nutrition-screen.tsx)|RefreshControl, NutritionSegments|Shared inputs or feature controls|nutrition · 4/4|
|[screens/bloom-progress-screen.tsx](../mobile-app/src/screens/bloom-progress-screen.tsx)|RangeSwitch|Shared inputs or feature controls|progress · 4/4|
|[screens/connected-accounts-screen.tsx](../mobile-app/src/screens/connected-accounts-screen.tsx)|FormField|Shared inputs or feature controls|connected-accounts · 4/4|
|[screens/connected-health-screen.tsx](../mobile-app/src/screens/connected-health-screen.tsx)|FormField, Chip|Shared inputs or feature controls|feature-health · 4/4|
|[screens/connected-household-screen.tsx](../mobile-app/src/screens/connected-household-screen.tsx)|FormField|Shared inputs or feature controls|feature-household · 4/4|
|[screens/connected-notifications-screen.tsx](../mobile-app/src/screens/connected-notifications-screen.tsx)|Chip|Shared inputs or feature controls|feature-notifications · 4/4|
|[screens/connected-planner-screen.tsx](../mobile-app/src/screens/connected-planner-screen.tsx)|FormSheet, Chip, SearchField, QuantityStepper|Shared sheet or selector|plan · 4/4|
|[screens/connected-recipes-screen.tsx](../mobile-app/src/screens/connected-recipes-screen.tsx)|SearchField, FormField|Shared inputs or feature controls|feature-recipes · 4/4|
|[screens/connected-remi-device-screen.tsx](../mobile-app/src/screens/connected-remi-device-screen.tsx)|FormField|Shared inputs or feature controls|feature-remi-device · 4/4|
|[screens/connected-shopping-screen.tsx](../mobile-app/src/screens/connected-shopping-screen.tsx)|FormSheet, FormField, FieldGroup, Chip, SearchField, QuantityStepper|Shared sheet or selector|feature-shopping · 4/4|
|[screens/cooked-it-screen.tsx](../mobile-app/src/screens/cooked-it-screen.tsx)|MealForm, FormField, Chip, AmountField|Shared inputs or feature controls|cooked-it · 4/4|
|[screens/cooking-screen.tsx](../mobile-app/src/screens/cooking-screen.tsx)|Chip|Shared inputs or feature controls|feature-cooking · 4/4|
|[screens/eating-plan-screen.tsx](../mobile-app/src/screens/eating-plan-screen.tsx)|Chip, FormField, FieldGroup|Shared inputs or feature controls|eating-plan · 4/4|
|[screens/edit-profile-screen.tsx](../mobile-app/src/screens/edit-profile-screen.tsx)|FormField|Shared sheet or selector|edit-profile · 4/4|
|[screens/email-verification-screen.tsx](../mobile-app/src/screens/email-verification-screen.tsx)|AuthInput|Auth controls|Source only|
|[screens/feature-preview-screen.tsx](../mobile-app/src/screens/feature-preview-screen.tsx)|IntakePhotosScreen, LanguageControls, AppearanceControls, FeelControls|Shared inputs or feature controls|Source only|
|[screens/food-detail-screen.tsx](../mobile-app/src/screens/food-detail-screen.tsx)|ManagedFoodPhoto|Shared inputs or feature controls|Source only|
|[screens/food-entry-chooser.tsx](../mobile-app/src/screens/food-entry-chooser.tsx)|FoodPhotoField|Shared inputs or feature controls|food-entry · 4/4|
|[screens/food-form-screen.tsx](../mobile-app/src/screens/food-form-screen.tsx)|FoodForm, FormField, FieldGroup, Chip, FormDisclosure, FoodPhotoField|Shared inputs or feature controls|food-manual · 4/4|
|[screens/food-log-screen.tsx](../mobile-app/src/screens/food-log-screen.tsx)|FormField, Chip|Shared inputs or feature controls|Source only|
|[screens/forgot-password-screen.tsx](../mobile-app/src/screens/forgot-password-screen.tsx)|AuthInput|Auth controls|Source only|
|[screens/help-faq-screen.tsx](../mobile-app/src/screens/help-faq-screen.tsx)|FormField|Shared inputs or feature controls|help-faq · 4/4|
|[screens/help-search-screen.tsx](../mobile-app/src/screens/help-search-screen.tsx)|FormField|Shared inputs or feature controls|help-search · 4/4|
|[screens/home-screen.tsx](../mobile-app/src/screens/home-screen.tsx)|SearchField, BrowseSheet|Shared inputs or feature controls|home · 4/4|
|[screens/import-recipe-screen.tsx](../mobile-app/src/screens/import-recipe-screen.tsx)|FormField, Stepper|Shared inputs or feature controls|import-recipe · 4/4|
|[screens/intake-photos-screen.tsx](../mobile-app/src/screens/intake-photos-screen.tsx)|PhotosBody, FoodPhotoField|Shared inputs or feature controls|feature-photos · 4/4|
|[screens/intake-receipt-screen.tsx](../mobile-app/src/screens/intake-receipt-screen.tsx)|FoodPhotoField, VoiceInput, FormField, Chip|Shared inputs or feature controls|receipt · 4/4|
|[screens/kitchen-place-screen.tsx](../mobile-app/src/screens/kitchen-place-screen.tsx)|Chip, QuickSheet|Shared inputs or feature controls|place-fridge · 4/4|
|[screens/kitchen-screen.tsx](../mobile-app/src/screens/kitchen-screen.tsx)|SearchField, Chip|Legacy path retained|kitchen · 4/4|
|[screens/leftovers-screen.tsx](../mobile-app/src/screens/leftovers-screen.tsx)|Chip, FormField|Shared inputs or feature controls|Source only|
|[screens/onboarding-screen.tsx](../mobile-app/src/screens/onboarding-screen.tsx)|Chip|Shared inputs or feature controls|Source only|
|[screens/password-reset-screen.tsx](../mobile-app/src/screens/password-reset-screen.tsx)|AuthInput|Auth controls|Source only|
|[screens/planner-screen.tsx](../mobile-app/src/screens/planner-screen.tsx)|FormField, Chip|Legacy path retained|Source only|
|[screens/privacy-account-screen.tsx](../mobile-app/src/screens/privacy-account-screen.tsx)|FormField, FormSheet|Shared sheet or selector|privacy-account · 4/4|
|[screens/profile-screen.tsx](../mobile-app/src/screens/profile-screen.tsx)|EditSheet, FormSheet, FormField|Shared sheet or selector|feature-profile · 4/4|
|[screens/quick-shopping-screen.tsx](../mobile-app/src/screens/quick-shopping-screen.tsx)|FormField|Shared inputs or feature controls|quick-shopping · 4/4|
|[screens/receipt-screen.tsx](../mobile-app/src/screens/receipt-screen.tsx)|FoodPhotoField, FormField|Legacy path retained|receipt · 4/4|
|[screens/recipe-detail-screen.tsx](../mobile-app/src/screens/recipe-detail-screen.tsx)|StepToggle|Shared inputs or feature controls|Source only|
|[screens/recipes-screen.tsx](../mobile-app/src/screens/recipes-screen.tsx)|SearchField, Chip|Legacy path retained|Source only|
|[screens/scan-screen.tsx](../mobile-app/src/screens/scan-screen.tsx)|Chip, FormField|Shared inputs or feature controls|Source only|
|[screens/shopping-screen.tsx](../mobile-app/src/screens/shopping-screen.tsx)|SearchField, Chip, ShoppingCheckbox, FormField|Legacy path retained|Source only|
|[screens/support-form-screen.tsx](../mobile-app/src/screens/support-form-screen.tsx)|SupportForm, SelectField, FormField, Switch|Shared sheet or selector|support-form · 4/4|
|[screens/support-requests-screen.tsx](../mobile-app/src/screens/support-requests-screen.tsx)|FormField|Shared inputs or feature controls|support-requests · 4/4|
|[components/bloom/recipe-recommendation-card.tsx](../mobile-app/src/components/bloom/recipe-recommendation-card.tsx)|MetricChip|Shared inputs or feature controls|Source only|
|[components/kitchen/kitchen-scene.tsx](../mobile-app/src/components/kitchen/kitchen-scene.tsx)|TextInput|Illustration-specific inline control|kitchen · 4/4|
|[components/ui/core.tsx](../mobile-app/src/components/ui/core.tsx)|TextInput|Shared primitive|Source only|
|[components/ui/form-field.tsx](../mobile-app/src/components/ui/form-field.tsx)|FieldGroup, TextInput|Shared primitive|Source only|
|[components/ui/form-sheet.tsx](../mobile-app/src/components/ui/form-sheet.tsx)|FormField, FieldGroup, FormSheet|Shared primitive|Source only|
|[app/food/edit/[id].tsx](../mobile-app/src/app/food/edit/%5Bid%5D.tsx)|FoodFormScreen|Shared inputs or feature controls|Source only|
