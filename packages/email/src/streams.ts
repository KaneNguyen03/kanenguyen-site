// ============================================================
// @ottabase/email/streams: which provider carries which mail
// ============================================================
// Mail leaves an app on one of two streams:
//
//   transactional  one message to one person because of something they did or must know:
//                  a sign-in link, a password reset, an invite, a receipt, a ticket reply,
//                  a double opt-in confirmation.
//   bulk           one message to many people, or mail sent on a schedule to win attention:
//                  a campaign, a newsletter issue, a lifecycle sequence, a status page post
//                  to its subscribers.
//
// The split exists because providers differ in what they accept. Cloudflare Email Service
// carries transactional mail only; SES, Resend and SMTP carry both. Sending a newsletter
// through a transactional-only provider risks the account every sign-in link depends on, so
// the bulk stream never resolves to one: not by default, not when asked for by name.
//
// This module is the one place that rule lives. It only reads plain values off the env, so it
// is safe in a browser bundle (the login page asks it whether a magic link can be offered).
// Building the mailer itself is `resolveMailer` in `./resolve`.
// ============================================================

export type EmailStream = 'transactional' | 'bulk';

export type EmailProvider = 'dev-trap' | 'cloudflare' | 'nodemailer' | 'ses' | 'resend';

/** The env a provider is read from. Every app's `CloudflareEnv` satisfies it. */
export interface EmailEnv {
    /** The `send_email` binding of Cloudflare Email Service. Its presence is what turns the provider on. */
    OBCF_EMAIL?: unknown;
    /** The KV namespace the dev trap stores captured mail in. */
    OBCF_KV?: unknown;
    DEV_EMAIL_TRAP_ENABLED?: string | boolean;
    DEV_EMAIL_TRAP_MAX_EMAILS?: string;
    /** An SMTP connection string, for the Nodemailer provider. */
    EMAIL_SERVER?: string;
    AWS_ACCESS_KEY_ID?: string;
    AWS_SECRET_ACCESS_KEY?: string;
    AWS_REGION?: string;
    EMAIL_RESEND_API_KEY?: string;
    /** The address mail is sent from. */
    EMAIL_FROM?: string;
    /** The address bulk mail is sent from, when it differs (a subdomain the bulk provider has verified). Unset: `EMAIL_FROM`. */
    EMAIL_BULK_FROM?: string;
    /** Names the transactional provider when several are configured. Unset: the first configured one, in order. */
    EMAIL_PROVIDER?: string;
    /** Names the bulk provider when several are configured. Unset: the first configured one that carries bulk mail. */
    EMAIL_BULK_PROVIDER?: string;
}

export interface EmailProviderInfo {
    label: string;
    /** The streams the provider's own terms allow. */
    streams: readonly EmailStream[];
    /** What must be set for it to be configured, as a person reads it. */
    requires: string;
}

/**
 * Every provider, in the order `auto` tries them. The dev trap is first because it sends
 * nothing: a local run with a real key in `.env.local` must not mail real people. SMTP is last
 * because it needs Node (it does not run on Workers): it is only picked when no provider that
 * runs on the edge is configured.
 */
export const EMAIL_PROVIDERS: Readonly<Record<EmailProvider, EmailProviderInfo>> = {
    'dev-trap': {
        label: 'Dev trap',
        streams: ['transactional', 'bulk'],
        requires: 'DEV_EMAIL_TRAP_ENABLED and the OBCF_KV binding',
    },
    cloudflare: {
        label: 'Cloudflare Email Service',
        streams: ['transactional'],
        requires: 'the OBCF_EMAIL send_email binding',
    },
    ses: {
        label: 'AWS SES',
        streams: ['transactional', 'bulk'],
        requires: 'AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY',
    },
    resend: { label: 'Resend', streams: ['transactional', 'bulk'], requires: 'EMAIL_RESEND_API_KEY' },
    nodemailer: { label: 'SMTP', streams: ['transactional', 'bulk'], requires: 'EMAIL_SERVER' },
};

const PROVIDER_ORDER = Object.keys(EMAIL_PROVIDERS) as EmailProvider[];

export function isEmailProvider(value: unknown): value is EmailProvider {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(EMAIL_PROVIDERS, value);
}

