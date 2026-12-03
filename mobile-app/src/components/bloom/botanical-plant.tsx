import Svg, { G, Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { GardenStage } from '@/domain/garden-stage';
import { BLOOM } from './bloom-theme';

/**
 * Remy's Garden, drawn as one miniature scene per growth stage: a ceramic planter with believable shading, soft
 * sunlight, layered background foliage, a ground shadow, and six individually composed plants. Stage thresholds and
 * persistence live in garden-stage.ts; this file only draws what a stage number looks like.
 */
const INK = BLOOM.navy;
const LEAF = { deep: '#3E8462', mid: '#62A987', light: '#8FCAA6', pale: '#B9DEC3', mist: '#D5ECDC' };
const PETAL = { pink: BLOOM.pink, peach: '#FFC2A8', cream: '#FFF6E6' };

/** A leaf growing from (x, y): base at the origin, tip `length` away along `angle` degrees from vertical. */
function Leaf({ x, y, angle, length, fill, vein = true, fillOpacity = 1 }: { x: number; y: number; angle: number; length: number; fill: string; vein?: boolean; fillOpacity?: number }) {
  const w = length * 0.3;
  const d = `M0 0 C${w} ${-length * 0.22} ${w * 0.9} ${-length * 0.8} 0 ${-length} C${-w * 0.9} ${-length * 0.8} ${-w} ${-length * 0.22} 0 0Z`;
  return <G transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Path d={d} fill={fill} fillOpacity={fillOpacity} />
    {vein && <Path d={`M0 ${-length * 0.06} L0 ${-length * 0.8}`} stroke={BLOOM.cream} strokeOpacity={0.4} strokeWidth={Math.max(0.8, length * 0.05)} strokeLinecap="round" />}
  </G>;
}

function Blossom({ x, y, r, petal = PETAL.pink }: { x: number; y: number; r: number; petal?: string }) {
  const turns = [0, 72, 144, 216, 288];
  return <G transform={`translate(${x} ${y})`}>
    {turns.map(angle => <G key={angle} transform={`rotate(${angle})`}>
      <Ellipse cx={0} cy={-r * 0.56} rx={r * 0.44} ry={r * 0.6} fill={petal} />
    </G>)}
    <Circle r={r * 0.36} fill={BLOOM.yellow} />
    <Circle r={r * 0.12} fill={INK} fillOpacity={0.35} />
  </G>;
}

function Bud({ x, y, r, angle = -12 }: { x: number; y: number; r: number; angle?: number }) {
  return <G transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Path d={`M0 ${r * 0.9} C${-r * 0.3} ${r * 0.9} ${-r * 0.5} ${r * 0.3} ${-r * 0.5} 0 C${-r * 0.5} ${-r * 0.8} 0 ${-r * 1.1} 0 ${-r * 1.1} C0 ${-r * 1.1} ${r * 0.5} ${-r * 0.8} ${r * 0.5} 0 C${r * 0.5} ${r * 0.3} ${r * 0.3} ${r * 0.9} 0 ${r * 0.9}Z`} fill={PETAL.pink} />
    <Path d={`M0 ${r * 0.9} C${-r * 0.1} ${r * 1.5} ${r * 0.1} ${r * 1.9} ${r * 0.1} ${r * 2.4}`} stroke={LEAF.deep} strokeWidth={1.6} fill="none" strokeLinecap="round" />
  </G>;
}

/** A small four-point sparkle: milestone and sunlight detail. */
function Sparkle({ x, y, s, color = BLOOM.yellow }: { x: number; y: number; s: number; color?: string }) {
  return <Path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -6 C0.6 -1.5 1.5 -0.6 6 0 C1.5 0.6 0.6 1.5 0 6 C-0.6 1.5 -1.5 0.6 -6 0 C-1.5 -0.6 -0.6 -1.5 0 -6Z" fill={color} />;
}

/** Stem as a soft curve from the soil up to a top point, thicker as the plant matures. */
function Stem({ d, width }: { d: string; width: number }) {
  return <Path d={d} stroke={LEAF.deep} strokeWidth={width} fill="none" strokeLinecap="round" />;
}

function Background({ backdrop }: { backdrop: string }) {
  return <G>
    <Rect x={0} y={0} width={320} height={260} rx={26} fill={backdrop} />
    {/* Soft sunlight from the top right, with two faint shafts. */}
    <Rect x={0} y={0} width={320} height={260} rx={26} fill="url(#bl-sun)" />
    <Path d="M262 -4 L330 -4 L196 150 L170 150Z" fill={BLOOM.yellow} fillOpacity={0.09} />
    <Path d="M300 -4 L330 -4 L236 118 L222 118Z" fill={BLOOM.yellow} fillOpacity={0.07} />
    {/* Layered background foliage: far bushes, then nearer leaves at each edge, all soft. */}
    <Circle cx={36} cy={176} r={34} fill={LEAF.mist} fillOpacity={0.7} />
    <Circle cx={64} cy={158} r={26} fill={LEAF.pale} fillOpacity={0.55} />
    <Circle cx={286} cy={170} r={36} fill={LEAF.mist} fillOpacity={0.7} />
    <Circle cx={256} cy={152} r={24} fill={LEAF.pale} fillOpacity={0.5} />
    <Leaf x={22} y={214} angle={-64} length={70} fill={LEAF.light} fillOpacity={0.35} vein={false} />
    <Leaf x={300} y={214} angle={62} length={72} fill={LEAF.light} fillOpacity={0.35} vein={false} />
    <Leaf x={20} y={130} angle={-38} length={48} fill={LEAF.pale} fillOpacity={0.6} vein={false} />
    <Leaf x={302} y={122} angle={34} length={46} fill={LEAF.pale} fillOpacity={0.6} vein={false} />
  </G>;
}

function Planter() {
  return <G>
    {/* Ground shadow, layered so the pot sits on the surface instead of floating. */}
    <Ellipse cx={160} cy={243} rx={112} ry={10} fill={INK} fillOpacity={0.14} />
    <Ellipse cx={160} cy={241} rx={80} ry={5} fill={INK} fillOpacity={0.14} />
    {/* Ceramic body: light from the left, falling into shadow on the right. */}
    <Path d="M92 160 L228 160 C226 192 218 220 204 232 C198 237 192 239 184 239 L136 239 C128 239 122 237 116 232 C102 220 94 192 92 160Z" fill="url(#bl-pot)" />
    {/* Cobalt glaze band with yellow dots: the one graphic accent on the pot. */}
    <Path d="M96 194 Q160 206 224 194 L221 206 Q160 218 99 206Z" fill={BLOOM.cobalt} />
    {[116, 136, 156, 176, 196, 216].map(x => <Circle key={x} cx={x} cy={200} r={2} fill={BLOOM.yellow} />)}
    {/* Specular highlight and shadow edge. */}
    <Path d="M108 172 Q104 198 116 226" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={5} strokeLinecap="round" fill="none" />
    <Path d="M212 168 Q216 198 204 228" stroke={INK} strokeOpacity={0.08} strokeWidth={10} strokeLinecap="round" fill="none" />
    {/* Rim: a rounded lip with its own shading and a soft top highlight. */}
    <Rect x={82} y={146} width={156} height={18} rx={9} fill="url(#bl-rim)" stroke={INK} strokeOpacity={0.1} strokeWidth={1} />
    <Path d="M96 150 Q160 143 224 150" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={2} fill="none" strokeLinecap="round" />
    {/* Soil: a dark, slightly lit surface. */}
    <Ellipse cx={160} cy={151} rx={70} ry={7} fill="url(#bl-soil)" />
  </G>;
}

function Pebbles() {
  return <G>
    <Ellipse cx={104} cy={158} rx={4} ry={2.6} fill="#D8D0BE" />
    <Ellipse cx={116} cy={162} rx={2.6} ry={1.8} fill="#CFC6B2" />
    <Ellipse cx={218} cy={158} rx={4} ry={2.6} fill="#D8D0BE" />
  </G>;
}

/** Stage 1: a seed resting in the soil, with warm light and a single droplet, so the pot is engaging from day one. */
function SeedStage() {
  return <G>
    <Circle cx={160} cy={138} r={30} fill={BLOOM.yellow} fillOpacity={0.22} />
    <Circle cx={160} cy={140} r={16} fill={BLOOM.yellow} fillOpacity={0.2} />
    <Ellipse cx={160} cy={147} rx={11} ry={7} fill={PETAL.peach} stroke="#B98B63" strokeOpacity={0.5} strokeWidth={1} />
    <Path d="M156 144 Q160 141 164 144" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1.2} fill="none" strokeLinecap="round" />
    <Circle cx={178} cy={128} r={3.2} fill={BLOOM.water} />
    <Path d="M178 124.5 C179.5 126.5 180.4 127.5 181 128.4" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={1} strokeLinecap="round" fill="none" />
    <Sparkle x={126} y={118} s={0.9} />
    <Sparkle x={200} y={104} s={0.7} />
    <Sparkle x={222} y={130} s={0.5} color={BLOOM.water} />
  </G>;
}

