import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppText, Button, Chip, ScreenDirectionProvider, uiStyles } from '@/components/ui/core';
import { BackendStockActions } from '@/components/backend-stock-actions';
import { KITCHEN, PixelPanel, PixelSprite, PX, type PixelColors } from '@/components/kitchen/pixel';
import { DUE_COLOR, PlaceInterior } from '@/components/kitchen/place-interior';
import { WallAndFloor } from '@/components/kitchen/kitchen-scene';
import { Icon } from '@/components/ui/icon';
import type { InventoryReadItem } from '@/domain/backend-inventory-read-model';
import { PLACES, freshness, isPlace, placeOf, shelves, spriteOf, stacks, storageOf, type Place } from '@/domain/kitchen-places';
import { inventoryEndOfDay } from '@/domain/inventory-day';
import { backendKitchenMessages } from '@/i18n/backend-kitchen';
import { dueLabel, kitchenSceneMessages } from '@/i18n/kitchen-scene';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { useLanguage } from '@/providers/language-provider';
import { resolveActiveHousehold } from '@/services/active-household-service';
import { getAuth } from '@/services/auth';
import { kitchenRequest } from '@/services/kitchen-api';
import { useRemyTheme } from '@/theme/provider';
import { layout, spacing } from '@/theme/tokens';
import { backendExpiryDays, backendFoodName, backendQuantityLabel } from '@/utils/backend-kitchen-view';
import { BackendKitchenState } from './backend-kitchen-screen';
import { Feedback, useAction } from './connected-ui';

type T = (typeof kitchenSceneMessages)['en'];
const FRAME: Record<Place, PixelColors> = { fridge: KITCHEN.fridge, freezer: KITCHEN.freezer, pantry: KITCHEN.pantry, counter: KITCHEN.counter, other: KITCHEN.counter };
// Fridge and freezer shelves are glass; pantry and counter shelves are wood.
const PLANK: Record<Place, PixelColors> = { fridge: KITCHEN.freezer, freezer: KITCHEN.freezer, pantry: KITCHEN.wood, counter: KITCHEN.wood, other: KITCHEN.wood };

/** The tag on the food's shelf: pink to use soon, red past its date, quiet otherwise. Always in words, never colour alone. */
const TAG: Record<'expired' | 'soon' | 'fine', PixelColors> = {
  expired: { fill: '#FCD9D6', light: '#FFECEA', shade: '#F2B1AA', line: '#B3261E' },
  soon: KITCHEN.note,
  fine: { fill: '#FFFFFF', light: '#FFFFFF', shade: '#E4E8F7', line: '#1734BE' },
};

