import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver, Subscription } from '@nestjs/graphql';
import { SkipThrottle } from '@nestjs/throttler';
import { Ctx } from '@/platform/tenancy/ctx.decorator.js';
import { GqlAuthGuard } from '@/platform/tenancy/gql-auth.guard.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { NotificationEvents, type NotificationEvent } from '@/modules/notifications/application/notification-events.js';
import { NotificationService } from '@/modules/notifications/application/notification.service.js';
import { KitchenAlert, ReminderSettings, NotificationChannelEnum, NotificationConnectionType, NotificationKindEnum, NotificationPreferenceType, NotificationReceivedType, NotificationItemType, UserDevicePlatformEnum, UserDeviceType, NotificationBadgeType } from './notification.types.js';

@Resolver()
@UseGuards(GqlAuthGuard)
export class NotificationResolver {
  constructor(private readonly service: NotificationService, private readonly events: NotificationEvents) {}

  @Query(() => [KitchenAlert])
  kitchenAlerts(@Ctx() ctx: RequestContext, @Args('householdId') householdId: string) {
    return this.service.kitchenAlerts(ctx.userId, householdId);
  }

  @Query(() => Boolean)
  detailedNotificationPreviews(@Ctx() ctx: RequestContext) { return this.service.detailed(ctx.userId); }

  @Mutation(() => Boolean)
  setDetailedNotificationPreviews(@Ctx() ctx: RequestContext, @Args('enabled') enabled: boolean) {
    return this.service.setDetailed(ctx.userId, enabled);
  }

  @Mutation(() => String)
  setNotificationLanguage(@Ctx() ctx: RequestContext, @Args('language') language: string) {
    return this.service.setLanguage(ctx.userId, language);
  }

  @Query(() => ReminderSettings)
  reminderSettings(@Ctx() ctx: RequestContext) { return this.service.settings(ctx.userId); }

  @Mutation(() => ReminderSettings)
  saveReminderSettings(@Ctx() ctx: RequestContext, @Args('input') input: ReminderSettings) {
    return this.service.saveSettings(ctx.userId,input);
  }

  @Query(() => NotificationItemType,{nullable:true})
  notificationById(@Ctx() ctx: RequestContext,@Args('id') id:string) { return this.service.find(ctx.userId,id,ctx.sessionId); }

  @Mutation(() => Int)
  markAllNotificationsRead(@Ctx() ctx: RequestContext) { return this.service.markAll(ctx.userId); }

  @Query(() => NotificationConnectionType)
  notifications(@Ctx() ctx: RequestContext, @Args('first', { type: () => Int, defaultValue: 20 }) first: number, @Args('after', { type: () => String, nullable: true }) after?: string) {
    return this.service.visible(ctx.userId, first, after);
  }

  @Query(() => NotificationBadgeType)
  async notificationBadge(@Ctx() ctx: RequestContext) {
    const page = await this.service.unreadCount(ctx.userId);
    return { unreadCount: page };
  }

  @Query(() => [UserDeviceType])
  myDevices(@Ctx() ctx: RequestContext) { return this.service.devices(ctx.userId); }

  @Query(() => [NotificationPreferenceType])
  notificationPreferences(@Ctx() ctx: RequestContext) { return this.service.preferences(ctx.userId); }

  @Mutation(() => NotificationItemType)
  markNotificationRead(@Ctx() ctx: RequestContext, @Args('id') id: string) { return this.service.markRead(ctx.userId, id); }

  @Mutation(() => UserDeviceType)
  registerDevice(@Ctx() ctx: RequestContext, @Args('platform', { type: () => UserDevicePlatformEnum }) platform: UserDevicePlatformEnum,
    @Args('pushToken') pushToken: string, @Args('appVersion', { type: () => String, nullable: true }) appVersion?: string) {
    return this.service.registerDevice(ctx.userId, platform, pushToken, appVersion, ctx.sessionId);
  }

  @Mutation(() => Boolean)
  revokeDevice(@Ctx() ctx: RequestContext, @Args('id') id: string) { return this.service.revokeDevice(ctx.userId, id); }

  @Mutation(() => NotificationPreferenceType)
  updateNotificationPreference(@Ctx() ctx: RequestContext,
    @Args('type', { type: () => NotificationKindEnum }) type: NotificationKindEnum,
    @Args('channel', { type: () => NotificationChannelEnum }) channel: NotificationChannelEnum,
    @Args('isEnabled') isEnabled: boolean,
    @Args('quietHoursStart', { type: () => String, nullable: true }) quietHoursStart?: string,
    @Args('quietHoursEnd', { type: () => String, nullable: true }) quietHoursEnd?: string) {
    return this.service.updatePreference(ctx.userId, type, channel, isEnabled, quietHoursStart, quietHoursEnd);
  }

  @SkipThrottle()
  @Subscription(() => NotificationReceivedType, {
    name: 'notificationReceived',
    resolve: (event: NotificationEvent) => ({ notificationId: event.notificationId, householdId: event.householdId }),
  })
  async *notificationReceived(@Ctx() ctx: RequestContext) {
    for await (const event of this.events.subscribe(ctx.userId)) {
      const item=await this.service.find(ctx.userId,event.notificationId,ctx.sessionId);
      if (item) yield { ...event, householdId:item.householdId };
    }
  }
}
