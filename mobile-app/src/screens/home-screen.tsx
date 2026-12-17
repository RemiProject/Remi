import { NotificationBell } from '@/providers/notification-sync';
import { Brand } from '@/components/brand';
import { recipeName } from '@/i18n/recipe-names';
import { RecipeArt, RecipeCard, RecipeGrid, RecipeTabs, filterRecipes, recipeMinutes, useGridCardWidth } from '@/components/recipe-card';
import { energyLabel } from '@/domain/nutrition';
import { palette, radii, spacing } from '@/theme/tokens';
import { AppSkeleton } from '@/components/app-skeleton';
import { BackendHomeRecipeIdeas } from './backend-home-recipe-ideas';
import { ingredientImage } from '@/data/ingredient-images';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Animated from 'react-native-reanimated';
import { useLaunch, useLaunchHidden, useLaunchReveal } from '@/components/launch/launch-context';
import { router, useNavigation, useScrollToTop } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { AppText, Button, Card, Screen, SearchField, SectionHeader, uiStyles, screenGutterForWidth } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { useAuth } from '@/providers/auth-provider';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { backendExpiryDays, backendFoodName, backendFoodSearchNames, backendQuantityLabel } from '@/utils/backend-kitchen-view';
import { rankRecipesBySearch } from '@/utils/recipe-search';
import { rankBySearch } from '@/utils/search-text';
import { getCookbookContent } from '@/data/cookbook-content';
import { loadRecipe, loadRecipes, loadPlans, loadShopping, shiftDay, todayKey } from '@/services/kitchen-api';
import { addPlannedMealsToShopping } from '@/services/plan-shopping';
import { recipesOnList, upcomingMeals } from '@/domain/home-plan';
import { DataNotice, Feedback, useAction, useKitchenData } from './connected-ui';
import { BrowseButtons, BrowseSheet, CategoryRow, quickLabel, type QuickFilter } from '@/components/recipe-browse';
import { categoriesWithRecipes, inCategory, sortRecipes, type RecipeSort } from '@/domain/recipe-categories';
export interface BackendHomeData { recipeIdeas?: ReactNode; items: import('@/domain/backend-inventory-read-model').InventoryReadItem[]; status: string; today: string; retry: () => Promise<void>; notice: ReactNode; deviceNotice: ReactNode; saved: string; empty: string; emptyBody: string; writesSoon: string; readOnly: string; foodName: (item: import('@/domain/backend-inventory-read-model').InventoryReadItem) => string; quantityLabel: (item: import('@/domain/backend-inventory-read-model').InventoryReadItem) => string }
const feature = (name: string) => router.push({ pathname: '/feature', params: { feature: name } });
export default function HomeScreen(_props: { backend?: BackendHomeData } = {}) {
  const { colors } = useRemyTheme(); const { language } = useLanguage(); const { user } = useAuth(); const kitchen = useBackendKitchen();
  const { width } = useWindowDimensions();
  const gutter = screenGutterForWidth(width);
  const rtl = language === 'ar'; const c = (en: string, ar: string) => rtl ? ar : en;
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const catalogueData = useKitchenData(loadRecipes, 'home-catalogue');
  // The launch welcome hands its lemon surface and wordmark to this hero once it is laid out with data.
  const launch = useLaunch(); const { heroTarget, wordmarkTarget } = launch; const ownArt = useLaunchHidden();
  const tagIn = useLaunchReveal(0.8, 1, 0), heroIn = useLaunchReveal(0.7, 1, 8), contentIn = useLaunchReveal(0.42, 0.9, 12);
  const [heroLaidOut, setHeroLaidOut] = useState(false);
  const { markHomeReady } = launch;
  useEffect(() => { if (heroLaidOut && !catalogueData.loading) markHomeReady(); }, [heroLaidOut, catalogueData.loading, markHomeReady]);
  const [query, setQuery] = useState(''); const [tab, setTab] = useState('for-you');
  const [category, setCategory] = useState<string | null>(null); const [quick, setQuick] = useState<QuickFilter[]>([]); const [sort, setSort] = useState<RecipeSort>('recommended'); const [sheet, setSheet] = useState<'sort' | 'filter' | null>(null);
  const data = useKitchenData(async () => {
    const today = todayKey();
    const [plans, lists] = await Promise.all([loadPlans(today, shiftDay(today, 6)), loadShopping()]);
    const upcoming = upcomingMeals(plans.flatMap(plan => plan.meals), today);
    // One recipe failing to load only hides it from the list card; Home itself still renders.
    const details = (await Promise.all([...new Set(upcoming.map(meal => meal.recipeId))].map(id => loadRecipe(id).catch(() => null)))).filter(recipe => recipe !== null);
    return { upcoming, onList: recipesOnList(details, lists.filter(list => list.status === 'ACTIVE').flatMap(list => list.items)) };
  }, 'home');
  const shop = useAction(data.reload); const [shopNote, setShopNote] = useState<string | null>(null);
  const addUpcoming = () => shop.run(async () => {
    const result = await addPlannedMealsToShopping(kitchen.status === 'ready' ? kitchen.items.map(item => ({ foodId: item.foodId, quantity: item.quantity, unit: item.backendUnit })) : []);
    setShopNote(result.added.length ? c(`Added ${result.added.length === 1 ? '1 ingredient' : `${result.added.length} ingredients`} to your shopping list.`, `المكونات المضافة إلى قائمة مشترياتك: ${result.added.length}.`) : c('Everything you need is already in Kitchen or on your list.', 'كل ما تحتاجه موجود في المطبخ أو في قائمتك.'));
  });
  const dayLabel = (date: string) => date === todayKey() ? c('Today', 'اليوم') : date === shiftDay(todayKey(), 1) ? c('Tomorrow', 'غدًا') : new Date(`${date}T12:00:00`).toLocaleDateString(language, { weekday: 'long' });
  const mealLabel = (type: string) => ({ BREAKFAST: c('Breakfast', 'الإفطار'), LUNCH: c('Lunch', 'الغداء'), DINNER: c('Dinner', 'العشاء'), SNACK: c('Snack', 'وجبة خفيفة') } as Record<string, string>)[type] ?? c('Meal', 'وجبة');
  const thumb = (name: string, id: string) => <RecipeArt id={id} name={name} width={56} height={56} radius={14} />;
  const row = (key: string, title: string, caption: string, onPress: () => void, recipeId?: string) => <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${recipeName(title, language)}. ${caption}`} onPress={onPress} style={({ pressed }) => [uiStyles.row, { paddingVertical: 8, borderRadius: 16, backgroundColor: pressed ? colors.pressedSurface : 'transparent' }]}>
    {recipeId && thumb(title, recipeId)}<View style={{ flex: 1, gap: 2 }}><AppText variant="label">{recipeName(title, language)}</AppText><AppText variant="caption" muted>{caption}</AppText></View><Icon name="chevron" size={16} rtl={rtl} /></Pressable>;
  const catalogue = [...(catalogueData.data ?? [])].sort((a, b) => Number(!!getCookbookContent(b.name, b.id)) - Number(!!getCookbookContent(a.name, a.id)));
  const recipes = rankRecipesBySearch(catalogue, query);
  // Dish, quick filters and sort narrow whichever tab is open; on For you they switch the list to the whole catalogue.
  const filtering = !!category || quick.length > 0 || sort !== 'recommended';
  const shown = sortRecipes(quick.reduce((list, key) => filterRecipes(list, key), filterRecipes(catalogue, tab === 'for-you' ? 'all' : tab)).filter(recipe => !category || inCategory(recipe.name, category)), sort);
  const categories = categoriesWithRecipes(catalogue); const cardWidth = useGridCardWidth();
  const toggleQuick = (key: QuickFilter) => setQuick(on => on.includes(key) ? on.filter(k => k !== key) : [...on, key]);
  const clearBrowse = () => { setCategory(null); setQuick([]); setSort('recommended'); };
  // One short row, no scrolling: For you, Under 30 min and Yours, with sort and filter on the left.
  const tabs = [{ key: 'for-you', label: c('For you', 'لك') }, { key: 'quick', label: quickLabel('quick', c) }, { key: 'mine', label: c('Yours', 'وصفاتك') }];
  // Tapping Home while already on Home takes you back to the plain Home: no dish, filters or sort, For you open.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('tabPress' as never, () => {
    if (!navigation.isFocused()) return;
    setTab('for-you'); setCategory(null); setQuick([]); setSort('recommended'); setSheet(null);
  }), [navigation]);
  const foods = rankBySearch(kitchen.items, query, backendFoodSearchNames);
  const stock = kitchen.items.filter(item => Number(item.quantity) > 0);
  const expired = stock.filter(item => (backendExpiryDays(item, kitchen.today) ?? 0) < 0);
  const priority = kitchen.items.filter(item => { const days = backendExpiryDays(item, kitchen.today); return Number(item.quantity) > 0 && days !== null && days >= 0 && days <= 3; }).sort((a,b) => (backendExpiryDays(a,kitchen.today) ?? 99) - (backendExpiryDays(b,kitchen.today) ?? 99));
  const upcoming = data.data?.upcoming ?? []; const onList = data.data?.onList ?? [];
  if (user && (kitchen.status === 'loading' && !kitchen.items.length)) return <AppSkeleton navigation={false} />;
  const time = (recipe: { prepTimeMin: number | null; cookTimeMin: number | null }) => { const m = recipeMinutes(recipe); return m === null ? null : `${m} ${c('min', 'دقيقة')}`; };
  const card = (recipe: (typeof catalogue)[number]) => <RecipeCard key={recipe.id} id={recipe.id} name={recipe.name} image={recipe.imageUrl} time={time(recipe)} energy={energyLabel(recipe.nutrition, language)} caption={tab.startsWith('cuisine:') || !recipe.cuisineName ? c(`${recipe.servings} servings`, `${recipe.servings} حصص`) : recipe.cuisineName} width={cardWidth} onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } })} />;
  const browse = (key: string) => router.push({ pathname: '/feature', params: key === 'for-you' ? { feature: 'recipes' } : { feature: 'recipes', browse: key } });
  const ingredientCount = new Set(kitchen.items.filter(item => Number(item.quantity) > 0).map(item => item.foodId)).size;
  return <Screen rtl={rtl} contentGap={20} scrollRef={scrollRef} topColor={colors.hero}>
    <Animated.View ref={heroTarget} onLayout={() => setHeroLaidOut(true)} style={{ backgroundColor: colors.hero, marginHorizontal: -gutter, marginTop: -spacing.lg, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 16, gap: 8, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
      <View style={uiStyles.row}><View style={{ flex: 1, gap: 2 }}><Animated.View style={[{ alignSelf: 'flex-start', backgroundColor: palette['Lemon Yellow'], borderRadius: 6, paddingHorizontal: 4, paddingVertical: 2 }, tagIn]}><Animated.View ref={wordmarkTarget} style={ownArt}><Brand kind="wordmark" height={24} color={palette['Cobalt Blue']} /></Animated.View></Animated.View><Animated.View style={heroIn}><AppText variant="title" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30, color: colors.onHero }}>{c('A good day to cook.', 'يوم جميل للطبخ.')}</AppText></Animated.View>
        {user && kitchen.status === 'ready' && <AppText variant="caption" style={{ color: colors.onHeroMuted }}>{ingredientCount === 1 ? c('1 ingredient in your kitchen', 'مكوّن واحد في مطبخك') : c(`${ingredientCount} ingredients in your kitchen`, ingredientCount === 0 ? 'مطبخك فارغ' : ingredientCount === 2 ? 'مكوّنان في مطبخك' : `عدد المكوّنات في مطبخك: ${ingredientCount.toLocaleString('ar')}`)}</AppText>}</View>
        <NotificationBell color={colors.onHero} /><Animated.View style={heroIn}><Pressable accessibilityRole="button" accessibilityLabel={c('Your account', 'حسابك')} onPress={() => feature('profile')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: palette['Lemon Yellow'], borderWidth: 1.5, borderColor: palette['Cobalt Blue'], opacity: pressed ? 0.8 : 1 })}><Brand kind="mascot" height={32} color={palette['Cobalt Blue']} /></Pressable></Animated.View></View>
      <Animated.View style={heroIn}><SearchField value={query} onChangeText={setQuery} placeholder={c('Search food or recipes', 'ابحث عن طعام أو وصفة')} autoCorrect={false} /></Animated.View>
    </Animated.View>
    <Animated.View style={[{ gap: 20 }, contentIn]}>
      <DataNotice {...data} loading={false} />
      {(query.trim() || tab !== 'for-you') && <DataNotice {...catalogueData} />}
      {kitchen.status === 'error' && <Card><AppText accessibilityRole="alert">{c('Could not load your kitchen.', 'تعذّر تحميل مطبخك.')}</AppText><Button label={c('Try again', 'حاول مجددًا')} onPress={() => { void kitchen.retry(); }} /></Card>}
      {false && <>{/* Meal planning remains available from More; this duplicate Home section is intentionally retired. */}
      {/* A heading sits above its card, never inside it: the card holds the content, the heading names it. */}
      <View style={{ gap: spacing.md }}>
        <SectionHeader title={c('Upcoming meals', 'الوجبات القادمة')} />
        <Card style={{ gap: spacing.xs, paddingVertical: spacing.sm }}>
          {upcoming.length ? upcoming.map(meal => row(meal.id, meal.recipeName, `${dayLabel(meal.mealDate)} · ${mealLabel(meal.mealType)} · ${Number(meal.servings)} ${c('servings', 'حصص')}`, () => router.push({ pathname: '/recipes/[id]', params: { id: meal.recipeId } }), meal.recipeId))
            : <View style={{ gap: spacing.sm, paddingVertical: spacing.sm }}><AppText muted>{c('No meal planned yet. Choose a recipe for your next meal.', 'لم تخطط وجبة بعد. اختر وصفة لوجبتك القادمة.')}</AppText>
              <Button label={c('Plan a meal', 'خطط لوجبة')} variant="secondary" onPress={() => router.navigate('/plan')} /></View>}
          {upcoming.length > 0 && <View style={{ alignItems: 'flex-start', paddingTop: spacing.xs }}><Button label={c('Add ingredients to shopping list', 'أضف المكونات إلى قائمة المشتريات')} icon="shopping" variant="text" disabled={shop.busy} onPress={() => { void addUpcoming(); }} /></View>}
          <Feedback message={shop.message ?? shopNote} />
        </Card>
      </View>
      </>}
      {query.trim() ? <>
        <SectionHeader title={c('Your food', 'طعامك')} />{foods.map(item => <Button key={item.id} label={`${backendFoodName(item, language)} · ${backendQuantityLabel(item, language)}`} variant="secondary" onPress={() => router.push({ pathname: '/food/[id]', params: { id: item.id } })} />)}{!foods.length && <AppText muted>{c('No matching food.', 'لا يوجد طعام مطابق.')}</AppText>}
        <SectionHeader title={c('Recipes', 'الوصفات')} action={c('See all', 'عرض الكل')} onPress={() => browse('all')} />
        <RecipeGrid>{recipes.slice(0, 10).map(card)}</RecipeGrid>
        {!catalogueData.loading && !recipes.length && <AppText muted>{c('No recipes match yet. Try another search.', 'لا توجد وصفات مطابقة. جرّب بحثًا آخر.')}</AppText>}
      </> : <>
        {kitchen.status === 'ready' && (!priority.length || expired.length > 0) && (
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/kitchen')}
            style={({ pressed }) => [uiStyles.row, { gap: spacing.md, minHeight: 56, backgroundColor: pressed ? colors.pressedSurface : colors.surface, padding: spacing.md, borderRadius: radii.card }]}>
            <Icon name="kitchen" size={22} color={colors.primary} />
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText variant="label">{c('Your kitchen', 'مطبخك')}</AppText>
              <AppText variant="caption" muted>{stock.length
                ? c('View storage and expiry dates', 'اعرض أماكن التخزين وتواريخ الصلاحية')
                : c('Explore the fridge, freezer and pantry', 'استكشف الثلاجة والفريزر وخزانة الطعام')}</AppText>
              {expired.length > 0 && <AppText variant="caption" style={{ color: colors.errorText }}>
                {c('Past date · ', 'منتهي الصلاحية · ') + expired.length.toLocaleString(language)}
              </AppText>}
            </View>
            <Icon name="chevron" size={18} rtl={rtl} />
          </Pressable>
        )}
        {/* Keep urgency visible without pushing the first recipe row off screen. */}
        {priority.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`${c('Use first', 'استخدم أولاً')}. ${kitchen.items.length ? c('View your food', 'عرض طعامك') : c('Add your first ingredient', 'أضف أول مكوّن')}`} onPress={() => router.navigate(kitchen.items.length ? '/kitchen' : '/add-ingredient')}
          style={({ pressed }) => ({ backgroundColor: colors.accentSoft, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, gap: 6, opacity: pressed ? 0.85 : 1 })}>
          <View style={[uiStyles.row, { gap: 10 }]}>
            {priority[0] && ingredientImage(priority[0].name) && <Image source={ingredientImage(priority[0].name)} contentFit="cover" style={{ width: 40, height: 40, borderRadius: radii.sm }} />}
            <View style={{ flex: 1, gap: 2 }}><AppText variant="label" style={{ color: colors.accentText }}>{c('Use first', 'استخدم أولاً')}{priority.length ? ` · ${priority.length}` : ''}</AppText>
              <AppText variant="caption" numberOfLines={2}>{priority.length ? `${priority.slice(0, 2).map(item => backendFoodName(item, language)).join(rtl ? '، ' : ', ')}${priority.length > 2 ? c(` +${priority.length - 2} more`, ` و${priority.length - 2} أخرى`) : ''}` : kitchen.items.length ? c('Nothing due in the next 3 days.', 'لا شيء يحتاج للاستخدام خلال ٣ أيام.') : c('Add your first ingredient', 'أضف أول مكوّن')}</AppText></View>
            <Icon name="chevron" size={16} color={colors.accentText} rtl={rtl} /></View>
          {priority.length > 0 && <AppText variant="caption" style={{ fontSize: 12, lineHeight: 16, color: colors.textSecondary }}>{c('Based on your dates. Check food before use.', 'حسب تواريخك. افحص الطعام قبل الاستخدام.')}</AppText>}
        </Pressable>}
        <View style={{ gap: spacing.xs }}>
          <SectionHeader title={c('Recipes', 'الوصفات')} action={c('See all', 'عرض الكل')} onPress={() => browse(tab)} />
          {categories.length > 0 && <View style={{ paddingBottom: spacing.xs }}><CategoryRow categories={categories} value={category} onChange={setCategory} rtl={rtl} /></View>}
          <RecipeTabs fixed tabs={tabs} value={tab} onChange={setTab} rtl={rtl}
            left={<BrowseButtons sorted={sort !== 'recommended'} filters={quick.length + Number(!!category)} onSort={() => setSheet('sort')} onFilter={() => setSheet('filter')} c={c} />} />
          <BrowseSheet part={sheet} onClose={() => setSheet(null)} sort={sort} onSort={setSort} quick={quick} onToggle={toggleQuick} categories={categories} category={category} onCategory={setCategory} count={shown.length} onClear={clearBrowse} rtl={rtl} c={c} />
          {tab === 'for-you' && !filtering ? <BackendHomeRecipeIdeas kitchenStatus={kitchen.status} title={c('Tonight, sorted.', 'وجبة الليلة جاهزة.')} header={false} limit={2} />
            : <View style={{ gap: spacing.lg }}><RecipeGrid key={tab}>{shown.slice(0, 10).map(card)}</RecipeGrid>
              {!catalogueData.loading && !shown.length && <View style={{ gap: spacing.sm, alignItems: 'flex-start' }}><AppText muted>{tab === 'mine' && !filtering ? c('Recipes you import or create show up here.', 'الوصفات التي تستوردها أو تنشئها تظهر هنا.') : c('No recipes match these filters.', 'لا توجد وصفات تطابق هذه التصفية.')}</AppText>
                {filtering && <Button label={c('Clear filters', 'مسح التصفية')} variant="text" onPress={clearBrowse} />}</View>}
              {shown.length > 10 && <Button label={c(`See all ${shown.length} recipes`, `عرض كل الوصفات (${shown.length})`)} variant="secondary" onPress={() => browse(tab)} />}</View>}
        </View>
      </>}
      {onList.length > 0 && <View style={{ gap: spacing.md }}>
        <SectionHeader title={c('In your shopping list', 'في قائمة مشترياتك')} action={c('View list', 'عرض القائمة')} onPress={() => feature('shopping')} />
        <Card style={{ gap: spacing.xs, paddingVertical: spacing.sm }}>{onList.map(recipe => row(recipe.id, recipe.name, c(`${recipe.onList} of ${recipe.total} ingredients on your list`, `${recipe.onList} من ${recipe.total} مكونات في قائمتك`), () => router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } }), recipe.id))}</Card>
      </View>}
    </Animated.View>
  </Screen>;
}
