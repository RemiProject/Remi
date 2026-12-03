import type { Tx } from '@/platform/db/tx-context.js';
import type { FoodConnection, FoodRow, FoodSearchPosition, RankedFoodPage } from '@/modules/catalog/domain/food.types.js';

export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

export interface CatalogRepository {
  /** All active foods in id order (no search term); endCursor is the last food id. */
  list(db: Tx, first: number, afterId: string | undefined): Promise<FoodConnection>;
  /** Foods matching a normalized search key (see normalizeCatalogSearch), ordered by match rank, then id. */
  searchRanked(db: Tx, needle: string, first: number, after: FoodSearchPosition | undefined): Promise<RankedFoodPage>;
  findById(db: Tx, id: string): Promise<FoodRow | null>;
}
