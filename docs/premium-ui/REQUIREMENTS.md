# REMI premium app UI: complete requirements

This file preserves the owner's instructions as given, in order:

- **A.** The original 29-section specification, verbatim.
- **B.** The final scope and coordination update, verbatim.
- **C.** The Part B approval and implementation instructions, verbatim.
- **D.** Decisions approved by the owner during the work.
- **E.** The checkpoint and handover instruction, as a summary.
- **F.** Known gaps in the record.

---

## A. REMI — PREMIUM APP UI, NAVIGATION & INTERACTION REDESIGN (original specification, verbatim)

### 01 — Role and objective

Act as a world-class principal product designer, UX architect, creative director and senior React Native engineer.

In addition to the previously requested premium Signature Widgets redesign, the owner now requests a substantial UI/UX refinement of the existing Remi application.

The attached screenshots represent actual screens from the currently installed application.

Study every screenshot carefully before proposing changes.

The current application is functional, but several interfaces feel visually heavy, inconsistent, insufficiently organized and less polished than a premium consumer product.

Your task is to improve information architecture, layout, navigation, interaction quality, typography, iconography and overall visual craftsmanship.

This is not a superficial recoloring exercise.

### 02 — Project context

Repository: RemiProject/Remi

Canonical workspace:
D:\Remi-Unified

Accepted baseline:
78189d4d6ebbebff1b590084cac25c1cdeb0de51

Coordinate this work with the previously requested premium widget redesign.

Preserve the accepted implementation and avoid parallel conflicting design systems.

Phase 3 must not start yet.

### 03 — Creative direction

Create a cohesive premium design language named:

**REMI SIGNATURE — Everyday Intelligence**

Remi should feel like a sophisticated combination of:

- A premium lifestyle application.
- A modern wellness product.
- An intelligent kitchen assistant.
- A beautifully organized personal productivity tool.
- An editorial food experience.

Use the level of visual craftsmanship associated with premium products such as Apple Health, Things 3, Airbnb, Gentler Streak, Kitchen Stories, Notion and modern Material 3 applications as inspiration.

Do not copy their interfaces or proprietary assets.

Remi must retain its own recognizable brand identity.

Prioritize:

- Visual clarity.
- Calm compositions.
- Refined typography.
- Excellent alignment.
- Meaningful spacing.
- Modern iconography.
- Effortless navigation.
- Useful interactions.
- Reduced cognitive load.
- Consistent design across the entire application.

Premium does not mean adding gradients, illustrations, shadows or decorative elements everywhere.

### 04 — Global design audit

Before changing implementation, audit the existing application.

Identify:

- Inconsistent headers.
- Excessively bold typography.
- Oversized decorative cards.
- Unnecessary explanatory paragraphs.
- Repeated actions.
- Inconsistent button shapes.
- Excessive use of yellow buttons.
- Poor spacing.
- Text clipping and truncation.
- Inconsistent icon styles.
- Inefficient navigation.
- Unnecessary modal transitions.
- Keyboard-related layout issues.
- Weak light and dark theme consistency.
- Poor Arabic typography or RTL alignment.
- Screens that require unnecessary taps.

Create an inventory of the actual screen components, shared design tokens, icon components and navigation implementation.

Do not blindly replace the existing architecture.

### 05 — Global iconography redesign

This is a major owner priority.

The existing icons and illustrations are not consistently modern, attractive or premium.

Establish a unified application-wide icon system.

Evaluate coherent icon families such as:

- Phosphor.
- Lucide.
- Material Symbols Rounded.
- Carefully designed original Remi icons.

Choose one primary visual family based on appearance, licensing, Expo compatibility, bundle cost and rendering quality.

Prefer an existing compatible dependency where appropriate.

Do not mix unrelated icon families without a justified design reason.

#### Icon design standards

- Consistent stroke widths.
- Refined rounded geometry.
- Optical alignment.
- Consistent visual scale.
- Recognizable metaphors.
- Strong contrast.
- Appropriate active and inactive variants.
- Accessible descriptions.
- Clear interaction states.
- RTL-aware directional icons.

Use modern functional icons instead of generic emoji, miscellaneous illustrations or mismatched artwork.

Icons must communicate their actual action.

Retain distinctive Remi illustrations only where they add real product value.

### 06 — Bottom navigation: highest visual priority

