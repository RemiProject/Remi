import { Field, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsDate, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

@ObjectType()
export class HydrationRecordType {
  @Field() id!: string;
  @Field(() => Int) amountMl!: number;
  @Field(() => Date) drankAt!: Date;
}

@ObjectType()
export class HydrationDayType {
  @Field() date!: string;
  @Field(() => Int) totalMl!: number;
}
@ObjectType()
export class HydrationPreferenceType { @Field(() => Int, { nullable: true }) targetMl!: number | null; @Field(() => Int, { nullable: true }) defaultAmountMl!: number | null; }
@InputType()
export class SetHydrationPreferenceInputType { @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(100) @Max(10000) targetMl?: number | null; @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(5000) defaultAmountMl?: number | null; }
@InputType()
export class UpdateHydrationInputType {
  @Field(() => Int) @IsInt() @Min(1) @Max(5000) amountMl!: number;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() drankAt?: Date;
}

@InputType()
export class LogHydrationInputType {
  @Field(() => Int) @IsInt() @Min(1) @Max(5000) amountMl!: number;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() drankAt?: Date;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(200) idempotencyKey?: string;
}
