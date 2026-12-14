import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cubicBezier, steps, useReducedMotion } from 'react-native-reanimated';
import { AppText } from '@/components/ui/core';
import type { InventoryReadItem } from '@/domain/backend-inventory-read-model';
import { freshness, spriteOf, stackBadge, stacks, type Place, type Stack, type Zone } from '@/domain/kitchen-places';
import { StackCount } from './pixel-font';
import { dueLabel, kitchenSceneMessages } from '@/i18n/kitchen-scene';
import { feedback } from '@/services/feedback';
import { backendFoodName, backendQuantityLabel } from '@/utils/backend-kitchen-view';
import { KITCHEN, PX, PixelPanel, PixelSprite, type PixelColors } from './pixel';

type T = (typeof kitchenSceneMessages)['en'];
type Language = 'en' | 'ar';
type Days = (item: InventoryReadItem) => number | null;
export const DUE_COLOR = { expired: '#B3261E', soon: '#B5155E' } as const;
const TILE = 56, GAP = 6, SPRITE = 48;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
// Food pops onto the shelf when the place opens: a short rise and scale-up from 92%, never from nothing.
const POP = { from: { opacity: 0, transform: [{ translateY: -6 }, { scale: 0.92 }] }, to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] } };
// The inside light flicking on: dark, a flicker, then lit, in stepped frames.
const LIGHTS_ON = { '0%': { opacity: 1 }, '40%': { opacity: 0.2 }, '55%': { opacity: 0.55 }, '100%': { opacity: 0 } };

/**
 * How each place looks open, from the references: a lit fridge with glass shelves, a crisper and door bins; an icy freezer with
 * wire baskets; a wooden pantry with its doors swung open; the pink cupboard under the counter with a wicker fruit basket.
 */
type Look = {
  frame: PixelColors; back: string; side: string; shelf: PixelColors;
  /** Clear plastic (crisper, freezer drawer: the food shows through) or a wicker basket front. */
  drawer: { style: 'clear' | 'basket'; line: string };
  lamp?: boolean; frost?: boolean; planks?: string; doors?: PixelColors; door?: boolean;
};
// Frosted glass, nearly white with a soft edge, like the references' fridge shelves.
const GLASS: PixelColors = { fill: '#EEF4FB', light: '#FFFFFF', shade: '#CBD8EA', line: '#A3B6D2' };
const WIRE: PixelColors = { fill: '#B9C8E8', light: '#E4ECFA', shade: '#8FA3CF', line: '#5E74A8' };
const LOOKS: Record<Place, Look> = {
  fridge: { frame: KITCHEN.fridge, back: '#EEF3FF', side: '#DCE4F8', shelf: GLASS, drawer: { style: 'clear', line: '#A3B6D2' }, lamp: true, door: true },
  freezer: { frame: KITCHEN.freezer, back: '#E2ECFF', side: '#CAD8F6', shelf: WIRE, drawer: { style: 'clear', line: '#8FA3CF' }, lamp: true, frost: true },
  pantry: { frame: KITCHEN.pantry, back: '#EBC48F', side: '#D6A86C', shelf: KITCHEN.wood, drawer: { style: 'basket', line: '#6A3A12' }, planks: '#C9955A', doors: KITCHEN.pantry },
  counter: { frame: KITCHEN.cabinet, back: '#F6E2EC', side: '#EAC9DA', shelf: KITCHEN.wood, drawer: { style: 'basket', line: '#5E3A12' }, doors: KITCHEN.cabinet },
  other: { frame: KITCHEN.wood, back: '#F2DDBC', side: '#E0C298', shelf: KITCHEN.wood, drawer: { style: 'basket', line: '#5E3A12' }, planks: '#D9B886' },
};