/** Tap a food on the shelf: an item card, like inspecting an item in an old RPG. Use it, throw it out or move it without leaving the shelf. */
function QuickSheet({ item, place, t, language, onClose }: { item: InventoryReadItem; place: Place; t: T; language: 'en' | 'ar'; onClose: () => void }) {
  const { colors } = useRemyTheme(); const kitchen = useBackendKitchen(); const action = useAction();
  const rtl = language === 'ar'; const days = backendExpiryDays(item, kitchen.today);
  const state = freshness(days); const due = dueLabel(t, days);
  const name = backendFoodName(item, language);
  // The card shows the whole stack: every batch of this food in this place, added up when they share a unit.
  const pile = stacks(kitchen.items.filter(food => food.foodId === item.foodId && placeOf(food) === place && Number(food.quantity) > 0))[0];
  const batches = pile?.items.length ?? 1;
  const amount = backendQuantityLabel(pile && pile.total !== null ? { ...item, quantity: String(pile.total) } : item, language);
  const move = (to: Place) => action.run(async () => {
    const household = await resolveActiveHousehold(getAuth(), AsyncStorage);
    // Keeps the date; the server re-estimates an estimated date for the new place (fridge to freezer lasts longer).
    await kitchenRequest('mutation MoveFood($input: InventoryMetadataInput!) { updateInventoryMetadata(input: $input) { id version } }', { input: {
      inventoryItemId: item.id, expectedVersion: item.version, storageLocation: storageOf(to),
      estimatedExpiryAt: item.expirationDate ? inventoryEndOfDay(item.expirationDate, household.timezone) : null } });
    await kitchen.refreshStock(item.id); onClose();
  }, t.moved(t.places[to]));
  const tagInk = state === 'expired' ? DUE_COLOR.expired : state === 'soon' ? KITCHEN.noteInk : KITCHEN.ink;
  return <ScreenDirectionProvider value={rtl}><Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <Pressable accessibilityLabel={t.close} onPress={onClose} style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}>
      <Pressable onPress={() => {}} accessible={false} style={{ maxWidth: layout.maxWidth, maxHeight: '95%', width: '100%', alignSelf: 'center' }}>
        {/* An RPG dialog window: a bevelled pixel frame in the app's surface colour, with the food's name on a wooden nameplate over its top edge. */}
        <SafeAreaView edges={['bottom']} accessibilityViewIsModal style={{ flexShrink: 1, paddingHorizontal: 10, paddingTop: 22, paddingBottom: 6, direction: rtl ? 'rtl' : 'ltr' }}>
          <PixelPanel colors={{ fill: colors.modalSurface, light: colors.modalSurface, shade: colors.divider, line: KITCHEN.fridge.line }} style={{ flexShrink: 1, padding: 3 * PX }}>
          <ScrollView bounces={false} contentContainerStyle={{ paddingHorizontal: spacing.md, paddingTop: spacing.xl, paddingBottom: spacing.md, gap: spacing.lg }}>
            {/* The food on its own little shelf, in its place's colours: 96 pt so every art pixel is exactly two points. */}
            <PixelPanel colors={FRAME[place]} style={{ padding: 4 * PX + 2 }}>
              <PixelPanel colors={KITCHEN.inside} bevel={false} style={{ height: 136, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 4 * PX }}>
                <PixelSprite name={spriteOf(item)} size={96} />
                <View style={{ alignSelf: 'stretch' }}><PixelPanel colors={PLANK[place]} style={{ height: 5 * PX + 2 }} /></View>
                {due && <PixelPanel colors={TAG[state === 'unknown' ? 'fine' : state]} style={{ position: 'absolute', top: 4 * PX, start: 4 * PX, paddingHorizontal: 5 * PX, paddingVertical: 2 * PX, transform: [{ rotate: rtl ? '2deg' : '-2deg' }] }}>
                  <AppText maxFontSizeMultiplier={1.4} style={{ fontSize: 13, lineHeight: 17, fontWeight: '700', color: tagInk }}>{due}</AppText>
                </PixelPanel>}
              </PixelPanel>
            </PixelPanel>
            <View style={{ gap: spacing.xs }}>
              <AppText muted>{[amount, batches > 1 ? t.batches(batches) : null, t.places[place], item.expiryEstimated ? t.estimated : null].filter(Boolean).join(' · ')}</AppText>
            </View>
            <BackendStockActions key={`${item.id}:${item.version}`} item={item} compact onDone={zero => { if (zero) onClose(); }} />
            <View style={{ gap: spacing.sm }}>
              <AppText variant="label">{t.moveTo}</AppText>
              <View style={uiStyles.wrap}>{PLACES.filter(to => to !== place).map(to => <Chip key={to} label={t.places[to]} selected={false} disabled={action.busy || item.readOnly} onPress={() => { void move(to); }} />)}</View>
              <Feedback message={action.message} />
            </View>
            <View style={[uiStyles.row, { justifyContent: 'space-between', marginTop: -spacing.xs }]}>
              <Button label={t.details} variant="text" icon="info" onPress={() => { onClose(); router.push({ pathname: '/food/[id]', params: { id: item.id } }); }} />
              <Button label={t.close} variant="text" onPress={onClose} />
            </View>
          </ScrollView>
          </PixelPanel>
          <PixelPanel colors={KITCHEN.wood} style={{ position: 'absolute', top: 6, start: 26, maxWidth: '80%', paddingHorizontal: 5 * PX, paddingVertical: 2 * PX }}>
            <AppText accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 18, lineHeight: 23, fontWeight: '800', color: KITCHEN.ink }}>{name}</AppText>
          </PixelPanel>
        </SafeAreaView>
      </Pressable>
    </Pressable>
  </Modal></ScreenDirectionProvider>;
}

