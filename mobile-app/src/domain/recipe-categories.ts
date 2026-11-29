import type { RecipeNutrition } from '@/domain/nutrition';
import { nutritionComplete } from '@/domain/nutrition';
import { VEGAN_RECIPES } from '@/domain/vegan-recipes';

/**
 * The six dish shelves on Home. Recipes carry no category field, so most are read from the English catalogue name;
 * Vegan comes from the ingredients (see scripts/build-vegan-recipes.cjs). A recipe can sit on more than one shelf.
 */
export const RECIPE_CATEGORIES = [
  { key: 'breakfast', en: 'Breakfast', ar: 'فطار', match: /\b(eggs?|omelette|shakshuka|ful|taameya|falafel|pancakes?|menemen|cilbir|frittata|labneh|manakish|eggah|basterma|granola|oats|porridge|mish)\b/i },
  { key: 'bowls', en: 'Bowls', ar: 'بولز', match: /\b(bowl|bibimbap|poke|fatteh|fattah)\b/i },
  { key: 'salads', en: 'Salads', ar: 'سلطات', match: /\b(salad|tabbouleh|kisir|coleslaw|fattoush|raita|tzatziki)\b/i },
  { key: 'vegan', en: 'Vegan', ar: 'نباتي', names: VEGAN_RECIPES },
  // The catalogue has juices, lassi and shakes rather than true smoothies; they share the shelf.
  { key: 'smoothies', en: 'Smoothies', ar: 'عصائر', match: /\b(smoothie|juice|lassi|shake|sobia|lemonade|ayran|horchata)\b/i },
  // Lunch is the main meal: rice, pasta, grills, fish, mahshi and stews.
  { key: 'lunch', en: 'Lunch', ar: 'غدا', match: /\b(rice|biryani|kabsa|risotto|paella|pilaf|koshari|mudardara|freekeh|pasta|spaghetti|penne|lasagna|macaroni|fettuccine|noodles?|grilled|kebab|kofta|shish|tawook|shawarma|fish|shrimp|salmon|sayadeya|tilapia|stuffed|mahshi|stew|tagine|tagen|curry|moussaka|molokhia|okra|roasted)\b/i, not: /\b(sauce|pudding|salad|juice|drink)\b/i },
] as const;
export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number]['key'];

export const inCategory = (name: string, key: string) => {
  const category = RECIPE_CATEGORIES.find(c => c.key === key);
  if (!category) return false;
  if ('names' in category) return category.names.has(name);
  return category.match.test(name) && !('not' in category && category.not.test(name));
};

/** Categories with at least `min` recipes, in their fixed order, so the row never offers an empty shelf. */
export const categoriesWithRecipes = (recipes: readonly { name: string }[], min = 5) =>
  RECIPE_CATEGORIES.filter(category => recipes.filter(recipe => inCategory(recipe.name, category.key)).length >= min);

export const RECIPE_SORTS = ['recommended', 'quickest', 'lightest', 'protein', 'name'] as const;
export type RecipeSort = (typeof RECIPE_SORTS)[number];

type Sortable = { name: string; prepTimeMin: number | null; cookTimeMin: number | null; nutrition?: RecipeNutrition | null };
const minutes = (r: Sortable) => r.prepTimeMin === null && r.cookTimeMin === null ? Infinity : (r.prepTimeMin ?? 0) + (r.cookTimeMin ?? 0);
// Recipes without complete nutrition go last instead of passing as 0 kcal or 0 g protein.
const kcal = (r: Sortable) => nutritionComplete(r.nutrition) ? r.nutrition.calories : Infinity;
const protein = (r: Sortable) => nutritionComplete(r.nutrition) ? r.nutrition.proteinG : -Infinity;

const by = (x: number, y: number) => x === y ? 0 : x < y ? -1 : 1;
/** Stable sort; `recommended` keeps the order the list already has. */
export function sortRecipes<T extends Sortable>(recipes: readonly T[], sort: RecipeSort): T[] {
  const list = [...recipes];
  if (sort === 'quickest') return list.sort((a, b) => by(minutes(a), minutes(b)));
  if (sort === 'lightest') return list.sort((a, b) => by(kcal(a), kcal(b)));
  if (sort === 'protein') return list.sort((a, b) => by(protein(b), protein(a)));
  if (sort === 'name') return list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}