Redesign the existing bottom navigation system across the application.

Preserve its approved destinations and central Add functionality.

Inspect the existing navigation architecture and actual route behavior before proposing changes.

The navigation includes the existing Home, Kitchen, central Add, Nutrition and More destinations.

Develop a visually distinctive premium navigation bar with:

- Modern custom-selected icons.
- Refined active and inactive states.
- A clear selected destination.
- Elegant labels.
- A distinctive central Add action.
- Balanced icon and label alignment.
- Appropriate safe-area treatment.
- Excellent dark and light appearance.
- Subtle state transitions.
- Native-feeling interaction feedback.

Potential visual treatments include:

A. Refined floating navigation with controlled translucency.

B. Minimal integrated navigation with a selected pill indicator.

C. Signature Remi navigation with a sculptural central Add button.

Produce visual comparisons and recommend the strongest option.

#### Functional requirements

- Preserve navigation history.
- Preserve active-route detection.
- Preserve nested routes.
- Preserve existing deep links.
- Preserve central Add Studio behavior.
- Preserve back-button behavior.
- Preserve scroll and keyboard behavior.
- Preserve existing notification and widget destinations.
- Prevent navigation overlays from covering content.
- Preserve accessibility and minimum touch targets.

Do not replace working navigation with a decorative mockup.

Do not hide essential destinations simply to achieve a cleaner appearance.

### 07 — Shared headers and navigation controls

Unify page headers throughout the application.

The current screenshots show inconsistent header alignment, back-button treatments, title sizes and modal controls.

Create reusable header variants for:

- Standard screens.
- Detail screens.
- Modal screens.
- Full-screen workflows.
- Search interfaces.
- Settings.

Use:

- Consistent title hierarchy.
- Refined back arrows.
- Appropriate close controls.
- Balanced spacing.
- Consistent safe areas.
- Clearly positioned contextual actions.

Avoid unnecessarily large circular back buttons.

Maintain accessible hit areas without making the visible icon oversized.

### 08 — Typography system

The current typography feels too heavy in several screenshots.

Refine the existing typography using DM Sans and IBM Plex Sans Arabic where appropriate.

Establish shared roles:

- Display heading.
- Page title.
- Section title.
- Primary content.
- Secondary content.
- Metadata.
- Button label.
- Numerical metric.

Use a restrained mix of regular, medium and semibold weights.

Reserve bold typography for genuinely important information.

Avoid making every heading, label and action visually dominant.

Ensure good line heights, readable text and proper Arabic text shaping.

Support system font scaling.

Do not solve clipping by disabling accessibility settings.

### 09 — Color and surface refinement

Preserve Remi's established brand colors:

- Cobalt: #1734BE
- Lemon: #F8E45C
- Bloom: #ED2B8C
- Ivory: #FFFDF4
- Night: #0B1030
- Fresh Green: #218C50

Develop a sophisticated supporting semantic palette.

Separate:

- Application background.
- Primary surfaces.
- Secondary surfaces.
- Elevated surfaces.
- Input surfaces.
- Primary text.
- Secondary text.
- Dividers.
- Selected controls.
- Success.
- Warning.
- Error.
- Disabled controls.

Use Remi Lemon as a carefully controlled signature accent.

Do not make every active setting or action a large bright yellow rectangle.

Dark mode should feel intentionally art-directed, calm and premium.

Avoid placing large extremely bright pastel surfaces against dark backgrounds without a clear visual purpose.

Meet appropriate accessibility contrast requirements.

### 10 — Add Food Studio redesign

Reference the attached Kitchen, Shopping and Recipe screenshots.

The current screen contains large introductory headings, lengthy descriptions, oversized action cards and inconsistent vertical spacing.

Transform Add Food into an exceptionally organized everyday capture studio.

Consider a clearer title such as Add to Remi, while preserving accurate localized terminology.

#### Shared structure

- Compact premium header.
- Clear Kitchen, Shopping and Recipe segmented navigation.
- Short contextual guidance.
- Well-organized action choices.
- Modern recognizable icons.
- Clear primary and secondary actions.

#### Kitchen section

Preserve all four actions:

- Type an ingredient.
- Read a receipt.
- Scan a barcode.
- Say or type a purchase.

Create a refined composition that makes each capture method immediately recognizable.

