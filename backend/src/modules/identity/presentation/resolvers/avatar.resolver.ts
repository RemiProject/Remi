import { Controller, Headers, HttpCode, Put, Req, UnprocessableEntityException, UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Int, Mutation, ObjectType, Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { QueryBus } from '@nestjs/cqrs';
import { IsInt, IsString, Matches, Max, Min } from 'class-validator';
import { Throttle } from '@nestjs/throttler';
import { UPLOAD_THROTTLE } from '@/platform/graphql/throttle.js';
import { Ctx } from '@/platform/tenancy/ctx.decorator.js';
import { GqlAuthGuard } from '@/platform/tenancy/gql-auth.guard.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { AVATAR_LIMIT, AvatarService } from '@/modules/identity/application/services/avatar.service.js';
import { GetMeQuery } from '@/modules/identity/application/queries/get-me/get-me.query.js';
import { MeType } from '@/modules/identity/presentation/types/identity.types.js';

@InputType()
class RequestAvatarUploadInputType {
  @Field() @IsString() mimeType!: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(AVATAR_LIMIT) sizeBytes!: number;
}
@InputType()
class ConfirmAvatarUploadInputType {
  @Field() @Matches(/^[a-f0-9]{64}$/) storageKey!: string;
}
@ObjectType()
class AvatarUpload {
  @Field() storageKey!: string;
  @Field() uploadUrl!: string;
  @Field() contentType!: string;
}

@Controller('account')
export class AvatarUploadController {
  constructor(private readonly avatars: AvatarService) {}

  @Put('avatar')
  @HttpCode(204)
  @Throttle(UPLOAD_THROTTLE)
  async receive(@Headers('authorization') auth: string | undefined, @Headers('content-type') mime: string, @Req() req: {body:Buffer}) {
    const token = /^Bearer ([a-f0-9]{64})$/.exec(auth ?? '')?.[1];
    if (!token || !(await this.avatars.receive(token,mime,req.body))) throw new UnprocessableEntityException('Invalid or expired upload');
  }
}

@Resolver(() => MeType)
@UseGuards(GqlAuthGuard)
export class AvatarResolver {
  constructor(private readonly avatars: AvatarService, private readonly queryBus: QueryBus) {}

  @ResolveField(() => String, {nullable:true})
  avatarUrl(@Parent() parent: MeType, @Ctx() ctx: RequestContext) {
    return ctx?.userId === parent.id ? this.avatars.display(parent.id) : null;
  }

  @Mutation(() => AvatarUpload)
  @Throttle(UPLOAD_THROTTLE)
  requestAvatarUpload(@Ctx() ctx: RequestContext, @Args('input') input: RequestAvatarUploadInputType) {
    return this.avatars.request(ctx,input.mimeType,input.sizeBytes);
  }

  @Mutation(() => MeType)
  @Throttle(UPLOAD_THROTTLE)
  async confirmAvatarUpload(@Ctx() ctx: RequestContext, @Args('input') input: ConfirmAvatarUploadInputType) {
    await this.avatars.confirm(ctx,input.storageKey);
    return this.queryBus.execute(new GetMeQuery(ctx.userId));
  }

  @Mutation(() => Boolean)
  @Throttle(UPLOAD_THROTTLE)
  removeAvatar(@Ctx() ctx: RequestContext) { return this.avatars.remove(ctx.userId); }
}
