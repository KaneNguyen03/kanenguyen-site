import { beforeEach, describe, expect, it, vi } from 'vitest';
import workerHandler from '../../../cloudflare-worker';
import { invalidatePlatformStateCache, KV_PLATFORM_STATE_KEY } from '../../bootstrap';
import { handleBlogPostBySlug } from '../../routes/blog';

vi.mock('../../routes/blog', async (original) => ({
    ...(await original<typeof import('../../routes/blog')>()),
    handleBlogPostBySlug: vi.fn(),
}));

const blogList = [
    '<meta name="description" content="Notes from Kane.">',
    '<link rel="canonical" href="https://kanenguyen.com/blog">',
].join('\n');

describe('an HTML request the static assets do not answer', () => {
    let env: any;
    const assets = vi.fn(async (input: Request | URL) => {
        const { pathname } = new URL(input instanceof Request ? input.url : input);
        if (pathname === '/app') return new Response('the shell', { headers: { 'Content-Type': 'text/html' } });
        if (pathname === '/404') return new Response("Kane's 404", { headers: { 'Content-Type': 'text/html' } });
        if (pathname === '/about/') return new Response(null, { status: 307, headers: { Location: '/about' } });
        if (pathname === '/blog/') return new Response(null, { status: 307, headers: { Location: '/blog' } });
        if (pathname === '/blog/real.png') return new Response('a real file', { headers: { 'Content-Type': 'image/png' } });
        if (pathname === '/blog') return new Response(blogList, { headers: { 'Content-Type': 'text/html' } });
        if (pathname === '/blog-post')
            return new Response('the post page', { headers: { 'Content-Type': 'text/html' } });
        return new Response(null, { status: 404 });
    });
    const fetch = (path: string, accept: string | null = 'text/html', method = 'GET') =>
        workerHandler.fetch!(
            new Request(`https://app.test${path}`, {
                method,
                headers: accept === null ? {} : { Accept: accept },
            }) as any,
            env,
            { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as ExecutionContext,
        );

    beforeEach(() => {
        vi.clearAllMocks();
        invalidatePlatformStateCache();
        env = {
            OBCF_D1: (global as any).OBCF_D1,
            OBCF_KV: (global as any).OBCF_KV,
            OBCF_ASSETS: { fetch: assets },
            ENVIRONMENT: 'production',
        };
        env.OBCF_KV.get.mockImplementation(async (key: string) => (key === KV_PLATFORM_STATE_KEY ? 'READY' : null));
        env.OBCF_D1.prepare.mockImplementation(() => ({
            bind: vi.fn().mockReturnThis(),
            raw: vi.fn().mockResolvedValue([]),
            all: vi.fn().mockResolvedValue({ results: [], success: true }),
            first: vi.fn().mockResolvedValue(null),
            run: vi.fn().mockResolvedValue({ success: true, meta: { changes: 0 } }),
        }));
    });

    it('gets 404.html with status 404 when it is not a framework route', async () => {
        const response = await fetch('/no-such-page');
        expect(response.status).toBe(404);
        expect(await response.text()).toBe("Kane's 404");
    });

    it("gets the framework's shell when it is one", async () => {
        const response = await fetch('/admin/access/users');
        expect(response.status).toBe(200);
        expect(await response.text()).toContain('the shell');
    });

    it('keeps the asset redirect of a path that is not a framework route', async () => {
        const response = await fetch('/about/');
        expect(response.status).toBe(307);
        expect(response.headers.get('Location')).toBe('/about');
    });

    it('gets the plain asset 404 when it does not accept text/html', async () => {
        const response = await fetch('/no-such-page', '*/*');
        expect(response.status).toBe(404);
        expect(await response.text()).toBe('');
    });

    describe('on a blog address (K12)', () => {
        const post = (status: number, language?: string, isProtected?: boolean) =>
            vi
                .mocked(handleBlogPostBySlug)
                .mockResolvedValue(
                    Response.json({ slug: 'a post', title: 'A post', language, isProtected }, { status }),
                );

        it('gets the list with the Vietnamese description and canonical at /vi/blog', async () => {
            const response = await fetch('/vi/blog');
            expect(response.status).toBe(200);
            const html = await response.text();
            expect(html).toContain(
                'content="Ghi chú, phân tích chuyên sâu và các quyết định kiến trúc của Kha (Kane) Nguyen."',
            );
            expect(html).toContain('href="https://kanenguyen.com/vi/blog"');
            expect(html).not.toContain('Notes from Kane.');
        });

        it("gets the post page when the post is published in the address's language", async () => {
            post(200, 'en');
            const response = await fetch('/blog/a%20post');
            expect(response.status).toBe(200);
            expect(await response.text()).toBe('the post page');
            const [context, slug] = vi.mocked(handleBlogPostBySlug).mock.calls[0];
            expect(slug).toBe('a post');
            expect(context.url.searchParams.get('lang')).toBe('en');
            post(200, 'vi');
            expect((await fetch('/vi/blog/a-post')).status).toBe(200);
        });

        it("gets Kane's 404 for a Vietnamese address of a post with no translation", async () => {
            post(200, 'en');
            const response = await fetch('/vi/blog/a-post');
            expect(response.status).toBe(404);
            expect(await response.text()).toBe("Kane's 404");
        });

        it("gets Kane's 404 for a password-protected post, which the site does not offer visitors", async () => {
            post(200, 'en', true);
            const response = await fetch('/blog/a-post');
            expect(response.status).toBe(404);
            expect(await response.text()).toBe("Kane's 404");
        });

        it("gets Kane's 404 for a slug the blog API does not publish", async () => {
            post(404);
            const response = await fetch('/blog/a-draft');
            expect(response.status).toBe(404);
            expect(await response.text()).toBe("Kane's 404");
            expect((await fetch('/blog/%E0%A4%A')).status).toBe(404);
        });

        it("answers a failed lookup with the boundary's status and the post page, without its query", async () => {
            vi.mocked(handleBlogPostBySlug).mockRejectedValue(
                new Error('Failed query: select "id", "title" from "posts"'),
            );
            const response = await fetch('/blog/a-post');
            expect(response.status).toBe(500);
            expect(response.headers.get('Cache-Control')).toBe('no-store');
            expect(await response.text()).toBe('the post page');
        });

        it('does not call a lookup the API could not answer a missing post', async () => {
            post(503);
            const response = await fetch('/blog/a-post');
            expect(response.status).toBe(500);
            expect(await response.text()).not.toBe("Kane's 404");
        });

        it('sends other spellings of a blog address to its own, as the assets do for /blog/', async () => {
            const spellings = [
                ['/blog/a-post/', '/blog/a-post'],
                ['/vi/blog/a-post/', '/vi/blog/a-post'],
                ['/BLOG/a-post', '/blog/a-post'],
                ['/Vi/Blog/a-post?x=1', '/vi/blog/a-post?x=1'],
                ['/vi/blog/', '/vi/blog'],
                ['/VI/BLOG', '/vi/blog'],
            ];
            for (const [from, to] of spellings) {
                const response = await fetch(from);
                expect(response.status, from).toBe(307);
                expect(response.headers.get('Location'), from).toBe(to);
            }
            expect(handleBlogPostBySlug).not.toHaveBeenCalled();
        });

        it("keeps the asset redirect of /blog/, and gives the framework's other blog pages Kane's 404 (K25)", async () => {
            expect((await fetch('/blog/')).status).toBe(307);
            const framework = ['/tag/x', '/author/x', '/archive/2026', '/archive/2026/12', '/category/x', '/series/x'];
            for (const path of [...framework.map((p) => `/blog${p}`), '/BLOG/Tag/x', '/vi/blog/tag/x']) {
                const response = await fetch(path);
                expect(response.status, path).toBe(404);
                expect(await response.text(), path).toBe("Kane's 404");
            }
            expect(await (await fetch('/admin/content/blog/tags')).text()).toContain('the shell');
            expect(await (await fetch('/login')).text()).toContain('the shell');
        });

        it.each(['*/*', null])('gets the blog document for a GET or a HEAD with Accept %s', async (accept) => {
            for (const method of ['GET', 'HEAD']) {
                post(200, 'en');
                const response = await fetch('/blog/a-post', accept, method);
                expect(response.status, method).toBe(200);
                expect(response.headers.get('Content-Type'), method).toContain('text/html');
            }
            expect(await (await fetch('/vi/blog', accept)).text()).toContain('href="https://kanenguyen.com/vi/blog"');
            expect((await fetch('/vi/blog/', accept)).headers.get('Location')).toBe('/vi/blog');
        });

        it.each(['*/*', null])('leaves every other request with Accept %s as it was', async (accept) => {
            post(200, 'en');
            for (const path of ['/no-such-page', '/admin/access/users', '/blog/tag/x', '/a-post.png']) {
                const response = await fetch(path, accept);
                expect(response.status, path).toBe(404);
                expect(await response.text(), path).toBe('');
            }
            expect((await fetch('/blog/a-post', accept, 'POST')).status).toBe(404);
            expect(handleBlogPostBySlug).not.toHaveBeenCalled();
        });

        it.each(['text/html', '*/*', null])(
            'looks up a blog address whose last segment ends in a dot and letters or digits, with Accept %s',
            async (accept) => {
                post(200, 'en');
                expect((await fetch('/blog/qa-node-24.1', accept)).status).toBe(200);
                post(200, 'vi');
                expect((await fetch('/vi/blog/qa-node-24.1', accept)).status).toBe(200);
                post(404);
                const missing = await fetch('/blog/missing.png', accept);
                expect(missing.status).toBe(404);
                expect(await missing.text()).toBe("Kane's 404");
                expect(vi.mocked(handleBlogPostBySlug).mock.calls.map(([, slug]) => slug)).toEqual([
                    'qa-node-24.1',
                    'qa-node-24.1',
                    'missing.png',
                ]);
                const file = await fetch('/blog/real.png', accept);
                expect(file.status).toBe(200);
                expect(await file.text()).toBe('a real file');
                expect(handleBlogPostBySlug).toHaveBeenCalledTimes(3);
            },
        );
    });
});
