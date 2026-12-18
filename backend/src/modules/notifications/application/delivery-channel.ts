import { preview } from './preview.js';
import type { NotificationKind } from './notification.factory.js';
import { Injectable } from '@nestjs/common';
import { createSign } from 'node:crypto';
import { connect } from 'node:http2';
import { AppConfigService } from '@/platform/config/app-config.service.js';
import { MailService } from '@/platform/mail/mail.service.js';

export interface NotificationDeliveryInput {
  id: string; notificationId: string; userId: string; deviceId: string | null; channel: 'PUSH' | 'EMAIL';
  pushToken: string | null; email: string; language: string; notificationType: NotificationKind;
  preview?: {detailed?:boolean; text:ReturnType<typeof preview>};
  foodId: string | null; inventoryItemId: string | null; householdId: string; attempts: number;
}

export interface DeliveryChannel {
  readonly channel: 'PUSH' | 'EMAIL';
  send(delivery: NotificationDeliveryInput): Promise<void>;
}

export class NotificationProviderUnavailableError extends Error {
  constructor(readonly code: string) { super(code); }
}
export class UnregisteredPushTokenError extends Error {}

export function androidChannel(kind:string) {
  if (kind==='ACCOUNT_SECURITY') return 'account';
  if (['MEAL_REMINDER','HYDRATION_REMINDER'].includes(kind)) return 'reminders';
  if (['HOUSEHOLD_INVITE','SHOPPING_REMINDER','MEMBER_CHANGED','PURCHASE_RECEIVED'].includes(kind)) return 'household';
  return 'kitchen';
}

function alertText(delivery: NotificationDeliveryInput) {
  return delivery.preview?.text ?? preview({id:delivery.notificationId,kind:delivery.notificationType,language:delivery.language});
}

@Injectable()
export class EmailDeliveryChannel implements DeliveryChannel {
  readonly channel = 'EMAIL' as const;
  constructor(private readonly mail: MailService) {}
  async send(delivery: NotificationDeliveryInput): Promise<void> {
    if (!this.mail.isConfigured) throw new NotificationProviderUnavailableError('smtp_not_configured');
    const message = alertText(delivery);
    await this.mail.send({ to: delivery.email, template: 'notification', lang: delivery.language === 'ar' ? 'ar' : 'en', vars: { message: message.title+' — '+message.body } });
  }
}

@Injectable()
export class PushDeliveryChannel implements DeliveryChannel {
  readonly channel = 'PUSH' as const;
  private accessToken?: { value: string; expiresAt: number };

  constructor(private readonly config: AppConfigService) {}

  async send(delivery: NotificationDeliveryInput): Promise<void> {
    if (delivery.pushToken && isApnsToken(delivery.pushToken)) return this.sendApns(delivery, delivery.pushToken);
    const { FCM_PROJECT_ID: projectId, FCM_CLIENT_EMAIL: clientEmail, FCM_PRIVATE_KEY: privateKey, FCM_TOKEN_URI: tokenUri } = this.config.env;
    if (!delivery.pushToken) throw new UnregisteredPushTokenError();
    if (!projectId || !clientEmail || !privateKey) throw new NotificationProviderUnavailableError('push_provider_not_configured');

    const token = await this.getAccessToken(clientEmail, privateKey, tokenUri);
    const message = alertText(delivery);
    const response = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ message: {
        token: delivery.pushToken,
        notification: message,
        // Every push here is a visible alert. Preserve zero retention for private details.
        android: { priority: 'HIGH', ttl: delivery.preview?.detailed ? '0s' : '300s', notification: { channel_id: androidChannel(delivery.notificationType), tag: delivery.notificationId, visibility: 'PRIVATE' } },
        data: { notificationId: delivery.notificationId },
      } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return;
    const body = await response.text();
    if (response.status === 404 && body.includes('UNREGISTERED')) throw new UnregisteredPushTokenError();
    throw new NotificationProviderUnavailableError(response.status === 429 || response.status >= 500 ? 'fcm_temporarily_unavailable' : 'fcm_rejected_request');
  }

  private apnsJwt?: { value: string; issuedAt: number };

