import { Inject, Injectable } from '@nestjs/common';
import { OutboxHandler, type OutboxHandlerPort, type OutboxMessage } from '@/platform/outbox/outbox-handler.decorator.js';
import { OBJECT_STORAGE, type ObjectStorage } from '@/platform/storage/object-storage.port.js';

export const PRIVATE_CLEANUP = 'identity.private_cleanup';

@Injectable()
@OutboxHandler(PRIVATE_CLEANUP)
export class PrivateCleanup implements OutboxHandlerPort<{key: string}> {
  constructor(@Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage) {}

  async handle({ payload }: OutboxMessage<{key: string}>) {
    const key = payload.key;
    if (typeof key !== 'string' || !/^(?:private\/avatars\/[a-f0-9-]{36}\/profile\.jpg|(?:users\/[a-f0-9-]{36}\/avatar|households\/[a-f0-9-]{36}\/images)\/[a-f0-9-]{36})$/i.test(key)) {
      throw new Error('Unexpected private object namespace');
    }
    // S3 DELETE is idempotent. Do not log SDK errors containing private object keys.
    try { await this.storage.delete(key); }
    catch { throw new Error('Private storage cleanup unavailable'); }
  }
}
