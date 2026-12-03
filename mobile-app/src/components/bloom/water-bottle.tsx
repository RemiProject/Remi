import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { BLOOM } from './bloom-theme';

/** Design grid of the bottle, in points at its natural size. Everything below is scaled from it. */
const GRID = { width: 96, height: 176 };
const EASE = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * A translucent water bottle drawn in layers: a glass body with reflections, cap and neck, soft blue water with an
 * organic moving surface, rising bubbles and a shadow on the ground. `fraction` is the real progress toward a target
 * (0 to 1). With no target, an empty bottle stays empty. A positive log may opt into a decorative fill; it is never goal progress.
 */
export function WaterBottle({ fraction, height = 176, animate = true, decorative = false }: { fraction: number | null; height?: number; animate?: boolean; decorative?: boolean }) {
  const reduced = useReducedMotion();
  const s = height / GRID.height;
  const k = (value: number) => value * s;
  const bodyTop = 26, bodyHeight = 146, inset = 4;
  const innerHeight = bodyHeight - inset * 2;
  const level = fraction === null ? (decorative ? 0.28 : 0) : Math.max(0, Math.min(1, fraction));
  const hasWater = level > 0;
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(reduced ? level : withTiming(level, { duration: 900, easing: EASE }));
  }, [fill, level, reduced]);
  // Worklets run on the UI runtime and cannot call JS helpers such as `k`, so every size is computed here as a plain
  // number on the JS side and captured by value.
  const waterHeight = innerHeight * s;
  const surfaceStart = -6 * s, surfaceSwing = 12 * s;
  const bubbleARise = innerHeight * 0.7 * s, bubbleBRise = innerHeight * 0.55 * s;
  const waterStyle = useAnimatedStyle(() => ({ height: Math.max(0, fill.get()) * waterHeight }));
  // The surface drifts side to side; the bubbles rise and fade. Both stop under Reduce Motion.
  const drift = useSharedValue(0);
  const bubbleA = useSharedValue(0), bubbleB = useSharedValue(0);
  useEffect(() => {
    if (!animate || reduced) return;
    drift.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
    bubbleA.set(withRepeat(withTiming(1, { duration: 3200, easing: EASE }), -1, false));
    bubbleB.set(withDelay(1200, withRepeat(withTiming(1, { duration: 3600, easing: EASE }), -1, false)));
  }, [animate, bubbleA, bubbleB, drift, reduced]);
  const surfaceStyle = useAnimatedStyle(() => ({ transform: [{ translateX: surfaceStart + drift.get() * surfaceSwing }] }));
  const bubbleAStyle = useAnimatedStyle(() => ({ opacity: bubbleA.get() < 0.8 ? 0.7 : 0.7 * (1 - (bubbleA.get() - 0.8) / 0.2), transform: [{ translateY: -bubbleA.get() * bubbleARise }] }));
  const bubbleBStyle = useAnimatedStyle(() => ({ opacity: bubbleB.get() < 0.8 ? 0.6 : 0.6 * (1 - (bubbleB.get() - 0.8) / 0.2), transform: [{ translateY: -bubbleB.get() * bubbleBRise }] }));

  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: k(GRID.width), height, alignItems: 'center' }}>
    {/* Ground shadow: soft, so the bottle sits in the room rather than floating. */}
    <View style={{ position: 'absolute', bottom: 0, left: k(10), width: k(76), height: k(10), borderRadius: k(5), backgroundColor: BLOOM.navy, opacity: 0.14 }} />
    {/* Cap and neck. */}
    <View style={{ position: 'absolute', top: 0, left: k(22), width: k(52), height: k(16), borderRadius: k(6), backgroundColor: BLOOM.cobalt, boxShadow: `inset ${k(-2)}px 0 0 rgba(255,255,255,0.18)` } as object} />
    <View style={{ position: 'absolute', top: k(14), left: k(30), width: k(36), height: k(16), borderRadius: k(5), backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1.5, borderColor: 'rgba(117,185,232,0.7)' }} />
    {/* Glass body. */}
    <View style={{ position: 'absolute', top: k(bodyTop), left: k(6), width: k(84), height: k(bodyHeight), borderRadius: k(28), backgroundColor: 'rgba(255,255,255,0.42)', borderWidth: Math.max(1.5, k(2)), borderColor: 'rgba(117,185,232,0.72)', overflow: 'hidden' }}>
      {/* Water: a blue column that rises to the level, with a soft top line. */}
      {hasWater && <Animated.View style={[{ position: 'absolute', left: k(inset), right: k(inset), bottom: k(inset), borderBottomLeftRadius: k(24), borderBottomRightRadius: k(24), borderTopLeftRadius: k(6), borderTopRightRadius: k(6), backgroundColor: BLOOM.water, opacity: 0.78, overflow: 'visible' }, waterStyle]}>
        <Animated.View style={[{ position: 'absolute', top: -k(7), left: 0, width: k(120), height: k(14) }, surfaceStyle]}>
          <Svg width={k(120)} height={k(14)} viewBox="0 0 120 14" preserveAspectRatio="none">
            <Path d="M0 7 C10 1 20 1 30 7 S50 13 60 7 S80 1 90 7 S110 13 120 7 L120 14 L0 14Z" fill={BLOOM.water} fillOpacity={0.95} />
            <Path d="M0 7 C10 1 20 1 30 7 S50 13 60 7 S80 1 90 7 S110 13 120 7" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.4} />
          </Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: k(14), bottom: k(12), width: k(6), height: k(6), borderRadius: k(3), backgroundColor: '#FFFFFF' }, bubbleAStyle]} />
        <Animated.View style={[{ position: 'absolute', left: k(44), bottom: k(10), width: k(4), height: k(4), borderRadius: k(2), backgroundColor: '#FFFFFF' }, bubbleBStyle]} />
      </Animated.View>}
      {/* Reflections: a long soft highlight on the left and a short one on the right. */}
      <View style={{ position: 'absolute', left: k(10), top: k(14), width: k(8), height: k(bodyHeight - 40), borderRadius: k(4), backgroundColor: '#FFFFFF', opacity: 0.6 }} />
      <View style={{ position: 'absolute', right: k(9), top: k(24), width: k(4), height: k(34), borderRadius: k(2), backgroundColor: '#FFFFFF', opacity: 0.45 }} />
    </View>
  </View>;
}
