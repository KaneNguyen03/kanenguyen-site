import type { ProviderEvent } from '../types';

/** Every event Cloudflare Email Service publishes about a message it sent starts with this. */
export const CLOUDFLARE_EMAIL_EVENT_PREFIX = 'cf.email.sending.message.';

interface CloudflareEmailEvent {
    type?: unknown;
    payload?: {
        messageId?: unknown;
        recipient?: unknown;
        bounce?: { type?: unknown };
    };
}

/**
 * Cloudflare Email Service has no webhook: it publishes delivery events to a Queue through an
 * event subscription (source `email.sending`, one subscription per sending domain), and the
 * Worker consuming that queue receives each as a message body shaped
 * `{ type: 'cf.email.sending.message.<event>', source, payload: { messageId, recipient, ... }, metadata }`.
 *
 * Whether a body is one of those events is `isCloudflareEmailEvent`; this normalises it. Only a
 * `bounced` event that says `bounce.type: 'hard'` is a hard bounce: `bounced` also fires when
 * retries of a temporary failure run out, and a full mailbox must not suppress an address for
 * good. `deferred`, `failed` and `rejected` come back as `other`, for a host that logs them.
 */
export function parseCloudflareEmailEvent(body: unknown): ProviderEvent | null {
    if (!isCloudflareEmailEvent(body)) return null;
    const event = body as CloudflareEmailEvent & { type: string };
    const recipient = event.payload?.recipient;
    const messageId = event.payload?.messageId;
    const base = {
        provider: 'cloudflare' as const,
        raw: event.type,
        addresses: typeof recipient === 'string' && recipient ? [recipient.toLowerCase()] : [],
        messageId: typeof messageId === 'string' ? messageId : null,
    };
    switch (event.type.slice(CLOUDFLARE_EMAIL_EVENT_PREFIX.length)) {
        case 'bounced':
            return { ...base, type: 'bounce', bounce: event.payload?.bounce?.type === 'hard' ? 'hard' : 'soft' };
        case 'complained':
            return { ...base, type: 'complaint' };
        case 'delivered':
            return { ...base, type: 'delivered' };
        default:
            return { ...base, type: 'other' };
    }
}

/** Whether a queue message body is a Cloudflare Email Service event, so a consumer can tell it from its own jobs. */
export function isCloudflareEmailEvent(body: unknown): boolean {
    const type = (body as CloudflareEmailEvent | null)?.type;
    return typeof type === 'string' && type.startsWith(CLOUDFLARE_EMAIL_EVENT_PREFIX);
}
