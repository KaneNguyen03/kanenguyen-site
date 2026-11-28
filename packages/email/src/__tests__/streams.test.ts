import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveMailer } from '../resolve';
import {
    emailFrom,
    EMAIL_PROVIDERS,
    isDevEmailTrapConfigured,
    isProviderConfigured,
    pickEmailProvider,
    type EmailEnv,
    type EmailProvider,
} from '../streams';

const kv = { get: async () => null, put: async () => {}, delete: async () => {}, list: async () => ({ keys: [] }) };

/** What it takes to configure each provider, so every combination can be built. */
const CONFIG: Record<EmailProvider, EmailEnv> = {
    'dev-trap': { DEV_EMAIL_TRAP_ENABLED: 'true', OBCF_KV: kv },
    cloudflare: { OBCF_EMAIL: { send: async () => ({ messageId: 'cf' }) } },
    nodemailer: { EMAIL_SERVER: 'smtp://localhost:2525' },
    ses: { AWS_ACCESS_KEY_ID: 'id', AWS_SECRET_ACCESS_KEY: 'secret' },
    resend: { EMAIL_RESEND_API_KEY: 're_123' },
};
const PROVIDERS = Object.keys(CONFIG) as EmailProvider[];
const envOf = (...providers: EmailProvider[]): EmailEnv => Object.assign({}, ...providers.map((p) => CONFIG[p]));

/** Every subset of the providers: 32 environments. */
const COMBINATIONS = Array.from({ length: 2 ** PROVIDERS.length }, (_, mask) =>
    PROVIDERS.filter((_, index) => mask & (1 << index)),
);

describe('the bulk stream never reaches a transactional-only provider', () => {
    it('declares Cloudflare transactional only, and every other provider for both streams', () => {
        expect(EMAIL_PROVIDERS.cloudflare.streams).toEqual(['transactional']);
        for (const provider of PROVIDERS.filter((p) => p !== 'cloudflare')) {
            expect(EMAIL_PROVIDERS[provider].streams).toEqual(['transactional', 'bulk']);
        }
    });

    it.each(COMBINATIONS.map((set) => [set.join('+') || 'nothing', set] as const))(
        'with %s configured',
        (_label, configured) => {
            const env = envOf(...configured);
            // By default, named in env, or named for the call: bulk is never Cloudflare.
            const picks = [
                pickEmailProvider(env, { stream: 'bulk' }),
                pickEmailProvider({ ...env, EMAIL_BULK_PROVIDER: 'cloudflare' }, { stream: 'bulk' }),
                pickEmailProvider(env, { stream: 'bulk', provider: 'cloudflare' }),
            ];
            for (const pick of picks) expect(pick.provider).not.toBe('cloudflare');
            // What it does pick is configured and allowed to carry bulk mail.
            const [auto] = picks;
            if (auto!.provider) {
                expect(configured).toContain(auto!.provider);
                expect(EMAIL_PROVIDERS[auto!.provider].streams).toContain('bulk');
            } else {
                expect(configured.filter((p) => p !== 'cloudflare')).toEqual([]);
            }
        },
    );

    it('says why, naming what to set up instead', () => {
        const pick = pickEmailProvider(envOf('cloudflare'), { stream: 'bulk' });
        expect(pick).toMatchObject({ stream: 'bulk', provider: null });
        expect(pick.error).toMatch(/No bulk mail provider/);
        expect(pick.error).toMatch(/transactional mail only/);
    });
});

