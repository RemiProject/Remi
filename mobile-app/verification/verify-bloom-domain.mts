/**
 * Bloom domain checks: garden growth stages never shrink, and Progress Studio averages use logged days only.
 * Run with: node ../backend/node_modules/tsx/dist/cli.mjs verification/verify-bloom-domain.ts
 */
import assert from 'node:assert/strict';
import { displayedGardenStage, gardenStageForLevel, newMilestone } from '../src/domain/garden-stage';
import { consistency, metricAverage, progressBuckets, rangeDates } from '../src/domain/progress-insights';
import type { DayTotals } from '../src/domain/nutrition-dashboard';

// Garden stages follow the existing XP level and keep the first level of each stage.
const expectedStages: [number, number][] = [[0, 1], [1, 1], [2, 2], [3, 3], [4, 3], [5, 4], [7, 4], [8, 5], [11, 5], [12, 6], [40, 6]];
for (const [level, stage] of expectedStages) assert.equal(gardenStageForLevel(level), stage, `level ${level}`);

// The plant never shrinks: a remembered higher stage wins over a lower level (for example after a deleted meal).
assert.equal(displayedGardenStage(2, 4), 4);
assert.equal(displayedGardenStage(5, null), 5);
assert.equal(displayedGardenStage(3, undefined), 3);
assert.equal(displayedGardenStage(3, 99), 6);

// Milestones: only a genuinely higher stage than the last recorded one is celebrated; the first visit is not.
assert.equal(newMilestone(null, 3), null);
assert.equal(newMilestone(undefined, 3), null);
assert.equal(newMilestone(2, 3), 3);
assert.equal(newMilestone(3, 3), null);
assert.equal(newMilestone(4, 3), null);

const day = (date: string, calories: number, mealCount: number): DayTotals => ({ date, calories, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0, mealCount });
const today = '2026-12-03';
const dates = rangeDates(today, 'week');
assert.equal(dates.length, 7);
assert.equal(dates[6], today);

// Averages are over logged days only; a day with no meals is excluded rather than counted as zero.
const history = [day('2026-11-28', 1800, 3), day('2026-11-30', 0, 1), day('2026-12-02', 2200, 2)];
const average = metricAverage(history, dates, 'calories');
assert.equal(average.loggedDays, 3, 'the zero-energy day with a logged meal still counts');
assert.equal(average.value, (1800 + 0 + 2200) / 3);
const unlogged = metricAverage([day('2026-12-01', 0, 0)], dates, 'calories');
assert.deepEqual(unlogged, { value: null, loggedDays: 0 }, 'days with no meals never produce a measured zero');

// Chart buckets: an empty bucket is null (not logged), never zero.
const weekly = progressBuckets(history, rangeDates(today, 'all').slice(-14), 'calories', 7);
assert.equal(weekly.length, 2);
assert.equal(weekly[0].value, null, 'a week with nothing logged is not charted as zero');
assert.equal(weekly[0].loggedDays, 0);
assert.equal(weekly[1].loggedDays, 3);
assert.equal(weekly[1].value, (1800 + 0 + 2200) / 3, 'the bucket averages its logged days only');
const emptyBuckets = progressBuckets([], dates, 'proteinG', 1);
assert.ok(emptyBuckets.every(bucket => bucket.value === null));

// Consistency: logged days, the current streak ending today, and the longest run within the range.
const streakHistory = [day('2026-12-01', 1000, 1), day('2026-12-02', 900, 1), day('2026-12-03', 0, 0)];
const c = consistency(streakHistory, dates, today);
assert.equal(c.loggedDays, 2);
assert.equal(c.totalDays, 7);
assert.equal(c.currentStreak, 2, 'a streak ending yesterday still counts while today is unlogged');
assert.equal(c.longestRun, 2);

console.log('Bloom garden stages and Progress Studio calculations verified');