/** One food standing on a shelf. The sprite is the button; its shadow grounds it. Pressed, it squashes and springs back. */
function Food({ pile, days, t, language, onPress, order }: { pile: Stack; days: number | null; t: T; language: Language; onPress: () => void; order: number }) {
  const item = pile.item, badge = stackBadge(pile);
  const name = backendFoodName(item, language);
  const amount = backendQuantityLabel(pile.total === null ? item : { ...item, quantity: String(pile.total) }, language);
  const reduced = useReducedMotion(); const [pressed, setPressed] = useState(false);
  const squash = pressed && !reduced;
  return <Animated.View style={!reduced && { animationName: POP, animationDuration: 180, animationDelay: Math.min(order * 28, 300), animationFillMode: 'backwards', animationTimingFunction: EASE_OUT }}>
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={[name, amount, dueLabel(t, days)].filter(Boolean).join(', ')}
      onPress={() => { feedback.select(); onPress(); }} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} hitSlop={{ top: 6, bottom: 30 }}
      style={{ width: TILE, height: SPRITE + 4, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', bottom: 0, width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(14, 20, 64, 0.14)' }} />
      {/* Squash from the bottom: wider and shorter, anchored on the shelf. */}
      <Animated.View style={{ transformOrigin: 'bottom', transform: [{ scaleX: squash ? 1.08 : 1 }, { scaleY: squash ? 0.9 : 1 }], transitionProperty: 'transform', transitionDuration: '100ms', transitionTimingFunction: EASE_OUT }}>
        <PixelSprite name={spriteOf(item)} size={SPRITE} />
        {badge && <StackCount label={badge} />}
      </Animated.View>
    </AnimatedPressable>
  </Animated.View>;
}

/** The little label on the shelf edge under each food, like a price tag: the name, and how soon to use it when that matters. */
function Tag({ item, days, t, language, onPress }: { item: InventoryReadItem; days: number | null; t: T; language: Language; onPress: () => void }) {
  const state = freshness(days); const due = state === 'soon' || state === 'expired' ? dueLabel(t, days) : null;
  return <Pressable accessible={false} onPress={onPress} style={{ width: TILE, alignItems: 'center' }}>
    <View style={{ maxWidth: TILE, paddingHorizontal: 3, paddingVertical: 1, backgroundColor: due ? (state === 'expired' ? '#FCD9D6' : KITCHEN.note.fill) : 'rgba(255, 253, 246, 0.92)', borderWidth: PX / 2 + 0.5, borderColor: due ? DUE_COLOR[state as 'soon' | 'expired'] : 'rgba(14, 20, 64, 0.18)' }}>
      <AppText numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ fontSize: 11, lineHeight: 14, fontWeight: '600', color: KITCHEN.ink, textAlign: 'center' }}>{backendFoodName(item, language)}</AppText>
      {due && <AppText numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ fontSize: 10, lineHeight: 12, fontWeight: '700', color: DUE_COLOR[state as 'soon' | 'expired'], textAlign: 'center' }}>{due}</AppText>}
    </View>
  </Pressable>;
}

