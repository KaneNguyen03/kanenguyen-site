import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { createCloudflareMailer, type CloudflareEmailBinding } from '../providers/cloudflare';

describe('Cloudflare Email Service mailer', () => {
    let send: Mock<CloudflareEmailBinding['send']>;
    const mailer = () => createCloudflareMailer({ binding: { send } });

    beforeEach(() => {
        send = vi.fn<CloudflareEmailBinding['send']>().mockResolvedValue({ messageId: 'cf-1' });
    });

    it('sends through the binding and reports its message id', async () => {
        const result = await mailer().send({
            from: 'noreply@example.com',
            to: 'user@example.com',
            subject: 'Hello',
            html: '<p>Hi</p>',
            text: 'Hi',
        });

        expect(result).toMatchObject({ provider: 'cloudflare', success: true, id: 'cf-1' });
        expect(send).toHaveBeenCalledWith({
            from: 'noreply@example.com',
            to: ['user@example.com'],
            subject: 'Hello',
            html: '<p>Hi</p>',
            text: 'Hi',
        });
    });

    it('passes a named address as an object and a nameless one as a string', async () => {
        await mailer().send({
            from: { email: 'noreply@example.com', name: 'Acme\r\nBcc: evil@example.com' },
            to: [
                { email: 'a@example.com', name: 'Ada' },
                { email: 'b@example.com' },
                { email: 'c@example.com', name: ' ' },
            ],
            cc: 'cc@example.com',
            subject: 'Hello',
            html: '<p>Hi</p>',
        });

        const message = send.mock.calls[0]![0];
        // The object form needs both fields: `{ email }` alone throws inside the binding.
        expect(message.to).toEqual([{ email: 'a@example.com', name: 'Ada' }, 'b@example.com', 'c@example.com']);
        expect(message.from).toEqual({ email: 'noreply@example.com', name: 'Acme Bcc: evil@example.com' });
        expect(message.cc).toEqual(['cc@example.com']);
        expect(message).not.toHaveProperty('bcc');
    });

    it('splits a "Name <email>" string, the way EMAIL_FROM is often written, into the object form', async () => {
        const base = { to: 'user@example.com', subject: 's', html: 'h' };
        await mailer().send({ ...base, from: 'Acme Support <support@example.com>' });
        await mailer().send({ ...base, from: '"Acme, Inc." <hello@example.com>', replyTo: '<reply@example.com>' });

        expect(send.mock.calls[0]![0].from).toEqual({ email: 'support@example.com', name: 'Acme Support' });
        expect(send.mock.calls[1]![0].from).toEqual({ email: 'hello@example.com', name: 'Acme, Inc.' });
        // Brackets with no name: a bare mailbox.
        expect(send.mock.calls[1]![0].replyTo).toBe('reply@example.com');
    });

    it('drops the headers Cloudflare writes itself and keeps the rest', async () => {
        await mailer().send({
            from: 'noreply@example.com',
            to: 'user@example.com',
            subject: 'Re: ticket',
            html: '<p>Hi</p>',
            headers: {
                'Message-ID': '<ours@example.com>',
                Date: 'now',
                'ARC-Seal': 'x',
                Subject: 'ignored',
                'In-Reply-To': '<theirs@example.net>',
                References: '<theirs@example.net>',
                'List-Unsubscribe': '<https://example.com/u>',
                'X-Ottabase-Relay': 'campaigns',
            },
        });

        expect(send.mock.calls[0]![0].headers).toEqual({
            'In-Reply-To': '<theirs@example.net>',
            References: '<theirs@example.net>',
            'List-Unsubscribe': '<https://example.com/u>',
            'X-Ottabase-Relay': 'campaigns',
        });
    });

    it('moves a Reply-To header to the field, and the field wins when both are given', async () => {
        const base = { from: 'noreply@example.com', to: 'user@example.com', subject: 's', html: 'h' };

        await mailer().send({ ...base, headers: { 'Reply-To': 'header@example.com' } });
        expect(send.mock.calls[0]![0]).toMatchObject({ replyTo: 'header@example.com' });
        expect(send.mock.calls[0]![0]).not.toHaveProperty('headers');

        await mailer().send({ ...base, replyTo: 'field@example.com', headers: { 'reply-to': 'header@example.com' } });
        expect(send.mock.calls[1]![0]).toMatchObject({ replyTo: 'field@example.com' });

        // The header's `Name <email>` form is split like the field's.
        await mailer().send({ ...base, headers: { 'Reply-To': 'Help <help@example.com>' } });
        expect(send.mock.calls[2]![0].replyTo).toEqual({ email: 'help@example.com', name: 'Help' });
    });

    it('passes a header name once, whatever its case', async () => {
        const base = { from: 'noreply@example.com', to: 'user@example.com', subject: 's', html: 'h' };
        await mailer().send({ ...base, headers: { 'X-Tag': 'a', 'x-tag': 'b' } });
        expect(send.mock.calls[0]![0].headers).toEqual({ 'X-Tag': 'a' });
    });

    it('never passes tags: the binding has none', async () => {
        await mailer().send({ from: 'a@example.com', to: 'b@example.com', subject: 's', html: 'h', tags: ['kind:id'] });
        expect(send.mock.calls[0]![0]).not.toHaveProperty('tags');
    });

    it('reports a refusal with its code instead of throwing', async () => {
        send.mockRejectedValue(
            Object.assign(new Error('domain is not onboarded'), { code: 'E_SENDER_DOMAIN_NOT_AVAILABLE' }),
        );

        expect(await mailer().send({ from: 'a@example.com', to: 'b@example.com', subject: 's', html: 'h' })).toEqual({
            provider: 'cloudflare',
            success: false,
            error: 'E_SENDER_DOMAIN_NOT_AVAILABLE: domain is not onboarded',
        });
    });

    it('reports a malformed message (a TypeError with no code) the same way', async () => {
        send.mockRejectedValue(new TypeError('bad address'));
        const result = await mailer().send({ from: 'a@example.com', to: 'b@example.com', subject: 's', html: 'h' });
        expect(result).toMatchObject({ success: false, error: 'bad address' });
    });

    it('succeeds when the binding answers nothing', async () => {
        send.mockResolvedValue(undefined);
        const result = await mailer().send({ from: 'a@example.com', to: 'b@example.com', subject: 's', html: 'h' });
        expect(result).toMatchObject({ success: true, id: undefined });
    });
});
