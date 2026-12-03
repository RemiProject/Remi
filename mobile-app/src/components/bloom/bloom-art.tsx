import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BLOOM } from './bloom-theme';

/**
 * Remy Bloom's own illustrations and glyphs. Every piece is drawn here as vector art (no emoji, no bitmap), so it
 * looks the same on Expo Go for Android and iOS. Each component renders at the size it is given.
 */

type Box = { size: number };

/** Meal icons: sunrise for breakfast, sun for lunch, moon for dinner, apple for snacks. */
export function SunriseIcon({ size = 22, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 17.5h18" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Path d="M6.5 17.5a5.5 5.5 0 0 1 11 0" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Path d="M12 5v2.5M4.9 9.9l1.7 1.7M19.1 9.9l-1.7 1.7M2.5 14.5h1.5M20 14.5h1.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>;
}

export function SunIcon({ size = 22, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={4.2} stroke={color} strokeWidth={1.8} />
    <Path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M5.5 18.5l1.6-1.6M16.9 7.1l1.6-1.6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>;
}

export function MoonIcon({ size = 22, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    <Path d="M16.5 4.2v2.4M15.3 5.4h2.4" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>;
}

export function AppleIcon({ size = 22, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 7.6c-1.2-1.1-2.7-1.5-4.4-1.2C5.1 6.9 3.8 9 3.9 12.1c.2 3.8 2.3 8.1 4.6 8.1 1.2 0 1.7-.7 3.5-.7s2.3.7 3.5.7c2.3 0 4.2-4.2 4.5-7.6.1-2.8-.9-4.9-2.9-5.8-1.6-.7-3.2-.2-4.1.8z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    <Path d="M12 7.2c0-2 .9-3.6 3-4.4M12.5 5c.6-1.3 1.6-1.9 3-1.9" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Svg>;
}

/** Navigation glyphs for the Today / Progress / Garden switch. */
export function TodayGlyph({ size = 20, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={3.5} y={5} width={17} height={15.5} rx={4} stroke={color} strokeWidth={1.8} />
    <Path d="M3.5 10h17M8 3v4M16 3v4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Circle cx={12} cy={15} r={1.6} fill={color} />
  </Svg>;
}

export function ProgressGlyph({ size = 20, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20h16" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Rect x={5} y={11} width={3.2} height={7} rx={1.4} fill={color} />
    <Rect x={10.4} y={6.5} width={3.2} height={11.5} rx={1.4} fill={color} />
    <Rect x={15.8} y={9} width={3.2} height={9} rx={1.4} fill={color} />
  </Svg>;
}

export function GardenGlyph({ size = 20, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 20.5v-9" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Path d="M12 12c0-3.8-2.4-6.2-6.3-6.5C5.6 9.2 7.6 11.8 12 12zM12 10c0-3.4 2.3-5.6 6.2-5.8C18.4 7.9 16.4 9.9 12 10z" fill={color} />
    <Path d="M6 20.5h12" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>;
}

/** A small flame for the streak and the Energy card: warm gradient, glowing core. */
export function FlameArt({ size = 48 }: Box) {
  return <Svg width={size} height={size} viewBox="0 0 64 64">
    <Defs>
      <LinearGradient id="flame-outer" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={BLOOM.yellow} />
        <Stop offset="0.7" stopColor="#FF9A4D" />
        <Stop offset="1" stopColor="#F2683F" />
      </LinearGradient>
    </Defs>
    <Ellipse cx={32} cy={56} rx={18} ry={4} fill={BLOOM.navy} fillOpacity={0.12} />
    <Path d="M32 6c2 9 12 14 14 26 1.8 11-5.2 22-14 22S18 43 18 32c0-6 2.6-10.2 5.2-13.2C24.6 24.4 26.2 27 28 28c-.8-7.4 1.4-13.4 4-22z" fill="url(#flame-outer)" />
    <Path d="M32 30c1 4.6 6.2 7.2 6.2 13.2 0 4.8-2.8 8-6.2 8s-6.2-3.2-6.2-8c0-3.4 2.2-5.4 3.6-7.4.7 1.6 1.4 2.6 2.6 3.2-.2-3 0-5.4 0-8z" fill={BLOOM.yellow} />
  </Svg>;
}

/** The sprout at the centre of Daily Bloom: a two-leaf seedling drawn to read clearly at small sizes. */
export function SproutMark({ size = 40, color = BLOOM.green, leafColor = BLOOM.green }: Box & { color?: string; leafColor?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <Path d="M24 44V26" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
    <Path d="M24 27C14.5 27.5 8.5 22 8 11.5c10 0 16.2 4.7 16 15.5z" fill={leafColor} />
    <Path d="M24 22.5C24.5 12.5 30.5 6 41 5.5c.2 10.2-6 17-17 17z" fill={leafColor} fillOpacity={0.82} />
    <Path d="M24 27c-5.2-4-8.4-8-10.5-13.6M24 22.5c4-3.6 6.6-7.2 8-11.6" stroke={BLOOM.cream} strokeOpacity={0.55} strokeWidth={1.2} strokeLinecap="round" />
    <Ellipse cx={24} cy={44.5} rx={8} ry={1.8} fill={BLOOM.navy} fillOpacity={0.18} />
  </Svg>;
}

/** A dashed chart scaffold for empty Progress states: axes and bars that are drawn but never filled with data. */
export function EmptyChartArt({ width = 280, height = 150, color = BLOOM.cobalt }: { width?: number; height?: number; color?: string }) {
  const bars = [0.28, 0.46, 0.34, 0.6, 0.42, 0.74, 0.52];
  return <Svg width={width} height={height} viewBox="0 0 280 150" fill="none">
    <Defs>
      <LinearGradient id="empty-chart-bar" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={color} stopOpacity={0.2} />
        <Stop offset="1" stopColor={color} stopOpacity={0.04} />
      </LinearGradient>
    </Defs>
    {[30, 70, 110].map(y => <Path key={y} d={`M12 ${y}H268`} stroke={color} strokeOpacity={0.12} strokeWidth={1} strokeDasharray="4 6" />)}
    <Path d="M12 140V8" stroke={color} strokeOpacity={0.3} strokeWidth={1.4} strokeLinecap="round" />
    {bars.map((value, index) => <G key={index}>
      <Rect x={28 + index * 34} y={140 - value * 124} width={22} height={value * 124} rx={7} fill="url(#empty-chart-bar)" stroke={color} strokeOpacity={0.22} strokeDasharray="3 4" />
    </G>)}
    <Path d="M24 96 C60 84 84 60 118 70 S170 46 204 52 S250 30 266 26" stroke={color} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="5 6" strokeLinecap="round" />
    <Circle cx={266} cy={26} r={5} fill={BLOOM.yellow} />
  </Svg>;
}

/** A water droplet, sized by amount: used on the quick-add tiles so the amount is visible at a glance. */
export function WaterDrop({ size = 24, color = BLOOM.water }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2.8c3.3 4.3 6.3 8 6.3 11.4a6.3 6.3 0 0 1-12.6 0c0-3.4 3-7.1 6.3-11.4z" fill={color} />
    <Path d="M9 14.5a3.2 3.2 0 0 0 3 2.8" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={1.4} strokeLinecap="round" />
  </Svg>;
}

/** A sparkle used to mark rewards and fresh milestones. */
export function Sparkle({ size = 14, color = BLOOM.yellow }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 1.5c.8 6 3.2 8.5 10.5 10.5-7.3 2-9.7 4.5-10.5 10.5-.8-6-3.2-8.5-10.5-10.5C8.8 10 11.2 7.5 12 1.5z" fill={color} /></Svg>;
}

/** Lock for locked medals; drawn so it stays legible on the greyed disc. */
export function LockGlyph({ size = 12, color = BLOOM.navy }: Box & { color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={4.5} y={10.5} width={15} height={11} rx={3} fill={color} />
    <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
  </Svg>;
}

