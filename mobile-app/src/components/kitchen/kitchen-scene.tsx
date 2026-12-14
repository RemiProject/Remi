import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import Animated, { cubicBezier, steps, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, useBottomNavigationInset } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import type { InventoryReadItem } from '@/domain/backend-inventory-read-model';
import { freshness, placeOf, spriteOf, stackBadge, stacks, type Place, type placeSummary } from '@/domain/kitchen-places';
import { StackCount } from './pixel-font';
import { dueLabel, kitchenSceneMessages } from '@/i18n/kitchen-scene';
import { feedback } from '@/services/feedback';
import { useRemyTheme } from '@/theme/provider';
import { useRemyFonts } from '@/theme/fonts';
import { backendFoodName, backendQuantityLabel } from '@/utils/backend-kitchen-view';
import { KITCHEN, PX, PixelPanel, PixelSprite, type PixelColors } from './pixel';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const SPRITE = 32, SLOT = 36, M = 16;
type Summary = ReturnType<typeof placeSummary>;
type T = (typeof kitchenSceneMessages)['en'];
type Language = 'en' | 'ar';

/** Scene text stays the app's DM Sans; the room is fixed-size, so it grows a little with Dynamic Type and the List view carries the rest. */
function Label({ children, size = 13, weight = '700', color = KITCHEN.ink, lines = 1 }: { children: ReactNode; size?: number; weight?: '400' | '600' | '700'; color?: string; lines?: number }) {
  return <AppText numberOfLines={lines} maxFontSizeMultiplier={1.3} style={{ fontSize: size, lineHeight: Math.round(size * 1.3), fontWeight: weight, color }}>{children}</AppText>;
}

