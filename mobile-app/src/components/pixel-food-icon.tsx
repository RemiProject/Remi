import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { PIXEL_FOOD_ART } from './pixel-food-art';

export type PixelIconName = keyof typeof PIXEL_FOOD_ART;

/** One path per colour and one rectangle per horizontal run, so a 48 × 48 icon stays a few dozen nodes. */
export function pixelPaths(rows: readonly string[]) {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ch = row[x]; let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== '.') paths[ch] = `${paths[ch] ?? ''}M${x} ${y}h${end - x}v1h${x - end}z`;
      x = end;
    }
  });
  return paths;
}

const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** 48 art pixels at 64 pt: exactly 4 screen pixels each on 3× iPhones, so edges stay crisp. */
export const PixelFoodIcon = memo(function PixelFoodIcon({ name, size = 64 }: { name: PixelIconName; size?: number }) {
  const { colors, rows } = PIXEL_FOOD_ART[name];
  return <Svg width={size} height={size} viewBox={`0 0 ${rows.length} ${rows.length}`} accessible={false}>
    {Object.entries(pixelPaths(rows)).map(([ch, d]) => <Path key={ch} d={d} fill={colors[CHARS.indexOf(ch)]} />)}
  </Svg>;
});