export function KitchenPlaceScreen() {
  const { colors } = useRemyTheme();
  const params = useLocalSearchParams<{ place: string; item?: string }>();
  const kitchen = useBackendKitchen(); const { language } = useLanguage(); const rtl = language === 'ar';
  const t = kitchenSceneMessages[language]; const back = backendKitchenMessages[language].back;
  // Arriving from a search result opens that food's card straight away.
  const [selected, setSelected] = useState<string | null>(params.item ?? null);
  const place: Place = isPlace(params.place) ? params.place : 'other';
  const days = (item: InventoryReadItem) => backendExpiryDays(item, kitchen.today);
  const zones = shelves(place, kitchen.items, days);
  const count = zones.reduce((n, zone) => n + zone.items.length, 0);
  // The sheet follows the live item, so it closes by itself if the food is moved or used up.
  const item = kitchen.items.find(food => food.id === selected && placeOf(food) === place && Number(food.quantity) > 0);
  const goBack = () => router.canGoBack() ? router.back() : router.replace('/kitchen');
  const { width: W, height: H } = useWindowDimensions(); const insets = useSafeAreaInsets();
  const soon = zones.reduce((n, zone) => n + zone.items.filter(food => freshness(days(food)) === 'soon').length, 0);
  const expired = zones.reduce((n, zone) => n + zone.items.filter(food => freshness(days(food)) === 'expired').length, 0);
  // The same room as the Kitchen tab, now with this place opened up and filling the screen.
  return <View style={{ flex: 1, overflow: 'hidden', backgroundColor: colors.kitchenWall }}>
    <WallAndFloor width={W} height={H} floorTop={H - insets.bottom - 40} night={false} />
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 12, paddingBottom: insets.bottom + 40, gap: 16, direction: rtl ? 'rtl' : 'ltr' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={back} onPress={goBack} hitSlop={8} style={({ pressed }) => ({ width: 48, height: 48, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
          <PixelPanel colors={KITCHEN.fridge} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={20} color={KITCHEN.fridge.line} rtl={rtl} /></PixelPanel>
        </Pressable>
        <PixelPanel colors={KITCHEN.wood} style={{ flex: 1, paddingHorizontal: 5 * PX, paddingVertical: 3 * PX }}>
          <AppText variant="title" accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ textAlign: rtl ? 'right' : 'left', fontSize: 24, lineHeight: 29, color: KITCHEN.ink }}>{t.places[place]}</AppText>
          {kitchen.status === 'ready' && <AppText maxFontSizeMultiplier={1.3} style={{ textAlign: rtl ? 'right' : 'left', fontSize: 13, lineHeight: 17, fontWeight: '600', color: '#4A2A10' }}>{[t.items(count), expired ? t.expiredCount(expired) : null, soon ? t.soonCount(soon) : null].filter(Boolean).join(' · ')}</AppText>}
        </PixelPanel>
      </View>
      <BackendKitchenState />
      {kitchen.status === 'ready' && <>
        <Button label={t.add} icon="add" onPress={() => router.push({ pathname: '/add-ingredient', params: { storage: place === 'fridge' ? 'refrigerator' : place } })} />
        <PlaceInterior place={place} zones={zones} days={days} language={language} onSelect={setSelected} minHeight={Math.max(0, H - insets.top - insets.bottom - 224)} />
      </>}
    </ScrollView>
    {item && <QuickSheet item={item} place={place} t={t} language={language} onClose={() => setSelected(null)} />}
  </View>;
}