/** Something in the room you can open. Pressed, it squashes a little (wider, shorter) like a game object, then springs back. */
function Piece({ label, onPress, colors, style, children, bare }: { label: string; onPress: () => void; colors?: PixelColors; style: ViewStyle; children: ReactNode; bare?: boolean }) {
  const reduced = useReducedMotion(); const [pressed, setPressed] = useState(false);
  const squash = pressed && !reduced;
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { feedback.select(); onPress(); }}
    onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} pressRetentionOffset={16}
    style={[style, { transform: [{ scaleX: squash ? 1.015 : 1 }, { scaleY: squash ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: '110ms', transitionTimingFunction: EASE_OUT }]}>
    {bare || !colors ? children : <PixelPanel colors={colors} style={{ flex: 1, padding: 4 * PX + 2, gap: 6 }}>{children}</PixelPanel>}
  </AnimatedPressable>;
}

function Sign({ t, place, count }: { t: T; place: Place; count: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><Label>{t.places[place]}</Label><Label size={12} weight="600" color="#4A5285">{count.toLocaleString(t === kitchenSceneMessages.ar ? 'ar' : 'en')}</Label></View>;
}

const fitIn = (width: number, size = SPRITE) => Math.max(1, Math.floor((width + SLOT - SPRITE) / (size + SLOT - SPRITE)));
/** Food standing in a row (or a few rows), as many as fit, with "+N" for the rest. 32 or 48 pt, so art pixels stay whole. */
function Row({ items, width, t, rows = 1, size = SPRITE }: { items: readonly InventoryReadItem[]; width: number; t: T; rows?: number; size?: 32 | 48 }) {
  const fit = fitIn(width, size) * rows;
  // One sprite per food, with its count in the corner, however many batches it has.
  const piles = stacks(items);
  const shown = piles.length > fit ? piles.slice(0, fit - 1) : piles;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', rowGap: 6, columnGap: SLOT - SPRITE, width }}>
    {shown.map(pile => { const badge = stackBadge(pile); return <View key={pile.item.id}><PixelSprite name={spriteOf(pile.item)} size={size} />{badge && <StackCount label={badge} size={size === 48 ? 2 : 1.5} />}</View>; })}
    {piles.length > shown.length && <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Label size={12}>{t.more(piles.length - shown.length)}</Label></View>}
  </View>;
}

/** An RPG "!" emote over a place with food to use soon (pink) or past its date (red). It bobs in two frames; still with Reduce Motion. */
const BOB = { '0%': { transform: [{ translateY: 0 }] }, '50%': { transform: [{ translateY: -3 }] }, '100%': { transform: [{ translateY: 0 }] } };
function Emote({ level, style }: { level: 'soon' | 'expired' | null; style: ViewStyle }) {
  const reduced = useReducedMotion();
  if (!level) return null;
  const ink = level === 'expired' ? '#B3261E' : '#B5155E';
  return <Animated.View accessible={false} pointerEvents="none" style={[{ position: 'absolute', alignItems: 'flex-start' }, style,
    !reduced && { animationName: BOB, animationDuration: 1100, animationIterationCount: 'infinite', animationTimingFunction: steps(2) }]}>
    <PixelPanel colors={{ fill: '#FFFFFF', light: '#FFFFFF', shade: '#E4E8F7', line: ink }} style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      <AppText maxFontSizeMultiplier={1} style={{ fontSize: 15, lineHeight: 17, fontWeight: '800', color: ink }}>!</AppText>
    </PixelPanel>
    <View style={{ marginLeft: 6, marginTop: -PX, width: 2 * PX, height: 2 * PX, backgroundColor: ink }} />
  </Animated.View>;
}
const levelOf = (s: { soon: number; expired: number }) => s.expired ? 'expired' as const : s.soon ? 'soon' as const : null;

/**
 * 3/4-view depth for a piece of furniture, the way top-down pixel games show volume: a lit top face, a darker side face,
 * a hard shadow cast on the wall beside it and a contact shadow on the floor. Drawn behind the piece; decor only.
 */
const SHADOW = 'rgba(58, 44, 120, 0.16)';
function Depth({ x, top, width, bottom, face, side, rtl }: { x: number; top: number; width: number; bottom: number; face: string; side: string; rtl: boolean }) {
  const at = (left: number) => (rtl ? { right: left } : { left });
  const D = 3 * PX;
  return <>
    <View pointerEvents="none" style={{ position: 'absolute', top: top + 10, ...at(x + width + D), width: D + 2, height: bottom - top - 10, backgroundColor: SHADOW }} />
    <View pointerEvents="none" style={{ position: 'absolute', top: bottom - 2, ...at(x - 2), width: width + D + 8, height: 3 * PX, backgroundColor: 'rgba(58, 44, 120, 0.24)' }} />
    <View pointerEvents="none" style={{ position: 'absolute', top: top - D, ...at(x + D), width: width - D + PX, height: D + PX, backgroundColor: face, borderTopWidth: PX, borderColor: KITCHEN.fridge.line, [rtl ? 'borderRightWidth' : 'borderLeftWidth']: PX }} />
    <View pointerEvents="none" style={{ position: 'absolute', top: top - D, ...at(x + width - PX), width: D + PX, height: bottom - top + D, backgroundColor: side, borderColor: KITCHEN.fridge.line, borderTopWidth: PX, [rtl ? 'borderLeftWidth' : 'borderRightWidth']: PX, borderBottomWidth: PX }} />
  </>;
}

/** Light through the window: a soft shaft falling across the room by day (warm, amber at dusk); none at night. */
const SHAFT: Record<DayPhase, string | null> = { dawn: 'rgba(255, 214, 190, 0.22)', day: 'rgba(255, 244, 200, 0.26)', dusk: 'rgba(255, 176, 112, 0.22)', night: null };
function LightShaft({ phase, x, top, width, floor, roomWidth, rtl }: { phase: DayPhase; x: number; top: number; width: number; floor: number; roomWidth: number; rtl: boolean }) {
  const fill = SHAFT[phase];
  if (!fill) return null;
  const fx = (v: number) => (rtl ? roomWidth - v : v);
  const pts = [[x + 12, top], [x + width - 12, top], [x + width - 110, floor], [x - 96, floor]].map(([px, py]) => `${fx(px)},${py}`).join(' ');
  return <Svg pointerEvents="none" accessible={false} width={roomWidth} height={floor} style={{ position: 'absolute', left: 0, top: 0 }}><Polygon points={pts} fill={fill} /></Svg>;
}

/** Kettle steam: two puffs rising and fading, stepped like sprite frames. Off with Reduce Motion. */
const PUFF = { from: { opacity: 0.85, transform: [{ translateY: 0 }] }, to: { opacity: 0, transform: [{ translateY: -16 }] } };
function Steam() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: -14, left: 10, width: 14, height: 18 }}>
    {[0, 1].map(i => <Animated.View key={i} style={{ position: 'absolute', bottom: 0, left: i * 6, width: 2 * PX, height: 2 * PX, backgroundColor: '#FFFFFF', borderWidth: PX / 2 + 0.5, borderColor: '#C8D2EA',
      animationName: PUFF, animationDuration: 1600, animationDelay: i * 800, animationIterationCount: 'infinite', animationTimingFunction: steps(4) }} />)}
  </View>;
}

