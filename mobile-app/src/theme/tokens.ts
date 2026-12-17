import { Platform } from 'react-native';

// Version 3 palette (user-pinned): lemon is the base, cobalt the action, hot pink the pop.
export const palette = {
  'Lemon Yellow': '#F8E45C', 'Cobalt Blue': '#1734BE', 'Hot Pink': '#ED2B8C',
  Ink: '#0E1440', Paper: '#FFFDF4', Night: '#0B1030',
} as const;

// Contrast (WCAG): ink on paper 17.3, cobalt on white 9.3, cobalt on lemon 7.2, ink on lemon 13.6,
// secondary #4B5070 on paper 7.7, subtle #5E6383 on white 5.9, pink text #C2146C on paper 5.7.
// Dark: text on night 17.0, lemon on night 14.4, pink #FF6FB5 on night 7.2, white on cobalt hero 9.3.
export const themes = {
  light: {
    elevation: '0 4px 16px rgba(14, 20, 64, 0.08)',
    marketAction: '#197443', marketIntro: '#E4F1D8', marketInk: '#17233F',
    kitchenWall: '#FFF6D2', kitchenTile: '#FBECB4', kitchenFloor: '#E3A353', kitchenGrout: '#BC7630', kitchenTrim: '#FFFDF6',
    storageTiles: ['#DDEEFF', '#E3F2FF', '#FFF0CB', '#FCE8DD'],
    background: palette.Paper, surface: '#FFFFFF', surfaceMuted: '#FCF4C4', surfaceElevated: '#FFFFFF',
    text: palette.Ink, textSecondary: '#4B5070', textSubtle: '#5E6383', border: '#DCDDEA', divider: '#ECECF4',
    primary: palette['Cobalt Blue'], primaryPressed: '#10268F', onPrimary: '#FFFFFF', primarySoft: '#E4E8FB',
    selectedSurface: palette['Lemon Yellow'], selectedText: palette.Ink, selectedBorder: palette['Lemon Yellow'],
    pressedSurface: '#F1F2FA', focusBorder: palette['Cobalt Blue'],
    inputSurface: '#F4F6FB', inputBorder: '#C9CEE1', placeholder: '#5E6383',
    disabledSurface: '#ECECF4', disabledText: '#5E6383',
    navSurface: palette.Paper, navSelected: palette['Lemon Yellow'], modalSurface: '#FFFFFF', overlay: 'rgba(14, 20, 64, 0.45)',
    accent: palette['Hot Pink'], accentText: '#C2146C', onAccent: '#FFFFFF', accentSoft: '#FDE7F1',
    logo: palette['Cobalt Blue'], hero: palette['Lemon Yellow'], onHero: palette.Ink, onHeroMuted: '#3D3A12', shadow: 'rgba(14, 20, 64, 0.10)',
    warningSurface: '#FFF6CC', warningText: '#6B5300', successSurface: '#E3F4EA', successText: '#1F5A3A',
    errorSurface: '#FDE7F1', errorText: '#A10F58', destructive: '#DC2626', destructiveSurface: '#FEF2F2', onDestructive: '#FFFFFF',
    unavailableSurface: '#ECECF4', unavailableText: '#4B5070',
    // Nutrition's daily rings sit on the hero surface (lemon here), so each ring colour is chosen against it.
    ringFuel: palette['Hot Pink'], ringProtein: palette['Cobalt Blue'], ringFibre: palette.Ink,
    // Macros keep the recipe page's mapping everywhere: cobalt protein, pink carbs, lemon fat.
    macroProtein: palette['Cobalt Blue'], macroCarbs: palette['Hot Pink'], macroFat: palette['Lemon Yellow'],
    // Floating crystal navigation: cool paper glass, a white rim, cobalt depth, lemon selection and pink action light.
    glassFill: 'rgba(247, 248, 255, 0.74)', glassTint: 'rgba(238, 242, 255, 0.26)', glassBorder: 'rgba(255, 255, 255, 0.98)',
    glassHighlight: 'rgba(255, 255, 255, 0.92)', glassSheen: 'rgba(255, 255, 255, 0.16)', glassGlow: 'rgba(23, 52, 190, 0.18)', glassShadow: palette['Cobalt Blue'],
    glassIndicator: 'rgba(248, 228, 92, 0.70)', glassIndicatorBorder: 'rgba(255, 255, 255, 0.72)', glassPressed: 'rgba(23, 52, 190, 0.08)',
    glassActive: palette['Cobalt Blue'], glassInactive: '#545B7C', glassAddHalo: 'rgba(237, 43, 140, 0.18)', glassAddBorder: 'rgba(255, 255, 255, 0.82)',
    // REMI SIGNATURE semantic roles (app redesign). Added beside the keys above so existing screens are unchanged.
    canvas: '#FAF8F1', surfaceSoft: '#F3F1E8', line: '#E6E3D6', textTertiary: '#6E7389',
    brand: palette['Cobalt Blue'], brandSoft: '#E8ECFB', onBrandStrong: '#FFFFFF',
    lemon: palette['Lemon Yellow'], onLemon: palette.Night, lemonSoft: '#FBF4C4', lemonInk: '#6B5A00',
    amberText: '#9A5A07', amberSoft: '#FBEFD8', bloomText: '#C2146C', bloomSoft: '#FCE7F1', freshText: '#1F7A47', freshSoft: '#E4F2E9',
    navBar: '#FFFFFF', navBorder: '#E6E3D6', navActive: palette['Cobalt Blue'], navInactive: '#4E5470', navIndicator: '#E8ECFB',
    captureSurface: '#0E1226', scrim: 'rgba(11, 16, 48, 0.42)',
  },
  dark: {
    elevation: '0 4px 16px rgba(0, 0, 0, 0.30)',
    marketAction: '#197443', marketIntro: '#193B35', marketInk: '#F3F4FF',
    kitchenWall: '#29315B', kitchenTile: '#333B68', kitchenFloor: '#8B583C', kitchenGrout: '#5F3A36', kitchenTrim: '#636492',
    storageTiles: ['#1C3550', '#1D3950', '#41371D', '#482F29'],
    background: palette.Night, surface: '#151B45', surfaceMuted: '#1E2658', surfaceElevated: '#232C63',
    text: '#F3F4FF', textSecondary: '#B4B9DD', textSubtle: '#9DA3CF', border: '#2E3770', divider: '#232B5E',
    primary: palette['Lemon Yellow'], primaryPressed: '#E5CF3C', onPrimary: palette.Night, primarySoft: '#2B3470',
    selectedSurface: palette['Lemon Yellow'], selectedText: palette.Night, selectedBorder: palette['Lemon Yellow'],
    pressedSurface: '#232C63', focusBorder: palette['Lemon Yellow'],
    inputSurface: '#192348', inputBorder: '#46547D', placeholder: '#9DA3CF',
    disabledSurface: '#1E2658', disabledText: '#9DA3CF',
    navSurface: palette.Night, navSelected: '#2B3470', modalSurface: '#232C63', overlay: 'rgba(0, 0, 0, 0.65)',
    accent: '#FF6FB5', accentText: '#FF9CCB', onAccent: palette.Night, accentSoft: '#3D1230',
    logo: '#FFFFFF', hero: palette['Cobalt Blue'], onHero: '#FFFFFF', onHeroMuted: '#DCE2FF', shadow: 'rgba(0, 0, 0, 0.35)',
    warningSurface: '#3A3415', warningText: palette['Lemon Yellow'], successSurface: '#12352A', successText: '#9BE3BD',
    errorSurface: '#3D1230', errorText: '#FF9CCB', destructive: '#F87171', destructiveSurface: '#3B171C', onDestructive: palette.Night,
    unavailableSurface: '#1E2658', unavailableText: '#B4B9DD',
    // On the cobalt hero: pink, lemon and white, the dark theme's own swap.
    ringFuel: '#FF6FB5', ringProtein: palette['Lemon Yellow'], ringFibre: '#FFFFFF',
    macroProtein: palette['Lemon Yellow'], macroCarbs: '#FF6FB5', macroFat: palette['Cobalt Blue'],
    glassFill: 'rgba(21, 27, 69, 0.70)', glassTint: 'rgba(40, 50, 110, 0.30)', glassBorder: 'rgba(210, 218, 255, 0.24)',
    glassHighlight: 'rgba(255, 255, 255, 0.30)', glassSheen: 'rgba(255, 255, 255, 0.07)', glassGlow: 'rgba(23, 52, 190, 0.42)', glassShadow: '#000000',
    glassIndicator: 'rgba(248, 228, 92, 0.18)', glassIndicatorBorder: 'rgba(248, 228, 92, 0.34)', glassPressed: 'rgba(255, 255, 255, 0.08)',
    glassActive: palette['Lemon Yellow'], glassInactive: '#B4B9DD', glassAddHalo: 'rgba(255, 111, 181, 0.20)', glassAddBorder: 'rgba(255, 255, 255, 0.22)',
    canvas: palette.Night, surfaceSoft: '#1B2250', line: '#2A3268', textTertiary: '#8F95B8',
    brand: '#9DB0FF', brandSoft: '#232E6B', onBrandStrong: palette.Night,
    lemon: '#F3DF5B', onLemon: palette.Night, lemonSoft: '#3A3517', lemonInk: '#F3DF5B',
    amberText: '#F2B86A', amberSoft: '#3B2C17', bloomText: '#FF8CC4', bloomSoft: '#3A1838', freshText: '#6FD49A', freshSoft: '#163A2C',
    navBar: '#121838', navBorder: '#262E60', navActive: '#F3F4FF', navInactive: '#B6BBD8', navIndicator: '#2B3672',
    captureSurface: '#05070F', scrim: 'rgba(0, 0, 0, 0.55)',
  },
} as const;

