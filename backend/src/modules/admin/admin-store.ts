import { Injectable, ServiceUnavailableException, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { PrismaService } from '@/platform/db/prisma.service.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import type { Tx } from '@/platform/db/tx-context.js';
import type { AdminRequest } from './admin-session.guard.js';
import { ADMIN_SESSION_COOKIE, ADMIN_CSRF_HEADER } from './admin.constants.js';
import { parseCookieHeader } from './admin.tokens.js';

@Injectable()
export class AdminStore implements OnModuleInit, OnModuleDestroy {
  private client?: PrismaService;
  constructor(private readonly config: AppConfigService) {}

  async onModuleInit() {
    const url = this.config.env.ADMIN_DATABASE_URL;
    // A customer-only deployment must never silently borrow the normal app pool.
    if (!url) return;
    const config = Object.create(this.config, {
      env: { value: { ...this.config.env, DATABASE_URL: url } },
    }) as AppConfigService;
    const client = new PrismaService(config);
    await client.onModuleInit();
    const [role] = await client.$queryRaw<{ safe: boolean }[]>`
      SELECT current_user='remi_support_api'
        AND NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication)
        AND NOT pg_has_role(session_user, 'kitchen_runtime', 'MEMBER') AS safe
      FROM pg_roles WHERE rolname=session_user`;
    if (!role?.safe) {
      await client.$disconnect();
      throw new Error('Admin connection must use a dedicated login and the remi_support_api role');
    }
    this.client = client;
  }

  get db() {
    if (!this.client) throw new ServiceUnavailableException('Administrative access is not configured');
    return this.client;
  }
  get runner() { return new TransactionRunner(this.db); }
  async onModuleDestroy() { await this.client?.$disconnect(); }

  async support<T>(req: AdminRequest, fn: (tx: Tx) => Promise<T>) {
    const token = parseCookieHeader(req.headers.cookie)[ADMIN_SESSION_COOKIE];
    const csrf = req.get(ADMIN_CSRF_HEADER) ?? '';
    return this.runner.run(async tx => {
      // The RLS predicates independently verify both opaque proofs against the active session.
      await tx.$executeRaw`SELECT set_config('remi.admin_token', ${token}, true),
        set_config('remi.admin_csrf', ${csrf}, true)`;
      return fn(tx);
    });
  }
}