Avoid large two-column cards that waste space or truncate descriptions.

Explore compact editorial rows, carefully structured action tiles or an asymmetric composition.

Do not force an identical layout across every category.

#### Shopping section

Preserve:

- Add a needed item.
- Write a quick list.
- Open household list.

Improve the visual distinction between private device-only lists and shared household lists.

Reduce unnecessary explanatory text while keeping the distinction understandable.

#### Recipe section

Preserve:

- Importing a supported recipe link.
- Existing personal recipe behavior.
- Recipe review before saving.

Make the interface useful and visually balanced even when only one primary action is available.

#### Nutrition shortcut

Preserve the existing Already ate something? shortcut.

Integrate it naturally without making it compete with the primary capture actions.

### 11 — Add Ingredient redesign

Reference the attached Add an ingredient screen.

The existing screen contains a large introductory card, separate bulky quantity and unit controls, four oversized storage cards and two large date buttons.

Reorganize it into a fast, premium ingredient-entry experience.

Recommended hierarchy:

1. Ingredient search or selected ingredient.
2. Quantity and unit.
3. Storage location.
4. Optional details.
5. Save action.

#### Ingredient selection

- Modern searchable food picker.
- Clear selected ingredient.
- Relevant food imagery where available and authorized.
- Recent selections where already supported.
- Clear change or remove action.

#### Quantity and unit

Create a compact, well-aligned control group.

Preserve:

- Decimal input.
- Increment and decrement behavior.
- Valid unit selection.
- Existing quantity validation.
- Appropriate keyboard type.

Do not require unnecessary taps to enter a known quantity.

#### Storage location

Replace the oversized storage cards with refined selection tiles or chips.

Use modern recognizable icons for:

- Refrigerator.
- Freezer.
- Pantry.
- Counter.

Clearly communicate the selected location.

Maintain comfortable accessible touch targets.

#### Optional dates

Group purchase and expiration dates into a clean optional-details section.

Preserve real date values and existing validation.

Do not silently populate an actual expiration date from an estimate.

#### Save action

Use a clear primary action with correct validation feedback.

Consider a keyboard-aware sticky action where technically appropriate.

Prevent overlap with the system navigation area.

Preserve all actual inventory mutation behavior.

### 12 — Shopping List redesign

Reference the attached shopping screen.

The current layout uses a large summary card, three substantial action buttons, search, filter tabs and a visually heavy modal.

Reorganize the page into a more efficient shopping companion.

#### Summary

Use a refined compact summary with:

- Remaining items.
- Purchased items.
- Actual progress.

Do not let the summary consume excessive screen space.

#### Actions

Preserve:

- Add item.
- From meal plan.
- Quick list.

Create a clear action hierarchy.

Use modern meaningful icons and shorter labels where appropriate.

#### Search and filters

Improve:

- Search placement.
- Search focus behavior.
- To buy.
- Bought.
- All.
- By aisle.

Consider compact segmented controls or filter chips.

Ensure filter states remain immediately recognizable.

#### Shopping rows

Design elegant rows with:

- Accessible check controls.
- Item name.
- Actual quantity and unit.
- Relevant supporting information.
- Clear completed styling.
- Appropriate contextual actions.

Do not sacrifice the number of visible items for decoration.

Preserve household sharing and existing item semantics.

### 13 — Add Shopping Item bottom sheet

Reference the attached Add shopping item screenshot.

Redesign the current bottom sheet into a polished, keyboard-aware quick-entry experience.

Improve:

- Drag handle.
- Header.
- Close action.
- Selected list information.
- Food search.
- Search results.
- Quantity and unit controls where supported.
- Add confirmation.
- Validation feedback.

The sheet should expand appropriately when the keyboard appears.

Do not leave important controls hidden behind the keyboard.

Keep the primary action visually distinct.

Use disabled styling that remains legible.

Preserve existing catalogue search and household-list behavior.

### 14 — Receipt scanning experience

Reference the attached Scan a receipt screenshot.

The current page devotes substantial space to an introductory illustration and has a relatively static composition.

Create a more professional scanning experience.

#### Before capture

- Compact contextual header.
- Refined receipt scanning graphic or preview.
- Clear primary camera action.
- Secondary gallery action.
- Concise capture guidance.
- Accessible manual-entry alternative.
- Clear privacy information.

