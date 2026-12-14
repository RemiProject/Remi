import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { radii, spacing } from '@/theme/tokens';
import { ingredientImage } from '@/data/ingredient-images';
import { FoodMedia } from '@/components/food-media';
import { Icon } from '@/components/ui/icon';
import { InventoryMetadataEditor } from '@/components/inventory-metadata-editor';
import { useCallback, useEffect, useRef, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View, type ScrollViewInstance } from 'react-native';
import { AppText, ActionRow, Button, Card, Chip, EmptyState, PageHeader, Screen, SearchField, SectionHeader, TextTabs, uiStyles } from '@/components/ui/core';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { useInventory } from '@/providers/inventory-provider';
import { useLanguage } from '@/providers/language-provider';
import { backendKitchenMessages, daysLeftLabel } from '@/i18n/backend-kitchen';
import { backendAddFoodMessages } from '@/i18n/backend-add-food';
import { stockActionMessages } from '@/i18n/backend-stock-actions';
import { BackendStockActions } from '@/components/backend-stock-actions';
import type { InventoryReadItem } from '@/domain/backend-inventory-read-model';
import { backendExpiryDays, backendFoodName, backendKitchenView, backendQuantityLabel, backendRowSubtitle, backendStorageLabel, inventoryNumberLabel } from '@/utils/backend-kitchen-view';
import { useRemyTheme } from '@/theme/provider';
import HomeScreen from './home-screen';
import { BackendHomeRecipeIdeas } from './backend-home-recipe-ideas';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KitchenRoom } from '@/components/kitchen/kitchen-scene';
import { placeOf, placeSummary, toUseFirst } from '@/domain/kitchen-places';
import { kitchenSceneMessages } from '@/i18n/kitchen-scene';

const VIEW_KEY = 'remi.kitchen.view';