export function BotanicalPlant({ stage, backdrop }: { stage: GardenStage; backdrop: string }) {
  return <Svg width="100%" height="100%" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid meet">
    <Defs>
      <RadialGradient id="bl-sun" cx="0.82" cy="0.12" rx="0.7" ry="0.7" fx="0.82" fy="0.12">
        <Stop offset="0" stopColor={BLOOM.yellow} stopOpacity={0.42} />
        <Stop offset="1" stopColor={BLOOM.yellow} stopOpacity={0} />
      </RadialGradient>
      <LinearGradient id="bl-pot" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#FFFFFF" />
        <Stop offset="0.42" stopColor="#F4F0E6" />
        <Stop offset="1" stopColor="#D9D2BF" />
      </LinearGradient>
      <LinearGradient id="bl-rim" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" />
        <Stop offset="1" stopColor="#E7E0CD" />
      </LinearGradient>
      <RadialGradient id="bl-soil" cx="0.5" cy="0.4" rx="0.5" ry="0.6">
        <Stop offset="0" stopColor="#6B5A4E" />
        <Stop offset="1" stopColor="#3D3129" />
      </RadialGradient>
    </Defs>
    <Background backdrop={backdrop} />
    <Planter />
    <Pebbles />
    {stage === 1 && <SeedStage />}
    {stage === 2 && <G>
      <Stem d="M160 150 Q158 138 160 124" width={3.6} />
      <Leaf x={160} y={124} angle={-58} length={24} fill={LEAF.mid} />
      <Leaf x={160} y={124} angle={58} length={24} fill={LEAF.light} />
    </G>}
    {stage === 3 && <G>
      <Stem d="M160 150 C156 130 164 112 160 92" width={4} />
      <Leaf x={158} y={134} angle={-52} length={26} fill={LEAF.mid} />
      <Leaf x={162} y={120} angle={54} length={27} fill={LEAF.light} />
      <Leaf x={160} y={106} angle={-44} length={24} fill={LEAF.mid} />
      <Leaf x={161} y={94} angle={44} length={20} fill={LEAF.light} />
    </G>}
    {stage === 4 && <G>
      <Stem d="M160 150 C154 124 166 100 160 70" width={4.6} />
      <Path d="M158 112 Q138 102 124 84" stroke={LEAF.deep} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M161 98 Q182 88 196 74" stroke={LEAF.deep} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Leaf x={157} y={136} angle={-56} length={30} fill={LEAF.mid} />
      <Leaf x={163} y={124} angle={56} length={30} fill={LEAF.light} />
      <Leaf x={159} y={110} angle={-42} length={28} fill={LEAF.deep} />
      <Leaf x={163} y={96} angle={48} length={26} fill={LEAF.mid} />
      <Leaf x={126} y={86} angle={-62} length={24} fill={LEAF.light} />
      <Leaf x={127} y={86} angle={-22} length={20} fill={LEAF.mid} />
      <Leaf x={196} y={76} angle={62} length={24} fill={LEAF.light} />
      <Leaf x={195} y={76} angle={18} length={20} fill={LEAF.mid} />
      <Leaf x={160} y={72} angle={-18} length={22} fill={LEAF.deep} />
    </G>}
    {stage === 5 && <G>
      <Stem d="M160 150 C154 120 166 96 160 58" width={5} />
      <Path d="M158 112 Q136 100 122 80" stroke={LEAF.deep} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path d="M161 96 Q186 84 198 66" stroke={LEAF.deep} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Leaf x={157} y={138} angle={-56} length={32} fill={LEAF.mid} />
      <Leaf x={163} y={126} angle={56} length={32} fill={LEAF.light} />
      <Leaf x={159} y={112} angle={-40} length={30} fill={LEAF.deep} />
      <Leaf x={163} y={98} angle={46} length={28} fill={LEAF.mid} />
      <Leaf x={122} y={80} angle={-64} length={26} fill={LEAF.light} />
      <Leaf x={123} y={81} angle={-20} length={22} fill={LEAF.mid} />
      <Leaf x={198} y={66} angle={60} length={26} fill={LEAF.light} />
      <Leaf x={197} y={67} angle={14} length={22} fill={LEAF.mid} />
      <Leaf x={159} y={70} angle={-34} length={24} fill={LEAF.deep} />
      <Bud x={142} y={80} r={5} angle={-20} />
      <Blossom x={122} y={74} r={11} petal={PETAL.peach} />
      <Blossom x={198} y={58} r={12} petal={PETAL.pink} />
      <Blossom x={160} y={46} r={15} petal={PETAL.pink} />
    </G>}
    {stage === 6 && <G>
      <Stem d="M160 150 C154 118 168 92 160 48" width={5.6} />
      <Path d="M158 114 Q132 100 116 76" stroke={LEAF.deep} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M161 96 Q190 82 206 58" stroke={LEAF.deep} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M160 74 Q146 60 138 42" stroke={LEAF.deep} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <Leaf x={157} y={140} angle={-58} length={34} fill={LEAF.mid} />
      <Leaf x={163} y={128} angle={58} length={34} fill={LEAF.light} />
      <Leaf x={159} y={114} angle={-42} length={32} fill={LEAF.deep} />
      <Leaf x={163} y={100} angle={44} length={30} fill={LEAF.mid} />
      <Leaf x={116} y={76} angle={-66} length={28} fill={LEAF.light} />
      <Leaf x={117} y={77} angle={-18} length={24} fill={LEAF.mid} />
      <Leaf x={206} y={58} angle={64} length={28} fill={LEAF.light} />
      <Leaf x={205} y={59} angle={16} length={24} fill={LEAF.mid} />
      <Leaf x={138} y={42} angle={-50} length={22} fill={LEAF.deep} />
      <Leaf x={160} y={48} angle={-10} length={24} fill={LEAF.mid} />
      <Leaf x={160} y={48} angle={24} length={20} fill={LEAF.light} />
      {/* Foreground leaves draping over the rim give the plant depth. */}
      <Leaf x={100} y={150} angle={-110} length={22} fill={LEAF.deep} />
      <Leaf x={222} y={150} angle={112} length={20} fill={LEAF.deep} />
      <Blossom x={116} y={66} r={12} petal={PETAL.cream} />
      <Blossom x={206} y={48} r={13} petal={PETAL.pink} />
      <Blossom x={160} y={34} r={16} petal={PETAL.pink} />
      <Blossom x={138} y={30} r={9} petal={PETAL.peach} />
      <Bud x={178} y={80} r={5} angle={10} />
      <Sparkle x={86} y={92} s={0.8} />
      <Sparkle x={244} y={96} s={0.6} />
      <Sparkle x={262} y={60} s={0.9} />
      <Circle cx={92} cy={112} r={2.6} fill={BLOOM.water} />
      <Circle cx={236} cy={104} r={3} fill={BLOOM.water} />
      {/* A small butterfly: the only moving-looking detail, kept quiet. */}
      <G transform="translate(238 70) rotate(-14)">
        <Ellipse cx={-5} cy={0} rx={5} ry={4} fill={BLOOM.cobalt} fillOpacity={0.75} />
        <Ellipse cx={5} cy={0} rx={5} ry={4} fill={BLOOM.cobalt} fillOpacity={0.75} />
        <Path d="M0 -3 L0 4" stroke={INK} strokeWidth={1} strokeLinecap="round" />
      </G>
    </G>}
  </Svg>;
}