#### Camera capture

Where the existing implementation supports a live camera:

- Modern scan frame.
- Clear capture controls.
- Permission states.
- Appropriate guidance.
- Camera error handling.
- Existing flash controls where supported.

Do not fabricate live edge detection, auto-capture or OCR capabilities.

#### Review experience

Preserve:

- Actual receipt image upload.
- Existing OCR or parsing behavior.
- Editable extracted rows.
- Uncertain match handling.
- User review and confirmation.
- Existing duplicate protection.

Use polished loading, processing, error and retry states.

Never imply a receipt has been processed successfully when it has not.

### 15 — Voice and typed purchases

Reference the attached Add purchases screenshot.

The current interface contains an oversized microphone illustration, several explanatory labels and a basic multiline input.

Transform it into a modern interactive purchase-capture experience.

#### Visual direction

- Compact page header.
- Elegant microphone interaction.
- Clear recording control.
- Refined waveform or audio-level visualization where actual recording data is available.
- Clear recording status.
- Editable transcript.
- Compact example guidance.
- Clear Review purchases action.

#### States

Design:

- Ready to record.
- Permission required.
- Recording.
- Processing.
- Transcript available.
- Editing.
- Review.
- Failed recognition.
- Manual entry.

Never display a fake live waveform suggesting microphone activity when recording is inactive.

Do not introduce a new speech provider or paid service without approval.

Preserve actual existing voice and parsing functionality.

Improve unclear copy such as Read this text when a more accurate action label can be used.

Review all revised text in English and Arabic.

### 16 — Barcode scanner consistency

Inspect the existing barcode scanner, even though its screen is not included in the attached references.

Bring its visual design into the same capture-system family.

Preserve existing barcode lookup, permissions, product matching and error behavior.

Use consistent:

- Scanner framing.
- Icons.
- Loading states.
- Product results.
- Unknown barcode states.
- Manual-entry alternatives.

Do not claim unsupported recognition capabilities.

### 17 — Widget Settings redesign

Reference the attached Widgets settings screenshot.

The current screen is visually dense and uses large yellow buttons for privacy preferences.

Transform it into a premium native-feeling settings and widget-management experience.

#### Privacy section

Use properly labeled settings rows and accessible Switch controls for:

- Show my data.
- Food, list and meal details.
- Nutrition totals.

Explain the privacy implications clearly.

Preserve immediate data clearing and pending-operation cancellation when visibility is disabled.

Do not weaken privacy behavior for aesthetic reasons.

#### Appearance section

Create a refined segmented appearance selector:

- System.
- Light.
- Dark.

Show small visual previews if useful.

#### Widget preferences

Organize:

- Water per tap.
- Selected shopping list.
- Refresh and retry.

Use concise rows, selectors and meaningful status information.

Do not make refresh look like the primary purpose of the screen.

#### Widget gallery

Replace the five repetitive Add buttons with a beautiful widget gallery.

Display:

- Hydration.
- Shopping.
- Kitchen.
- Meals.
- Nutrition.

Each card should include:

- An accurate preview of the corresponding widget.
- Modern iconography.
- Widget name.
- Concise purpose.
- Supported size information where available.
- Actual Add to Home Screen action.

The previews must reflect the approved native widget design.

Preserve actual launcher pinning behavior.

Do not pretend widget installation succeeded if Android does not confirm it.

### 18 — Application-wide icon consistency

Apply the chosen iconography consistently to shared navigation and common controls across Remi.

Audit icons for:

- Home.
- Kitchen.
- Shopping.
- Nutrition.
- Recipes.
- Meals.
- More.
- Add.
- Search.
- Settings.
- Notifications.
- Camera.
- Barcode.
- Microphone.
- Calendar.
- Water.
- Refrigerator.
- Freezer.
- Pantry.
- Inventory.
- Edit.
- Delete.
- Check.
- Back.
- Close.
- Retry.
- Information.
- Privacy.

Remove unnecessary icon duplication and inconsistent styling.

Preserve the existing destinations and actions.

Do not expand this task into a complete redesign of unrelated approved application screens.

Shared icon and navigation improvements may apply globally; major layout changes should focus on the requested pages.

### 19 — Interaction design standards

Introduce consistent, restrained interaction feedback.

Consider:

