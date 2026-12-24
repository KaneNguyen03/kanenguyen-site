import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../contexts/LanguageContext';

vi.mock('../components/PostBody', () => {
    throw new TypeError('Failed to fetch dynamically imported module');
});

window.history.replaceState({}, '', '/blog/a-post');

const post = {
    slug: 'a-post',
    baseSlug: 'a-post',
    title: 'A post title',
    excerpt: 'An excerpt',
    language: 'en',
    publishedAt: 0,
    content: { blocks: [{ type: 'paragraph', data: { text: 'Body' } }] },
    availableLanguages: [{ code: 'en' }],
};

const answer = (status: number, body: unknown) =>
    vi
        .mocked(fetch)
        .mockResolvedValue(
            new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
        );

const renderPost = async () => {
    const { default: BlogPostPage } = await import('../pages/BlogPostPage');
    render(
        <LanguageProvider>
            <BlogPostPage />
        </LanguageProvider>,
    );
};

const renderList = async () => {
    const { default: BlogPage } = await import('../pages/BlogPage');
    render(
        <LanguageProvider>
            <BlogPage />
        </LanguageProvider>,
    );
};

describe("the blog's pages when something fails", () => {
    beforeEach(() => vi.mocked(fetch).mockReset());

    it("keeps the post page, and says so, when the post's body does not load", async () => {
        answer(200, post);
        await renderPost();
        expect(await screen.findByText(/body of this post could not load/i)).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('A post title');
        expect(screen.getByText('An excerpt')).toBeInTheDocument();
    });

    it('says a post could not be loaded when the API fails, not that it is not there', async () => {
        answer(500, { error: 'Internal server error' });
        await renderPost();
        expect(await screen.findByRole('heading', { level: 1, name: /could not be loaded/i })).toBeInTheDocument();
        expect(screen.queryByText('Post not found')).toBeNull();
    });

    it('still says "Post not found" when the API has no such post', async () => {
        answer(404, { error: 'Post not found' });
        await renderPost();
        expect(await screen.findByRole('heading', { level: 1, name: 'Post not found' })).toBeInTheDocument();
    });

    it('treats a password-protected post as not there, on its page and in the list', async () => {
        answer(200, { ...post, isProtected: true });
        await renderPost();
        expect(await screen.findByRole('heading', { level: 1, name: 'Post not found' })).toBeInTheDocument();
        vi.mocked(fetch).mockReset();
        answer(200, {
            data: [
                { ...post, isProtected: true },
                { ...post, slug: 'open', baseSlug: 'open', title: 'Open' },
            ],
        });
        await renderList();
        expect(await screen.findByRole('heading', { level: 2, name: 'Open' })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { level: 2, name: 'A post title' })).toBeNull();
    });

    it('says the posts could not be loaded when the list API fails, rather than showing no posts', async () => {
        answer(500, { error: 'Internal server error' });
        await renderList();
        expect(await screen.findByText(/posts could not be loaded/i)).toBeInTheDocument();
    });
});

describe("the post page's head, once its scripts have run", () => {
    const head = [
        '<title>A post title | Kha (Kane) Nguyen (KaneNguyen03)</title>',
        '<meta name="description" content="An excerpt">',
        '<meta name="author" content="Writer Example">',
        '<meta name="robots" content="index, follow">',
        '<link rel="canonical" href="https://kanenguyen.com/blog/a-post">',
        '<link rel="alternate" hreflang="en" href="https://kanenguyen.com/blog/a-post">',
        '<meta property="og:type" content="article">',
        '<meta property="og:url" content="https://kanenguyen.com/blog/a-post">',
    ].join('');

    beforeEach(() => {
        vi.mocked(fetch).mockReset();
        vi.stubEnv('VITE_SITE_URL', 'https://kanenguyen.com');
        document.head.innerHTML = head;
    });
    afterEach(() => vi.unstubAllEnvs());

    it.each([
        [200, post, 'A post title'],
        [500, { error: 'Internal server error' }, /could not be loaded/i],
    ] as const)('still says what the Worker wrote after the API answers %s', async (status, body, heading) => {
        answer(status, body);
        const effectsRan = new Promise<void>((resolve) => {
            const writes = new MutationObserver(() => {
                if (!document.querySelector('h1')) return;
                writes.disconnect();
                resolve();
            });
            writes.observe(document.head, { subtree: true, childList: true, attributes: true, characterData: true });
        });
        await renderPost();
        expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
        await effectsRan;
        expect(document.head.innerHTML).toBe(head);
    });
});
