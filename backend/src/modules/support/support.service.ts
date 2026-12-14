import { Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { randomBytes } from 'node:crypto';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import type { Tx } from '@/platform/db/tx-context.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { DomainError } from '@/shared/domain-error.js';
import { newId } from '@/shared/ids.js';
import type { SubmitSupportRequestInput, SupportMessage, SupportRequest } from './support.types.js';

type Ticket = Omit<SupportRequest, 'messages'>;
type Stored = Ticket & { diagnostics: string | null; reproductionSteps: string | null };
type Reply = SupportMessage & { requestId: string };

function conflict(): never {
  throw new DomainError('IDEMPOTENCY_KEY_REUSED', 'This identifier was already used for another submission.', 409);
}

@Injectable()
export class SupportService {
  constructor(private readonly transactions: TransactionRunner) {}

  private async threads(tx: Tx, tickets: Ticket[]): Promise<SupportRequest[]> {
    if (!tickets.length) return [];
    const messages = await tx.$queryRaw<Reply[]>`
      SELECT m.id, m."requestId", m.body, m."authorUserId" <> t."userId" AS "fromSupport", m."createdAt"
      FROM "SupportMessage" m JOIN "SupportRequest" t ON t.id=m."requestId"
      WHERE NOT m.internal AND m."requestId" = ANY(${tickets.map(t => t.id)}::uuid[]) ORDER BY m."createdAt", m.id`;
    return tickets.map(ticket => ({ ...ticket, messages: messages.filter(m => m.requestId === ticket.id) }));
  }

  list({ userId, householdId }: RequestContext, offset: number) {
    if (offset < 0) throw new DomainError('BAD_REQUEST', 'Invalid support history offset.');
    return this.transactions.run(async tx => {
      const rows = await tx.$queryRaw<Ticket[]>`
        SELECT id, reference, kind, NULLIF(category, '') AS category, subject, message, status, "createdAt", "attachmentImageId"
        FROM "SupportRequest" WHERE "userId"=${userId}::uuid AND "householdId"=${householdId}::uuid
          AND reference IS NOT NULL ORDER BY "createdAt" DESC, id DESC LIMIT 25 OFFSET ${offset}`;
      return this.threads(tx, rows);
    }, { userId, householdId, readOnly: true });
  }

  submit({ userId, householdId }: RequestContext, input: SubmitSupportRequestInput) {
    const subject = input.subject.trim(), message = input.message.trim();
    const steps = input.reproductionSteps?.trim() || null, diagnostics = input.diagnostics?.trim() || null;
    const image = input.attachmentImageId?.toLowerCase() ?? null;
    if (!subject || !message || (input.kind !== 'IDEA' && !input.category) ||
        (input.kind !== 'PROBLEM' && (steps || diagnostics))) {
      throw new DomainError('BAD_REQUEST', 'Check the category, subject and details.');
    }
    return this.transactions.run(async tx => {
      if (image) {
        const [attachment] = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM "Image" WHERE id=${image}::uuid AND "uploadedByUserId"=${userId}::uuid
            AND "householdId"=${householdId}::uuid AND type::text='SUPPORT'`;
        if (!attachment) throw new DomainError('IMAGE_NOT_FOUND', 'Choose a support attachment again.', 404);
      }
      const reference = 'RM-' + randomBytes(8).toString('hex').toUpperCase();
      await tx.$executeRaw`
        INSERT INTO "SupportRequest"
          (id, "userId", "householdId", reference, kind, category, subject, message, "reproductionSteps", diagnostics, "attachmentImageId")
        VALUES (${input.id}::uuid, ${userId}::uuid, ${householdId}::uuid, ${reference}, ${input.kind}, ${input.category ?? ''},
          ${subject}, ${message}, ${steps ?? ''}, ${diagnostics ?? ''}, ${image}::uuid)
        ON CONFLICT (id) DO NOTHING`;
      const [row] = await tx.$queryRaw<Stored[]>`
        SELECT id, reference, kind, NULLIF(category, '') AS category, subject, message, status, "createdAt", "attachmentImageId",
          NULLIF(diagnostics,'') AS diagnostics, NULLIF("reproductionSteps",'') AS "reproductionSteps" FROM "SupportRequest" WHERE id=${input.id}::uuid AND "userId"=${userId}::uuid
          AND "householdId"=${householdId}::uuid AND reference IS NOT NULL`;
      if (!row || row.subject !== subject || row.message !== message || row.kind !== input.kind ||
          row.category !== (input.category ?? null) || row.diagnostics !== diagnostics ||
          row.reproductionSteps !== steps || row.attachmentImageId !== image) conflict();
      return (await this.threads(tx, [row]))[0];
    }, { userId, householdId });
  }

  reply({ userId, householdId }: RequestContext, requestId: string, text: string, messageId?: string) {
    const body = text.trim(), id = messageId ?? newId();
    if (!isUUID(requestId) || !isUUID(id) || !body || text.length > 5000) {
      throw new DomainError('BAD_REQUEST', 'Check the request and reply.');
    }
    return this.transactions.run(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${requestId.toLowerCase()}))`;
      const [ticket] = await tx.$queryRaw<{ status: string }[]>`
        SELECT status FROM "SupportRequest" WHERE id=${requestId}::uuid AND "userId"=${userId}::uuid
          AND "householdId"=${householdId}::uuid AND reference IS NOT NULL`;
      if (!ticket) throw new DomainError('NOT_FOUND', 'Request not found.', 404);
      const [prior] = await tx.$queryRaw<Reply[]>`SELECT id,"requestId",body,false AS "fromSupport","createdAt" FROM "SupportMessage" WHERE id=${id}::uuid AND "requestId"=${requestId}::uuid AND "authorUserId"=${userId}::uuid AND NOT internal`;
      if (prior) {
        if (prior.requestId !== requestId.toLowerCase() || prior.body !== body || prior.fromSupport) conflict();
        return prior;
      }
      if (['RESOLVED', 'CLOSED'].includes(ticket.status)) {
        throw new DomainError('SUPPORT_CLOSED', 'This request is closed.', 409);
      }
      const [reply] = await tx.$queryRaw<Reply[]>`
        INSERT INTO "SupportMessage" (id, "requestId", "authorUserId", body) VALUES (${id}::uuid, ${requestId}::uuid, ${userId}::uuid, ${body})
        ON CONFLICT (id) DO NOTHING RETURNING id, "requestId", body, false AS "fromSupport", "createdAt"`;
      if (!reply) conflict();
      if (ticket.status === 'AWAITING_USER') {
        await tx.$executeRaw`UPDATE "SupportRequest" SET status='IN_REVIEW' WHERE id=${requestId}::uuid AND status='AWAITING_USER' AND "userId"=${userId}::uuid AND "householdId"=${householdId}::uuid`;
      }
      return reply;
    }, { userId, householdId });
  }
}