- Subtle pressed states.
- Native ripple where appropriate.
- Smooth segmented-control transitions.
- Refined selection indicators.
- Appropriate haptic feedback.
- Skeleton or loading states.
- Clear success and error feedback.
- Smooth keyboard transitions.

Respect reduced-motion preferences and existing haptic settings.

Do not introduce excessive animations that delay ordinary actions.

All interactions must remain connected to real application behavior.

### 20 — Reduce user effort

Measure existing and redesigned interaction paths for:

- Adding an ingredient.
- Adding a shopping item.
- Starting a receipt scan.
- Entering spoken or typed purchases.
- Adding a widget.
- Changing widget preferences.
- Navigating between primary application destinations.

Remove unnecessary friction where safe.

Do not eliminate meaningful confirmation steps, privacy decisions or required data validation.

Do not implement Phase 3 learning or prediction features during this redesign.

Report actual measured improvements rather than fabricated percentage claims.

### 21 — Arabic, RTL and accessibility

Arabic is a first-class experience.

Verify:

- Natural Arabic typography.
- Correct RTL mirroring.
- Localized action labels.
- Correct directional icons.
- Appropriate units and numbers.
- Long Arabic strings.
- Screen reader labels.
- Accessible Switch states.
- System font scaling.
- Increased display size.
- Sufficient contrast.
- Accessible touch targets.
- Logical focus order.

Avoid hard-coded left and right positioning.

Do not truncate essential information.

### 22 — Responsive implementation

Test the actual Samsung display characteristics and other supported Android screen sizes in authorized environments.

Ensure:

- Compact screens remain usable.
- Long screens do not contain excessive blank space.
- Keyboard interactions remain usable.
- Bottom navigation does not overlap content.
- Bottom sheets resize correctly.
- Safe-area handling remains consistent.
- Large accessibility fonts do not break layouts.

Do not implement rigid screenshot-specific positioning.

### 23 — Shared design system implementation

Inspect the existing React Native component architecture.

Consolidate reusable primitives where appropriate:

- AppHeader.
- Icon.
- IconButton.
- BottomNavigation.
- PrimaryButton.
- SecondaryButton.
- SegmentedControl.
- SearchField.
- FormField.
- SettingsRow.
- SettingsSwitch.
- BottomSheet.
- SelectionTile.
- EmptyState.
- StatusMessage.
- WidgetPreviewCard.

Reuse existing components when suitable instead of duplicating them.

Centralize colors, typography, spacing, radii and interaction states.

Keep the native widget design system visually aligned with the application design system.

Do not add unnecessary dependencies.

### 24 — Part A: Visual design proposal

Before implementation, produce a premium design proposal covering the exact attached screens and the bottom navigation.

Create actual visual mockups for:

1. Main bottom navigation and central Add action.
2. Add Food — Kitchen.
3. Add Food — Shopping.
4. Add Food — Recipe.
5. Add Ingredient.
6. Shopping List.
7. Add Shopping Item bottom sheet.
8. Scan a receipt.
9. Voice and typed purchases.
10. Widgets Settings and widget gallery.

Provide representative English light, English dark, Arabic light and Arabic dark views.

Create a visual icon-system comparison showing the existing icons beside the proposed icons.

Show at least three bottom navigation concepts.

Show before-and-after comparisons using the supplied screenshots.

Do not deliver only written recommendations.

Save the visual concepts in:

docs/premium-ui/concepts/

Coordinate these concepts with the three previously requested Signature Widget concepts.

Present a coherent application and widget design direction to the owner.

Wait for explicit visual approval before implementation.

### 25 — Part B: Actual implementation

After approval:

- Implement the selected visual direction in the actual React Native application.
- Apply the shared icon system.
- Improve the specified page layouts.
- Refine navigation.
- Implement all approved interaction improvements.
- Preserve real backend integrations.
- Produce a separate isolated QA build.
- Capture actual application screenshots.
- Compare implemented screens with approved mockups.
- Correct material visual discrepancies.

Do not stop after creating HTML mockups or design assets.

The final approved design must exist in the real application.

Do not silently simplify the design after approval.

### 26 — Functional preservation

Do not break:

