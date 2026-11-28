// ============================================================
// @ottabase/email: Cloudflare Email Service (transactional mail only)
// ============================================================
// Sends through a Worker's `send_email` binding: no API key, no third party, mail signed for a
// domain onboarded under Email Sending in the Cloudflare dashboard.
//
// Cloudflare accepts transactional mail only, so this mailer is never used for the bulk stream
// (see `../streams`). Do not hand it a campaign or a newsletter.
//
// What differs from the HTTP providers, and how it is handled here:
//   - Headers are an allowlist and a single header Cloudflare controls fails the whole send.
//     `Message-ID`, `Date` and the other platform-controlled ones are dropped (Cloudflare writes
//     its own Message-ID); `Reply-To` moves to the `replyTo` field, which is where it must go.
//     Anything else is passed on, so a header Cloudflare does not allow is a visible refusal.
//   - There are no tags: `tags` is ignored.
//   - A refusal is thrown with a `code` (E_SENDER_DOMAIN_NOT_AVAILABLE, E_RECIPIENT_SUPPRESSED,
//     E_DAILY_LIMIT_EXCEEDED, ...). It is reported as `{ success: false, error }` like every
//     other provider's, with the code first.
// ============================================================

import type { EmailAddress, Mailer, SendEmailInput, SendEmailResult } from '../types';

/** An address as the binding takes it: a plain string, or an object with BOTH fields. */
type CloudflareAddress = string | { email: string; name: string };

/** The message the `send_email` binding takes. */
export interface CloudflareEmailMessage {
    from: CloudflareAddress;
    to: CloudflareAddress | CloudflareAddress[];
    subject: string;
    html?: string;
    text?: string;
    cc?: CloudflareAddress | CloudflareAddress[];
    bcc?: CloudflareAddress | CloudflareAddress[];
    replyTo?: CloudflareAddress;
    headers?: Record<string, string>;
}

/** The slice of the `send_email` binding this mailer uses. */
export interface CloudflareEmailBinding {
    send(message: CloudflareEmailMessage): Promise<{ messageId?: string } | void>;
}

export interface CloudflareMailerOptions {
    /** The Worker's `send_email` binding (`env.OBCF_EMAIL`). */
    binding: CloudflareEmailBinding;
}

/** Headers Cloudflare writes itself. Sending one is `E_HEADER_NOT_ALLOWED` for the whole message. */
const PLATFORM_HEADERS = new Set([
    'date',
    'message-id',
    'mime-version',
    'content-type',
    'content-transfer-encoding',
    'dkim-signature',
    'return-path',
    'received',
    'feedback-id',
    'tls-required',
    'tls-report-domain',
    'tls-report-submitter',
    'cfbl-address',
    'cfbl-feedback-id',
]);
/** Headers that are fields of the message, not entries of `headers` (`E_HEADER_USE_API_FIELD`). */
const FIELD_HEADERS = new Set(['from', 'to', 'cc', 'bcc', 'subject', 'reply-to']);

/** A name with no line break or control character, or nothing. */
const cleanName = (name: string | undefined) => name?.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() ?? '';

/** `Name <email>`, as `EMAIL_FROM` is often written, with or without quotes round the name. */
const NAMED = /^\s*"?([^"<>]*?)"?\s*<([^<>\s]+@[^<>\s]+)>\s*$/;

/**
 * The object form needs a name: `{ email }` alone throws a TypeError, so a nameless address goes
 * as a bare mailbox string. A `Name <email>` string is split into the object form, since the
 * binding's string form is documented only for a plain mailbox.
 */
function toAddress(address: EmailAddress): CloudflareAddress {
    if (typeof address === 'string') {
        const named = NAMED.exec(address);
        if (!named) return address.replace(/[\r\n]+/g, ' ').trim();
        const name = cleanName(named[1]);
        return name ? { email: named[2]!, name } : named[2]!;
    }
    const name = cleanName(address.name);
    return name ? { email: address.email, name } : address.email;
}

function toAddressList(address: EmailAddress | EmailAddress[] | undefined): CloudflareAddress[] | undefined {
    if (!address) return undefined;
    const list = (Array.isArray(address) ? address : [address]).map(toAddress);
    return list.length ? list : undefined;
}

export function createCloudflareMailer(options: CloudflareMailerOptions): Mailer {
    const provider = 'cloudflare';

    return {
        provider,
        async send(input: SendEmailInput): Promise<SendEmailResult> {
            try {
                const headers: Record<string, string> = {};
                const seen = new Set<string>();
                let replyTo = input.replyTo ? toAddress(input.replyTo) : undefined;
                for (const [name, value] of Object.entries(input.headers ?? {})) {
                    const key = name.toLowerCase();
                    // A caller that set Reply-To as a header meant the field; the field wins when both are given.
                    if (key === 'reply-to') replyTo ??= toAddress(value);
                    if (PLATFORM_HEADERS.has(key) || FIELD_HEADERS.has(key) || key.startsWith('arc-')) continue;
                    // A name may appear once, in any case: a second spelling would fail the whole send.
                    if (seen.has(key)) continue;
                    seen.add(key);
                    headers[name] = value;
                }
                const cc = toAddressList(input.cc);
                const bcc = toAddressList(input.bcc);
                const result = await options.binding.send({
                    from: toAddress(input.from),
                    to: toAddressList(input.to) ?? [],
                    subject: input.subject,
                    html: input.html,
                    ...(input.text ? { text: input.text } : {}),
                    ...(cc ? { cc } : {}),
                    ...(bcc ? { bcc } : {}),
                    ...(replyTo ? { replyTo } : {}),
                    ...(Object.keys(headers).length ? { headers } : {}),
                });
                return { provider, success: true, id: result?.messageId, raw: result };
            } catch (error) {
                const code = (error as { code?: unknown } | null)?.code;
                const message = error instanceof Error ? error.message : 'Unknown error';
                return { provider, success: false, error: typeof code === 'string' ? `${code}: ${message}` : message };
            }
        },
    };
}
