// ============================================================
// @ottabase/email: build the mailer a stream's mail goes through
// ============================================================
// `pickEmailProvider` (./streams) decides; this builds what it decided on. One function, so the
// app, the auth package's sign-in links and anything else that mails read the same env the same
// way. An app wraps it for its own policy (otta-web holds mail to strangers on a public demo).
// ============================================================

import { createCloudflareMailer, type CloudflareEmailBinding } from './providers/cloudflare';
import { createDevEmailTrapMailer, createKvEmailTrapStore, type KVLike } from './providers/dev-trap';
import { createResendMailer } from './providers/resend';
import { createSESMailer } from './providers/ses';
import {
    emailFrom,
    pickEmailProvider,
    type EmailEnv,
    type EmailProvider,
    type EmailStream,
    type PickEmailProviderOptions,
} from './streams';
import type { Mailer } from './types';

export interface ResolvedMailer {
    /** Null when the stream has no provider; `error` says why. */
    mailer: Mailer | null;
    /** The stream's sender: `EMAIL_FROM`, or `EMAIL_BULK_FROM` for bulk mail when set. Providers have no default sender: pass it on every send. */
    from: string;
    provider: EmailProvider | null;
    stream: EmailStream;
    error?: string;
}

/** The dev trap keeps this many messages unless `DEV_EMAIL_TRAP_MAX_EMAILS` says otherwise. */
export const DEV_EMAIL_TRAP_DEFAULT_MAX = 50;

/** The dev trap's store for this env: where captured mail is written and the admin reads it from. */
export function devEmailTrapStore(env: EmailEnv) {
    const max = Math.floor(Number(env.DEV_EMAIL_TRAP_MAX_EMAILS));
    return createKvEmailTrapStore(env.OBCF_KV as KVLike, {
        maxEntries: Number.isFinite(max) && max > 0 ? max : DEV_EMAIL_TRAP_DEFAULT_MAX,
    });
}

async function build(env: EmailEnv, provider: EmailProvider): Promise<Mailer> {
    switch (provider) {
        case 'dev-trap':
            return createDevEmailTrapMailer({ store: devEmailTrapStore(env) });
        case 'cloudflare':
            return createCloudflareMailer({ binding: env.OBCF_EMAIL as CloudflareEmailBinding });
        case 'nodemailer': {
            // Imported on use: Nodemailer is Node-only and heavy, and a Worker that mails through
            // an HTTP provider should never load it.
            const { createNodemailerMailer } = await import('./providers/nodemailer');
            return createNodemailerMailer({ server: env.EMAIL_SERVER! });
        }
        case 'ses':
            return createSESMailer({
                accessKeyId: env.AWS_ACCESS_KEY_ID!,
                secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
                region: env.AWS_REGION || 'us-east-1',
            });
        case 'resend':
            return createResendMailer({ apiKey: env.EMAIL_RESEND_API_KEY! });
    }
}

/**
 * The mailer for a stream (default `transactional`), built per call from env.
 *
 * ```ts
 * const { mailer, from, error } = await resolveMailer(env);                     // a receipt, a sign-in link
 * const bulk = await resolveMailer(env, { stream: 'bulk' });                    // a newsletter issue
 * ```
 *
 * The bulk stream never returns Cloudflare Email Service, which carries transactional mail only.
 */
export async function resolveMailer(env: EmailEnv, options: PickEmailProviderOptions = {}): Promise<ResolvedMailer> {
    const pick = pickEmailProvider(env, options);
    const from = emailFrom(env, pick.stream) ?? 'noreply@example.com';
    if (!pick.provider) return { mailer: null, from, provider: null, stream: pick.stream, error: pick.error };
    return { mailer: await build(env, pick.provider), from, provider: pick.provider, stream: pick.stream };
}
