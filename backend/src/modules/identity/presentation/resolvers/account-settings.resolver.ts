import { UseGuards } from '@nestjs/common';
import { PersonalExportService } from '@/modules/identity/application/services/personal-export.service.js';
import { AccountSettingsService } from '@/modules/identity/application/services/account-settings.service.js';
import { Args, Field, InputType, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AUTH_THROTTLE } from '@/platform/graphql/throttle.js';
import { Ctx } from '@/platform/tenancy/ctx.decorator.js';
import { GqlAuthGuard } from '@/platform/tenancy/gql-auth.guard.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { MeType } from '@/modules/identity/presentation/types/identity.types.js';

@InputType()
class ChangePasswordInputType {
  @Field() @IsString() @MinLength(1) @MaxLength(128) currentPassword!: string;
  @Field() @IsString() @MaxLength(128) newPassword!: string;
}
@InputType()
class ChangeEmailInputType {
  @Field() @IsString() @MinLength(1) @MaxLength(128) password!: string;
  @Field() @IsEmail() @MaxLength(254) email!: string;
}
@InputType()
class UpdateAccountProfileInputType {
  @Field() @IsString() @MaxLength(60) firstName!: string;
  @Field() @IsString() @MaxLength(60) lastName!: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(16) phoneNumber?: string | null;
}

@InputType()
class ExportMyDataInputType {
  @Field(() => String, {nullable:true}) @IsOptional() @IsString() @MaxLength(128) password?: string;
  @Field(() => String, {nullable:true}) @IsOptional() @IsString() @MaxLength(160) challenge?: string;
  @Field(() => String, {nullable:true}) @IsOptional() @IsString() @MaxLength(8192) idToken?: string;
}

@Resolver()
@UseGuards(GqlAuthGuard)
export class AccountSettingsResolver {
  constructor(private readonly settings: AccountSettingsService, private readonly personal: PersonalExportService) {}

  @Mutation(() => String)
  @Throttle(AUTH_THROTTLE)
  exportMyData(@Ctx() ctx: RequestContext, @Args('input') input: ExportMyDataInputType) {
    return this.personal.export(ctx.userId,input);
  }

  @Query(() => Boolean)
  hasAccountPassword(@Ctx() ctx: RequestContext) {
    return this.settings.hasAccountPassword(ctx.userId);
  }

  @Mutation(() => MeType)
  @Throttle(AUTH_THROTTLE)
  updateAccountProfile(@Ctx() ctx: RequestContext, @Args('input') input: UpdateAccountProfileInputType) {
    return this.settings.updateAccountProfile(ctx.userId, input);
  }

  @Mutation(() => Boolean)
  @Throttle(AUTH_THROTTLE)
  changePassword(@Ctx() ctx: RequestContext, @Args('input') input: ChangePasswordInputType) {
    return this.settings.changePassword(ctx.userId, input);
  }

  @Mutation(() => Boolean)
  @Throttle(AUTH_THROTTLE)
  changeEmail(@Ctx() ctx: RequestContext, @Args('input') input: ChangeEmailInputType) {
    return this.settings.changeEmail(ctx.userId, input);
  }
}
