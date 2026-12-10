import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Ctx } from '@/platform/tenancy/ctx.decorator.js';
import { GqlAuthGuard } from '@/platform/tenancy/gql-auth.guard.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { EatingPlanService, type EatingPlanPreview } from '@/modules/profile/application/eating-plan.service.js';
import { ProfileService } from '@/modules/profile/application/profile.service.js';
import { EatingPlanInputType, EatingPlanPreviewType, EatingPlanStatusEnum } from './eating-plan.types.js';
import { MyProfileType, UserGoalType, UserPreferenceType } from './profile.types.js';

@Resolver()
@UseGuards(GqlAuthGuard)
export class EatingPlanResolver {
  constructor(private readonly plans: EatingPlanService, private readonly profile: ProfileService) {}

  @Query(() => EatingPlanPreviewType, { description: 'What a plan would be. Read-only: stores nothing. Using body data needs consent first.' })
  async previewEatingPlan(@Ctx() ctx: RequestContext, @Args('input') input: EatingPlanInputType): Promise<EatingPlanPreviewType> {
    return toPreview(await this.plans.preview(ctx.userId, input));
  }

  @Mutation(() => UserGoalType, { description: 'Starts a new goal from a preset: calculated from body data (with consent), or with targets typed in.' })
  saveEatingPlan(@Ctx() ctx: RequestContext, @Args('input') input: EatingPlanInputType) { return this.plans.save(ctx.userId, input); }

  @Mutation(() => MyProfileType, { description: 'Agree to store and use body data for eating plans.' })
  async recordBodyDataConsent(@Ctx() ctx: RequestContext) {
    await this.plans.recordConsent(ctx.userId);
    return this.profile.myProfile(ctx.userId);
  }

  @Mutation(() => MyProfileType, { description: 'Deletes height, weight, birth year, sex, activity level, target weights, the consent and the weight history. Daily targets are kept as MANUAL.' })
  async deleteBodyData(@Ctx() ctx: RequestContext) {
    await this.plans.deleteBodyData(ctx.userId);
    return this.profile.myProfile(ctx.userId);
  }

  @Mutation(() => UserPreferenceType)
  setHideNutritionNumbers(@Ctx() ctx: RequestContext, @Args('hidden') hidden: boolean) { return this.plans.setHideNutritionNumbers(ctx.userId, hidden); }
}

/** One flat shape for every outcome, so the app can show the figures or the reason. */
export function toPreview(result: EatingPlanPreview): EatingPlanPreviewType {
  const empty = { goalType: null, targetSource: null, reason: null, missingFields: [], ageYears: null, restingKcal: null, needsKcal: null,
    calorieTarget: null, calorieAdjustment: null, proteinPerKg: null, proteinTargetG: null, fiberTargetG: null };
  const base = { ...empty, status: result.status as EatingPlanStatusEnum, preset: result.preset as EatingPlanPreviewType['preset'] };
  switch (result.status) {
    case 'CALCULATED':
      return { ...base, goalType: result.goalType as EatingPlanPreviewType['goalType'], targetSource: result.targetSource as EatingPlanPreviewType['targetSource'],
        ageYears: result.ageYears, restingKcal: result.restingKcal, needsKcal: result.needsKcal, calorieTarget: result.calorieTarget,
        calorieAdjustment: result.calorieAdjustment, proteinPerKg: result.proteinPerKg, proteinTargetG: result.proteinTargetG, fiberTargetG: result.fiberTargetG };
    case 'MANUAL':
      return { ...base, goalType: result.goalType as EatingPlanPreviewType['goalType'], targetSource: result.targetSource as EatingPlanPreviewType['targetSource'],
        calorieTarget: result.calorieTarget, proteinTargetG: result.proteinTargetG, fiberTargetG: result.fiberTargetG };
    case 'MANUAL_REQUIRED':
      return { ...base, reason: result.reason, missingFields: result.missing };
    case 'NOT_OFFERED':
      return { ...base, reason: result.reason };
  }
}
