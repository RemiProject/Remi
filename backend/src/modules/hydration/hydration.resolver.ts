import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Ctx } from '@/platform/tenancy/ctx.decorator.js';
import { GqlAuthGuard } from '@/platform/tenancy/gql-auth.guard.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { HydrationService } from './hydration.service.js';
import { HydrationDayType, HydrationRecordType, HydrationPreferenceType, LogHydrationInputType, SetHydrationPreferenceInputType, UpdateHydrationInputType } from './hydration.types.js';

@Resolver()
@UseGuards(GqlAuthGuard)
export class HydrationResolver {
  constructor(private readonly hydration: HydrationService) {}
  @Query(() => [HydrationDayType]) hydrationDays(@Ctx() ctx: RequestContext, @Args('from') from: string, @Args('to') to: string) { return this.hydration.days(ctx.userId, from, to); }
  @Query(() => [HydrationRecordType]) hydrationRecords(@Ctx() ctx: RequestContext, @Args('from') from: string, @Args('to') to: string) { return this.hydration.records(ctx.userId, from, to); }
  @Query(() => HydrationPreferenceType) hydrationPreference(@Ctx() ctx: RequestContext) { return this.hydration.preference(ctx.userId); }
  @Mutation(() => HydrationPreferenceType) setHydrationPreference(@Ctx() ctx: RequestContext, @Args('input') input: SetHydrationPreferenceInputType) { return this.hydration.setPreference(ctx.userId, input.targetMl, input.defaultAmountMl, { targetMl: input.targetMl !== undefined, defaultAmountMl: input.defaultAmountMl !== undefined }); }
  @Mutation(() => HydrationRecordType) logHydration(@Ctx() ctx: RequestContext, @Args('input') input: LogHydrationInputType) { return this.hydration.log(ctx.userId, input.amountMl, input.drankAt, input.idempotencyKey); }
  @Mutation(() => Boolean) removeHydration(@Ctx() ctx: RequestContext, @Args('id') id: string) { return this.hydration.remove(ctx.userId, id); }
  @Mutation(() => HydrationRecordType) updateHydration(@Ctx() ctx: RequestContext, @Args('id') id: string, @Args('input') input: UpdateHydrationInputType) { return this.hydration.update(ctx.userId, id, input.amountMl, input.drankAt); }
}