const describe = (t: T, place: Place, s: Summary[Place]) => [t.places[place], t.items(s.count), s.soon ? t.soonCount(s.soon) : '', s.expired ? t.expiredCount(s.expired) : ''].filter(Boolean).join(', ');

/** The time of day, which the window, the lights and the greeting follow, so the kitchen is a little different each visit. */
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';
export const dayPhase = (hour: number): DayPhase => hour < 5 || hour >= 20 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : 'dusk';
// Flat bands of sky, the pixel-art way (no gradients): top, middle, horizon.
const SKY: Record<DayPhase, readonly [string, string, string]> = {
  dawn: ['#F6C4B0', '#FBDDC4', '#CFE6F7'], day: ['#8FD0F5', '#B4E0FA', '#D9F0FC'],
  dusk: ['#E98A6E', '#F5B486', '#C7A3D8'], night: ['#1C2456', '#27306A', '#36407E'],
};
export function useDayPhase() {
  const [phase, setPhase] = useState(() => dayPhase(new Date().getHours()));
  useEffect(() => { const timer = setInterval(() => setPhase(dayPhase(new Date().getHours())), 60_000); return () => clearInterval(timer); }, []);
  return phase;
}

/** The window: the sky outside follows the real time of day, framed by curtains on a rod. Decor, so it's hidden from screen readers. */
const DRIFT = { from: { transform: [{ translateX: -10 }] }, to: { transform: [{ translateX: 14 }] } };
function Window({ phase, width, height }: { phase: DayPhase; width: number; height: number }) {
  const reduced = useReducedMotion();
  const sky = SKY[phase], frame = { fill: '#FFFFFF', light: '#FFFFFF', shade: '#D5DCF5', line: '#1734BE' };
  const band = Math.round((height - 16) / 3);
  const body = phase === 'night' ? '#F7F1C8' : phase === 'day' ? '#FFE27A' : '#FFB86A';
  const sunY = phase === 'day' ? 10 : phase === 'night' ? 12 : height - 16 - 30;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ width, height }}>
    <PixelPanel colors={frame} style={{ position: 'absolute', left: 10, right: 10, top: 6, bottom: 0, padding: 3 * PX }}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        {sky.map((color, i) => <View key={i} style={{ height: i === 2 ? undefined : band, flex: i === 2 ? 1 : undefined, backgroundColor: color }} />)}
        {/* Sun or moon: a stepped disc of pixels, low at dawn and dusk. */}
        <View style={{ position: 'absolute', top: sunY, right: 18, width: 16, height: 16 }}>
          <View style={{ position: 'absolute', left: 4, right: 4, top: 0, bottom: 0, backgroundColor: body }} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: 4, bottom: 4, backgroundColor: body }} />
          <View style={{ position: 'absolute', left: 2, right: 2, top: 2, bottom: 2, backgroundColor: body }} />
          {phase === 'night' && <View style={{ position: 'absolute', left: 7, right: -2, top: -1, bottom: 5, backgroundColor: sky[0] }} />}
        </View>
        {phase === 'night' ? [[14, 10], [40, 22], [64, 8], [30, 40], [86, 30]].map(([x, y], i) => <View key={i} style={{ position: 'absolute', left: x, top: y, width: PX, height: PX, backgroundColor: '#FFFFFF' }} />)
          : [[12, 18, 26], [50, 32, 20]].map(([x, y, w], i) => <Animated.View key={i} style={[{ position: 'absolute', left: x, top: y, width: w, height: 3 * PX, backgroundColor: phase === 'day' ? '#FFFFFF' : '#FDE9DA', opacity: 0.9 },
            !reduced && { animationName: DRIFT, animationDuration: 14000 + i * 5000, animationDirection: 'alternate', animationIterationCount: 'infinite', animationTimingFunction: steps(12) }]} />)}
        {/* Distant hills along the horizon. */}
        <View style={{ position: 'absolute', left: -6, right: -6, bottom: 0, height: 12, flexDirection: 'row', alignItems: 'flex-end' }}>
          {[10, 6, 12, 8, 11, 5, 9].map((h, i) => <View key={i} style={{ flex: 1, height: h, backgroundColor: phase === 'night' ? '#2A6F4F' : '#7CBF6A' }} />)}
        </View>
        {/* Window bars. */}
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', marginLeft: -PX, width: 2 * PX, backgroundColor: frame.fill }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: '45%', height: 2 * PX, backgroundColor: frame.fill }} />
      </View>
    </PixelPanel>
    {/* Curtain rod and curtains, in the app's pink. */}
    <View style={{ position: 'absolute', left: 0, right: 0, top: 2, height: 2 * PX, backgroundColor: KITCHEN.wood.shade }} />
    <PixelPanel colors={KITCHEN.cabinet} style={{ position: 'absolute', left: 2, top: 4, width: 22, bottom: 10 }} />
    <PixelPanel colors={KITCHEN.cabinet} style={{ position: 'absolute', right: 2, top: 4, width: 22, bottom: 10 }} />
    {/* The sill. */}
    <PixelPanel colors={KITCHEN.wood} style={{ position: 'absolute', left: 6, right: 6, bottom: -6, height: 5 * PX }} />
  </View>;
}

