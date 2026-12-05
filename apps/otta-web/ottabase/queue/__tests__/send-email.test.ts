import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendEmailHandler, type SendEmailPayload } from '../handlers';

const mocks = vi.hoisted(() => ({
    send: vi.fn(async (_mail: { subject: string; html: string }) => ({ provider: 'fake', success: true })),
}));
vi.mock('../../../worker/lib/email-provider', () => ({
    resolveAppMailer: async () => ({ mailer: { provider: 'fake', send: mocks.send }, from: 'app@example.com' }),
}));
// The Worker bundle has one template registry. The test runner has two (source for src/, the build for
// the rest), so the app's registration is replayed into the one the handler reads.
vi.mock('../../../src/email/templates', async () => {
    const { registerEmailTemplate } = await import('@ottabase/email');
    const { minimalistTemplate } = await import('../../../src/email/templates/minimalist');
    return { registerAppEmailTemplates: () => void registerEmailTemplate(minimalistTemplate) };
});

const run = (payload: Partial<SendEmailPayload>) =>
    sendEmailHandler(
        { payload: { to: 'ana@example.com', subject: 'Hello', ...payload } } as never,
        { env: {} } as never,
    );
const html = () => mocks.send.mock.calls[0]![0].html;

describe('queued template email', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    it("sends the job's body", async () => {
        await run({ template: 'default', body: '<p>From the job</p>' });
        expect(html()).toContain('<div class="email-body"><p>From the job</p></div>');
    });

    it('writes data.body when the job has no body of its own', async () => {
        await run({ template: 'default', data: { body: '<p>From data</p>' } });
        expect(html()).toContain('<p>From data</p>');
    });

    it('uses the default template for a name nobody registered', async () => {
        await run({ template: 'welcome', body: '<p>Still sent</p>' });
        expect(html()).toContain('<p>Still sent</p>');
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Unknown template "welcome"'));
    });

    it("finds the app's own templates without a request having registered them", async () => {
        await run({ template: 'minimalist', body: '<p>Ours</p>' });
        expect(html()).toContain('class="email-shell"');
        expect(console.warn).not.toHaveBeenCalled();
    });

    it('fails rather than mail nothing', async () => {
        await expect(run({})).rejects.toThrow(/nothing to send/);
        await expect(run({ template: 'default' })).rejects.toThrow(/nothing to send/);
        await expect(run({ template: 'welcome' })).rejects.toThrow(/nothing to send/);
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it('writes data.body when the job names no template', async () => {
        await run({ data: { body: '<p>No template</p>' } });
        expect(html()).toContain('<p>No template</p>');
    });

    it('sends braces in the subject and body as typed', async () => {
        const body = '<p>{{#each x}} {{secret}}</p>';
        await run({ template: 'default', subject: 'Re: {{secret}}', body, data: { secret: 'leak' } });
        expect(html()).toContain(body);
        expect(mocks.send.mock.calls[0]![0].subject).toBe('Re: {{secret}}');
    });

    it('sends a body with no template as the HTML it is', async () => {
        await run({ body: '<p>{{not a tag}}</p>' });
        expect(html()).toBe('<p>{{not a tag}}</p>');
    });
});