export const typography = {
  family: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  brand: { fontSize: 28, fontWeight: '800' as const },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '600' as const },
  cardTitle: { fontSize: 17, lineHeight: 24, fontWeight: '600' as const },
  figure: { fontSize: 32, lineHeight: 40, fontWeight: '800' as const },
  caption: { fontSize: 13, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const },
};
export const iconRoles = { inline: 18, action: 22, navigation: 26, stroke: 1.75, activeStroke: 2.1 } as const;
// Signature type roles (DM Sans / IBM Plex Sans Arabic via AppText). Body 16, supporting 14, metadata 13.
export const signatureType = {
  title: { fontSize: 24, lineHeight: 30, fontWeight: '600' as const },
  detailTitle: { fontSize: 19, lineHeight: 24, fontWeight: '600' as const },
  section: { fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontSize: 16.5, lineHeight: 22, fontWeight: '600' as const },
  supporting: { fontSize: 14, lineHeight: 20 },
  meta: { fontSize: 13, lineHeight: 18 },
  button: { fontSize: 16, lineHeight: 20, fontWeight: '600' as const },
  metric: { fontSize: 30, lineHeight: 36, fontWeight: '600' as const },
  nav: { fontSize: 12.5, lineHeight: 16 },
};
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
// control: buttons and text fields (a calm rounded rectangle, not a pill); pill: chips, segmented thumbs and badges only.
// card: surfaces and recipe photos (one radius for every card); lg: large sheets and hero photos.
export const radii = { sm: 8, md: 12, control: 14, card: 16, lg: 18, pill: 999 } as const;
export const layout = { maxWidth: 720, minTouchTarget: 48, fieldHeight: 48, headerHeight: 56, sheetPadding: 20, tabClearance: 84, compactBreakpoint: 360, tabletBreakpoint: 768 } as const;
