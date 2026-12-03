export interface FoodAliasRow { id: string; alias: string; isPrimary: boolean; language: { code: string } }
export interface NutritionRow {
  caloriesPer100g: string; proteinG: string; carbsG: string; fatG: string;
  fiberG: string | null; sugarG: string | null; sodiumMg: string;
}
export interface FoodRow {
  id: string; name: string; defaultUnit: string; gramsPerPiece: string | null; densityGPerMl: string | null;
  category: { id: string; code: string; name: string };
  aliases: FoodAliasRow[]; nutrition: NutritionRow | null;
}
export interface FoodConnection { nodes: FoodRow[]; hasNextPage: boolean; endCursor: string | null }
/** A place in ranked search results, which are ordered by rank (0 exact, 1 prefix, 2 word prefix, 3 contains), then id. */
export interface FoodSearchPosition { rank: number; id: string }
export interface RankedFoodPage { nodes: FoodRow[]; hasNextPage: boolean; end: FoodSearchPosition | null }
