import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';
import type { Ring, RingKey } from '@/domain/nutrition-rings';
import { SproutMark } from './bloom-art';
import { BLOOM, useBloomPalette } from './bloom-theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Meals pink, Protein golden yellow, Fibre botanical green: the brief's ring colours, fixed for every appearance. */
export const BLOOM_RING_COLOR: Record<RingKey, string> = { fuel: BLOOM.pink, protein: BLOOM.yellow, fibre: BLOOM.green };

function Arc({ radius, stroke, color, track, progress, delay, animate }: { radius: number; stroke: number; color: string; track: string; progress: number; delay: number; animate: boolean }) {
  const circumference = 2 * Math.PI * radius;
  const shown = useSharedValue(animate ? 0 : Math.min(1, progress));
  useEffect(() => {
    shown.set(animate ? withDelay(delay, withTiming(Math.min(1, progress), { duration: 900, easing: EASE_OUT })) : Math.min(1, progress));
  }, [progress, animate, delay, shown]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - Math.max(0.001, shown.get())) }));
  return <>
    {/* A pastel track in the ring's own hue: even an empty ring is recognisably pink, gold or green. */}
    <Circle r={radius} fill="none" stroke={track} strokeWidth={stroke} />
    {progress > 0 && <AnimatedCircle r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${circumference} ${circumference}`} animatedProps={props} />}
  </>;
}

/** Three concentric rings (Meals outermost, then Protein, then Fibre) around a sprout. */
export function BloomRings({ rings, size, stroke, label }: { rings: Ring[]; size: number; stroke: number; label: string }) {
  const reduced = useReducedMotion();
  const palette = useBloomPalette();
  const tracks: Record<RingKey, string> = { fuel: palette.trackPink, protein: palette.trackYellow, fibre: palette.trackGreen };
  const gap = Math.max(2, stroke * 0.18);
  return <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size }}>
    <Svg width={size} height={size}>
      <G x={size / 2} y={size / 2} rotation={-90}>
        {rings.map((ring, index) => <Arc key={ring.key} radius={size / 2 - stroke / 2 - 4 - index * (stroke + gap)} stroke={stroke} color={BLOOM_RING_COLOR[ring.key]} track={tracks[ring.key]}
          progress={ring.progress} delay={index * 140} animate={!reduced} />)}
      </G>
    </Svg>
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
      <SproutMark size={size * 0.34} color={BLOOM.green} leafColor={palette.dark ? '#86C9A4' : BLOOM.green} />
    </View>
  </View>;
}
