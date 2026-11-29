import { I18nManager, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useRemyTheme } from '@/theme/provider';

/**
 * One outline icon family for the whole app. Every glyph is drawn here on a 24 × 24 grid with the same
 * stroke, caps and joins, and rendered with react-native-svg. That gives identical shapes on Expo Web, Android
 * and iOS, with no font to load and no ligature text that can appear as a fallback when a font is missing.
 */
type Shape =
  | { d: string }
  | { c: [number, number, number] }
  | { r: [number, number, number, number, number] };

const glyphs = {
  filter: [{ d: 'M4 7h9M17 7h3M4 17h3M11 17h9' }, { c: [15, 7, 2] }, { c: [9, 17, 2] }],
  check: [{ d: 'M5 12.5l4.5 4.5L19 7.5' }],
  barcode: [{ d: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16' }, { d: 'M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7' }],
  mic: [{ r: [9, 3.5, 6, 11, 3] }, { d: 'M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3' }],
  sort: [{ d: 'M8 4v16M4.5 7.5L8 4l3.5 3.5' }, { d: 'M16 20V4M12.5 16.5L16 20l3.5-3.5' }],
  home: [{ d: 'M3.5 10.5L12 3.5l8.5 7' }, { d: 'M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5' }],
  kitchen: [{ r: [5, 3, 14, 18, 2.5] }, { d: 'M5 10h14M9 6.5v1.5M9 13.5v2.5' }],
  add: [{ d: 'M12 5v14M5 12h14' }],
  health: [{ d: 'M12 20s-7.5-4.5-7.5-10.2A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.5 2.6C19.5 15.5 12 20 12 20z' }],
  more: [{ r: [4, 4, 6.5, 6.5, 1.5] }, { r: [13.5, 4, 6.5, 6.5, 1.5] }, { r: [4, 13.5, 6.5, 6.5, 1.5] }, { r: [13.5, 13.5, 6.5, 6.5, 1.5] }],
  food: [{ d: 'M5 19C5 11 10 6 19 5c0 9-5 14-14 14z' }, { d: 'M5 19l6.5-6.5' }],
  recipe: [{ d: 'M5 3v5a3 3 0 0 0 6 0V3' }, { d: 'M8 11v10' }, { d: 'M16.5 21V3c2.2 1.3 3.5 4 3.5 7.5S18.7 15 16.5 15' }],
  search: [{ c: [11, 11, 7] }, { d: 'M20.5 20.5l-4.3-4.3' }],
  chevron: [{ d: 'M9.5 6l6 6-6 6' }],
  chevronDown: [{ d: 'M6 9.5l6 6 6-6' }],
  back: [{ d: 'M19 12H5.5' }, { d: 'M11.5 6L5.5 12l6 6' }],
  close: [{ d: 'M6 6l12 12M18 6L6 18' }],
  edit: [{ d: 'M4 20h4L19.2 8.8a2.2 2.2 0 0 0-3.1-3.1L4.9 16.9 4 20z' }, { d: 'M14 6.5l3.5 3.5' }],
  trash: [{ d: 'M4 7h16M9.5 7V4.5h5V7' }, { d: 'M6.5 7l1 12.5h9l1-12.5' }, { d: 'M10 11v5M14 11v5' }],
  leaf: [{ d: 'M5 19C5 11 10 6 19 5c0 9-5 14-14 14z' }, { d: 'M5 19l6.5-6.5' }],
  camera: [{ d: 'M4 8h3.2L9 5.5h6L16.8 8H20v11H4z' }, { c: [12, 13, 3.5] }],
  photo: [{ r: [3.5, 4.5, 17, 15, 2.5] }, { c: [8.5, 9.5, 1.5] }, { d: 'M20.5 15.5l-4.5-4.5L7 19.5' }],
  receipt: [{ d: 'M6 3h12v18l-2.5-1.7L13 21l-2.5-1.7L8 21l-2-1.3z' }, { d: 'M9.5 8.5h5M9.5 12h5' }],
  manual: [{ d: 'M12 4.5H5.5a1.5 1.5 0 0 0-1.5 1.5v12.5A1.5 1.5 0 0 0 5.5 20H18a1.5 1.5 0 0 0 1.5-1.5V12.5' }, { d: 'M17 3.5l3.5 3.5-8.5 8.5H8.5V12z' }],
  clock: [{ c: [12, 12, 8.5] }, { d: 'M12 7.5V12l3 2' }],
  freezer: [{ d: 'M12 3v18M4.3 7.5l15.4 9M4.3 16.5l15.4-9' }],
  pantry: [{ r: [3.5, 4, 17, 5, 1.5] }, { d: 'M5.5 9v10.5h13V9' }, { d: 'M10 13.5h4' }],
  chat: [{ d: 'M4 5.5h16v11H9.5L5 20v-3.5H4z' }],
  calendar: [{ r: [3.5, 5, 17, 15.5, 2.5] }, { d: 'M3.5 10h17M8 3v4M16 3v4' }],
  shopping: [{ d: 'M3.5 9.5h17l-2 10.5h-13z' }, { d: 'M8 9.5l4-5.5 4 5.5' }],
  bell: [{ d: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5h-14z' }, { d: 'M10 21h4' }],
  community: [{ c: [9, 8, 3.5] }, { d: 'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6' }, { d: 'M16 4.7a3.5 3.5 0 0 1 0 6.6' }, { d: 'M18 14.3c1.8.9 3 2.9 3 5.7' }],
  profile: [{ c: [12, 12, 8.5] }, { c: [12, 10, 3] }, { d: 'M6.2 18.2c1.4-2.4 3.5-3.4 5.8-3.4s4.4 1 5.8 3.4' }],
  settings: [{ c: [12, 12, 3] }, { d: 'M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8' }],
  contact: [{ r: [3.5, 5.5, 17, 13, 2.5] }, { d: 'M3.5 7.5l8.5 6 8.5-6' }],
  info: [{ c: [12, 12, 8.5] }, { d: 'M12 11v5' }, { d: 'M12 8h.01' }],
  list: [{ d: 'M9 6.5h11M9 12h11M9 17.5h11' }, { d: 'M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01' }],
  rings: [{ c: [12, 12, 8.5] }, { c: [12, 12, 4.5] }, { d: 'M12 12h.01' }],
  nutrition: [{ d: 'M12 7.5c-2.6-1.4-6.5.3-6.5 4.6 0 3.9 2.4 8.4 4.5 8.4 1 0 1.5-.6 2-.6s1 .6 2 .6c2.1 0 4.5-4.5 4.5-8.4 0-4.3-3.9-6-6.5-4.6z' }, { d: 'M12 7.5c0-1.8.9-3 2.8-3.5' }],
  flame: [{ d: 'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.8-9.3 1.5 1.9 2.4 3.2 2.5 4.8.8-.8 1.1-1.9 1-2.9 2.6 1.9 5 4.5 5 7.4C17.8 18.4 15.9 21 12 21z' }],
  award: [{ c: [12, 9, 5.5] }, { d: 'M8.6 13.6L7.2 21l4.8-2.4 4.8 2.4-1.4-7.4' }],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof glyphs;

/** Icons that point somewhere and therefore mirror under right-to-left layouts. */
const directional = new Set<IconName>(['back', 'chevron']);

export function Icon({ name, size = 22, color, rtl, strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; rtl?: boolean; strokeWidth?: number }) {
  const { colors } = useRemyTheme();
  const tint = color ?? colors.primary;
  const mirror = directional.has(name) && (rtl ?? I18nManager.isRTL);
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ width: size, height: size, ...(mirror ? { transform: [{ scaleX: -1 }] } : {}) }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {(glyphs[name] as Shape[]).map((shape, index) => 'd' in shape ? <Path key={index} d={shape.d} stroke={tint} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        : 'c' in shape ? <Circle key={index} cx={shape.c[0]} cy={shape.c[1]} r={shape.c[2]} stroke={tint} strokeWidth={strokeWidth} />
          : <Rect key={index} x={shape.r[0]} y={shape.r[1]} width={shape.r[2]} height={shape.r[3]} rx={shape.r[4]} stroke={tint} strokeWidth={strokeWidth} />)}
    </Svg>
  </View>;
}
