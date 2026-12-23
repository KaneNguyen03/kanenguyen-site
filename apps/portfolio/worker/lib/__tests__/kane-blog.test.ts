import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { lookup } = vi.hoisted(() => ({ lookup: vi.fn() }));
vi.mock('../../routes/blog', () => ({ handleBlogPostBySlug: lookup }));

import { blogDocument, readBlogAddress } from '../kane-blog';

const files: Record<string, string> = { '/blog': 'blog.html', '/blog-post': 'blog-post.html', '/404': '404.html' };
const env = {
    OBCF_ASSETS: {
        fetch: async (url: URL) =>
            new Response(readFileSync(`${import.meta.dirname}/../../../${files[url.pathname]}`, 'utf8'), {
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }),
    },
} as unknown as CloudflareEnv;

const post = {
    slug: 'queue-notes',
    baseSlug: 'queue-notes',
    title: 'Queue notes',
    excerpt: 'Why a queue fills.',
    language: 'en',
    tags: [{ name: 'queue-tag' }],
    author: { name: 'Writer Example' },
    availableLanguages: [{ code: 'en' }, { code: 'vi' }],
    isProtected: false,
};

const answer = (status: number, body: unknown) =>
    lookup.mockImplementation(
        async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
    );

const open = (url: string) =>
    blogDocument(readBlogAddress(new URL(url).pathname)!, new Request(url, { headers: { Accept: 'text/html' } }), env);

describe('a blog address in the Worker', () => {
    beforeEach(() => lookup.mockReset());

    it.each([
        ['en', 'https://kanenguyen.com/blog/queue-notes', post.title],
        ['vi', 'https://kanenguyen.com/vi/blog/queue-notes', 'Ghi chú hàng đợi'],
    ])('reads the %s post once and serves it with its own tags', async (language, url, title) => {
        answer(200, { ...post, language, title });
        const response = await open(url);
        const html = await response.text();

        expect(lookup).toHaveBeenCalledTimes(1);
        expect(lookup.mock.calls[0][0].url.search).toBe(`?lang=${language}`);
        expect(lookup.mock.calls[0][1]).toBe('queue-notes');
        expect(response.status).toBe(200);
        expect(html).toContain(`<html lang="${language}"`);
        expect(html).toContain(`<title>${title} | `);
        expect(html).toContain(`<link rel="canonical" href="${url}">`);
    });

    it('changes no tag for a request to another host', async () => {
        answer(200, post);
        const ours = await (await open('https://kanenguyen.com/blog/queue-notes')).text();
        const other = await (await open('http://evil.example:8787/blog/queue-notes')).text();
        expect(other).toBe(ours);
        expect(other).not.toContain('evil.example');
    });

    it('serves the Vietnamese list with its tags and no lookup', async () => {
        const html = await (await open('https://kanenguyen.com/vi/blog')).text();
        expect(lookup).not.toHaveBeenCalled();
        expect(html).toContain('<html lang="vi"');
        expect(html).toContain('<link rel="canonical" href="https://kanenguyen.com/vi/blog">');
    });
});
