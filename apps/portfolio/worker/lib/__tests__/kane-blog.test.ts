import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { lookup, boundary } = vi.hoisted(() => ({
    lookup: vi.fn(),
    boundary: vi.fn(() => new Response('{}', { status: 500 })),
}));
vi.mock('../../routes/blog', () => ({ handleBlogPostBySlug: lookup }));
vi.mock('../http-error-boundary', () => ({ handleUnhandledRequestError: boundary }));

import { blogDocument, readBlogAddress } from '../kane-blog';

const files: Record<string, string> = { '/blog': 'blog.html', '/blog-post': 'blog-post.html', '/404': '404.html' };
const file = (path: string) => readFileSync(`${import.meta.dirname}/../../../${files[path]}`, 'utf8');
const env = {
    OBCF_ASSETS: {
        fetch: async (url: URL) =>
            new Response(file(url.pathname), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    },
} as unknown as CloudflareEnv;
const ctx = { waitUntil: () => undefined } as unknown as ExecutionContext;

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
    blogDocument(
        readBlogAddress(new URL(url).pathname)!,
        new Request(url, { headers: { Accept: 'text/html' } }),
        env,
        ctx,
    );

describe('a blog address in the Worker', () => {
    beforeEach(() => {
        lookup.mockReset();
        boundary.mockClear();
    });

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

    it.each([
        ['answers 500', () => answer(500, { error: 'D1_ERROR: no such table: posts: SQLITE_ERROR' })],
        ['throws', () => lookup.mockRejectedValue(new Error('D1_ERROR: no such table: posts at select * from posts'))],
    ])("keeps Kane's page, with an error status and no cache, when the lookup %s", async (_, fail) => {
        fail();
        for (const url of ['https://kanenguyen.com/blog/queue-notes', 'https://kanenguyen.com/vi/blog/queue-notes']) {
            const response = await open(url);
            const headers = [...response.headers].join(' ');

            expect(response.status).toBe(500);
            expect(response.headers.get('Content-Type')).toContain('text/html');
            expect(response.headers.get('Cache-Control')).toBe('no-store');
            expect(await response.text()).toBe(file('/blog-post'));
            expect(headers).not.toMatch(/D1_ERROR|no such table|SQLITE|select/i);
        }
        expect(boundary).toHaveBeenCalledTimes(2);
        expect(boundary).toHaveBeenCalledWith(expect.any(Error), expect.any(Request), { env, ctx });
    });

    it("says noindex on the could-not-be-loaded page and on Kane's 404, never on a real post", async () => {
        const robots = /<meta name="robots" content="([^"]*)">/;
        answer(500, {});
        expect(robots.exec(await (await open('https://kanenguyen.com/blog/queue-notes')).text())?.[1]).toBe('noindex');
        answer(404, {});
        expect(robots.exec(await (await open('https://kanenguyen.com/blog/queue-notes')).text())?.[1]).toMatch(
            /^noindex/,
        );
        for (const language of ['en', 'vi']) {
            answer(200, { ...post, language });
            const response = await open(`https://kanenguyen.com${language === 'vi' ? '/vi' : ''}/blog/queue-notes`);
            const html = await response.text();
            expect(robots.exec(html)?.[1]).toBe('index, follow');
            expect(html).not.toContain('noindex');
            expect(response.headers.get('X-Robots-Tag')).toBeNull();
        }
    });

    it.each([
        ['a protected post', () => answer(200, { ...post, isProtected: true }), '/blog/queue-notes'],
        [
            'a protected post in Vietnamese',
            () => answer(200, { ...post, language: 'vi', isProtected: true }),
            '/vi/blog/queue-notes',
        ],
        ['a draft', () => answer(404, { error: 'Post not found' }), '/blog/queue-notes'],
        ['a Vietnamese address with no translation', () => answer(200, post), '/vi/blog/queue-notes'],
    ])("answers Kane's 404 for %s, with nothing of the post in it", async (_, given, path) => {
        given();
        const response = await open(`https://kanenguyen.com${path}`);
        const html = await response.text();

        expect(response.status).toBe(404);
        expect(html).toBe(file('/404'));
        for (const text of [post.title, post.excerpt, 'queue-tag', 'Writer Example', 'queue-notes']) {
            expect(html).not.toContain(text);
        }
    });
});
