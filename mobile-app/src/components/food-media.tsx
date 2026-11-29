import { useState } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { View, type DimensionValue } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { radii } from '@/theme/tokens';

/**
 * A food photograph as one surface. The photo already has its own background (the stone the dishes are shot on),
 * so nothing is drawn behind it: the frame is the photo's own shape, and the outer radius clips the photo's corners.
 *
 * Letterboxing came from a frame whose ratio didn't match the photo: a 4:5 frame around a 1:1 photo left bands on
 * the sides, and any decoration behind the photo showed through them as strips. So the frame takes the photo's
 * proportion:
 * - `ratio` fixes the frame to a known proportion (catalogue photos are 1:1). The frame height follows the width.
 * - `measure` reads the photo's own proportion when it loads, for imported photos of unknown shape. The frame is
 *   limited to 0.6–1.6 so an extreme photo can't become a huge frame; anything beyond that stays contained.
 *
 * The photo is always `contain`ed, so the whole plate, bowl or bottle is visible and nothing is stretched.
 */
export function FoodMedia({ source, width, height, radius = radii.card, label, ratio, measure = false }: {
  source: ImageSource | number; width: DimensionValue; height: number; radius?: number; label?: string; ratio?: number; measure?: boolean;
}) {
  const { colors } = useRemyTheme();
  const [failed, setFailed] = useState(false);
  const [measured, setMeasured] = useState<number | null>(null);
  const shape = ratio ?? (measure && measured ? clampRatio(measured) : null);
  const frame = shape && typeof width === 'number'
    ? { width, height: Math.round(width / shape) }
    : shape ? { width, aspectRatio: shape } : { width, height };
  return <View accessibilityLabel={label} accessibilityRole="image" style={{ ...frame, borderRadius: radius, overflow: 'hidden', backgroundColor: failed ? colors.surfaceMuted : undefined }}>
    {!failed
      ? <Image source={source} contentFit="contain" transition={120} onError={() => setFailed(true)}
        onLoad={measure ? event => { const size = event?.source; if (size?.width && size?.height) setMeasured(size.width / size.height); } : undefined}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
      : <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="recipe" size={Math.min(40, Math.round((typeof width === 'number' ? width : height) * 0.4))} color={colors.textSubtle} />
      </View>}
  </View>;
}

const clampRatio = (value: number) => Math.min(1.6, Math.max(0.6, value));
