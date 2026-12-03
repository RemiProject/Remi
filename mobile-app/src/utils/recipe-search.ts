import { recipeName } from '../i18n/recipe-names';
import { matchesSearch, rankBySearch } from './search-text';

/** Every name a recipe can be searched by: the stored name and its Arabic title, whatever the app language. */
export function recipeSearchNames(name: string): string[] {
  return [name, recipeName(name, 'ar')];
}

export function recipeNameMatches(name: string, query: string): boolean {
  return matchesSearch(recipeSearchNames(name), query);
}

/** Matching recipes, best match first (exact, prefix, word prefix, contains); ties keep the given order. */
export function rankRecipesBySearch<T extends { name: string }>(recipes: readonly T[], query: string): T[] {
  return rankBySearch(recipes, query, recipe => recipeSearchNames(recipe.name));
}