/** Fairy lights strung under the ceiling; at night they glow. */
const TWINKLE = { from: { opacity: 1 }, to: { opacity: 0.45 } };
export function Lights({ width, phase }: { width: number; phase: DayPhase }) {
  const reduced = useReducedMotion(); const night = phase === 'night';
  const bulbs = Math.floor((width - 24) / 34);
  const colors = ['#F590C2', '#F8E45C', '#7189F2', '#8CCB9A'];
  return <View accessible={false} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height: 18 }}>
    <View style={{ position: 'absolute', left: 0, right: 0, top: 4, height: PX / 2 + 0.5, backgroundColor: '#8A6A4A' }} />
    {Array.from({ length: bulbs }, (_, i) => <View key={i} style={{ position: 'absolute', left: 18 + i * 34, top: 5 + (i % 2) * 3, alignItems: 'center' }}>
      <View style={{ width: PX, height: PX * 2, backgroundColor: '#5E4A3A' }} />
      <Animated.View style={[{ width: 3 * PX, height: 4 * PX, backgroundColor: colors[i % 4], borderWidth: night ? PX : 0, borderColor: '#FFF6C8' },
        night && !reduced && { animationName: TWINKLE, animationDuration: 900 + (i % 5) * 170, animationDirection: 'alternate', animationIterationCount: 'infinite', animationTimingFunction: steps(2) }]} />
      {/* At night each bulb throws a small warm pool of light on the wall. */}
      {night && <View style={{ marginTop: 2, width: 18, height: 10, borderRadius: 9, backgroundColor: 'rgba(255, 226, 140, 0.22)' }} />}
    </View>)}
  </View>;
}

/** A small pixel button on the wall (List, Add). */
export function WallButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return <Piece label={label} onPress={onPress} style={{ width: 48, height: 48 }} bare>
    <PixelPanel colors={KITCHEN.fridge} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={20} color={KITCHEN.fridge.line} /></PixelPanel>
  </Piece>;
}

/** Search is a paper note pinned to the wall: it belongs to the room instead of sitting on top of it. */
function SearchNote({ value, onChangeText, placeholder, rtl }: { value: string; onChangeText: (text: string) => void; placeholder: string; rtl: boolean }) {
  const fonts = useRemyFonts();
  return <View style={{ transform: [{ rotate: rtl ? '0.6deg' : '-0.6deg' }] }}>
    <PixelPanel colors={KITCHEN.inside} style={{ direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 5 * PX, minHeight: 48 }}>
      <Icon name="search" size={18} color="#4A5285" />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#4A5285" accessibilityLabel={placeholder}
        autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing"
        style={{ flex: 1, position: 'relative', zIndex: 1, minWidth: 0, minHeight: 48, fontSize: 16, fontFamily: rtl ? fonts.arabicRegular : fonts.body, color: KITCHEN.ink, textAlign: rtl ? 'right' : 'left' }} />
    </PixelPanel>
    {/* The pin. */}
    <View pointerEvents="none" style={{ position: 'absolute', top: -3, left: '50%', marginLeft: -4, width: 4 * PX, height: 4 * PX, backgroundColor: '#ED2B8C', borderWidth: PX, borderColor: '#B5155E' }} />
  </View>;
}

