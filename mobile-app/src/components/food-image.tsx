import { useState } from 'react';
import { Image } from 'expo-image';
import { View } from 'react-native';
import { Icon } from './ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { radii } from '@/theme/tokens';

/**
 * A full-width food photo for detail screens. The frame takes the photo's own proportion once it loads, so the photo
 * fills it with no side bands and nothing is cropped. Until then, and if the photo fails, the frame keeps its height
 * with the fallback icon.
 */
export function FoodImage({ uri, height = 150, label }: { uri?: string; height?: number; label: string }) {
  return <FoodImageContent key={uri ?? 'fallback'} uri={uri} height={height} label={label} />;
}
function FoodImageContent({ uri, height, label }: { uri?: string; height: number; label: string }) {
  const { colors } = useRemyTheme();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [shape, setShape] = useState<number | null>(null);
  // Limited to 0.6–1.6 so an extreme photo can't turn into a huge frame.
  const frame = loaded && shape ? { aspectRatio: Math.min(1.6, Math.max(0.6, shape)) } : { height };
  return <View accessibilityLabel={label} style={{ ...frame, width: '100%', backgroundColor: loaded && !failed ? undefined : colors.surfaceMuted, borderRadius: radii.card, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
    {(!loaded || failed) && <Icon name="recipe" size={36} color={colors.textSubtle} />}
    {uri && !failed && <Image source={{ uri }} contentFit="contain" cachePolicy="memory-disk" transition={150}
      onError={() => setFailed(true)} onLoad={event => { setLoaded(true); const size = event?.source; if (size?.width && size?.height) setShape(size.width / size.height); }} accessibilityLabel={label}
      style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: loaded ? 1 : 0 }} />}
  </View>;
}