- Google Sign-In.
- Existing authenticated sessions.
- Firebase notifications.
- Secure Wi-Fi pairing.
- Original database compatibility.
- Household isolation.
- Inventory management.
- Food catalogue search.
- Shopping lists.
- Private quick lists.
- Receipt capture and processing.
- Barcode lookup.
- Voice purchases.
- Recipe import.
- Nutrition.
- All five widgets.
- Widget privacy.
- Navigation deep links.
- Existing offline and retry behavior.
- Duplicate-operation protection.

Do not introduce database migrations for cosmetic purposes.

Do not modify original household data during testing.

### 27 — Verification

Run:

- Type checking.
- Lint.
- Mobile tests.
- Relevant widget tests.
- Relevant backend regression tests.
- Navigation regression tests.
- Clean Expo prebuild.
- Android QA build.
- GitHub CI.

Verify actual touch interactions and screen navigation.

Test the approved pages in English and Arabic, light and dark.

Test keyboard appearance, scrolling and accessibility.

Measure startup, navigation and rendering performance where affected.

Do not claim visual or physical acceptance without actual evidence.

### 28 — Safety and project organization

Use the existing canonical workspace and coordinate with the widget redesign branch.

Keep the accepted main branch and current Samsung installation intact until owner approval.

Preserve:

- Original database.
- Current APK.
- Recovery APKs.
- Google OAuth configuration.
- Firebase credentials.
- Private LAN certificates.
- Existing authenticated sessions.
- Signing keys.
- Backups.
- Historical evidence.

Use isolated QA data for testing.

Do not merge or install over the owner's current application before approval.

Do not start Phase 3.

### 29 — Deliverables

Provide:

- Current UI audit.
- Shared design-system proposal.
- Actual visual mockups.
- Navigation concept comparison.
- Modern icon inventory.
- Before-and-after screenshots.
- Approved native widget preview system.
- Responsive layout specifications.
- Complete application implementation after approval.
- Exact changed-file inventory.
- Functional regression report.
- Accessibility results.
- Performance results.
- Draft GitHub PR.
- QA APK and SHA-256.

Save documentation under:

docs/premium-ui/

### FINAL QUALITY STANDARD

The result must feel like a mature, carefully designed premium consumer product.

It must not look like a collection of developer-created forms, oversized buttons and disconnected cards.

Every screen should have intentional hierarchy, elegant spacing, refined iconography and genuinely useful interactions.

The new bottom navigation should become one of Remi's most recognizable visual elements.

The application and its widgets must feel like one cohesive product.

Begin with the visual audit and actual design proposals.

Do not begin implementation until the owner approves the visual direction.

---

## B. IMPORTANT — FINAL SCOPE AND COORDINATION UPDATE (verbatim)

All 29 sections of the preceding REMI — PREMIUM APP UI, NAVIGATION & INTERACTION REDESIGN specification remain mandatory.

This update supplements the original specification. It does not replace, shorten or cancel any of its requirements.

**Responsibility separation**

Codex is exclusively responsible for the five native Android widgets, including spatial optimization, typography, readability and responsive layouts.

Claude is exclusively responsible for the complete premium application UI/UX redesign defined in the preceding specification.

Your scope includes:

- Application-wide modern iconography.
- Premium bottom navigation.
- Central Add action.
- Shared headers and navigation controls.
- Typography and visual hierarchy.
- Color and surface refinement.
- Add Food Studio: Kitchen, Shopping and Recipe.
- Add Ingredient.
- Shopping List.
- Add Shopping Item bottom sheet.
- Receipt Scanner.
- Barcode Scanner.
- Voice and typed purchases.
- Widget Settings and widget gallery.
- Shared design components.
- Accessibility and RTL.
- Light and dark themes.
- Responsive layouts.
- Interaction quality.
- Reduced user effort.

Do not omit any of these requirements.

**Additional owner feedback**

The owner dislikes attractive interfaces that contain excessive empty space and very small text.

Apply this feedback throughout the application:

- Use larger, readable typography.
- Optimize meaningful information density.
- Eliminate wasted space.
- Avoid oversized containers with minimal content.
- Avoid unnecessary decorative elements.
- Use modern, attractive and recognizable functional icons.
- Preserve Remi's distinctive personality.
- Make every screen feel intentionally designed.

**Parallel development**

Use a separate branch:
feat/premium-app-ui

Use an isolated worktree derived from the accepted main baseline.

Codex will continue working on:
feat/premium-signature-widgets

