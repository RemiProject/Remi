import type { ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { AppText } from '@/components/ui/core';
import type { Award } from '@/domain/nutrition-rings';
import type { Quest } from '@/domain/nutrition-game';
import { feedback } from '@/services/feedback';
import { PX, PixelSprite } from './pixel';
import { PixelText } from './pixel-font';

/**
 * A vintage RPG status menu: navy windows with a white double border and a title plate, pixel figures, segmented bars and
 * columns built from pixel blocks. Labels and sentences stay in the app's font; the bitmap font is for figures and short
 * Latin labels only, so Arabic falls back to the app font everywhere.
 */
export const RETRO = { fill: '#1B2350', deep: '#121941', line: '#FFFFFF', inner: '#5E6CC4', text: '#FFFFFF', dim: '#B4BCEC', gold: '#F5C542', track: 'rgba(255, 255, 255, 0.14)', shadow: '#0B1030' };

/** A figure in pixel digits (Arabic: the app font with Arabic numerals). */
export function Num({ value, size = 3, color = RETRO.text, ar, label }: { value: string; size?: number; color?: string; ar: boolean; label?: string }) {
  if (ar) return <AppText maxFontSizeMultiplier={1.3} style={{ fontSize: size * 5 + 2, lineHeight: size * 5 + 6, fontWeight: '800', color, fontVariant: ['tabular-nums'] }}>{value}</AppText>;
  // Plain figures (1190, not 1,190): a bitmap comma reads like a decimal point.
  return <PixelText text={value.replace(/(\d),(?=\d{3})/g, '$1')} size={size} color={color} shadow={RETRO.shadow} label={label ?? value} />;
}
/** A short label in the bitmap font, upper case (Arabic: the app font). */
export function RetroLabel({ text, size = 2, color = RETRO.text, ar }: { text: string; size?: number; color?: string; ar: boolean }) {
  if (ar) return <AppText maxFontSizeMultiplier={1.3} style={{ fontSize: 14, lineHeight: 18, fontWeight: '800', color }}>{text}</AppText>;
  return <PixelText text={text.toUpperCase()} size={size} color={color} shadow={RETRO.shadow} label={text} />;
}

/** The window: white outer border, an inner blue rule, navy fill, and the title on a plate across the top edge. */
export function RetroWindow({ title, ar, children, style, sprite }: { title: string; ar: boolean; children: ReactNode; style?: ViewStyle; sprite?: Parameters<typeof PixelSprite>[0]['name'] }) {
  return <View style={[{ paddingTop: 12 }, style]}>
    <View style={{ backgroundColor: RETRO.fill, borderWidth: 2 * PX, borderColor: RETRO.line, padding: PX }}>
      <View style={{ borderWidth: PX, borderColor: RETRO.inner, paddingHorizontal: 14, paddingTop: 22, paddingBottom: 14, gap: 12 }}>{children}</View>
    </View>
    <View accessibilityRole="header" style={{ position: 'absolute', top: 0, start: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: RETRO.fill, borderWidth: 2 * PX, borderColor: RETRO.line, paddingHorizontal: 8, paddingVertical: 4 }}>
      {sprite && <PixelSprite name={sprite} size={32} />}
      <RetroLabel text={title} ar={ar} />
    </View>
  </View>;
}

/** A bar of pixel segments, like an HP or XP gauge. */
export function SegBar({ progress, color, segments = 20, height = 10 }: { progress: number; color: string; segments?: number; height?: number }) {
  const lit = Math.max(0, Math.min(segments, Math.round(progress * segments)));
  return <View style={{ flexDirection: 'row', gap: PX / 2 + 0.5, padding: PX / 2 + 0.5, backgroundColor: RETRO.deep, borderWidth: PX / 2 + 0.5, borderColor: RETRO.inner }}>
    {Array.from({ length: segments }, (_, i) => <View key={i} style={{ flex: 1, height, backgroundColor: i < lit ? color : RETRO.track }} />)}
  </View>;
}

/** Tabs as menu entries: the chosen one gets the white frame and a cursor block, the way old menus point at a choice. */
export function RetroTabs<K extends string>({ tabs, value, onChange }: { tabs: readonly { key: K; label: string }[]; value: K; onChange: (key: K) => void }) {
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, backgroundColor: RETRO.fill, borderWidth: 2 * PX, borderColor: RETRO.line, padding: 4 }}>
    {tabs.map(tab => { const on = tab.key === value;
      return <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { if (!on) feedback.select(); onChange(tab.key); }}
        style={{ flex: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: PX, borderColor: on ? RETRO.line : 'transparent', backgroundColor: on ? '#2A3678' : 'transparent' }}>
        {on && <View style={{ width: 2 * PX, height: 4 * PX, backgroundColor: RETRO.gold }} />}
        <AppText numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 14, lineHeight: 18, fontWeight: '800', color: on ? RETRO.text : RETRO.dim }}>{tab.label}</AppText>
      </Pressable>; })}
  </View>;
}

