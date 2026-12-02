import { Injectable, Logger } from '@nestjs/common';
import { AdminRepository, type AuditWrite } from './admin.repository.js';

/** Keys that must never be written to an audit summary, whatever the caller passes. */
const FORBIDDEN_KEY = /pass(word)?|secret|token|hash|csrf|cookie|authorization|otp|totp|mfa.?code|email|phone/i;
const MAX_STRING = 200;

/** Drops sensitive keys and truncates long strings so summaries stay safe by construction. */
export function sanitizeAuditSummary(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (FORBIDDEN_KEY.test(key)) continue;
    if (typeof value === 'string') out[key] = value.slice(0, MAX_STRING);
    else if (typeof value === 'number' || typeof value === 'boolean' || value === null) out[key] = value;
    else if (Array.isArray(value)) out[key] = value.filter((v) => typeof v === 'string').map((v) => (v as string).slice(0, MAX_STRING)).slice(0, 50);
  }
  return out;
}

/**
 * Append-only administrative audit writer. Failures to write an audit row are logged and surfaced
 * to the caller (never silently dropped for state-changing actions).
 */
@Injectable()
export class AdminAuditService {
  private readonly logger = new Logger('AdminAudit');

  constructor(private readonly repo: AdminRepository) {}

  async record(entry: Omit<AuditWrite, 'summary'> & { summary?: Record<string, unknown> }): Promise<void> {
    const write: AuditWrite = { ...entry, summary: sanitizeAuditSummary(entry.summary ?? {}) };
    try {
      await this.repo.insertAudit(write);
    } catch (err) {
      this.logger.error({ action: entry.action, outcome: entry.outcome }, `audit write failed: ${(err as Error).name}`);
      throw err;
    }
  }
}
