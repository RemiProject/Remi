import { useRemyTheme } from '@/theme/provider';

/**
 * The Remy Bloom palette: the approved concept colours, used only by Nutrition and the screens reached from it. The
 * rest of the app keeps its own theme tokens, so this redesign cannot leak into unrelated screens.
 */
export const BLOOM = {
  cream: '#F8F6EE',
  cobalt: '#2949D8',
  yellow: '#FFDC55',
  navy: '#17233F',
  green: '#62A987',
  pink: '#F58BAF',
  water: '#75B9E8',
  peach: '#FCE8DD',
  darkBackground: '#10192D',
  darkSurface: '#202D46',
} as const;

/** Pastel tracks: every ring keeps its own colour even at zero progress, so no ring ever reads as a grey one. */
export const BLOOM_TRACK = {
  pink: '#FBE2EB',
  yellow: '#FFF3C7',
  green: '#DCEFE3',
} as const;

export const BLOOM_RADIUS = { card: 24, tile: 18, control: 16, pill: 999 } as const;
export const BLOOM_GUTTER = 16;

export type BloomPalette = ReturnType<typeof useBloomPalette>;

/** Colours for the current light or dark appearance. */
export function useBloomPalette() {
  const { mode } = useRemyTheme();
  const dark = mode === 'dark';
  return {
    dark,
    background: dark ? BLOOM.darkBackground : BLOOM.cream,
    surface: dark ? BLOOM.darkSurface : '#FFFFFF',
    surfaceSoft: dark ? '#2A3858' : BLOOM.peach,
    text: dark ? BLOOM.cream : BLOOM.navy,
    muted: dark ? '#B3BCD3' : '#5A6480',
    subtle: dark ? '#B6BED4' : '#59637C',
    hairline: dark ? '#33415F' : '#ECE8DC',
    cobalt: dark ? '#9CAFFF' : BLOOM.cobalt,
    onCobalt: dark ? BLOOM.darkBackground : '#FFFFFF',
    yellow: BLOOM.yellow,
    onYellow: BLOOM.navy,
    green: dark ? '#86C9A4' : '#2F7A55',
    pink: dark ? '#FF9DC0' : '#A42D60',
    water: dark ? '#8FD0F5' : '#166394',
    waterSurface: dark ? '#17314B' : '#E4F2FB',
    trackPink: dark ? '#4D3452' : BLOOM_TRACK.pink,
    trackYellow: dark ? '#4F4B2C' : BLOOM_TRACK.yellow,
    trackGreen: dark ? '#2C5247' : BLOOM_TRACK.green,
    lockedSurface: dark ? '#1B2439' : '#EFEDE6',
    lockedInk: dark ? '#BAC5DB' : '#535F78',
  };
}
