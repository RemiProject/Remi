import { NotificationService } from './notification.service.js';
import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { PrismaService } from '@/platform/db/prisma.service.js';
import { EmailDeliveryChannel, NotificationProviderUnavailableError, PushDeliveryChannel, UnregisteredPushTokenError, type NotificationDeliveryInput } from './delivery-channel.js';

@Injectable()
export class NotificationDeliveryWorker implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(NotificationDeliveryWorker.name);
  private timer?: NodeJS.Timeout;
  private nextSweep = 0;
  private stopping = false;
  private running: Promise<void> = Promise.resolve();

  constructor(private readonly prisma: PrismaService, private readonly email: EmailDeliveryChannel, private readonly push: PushDeliveryChannel, private readonly config: AppConfigService, private readonly notices: NotificationService) {}

  onApplicationBootstrap(): void { if (this.config.runsBackgroundJobs) this.schedule(); }
  async onApplicationShutdown(): Promise<void> {
    this.stopping = true;
    if (this.timer) clearTimeout(this.timer);
    await this.running;
  }

  private schedule(): void {
    if (this.stopping) return;
    this.timer = setTimeout(() => {
      this.running = this.tick().then(() => undefined).catch(() => this.logger.error('Notification delivery pass failed')).finally(() => this.schedule());
    }, 3000);
  }

  async tick(): Promise<number> {
    if (Date.now() >= this.nextSweep) {
      await this.prisma.$queryRaw`SELECT notification_expiry_generate(250)`;
      this.nextSweep = Date.now()+30000;
    }
    const rows = await this.prisma.$queryRaw<NotificationDeliveryInput[]>`SELECT * FROM notification_delivery_claim(20)`;
    for (const row of rows) {
      if (this.stopping) break;
      await this.deliver(row);
    }
    return rows.length;
  }

  private async deliver(row: NotificationDeliveryInput): Promise<void> {
    const finish = (code:string, permanent=true) => this.prisma.$executeRaw`SELECT notification_finish(${row.id}::uuid,${row.attempts}::int,${code},${permanent})`;
    try {
      const [allowed]=await this.prisma.$queryRaw<{ok:boolean}[]>`SELECT notification_allowed(${row.id}::uuid,${row.attempts}::int,${row.email}) AS ok`;
      if (!allowed?.ok) return;
      if (row.channel === 'PUSH') {
        const [current] = await this.notices.previews(row.userId, row.householdId, [row.notificationId]);
        if (!current) {
          await finish('stale_source');
          return;
        }
        row.preview = current;
        const [check] = await this.prisma.$queryRaw<{ok:boolean}[]>`SELECT push_claim_current(
          ${row.id}::uuid, ${row.deviceId}::uuid, ${row.userId}::uuid, ${row.pushToken}, ${row.attempts}::integer) AS ok`;
        if (!check?.ok) {
          await finish('stale_device');
          return;
        }
      }
      await (row.channel === 'EMAIL' ? this.email : this.push).send(row);
      await finish('accepted');
    } catch (error) {
      if (error instanceof UnregisteredPushTokenError && row.deviceId) {
        await finish('token_unregistered');
        return;
      }
      const code = error instanceof NotificationProviderUnavailableError ? error.code : 'provider_error';
      await finish(code, /not_configured|rejected_request|auth_failed/.test(code));
      this.logger.warn(`Delivery ${row.id} (${row.channel}) attempt ${row.attempts} failed: ${code}`);
    }
  }

}
