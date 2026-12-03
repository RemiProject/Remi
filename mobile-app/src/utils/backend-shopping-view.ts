import { foodName } from '../i18n/catalog-food-names';
import type { ShoppingItem } from '../services/kitchen-api';
import { matchesSearch } from './search-text';

/** Every name a shopping item can be searched by, in both languages, whatever the app language. */
export function shoppingItemSearchNames(item: Pick<ShoppingItem, 'foodName'>): string[] {
  return [item.foodName, foodName(item.foodName, 'ar')];
}

/** Search only filters here: items keep their list order, and the screen still groups them by aisle. */
export function visibleShoppingItems<T extends Pick<ShoppingItem, 'foodName' | 'status'>>(items: readonly T[], query: string, filter: ShoppingItem['status'] | 'ALL'): T[] {
  return items.filter(item => (filter === 'ALL' || item.status === filter) && matchesSearch(shoppingItemSearchNames(item), query));
}
