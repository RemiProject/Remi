import { memo, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Polygon, Rect } from 'react-native-svg';
import { pixelPaths } from '@/components/pixel-food-icon';
import { PIXEL_SHELF_ART } from '@/components/pixel-shelf-art';

const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** A 48 × 48 shelf sprite. Use multiples of 16 pt (32, 48) so each art pixel lands on whole screen pixels. */
/** Food sprites and the room's decor (plant, fruit bowl, kettle, basket) share one art map. */
export type ArtName = keyof typeof PIXEL_SHELF_ART;
export const PixelSprite = memo(function PixelSprite({ name, size = 48 }: { name: ArtName; size?: number }) {
  const { colors, rows } = PIXEL_SHELF_ART[name];
  return <Svg style={{ position: 'relative' }} width={size} height={size} viewBox="0 0 48 48" accessible={false}>
    {Object.entries(pixelPaths(rows)).map(([ch, d]) => <Path key={ch} d={d} fill={colors[CHARS.indexOf(ch)]} />)}
  </Svg>;
});

/** The kitchen's pixel unit in points: outlines, bevels and corner steps are all one or two of these. */
export const PX = 2;

/** A rectangle with stair-stepped corners, the way 16-bit games round a box. */
function stepped(x: number, y: number, w: number, h: number, s: number) {
  const r = x + w, b = y + h;
  return [[x + 2 * s, y], [r - 2 * s, y], [r - 2 * s, y + s], [r - s, y + s], [r - s, y + 2 * s], [r, y + 2 * s],
    [r, b - 2 * s], [r - s, b - 2 * s], [r - s, b - s], [r - 2 * s, b - s], [r - 2 * s, b], [x + 2 * s, b],
    [x + 2 * s, b - s], [x + s, b - s], [x + s, b - 2 * s], [x, b - 2 * s], [x, y + 2 * s], [x + s, y + 2 * s],
    [x + s, y + s], [x + 2 * s, y + s]].map(p => p.join(',')).join(' ');
}

export type PixelColors = { fill: string; light: string; shade: string; line: string };

/** A chunky pixel panel: dark outline, light bevel on the top and left, shade on the bottom and right. Children sit inside. */
export function PixelPanel({ colors, children, style, bevel = true }: { colors: PixelColors; children?: ReactNode; style?: StyleProp<ViewStyle>; bevel?: boolean }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w, h } = size, u = PX;
  return <View style={style} onLayout={e => setSize({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
    {w >= 5 * u && h >= 5 * u && <Svg width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none" accessible={false}>
      <Polygon points={stepped(0, 0, w, h, u)} fill={colors.line} />
      <Polygon points={stepped(u, u, w - 2 * u, h - 2 * u, u)} fill={colors.fill} />
      {bevel && <>
        <Rect x={3 * u} y={u} width={w - 6 * u} height={u} fill={colors.light} />
        <Rect x={u} y={3 * u} width={u} height={Math.max(0, h - 6 * u)} fill={colors.light} />
        <Rect x={3 * u} y={h - 2 * u} width={w - 6 * u} height={u} fill={colors.shade} />
        <Rect x={w - 2 * u} y={3 * u} width={u} height={Math.max(0, h - 6 * u)} fill={colors.shade} />
      </>}
    </Svg>}
    {children}
  </View>;
}

/** The kitchen's paint: the app's lemon, cobalt and pink, plus a warm wood for shelves and floor. */
export const KITCHEN = {
  ink: '#0E1440',
  fridge: { fill: '#FFFFFF', light: '#FFFFFF', shade: '#D5DCF5', line: '#1734BE' },
  freezer: { fill: '#E4EAFF', light: '#F4F6FF', shade: '#C3CEF5', line: '#1734BE' },
  pantry: { fill: '#F8E45C', light: '#FFF4A6', shade: '#DCC233', line: '#1734BE' },
  counter: { fill: '#FFFDF6', light: '#FFFFFF', shade: '#E9E2CF', line: '#1734BE' },
  cabinet: { fill: '#FDD7EA', light: '#FFE9F4', shade: '#F2AFD0', line: '#1734BE' },
  inside: { fill: '#FFFDF6', light: '#FFFFFF', shade: '#EDE6D2', line: '#1734BE' },
  wood: { fill: '#E3A353', light: '#F8CB82', shade: '#BC7630', line: '#6A3A12' },
  crisper: { fill: '#E3F3DF', light: '#F2FAEF', shade: '#BFE0B6', line: '#3D7A2A' },
  door: { fill: '#EEF2FF', light: '#FFFFFF', shade: '#D5DCF5', line: '#1734BE' },
  note: { fill: '#FFD3E8', light: '#FFE8F3', shade: '#F2A9CC', line: '#B5155E' },
  noteInk: '#7A0F45',
  wall: '#FFF6D2', tile: '#FBECB4', floor: '#E3A353', floorLine: '#BC7630',
} as const;

/** The wall behind the furniture: a quiet pixel tile pattern with a wooden floor strip. */
export function KitchenWall({ width, height, floor = 14 }: { width: number; height: number; floor?: number }) {
  const t = 12, rects: ReactNode[] = [];
  for (let y = 0; y < height - floor; y += t) for (let x = (y / t) % 2 ? t : 0; x < width; x += 2 * t) rects.push(<Rect key={`${x}-${y}`} x={x} y={y} width={t} height={t} fill={KITCHEN.tile} />);
  return <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none" accessible={false}>
    <Rect width={width} height={height} fill={KITCHEN.wall} />{rects}
    <Rect y={height - floor} width={width} height={floor} fill={KITCHEN.floor} />
    <Rect y={height - floor} width={width} height={PX} fill={KITCHEN.floorLine} />
    {Array.from({ length: Math.ceil(width / 40) }, (_, i) => <Rect key={i} x={i * 40 + (i % 2) * 16} y={height - floor + PX} width={PX} height={floor - PX} fill={KITCHEN.floorLine} />)}
  </Svg>;
}
