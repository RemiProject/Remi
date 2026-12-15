import { z } from 'zod';

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');
const optionalString = z.string().optional().transform((v) => (v === '' ? undefined : v));

function secureUrl(value: string, originOnly = false): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash &&
      !url.search && !url.hostname.includes('*') && (!originOnly || value === url.origin);
  } catch { return false; }
}

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    LOG_LEVEL: z.string().default('info'),
    APP_BASE_URL: z.string().default('http://localhost:3000'),
    WEB_BASE_URL: z.string().default('http://localhost:5173'),
    CORS_ORIGINS: z.string().default('http://localhost:5173'),

    DATABASE_URL: z.string().min(1),
    ADMIN_DATABASE_URL: optionalString,
    ADMIN_SESSION_TTL_MIN: z.coerce.number().int().min(5).max(720).default(480),
    ADMIN_SESSION_IDLE_MIN: z.coerce.number().int().min(1).max(30).default(30),
    DATABASE_URL_MIGRATOR: optionalString,
    DATABASE_URL_TEST: optionalString,
    PROFILE_NOTES_KEYRING: optionalString,
    FRESHNESS_MIN_CONFIDENCE: z.coerce.number().min(0).max(1).default(0.6),
    EMBEDDING_API_URL: optionalString,
    EMBEDDING_API_KEY: optionalString,
    EMBEDDING_MODEL: optionalString,
    EMBEDDING_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
    EMBEDDING_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1500),
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    DB_STATEMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL_MIN: z.coerce.number().int().positive().default(15),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    EMAIL_VERIFY_TTL_HOURS: z.coerce.number().int().positive().default(24),
    EMAIL_VERIFICATION_CODE_SECRET: optionalString.refine(value => value === undefined || (
      /^[A-Za-z0-9_-]+$/.test(value) && Buffer.from(value, 'base64url').length >= 32 &&
      Buffer.from(value, 'base64url').toString('base64url') === value
    ), { message: 'Must be canonical base64url encoding of at least 32 random bytes' }),
    PASSWORD_RESET_TTL_MIN: z.coerce.number().int().positive().default(30),
    INVITATION_TTL_DAYS: z.coerce.number().int().positive().default(7),
    EMAIL_VERIFICATION_REQUIRED: bool.default(false),

    ENABLE_OUTBOX_POLLER: bool.default(true),
    // false on API replicas when a separate `worker` process (dist/worker.js) runs the outbox, jobs and workers
    RUN_BACKGROUND_JOBS: bool.default(true),
    // write schema.graphql to the working dir on boot (dev codegen); unset = on outside production
    GRAPHQL_EMIT_SCHEMA: bool.optional(),
    OUTBOX_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(2000),
    OUTBOX_BATCH_SIZE: z.coerce.number().int().positive().default(10),
    OUTBOX_MAX_ATTEMPTS: z.coerce.number().int().positive().default(8),

    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().min(1),
    S3_ENDPOINT: optionalString,
    S3_PUBLIC_ENDPOINT: optionalString,
    S3_FORCE_PATH_STYLE: bool.default(false),
    S3_ACCESS_KEY_ID: optionalString,
    S3_SECRET_ACCESS_KEY: optionalString,
    S3_AUTO_CREATE_BUCKET: bool.default(false),
    IMAGE_MAX_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
    IMAGE_PRESIGN_TTL_SEC: z.coerce.number().int().positive().default(300),
    IMAGE_ALLOWED_MIME: z.string().default('image/jpeg,image/png,image/webp,image/heic'),

    MAIL_FROM: optionalString,
    SMTP_HOST: optionalString,
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_SECURE: bool.default(false),
    SMTP_USER: optionalString,
    SMTP_PASS: optionalString,
    MAIL_TEMPLATES_DIR: optionalString,

    FCM_PROJECT_ID: optionalString,
    FCM_CLIENT_EMAIL: optionalString,
    FCM_PRIVATE_KEY: optionalString,
    FCM_TOKEN_URI: z.string().url().default('https://oauth2.googleapis.com/token'),
    // iOS devices: Apple Push Notification service with a token-based (.p8) key.
    APNS_KEY_ID: optionalString,
    APNS_TEAM_ID: optionalString,
    APNS_PRIVATE_KEY: optionalString,
    APNS_TOPIC: z.string().default('com.remi.cookbook.independent'),
    APNS_SANDBOX: bool.default(false),

    GRAPHQL_DEPTH_LIMIT: z.coerce.number().int().positive().default(7),
    GRAPHQL_COMPLEXITY_LIMIT: z.coerce.number().int().positive().default(2000),
    GRAPHQL_INTROSPECTION: bool.default(false),
    METRICS_ENABLED: bool.default(false),
    METRICS_TOKEN: optionalString,
    THROTTLE_TTL_SEC: z.coerce.number().int().positive().default(60),
    THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),
    THROTTLE_AUTH_LIMIT: z.coerce.number().int().positive().default(10),
    THROTTLE_UPLOAD_LIMIT: z.coerce.number().int().positive().default(20),
  })
  .refine((e) => !e.SMTP_HOST || !!e.MAIL_FROM, { message: 'MAIL_FROM is required when SMTP_HOST is set', path: ['MAIL_FROM'] })
  .superRefine((e, ctx) => {
    if (e.NODE_ENV !== 'production') return;
    const reject = (key: string, message: string) => ctx.addIssue({ code: 'custom', path: [key], message });
    for (const key of ['APP_BASE_URL','WEB_BASE_URL','S3_PUBLIC_ENDPOINT','S3_ENDPOINT','EMBEDDING_API_URL','FCM_TOKEN_URI'] as const) {
      const value = e[key];
      if (value && !secureUrl(value)) reject(key, 'Use an HTTPS URL without credentials or query parameters');
    }
    if (!e.CORS_ORIGINS.split(',').every(value => secureUrl(value.trim(), true))) {
      reject('CORS_ORIGINS', 'List explicit HTTPS origins');
    }
    if (e.JWT_ACCESS_SECRET === e.JWT_REFRESH_SECRET) reject('JWT_REFRESH_SECRET', 'Use distinct signing secrets');
    if (!e.EMAIL_VERIFICATION_REQUIRED) reject('EMAIL_VERIFICATION_REQUIRED', 'Require verified email');
    if (e.ADMIN_DATABASE_URL && [e.DATABASE_URL, e.DATABASE_URL_MIGRATOR].includes(e.ADMIN_DATABASE_URL)) {
      reject('ADMIN_DATABASE_URL', 'Use separate staff credentials');
    }
  })
  .refine((e) => e.NODE_ENV !== 'production' || !!e.EMAIL_VERIFICATION_CODE_SECRET, {
    message: 'Email verification code secret is required in production', path: ['EMAIL_VERIFICATION_CODE_SECRET'],
  })
  .refine((e) => [e.FCM_PROJECT_ID, e.FCM_CLIENT_EMAIL, e.FCM_PRIVATE_KEY].every((v) => !v) || [e.FCM_PROJECT_ID, e.FCM_CLIENT_EMAIL, e.FCM_PRIVATE_KEY].every(Boolean), {
    message: 'FCM_PROJECT_ID, FCM_CLIENT_EMAIL, and FCM_PRIVATE_KEY must be configured together', path: ['FCM_PROJECT_ID'],
  })
  .refine((e) => [e.APNS_KEY_ID, e.APNS_TEAM_ID, e.APNS_PRIVATE_KEY].every((v) => !v) || [e.APNS_KEY_ID, e.APNS_TEAM_ID, e.APNS_PRIVATE_KEY].every(Boolean), {
    message: 'APNS_KEY_ID, APNS_TEAM_ID, and APNS_PRIVATE_KEY must be configured together', path: ['APNS_KEY_ID'],
  })
  .refine((e) => !e.METRICS_ENABLED || (e.METRICS_TOKEN?.length ?? 0) >= 32, {
    message: 'METRICS_TOKEN must contain at least 32 characters when METRICS_ENABLED is true', path: ['METRICS_TOKEN'],
  })
  .refine((e) => e.NODE_ENV !== 'production' || (!!e.DATABASE_URL_MIGRATOR && e.DATABASE_URL_MIGRATOR !== e.DATABASE_URL), {
    message: 'Production requires a separate DATABASE_URL_MIGRATOR; it must not match the runtime DATABASE_URL', path: ['DATABASE_URL_MIGRATOR'],
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(raw: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}
