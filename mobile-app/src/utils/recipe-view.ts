import { searchHome } from '../data/home-content';
import { demoFoods, demoRecipes } from '../data/kitchen-demo';
import { ingredientsForMeals, type ShoppingCategory, type ShoppingInput } from '../domain/shopping';
import { homeMessages, type HomeLanguage, type HomeMessageKey } from '../i18n/home';
import type { InventoryItem } from '../domain/inventory';

export function discoverRecipes(query: string, language: HomeLanguage, maxMinutes: number | null) {
  return searchHome([], query, language, 'recipes').recipes.filter((recipe) => maxMinutes === null || recipe.minutes <= maxMinutes);
}
const aliases: Record<string, readonly string[]> = {
  spinach: ['spinach', 'baby spinach', 'سبانخ'], rice: ['rice', 'brown rice', 'أرز', 'ارز', 'أرز بني', 'ارز بني'],
  yogurt: ['yogurt', 'greek yogurt', 'زبادي', 'زبادي يوناني'], berries: ['berries', 'mixed berries', 'توت', 'توت مشكل'],
  oats: ['oats', 'rolled oats', 'شوفان'],
};
const normalize = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
export function ingredientMatches(ingredient: string, items: readonly InventoryItem[]) {
  const names = aliases[ingredient] ?? [];
  return items.filter((item) => names.includes(normalize(item.name)));
}
const aisle: Record<string, ShoppingCategory> = { Produce: 'produce', Dairy: 'dairy', Protein: 'protein', Grains: 'pantry' };
/** Shopping items for the meals' ingredients; Kitchen food is skipped only when inventory has loaded. */
export function shoppingInputsForMeals(meals: readonly { recipeId: string }[], inventory: { status: string; items: readonly InventoryItem[] }, language: HomeLanguage): ShoppingInput[] {
  return ingredientsForMeals(meals, demoRecipes, (id) => inventory.status === 'ready' && ingredientMatches(id, inventory.items).length > 0).map(({ ingredientId }) => {
    const category = aisle[demoFoods.find((food) => food.id === ingredientId)?.category ?? ''];
    return { name: homeMessages[language][ingredientId as HomeMessageKey], ...(category ? { category } : {}) };
  });
}
