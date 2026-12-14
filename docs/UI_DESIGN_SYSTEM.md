# Remi design system

The existing [tokens](../mobile-app/src/theme/tokens.ts), [font provider](../mobile-app/src/theme/fonts.tsx) and [theme provider](../mobile-app/src/theme/provider.tsx) are the source of truth. Use the existing [UI primitives](../mobile-app/src/components/ui/core.tsx) and the [form field](../mobile-app/src/components/ui/form-field.tsx) for new work. System, Light and Dark remain user preferences.

## Surfaces and actions

- Use background for the canvas, surface and surfaceMuted to group content and surfaceElevated or modalSurface for raised content. Use border for outlines, divider for row separation and overlay for a scrim. Reserve shadows for floating controls and sheets.
- Use text, textSecondary and textSubtle for hierarchy. Pair primary with onPrimary, selectedSurface with selectedText and disabledSurface with disabledText. Use pressedSurface or primaryPressed and focusBorder for interaction feedback. Pair warning, error and success text with their matching surface. Do not communicate status by color alone.
- Keep Home's lemon and cobalt hero, glass tabs with selected marker and the central pink action. Keep red logout in More. Use the existing Fresh Market green and cream illustrations, storageTiles, marketAction and marketIntro. Bloom's own palette maps Today, Garden, hydration and chart controls to the active mode.
- Preserve the illustrated room, shelf sprites, furniture colors and time-of-day window. The wall, tiles, trim, floor and floor lines follow appearance separately from daylight. Keep labels legible on the art. The list gives an alternative for dense stock and text scaling.

## Type and layout

|Role|Base size / line in dp|Bundled type|
|---|---|---|
|Brand and display|28 / flexible|DM Sans Display or Arabic bold|
|Screen title|28 / 36|Heading or Arabic bold|
|Section heading|20 / 28|Heading or Arabic semibold|
|Card title|17 / 24|Semibold|
|Body|16 / 24|Regular|
|Label|15 / 22|Semibold|
|Caption|13 / 20|Regular|
|Metric|32 / 40|Display or Arabic bold|

AppText resolves static DM Sans cuts and IBM Plex Sans Arabic. It computes a minimum line height of 1.52 times the Arabic font size and 1.22 times the English size and honors larger requested lines. Arabic uses zero tracking and native font padding. Font scaling remains enabled. Some constrained artwork and tab labels use line limits or bounded scaling. Verify those at the largest OS settings before release.

Spacing increments are 4, 8, 12, 16, 24 and 32. Standard phone gutter is 16 and tablet gutter is 24 from 768. Keep reading columns within 720. Prefer 16 inside cards, 8 between icon and label, 12 within a form group and 24 between sections. Standard radii are 14 for fields and buttons, 16 for cards and 18 for larger surfaces. Chips remain pills. A compact header has a minimum of 56. Controls and fields aim for 48 or more including deliberate hit area. Minimum heights allow wrapping. Use safe area once at the owning stack edge. Use the tab inset context in embedded views, scroll long forms and respect keyboard dismissal.

## Icons and motion

Use the [existing SVG family](../mobile-app/src/components/ui/icon.tsx) on a 24 unit grid. Default action and navigation size is 22, inline 18, outline 1.8 and active stroke 2.15. Provide the accessible label and state on the parent action. Mirror back and chevron in Arabic. Time progression, illustrations, logos, the Google mark and non-directional icons keep their intended orientation. Respect reduced motion for animated interactions.

## Verification and remaining exceptions

The [regression checks](../mobile-app/scripts/test-ui-refinement.cjs) calculate contrast for 12 normal text pairs per theme, requiring at least 4.5 to 1. These checks omit translucent compositing, images, chart pixels and pressed states. Review dynamic backgrounds on device. Some legacy components, hardcoded artwork, fine-grained size overrides and compact controls remain. The provider-independent emergency error boundary intentionally retains a fixed high-contrast bilingual fallback.

## Source icon inventory

Shared glyph definitions scanned in icon.tsx include filter, check, eye, eyeOff, barcode, mic, sort, home, kitchen, add, health, more, food, recipe, search, chevron, chevronDown, moreHorizontal, back, close, edit, trash, leaf, camera, photo, receipt, manual, clock, freezer, pantry, chat, assistant, packageAdd, mealPlan, appliance, calendar, shopping, bell, community, profile, settings, sliders, contact, support, info, bookOpen, circleHelp, bug, lightbulb, logout, idCard, phone, mail, lock, link, download, shield, verified, list, rings, nutrition, flame, award, fileText, images, users, smartphone, layers, heart, external, linkedin, github, usersRound.

JSX sites ending in Icon, grouped by literal name or dynamic binding, include back × 11, chevron × 20, add × 6, (dynamic) × 44, food × 3, search × 6, manual × 1, check × 16, recipe × 4, clock × 4, heart × 2, award × 3, edit × 1, trash × 1, chevronDown × 6, shopping × 1, moreHorizontal × 1, support × 1, close × 1, kitchen × 1, assistant × 1, info × 1, camera × 1, nutrition × 1, list × 1, usersRound × 1. This count includes component call sites. It cannot prove every runtime glyph, prop-based button icon or accessible hit target was exercised.

## Editing and selection

Use FormField for text, phone, email, numeric, secure and multiline input. Give each field a persistent label and localized error. Use an explicit picker for dates and times. Use SearchField with live results, QuantityStepper for measurable amounts, SelectField for a category list and FormSheet for an editor with a persistent action. Keep zero valid for stock corrections, and let each domain validate its precision. Label action icons and keep directional navigation separate from the Google mark and Kitchen art. See the [form audit](FORM_SYSTEM_AUDIT.md) for the full call-site matrix.