/** Matches for the search, on a notepad over the room; tapping one opens its place with its item card. */
function Results({ items, days, t, language, onPick }: { items: readonly InventoryReadItem[]; days: (item: InventoryReadItem) => number | null; t: T; language: Language; onPick: (item: InventoryReadItem) => void }) {
  return <PixelPanel colors={KITCHEN.inside} style={{ flex: 1, padding: 4 * PX }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 2 }}>
      {items.length ? stacks(items).map(pile => {
        const item = pile.item, badge = stackBadge(pile), amount = backendQuantityLabel(pile.total === null ? item : { ...item, quantity: String(pile.total) }, language);
        const state = freshness(days(item)); const due = state === 'soon' || state === 'expired' ? dueLabel(t, days(item)) : null;
        const name = backendFoodName(item, language);
        return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={[name, amount, t.places[placeOf(item)], due].filter(Boolean).join(', ')}
          onPress={() => { feedback.select(); onPick(item); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 6, borderRadius: 4, backgroundColor: pressed ? '#F1EAD6' : 'transparent' })}>
          <View><PixelSprite name={spriteOf(item)} size={32} />{badge && <StackCount label={badge} size={1.5} />}</View>
          <View style={{ flex: 1 }}><Label size={15} weight="600">{name}</Label><Label size={13} weight="400" color="#4A5285">{`${amount} · ${t.places[placeOf(item)]}`}</Label></View>
          {due && <Label size={12} color={state === 'expired' ? '#B3261E' : '#B5155E'}>{due}</Label>}
        </Pressable>;
      }) : <View style={{ padding: 12 }}><Label size={15} weight="400" color="#4A5285">{t.noMatch}</Label></View>}
    </ScrollView>
  </PixelPanel>;
}

/**
 * The Kitchen tab as a whole room, edge to edge: lights under the ceiling, a sign with a greeting, the search pinned to the wall,
 * a fridge with its freezer, a window onto the real time of day, open pantry shelves, the counter with its cupboard, and a basket on
 * the floor. Each place is one big button that opens its shelves. The List button on the wall switches to the plain list.
 */
