import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { GardenStage } from '@/domain/garden-stage';

/**
 * Custom vector botanical illustration for Remy's Garden. Six hand-placed stages: seed in soil, sprout, young plant,
 * growing plant, flowering plant and flourishing plant, all in a cream ceramic planter. Colours come from the approved
 * Bloom palette; no generic icons or emoji are used.
 */
const PALETTE = {
  cream: '#F8F6EE',
  cobalt: '#2949D8',
  yellow: '#FFDC55',
  navy: '#17233F',
  bloomGreen: '#62A987',
  deepGreen: '#3E8462',
  softPink: '#F58BAF',
  waterBlue: '#75B9E8',
  warmPeach: '#FCE8DD',
} as const;

// Stem top height and leaf count per stage (viewBox 320 x 240; the soil sits at y 146).
const STEM_TOP = [146, 118, 92, 66, 54, 40] as const;
const LEAF_COUNT = [0, 2, 4, 6, 8, 10] as const;
const LEAF_LENGTH = [0, 26, 30, 32, 34, 34] as const;

function leafPath(length: number, width: number) {
  return `M0 0 C${width} ${-length * 0.22} ${width * 0.7} ${-length * 0.78} 0 ${-length} C${-width * 0.7} ${-length * 0.78} ${-width} ${-length * 0.22} 0 0Z`;
}

function Leaf({ x, y, angle, length, fill }: { x: number; y: number; angle: number; length: number; fill: string }) {
  const width = length * 0.36;
  return <G transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Path d={leafPath(length, width)} fill={fill} />
    <Path d={`M0 ${-length * 0.08} L0 ${-length * 0.82}`} stroke={PALETTE.cream} strokeOpacity={0.45} strokeWidth={1.2} strokeLinecap="round" />
  </G>;
}

function Blossom({ x, y, radius, petal = PALETTE.softPink }: { x: number; y: number; radius: number; petal?: string }) {
  const petals = [0, 72, 144, 216, 288];
  return <G transform={`translate(${x} ${y})`}>
    {petals.map(angle => <G key={angle} transform={`rotate(${angle})`}>
      <Ellipse cx={0} cy={-radius * 0.55} rx={radius * 0.42} ry={radius * 0.6} fill={petal} />
    </G>)}
    <Circle r={radius * 0.36} fill={PALETTE.yellow} />
    <Circle r={radius * 0.12} fill={PALETTE.navy} fillOpacity={0.35} />
  </G>;
}

function Bud({ x, y, radius }: { x: number; y: number; radius: number }) {
  return <G transform={`translate(${x} ${y}) rotate(-12)`}>
    <Ellipse cx={0} cy={0} rx={radius * 0.62} ry={radius} fill={PALETTE.softPink} />
    <Path d={`M${-radius * 0.5} ${radius * 0.2} Q0 ${radius * 1.4} ${radius * 0.5} ${radius * 0.2}`} stroke={PALETTE.deepGreen} strokeWidth={2} fill="none" strokeLinecap="round" />
  </G>;
}

function Planter() {
  return <G>
    {/* Soft lit backdrop glow behind the plant. */}
    <Ellipse cx={160} cy={112} rx={118} ry={92} fill={PALETTE.yellow} fillOpacity={0.14} />
    {/* Ceramic pot: cream body, cobalt glaze band, rounded rim and a soft highlight. */}
    <Path d="M84 152 L236 152 L218 222 Q216 228 208 228 L112 228 Q104 228 102 222 Z" fill={PALETTE.cream} stroke={PALETTE.navy} strokeOpacity={0.12} strokeWidth={1.5} />
    <Path d="M96 186 L224 186 L217 204 L103 204 Z" fill={PALETTE.cobalt} />
    <Path d="M120 168 L128 214" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={4} strokeLinecap="round" />
    <Rect x={78} y={140} width={164} height={18} rx={9} fill={PALETTE.cream} stroke={PALETTE.navy} strokeOpacity={0.12} strokeWidth={1.5} />
    {/* Soil surface. */}
    <Ellipse cx={160} cy={146} rx={72} ry={9} fill={PALETTE.navy} fillOpacity={0.88} />
  </G>;
}

export function BotanicalPlant({ stage, backdrop }: { stage: GardenStage; backdrop: string }) {
  const top = STEM_TOP[stage - 1];
  const leafCount = LEAF_COUNT[stage - 1];
  const leafLength = LEAF_LENGTH[stage - 1];
  const leaves = Array.from({ length: leafCount }, (_, index) => {
    const t = 0.3 + (0.7 * (index + 1)) / (leafCount + 1);
    const y = 146 - (146 - top) * t;
    const side = index % 2 === 0 ? -1 : 1;
    const angle = side * (42 + (index % 3) * 7);
    const length = leafLength * (1 - index * 0.04);
    const fill = index % 3 === 1 ? PALETTE.deepGreen : PALETTE.bloomGreen;
    return { key: index, x: 160, y, angle, length, fill };
  });

  return <Svg width="100%" height="100%" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid meet" importantForAccessibility="no" accessibilityElementsHidden>
    <Rect x={0} y={0} width={320} height={240} rx={24} fill={backdrop} />
    <Planter />
    {stage === 1 && <G>
      {/* Seed resting in the soil with a faint warm glow. */}
      <Ellipse cx={160} cy={141} rx={9} ry={6} fill={PALETTE.warmPeach} stroke={PALETTE.navy} strokeOpacity={0.35} strokeWidth={1} />
      <Circle cx={200} cy={136} r={2.5} fill={PALETTE.yellow} />
      <Circle cx={122} cy={132} r={2} fill={PALETTE.yellow} fillOpacity={0.7} />
    </G>}
    {stage >= 2 && <Path d={`M160 146 Q${stage >= 4 ? 168 : 164} ${(146 + top) / 2} 160 ${top}`} stroke={PALETTE.deepGreen} strokeWidth={stage === 2 ? 4 : 5} fill="none" strokeLinecap="round" />}
    {leaves.map(leaf => <Leaf key={leaf.key} x={leaf.x} y={leaf.y} angle={leaf.angle} length={leaf.length} fill={leaf.fill} />)}
    {stage === 5 && <G>
      <Bud x={194} y={74} radius={7} />
      <Blossom x={160} y={top - 2} radius={17} />
    </G>}
    {stage === 6 && <G>
      <Path d="M160 92 Q126 80 112 60" stroke={PALETTE.deepGreen} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Path d="M160 98 Q198 84 214 64" stroke={PALETTE.deepGreen} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Leaf x={112} y={60} angle={-30} length={20} fill={PALETTE.bloomGreen} />
      <Leaf x={214} y={64} angle={28} length={20} fill={PALETTE.bloomGreen} />
      <Blossom x={160} y={top - 2} radius={20} />
      <Blossom x={110} y={60} radius={13} petal={PALETTE.warmPeach} />
      <Blossom x={216} y={62} radius={14} petal={PALETTE.softPink} />
      <Bud x={142} y={70} radius={5} />
      <Circle cx={92} cy={112} r={3} fill={PALETTE.waterBlue} />
      <Circle cx={236} cy={108} r={3.5} fill={PALETTE.waterBlue} />
      <Circle cx={64} cy={78} r={2.5} fill={PALETTE.yellow} />
      <Circle cx={262} cy={84} r={2.5} fill={PALETTE.yellow} />
    </G>}
  </Svg>;
}