function truthy(value: string | boolean | undefined): boolean {
    if (typeof value === 'boolean') return value;
    return typeof value === 'string' && ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

/** The local mail trap: captured in KV, shown in the admin, never delivered. */
export function isDevEmailTrapConfigured(env: EmailEnv): boolean {
    return truthy(env.DEV_EMAIL_TRAP_ENABLED) && !!env.OBCF_KV;
}

/** Whether a provider has what it needs. Says nothing about which stream may use it. */
export function isProviderConfigured(env: EmailEnv, provider: EmailProvider): boolean {
    switch (provider) {
        case 'dev-trap':
            return isDevEmailTrapConfigured(env);
        case 'cloudflare':
            return !!env.OBCF_EMAIL;
        case 'nodemailer':
            return !!env.EMAIL_SERVER;
        case 'ses':
            return !!(env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY);
        case 'resend':
            return !!env.EMAIL_RESEND_API_KEY;
    }
}

/**
 * The address a stream's mail is sent from: `EMAIL_FROM`, or `EMAIL_BULK_FROM` for bulk mail when
 * it is set. Two providers rarely have the same domain verified, and keeping bulk mail on its
 * own subdomain keeps a newsletter complaint away from the reputation sign-in links depend on.
 * Null when neither is set.
 */
export function emailFrom(env: EmailEnv, stream: EmailStream = 'transactional'): string | null {
    return (stream === 'bulk' && env.EMAIL_BULK_FROM?.trim()) || env.EMAIL_FROM?.trim() || null;
}

export interface PickEmailProviderOptions {
    /** Default `transactional`. */
    stream?: EmailStream;
    /** One provider by name, for this call only (the admin's test send). Default `auto`. */
    provider?: EmailProvider | 'auto';
}

export type EmailProviderPick = { stream: EmailStream } & (
    | { provider: EmailProvider; error?: undefined }
    | { provider: null; error: string }
);

const carries = (provider: EmailProvider, stream: EmailStream) => EMAIL_PROVIDERS[provider].streams.includes(stream);

/** Why a provider named for a stream cannot be used, or null when it can. */
function refusal(env: EmailEnv, provider: EmailProvider, stream: EmailStream): string | null {
    const info = EMAIL_PROVIDERS[provider];
    if (!carries(provider, stream)) {
        return `${info.label} carries ${info.streams.join(' and ')} mail only, so it cannot send ${stream} mail. Use SES, Resend or SMTP for ${stream} mail.`;
    }
    if (!isProviderConfigured(env, provider)) return `${info.label} is not configured: set ${info.requires}.`;
    return null;
}

/**
 * The provider a stream's mail goes through, or the reason it has none.
 *
 * In order: the provider named for this call; the dev trap when it is on (it wins over the env
 * picks, so a copied production `.env` cannot mail from a laptop); the provider the env names
 * (`EMAIL_PROVIDER` for transactional, `EMAIL_BULK_PROVIDER` for bulk); else the first
 * configured provider that carries the stream.
 *
 * A named provider is never swapped for another provider that delivers (the dev trap, which
 * delivers nothing, is the one exception). Named but unconfigured, misspelt, or not allowed on the
 * stream is an error: falling back would send mail somewhere nobody chose.
 */
export function pickEmailProvider(env: EmailEnv, options: PickEmailProviderOptions = {}): EmailProviderPick {
    const stream = options.stream ?? 'transactional';
    const named = (provider: EmailProvider): EmailProviderPick => {
        if (!isEmailProvider(provider)) {
            return {
                stream,
                provider: null,
                error: `"${String(provider)}" is not a mail provider. Use one of: ${PROVIDER_ORDER.join(', ')}.`,
            };
        }
        const error = refusal(env, provider, stream);
        return error ? { stream, provider: null, error } : { stream, provider };
    };

    if (options.provider && options.provider !== 'auto') return named(options.provider);
    if (isDevEmailTrapConfigured(env)) return { stream, provider: 'dev-trap' };

    const key = stream === 'bulk' ? 'EMAIL_BULK_PROVIDER' : 'EMAIL_PROVIDER';
    const chosen = env[key]?.trim().toLowerCase();
    if (chosen && chosen !== 'auto') {
        if (!isEmailProvider(chosen)) {
            return {
                stream,
                provider: null,
                error: `${key} is "${chosen}", which is not a mail provider. Use one of: ${PROVIDER_ORDER.join(', ')}.`,
            };
        }
        const pick = named(chosen);
        return pick.provider ? pick : { ...pick, error: `${key} is "${chosen}". ${pick.error}` };
    }

    const provider = PROVIDER_ORDER.find(
        (candidate) => carries(candidate, stream) && isProviderConfigured(env, candidate),
    );
    if (provider) return { stream, provider };
    return {
        stream,
        provider: null,
        error:
            stream === 'bulk'
                ? 'No bulk mail provider is configured. Set up SES (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY), Resend (EMAIL_RESEND_API_KEY) or SMTP (EMAIL_SERVER). Cloudflare Email Service carries transactional mail only.'
                : 'No mail provider is configured. Add the OBCF_EMAIL send_email binding (Cloudflare Email Service), or set EMAIL_RESEND_API_KEY, AWS SES credentials, or EMAIL_SERVER on a Node host.',
    };
}