Do not modify Codex's native widget files or overwrite its work.

Coordinate the widget gallery previews and shared visual identity only.

**Execution**

Complete the full original 29-section specification.

Produce actual visual proposals first, including the three navigation concepts, modern icon comparison and redesigned application screens.

After owner visual approval, implement the complete approved design in the real application.

Do not return only mockups or superficial cosmetic changes.

Preserve all existing features, authentication, original database compatibility, Firebase, secure Wi-Fi and user data.

After both agents complete their work and receive owner approval, integrate the approved branches into one unified application.

Deliver one final Remi-Unified.apk containing both the premium application redesign and the improved native widgets.

Do not start Phase 3.

---

## C. REMI — PREMIUM APP UI DESIGN APPROVAL & IMPLEMENTATION (verbatim)

The owner approves the overall Signature Modern application design direction and authorizes Part B implementation, subject to the refinements below.

Use the existing isolated worktree:
D:\RP

Branch:
feat/premium-app-ui

Verified design proposal commit:
650df396a60f146ba17cba159e139647f0c2c505

Do not restart the design proposal phase.

The complete original 29-section specification remains mandatory.

**1. Approved visual direction**

Proceed with:

- Navigation Concept C: Signature Sculptural Add.
- The proposed unified semantic color system.
- Refined DM Sans and IBM Plex Sans Arabic typography.
- Compact and consistent headers.
- Purposeful information density.
- Modern form controls.
- Native settings switches.
- Refined shopping rows with actual food imagery.
- Consistent capture workflows.
- Premium widget settings and gallery.

Preserve Remi's distinctive visual identity.

**2. Mandatory navigation improvements**

Concept C is approved as the structural direction, but its visual execution needs further refinement.

Make the navigation genuinely distinctive and premium.

Improve:

- Icon size and optical balance.
- Active and inactive states.
- Selected destination emphasis.
- Navigation label readability.
- Central Add button proportions.
- Alignment.
- Safe-area integration.
- Subtle interaction feedback.

Use approximately 24–27 dp navigation glyphs and readable 12–13 sp labels as starting points.

Maintain accessible touch targets.

Ensure the raised Add button does not obscure application content.

Do not change navigation destinations or route behavior.

**3. Improve the icon redesign substantially**

The existing comparison shows only limited visual differences between several old and proposed icons.

The owner wants genuinely modern, attractive, recognizable functional iconography.

Refine the Signature icon family beyond minor stroke adjustments.

Prioritize:

- Home.
- Kitchen.
- Nutrition.
- More.
- Add.
- Shopping.
- Recipes.
- Settings.
- Notifications.
- Search.
- Camera.
- Barcode.
- Microphone.
- Water.
- Storage locations.

Explore polished filled active variants and coordinated outline inactive variants for navigation icons.

Consider more expressive rounded geometry and distinctive Remi-specific details.

Use consistent optical sizing and stroke treatment.

The decision to retain a custom SVG system is acceptable, provided the final result demonstrates a meaningful visual improvement.

Avoid adding dependencies unnecessarily.

Do not simply recolor the existing icons.

**4. Typography and spatial utilization**

The owner's feedback from the widgets also applies to the application.

Avoid beautiful but empty compositions.

Maintain:

- Readable body text around 16 sp.
- Supporting text around 14 sp.
- Metadata around 13 sp where appropriate.
- Clear, restrained heading hierarchy.
- Comfortable touch targets.
- Appropriate Arabic typography.

Do not excessively shrink text to fit more content.

Do not add fake information to fill space.

Use remaining space for useful actual content and actions.

Verify the actual Samsung rendering rather than relying entirely on desktop mockups.

**5. Implement all approved screens**

Complete the real React Native implementation for:

1. Application-wide bottom navigation.
2. Shared modern icon system.
3. Shared headers and UI components.
4. Add to Remi — Kitchen.
5. Add to Remi — Shopping.
6. Add to Remi — Recipe.
7. Add Ingredient.
8. Shopping List.
9. Add Shopping Item bottom sheet.
10. Receipt Scanner.
11. Voice and typed purchases.
12. Barcode Scanner.
13. Widget Settings and widget gallery.

Preserve all functional requirements from the original specification.

Do not omit screens because they were not individually discussed in this approval.

**6. Preserve honest functionality**

Your proposed decisions are approved:

- Use the actual live transcript rather than a fake waveform.
- Do not introduce an unsupported flashlight control.
- Do not claim successful widget installation without Android confirmation.
- Preserve recorded versus estimated food expiration semantics.
- Use real food images and existing authorized assets.
- Preserve household versus private shopping distinctions.

Do not invent capabilities to match the mockups.

**7. Design system integration**

Consolidate the overlapping Bloom and existing semantic theme systems carefully.

Do not perform a blind global replacement that damages unrelated approved screens.

Retain necessary compatibility aliases and verify all consumers of changed shared tokens and components.

Preserve the existing main Home content and illustrated kitchen experience unless separately approved.

The Home screen used in navigation mockups is a presentation context, not authorization to replace the actual Home screen.

**8. Coordination with Codex**

Codex exclusively owns:
feat/premium-signature-widgets

Do not modify the native widget renderer, layout generator, native synchronization or widget behavior.

You own the application-side Widget Settings and gallery.

Coordinate final preview assets after Codex completes the approved readability corrections.

Use accurate previews of the final native implementation.

Do not overwrite Codex's branch or active workspace.

**9. Functional and visual acceptance**

Build the real application in an isolated QA environment.

Verify:

- All requested screens.
- Actual touch interactions.
- Navigation and back behavior.
- Keyboard handling.
- Search and forms.
- English and Arabic.
- RTL.
- Light and dark.
- Large fonts and display scaling.
- Accessibility.
- Existing backend integration.
- Widget privacy settings.
- Actual widget pin requests.
- Existing authentication and session behavior.

Run typecheck, lint, mobile regression tests, native build verification and GitHub CI.

Measure real interaction effort before making reduction claims.

**10. Delivery**

Provide:

- Actual implemented application screenshots.
- Old-versus-new icon comparisons.
- Final navigation screenshots.
- Before-and-after screen comparisons.
- Functional regression results.
- Accessibility report.
- Exact changed-file inventory.
- QA APK and SHA-256.
- Draft GitHub PR.

The owner expects production-quality implementation, not another mockup-only delivery.

Preserve the accepted original Samsung application, original database, Google session, Firebase, secure Wi-Fi certificates, backups and recovery APKs.

Do not install over the original application or merge to main before final acceptance.

Begin Part B now.

Do not start Phase 3.

---

## D. Decisions approved during the work

These come from Claude's proposal at `650df39` and the owner's approval in section C.

1. **Navigation Concept C, Signature Sculptural Add.**
   - An opaque bar attached to the bottom edge that extends under the gesture inset, so it never overlays content.
   - A raised lemon squircle Add, 60 dp, ringed in the bar colour.
   - Selected destination: a filled glyph inside a soft pill.
   - Glyphs are 26 dp, labels 12.5 sp, targets at least 48 dp.
2. **Icons stay Remi's own SVG family** (no new dependency). They were substantially redrawn, with filled navigation variants (`scripts/signature-glyphs.cjs`).
3. **Selection is cobalt, not yellow.** Lemon is reserved for the primary action in dark mode and for the central Add.
4. **Honest states:**
   - Voice shows the live transcript and no waveform, because the speech engine exposes no audio level.
   - No torch control, because the scanner has none.
   - The gallery says "Added" only after Android confirms.
   - Recorded versus estimated expiry semantics are preserved.
5. **The owner chose to proceed without "before" screenshots.** The before state is the code audit in `UI_AUDIT.md`; the attached screenshots never arrived.
6. **Shopping:** Add item is the single sticky primary action, and "From meal plan" and "Quick list" are tonal actions inside the summary card.

## E. Checkpoint and handover instruction (summary)

The owner asked for this work to stop for a lossless handover to Codex:

- Commit and push everything.
- Write the docs in this folder: `REQUIREMENTS.md`, `CHECKPOINT.md`, `IMPLEMENTATION_MATRIX.md` and `CODEX_HANDOVER.md`.
- Keep the widget branch untouched.
- Do not merge.
- Do not start Phase 3.

## F. Missing from the record

- **The original screenshots** attached to section A were never received. No before images exist, only the code audit.
- **The three widget concepts** referenced in section A ("previously requested Signature Widget concepts") live on the widget branch: `feat/premium-signature-widgets`, `docs/widget-redesign/`. They are not copied here.