/** Rows of food on one shelf (or in one drawer or bin), wrapping to as many rows as the food needs. */
function Shelf({ items, width, look, kind, days, t, language, onSelect }: { items: readonly InventoryReadItem[]; width: number; look: Look; kind: Zone['kind']; days: Days; t: T; language: Language; onSelect: (id: string) => void }) {
  const clearDrawer = kind === 'drawer' && look.drawer.style === 'clear';
  const inner = clearDrawer ? width - 12 : width;
  const perRow = Math.max(1, Math.floor((inner + GAP) / (TILE + GAP)));
  // One tile per food: batches of the same food stack, with the count in the corner.
  const piles = stacks(items);
  const rows: Stack[][] = [];
  for (let i = 0; i < piles.length; i += perRow) rows.push(piles.slice(i, i + perRow));
  if (!rows.length) rows.push([]);
  const content = <View style={{ gap: 10 }}>{rows.map((row, r) => <View key={r}>
    <View style={{ flexDirection: 'row', gap: GAP, paddingHorizontal: 2, minHeight: row.length ? SPRITE + 4 : 52, alignItems: 'flex-end' }}>
      {row.length ? row.map((pile, i) => <Food key={pile.item.id} order={r * perRow + i} pile={pile} days={days(pile.item)} t={t} language={language} onPress={() => onSelect(pile.item.id)} />)
        : <View style={{ flex: 1, justifyContent: 'center', paddingTop: 4, paddingBottom: kind === 'shelf' ? 10 : 22 }}><AppText maxFontSizeMultiplier={1.3} style={{ textAlign: language === 'ar' ? 'right' : 'left', fontSize: 13, lineHeight: 20, color: '#424B73' }}>{t.emptyZone}</AppText></View>}
      {/* Door bins are clear rails: a white lip across the bottom of the bottles, never a coloured cover. */}
      {kind === 'door' && <View pointerEvents="none" style={{ position: 'absolute', left: -4, right: -4, bottom: 0, height: 12, backgroundColor: 'rgba(255, 255, 255, 0.5)', borderTopWidth: PX, borderTopColor: '#FFFFFF', borderBottomWidth: PX, borderBottomColor: look.drawer.line }} />}
      {/* A wicker basket front: low, so the fruit stays in view. */}
      {kind === 'drawer' && look.drawer.style === 'basket' && <View pointerEvents="none" style={{ position: 'absolute', left: -4, right: -4, bottom: 0, height: 14, backgroundColor: KITCHEN.wood.light, borderWidth: PX, borderColor: look.drawer.line, flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' }}>
        {Array.from({ length: 140 }, (_, i) => <View key={i} style={{ width: 6, height: 5, borderRightWidth: PX / 2 + 0.5, borderBottomWidth: PX / 2 + 0.5, borderColor: KITCHEN.wood.shade }} />)}
      </View>}
    </View>
    {kind === 'shelf' && <PixelPanel colors={look.shelf} style={{ height: 5 * PX, marginHorizontal: -6 }} />}
    {/* The clear drawer's frosted floor, under the food. */}
    {clearDrawer && <View style={{ height: 3 * PX, marginHorizontal: -4, backgroundColor: 'rgba(255, 255, 255, 0.75)', borderTopWidth: PX, borderTopColor: look.drawer.line }} />}
    {row.length > 0 && <View style={{ flexDirection: 'row', gap: GAP, paddingHorizontal: 2, marginTop: 4 }}>
      {row.map(pile => <Tag key={pile.item.id} item={pile.item} days={days(pile.item)} t={t} language={language} onPress={() => onSelect(pile.item.id)} />)}
    </View>}
  </View>)}</View>;
  if (!clearDrawer) return content;
  // The crisper is a clear plastic box: a thin pale outline, a white rim, and a handle notch on the top edge. The food shows through.
  return <View style={{ borderWidth: PX, borderColor: look.drawer.line, backgroundColor: 'rgba(255, 255, 255, 0.28)', paddingHorizontal: 6, paddingTop: 12, paddingBottom: 8 }}>
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: PX, backgroundColor: '#FFFFFF' }} />
    <View pointerEvents="none" style={{ position: 'absolute', top: 2, alignSelf: 'center', width: 32, height: 3 * PX, backgroundColor: look.drawer.line, opacity: 0.7 }} />
    {content}
  </View>;
}

function ZoneBlock({ place, zone, width, look, days, t, language, onSelect }: { place: Place; zone: Zone & { items: InventoryReadItem[] }; width: number; look: Look; days: Days; t: T; language: Language; onSelect: (id: string) => void }) {
  const label = t.zones[place][zone.key];
  return <View accessibilityRole="summary" accessibilityLabel={`${label}, ${t.items(zone.items.length)}`} style={{ gap: 6 }}>
    <AppText maxFontSizeMultiplier={1.3} style={{ textAlign: language === 'ar' ? 'right' : 'left', fontSize: 13, lineHeight: 20, fontWeight: '700', color: '#424B73' }}>{label}</AppText>
    <Shelf items={zone.items} width={width} look={look} kind={zone.kind} days={days} t={t} language={language} onSelect={onSelect} />
  </View>;
}

