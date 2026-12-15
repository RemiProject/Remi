import { bestStorage, type ShelfLife } from '@/modules/inventory/domain/shelf-life.js';
import { Args, ID, Int, Parent, ResolveField, Query, Resolver } from '@nestjs/graphql';
import { QueryBus } from '@nestjs/cqrs';
import { GetFoodQuery, SearchFoodsQuery } from '@/modules/catalog/application/queries/search-foods.query.js';
import { FoodConnectionType, FoodType } from '@/modules/catalog/presentation/types/catalog.types.js';

import { StorageLocation } from '@/modules/inventory/storage-location.js';
import { suggestedStorage } from '@/modules/receipts/domain/receipt-match.js';

@Resolver(() => FoodType)
export class CatalogResolver {
  constructor(private readonly queryBus: QueryBus) {}

  @ResolveField(() => StorageLocation, { nullable: true })
  suggestedStorage(@Parent() food: FoodType & { shelfLife?: ShelfLife | null }) {
    return bestStorage(food.shelfLife) ?? (food.category?.code && food.name ? suggestedStorage(food.category.code, food.name) : null);
  }

  @Query(() => FoodConnectionType)
  foods(
    @Args('search', { type: () => String, nullable: true }) search: string | undefined,
    @Args('first', { type: () => Int, defaultValue: 20 }) first: number,
    @Args('after', { type: () => String, nullable: true }) after: string | undefined,
  ) {
    return this.queryBus.execute(new SearchFoodsQuery(search, first, after));
  }

  @Query(() => FoodType, { nullable: true })
  food(@Args('id', { type: () => ID }) id: string) {
    return this.queryBus.execute(new GetFoodQuery(id));
  }
}