/** A stat line, like STR or DEF on a status screen: the name, then the figure. */
export function StatRow({ label, value, ar, note }: { label: string; value: string; ar: boolean; note?: string }) {
  return <View accessible accessibilityLabel={`${label}: ${value}${note ? `, ${note}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 }}>
    <AppText maxFontSizeMultiplier={1.3} style={{ flex: 1, fontSize: 15, lineHeight: 20, color: RETRO.dim }}>{label}</AppText>
    {note && <AppText maxFontSizeMultiplier={1.3} style={{ fontSize: 12, color: RETRO.dim }}>{note}</AppText>}
    <Num value={value} size={2} ar={ar} />
  </View>;
}

/** One quest: a check box, the task, its XP reward, and its progress. */
export function QuestRow({ quest, ar }: { quest: Quest; ar: boolean }) {
  const text = ar ? quest.ar : quest.en;
  return <View accessible accessibilityLabel={`${text}. ${quest.have} of ${quest.need}${quest.done ? ', complete' : ''}. ${quest.xp} XP`} style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 18, height: 18, borderWidth: PX, borderColor: quest.done ? RETRO.gold : RETRO.dim, backgroundColor: quest.done ? RETRO.gold : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {quest.done && <PixelText text="✓" size={2} color={RETRO.fill} decorative />}
      </View>
      <AppText maxFontSizeMultiplier={1.3} style={{ flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '600', color: quest.done ? RETRO.dim : RETRO.text, textDecorationLine: quest.done ? 'line-through' : 'none' }}>{text}</AppText>
      <Num value={`+${quest.xp}XP`} size={2} color={RETRO.gold} ar={ar} />
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: 28 }}>
      <View style={{ flex: 1 }}><SegBar progress={quest.have / quest.need} color={quest.done ? RETRO.gold : '#7FC4F2'} segments={Math.min(20, Math.max(quest.need, 6))} height={6} /></View>
      <Num value={`${quest.have}/${quest.need}`} size={1.5} color={RETRO.dim} ar={ar} />
    </View>
  </View>;
}

/** Achievements as badges, three to a row: a gold trophy when earned, a grey one with its progress when locked. */
export function AchievementGrid({ awards, title, note, ar }: { awards: Award[]; title: (a: Award) => string; note: (a: Award) => string; ar: boolean }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
    {awards.map(a => <View key={a.id} accessible accessibilityLabel={`${title(a)}. ${note(a)}${a.earned ? '' : `, ${a.have} of ${a.need}`}`} style={{ width: '33.3%', alignItems: 'center', gap: 4, paddingHorizontal: 4 }}>
      <View style={{ padding: 4, borderWidth: PX, borderColor: a.earned ? RETRO.gold : RETRO.inner, backgroundColor: a.earned ? 'rgba(245, 197, 66, 0.12)' : RETRO.deep }}>
        <PixelSprite name={a.earned ? 'trophy' : 'trophyLocked'} size={48} />
      </View>
      <AppText numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 12, lineHeight: 15, fontWeight: '700', color: a.earned ? RETRO.text : RETRO.dim, textAlign: 'center' }}>{title(a)}</AppText>
      {a.earned ? <AppText numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ fontSize: 10, lineHeight: 13, color: RETRO.dim, textAlign: 'center' }}>{note(a)}</AppText>
        : <View style={{ alignSelf: 'stretch', gap: 3 }}><SegBar progress={a.have / a.need} color={RETRO.gold} segments={10} height={5} /><View style={{ alignItems: 'center' }}><Num value={`${a.have}/${a.need}`} size={1.5} color={RETRO.dim} ar={ar} /></View></View>}
    </View>)}
  </View>;
}

/** Columns built from pixel blocks, with a dotted target line: a chart from an old game's records screen. */
export function PixelColumns({ values, labels, target, color, height = 110, label }: { values: (number | null)[]; labels: (string | null)[]; target: number | null; color: string; height?: number; label: string }) {
  const max = Math.max(1, target ?? 0, ...values.map(v => v ?? 0)) * 1.1;
  const block = 6, gap = 2;
  return <View accessible accessibilityLabel={label} style={{ gap: 6 }}>
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: values.length > 14 ? 2 : 6 }}>
      {values.map((v, i) => { const blocks = v ? Math.max(1, Math.round((v / max) * height / (block + gap))) : 0;
        return <View key={i} style={{ flex: 1, gap, justifyContent: 'flex-end' }}>
          {Array.from({ length: blocks }, (_, b) => <View key={b} style={{ height: block, backgroundColor: color, opacity: b === 0 ? 1 : 0.92 }} />)}
          {!v && <View style={{ height: PX, backgroundColor: RETRO.track }} />}
        </View>; })}
      {target ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: (target / max) * height, flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: 30 }, (_, i) => <View key={i} style={{ width: PX, height: PX, backgroundColor: RETRO.text }} />)}
      </View> : null}
    </View>
    <View style={{ flexDirection: 'row', gap: values.length > 14 ? 2 : 6 }}>
      {labels.map((l, i) => <AppText key={i} maxFontSizeMultiplier={1.2} style={{ flex: 1, fontSize: 11, lineHeight: 14, color: RETRO.dim, textAlign: 'center' }}>{l ?? ''}</AppText>)}
    </View>
  </View>;
}
