# REMI SIGNATURE · Everyday Intelligence: proposed app design system

Status: **proposal, awaiting owner approval.** Nothing in `mobile-app/src` has changed. The visual reference is [concepts/index.html](concepts/index.html).

## Principles

1. **One system for the app and the widgets.** The same brand anchors, and lemon means the one primary action, as on the Signature Modern widgets.
2. **Readable first.** Body text is at least 16 sp, supporting text 14 sp and metadata 13 sp, set in regular, medium and semibold weights. Bold (700+) is reserved for numbers that matter.
3. **Every block earns its height.** No intro cards or decorative art before the first action. Spare height goes to real content (list previews, taller editable areas).
4. **Selection is cobalt, not yellow.** Cobalt tint plus cobalt outline in light mode, a lifted tint in dark. Yellow (lemon) is the primary action in dark mode and the central Add.
5. **Honest states.** No fake waveforms, torch, auto-capture or "added" without confirmation.

## Semantic colour tokens

Today's `themes.light` / `themes.dark` keys stay. The Bloom palette and inline hex values fold into them.

| Role | Light | Dark |
|---|---|---|
| App background | #FAF8F1 (warm ivory) | #0B1030 (Night) |
| Surface / secondary / input | #FFFFFF / #F3F1E8 / #F2F1EA | #151B42 / #1B2250 / #1A2149 |
| Divider | #E6E3D6 | #2A3268 |
| Text / secondary / tertiary | #141A33 / #4E5470 / #6E7389 | #F2F3FA / #B6BBD8 / #8F95B8 |
| Brand (links, selection) | #1734BE, soft #E8ECFB | #9DB0FF, soft #232E6B |
| Primary button | Cobalt #1734BE on white | Lemon #F3DF5B on Night |
| Central Add | Lemon #F8E45C | Lemon #F3DF5B |
| Accent tiles | Amber #9A5A07 / #FBEFD8 · Bloom #C2146C / #FCE7F1 · Lemon soft #FBF4C4 | Amber #F2B86A / #3B2C17 · Bloom #FF8CC4 / #3A1838 · #3A3517 |
| Success / warning / error | #1F7A47 · #9A5A07 · #B4233F | #6FD49A · #F2B86A · #FF7A92 |
| Disabled button | Surface secondary + tertiary text (stays legible; no opacity wash) | Same |

Contrast: body and secondary text meet WCAG AA on their surfaces. The tertiary colour is used only for metadata of 13 sp or larger and for placeholders.

## Typography roles (DM Sans and IBM Plex Sans Arabic, system font scaling on)

| Role | Size / line height | Weight |
|---|---|---|
| Page title | 24 / 30 | 600 |
| Detail title | 19 / 24 | 600 |
| Section title | 15 / 20 | 600 (secondary colour) |
| Primary content | 16–16.5 / 22 | 400–500 |
| Secondary | 14 / 20 | 400 |
| Metadata | 13 / 18 | 400–600 |
| Button | 16 / 20 | 600 |
| Metric | 30 / 34 | 600 |
| Nav label | 12 | 500, or 600 when selected |

## Geometry

The screen gutter is 20 dp. Cards are 18–20 dp radius, controls (fields, buttons) 14 dp, chips are pills, and the sheet top is 24 dp. Controls are 50 dp tall (54 for the amount stepper). Touch targets are at least 48 dp, with icons at 22–26 dp inside 44–48 dp hit areas. Rows are 60 dp with 40 dp thumbnails.

## Icons

Remi Signature is the existing `Icon` component with the same API and grid: 24-unit, 1.75 stroke, round caps and joins. Active navigation uses a 2.1 stroke over a soft cobalt tint. Back, chevron and retry mirror in RTL. Functional icons sit in 44 dp tinted tiles (radius 14) wherever a scene illustration is used today. Distinct Remi illustrations survive only where they carry meaning (onboarding, empty states).

## Components to consolidate (Part B)

| Component | Basis today | Change |
|---|---|---|
| `AppHeader` (standard / detail / modal / search / settings) | `PageHeader`, `StudioHeader`, `ConnectedScreen` titles | One component, with a 44 dp unframed back or close |
| `BottomNavigation` | `(tabs)/_layout.tsx` | Concept C: opaque integrated bar with a sculptural Add; same `TabList` / `TabTrigger` wiring |
| `Icon`, `IconButton`, `IconTile` | `ui/icon.tsx`, `core.tsx` | Redrawn glyphs and tinted tiles |
| `PrimaryButton`, `SecondaryButton`, tonal button | `Button` | Variants: primary, tonal, outline, text, disabled |
| `SegmentedControl` | `Segmented`, Add Studio tabs | Surface thumb on an input track, with optional icons |
| `SearchField`, `FormField`, amount stepper, unit picker | `core.tsx`, `form-field.tsx` | 50 dp, focus ring, clear button |
| `SettingsRow`, `SettingsSwitch` | — (buttons today) | Native `Switch` with label and description |
| `BottomSheet` | `form-sheet.tsx` | Same keyboard handling; handle, header, context chip, footer action |
| `SelectionTile` | `StudioChoice`, storage tiles | One row of four icon tiles with a clear selected state |
| `EmptyState`, `StatusMessage` | `core.tsx`, ad-hoc `AppText` alerts | Consistent tone colours and icons |
| `WidgetPreviewCard` | — | Mini Signature Modern preview, purpose, sizes, add button |

## Responsive rules

- Layouts use flex and logical start/end properties only.
- Below 360 dp width, segment labels may drop their icons and the method rows keep two-line descriptions.
- At font scale 1.3 and above, rows grow taller rather than truncating, and buttons wrap to two lines rather than ellipsize.
- The navigation bar respects the bottom safe area.
- Sticky footers sit above the gesture inset and move above the keyboard (KeyboardAvoidingView, as `form-sheet.tsx` already does).