describe('pickEmailProvider', () => {
    it('defaults to the transactional stream', () => {
        expect(pickEmailProvider(envOf('resend'))).toEqual({ stream: 'transactional', provider: 'resend' });
    });

    it('prefers Cloudflare for transactional mail and the first bulk provider for bulk', () => {
        const env = envOf('cloudflare', 'ses', 'resend');
        expect(pickEmailProvider(env).provider).toBe('cloudflare');
        expect(pickEmailProvider(env, { stream: 'bulk' }).provider).toBe('ses');
    });

    it('orders the rest SES, Resend, SMTP: SMTP needs Node, so a Worker never picks it over an edge provider', () => {
        expect(pickEmailProvider(envOf('nodemailer', 'ses', 'resend')).provider).toBe('ses');
        expect(pickEmailProvider(envOf('nodemailer', 'resend')).provider).toBe('resend');
        expect(pickEmailProvider(envOf('nodemailer')).provider).toBe('nodemailer');
    });

    it('lets env name each stream its own provider', () => {
        const env = { ...envOf('ses', 'resend'), EMAIL_PROVIDER: 'resend', EMAIL_BULK_PROVIDER: ' SES ' };
        expect(pickEmailProvider(env).provider).toBe('resend');
        expect(pickEmailProvider(env, { stream: 'bulk' }).provider).toBe('ses');
        expect(pickEmailProvider({ ...env, EMAIL_PROVIDER: 'auto' }).provider).toBe('ses');
    });

    it('never swaps a provider named in env for another', () => {
        const unset = pickEmailProvider({ ...envOf('resend'), EMAIL_PROVIDER: 'ses' });
        expect(unset.provider).toBeNull();
        expect(unset.error).toMatch(/EMAIL_PROVIDER is "ses".*AWS_ACCESS_KEY_ID/);

        const misspelt = pickEmailProvider({ ...envOf('resend'), EMAIL_BULK_PROVIDER: 'pigeon' }, { stream: 'bulk' });
        expect(misspelt.provider).toBeNull();
        expect(misspelt.error).toMatch(/not a mail provider/);

        const transactionalOnly = pickEmailProvider(
            { ...envOf('cloudflare', 'resend'), EMAIL_BULK_PROVIDER: 'cloudflare' },
            { stream: 'bulk' },
        );
        expect(transactionalOnly.provider).toBeNull();
        expect(transactionalOnly.error).toMatch(/EMAIL_BULK_PROVIDER is "cloudflare".*cannot send bulk mail/);
    });

    it('never swaps a provider named for the call either', () => {
        const pick = pickEmailProvider(envOf('resend'), { provider: 'ses' });
        expect(pick.provider).toBeNull();
        expect(pick.error).toMatch(/AWS SES is not configured/);
        // An unchecked name from plain JS is refused with a reason, not a crash.
        const unknown = pickEmailProvider(envOf('resend'), { provider: 'pigeon' as EmailProvider });
        expect(unknown).toMatchObject({ provider: null, error: expect.stringMatching(/not a mail provider/) });
    });

    it('lets the dev trap win over the env picks, on both streams, so a laptop mails nobody', () => {
        const env = {
            ...envOf('dev-trap', 'cloudflare', 'resend'),
            EMAIL_PROVIDER: 'resend',
            EMAIL_BULK_PROVIDER: 'resend',
        };
        expect(pickEmailProvider(env).provider).toBe('dev-trap');
        expect(pickEmailProvider(env, { stream: 'bulk' }).provider).toBe('dev-trap');
        // A provider named for the call (the admin's test send) still goes where it was told.
        expect(pickEmailProvider(env, { provider: 'resend' }).provider).toBe('resend');
    });

    it('names the missing setup when nothing is configured', () => {
        const pick = pickEmailProvider({});
        expect(pick.provider).toBeNull();
        expect(pick.error).toMatch(/OBCF_EMAIL/);
    });
});

describe('provider detection', () => {
    it('needs both the flag and KV for the dev trap', () => {
        expect(isDevEmailTrapConfigured({ DEV_EMAIL_TRAP_ENABLED: 'true' })).toBe(false);
        expect(isDevEmailTrapConfigured({ DEV_EMAIL_TRAP_ENABLED: 'no', OBCF_KV: kv })).toBe(false);
        expect(isDevEmailTrapConfigured({ DEV_EMAIL_TRAP_ENABLED: true, OBCF_KV: kv })).toBe(true);
    });

    it('needs both SES credentials', () => {
        expect(isProviderConfigured({ AWS_ACCESS_KEY_ID: 'id' }, 'ses')).toBe(false);
        expect(isProviderConfigured(envOf('ses'), 'ses')).toBe(true);
    });
});

describe('resolveMailer', () => {
    it('stays off the package root, which browser code imports: it reaches the Node-only SMTP provider', async () => {
        const root = await import('../index');
        expect('resolveMailer' in root).toBe(false);
        expect('pickEmailProvider' in root).toBe(true);
        // Not exported is not enough: an import of `./resolve` alone would pull it into the bundle.
        const source = readFileSync(new URL('../index.ts', import.meta.url), 'utf8');
        expect(source).not.toMatch(/from '\.\/(resolve|providers\/nodemailer)'/);
    });

    it('builds the picked provider and passes the sender', async () => {
        const resolved = await resolveMailer({ ...envOf('cloudflare', 'resend'), EMAIL_FROM: 'hi@example.com' });
        expect(resolved).toMatchObject({ provider: 'cloudflare', stream: 'transactional', from: 'hi@example.com' });
        expect(resolved.mailer?.provider).toBe('cloudflare');

        const bulk = await resolveMailer(envOf('cloudflare', 'resend'), { stream: 'bulk' });
        expect(bulk.mailer?.provider).toBe('resend');
    });

    it('sends bulk mail from EMAIL_BULK_FROM when it is set, and everything else from EMAIL_FROM', async () => {
        const env = {
            ...envOf('cloudflare', 'ses'),
            EMAIL_FROM: 'noreply@example.com',
            EMAIL_BULK_FROM: ' news@mail.example.com ',
        };
        expect((await resolveMailer(env)).from).toBe('noreply@example.com');
        expect((await resolveMailer(env, { stream: 'bulk' })).from).toBe('news@mail.example.com');
        expect(emailFrom({ EMAIL_FROM: 'noreply@example.com' }, 'bulk')).toBe('noreply@example.com');
        expect(emailFrom({ EMAIL_BULK_FROM: 'news@mail.example.com' })).toBeNull();
    });

    it('answers no mailer and the reason when the stream has no provider', async () => {
        const bulk = await resolveMailer(envOf('cloudflare'), { stream: 'bulk' });
        expect(bulk).toMatchObject({ mailer: null, provider: null, stream: 'bulk', from: 'noreply@example.com' });
        expect(bulk.error).toMatch(/No bulk mail provider/);
    });

    it('builds every provider it can pick', async () => {
        for (const provider of PROVIDERS) {
            const resolved = await resolveMailer(envOf(provider), { provider });
            expect(resolved.provider).toBe(provider);
            expect(resolved.mailer).not.toBeNull();
        }
    });
});
