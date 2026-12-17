import { IsBoolean, IsString, IsInt } from 'class-validator';
import { Field, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum NotificationKindEnum { EXPIRY_SOON = 'EXPIRY_SOON', LOW_STOCK = 'LOW_STOCK', RECOMMENDATION_READY = 'RECOMMENDATION_READY', SAFETY_REVIEW = 'SAFETY_REVIEW', PURCHASE_RECEIVED = 'PURCHASE_RECEIVED', MEMBER_CHANGED = 'MEMBER_CHANGED', EXPIRY_REVIEW = 'EXPIRY_REVIEW', MEAL_REMINDER = 'MEAL_REMINDER', HYDRATION_REMINDER = 'HYDRATION_REMINDER', SHOPPING_REMINDER = 'SHOPPING_REMINDER', HOUSEHOLD_INVITE = 'HOUSEHOLD_INVITE', ACCOUNT_SECURITY = 'ACCOUNT_SECURITY' }
export enum NotificationChannelEnum { PUSH = 'PUSH', EMAIL = 'EMAIL' }
export enum UserDevicePlatformEnum { IOS = 'IOS', ANDROID = 'ANDROID', WEB = 'WEB' }
registerEnumType(NotificationKindEnum, { name: 'NotificationType' });
registerEnumType(NotificationChannelEnum, { name: 'NotificationChannel' });
registerEnumType(UserDevicePlatformEnum, { name: 'UserDevicePlatform' });

@ObjectType()
export class NotificationItemType {
  @Field() title!: string;
  @Field() body!: string;
  @Field(() => String, {nullable:true}) recipeId?: string;
  @Field(() => String, {nullable:true}) period?: string;
  @Field(() => String, {nullable:true}) portions?: string;
  @Field() id!: string;
  @Field(() => String, { nullable: true }) sourceId!: string | null;
  @Field(() => Boolean, { nullable: true }) estimated!: boolean | null;
  @Field() householdId!: string;
  @Field(() => NotificationKindEnum) type!: NotificationKindEnum;
  @Field(() => String, { nullable: true }) foodId!: string | null;
  @Field(() => String, { nullable: true }) inventoryItemId!: string | null;
  @Field(() => Date) createdAt!: Date;
  @Field(() => Date, { nullable: true }) readAt!: Date | null;
}

@ObjectType()
export class NotificationPageInfoType {
  @Field() hasNextPage!: boolean;
  @Field(() => String, { nullable: true }) endCursor!: string | null;
}
@ObjectType()
export class NotificationConnectionType {
  @Field(() => [NotificationItemType]) nodes!: NotificationItemType[];
  @Field(() => NotificationPageInfoType) pageInfo!: NotificationPageInfoType;
}
@ObjectType()
export class UserDeviceType {
  @Field() id!: string;
  @Field(() => UserDevicePlatformEnum) platform!: UserDevicePlatformEnum;
  @Field(() => String, { nullable: true }) appVersion!: string | null;
  @Field(() => Date) lastSeenAt!: Date;
  @Field(() => Date, { nullable: true }) revokedAt!: Date | null;
}
@ObjectType()
export class NotificationPreferenceType {
  @Field(() => NotificationKindEnum) type!: NotificationKindEnum;
  @Field(() => NotificationChannelEnum) channel!: NotificationChannelEnum;
  @Field() isEnabled!: boolean;
  @Field(() => String, { nullable: true }) quietHoursStart!: string | null;
  @Field(() => String, { nullable: true }) quietHoursEnd!: string | null;
  @Field(() => Date, { nullable: true }) updatedAt!: Date | null;
}
@ObjectType()
export class NotificationReceivedType {
  @Field() notificationId!: string;
  @Field() householdId!: string;
}
@ObjectType()
export class NotificationBadgeType {
  @Field(() => Int) unreadCount!: number;
}

@InputType("ReminderSettingsInput")
@ObjectType()
export class ReminderSettings {
  @IsString() @Field(() => String) zone!: string;
  @IsBoolean() @Field(() => Boolean) expiry!: boolean;
  @IsBoolean() @Field(() => Boolean) household!: boolean;
  @IsInt() @Field(() => Int, {defaultValue:0}) lowGrams!: number;
  @IsInt() @Field(() => Int, {defaultValue:0}) lowMl!: number;
  @IsInt() @Field(() => Int) lowPieces!: number;
  @IsBoolean() @Field(() => Boolean) meals!: boolean;
  @IsString() @Field(() => String) breakfast!: string;
  @IsString() @Field(() => String) lunch!: string;
  @IsString() @Field(() => String) dinner!: string;
  @IsString() @Field(() => String) snack!: string;
  @IsString() @Field(() => String) other!: string;
  @IsBoolean() @Field(() => Boolean) water!: boolean;
  @IsString() @Field(() => String) waterStart!: string;
  @IsString() @Field(() => String) waterEnd!: string;
  @IsInt() @Field(() => Int) intervalMinutes!: number;
  @IsBoolean() @Field(() => Boolean) shopping!: boolean;
  @IsString() @Field(() => String) shoppingTime!: string;
  @IsString() @Field(() => String) quietStart!: string;
  @IsString() @Field(() => String) quietEnd!: string;
}

@ObjectType()
export class KitchenAlert {
  @Field() itemId!: string;
  @Field() name!: string;
  @Field() kind!: string;
  @Field(() => Boolean, {nullable:true}) estimated!: boolean | null;
}
