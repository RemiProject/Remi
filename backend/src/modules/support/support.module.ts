import { Module, UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { UPLOAD_THROTTLE } from '@/platform/graphql/throttle.js';
import { Ctx } from '@/platform/tenancy/ctx.decorator.js';
import { GqlAuthGuard } from '@/platform/tenancy/gql-auth.guard.js';
import { HouseholdGuard } from '@/platform/tenancy/household.guard.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { SupportService } from './support.service.js';
import { SubmitSupportRequestInput, SupportMessage, SupportRequest } from './support.types.js';

@Resolver()
@UseGuards(GqlAuthGuard, HouseholdGuard)
class SupportResolver {
  constructor(private readonly service: SupportService) {}

  @Throttle(UPLOAD_THROTTLE)
  @Mutation(() => SupportRequest)
  submitSupportRequest(@Ctx() ctx: RequestContext, @Args('input') input: SubmitSupportRequestInput) {
    return this.service.submit(ctx, input);
  }

  @Query(() => [SupportRequest])
  mySupportRequests(@Ctx() ctx: RequestContext, @Args('offset', { type: () => Int, defaultValue: 0 }) offset: number) {
    return this.service.list(ctx, offset);
  }

  @Throttle(UPLOAD_THROTTLE)
  @Mutation(() => SupportMessage)
  replyToSupportRequest(@Ctx() ctx: RequestContext, @Args('requestId', { type: () => ID }) requestId: string,
    @Args('body') body: string, @Args('messageId', { type: () => ID, nullable: true }) messageId?: string) {
    return this.service.reply(ctx, requestId, body, messageId);
  }
}

@Module({ providers: [SupportResolver, SupportService] })
export class SupportModule {}
