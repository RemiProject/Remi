import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/**
 * A 3×5 bitmap font for numbers and short labels (LV, XP, 12/30), the way old game status screens draw them.
 * Body text stays in the app's font; this is for figures and tags only. Every glyph is 3 pixels wide, 1 apart.
 */
const G: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001001010010', '8': '111101111101111', '9': '111101111001111',
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101101111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', x: '000101010101000', '/': '001001010100100', '.': '000000000000010', ',': '000000000010100',
  '%': '101001010100101', '+': '000010111010000', '-': '000000111000000', ':': '000010000010000', '!': '010010010000010', '✓': '000001101010000', ' ': '000000000000000',
};

/** Pixel rectangles for a string, one path per string: a few nodes however long it is. */
function glyphPath(text: string) {
  let d = '';
  [...text].forEach((raw, i) => {
    const glyph = G[raw] ?? G[raw.toUpperCase()] ?? G[' '];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (glyph[y * 3 + x] === '1') d += `M${i * 4 + x} ${y}h1v1h-1z`;
  });
  return d;
}

/** Text in the bitmap font. `size` is the screen size of one font pixel (2 = 10 pt tall). An optional hard shadow, like old menus. */
export const PixelText = memo(function PixelText({ text, size = 2, color, shadow, label, decorative }: { text: string; size?: number; color: string; shadow?: string; label?: string; decorative?: boolean }) {
  const w = Math.max(1, text.length * 4 - 1), d = glyphPath(text);
  return <Svg width={(w + (shadow ? 1 : 0)) * size} height={(5 + (shadow ? 1 : 0)) * size} viewBox={`0 0 ${w + (shadow ? 1 : 0)} ${5 + (shadow ? 1 : 0)}`}
    accessible={!decorative} accessibilityLabel={decorative ? undefined : label ?? text} accessibilityRole={decorative ? undefined : 'text'}>
    {shadow && <Path d={d} fill={shadow} transform="translate(1 1)" />}
    <Path d={d} fill={color} />
  </Svg>;
});

/**
 * Activity rings drawn in pixels: a grid of cells, each lit when it falls inside a ring's band and inside its progress
 * (clockwise from the top). Outer to inner, in the order given. A closed ring is full; past 100% stays full.
 */
export const PixelRings = memo(function PixelRings({ rings, cells = 32, size = 160, track, label }: { rings: { progress: number; color: string }[]; cells?: number; size?: number; track: string; label: string }) {
  const c = cells / 2, band = cells * 0.115, gap = cells * 0.03;
  const paths: Record<string, string> = {};
  const add = (color: string, x: number, y: number) => { paths[color] = `${paths[color] ?? ''}M${x} ${y}h1v1h-1z`; };
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy);
    const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI);
    rings.forEach((ring, i) => {
      const outer = c - i * (band + gap), inner = outer - band;
      if (r <= outer && r > inner) add(angle <= Math.min(1, ring.progress) ? ring.color : track, x, y);
    });
  }
  return <Svg width={size} height={size} viewBox={`0 0 ${cells} ${cells}`} accessible accessibilityLabel={label} accessibilityRole="image">
    {Object.entries(paths).map(([color, d]) => <Path key={color} d={d} fill={color} />)}
  </Svg>;
});

/** The count in the corner of an item, like an item stack in a game inventory: white pixel digits with a dark shadow, on a small plate. */
export function StackCount({ label, size = 2 }: { label: string; size?: number }) {
  return <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -4, bottom: -2, paddingHorizontal: 2, paddingVertical: 2, backgroundColor: '#0E1440', borderWidth: 1, borderColor: '#FFFFFF' }}>
    <PixelText text={label} size={size} color="#FFFFFF" decorative />
  </View>;
}