  /** iOS: APNs over HTTP/2 with a provider JWT (ES256), reused for 50 minutes as Apple asks. */
  private async sendApns(delivery: NotificationDeliveryInput, token: string): Promise<void> {
    const { APNS_KEY_ID: keyId, APNS_TEAM_ID: teamId, APNS_PRIVATE_KEY: privateKey, APNS_TOPIC: topic, APNS_SANDBOX: sandbox } = this.config.env;
    if (!keyId || !teamId || !privateKey) throw new NotificationProviderUnavailableError('apns_not_configured');
    const now = Math.floor(Date.now() / 1000);
    if (!this.apnsJwt || now - this.apnsJwt.issuedAt > 3000) {
      const unsigned = `${encodeBase64Url(JSON.stringify({ alg: 'ES256', kid: keyId }))}.${encodeBase64Url(JSON.stringify({ iss: teamId, iat: now }))}`;
      const signature = createSign('SHA256').update(unsigned).sign({ key: privateKey.replace(/\\n/g, '\n'), dsaEncoding: 'ieee-p1363' }).toString('base64url');
      this.apnsJwt = { value: `${unsigned}.${signature}`, issuedAt: now };
    }
    const message = alertText(delivery);
    const payload = JSON.stringify({
      aps: { alert: message, sound: 'default' },
      notificationId: delivery.notificationId,
    });
    // shortcut: one HTTP/2 connection per message; keep a pooled session once volume reaches many pushes a second.
    const { status, body } = await new Promise<{ status: number; body: string }>((resolve, reject) => {
      const session = connect(sandbox ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com');
      session.on('error', () => reject(new NotificationProviderUnavailableError('apns_temporarily_unavailable')));
      const request = session.request({ ':method': 'POST', ':path': `/3/device/${token}`, authorization: `bearer ${this.apnsJwt!.value}`,
        'apns-topic': topic, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': '0', 'content-type': 'application/json' });
      let status = 0, body = '';
      request.setTimeout(10_000, () => { request.close(); session.close(); reject(new NotificationProviderUnavailableError('apns_temporarily_unavailable')); });
      request.on('response', (headers) => { status = Number(headers[':status']); });
      request.setEncoding('utf8').on('data', (chunk: string) => { body += chunk; });
      request.on('end', () => { session.close(); resolve({ status, body }); });
      request.end(payload);
    });
    if (status === 200) return;
    if (status === 410 || /BadDeviceToken|Unregistered|DeviceTokenNotForTopic/.test(body)) throw new UnregisteredPushTokenError();
    if (status === 403 && body.includes('ExpiredProviderToken')) this.apnsJwt = undefined;
    throw new NotificationProviderUnavailableError(status === 429 || status >= 500 ? 'apns_temporarily_unavailable' : 'apns_rejected_request');
  }

  private async getAccessToken(clientEmail: string, privateKey: string, tokenUri: string): Promise<string> {
    if (this.accessToken && this.accessToken.expiresAt > Date.now() + 60_000) return this.accessToken.value;
    const now = Math.floor(Date.now() / 1000);
    const header = encodeBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = encodeBase64Url(JSON.stringify({ iss: clientEmail, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: tokenUri, iat: now, exp: now + 3600 }));
    const unsigned = `${header}.${claims}`;
    const signer = createSign('RSA-SHA256');
    signer.update(unsigned);
    const assertion = `${unsigned}.${signer.sign(privateKey.replace(/\\n/g, '\n')).toString('base64url')}`;
    const response = await fetch(tokenUri, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new NotificationProviderUnavailableError('fcm_auth_failed');
    const result = await response.json() as { access_token?: string; expires_in?: number };
    if (!result.access_token) throw new NotificationProviderUnavailableError('fcm_auth_failed');
    this.accessToken = { value: result.access_token, expiresAt: Date.now() + (result.expires_in ?? 3600) * 1000 };
    return result.access_token;
  }
}

/** APNs device tokens are 32 bytes written as 64 hex characters; FCM registration tokens are longer and not hex. */
export const isApnsToken = (token: string) => /^[0-9a-f]{64}$/i.test(token);

function encodeBase64Url(value: string): string { return Buffer.from(value).toString('base64url'); }