function useLabels() {
  const { language } = useLanguage();
  return { language, t: backendKitchenMessages[language], rtl: language === 'ar' };
}
function Expiry({ item }: { item: InventoryReadItem }) {
  const { today } = useBackendKitchen();
  const { language, t } = useLabels();
  const days = backendExpiryDays(item, today); const { colors } = useRemyTheme();
  // Soon is pink, past is red; everything else stays quiet.
  const color = days === null ? undefined : days < 0 ? colors.errorText : days <= 3 ? colors.accentText : undefined;
  return <AppText variant="caption" muted={!color} dir={language === 'ar' ? 'rtl' : undefined} style={color ? { color } : undefined}>{days === null ? t.unknown : days < 0 ? t.expired : days === 0 ? t.today : daysLeftLabel(language, inventoryNumberLabel(days.toLocaleString(language), language), days, item.expiryEstimated)}</AppText>;
}
function Fact({ label, first, children }: { label: string; first?: boolean; children: React.ReactNode }) {
  const { colors } = useRemyTheme();
  return <View style={[uiStyles.row, { justifyContent: 'space-between', minHeight: 48, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: colors.divider }]}>
    <AppText muted>{label}</AppText>{typeof children === 'string' ? <AppText variant="label">{children}</AppText> : children}
  </View>;
}
export function BackendKitchenState({ detail = false, retry }: { detail?: boolean; retry?: () => void }) {
  const state = useBackendKitchen();
  const { t } = useLabels();
  const status = state.status === 'signed-out' ? 'signed-out' : detail ? state.detail?.status ?? (state.status === 'error' ? 'error' : 'loading') : state.status;
  if (status === 'signed-out') return <EmptyState title={t.signInTitle} description={t.signInBody} action={t.signIn} onPress={() => router.push('/login')} />;
  if (status === 'loading') return <View style={uiStyles.row}><ActivityIndicator /><AppText accessibilityLiveRegion="polite">{t.loading}</AppText></View>;
  if (status === 'error') return <Card><AppText accessibilityRole="alert">{state.failure ? t[state.failure] : detail ? t.notFound : t.error}</AppText><Button label={t.retry} onPress={retry ?? state.retry} />{state.failure === 'household' || state.failure === 'forbidden' ? <Button label={t.households} variant="text" onPress={() => router.push('/more')} /> : null}</Card>;
  return null;
}
function DeviceInventoryNotice() {
  const { items, status, retryRead } = useInventory();
  const { language, t } = useLabels();
  if (status === 'ready' && items.length === 0) return null;
  return <Card><SectionHeader title={`${t.device}${status === 'ready' ? ` · ${items.length.toLocaleString(language)}` : ''}`} />
    <AppText variant="caption" muted>{t.deviceBody}</AppText>
    {status === 'error' ? <><AppText accessibilityRole="alert">{t.deviceError}</AppText><Button label={t.retry} onPress={retryRead} /></> : status !== 'ready' && <AppText muted>{t.deviceLoading}</AppText>}
  </Card>;
}
function BackendFoodRow({ item, divider }: { item: InventoryReadItem; divider?: boolean }) {
  const { language, t, rtl } = useLabels();
  const { colors } = useRemyTheme();
  return <ActionRow dense divider={divider} title={backendFoodName(item, language)} rtl={rtl} leading={ingredientImage(item.name) ? <FoodMedia source={ingredientImage(item.name) as number} width={56} height={56} radius={radii.md} label={backendFoodName(item, language)} /> : <View style={{ width: 56, height: 56, borderRadius: radii.md, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}><Icon name="food" size={26} color={colors.textSubtle} /></View>}
    subtitle={backendRowSubtitle(item, language)} subtitleDirection={rtl ? 'rtl' : undefined} subtitleStyle={{ writingDirection: rtl ? 'rtl' : 'ltr' }}
    onPress={() => router.push({ pathname: '/food/[id]', params: { id: item.id } })}>
    <Expiry item={item} />{item.readOnly && <AppText variant="caption" muted>{t.readOnly}</AppText>}
  </ActionRow>;
}

/** `initialView` is for tests; people get the drawn kitchen until they switch to the list, which is then remembered. */
export function BackendKitchenScreen({ initialView = 'scene' }: { initialView?: 'scene' | 'list' } = {}) {
  const { items, status, today, owner, refreshOnFocus, additionNotice, additionNoticeKind, dismissAdded } = useBackendKitchen();
  const { language, t, rtl } = useLabels();
  const { colors } = useRemyTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [query, setQuery] = useState('');
  const [storage, setStorage] = useState('all');
  const [sort, setSort] = useState<'name' | 'expiry'>('expiry');
  const [priority, setPriority] = useState(false);
  type ViewMode = 'scene' | 'list';
  const [choice, setChoice] = useState<{ owner: string; view: ViewMode } | null>(null);
  const view = choice && choice.owner === owner ? choice.view : initialView;
  const revision = useRef(0);
  useEffect(() => {
    if (!owner) return;
    const account = owner;
    let active = true;
    const request = ++revision.current;
    const key = VIEW_KEY + ':' + owner;
    async function restore() {
      let saved = await AsyncStorage.getItem(key);
      if (!saved) {
        // The old installation-wide choice can only belong to one account.
        const legacy = await AsyncStorage.getItem(VIEW_KEY);
        if (!active || request !== revision.current) return;
        if (legacy === 'list' || legacy === 'scene') {
          await AsyncStorage.setItem(key, legacy);
          await AsyncStorage.removeItem(VIEW_KEY);
          saved = legacy;
        }
      }
      if (active && request === revision.current && (saved === 'list' || saved === 'scene')) setChoice({ owner: account, view: saved });
    }
    void restore().catch(() => {});
    return () => { active = false; };
  }, [owner]);
  const switchView = () => {
    if (!owner) return;
    revision.current++;
    const next = view === 'scene' ? 'list' : 'scene';
    setChoice({ owner, view: next });
    void AsyncStorage.setItem(VIEW_KEY + ':' + owner, next).catch(() => {});
  };
  useFocusEffect(useCallback(() => { if (owner) refreshOnFocus(); }, [owner, refreshOnFocus]));
  const scene = kitchenSceneMessages[language];
  const days = (item: InventoryReadItem) => backendExpiryDays(item, today);
  useFocusEffect(useCallback(() => {
    if (additionNotice == null || !owner) return;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const timer = setTimeout(() => dismissAdded(additionNotice), 3500);
    return () => clearTimeout(timer);
  }, [additionNotice, dismissAdded, owner]));
  const visible = backendKitchenView(items, query, storage, sort, priority, today, language);
  const storages = [...new Map(items.map(item => [item.storageId ?? item.backendStorageLocation, backendStorageLabel(item, language)])).entries()];
  if (view === 'scene' && status === 'ready') {
    const results = query.trim() ? backendKitchenView(items, query, 'all', 'expiry', false, today, language) : [];
    const notice = additionNotice != null && owner ? (additionNoticeKind === 'updated' ? stockActionMessages[language].updated : backendAddFoodMessages[language].added) : null;
    const summary = placeSummary(items, days);
    // The sign counts foods (stacks), the same way the places do, not batches.
    return <KitchenRoom summary={summary} useFirst={toUseFirst(items, days)} days={days} language={language} total={Object.values(summary).reduce((n, place) => n + place.count, 0)}
      query={query} onQuery={setQuery} results={results} notice={notice}
      onOpen={place => router.push({ pathname: '/place/[place]', params: { place } })}
      onPick={item => router.push({ pathname: '/place/[place]', params: { place: placeOf(item), item: item.id } })}
      onList={switchView} onAdd={() => router.push('/add-ingredient')} />;
  }
  return <Screen rtl={rtl} scrollRef={scrollRef}><PageHeader title={language === 'ar' ? 'مطبخي' : 'My kitchen'} subtitle={status === 'ready' ? `${inventoryNumberLabel(items.length.toLocaleString(language), language)} ${t.saved}` : undefined} subtitleDirection={rtl ? 'rtl' : undefined}
    action={<Button label={t.add} icon="add" disabled={status !== 'ready'} onPress={() => router.push('/add-ingredient')} />} />
    {additionNotice != null && owner && <Card style={{ backgroundColor: colors.successSurface }}><AppText accessibilityLiveRegion="polite" style={{ color: colors.successText }}>{additionNoticeKind === 'updated' ? stockActionMessages[language].updated : backendAddFoodMessages[language].added}</AppText></Card>}
    <BackendKitchenState />
    {status === 'ready' && <>
      {items.length === 0 ? <EmptyState title={t.empty} description={t.emptyBody} action={scene.switchToKitchen} onPress={switchView} /> : <>
        <View style={[uiStyles.row, { gap: spacing.sm }]}>
          <View style={uiStyles.grow}><SearchField value={query} onChangeText={setQuery} placeholder={t.search} accessibilityLabel={t.search} style={{ textAlign: rtl ? 'right' : 'left' }} /></View>
          <Button label={view === 'scene' ? scene.list : scene.kitchen} icon={view === 'scene' ? 'list' : 'kitchen'} variant="text" onPress={switchView} />
        </View>
          {/* Where it is kept, as the same text tabs the cookbook uses; then how to order it, in one row. */}
          <View style={{ gap: spacing.xs }}>
            <TextTabs tabs={[{ key: 'all', label: t.all }, ...storages.map(([key, label]) => ({ key, label }))]} value={storage} onChange={setStorage} rtl={rtl} />
            <View style={uiStyles.wrap}><Chip label={t.expiry} selected={sort === 'expiry'} onPress={() => setSort('expiry')} /><Chip label={t.name} selected={sort === 'name'} onPress={() => setSort('name')} />
              <Chip label={t.useFirst} selected={priority} onPress={() => setPriority(!priority)} /></View>
          </View>
          {visible.length ? <Card style={{ padding: 0, gap: 0 }}>{visible.map((item, index) => <BackendFoodRow key={item.id} item={item} divider={index > 0} />)}</Card> : <EmptyState title={t.none} description="" action={t.clear} onPress={() => { setQuery(''); setStorage('all'); setPriority(false); }} />}
      </>}
    </>}
    <DeviceInventoryNotice />
  </Screen>;
}

export function BackendHomeScreen() {
  const state = useBackendKitchen();
  const { language, t } = useLabels();
  return <HomeScreen backend={{
    ...state,
    recipeIdeas: state.status === 'signed-out' ? null : <BackendHomeRecipeIdeas kitchenStatus={state.status} />,
    notice: state.status === 'signed-out'
      ? <EmptyState title={t.homeSignInTitle} description={t.signInBody} action={t.signIn} onPress={() => router.push('/login')} />
      : <BackendKitchenState />,
    deviceNotice: <DeviceInventoryNotice />,
    saved: t.saved, empty: t.empty, emptyBody: t.emptyBody, writesSoon: t.writesSoon, readOnly: t.readOnly,
    quantityLabel: item => backendQuantityLabel(item, language),
    foodName: item => backendFoodName(item, language),
  }} />;
}

export function BackendFoodDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { detail, owner, loadDetail, additionNotice, additionNoticeKind, dismissAdded } = useBackendKitchen();
  const { language, t, rtl } = useLabels();
  const { colors } = useRemyTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useEffect(() => { if (owner) void loadDetail(id); }, [owner, id, loadDetail]);
  useFocusEffect(useCallback(() => {
    if (!owner || additionNotice == null || additionNoticeKind !== 'updated') return;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const timer = setTimeout(() => dismissAdded(additionNotice), 3500);
    return () => clearTimeout(timer);
  }, [owner, additionNotice, additionNoticeKind, dismissAdded]));
  const item = detail?.id === id && detail.status === 'ready' ? detail.item : undefined;
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={rtl} scrollRef={scrollRef}><Button label={t.back} icon="back" rtl={rtl} variant="text" onPress={() => router.canGoBack() ? router.back() : router.replace('/kitchen')} />
    {owner && additionNotice != null && additionNoticeKind === 'updated' && <Card style={{ backgroundColor: colors.successSurface }}><AppText accessibilityLiveRegion="polite" style={{ color: colors.successText }}>{stockActionMessages[language].updated}</AppText></Card>}
    <BackendKitchenState detail retry={() => { void loadDetail(id); }} />
    {item && <>
      {ingredientImage(item.name) && <Image source={ingredientImage(item.name)} contentFit="contain" accessibilityLabel={backendFoodName(item, language)} style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: radii.lg }} />}
      <PageHeader title={backendFoodName(item, language)} subtitle={backendQuantityLabel(item, language)} subtitleDirection={rtl ? 'rtl' : undefined} />
      {/* The facts as label and value rows, one per line, so the eye reads down one column of values. */}
      <Card style={{ gap: 0, paddingVertical: 4 }}>
        <Fact label={t.storage} first>{backendStorageLabel(item, language)}</Fact>
        <Fact label={t.expiry}><View style={{ alignItems: 'flex-end' }}><AppText>{item.expirationDate ?? t.unknown}</AppText><Expiry item={item} /></View></Fact>
        {item.purchaseDate && <Fact label={t.bought}>{item.purchaseDate}</Fact>}
      </Card>
      {(item.expiryEstimated || item.readOnly) && <AppText variant="caption" muted>{[item.expiryEstimated && t.estimated, item.readOnly && t.readOnly].filter(Boolean).join(' ')}</AppText>}
      <BackendStockActions key={`${owner}:${id}`} item={item} />
      <InventoryMetadataEditor key={`${id}:${item.version}`} item={item} />
    </>}
  </Screen></SafeAreaView>;
}
