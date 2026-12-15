import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/client.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(private readonly config: AppConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.env.DATABASE_URL,
        max: config.env.DB_POOL_MAX,
        statement_timeout: config.env.DB_STATEMENT_TIMEOUT_MS,
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();

    if (this.config.env.NODE_ENV === 'production') {
      const [role] = await this.$queryRaw<Array<{ name: string; superuser: boolean; bypassRls: boolean; privileged: boolean }>>`
        SELECT current_user AS name, r.rolsuper AS superuser, r.rolbypassrls AS "bypassRls",
          (login.rolsuper OR login.rolbypassrls OR login.rolcreaterole OR login.rolcreatedb OR login.rolreplication
           OR r.rolcreaterole OR r.rolcreatedb OR r.rolreplication
           OR EXISTS (SELECT FROM pg_tables WHERE schemaname='public' AND tableowner IN (current_user,session_user))) AS privileged
        FROM pg_roles r JOIN pg_roles login ON login.rolname=session_user WHERE r.rolname = current_user`;
      if (role.superuser || role.bypassRls || role.privileged) {
        await this.$disconnect();
        throw new Error(`Unsafe PostgreSQL runtime role "${role.name}": production DATABASE_URL must not use an owner or privileged login or role.`);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
