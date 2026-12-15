import { useLanguage } from '@/providers/language-provider';
import { foodName } from '@/i18n/catalog-food-names';
import { catalogLabel, localizedUnit } from '@/i18n/catalog-labels';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { FormSheet, QuantityStepper, positiveAmount } from '@/components/ui/form-sheet';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Icon } from '@/components/ui/icon';
import Animated, { Easing, FadeOut, LinearTransition, cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { feedback } from '@/services/feedback';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import { formatAmount } from '@/domain/plan-shopping';

import { AppText, Button, Card, Chip, EmptyState, SectionHeader, SearchField, uiStyles } from '@/components/ui/core';
import { FieldGroup, FormField } from '@/components/ui/form-field';
import { addFoodQuantity, catalogChoiceName } from '@/services/backend-add-food';
import {
  kitchenRequest,
  loadShopping,
  operationKey,
  searchFoods,
  type CatalogFood,
  type Unit,
  type ShoppingItem,
} from '@/services/kitchen-api';
import { addPlannedMealsToShopping, loadFoodAisles } from '@/services/plan-shopping';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { visibleShoppingItems } from '@/utils/backend-shopping-view';
import {
  ConnectedScreen,
  DataNotice,
  Feedback,
  useAction,
  useCopy,
  useKitchenData,
  useKitchenIdentity,
} from './connected-ui';
const units: Unit[] = ['GRAM', 'KILOGRAM', 'PIECE', 'MILLILITER', 'LITER', 'CUP', 'TABLESPOON', 'TEASPOON'];

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

export function ConnectedShoppingScreen() {
  const identity = useKitchenIdentity();
  return <ShoppingContent key={identity} />;
}
function ShoppingContent() {
  const { add, focusList } = useLocalSearchParams<{ add?: string; focusList?: string }>();
  const { language } = useLanguage();
  const copy = useCopy();
  const { colors } = useRemyTheme();
  const state = useKitchenData(loadShopping, 'shopping');
  const action = useAction(state.reload);
  const [filter, setFilter] = useState<'NEEDED' | 'PURCHASED' | 'ALL'>('NEEDED');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(add === '1');
  const [search, setSearch] = useState('');
  const [foods, setFoods] = useState<CatalogFood[]>([]);
  const [food, setFood] = useState<CatalogFood | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [listName, setListName] = useState(copy('Kitchen shopping', 'مشتريات المطبخ'));
  const pending = useRef<{ signature: string; key: string } | null>(null);
  const listCreation = useRef<{ name: string; key: string } | null>(null);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [searched, setSearched] = useState(false);
  const [unit, setUnit] = useState<Unit>('GRAM');
  const [listId, setListId] = useState(focusList ?? '');
  const [searchError, setSearchError] = useState(false);
  const [attempt, retry] = useState(0);
  const nameOf = (item: CatalogFood) => catalogChoiceName({ ...item, aliases: item.aliases ?? [] }, language);
  useEffect(() => {
    if (!editing || editingItem || food || !search.trim()) return;
    let current = true;
    const timer = setTimeout(() => {
      void searchFoods(search.trim())
        .then((rows) => {
          if (current) {
            setFoods(rows);
            setSearched(true);
          }
        })
        .catch(() => {
          if (current) setSearchError(true);
        });
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [editing, editingItem, food, search, attempt]);
  const openQuantity = (item: ShoppingItem) => {
    setEditingItem(item);
    setQuantity(formatAmount(item.quantity));
    setEditing(true);
  };
  const closeEditor = () => {
    setEditing(false);
    setFood(null);
    setSearch('');
    setFoods([]);
    setSearched(false);
    setSearchError(false);
    action.clear();
    setEditingItem(null);
    setQuantity('1');
  };
  const active = (state.data ?? []).filter((list) => list.status === 'ACTIVE').sort((a,b) => Number(b.id===focusList)-Number(a.id===focusList));
  const kitchen = useBackendKitchen();
  const [view, setView] = useState<'list' | 'aisle'>('list');
  const [aisles, setAisles] = useState<Map<string, string>>(new Map());
  const [weekNote, setWeekNote] = useState<string | null>(null);
  const foodIds = active.flatMap((list) => list.items.map((item) => item.foodId)).join(',');
  useEffect(() => {
    if (!foodIds) return;
    let live = true;
    loadFoodAisles(foodIds.split(','))
      .then((found) => {
        if (live) setAisles(found);
      })
      .catch(() => {
        /* items stay under "Other"; the list itself still works */
      });
    return () => {
      live = false;
    };
  }, [foodIds]);
  const addWeek = () =>
    action.run(async () => {
      setWeekNote(null);
      // Kitchen stock is subtracted only once it has loaded; otherwise every ingredient is listed.
      const result = await addPlannedMealsToShopping(
        kitchen.status === 'ready'
          ? kitchen.items.map((item) => ({ foodId: item.foodId, quantity: item.quantity, unit: item.backendUnit }))
          : [],
      );
      setWeekNote(
        !result.meals
          ? copy(
              'No meals planned for the next 7 days. Plan some meals first.',
              'لا توجد وجبات مخططة للأيام السبعة القادمة. خطط لبعض الوجبات أولًا.',
            )
          : result.added.length
            ? copy(
                `Added ${result.added.length === 1 ? '1 ingredient' : `${result.added.length} ingredients`} for ${result.meals === 1 ? '1 planned meal' : `${result.meals} planned meals`}. Food already in Kitchen or on this list was left out.`,
                `المكونات المضافة: ${result.added.length} (الوجبات المخططة: ${result.meals}). لم يُضف ما في المطبخ أو في القائمة.`,
              )
            : copy(
                'Everything for your planned meals is already in Kitchen or on this list.',
                'كل ما تحتاجه وجباتك المخططة موجود في المطبخ أو في القائمة.',
              ),
      );
    });
  const other = copy('Other', 'أخرى');
  // Compact Mob-style rows: tap the row to tick it off, one card per list or aisle.
  // The tick shows at once (with its haptic and sound); the server catches up, and a failure puts it back.
  const [ticked, setTicked] = useState<Record<string, string>>({});
  const reduced = useReducedMotion();
  const statusOf = (item: ShoppingItem) => ticked[item.id] ?? item.status;
  const toggle = (item: ShoppingItem) => {
    const next = statusOf(item) === 'PURCHASED' ? 'NEEDED' : 'PURCHASED';
    if (next === 'PURCHASED') feedback.tick();
    else feedback.select();
    setTicked((current) => ({ ...current, [item.id]: next }));
    void action
      .run(() =>
        kitchenRequest(
          'mutation CheckShopping($input: UpdateShoppingItemInputType!) { updateShoppingListItem(input: $input) { id status } }',
          { input: { id: item.id, status: next } },
        ),
      )
      .finally(() =>
        setTicked((current) => {
          const rest = { ...current };
          delete rest[item.id];
          return rest;
        }),
      );
  };
  const itemRow = (item: ShoppingItem, index: number) => {
    const done = statusOf(item) === 'PURCHASED';
    const amount = `${formatAmount(item.quantity)} ${localizedUnit(item.unit, language)}`;
    return (
      <Animated.View
        key={item.id}
        layout={reduced ? undefined : LinearTransition.duration(220).easing(Easing.bezier(0.23, 1, 0.32, 1))}
        exiting={reduced ? undefined : FadeOut.duration(150)}
        style={[uiStyles.row, { minHeight: 56, borderTopWidth: index ? 1 : 0, borderColor: colors.divider }]}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done, disabled: action.busy }}
          accessibilityLabel={`${foodName(item.foodName, language)}, ${amount}`}
          disabled={action.busy}
          onPress={() => toggle(item)}
          style={({ pressed }) => [uiStyles.row, uiStyles.grow, { paddingVertical: 10, opacity: pressed ? 0.7 : 1 }]}
        >
          <Animated.View
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              borderWidth: 2,
              alignItems: 'center',
              justifyContent: 'center',
              borderColor: done ? colors.primary : colors.inputBorder,
              backgroundColor: done ? colors.primary : 'transparent',
              transitionProperty: ['backgroundColor', 'borderColor'],
              transitionDuration: '160ms',
              transitionTimingFunction: EASE_OUT,
            }}
          >
            <Animated.View
              style={{
                opacity: done ? 1 : 0,
                transform: [{ scale: done || reduced ? 1 : 0.5 }],
                transitionProperty: ['opacity', 'transform'],
                transitionDuration: '180ms',
                transitionTimingFunction: EASE_OUT,
              }}
            >
              <Icon name="check" size={16} color={colors.onPrimary} />
            </Animated.View>
          </Animated.View>
          <GroceryArt category={aisles.get(item.foodId)} />
          <View style={[uiStyles.grow, { gap: 1 }]}>
            <AppText
              variant="body"
              numberOfLines={2}
              style={[
                { fontSize: 16, lineHeight: 20, fontWeight: '400' },
                done && { color: colors.textSecondary, textDecorationLine: 'line-through' },
              ]}
            >
              {foodName(item.foodName, language)}
            </AppText>
            <AppText variant="caption" muted style={{ fontWeight: '400' }}>
              {amount}
            </AppText>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${copy('Item options', 'خيارات العنصر')} ${foodName(item.foodName, language)}`}
          disabled={action.busy}
          onPress={() =>
            Alert.alert(foodName(item.foodName, language), amount, [
              { text: copy('Edit quantity', 'تعديل الكمية'), onPress: () => openQuantity(item) },
              {
                text: done ? copy('Mark to buy', 'وضع كقيد الشراء') : copy('Mark bought', 'وضع كمشترى'),
                onPress: () => toggle(item),
              },
              {
                text: copy('Remove item', 'إزالة العنصر'),
                style: 'destructive',
                onPress: () => {
                  void action.run(
                    () =>
                      kitchenRequest('mutation RemoveShopping($id: ID!) { removeShoppingItem(id: $id) }', {
                        id: item.id,
                      }),
                    undefined,
                    'remove',
                  );
                },
              },
              { text: copy('Cancel', 'إلغاء'), style: 'cancel' },
            ])
          }
          style={({ pressed }) => ({
            minWidth: 44,
            minHeight: 44,
            paddingHorizontal: spacing.xs,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radii.sm,
            backgroundColor: pressed ? colors.pressedSurface : 'transparent',
          })}
        >
          <Icon name="moreHorizontal" size={20} color={colors.textSecondary} />
        </Pressable>
      </Animated.View>
    );
  };
  const rows = (items: ShoppingItem[]) =>
    items.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>{items.map(itemRow)}</Card> : null;
  const byAisle = (items: ShoppingItem[]) =>
    [
      ...items.reduce((groups, item) => {
        const aisle = aisles.get(item.foodId) ?? other;
        groups.set(aisle, [...(groups.get(aisle) ?? []), item]);
        return groups;
      }, new Map<string, ShoppingItem[]>()),
    ].sort(([a], [b]) => (a === other ? 1 : b === other ? -1 : a.localeCompare(b)));
  const selectedList = editingItem
    ? active.find((list) => list.items.some((row) => row.id === editingItem.id))
    : listId
      ? active.find((list) => list.id === listId)
      : active[0];
  const locked =
    action.busy ||
    !positiveAmount(quantity) ||
    !state.data ||
    !!state.error ||
    (!editingItem && !food) ||
    (!selectedList && (active.length > 0 || !listName.trim()));
  const save = async () => {
    if (editingItem) {
      await kitchenRequest(
        'mutation EditShoppingQuantity($input: UpdateShoppingItemInputType!) { updateShoppingListItem(input: $input) { id quantity } }',
        { input: { id: editingItem.id, quantity: addFoodQuantity(quantity) } },
      );
      closeEditor();
      return;
    }
    if (!food) throw new Error(copy('Choose a food from the catalogue.', 'اختر طعامًا من القائمة.'));
    const amount = addFoodQuantity(quantity);
    const lists = (await loadShopping()).filter((entry) => entry.status === 'ACTIVE');
    let list = lists.find((entry) => entry.id === selectedList?.id);
    if (!list && (selectedList || lists.length)) throw { code: 'VERSION_CONFLICT' };
    const name = listName.trim() || copy('Kitchen shopping', 'مشتريات المطبخ');
    if (listCreation.current?.name !== name) listCreation.current = { name, key: operationKey() };
    if (!list)
      list = (
        await kitchenRequest<{ createShoppingList: { id: string; name: string; status: string; items: never[] } }>(
          'mutation NewList($input: CreateShoppingListInputType!) { createShoppingList(input: $input) { id name status items { id } } }',
          { input: { name, idempotencyKey: listCreation.current.key } },
        )
      ).createShoppingList;
    const signature = JSON.stringify([list.id, food.id, amount, unit]);
    if (pending.current?.signature !== signature) pending.current = { signature, key: operationKey() };
    await kitchenRequest(
      'mutation AddShopping($input: AddToShoppingListInputType!) { addToShoppingList(input: $input) { id } }',
      {
        input: {
          shoppingListId: list.id,
          foodId: food.id,
          quantity: amount,
          unit,
          idempotencyKey: pending.current.key,
        },
      },
    );
    pending.current = null;
    setEditing(false);
    setFood(null);
    setSearch('');
    setFoods([]);
    setQuantity('1');
  };
  return (
    <ConnectedScreen title={copy('Shopping list', 'قائمة المشتريات')}>
      {active.map((list) => {
        const total = list.items.length;
        const purchased = list.items.filter((item) => statusOf(item) === 'PURCHASED').length;
        const remaining = total - purchased;
        return (
          <View
            key={`progress-${list.id}`}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: total, now: purchased }}
            style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radii.card, backgroundColor: '#197443' }}
          >
            <View style={[uiStyles.row, { justifyContent: 'space-between' }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" style={{ color: '#FFFFFF', opacity: 0.85 }}>
                  {copy('Your grocery list', 'قائمة البقالة')}
                </AppText>
                <AppText
                  variant="heading"
                  style={{ color: '#FFFFFF', fontSize: 25, lineHeight: 30, fontWeight: '600' }}
                >
                  {copy(`${remaining} items left`, `${remaining} عناصر متبقية`)}
                </AppText>
                <AppText variant="caption" style={{ color: '#FFFFFF', opacity: 0.85 }}>
                  {copy(`${purchased} of ${total} items purchased`, `${purchased} من ${total} تم شراؤها`)}
                </AppText>
              </View>
              <GroceryArt basket />
            </View>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
              <View
                style={{
                  width: `${total ? (purchased / total) * 100 : 0}%`,
                  height: '100%',
                  backgroundColor: '#FFDC55',
                  borderRadius: 3,
                }}
              />
            </View>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {(
          [
            ['add', copy('Add item', 'إضافة عنصر'), () => setEditing(true)],
            [
              'calendar',
              copy('From meal plan', 'من خطة الوجبات'),
              () => {
                void addWeek();
              },
            ],
            ['manual', copy('Quick list', 'قائمة سريعة'), () => router.push('/quick-shopping')],
          ] as const
        ).map(([icon, label, onPress]) => (
          <Pressable
            key={icon}
            accessibilityRole="button"
            disabled={action.busy}
            onPress={onPress}
            style={{
              flex: 1,
              minHeight: 58,
              padding: 6,
              borderRadius: 14,
              backgroundColor: colors.inputSurface,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <Icon name={icon} size={18} color={colors.primary} />
            <AppText variant="caption" style={{ textAlign: 'center' }}>
              {label}
            </AppText>
          </Pressable>
        ))}
      </View>
      <DataNotice {...state} />
      <Feedback message={action.message} />
      <Feedback message={weekNote} />
      {editing && (
        <FormSheet
          title={
            editingItem ? copy('Edit shopping item', 'تعديل عنصر') : copy('Add shopping item', 'إضافة عنصر للتسوق')
          }
          busy={action.busy}
          onClose={closeEditor}
          footer={
            <>
              <Feedback message={action.message} />
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: locked, busy: action.busy }}
                disabled={locked}
                onPress={() =>
                  void action.run(
                    save,
                    editingItem
                      ? copy('Quantity updated.', 'تم تعديل الكمية.')
                      : copy('Added to your list.', 'أُضيف إلى قائمتك.'),
                    'pop',
                  )
                }
                style={({ pressed }) => ({
                  minHeight: 52,
                  padding: 12,
                  borderRadius: radii.control,
                  backgroundColor: locked ? colors.disabledSurface : colors.marketAction,
                  opacity: pressed ? 0.82 : 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}
              >
                <AppText
                  variant="label"
                  style={{ color: locked ? colors.disabledText : '#FFFFFF', textAlign: 'center' }}
                >
                  {action.busy
                    ? copy('Saving…', 'جارٍ الحفظ…')
                    : editingItem
                      ? copy('Save changes', 'حفظ التغييرات')
                      : copy('Add to shopping list', 'أضف إلى قائمة التسوق')}
                </AppText>
              </Pressable>
            </>
          }
        >
          <DataNotice {...state} />
          {state.data &&
            (!active.length ? (
              <FormField
                label={copy('List name', 'اسم القائمة')}
                value={listName}
                onChangeText={setListName}
                editable={!action.busy}
              />
            ) : active.length === 1 || editingItem ? (
              <AppText muted>
                {copy('List', 'القائمة')} · {selectedList?.name}
              </AppText>
            ) : (
              <FieldGroup label={copy('Shopping list', 'قائمة التسوق')}>
                <View style={uiStyles.wrap}>
                  {active.map((list) => (
                    <Chip
                      key={list.id}
                      disabled={action.busy}
                      selected={selectedList?.id === list.id}
                      label={list.name}
                      onPress={() => setListId(list.id)}
                    />
                  ))}
                </View>
              </FieldGroup>
            ))}
          {!editingItem && !food && (
            <>
              <FieldGroup label={copy('Food', 'الصنف')}>
                <SearchField
                  value={search}
                  onChangeText={(value) => {
                    setSearch(value);
                    setFoods([]);
                    setSearched(false);
                    setSearchError(false);
                  }}
                  placeholder={copy('Search the catalogue', 'ابحث في دليل الأطعمة')}
                  autoCorrect={false}
                />
              </FieldGroup>
              {searchError ? (
                <Button
                  variant="secondary"
                  label={copy('Search failed. Retry', 'تعذّر البحث. أعد المحاولة')}
                  onPress={() => {
                    setSearchError(false);
                    retry((n) => n + 1);
                  }}
                />
              ) : !!search.trim() && !searched ? (
                <AppText accessibilityLiveRegion="polite" muted>
                  {copy('Searching…', 'جارٍ البحث…')}
                </AppText>
              ) : searched && !foods.length ? (
                <AppText muted>{copy('No matching foods.', 'لا توجد أصناف مطابقة.')}</AppText>
              ) : null}
              {foods.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setUnit(item.defaultUnit);
                    setFood(item);
                  }}
                  style={({ pressed }) => [
                    uiStyles.row,
                    {
                      minHeight: 48,
                      paddingHorizontal: 12,
                      borderRadius: 14,
                      backgroundColor: pressed ? colors.marketIntro : colors.inputSurface,
                    },
                  ]}
                >
                  <AppText style={uiStyles.grow}>{nameOf(item)}</AppText>
                  <AppText muted variant="caption">
                    {localizedUnit(item.defaultUnit, language)}
                  </AppText>
                  <Icon name="add" size={20} color={colors.successText} />
                </Pressable>
              ))}
            </>
          )}
          {(food || editingItem) && (
            <>
              <View
                style={[uiStyles.row, { gap: 8, padding: 12, borderRadius: 14, backgroundColor: colors.marketIntro }]}
              >
                <Icon name="check" color={colors.successText} />
                <AppText variant="label" style={[uiStyles.grow, { color: colors.marketInk }]}>
                  {food ? nameOf(food) : foodName(editingItem?.foodName ?? '', language)}
                </AppText>
                {editingItem ? (
                  <AppText>{localizedUnit(editingItem.unit, language)}</AppText>
                ) : (
                  <Button
                    variant="text"
                    disabled={action.busy}
                    label={copy('Change', 'تغيير')}
                    onPress={() => setFood(null)}
                  />
                )}
              </View>
              <QuantityStepper
                label={copy('Quantity', 'الكمية')}
                value={quantity}
                onChange={setQuantity}
                disabled={action.busy}
              />
              {!editingItem && (
                <FieldGroup label={copy('Unit', 'الوحدة')}>
                  <View style={uiStyles.wrap}>
                    {units.map((u) => (
                      <Chip
                        key={u}
                        label={localizedUnit(u, language)}
                        disabled={action.busy}
                        selected={unit === u}
                        onPress={() => setUnit(u)}
                      />
                    ))}
                  </View>
                </FieldGroup>
              )}
            </>
          )}
        </FormSheet>
      )}
      <SearchField value={query} onChangeText={setQuery} placeholder={copy('Search your list', 'ابحث في قائمتك')} />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 4,
          padding: 4,
          backgroundColor: colors.inputSurface,
          borderRadius: 16,
        }}
      >
        {(['NEEDED', 'PURCHASED', 'ALL', 'AISLE'] as const).map((key) => {
          const selected = key === 'AISLE' ? view === 'aisle' : view === 'list' && filter === key;
          const label = {
            NEEDED: copy('To buy', 'للشراء'),
            PURCHASED: copy('Bought', 'تم الشراء'),
            ALL: copy('All', 'الكل'),
            AISLE: copy('By aisle', 'حسب القسم'),
          }[key];
          const count = active
            .flatMap((list) => list.items)
            .filter((item) => key === 'ALL' || statusOf(item) === key).length;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                if (key === 'AISLE') {
                  setView('aisle');
                  setFilter('ALL');
                } else {
                  setView('list');
                  setFilter(key);
                }
              }}
              style={{
                flex: 1,
                minWidth: 56,
                minHeight: 44,
                padding: 4,
                borderRadius: 12,
                backgroundColor: selected ? '#FFDC55' : 'transparent',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <AppText variant="caption" style={{ textAlign: 'center', color: selected ? '#17233F' : colors.text }}>
                {label}
                {key !== 'AISLE' ? ' · ' + count.toLocaleString(language) : ''}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {state.data && !active.length && (
        <EmptyState
          title={copy('Ready for your next shop.', 'جاهز للتسوق القادم.')}
          description={copy('Add food here or send ingredients from a recipe.', 'أضف طعامًا هنا أو مكونات من وصفة.')}
        />
      )}
      {active.map((list) => (
        <View key={list.id} style={{ gap: 12 }}>
          <SectionHeader title={catalogLabel(list.name, language)} />
          {(() => {
            const items = visibleShoppingItems(list.items, query, filter);
            return view === 'list'
              ? rows(items)
              : byAisle(items).map(([aisle, entries]) => (
                  <View key={aisle} style={{ gap: 8 }}>
                    <AppText variant="label" muted>
                      {catalogLabel(aisle, language)}
                    </AppText>
                    {rows(entries)}
                  </View>
                ));
          })()}
          <Pressable
            accessibilityRole="button"
            style={{
              minHeight: 48,
              justifyContent: 'center',
              alignItems: 'center',
              borderRadius: 16,
              backgroundColor: '#FFDC55',
              opacity: action.busy ? 0.55 : 1,
            }}
            disabled={action.busy}
            onPress={() =>
              Alert.alert(
                copy('Finish shopping?', 'إنهاء التسوق؟'),
                copy(
                  'This archives the list. Purchased items are not automatically added to kitchen stock.',
                  'تؤرشف القائمة. لا تُضاف المشتريات تلقائيًا إلى مخزون المطبخ.',
                ),
                [
                  { text: copy('Cancel', 'إلغاء'), style: 'cancel' },
                  {
                    text: copy('Finish list', 'إنهاء القائمة'),
                    onPress: () => {
                      void action.run(() =>
                        kitchenRequest(
                          'mutation FinishList($input: UpdateShoppingListInputType!) { updateShoppingList(input: $input) { id status } }',
                          { input: { id: list.id, status: 'COMPLETED' } },
                        ),
                      );
                    },
                  },
                ],
              )
            }
          >
            <AppText variant="label" style={{ color: '#17233F' }}>
              {copy('Finish this list', 'إنهاء هذه القائمة')}
            </AppText>
          </Pressable>
        </View>
      ))}
      <AppText variant="caption" muted>
        {copy(
          'Checking an item marks your shopping progress. Add purchased food to Kitchen to track its quantity and expiry.',
          'تحديد العنصر يتابع مشترياتك. أضف الطعام للمطبخ لتتبع الكمية والصلاحية.',
        )}
      </AppText>
    </ConnectedScreen>
  );
}

function GroceryArt({ category = '', basket = false }: { category?: string; basket?: boolean }) {
  const name = category.toLowerCase();
  return (
    <Svg width={basket ? 84 : 38} height={basket ? 84 : 38} viewBox="0 0 48 48" accessible={false}>
      <Circle cx="24" cy="24" r="22" fill={basket ? '#E0F0CB' : '#FFF1D5'} />
      {basket ? (
        <>
          <Path d="M15 27C5 19 9 7 17 7c7 4 9 11 8 20m-3 0c0-11 8-20 17-16 1 8-4 13-10 17" fill="#519747" />
          <Circle cx="27" cy="22" r="7" fill="#EB6044" />
          <Path d="M7 27h34l-5 15H12Z" fill="#EBAE5E" />
          <Path d="M9 31h30M11 36h26m-20-8 3 13m10-13-3 13" stroke="#A95D32" strokeWidth="1.6" />
        </>
      ) : /dairy|milk|egg/.test(name) ? (
        <>
          <Path d="M16 13l4-6h9l4 6v25H16Z" fill="#76BCE4" />
          <Path d="M16 13h17v11H16Z" fill="#FFF" />
          <Path d="M20 7h9v7h-9Z" fill="#355989" />
        </>
      ) : /meat|poultry|fish|seafood/.test(name) ? (
        <>
          <Path d="M8 26c0-8 9-14 19-13 9 1 12 5 13 10 1 8-8 12-17 11S8 32 8 26Z" fill="#CD7067" />
          <Path d="M16 26c3-5 8-6 15-5" stroke="#FFDECC" strokeWidth="3" fill="none" />
        </>
      ) : /fruit/.test(name) ? (
        <>
          <Path d="M24 19c-13-9-17 4-11 14 3 6 8 6 11 3 4 3 8 3 11-3 6-10 2-23-11-14Z" fill="#DD5841" />
          <Path d="M24 18c0-7 3-10 10-10-1 5-4 8-10 10" fill="#48864A" />
        </>
      ) : /vegetable|herb/.test(name) ? (
        <>
          <Path d="M25 20c-2-9 1-13 6-14l1 9 7-3-6 10" fill="#48864A" />
          <Path d="M32 20c8 8-12 14-23 20 4-13 16-29 23-20Z" fill="#EF9141" />
        </>
      ) : /bak|bread|grain/.test(name) ? (
        <>
          <Path d="M9 33c0-16 13-24 23-20 9 4 9 13 3 18-6 5-17 7-26 2Z" fill="#C98239" />
          <Path d="M19 17l2 8m5-10 2 8m5-6 2 6" stroke="#FFE2A0" strokeWidth="2" />
        </>
      ) : /nut|seed/.test(name) ? (
        <>
          <Path d="M10 30c0-9 8-17 17-18 3 8-2 22-13 23Z" fill="#B78254" />
          <Path d="M25 33c0-8 6-14 13-15 3 8-3 16-11 18Z" fill="#E0A66D" />
        </>
      ) : (
        <>
          <Rect x="14" y="12" width="20" height="25" rx="5" fill="#DE9C4E" />
          <Rect x="14" y="9" width="20" height="6" rx="2" fill="#9B633F" />
          <Rect x="17" y="20" width="14" height="10" rx="2" fill="#FFF5C9" />
        </>
      )}
    </Svg>
  );
}
