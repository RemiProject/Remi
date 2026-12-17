import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const categories = ['ACCOUNT', 'KITCHEN', 'FOOD', 'RECIPES', 'SHOPPING', 'PLANNING', 'SETTINGS', 'PERFORMANCE', 'OTHER'];

@InputType()
export class SubmitSupportRequestInput {
  @Field(() => ID) @IsUUID() id!: string;
  @Field() @IsIn(['SUPPORT', 'PROBLEM', 'IDEA']) kind!: string;
  @Field({ nullable: true }) @IsOptional() @IsIn(categories) category?: string;
  @Field() @IsString() @MaxLength(120) subject!: string;
  @Field() @IsString() @MaxLength(5000) message!: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(3000) reproductionSteps?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(256) diagnostics?: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsUUID() attachmentImageId?: string;
}

@ObjectType()
export class SupportMessage {
  @Field(() => ID) id!: string;
  @Field() body!: string;
  @Field() fromSupport!: boolean;
  @Field() createdAt!: Date;
}

@ObjectType()
export class SupportRequest {
  @Field(() => ID) id!: string;
  @Field() reference!: string;
  @Field() kind!: string;
  @Field(() => String, { nullable: true }) category!: string | null;
  @Field() subject!: string;
  @Field() message!: string;
  @Field() status!: string;
  @Field() createdAt!: Date;
  @Field(() => ID, { nullable: true }) attachmentImageId!: string | null;
  @Field(() => [SupportMessage]) messages!: SupportMessage[];
}
