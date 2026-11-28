// Cloudflare Email Service has no bounce webhook: its events arrive on the app queue, in the same
// batches as the app's jobs. The wrapper must record them as a provider webhook would, hand every
// job on untouched, and never lose an event it could not record.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const bus = vi.hoisted(() => ({ emit: vi.fn(async () => undefined) }));

vi.mock('../events', () => ({ events: bus }));
vi.mock('../config.loader', () => ({ getOttabaseConfig: () => ({ appId: 'app' }) }));
vi.mock('../../worker/lib/db-utils', () => ({ ensureDbConnection: vi.fn() }));
// The app's list is the `email_suppressions` table; an in-memory one stands in for it here.
vi.mock('@ottabase/postmaster', async (original) => {
    const actual = await original<typeof import('@ottabase/postmaster')>();
    return { ...actual, createSuppressions: () => actual.createSuppressions(actual.createMemorySuppressionStore()) };
});

import { suppressions, withProviderEvents } from '../packages/postmaster';

const env = {} as CloudflareEnv;

const event = (name: string, recipient: string, payload: Record<string, unknown> = {}) => ({
    type: `cf.email.sending.message.${name}`,
    source: { type: 'email.sending', zoneId: 'z', domain: 'acme.test' },
    payload: { eventId: 'e', messageId: 'm', sender: 'noreply@acme.test', recipient, terminal: true, ...payload },
    metadata: {
        accountId: 'a',
        eventSubscriptionId: 's',
        eventSchemaVersion: 1,
        eventTimestamp: '2026-11-28T00:00:00Z',
    },
});

function batchOf(bodies: unknown[]) {
    const messages = bodies.map((body, index) => ({
        id: `m${index}`,
        timestamp: new Date(0),
        attempts: 1,
        body,
        ack: vi.fn(),
        retry: vi.fn(),
    }));
    const batch = { queue: 'ottabase-queue', metadata: {}, messages, ackAll: vi.fn(), retryAll: vi.fn() };
    return { messages, batch: batch as unknown as MessageBatch<unknown> };
}

beforeEach(() => {
    bus.emit.mockReset();
    bus.emit.mockResolvedValue(undefined);
});

describe('withProviderEvents', () => {
    it('records Cloudflare events and hands only the jobs on', async () => {
        const jobs = vi.fn(async (_batch: MessageBatch<unknown>) => undefined);
        const job = { type: 'send-email', payload: { to: 'x@y.test' } };
        const { batch, messages } = batchOf([
            event('bounced', 'Gone@X.test', { bounce: { type: 'hard' } }),
            job,
            event('bounced', 'full@x.test', { bounce: { type: 'soft' } }),
            event('complained', 'cross@x.test'),
        ]);

        await withProviderEvents(jobs)(batch, env);

        // The job handler saw the job and nothing else; the events were acknowledged here.
        expect(jobs).toHaveBeenCalledOnce();
        expect(jobs.mock.calls[0]![0].messages.map((message) => message.body)).toEqual([job]);
        expect(messages.map((message) => message.ack.mock.calls.length)).toEqual([1, 0, 1, 1]);
        // A hard bounce and a complaint stop every list; a soft bounce does not.
        expect(await suppressions.isSuppressed('app', 'gone@x.test', 'newsletter')).toBe(true);
        expect(await suppressions.isSuppressed('app', 'cross@x.test', 'newsletter')).toBe(true);
        expect(await suppressions.isSuppressed('app', 'full@x.test', 'newsletter')).toBe(false);
        // Each goes on the bus as `email.provider`, the event a Resend or SES webhook emits.
        expect(bus.emit).toHaveBeenCalledTimes(3);
        expect(bus.emit).toHaveBeenCalledWith(
            env,
            'email.provider',
            expect.objectContaining({ provider: 'cloudflare', type: 'complaint' }),
        );
    });

    it('passes a batch with no events through as it came, and calls nothing for a batch of only events', async () => {
        const jobs = vi.fn(async (_batch: MessageBatch<unknown>) => undefined);
        const plain = batchOf([{ type: 'send-email', payload: {} }]);
        await withProviderEvents(jobs)(plain.batch, env);
        expect(jobs).toHaveBeenCalledWith(plain.batch, env);

        jobs.mockClear();
        await withProviderEvents(jobs)(batchOf([event('delivered', 'ok@x.test')]).batch, env);
        expect(jobs).not.toHaveBeenCalled();
    });

    it('retries an event it could not record instead of dropping it', async () => {
        bus.emit.mockRejectedValueOnce(new Error('bus down'));
        const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { batch, messages } = batchOf([event('delivered', 'ok@x.test')]);

        await withProviderEvents(async () => undefined)(batch, env);

        expect(messages[0]!.retry).toHaveBeenCalledOnce();
        expect(messages[0]!.ack).not.toHaveBeenCalled();
        errors.mockRestore();
    });
});
