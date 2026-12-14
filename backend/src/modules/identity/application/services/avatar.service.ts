import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { OBJECT_STORAGE, type ObjectStorage } from '@/platform/storage/object-storage.port.js';
import type { RequestContext } from '@/platform/tenancy/request-context.js';
import { DomainError } from '@/shared/domain-error.js';
import { AppConfigService } from '@/platform/config/app-config.service.js';

export const AVATAR_LIMIT = 6 * 1024 * 1024;
const MAX_OUTPUT = 256 * 1024;
type Ticket = { owner: string; session: string; type: string; size: number; expires: number; state: 'new'|'processing'|'ready'; bytes?: Buffer };
const key = (owner: string) => 'private/avatars/' + owner + '/profile.jpg';

@Injectable()
export class AvatarService {
  // Single API process. A restart invalidates pending uploads, never the saved avatar.
  private readonly pending = new Map<string, Ticket>();
  private readonly logger = new Logger(AvatarService.name);
  constructor(@Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage, private readonly config: AppConfigService) {}

  private invalidate(owner: string) {
    for (const [id, ticket] of this.pending) if (ticket.owner === owner || ticket.expires <= Date.now()) this.pending.delete(id);
  }

  request(ctx: RequestContext, type: string, size: number) {
    if (!ctx.sessionId || !['image/jpeg','image/png','image/webp'].includes(type) || !this.config.allowedImageMime.includes(type) ||
        !Number.isInteger(size) || size < 1 || size > Math.min(AVATAR_LIMIT, this.config.env.IMAGE_MAX_BYTES)) {
      throw new DomainError('INVALID_IMAGE', 'Select a JPEG, PNG or WebP up to 6 MB.');
    }
    this.invalidate(ctx.userId);
    if (this.pending.size >= 128) throw new DomainError('TOO_MANY_REQUESTS', 'Try again later.', 429);
    const token = randomBytes(32).toString('hex');
    const ttl = Math.min(this.config.env.IMAGE_PRESIGN_TTL_SEC, 180) * 1000;
    this.pending.set(token,{owner:ctx.userId, session:ctx.sessionId, type, size, expires:Date.now()+ttl, state:'new'});
    setTimeout(() => this.pending.delete(token),ttl).unref();
    // The bearer capability may PUT once. Only the issuing session can publish it.
    return {storageKey:token, uploadUrl:'/account/avatar', contentType:type};
  }

  async receive(token: string, type: string, body: Buffer) {
    const ticket=this.pending.get(token);
    if (!ticket || ticket.expires <= Date.now() || ticket.state !== 'new') return false;
    ticket.state='processing';
    try {
      if (!Buffer.isBuffer(body) || body.length !== ticket.size || type !== ticket.type) throw Error();
      const decoder=sharp(body,{limitInputPixels: 24_000_000, failOn:'warning'});
      const meta=await decoder.metadata();
      if ('image/'+meta.format !== type || (meta.pages ?? 1)>1) throw Error();
      // Decode and re-encode the actual pixels. Never publish client bytes or EXIF.
      const bytes=await decoder.rotate().resize(320,320,{fit:'cover'}).jpeg({quality:85}).toBuffer();
      if (bytes.length > MAX_OUTPUT || this.pending.get(token) !== ticket || ticket.expires <= Date.now()) throw Error();
      ticket.bytes=bytes;
      ticket.state='ready';
      return true;
    } catch {
      this.pending.delete(token);
      return false;
    }
  }

  async confirm(ctx: RequestContext, token: string) {
    const ticket=this.pending.get(token);
    if (!ticket || ticket.owner!==ctx.userId || ticket.session!==ctx.sessionId || ticket.expires<=Date.now() ||
        ticket.state!=='ready' || !ticket.bytes) throw new DomainError('IMAGE_NOT_FOUND','Choose the picture again.',404);
    this.pending.delete(token);
    // A single atomic PUT replaces the previous private object only on success.
    await this.storage.put(key(ctx.userId), ticket.bytes, 'image/jpeg');
  }

  async remove(owner: string) {
    this.invalidate(owner);
    await this.storage.delete(key(owner));
    return true;
  }

  async read(owner: string) {
    const path=key(owner);
    const head=await this.storage.head(path);
    if (!head || head.contentType!=='image/jpeg' || head.contentLength<1 || head.contentLength>MAX_OUTPUT) return null;
    const data=await this.storage.readFirstBytes(path,MAX_OUTPUT);
    return 'data:image/jpeg;base64,' + Buffer.from(data).toString('base64');
  }

  async display(owner: string) {
    try { return await this.read(owner); }
    catch { this.logger.warn('Avatar storage unavailable'); return null; }
  }
}
