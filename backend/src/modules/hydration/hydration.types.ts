import { Field, InputType, Int, ObjectType } from '@nestjs/graphql';
import { IsDate, IsInt, IsOptional, Max, Min } from 'class-validator';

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
@InputType()
export class UpdateHydrationInputType {
  @Field(() => Int) @IsInt() @Min(1) @Max(5000) amountMl!: number;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() drankAt?: Date;
}

@InputType()
export class LogHydrationInputType {
  @Field(() => Int) @IsInt() @Min(1) @Max(5000) amountMl!: number;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() drankAt?: Date;
}
