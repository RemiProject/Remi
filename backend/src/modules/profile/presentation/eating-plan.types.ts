import { Field, Float, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Matches, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { DecimalScalar } from '@/platform/graphql/scalars.js';
import { ActivityLevelType, GenderType, GoalTargetSourceEnum, GoalTypeEnum } from './profile.types.js';

export enum EatingPlanPresetEnum { BALANCED = 'BALANCED', MUSCLE_GAIN = 'MUSCLE_GAIN', WEIGHT_LOSS = 'WEIGHT_LOSS' }
export enum EatingPlanStatusEnum { CALCULATED = 'CALCULATED', MANUAL = 'MANUAL', MANUAL_REQUIRED = 'MANUAL_REQUIRED', NOT_OFFERED = 'NOT_OFFERED' }
registerEnumType(EatingPlanPresetEnum, { name: 'EatingPlanPreset' });
registerEnumType(EatingPlanStatusEnum, { name: 'EatingPlanStatus' });

/** Body data sent with a plan. Fields left out keep the saved value; using any of it needs consent first. */
@InputType()
export class EatingPlanBodyInputType {
  @Field(() => DecimalScalar, { nullable: true }) @IsOptional() @IsString() @Matches(/^\d+(?:\.\d{1,2})?$/) weightKg?: string;
  @Field(() => DecimalScalar, { nullable: true }) @IsOptional() @IsString() @Matches(/^\d+(?:\.\d)?$/) heightCm?: string;
  @Field(() => Int, { nullable: true, description: 'Only the year is stored, as 1 January.' }) @IsOptional() @IsInt() @Min(1900) @Max(2100) birthYear?: number;
  @Field(() => GenderType, { nullable: true }) @IsOptional() @IsEnum(GenderType) sex?: GenderType;
  @Field(() => ActivityLevelType, { nullable: true }) @IsOptional() @IsEnum(ActivityLevelType) activityLevel?: ActivityLevelType;
}

@InputType()
export class ManualTargetsInputType {
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(500) @Max(20000) calorieTarget?: number;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(1000) proteinTargetG?: number;
}

@InputType()
export class EatingPlanInputType {
  @Field(() => EatingPlanPresetEnum) @IsEnum(EatingPlanPresetEnum) preset!: EatingPlanPresetEnum;
  @Field(() => EatingPlanBodyInputType, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => EatingPlanBodyInputType) body?: EatingPlanBodyInputType;
  @Field(() => ManualTargetsInputType, { nullable: true, description: 'Targets typed in by hand; leave out to calculate from body data.' })
  @IsOptional() @ValidateNested() @Type(() => ManualTargetsInputType) manual?: ManualTargetsInputType;
  @Field({ nullable: true, description: '"I am 18 or older", when the birth year cannot prove it.' }) @IsOptional() @IsBoolean() confirmedAdult?: boolean;
  @Field(() => Float, { nullable: true }) @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) proteinPerKg?: number;
  @Field(() => Int, { nullable: true, description: 'Weight loss only: 300-500 kcal.' }) @IsOptional() @IsInt() deficitKcal?: number;
}

/** What a plan would be, without storing anything. */
@ObjectType()
export class EatingPlanPreviewType {
  @Field(() => EatingPlanStatusEnum) status!: EatingPlanStatusEnum;
  @Field(() => EatingPlanPresetEnum) preset!: EatingPlanPresetEnum;
  @Field(() => GoalTypeEnum, { nullable: true }) goalType!: GoalTypeEnum | null;
  @Field(() => GoalTargetSourceEnum, { nullable: true }) targetSource!: GoalTargetSourceEnum | null;
  @Field(() => String, { nullable: true, description: 'MANUAL_REQUIRED: NO_BODY_DATA, MISSING_FIELDS, SEX_NOT_SPECIFIED, CALCULATION_ADULTS_ONLY, IMPLAUSIBLE_RESULT. NOT_OFFERED: ADULTS_ONLY, ADULT_CONFIRMATION_REQUIRED, BELOW_CALORIE_FLOOR.' })
  reason!: string | null;
  @Field(() => [String], { description: 'MISSING_FIELDS: weightKg, heightCm, birthYear, sex, activityLevel.' }) missingFields!: string[];
  @Field(() => Int, { nullable: true }) ageYears!: number | null;
  @Field(() => Int, { nullable: true }) restingKcal!: number | null;
  @Field(() => Int, { nullable: true }) needsKcal!: number | null;
  @Field(() => Int, { nullable: true }) calorieTarget!: number | null;
  @Field(() => Int, { nullable: true }) calorieAdjustment!: number | null;
  @Field(() => Float, { nullable: true }) proteinPerKg!: number | null;
  @Field(() => Int, { nullable: true }) proteinTargetG!: number | null;
  @Field(() => Int, { nullable: true }) fiberTargetG!: number | null;
}