/** The back wall of the inside: lamp glow at the top, frost in the freezer, planks in the pantry, darker side walls for depth. */
function Inside({ look, children, onWidth, style }: { look: Look; children: ReactNode; onWidth: (w: number) => void; style?: object }) {
  const reduced = useReducedMotion();
  return <View onLayout={e => onWidth(Math.round(e.nativeEvent.layout.width) - 28)} style={[{ backgroundColor: look.back, paddingHorizontal: 14, paddingTop: look.lamp ? 26 : 16, paddingBottom: 16, gap: 20, justifyContent: 'flex-start', overflow: 'hidden' }, style]}>
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, backgroundColor: look.side }} />
    <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 6, backgroundColor: look.side }} />
    {look.planks && Array.from({ length: 8 }, (_, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: `${(i + 1) * 12}%`, width: PX / 2 + 0.5, backgroundColor: look.planks }} />)}
    {look.lamp && <>
      {/* The light inside: a lamp bar and a flat band of glow under it. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 22, backgroundColor: 'rgba(255, 251, 230, 0.75)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 6, left: '32%', right: '32%', height: 3 * PX, backgroundColor: '#FFF3B8', borderWidth: PX / 2 + 0.5, borderColor: '#E0C232' }} />
    </>}
    {look.frost && [[8, 40], [30, 120], [70, 64], [90, 200], [15, 260], [60, 330]].map(([x, y], i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', left: `${x}%`, top: y, width: PX, height: PX, backgroundColor: '#FFFFFF' }} />)}
    {children}
    {/* Opening the door: the inside starts dark and the light flicks on (a plain quick fade with Reduce Motion). */}
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(14, 20, 64, 0.55)', opacity: 0 },
      reduced ? { animationName: { from: { opacity: 0.5 }, to: { opacity: 0 } }, animationDuration: 160 }
        : { animationName: LIGHTS_ON, animationDuration: 280, animationTimingFunction: steps(4) }]} />
  </View>;
}

/**
 * A place opened up, full width: its frame, the lit inside with each zone, and for the fridge the open door with its bins on the
 * side; pantry and cupboard doors swing open at both edges. Food stands on the shelves with a tag on the shelf edge under it.
 */
export function PlaceInterior({ place, zones, days, language, onSelect, minHeight = 0 }: { place: Place; zones: (Zone & { items: InventoryReadItem[] })[]; days: Days; language: Language; onSelect: (id: string) => void; minHeight?: number }) {
  const t = kitchenSceneMessages[language]; const look = LOOKS[place];
  const [inner, setInner] = useState(260), [doorW, setDoorW] = useState(100);
  const main = zones.filter(zone => !(look.door && zone.kind === 'door')), doorZones = look.door ? zones.filter(zone => zone.kind === 'door') : [];
  // Keep empty single-shelf interiors compact and let populated shelves grow naturally.
  minHeight = Math.min(minHeight, 116 * main.length + 80);
  const body = <PixelPanel colors={look.frame} style={{ flex: 1, padding: 5 * PX, minHeight }}>
    <View style={{ flex: 1, direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', gap: 6 }}>
      <Inside look={look} onWidth={setInner} style={{ flex: 1 }}>
        {main.map(zone => <ZoneBlock key={zone.key} place={place} zone={zone} width={inner} look={look} days={days} t={t} language={language} onSelect={onSelect} />)}
      </Inside>
      {/* The open fridge door, seen from the front: bins of bottles, jars and eggs. */}
      {doorZones.length > 0 && <PixelPanel colors={KITCHEN.door} style={{ width: '34%', padding: 3 * PX }}>
        <Inside look={{ ...look, back: '#F6F8FF', lamp: false }} onWidth={setDoorW} style={{ flex: 1, paddingHorizontal: 8 }}>
          {doorZones.map(zone => <ZoneBlock key={zone.key} place={place} zone={zone} width={doorW + 12} look={look} days={days} t={t} language={language} onSelect={onSelect} />)}
        </Inside>
      </PixelPanel>}
    </View>
  </PixelPanel>;
  if (!look.doors) return body;
  // Cupboard doors swung open at both sides, drawn narrower and shorter, like they're turned towards you.
  const door = (side: 'left' | 'right') => <PixelPanel colors={look.doors!} style={{ width: 26, marginVertical: 16, padding: 2 * PX }}>
    <View style={{ flex: 1, margin: PX, borderWidth: PX, borderColor: look.doors!.shade }} />
    <View style={{ position: 'absolute', top: '48%', [side === 'left' ? 'right' : 'left']: 4, width: 2 * PX, height: 6 * PX, backgroundColor: KITCHEN.fridge.line }} />
  </PixelPanel>;
  return <View style={{ flexDirection: 'row', alignItems: 'stretch', minHeight }}>
    {door('left')}
    <View style={{ flex: 1 }}>{body}</View>
    {door('right')}
  </View>;
}
