/**
 * Remy's Garden growth stages. The plant is a visual reading of the existing XP level (see nutrition-game.ts); it does
 * not change any XP, level, title, streak or quest rule. The stage only moves forward: a high-water mark is kept per
 * account, so a deleted meal or a quiet week can never make the plant shrink or wilt.
 */

export const GARDEN_STAGE_COUNT = 6;

/** The first level that reaches each stage (index 0 = stage 1, Seed). */
export const STAGE_FIRST_LEVEL = [1, 2, 3, 5, 8, 12] as const;

export type GardenStage = 1 | 2 | 3 | 4 | 5 | 6;

export const GARDEN_STAGE_NAMES: readonly [string, string][] = [
  ['Seed', 'بذرة'],
  ['Sprout', 'برعم'],
  ['Young plant', 'نبتة صغيرة'],
  ['Growing plant', 'نبتة نامية'],
  ['Flowering plant', 'نبتة مزهرة'],
  ['Flourishing plant', 'نبتة مزدهرة'],
];

/** Maps an XP level (1 and up) to its growth stage. */
export function gardenStageForLevel(level: number): GardenStage {
  const reached = STAGE_FIRST_LEVEL.filter(first => Math.max(1, Math.floor(level)) >= first).length;
  return Math.min(GARDEN_STAGE_COUNT, Math.max(1, reached)) as GardenStage;
}

/** Stage shown to the user: never lower than the highest stage this account has already reached. */
export function displayedGardenStage(levelStage: GardenStage, highWaterMark: number | null | undefined): GardenStage {
  const remembered = Number.isInteger(highWaterMark) ? Math.min(GARDEN_STAGE_COUNT, Math.max(1, highWaterMark as number)) : 1;
  return Math.max(levelStage, remembered) as GardenStage;
}

/** Stage reached since the last celebration; null when there is nothing new to celebrate (first visit included). */
export function newMilestone(previousHighWaterMark: number | null | undefined, stage: GardenStage): GardenStage | null {
  if (!Number.isInteger(previousHighWaterMark)) return null;
  return stage > (previousHighWaterMark as number) ? stage : null;
}
