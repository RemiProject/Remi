import { useLanguage } from '@/providers/language-provider';
import { foodName } from '@/i18n/catalog-food-names';
import { catalogLabel, localizedUnit } from '@/i18n/catalog-labels';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import Animated, { Easing, FadeOut, LinearTransition, cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { feedback } from '@/services/feedback';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import { formatAmount } from '@/domain/plan-shopping';
import { parseQuickShoppingLine } from '@/domain/quick-shopping';
import { AppText, Button, Card, Chip, EmptyState, SectionHeader, SearchField, TextTabs, uiStyles } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { addFoodQuantity } from '@/services/backend-add-food';
import { kitchenRequest, loadShopping, operationKey, searchFoods,  type CatalogFood, type ShoppingItem } from '@/services/kitchen-api';
import { addPlannedMealsToShopping, loadFoodAisles } from '@/services/plan-shopping';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { ConnectedScreen, DataNotice, Feedback, useAction, useCopy, useKitchenData, useKitchenIdentity } from './connected-ui';
import { AddStudioArt } from '@/components/add-studio/add-studio-art';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

export function ConnectedShoppingScreen() { const identity = useKitchenIdentity(); return <ShoppingContent key={identity} />; }
function ShoppingContent() {
  const { add } = useLocalSearchParams<{ add?: string }>();
  const { language } = useLanguage();
  const copy = useCopy(); const { colors } = useRemyTheme(); const state = useKitchenData(loadShopping, 'shopping'); const action = useAction(state.reload); const [filter, setFilter] = useState<'NEEDED' | 'PURCHASED' | 'ALL'>('NEEDED'); const [query, setQuery] = useState(''); const [inline, setInline] = useState(''); const [editing, setEditing] = useState(add === '1'); const [search, setSearch] = useState(''); const [foods, setFoods] = useState<CatalogFood[]>([]); const [food, setFood] = useState<CatalogFood | null>(null); const [quantity, setQuantity] = useState('1'); const [listName, setListName] = useState('Kitchen shopping'); const pending = useRef<{ signature: string; key: string } | null>(null); const listCreation = useRef<{ name: string; key: string } | null>(null);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const openQuantity = (item: ShoppingItem) => {
    setEditingItem(item);
    setQuantity(formatAmount(item.quantity));
    setEditing(true);
  };
  const closeEditor = () => {
    setEditing(false);
    setEditingItem(null);
    setQuantity('1');
  };
  const active = (state.data ?? []).filter(list => list.status === 'ACTIVE');
  const kitchen = useBackendKitchen(); const [view, setView] = useState<'list' | 'aisle'>('list'); const [aisles, setAisles] = useState<Map<string, string>>(new Map()); const [weekNote, setWeekNote] = useState<string | null>(null);
  const foodIds = active.flatMap(list => list.items.map(item => item.foodId)).join(',');
  useEffect(() => {
    if (view !== 'aisle' || !foodIds) return;
    let live = true; loadFoodAisles(foodIds.split(',')).then(found => { if (live) setAisles(found); }).catch(() => { /* items stay under "Other"; the list itself still works */ });
    return () => { live = false; };
  }, [view, foodIds]);
  const addWeek = () => action.run(async () => {
    setWeekNote(null);
    // Kitchen stock is subtracted only once it has loaded; otherwise every ingredient is listed.
    const result = await addPlannedMealsToShopping(kitchen.status === 'ready' ? kitchen.items.map(item => ({ foodId: item.foodId, quantity: item.quantity, unit: item.backendUnit })) : []);
    setWeekNote(!result.meals ? copy('No meals planned for the next 7 days. Plan some meals first.', 'لا توجد وجبات مخططة للأيام السبعة القادمة. خطط لبعض الوجبات أولًا.')
      : result.added.length ? copy(`Added ${result.added.length === 1 ? '1 ingredient' : `${result.added.length} ingredients`} for ${result.meals === 1 ? '1 planned meal' : `${result.meals} planned meals`}. Food already in Kitchen or on this list was left out.`, `المكونات المضافة: ${result.added.length} (الوجبات المخططة: ${result.meals}). لم يُضف ما في المطبخ أو في القائمة.`)
      : copy('Everything for your planned meals is already in Kitchen or on this list.', 'كل ما تحتاجه وجباتك المخططة موجود في المطبخ أو في القائمة.'));
  });
  const other = copy('Other', 'أخرى');
  // Compact Mob-style rows: tap the row to tick it off, one card per list or aisle.
  // The tick shows at once (with its haptic and sound); the server catches up, and a failure puts it back.
  const [ticked, setTicked] = useState<Record<string, string>>({});
  const reduced = useReducedMotion();
  const statusOf = (item: ShoppingItem) => ticked[item.id] ?? item.status;
  const toggle = (item: ShoppingItem) => {
    const next = statusOf(item) === 'PURCHASED' ? 'NEEDED' : 'PURCHASED';
    if (next === 'PURCHASED') feedback.tick(); else feedback.select();
    setTicked(current => ({ ...current, [item.id]: next }));
    void action.run(() => kitchenRequest('mutation CheckShopping($input: UpdateShoppingItemInputType!) { updateShoppingListItem(input: $input) { id status } }', { input: { id: item.id, status: next } }))
      .finally(() => setTicked(current => { const rest = { ...current }; delete rest[item.id]; return rest; }));
  };
  const itemRow = (item: ShoppingItem, index: number) => { const done = statusOf(item) === 'PURCHASED'; const amount = `${formatAmount(item.quantity)} ${localizedUnit(item.unit, language)}`;
    return <Animated.View key={item.id} layout={reduced ? undefined : LinearTransition.duration(220).easing(Easing.bezier(0.23, 1, 0.32, 1))} exiting={reduced ? undefined : FadeOut.duration(150)} style={[uiStyles.row, { minHeight: 56, borderTopWidth: index ? 1 : 0, borderColor: colors.divider }]}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done, disabled: action.busy }} accessibilityLabel={`${foodName(item.foodName, language)}, ${amount}`} disabled={action.busy} onPress={() => toggle(item)}
        style={({ pressed }) => [uiStyles.row, uiStyles.grow, { paddingVertical: 10, opacity: pressed ? 0.7 : 1 }]}>
        <Animated.View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: done ? colors.primary : colors.inputBorder, backgroundColor: done ? colors.primary : 'transparent',
          transitionProperty: ['backgroundColor', 'borderColor'], transitionDuration: '160ms', transitionTimingFunction: EASE_OUT }}>
          <Animated.View style={{ opacity: done ? 1 : 0, transform: [{ scale: done || reduced ? 1 : 0.5 }], transitionProperty: ['opacity', 'transform'], transitionDuration: '180ms', transitionTimingFunction: EASE_OUT }}>
            <Icon name="check" size={16} color={colors.onPrimary} /></Animated.View>
        </Animated.View>
        <AddStudioArt kind="ingredient" size={36} />
        <View style={[uiStyles.grow, { gap: 1 }]}><AppText variant="body" numberOfLines={2} style={[{ fontSize: 16, lineHeight: 20, fontWeight: '400' }, done && { color: colors.textSecondary, textDecorationLine: 'line-through' }]}>{foodName(item.foodName, language)}</AppText><AppText variant="caption" muted style={{ fontWeight: '400' }}>{amount}</AppText></View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${copy('Item options', 'خيارات العنصر')} ${foodName(item.foodName, language)}`} disabled={action.busy} onPress={() => Alert.alert(foodName(item.foodName, language), amount, [{ text: copy('Edit quantity', 'تعديل الكمية'), onPress: () => openQuantity(item) }, { text: done ? copy('Mark to buy', 'وضع كقيد الشراء') : copy('Mark bought', 'وضع كمشترى'), onPress: () => toggle(item) }, { text: copy('Remove item', 'إزالة العنصر'), style: 'destructive', onPress: () => { void action.run(() => kitchenRequest('mutation RemoveShopping($id: ID!) { removeShoppingItem(id: $id) }', { id: item.id }), undefined, 'remove'); } }, { text: copy('Cancel', 'إلغاء'), style: 'cancel' }])}
        style={({ pressed }) => ({ minWidth: 44, minHeight: 44, paddingHorizontal: spacing.xs, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm, backgroundColor: pressed ? colors.pressedSurface : 'transparent' })}><Icon name="moreHorizontal" size={20} color={colors.textSecondary} /></Pressable>
    </Animated.View>; };
  const rows = (items: ShoppingItem[]) => items.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>{items.map(itemRow)}</Card> : null;
  const byAisle = (items: ShoppingItem[]) => [...items.reduce((groups, item) => { const aisle = aisles.get(item.foodId) ?? other; groups.set(aisle, [...(groups.get(aisle) ?? []), item]); return groups; }, new Map<string, ShoppingItem[]>())]
    .sort(([a], [b]) => a === other ? 1 : b === other ? -1 : a.localeCompare(b));
  const save = async () => {
    if (editingItem) {
      await kitchenRequest('mutation EditShoppingQuantity($input: UpdateShoppingItemInputType!) { updateShoppingListItem(input: $input) { id quantity } }', { input: { id: editingItem.id, quantity: addFoodQuantity(quantity) } });
      closeEditor();
      return;
    }
    if (!food) throw new Error(copy('Choose a food from the catalogue.', 'اختر طعامًا من القائمة.'));
    const amount = addFoodQuantity(quantity); let list = (await loadShopping()).find(entry => entry.status === 'ACTIVE');
    const name = listName.trim() || 'Kitchen shopping';
    if (listCreation.current?.name !== name) listCreation.current = { name, key: operationKey() };
    if (!list) list = (await kitchenRequest<{ createShoppingList: { id: string; name: string; status: string; items: never[] } }>('mutation NewList($input: CreateShoppingListInputType!) { createShoppingList(input: $input) { id name status items { id } } }', { input: { name, idempotencyKey: listCreation.current.key } })).createShoppingList;
    const signature = JSON.stringify([list.id, food.id, amount, food.defaultUnit]);
    if (pending.current?.signature !== signature) pending.current = { signature, key: operationKey() };
    await kitchenRequest('mutation AddShopping($input: AddToShoppingListInputType!) { addToShoppingList(input: $input) { id } }', { input: { shoppingListId: list.id, foodId: food.id, quantity: amount, unit: food.defaultUnit, idempotencyKey: pending.current.key } });
    pending.current = null; setEditing(false); setFood(null); setSearch(''); setFoods([]); setQuantity('1');
  };
  const quickAdd = async () => {
    const parsed = parseQuickShoppingLine(inline);
    if (!parsed) throw new Error(copy('Try “Milk 1 L” or “Eggs 6 pcs”.', 'اكتب مثل «حليب 1 لتر» أو «بيض 6».'));
    const matches = await searchFoods(parsed.name);
    const exact = matches.find(candidate => candidate.name.localeCompare(parsed.name, language, { sensitivity: 'accent' }) === 0);
    if (!exact) throw new Error(copy('Choose this item from the catalogue to add it safely.', 'اختر هذا العنصر من القائمة لإضافته بأمان.'));
    let list = (await loadShopping()).find(entry => entry.status === 'ACTIVE');
    if (!list) list = (await kitchenRequest<{ createShoppingList: { id: string; name: string; status: string; items: never[] } }>('mutation NewList($input: CreateShoppingListInputType!) { createShoppingList(input: $input) { id name status items { id } } }', { input: { name: 'Kitchen shopping', idempotencyKey: operationKey() } })).createShoppingList;
    if (list.items.some(item => item.foodId === exact.id && item.unit === parsed.unit)) throw new Error(copy('This item is already on your active list.', 'هذا العنصر موجود بالفعل في قائمتك النشطة.'));
    await kitchenRequest('mutation AddShopping($input: AddToShoppingListInputType!) { addToShoppingList(input: $input) { id } }', { input: { shoppingListId: list.id, foodId: exact.id, quantity: parsed.quantity, unit: parsed.unit, idempotencyKey: operationKey() } }); setInline('');
  };
  return <ConnectedScreen title={copy('Shopping list', 'قائمة المشتريات')} headerAction={<Pressable accessibilityRole="button" accessibilityLabel={copy('Shopping list actions', 'إجراءات قائمة التسوق')} onPress={() => Alert.alert(copy('Shopping list', 'قائمة المشتريات'), undefined, [{ text: copy("Import this week's meals", 'استيراد وجبات هذا الأسبوع'), onPress: () => { void addWeek(); } }, { text: copy('Write a quick list', 'اكتب قائمة سريعة'), onPress: () => router.push('/quick-shopping') }, { text: copy('Cancel', 'إلغاء'), style: 'cancel' }])} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="moreHorizontal" size={22} color={colors.text} /></Pressable>}>
    {active.map(list => { const total = list.items.length; const purchased = list.items.filter(item => statusOf(item) === 'PURCHASED').length; const remaining = total - purchased; return <View key={`progress-${list.id}`} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: purchased }} style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radii.card, backgroundColor: '#197443' }}><View style={[uiStyles.row, { justifyContent: 'space-between' }]}><View style={{ gap: 2 }}><AppText variant="caption" style={{ color: '#FFFFFF', opacity: 0.85 }}>{copy('Your grocery list', 'قائمة البقالة')}</AppText><AppText variant="heading" style={{ color: '#FFFFFF', fontSize: 25, lineHeight: 30, fontWeight: '600' }}>{copy(`${remaining} items left`, `${remaining} عناصر متبقية`)}</AppText><AppText variant="caption" style={{ color: '#FFFFFF', opacity: 0.85 }}>{copy(`${purchased} of ${total} items purchased`, `${purchased} من ${total} تم شراؤها`)}</AppText></View><AddStudioArt kind="shopping" size={76} /></View><View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}><View style={{ width: `${total ? (purchased / total) * 100 : 0}%`, height: '100%', backgroundColor: '#FFDC55', borderRadius: 3 }} /></View></View>; })}
    <View style={[uiStyles.row, { minHeight: 48, paddingLeft: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: radii.control, backgroundColor: colors.inputSurface }]}><Icon name="add" size={20} color={colors.primary} /><TextInput value={inline} onChangeText={setInline} onSubmitEditing={() => { void action.run(quickAdd, copy('Added to your list.', 'أضيف إلى قائمتك.'), 'pop'); }} placeholder={copy('Add something to buy…', 'أضف شيئاً للشراء…')} placeholderTextColor={colors.placeholder} accessibilityLabel={copy('Add something to buy', 'أضف شيئاً للشراء')} editable={!action.busy} style={{ flex: 1, minHeight: 46, fontSize: 15, color: colors.text }} /><Pressable accessibilityRole="button" accessibilityLabel={copy('Add item', 'إضافة عنصر')} disabled={action.busy || !inline.trim()} onPress={() => { void action.run(quickAdd, copy('Added to your list.', 'أضيف إلى قائمتك.'), 'pop'); }} style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radii.control, backgroundColor: pressed ? colors.primaryPressed : colors.primary, opacity: !inline.trim() ? 0.5 : 1 })}><Icon name="add" size={20} color={colors.onPrimary} /></Pressable></View>
    <View style={[uiStyles.row, { gap: spacing.md }]}><Pressable accessibilityRole="button" accessibilityLabel={copy('From meal plan', 'من خطة الوجبات')} disabled={action.busy} onPress={() => { void addWeek(); }} style={[uiStyles.row, { minHeight: 44 }]}><Icon name="calendar" size={19} color={colors.primary} /><AppText style={{ color: colors.primary, fontSize: 14, fontWeight: '500' }}>{copy('From meal plan', 'من خطة الوجبات')}</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel={copy('Quick list', 'قائمة سريعة')} onPress={() => router.push('/quick-shopping')} style={[uiStyles.row, { minHeight: 44 }]}><Icon name="manual" size={19} color={colors.primary} /><AppText style={{ color: colors.primary, fontSize: 14, fontWeight: '500' }}>{copy('Quick list', 'قائمة سريعة')}</AppText></Pressable></View>
    <Button label={copy('Add item', 'إضافة عنصر')} icon="add" disabled={action.busy} onPress={() => setEditing(true)} />
    <DataNotice {...state} /><Feedback message={action.message} /><Feedback message={weekNote} />
    {editing && <Modal animationType="slide" onRequestClose={() => { if (!action.busy) closeEditor(); }}><SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 14 }}><AppText variant="heading">{editingItem ? foodName(editingItem.foodName, language) : copy('Add a grocery item', 'أضف عنصراً للتسوق')}</AppText><Feedback message={action.message} /><View style={{ gap: 12 }}>{!editingItem && <><FormField label={copy('List name', 'اسم القائمة')} value={listName} onChangeText={setListName} /><FormField label={copy('Find a food', 'ابحث عن طعام')} value={search} onChangeText={value => { setSearch(value); setFood(null); }} /><Button label={copy('Search catalogue', 'بحث في قائمة الأطعمة')} variant="secondary" disabled={action.busy || !search.trim()} onPress={() => { void action.run(async () => { setFoods(await searchFoods(search.trim())); }); }} />{foods.map(value => <Chip key={value.id} label={`${foodName(value.name, language)} · ${localizedUnit(value.defaultUnit, language)}`} selected={food?.id === value.id} onPress={() => setFood(value)} />)}{food && <AppText>{copy('Selected', 'المحدد')}: {foodName(food.name, language)}</AppText>}</>}<FormField label={`${copy('Quantity', 'الكمية')} (${editingItem ? localizedUnit(editingItem.unit, language) : food ? localizedUnit(food.defaultUnit, language) : '…'})`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" /><Button label={copy('Save item', 'حفظ العنصر')} disabled={action.busy} onPress={() => { void action.run(save, editingItem ? copy('Quantity updated.', 'تم تعديل الكمية.') : copy('Added to your list.', 'أُضيف إلى قائمتك.'), 'pop'); }} /><Button label={copy('Cancel', 'إلغاء')} variant="text" onPress={() => closeEditor()} /></View></ScrollView></KeyboardAvoidingView></SafeAreaView></Modal>}
    <SearchField value={query} onChangeText={setQuery} placeholder={copy('Search your list', 'ابحث في قائمتك')} /><View style={[uiStyles.row, { justifyContent: 'space-between' }]}>
      <View style={uiStyles.grow}><TextTabs tabs={[{ key: 'NEEDED', label: copy('To buy', 'للشراء') }, { key: 'PURCHASED', label: copy('Bought', 'تم الشراء') }, { key: 'ALL', label: copy('All', 'الكل') }]} value={filter} onChange={key => setFilter(key as 'NEEDED' | 'PURCHASED' | 'ALL')} rtl={language === 'ar'} /></View>
      <Button label={view === 'list' ? copy('By aisle', 'حسب القسم') : copy('As a list', 'كقائمة')} variant="text" onPress={() => setView(view === 'list' ? 'aisle' : 'list')} />
    </View>
    {state.data && !active.length && <EmptyState title={copy('Ready for your next shop.', 'جاهز للتسوق القادم.')} description={copy('Add food here or send ingredients from a recipe.', 'أضف طعامًا هنا أو مكونات من وصفة.')} />}
    {active.map(list => <View key={list.id} style={{ gap: 12 }}><SectionHeader title={catalogLabel(list.name, language)} />{(() => { const items = list.items.filter(item => (filter === 'ALL' || item.status === filter) && (item.foodName.toLowerCase().includes(query.toLowerCase()) || foodName(item.foodName, language).includes(query.trim()))); return view === 'list' ? rows(items) : byAisle(items).map(([aisle, entries]) => <View key={aisle} style={{ gap: 8 }}><AppText variant="label" muted>{catalogLabel(aisle, language)}</AppText>{rows(entries)}</View>); })()}<Pressable accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 16, backgroundColor: '#FFDC55', opacity: action.busy ? 0.55 : 1 }} disabled={action.busy} onPress={() => Alert.alert(copy('Finish shopping?', 'إنهاء التسوق؟'), copy('This archives the list. Purchased items are not automatically added to kitchen stock.', 'تؤرشف القائمة. لا تُضاف المشتريات تلقائيًا إلى مخزون المطبخ.'), [{ text: copy('Cancel', 'إلغاء'), style: 'cancel' }, { text: copy('Finish list', 'إنهاء القائمة'), onPress: () => { void action.run(() => kitchenRequest('mutation FinishList($input: UpdateShoppingListInputType!) { updateShoppingList(input: $input) { id status } }', { input: { id: list.id, status: 'COMPLETED' } })); } }])}><AppText variant="label" style={{ color: '#17233F' }}>{copy('Finish this list', 'إنهاء هذه القائمة')}</AppText></Pressable></View>)}
    <AppText variant="caption" muted>{copy('Checking an item marks your shopping progress. Add purchased food to Kitchen to track its quantity and expiry.', 'تحديد العنصر يتابع مشترياتك. أضف الطعام للمطبخ لتتبع الكمية والصلاحية.')}</AppText>
  </ConnectedScreen>;
}