export function KitchenRoom({ summary, useFirst, days, language, total, query, onQuery, results, onOpen, onPick, onList, onAdd, notice }: {
  summary: Summary; useFirst: readonly InventoryReadItem[]; days: (item: InventoryReadItem) => number | null; language: Language; total: number;
  query: string; onQuery: (text: string) => void; results: readonly InventoryReadItem[];
  onOpen: (place: Place) => void; onPick: (item: InventoryReadItem) => void; onList: () => void; onAdd: () => void; notice?: string | null;
}) {
  const t = kitchenSceneMessages[language]; const rtl = language === 'ar';
  const { width: W, height, fontScale } = useWindowDimensions(); const insets = useSafeAreaInsets(); const nav = useBottomNavigationInset();
  const { colors } = useRemyTheme();
  const phase = useDayPhase();
  // The room is laid out from the screen's own size so it fills any phone: proportions, not fixed positions.
  const searchTop = insets.top + 100 + Math.ceil(Math.max(0, fontScale - 1) * 48);
  const sceneTop = searchTop + 64;
  const H = Math.max(height - insets.bottom, sceneTop + 476 + nav + 24);
  const floorTop = H - nav - 24, span = floorTop - sceneTop;
  const fridgeW = Math.round((W - 3 * M) * 0.46), sideX = 2 * M + fridgeW, sideW = W - sideX - M;
  const fridgeTop = sceneTop + 40, freezerH = Math.round((floorTop - fridgeTop) * 0.3), fridgeH = floorTop + 4 - fridgeTop - freezerH - PX;
  const windowH = Math.max(84, Math.min(150, Math.round(span * 0.27))), pantryTop = sceneTop + windowH + 16, pantryH = Math.round(span * 0.33);
  const counterTop = pantryTop + pantryH + 12;
  const cabinetH = Math.max(56, Math.round((floorTop + 4 - counterTop) * 0.62));
  const shelfW = sideW - 36, perShelf = fitIn(shelfW);
  const pantryRows = [summary.pantry.items.slice(0, perShelf), summary.pantry.items.slice(perShelf)];
  const name = (item: InventoryReadItem) => backendFoodName(item, language);
  const stackedNote = rtl || fridgeW < 176 || fontScale > 1.1;
  const note = useFirst.slice(0, stackedNote ? (fridgeH < 310 || fontScale > 1.1 ? 1 : 2) : 3);
  const side = (x: number) => (rtl ? { right: x } : { left: x });
  const greeting = t.greeting(new Date().getHours());
  return <ScrollView style={{ flex: 1, marginTop: -insets.top, backgroundColor: colors.kitchenWall }}
    keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} scrollEnabled={!query.trim()}>
    <View style={{ height: query.trim() ? height - insets.bottom : H, overflow: 'hidden' }}>
    {/* Wall: quiet pixel tiles; floor: wooden planks running under the tab bar. */}
    <WallAndFloor width={W} height={H} floorTop={floorTop} night={phase === 'night'} />
    <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0 }}><Lights width={W} phase={phase} /></View>

    {/* The hanging sign: what this room is, a greeting for the time of day, and how much food is here. */}
    <View style={{ position: 'absolute', top: insets.top + 18, left: M, right: M, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <PixelPanel colors={KITCHEN.wood} style={{ flex: 1, paddingHorizontal: 5 * PX, paddingVertical: 3 * PX }}>
        <AppText variant="title" accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ textAlign: rtl ? 'right' : 'left', fontSize: 24, lineHeight: 29, color: KITCHEN.ink }}>{t.title}</AppText>
        <View style={{ direction: 'ltr', alignItems: rtl ? 'flex-end' : 'flex-start' }}><Label size={13} weight="600" color="#4A2A10">{`${greeting} · ${t.items(total)}`}</Label></View>
      </PixelPanel>
      <WallButton icon="list" label={t.switchToList} onPress={onList} />
      {total > 0 && <WallButton icon="add" label={t.add} onPress={onAdd} />}
    </View>
    <View style={{ position: 'absolute', top: searchTop, left: M + 6, right: M + 6 }}>
      {total === 0 && !query
        ? <Piece label={t.add} onPress={onAdd} colors={KITCHEN.crisper} style={{ minHeight: 48, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center' }}><Label size={16} color="#1F5E2A">{'+ ' + t.add}</Label></View>
        </Piece>
        : <SearchNote value={query} onChangeText={onQuery} placeholder={t.search} rtl={rtl} />}
    </View>

    {query.trim() ? <View style={{ position: 'absolute', top: sceneTop, left: M, right: M, bottom: nav - 4 }}>
      <Results items={results} days={days} t={t} language={language} onPick={onPick} />
    </View> : <>
      {/* Volume and grounding: top and side faces, wall and floor shadows, behind each piece. */}
      <Depth x={M} top={fridgeTop} width={fridgeW} bottom={floorTop + 4} face="#F7F8FF" side="#C9D3EF" rtl={rtl} />
      <Depth x={sideX} top={pantryTop} width={sideW} bottom={pantryTop + pantryH} face={KITCHEN.pantry.light} side={KITCHEN.pantry.shade} rtl={rtl} />
      <Depth x={sideX} top={floorTop + 4 - cabinetH} width={sideW} bottom={floorTop + 4} face={KITCHEN.cabinet.light} side={KITCHEN.cabinet.shade} rtl={rtl} />
      {/* A plant and the fruit bowl on top of the fridge, like every real one. */}
      <View accessible={false} pointerEvents="none" style={{ position: 'absolute', top: fridgeTop - 40, ...side(M + 10) }}><PixelSprite name="plant" size={32} /></View>
      <View accessible={false} pointerEvents="none" style={{ position: 'absolute', top: fridgeTop - 40, ...side(M + fridgeW - 42) }}><PixelSprite name="fruitbowl" size={32} /></View>

      <Piece label={`${describe(t, 'freezer', summary.freezer)}. ${t.open(t.places.freezer)}`} onPress={() => onOpen('freezer')} colors={KITCHEN.freezer}
        style={{ position: 'absolute', top: fridgeTop, ...side(M), width: fridgeW, height: freezerH }}>
        <Emote level={levelOf(summary.freezer)} style={{ top: -36, [rtl ? 'right' : 'left']: Math.round(fridgeW / 2) - 18 }} />
        <Sign t={t} place="freezer" count={summary.freezer.count} />
        {summary.freezer.count ? <Row items={summary.freezer.items} width={fridgeW - 36} t={t} size={48} rows={freezerH > 130 ? 2 : 1} /> : <Label size={12} weight="400" color="#4A5285">{t.empty}</Label>}
        <View style={{ position: 'absolute', bottom: 12, [rtl ? 'left' : 'right']: 8, width: 2 * PX, height: 24, backgroundColor: KITCHEN.fridge.line }} />
      </Piece>

      <Piece label={`${describe(t, 'fridge', summary.fridge)}. ${note.length ? `${t.useFirst}: ${note.map(item => `${name(item)} ${dueLabel(t, days(item))}`).join(', ')}. ` : ''}${t.open(t.places.fridge)}`}
        onPress={() => onOpen('fridge')} colors={KITCHEN.fridge}
        style={{ position: 'absolute', top: fridgeTop + freezerH + PX, ...side(M), width: fridgeW, height: fridgeH }}>
        <Emote level={levelOf(summary.fridge)} style={{ top: 6, [rtl ? 'left' : 'right']: 34 }} />
        <Sign t={t} place="fridge" count={summary.fridge.count} />
        {/* The use-first note is stuck on the fridge door, the way it would be at home. */}
        <PixelPanel colors={KITCHEN.note} style={{ padding: 4 * PX, gap: 2, transform: [{ rotate: rtl ? '1.5deg' : '-1.5deg' }], marginTop: 2, marginEnd: 10 }}>
          <Label size={12} color={KITCHEN.noteInk}>{note.length ? t.useFirst : t.allFresh}</Label>
          {note.map(item => <View key={item.id} style={{ flexDirection: stackedNote ? 'column' : 'row', justifyContent: 'space-between', gap: stackedNote ? 0 : 4 }}>
            <View style={{ flexShrink: 1 }}><Label size={12} weight="400" color={KITCHEN.noteInk}>{name(item)}</Label></View><Label size={12} weight="600" color={KITCHEN.noteInk}>{dueLabel(t, days(item))}</Label></View>)}
        </PixelPanel>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          {summary.fridge.count ? <Row items={summary.fridge.items} width={fridgeW - 36} size={48} rows={Math.max(1, Math.floor((fridgeH - 120 - (stackedNote ? 48 : 0)) / 54))} t={t} /> : <Label size={12} weight="400" color="#4A5285">{t.empty}</Label>}
        </View>
        <View style={{ position: 'absolute', top: 12, [rtl ? 'left' : 'right']: 8, width: 2 * PX, height: 40, backgroundColor: KITCHEN.fridge.line }} />
      </Piece>

      <View style={{ position: 'absolute', top: sceneTop, ...side(sideX) }}><Window phase={phase} width={sideW} height={windowH} /></View>

      <Piece label={`${describe(t, 'pantry', summary.pantry)}. ${t.open(t.places.pantry)}`} onPress={() => onOpen('pantry')} colors={KITCHEN.pantry}
        style={{ position: 'absolute', top: pantryTop, ...side(sideX), width: sideW, height: pantryH }}>
        <Emote level={levelOf(summary.pantry)} style={{ top: -30, [rtl ? 'left' : 'right']: 10 }} />
        <Sign t={t} place="pantry" count={summary.pantry.count} />
        <PixelPanel colors={KITCHEN.inside} bevel={false} style={{ flex: 1, paddingHorizontal: 4, justifyContent: 'space-evenly' }}>
          {pantryRows.map((row, i) => <View key={i}>
            <View style={{ paddingHorizontal: 4 }}>{i === 0 && !summary.pantry.count ? <View style={{ minHeight: SPRITE, paddingBottom: 10, justifyContent: 'center' }}><Label size={12} weight="400" color="#4A5285">{t.empty}</Label></View> : <Row items={row} width={shelfW} t={t} />}</View>
            <PixelPanel colors={KITCHEN.wood} style={{ height: 4 * PX + 2 }} />
          </View>)}
        </PixelPanel>
      </Piece>

      {/* The counter: food stands on the worktop next to the kettle; the cupboard below holds the sign. */}
      <Piece label={`${describe(t, 'counter', summary.counter)}. ${t.open(t.places.counter)}`} onPress={() => onOpen('counter')} bare
        style={{ position: 'absolute', top: counterTop, ...side(sideX - 4), width: sideW + 8, height: floorTop + 4 - counterTop }}>
        <View style={{ flex: 1, direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 10 }}>
          {summary.counter.count > 0 ? <Row items={summary.counter.items} width={sideW - 64} t={t} /> : <View />}
          <View><Steam /><PixelSprite name="kettle" size={32} /></View>
        </View>
        <PixelPanel colors={KITCHEN.counter} style={{ height: 6 * PX }} />
        <PixelPanel colors={KITCHEN.cabinet} style={{ height: cabinetH, marginHorizontal: 4, padding: 4 * PX + 2, gap: 4 }}>
          <Sign t={t} place="counter" count={summary.counter.count} />
          <Emote level={levelOf(summary.counter)} style={{ top: 4, [rtl ? 'left' : 'right']: 10 }} />
          {/* A drawer under the worktop, then two doors. */}
          <View style={{ position: 'absolute', left: 3 * PX, right: 3 * PX, top: 27 * PX, height: PX, backgroundColor: KITCHEN.cabinet.shade }} />
          <View style={{ position: 'absolute', left: '50%', marginLeft: -5 * PX, top: 20 * PX, width: 10 * PX, height: 2 * PX, backgroundColor: KITCHEN.fridge.line }} />
          <View style={{ position: 'absolute', top: 28 * PX, bottom: 3 * PX, left: '50%', marginLeft: -PX / 2, width: PX, backgroundColor: KITCHEN.cabinet.shade }} />
          <View style={{ position: 'absolute', bottom: 8 * PX, left: '50%', marginLeft: -5 * PX, flexDirection: 'row', gap: 6 * PX }}>
            <View style={{ width: 2 * PX, height: 5 * PX, backgroundColor: KITCHEN.fridge.line }} /><View style={{ width: 2 * PX, height: 5 * PX, backgroundColor: KITCHEN.fridge.line }} />
          </View>
        </PixelPanel>
      </Piece>

      {/* "Other" is a basket on the floor, there only when something is in it. */}
      {summary.other.count > 0 && <Piece label={`${describe(t, 'other', summary.other)}. ${t.open(t.places.other)}`} onPress={() => onOpen('other')} bare
        style={{ position: 'absolute', top: floorTop - 36, ...side(sideX + sideW - 66), width: 56, height: 56, alignItems: 'center' }}>
        <PixelSprite name="basket" size={48} />
        <View style={{ position: 'absolute', bottom: 0 }}><PixelPanel colors={KITCHEN.inside} style={{ paddingHorizontal: 3 * PX, paddingVertical: PX }}><Label size={11}>{`${t.places.other} ${summary.other.count}`}</Label></PixelPanel></View>
      </Piece>}

      <LightShaft phase={phase} x={sideX} top={sceneTop + windowH} width={sideW} floor={floorTop + 30} roomWidth={W} rtl={rtl} />
      {notice ? <View pointerEvents="none" style={{ position: 'absolute', top: sceneTop - 6, left: M + 40, right: M + 40 }}>
        <PixelPanel colors={KITCHEN.crisper} style={{ paddingHorizontal: 5 * PX, paddingVertical: 3 * PX }}><AppText accessibilityLiveRegion="polite" style={{ fontSize: 14, color: '#1F5E2A', textAlign: 'center' }}>{notice}</AppText></PixelPanel>
      </View> : null}
    </>}
    </View>
  </ScrollView>;
}

/** Wall tiles and floor planks, drawn as flat pixel blocks; at night a navy wash dims the room so the lights and window glow. */
export function WallAndFloor({ width, height, floorTop, night }: { width: number; height: number; floorTop: number; night: boolean }) {
  const { colors } = useRemyTheme();
  const t = 16, tiles: ReactNode[] = [];
  for (let y = 0; y < floorTop; y += t) for (let x = (y / t) % 2 ? t : 0; x < width; x += 2 * t) tiles.push(<View key={`${x}-${y}`} style={{ position: 'absolute', left: x, top: y, width: t, height: t, backgroundColor: colors.kitchenTile }} />);
  const planks: ReactNode[] = [];
  for (let y = floorTop + PX; y < height; y += 14) for (let x = ((y - floorTop) / 14) % 2 ? -24 : 0; x < width; x += 56) planks.push(<View key={`p${x}-${y}`} style={{ position: 'absolute', left: x, top: y, width: PX, height: 14, backgroundColor: colors.kitchenGrout }} />);
  return <View accessible={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
    {tiles}
    {/* Skirting board. */}
    <View style={{ position: 'absolute', left: 0, right: 0, top: floorTop - 8, height: 8, backgroundColor: colors.kitchenTrim, borderTopWidth: PX, borderColor: colors.kitchenGrout }} />
    <View style={{ position: 'absolute', left: 0, right: 0, top: floorTop, bottom: 0, backgroundColor: colors.kitchenFloor }} />
    <View style={{ position: 'absolute', left: 0, right: 0, top: floorTop, height: PX, backgroundColor: colors.kitchenGrout }} />
    {planks}
    {night && <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(28, 36, 86, 0.16)' }} />}
  </View>;
}
