import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../contexts/LanguageContext';
import BlogPage from '../pages/BlogPage';

vi.hoisted(() => window.history.replaceState({}, '', '/blog'));

const first = '/api/blog/posts?lang=en&perPage=50';

const post = (n: number, extra: object = {}) => ({
    slug: `post-${n}`,
    baseSlug: `post-${n}`,
    title: `Post ${n}`,
    excerpt: `Excerpt ${n}`,
    language: 'en',
    publishedAt: 0,
    ...extra,
});

const posts = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => post(from + i));

const page = (data: unknown[], page: number, totalPages: number) =>
    new Response(JSON.stringify({ data, pagination: { page, perPage: 50, total: 0, totalPages } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
    });

const titles = () => Array.from(document.querySelectorAll('li h2'), (h) => h.textContent);

const animationsEnded = () => {
    const list = document.querySelector('li h2')!.closest('ul')!;
    let count = -1;
    let since = 0;
    return waitFor(
        () => {
            const now = list.querySelectorAll(':scope > li').length;
            if (now !== count) [count, since] = [now, Date.now()];
            expect(Date.now() - since).toBeGreaterThanOrEqual(4000);
        },
        { timeout: 15000 },
    );
};

const renderList = () =>
    render(
        <LanguageProvider>
            <BlogPage />
        </LanguageProvider>,
    );

describe("the blog list's pages", () => {
    beforeEach(() => vi.mocked(fetch).mockReset());

    it('asks for a next page only while pagination says one is left, and adds its posts', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(page(posts(1, 50), 1, 2))
            .mockResolvedValueOnce(page([post(51)], 2, 2));
        renderList();
        expect(await screen.findByText('Post 50', { selector: 'h2' })).toBeInTheDocument();
        expect(vi.mocked(fetch).mock.calls.map(([path]) => path)).toEqual([first]);

        fireEvent.click(screen.getByRole('button', { name: 'More posts' }));
        expect(await screen.findByText('Post 51', { selector: 'h2' })).toBeInTheDocument();
        expect(vi.mocked(fetch).mock.calls.map(([path]) => path)).toEqual([first, `${first}&page=2`]);
        await animationsEnded();
        expect(titles()).toEqual(posts(1, 51).map((p) => p.title));
        expect(screen.queryByRole('button', { name: 'More posts' })).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Post 51').closest('a')));
    }, 20000);

    it('shows no button when the first page is the last', async () => {
        vi.mocked(fetch).mockResolvedValueOnce(page(posts(1, 50), 1, 1));
        renderList();
        expect(await screen.findByText('Post 50', { selector: 'h2' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'More posts' })).toBeNull();
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('asks once for a page pressed twice, says when it fails, and asks again on the next press', async () => {
        let fail: (answer: Response) => void = () => {};
        vi.mocked(fetch)
            .mockResolvedValueOnce(page(posts(1, 50), 1, 2))
            .mockReturnValueOnce(new Promise((resolve) => (fail = resolve)))
            .mockResolvedValueOnce(page([post(51)], 2, 2));
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });

        fireEvent.click(more);
        fireEvent.click(more);
        expect(more).toHaveTextContent('Loading posts…');
        expect(more).toHaveAttribute('aria-disabled', 'true');
        expect(fetch).toHaveBeenCalledTimes(2);

        fail(new Response('{}', { status: 500 }));
        expect(await screen.findByRole('alert')).toHaveTextContent(/next posts could not be loaded/i);
        expect(more).toHaveTextContent('More posts');

        fireEvent.click(more);
        expect(await screen.findByText('Post 51', { selector: 'h2' })).toBeInTheDocument();
        expect(vi.mocked(fetch).mock.calls.map(([path]) => path)).toEqual([first, `${first}&page=2`, `${first}&page=2`]);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('takes the failure line away after a good retry, while a page is still left', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(page(posts(1, 50), 1, 3))
            .mockResolvedValueOnce(new Response('{}', { status: 500 }))
            .mockResolvedValueOnce(page([post(51)], 2, 3));
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });

        fireEvent.click(more);
        expect(await screen.findByRole('alert')).toHaveTextContent(/next posts could not be loaded/i);
        fireEvent.click(more);
        expect(await screen.findByText('Post 51', { selector: 'h2' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'More posts' })).toBe(more);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    const answered = (body: string) => new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } });

    it.each(['{}', 'null', '{"data":null}', '{"data":{}}'])('counts a first page answered 200 with %s as failed, under the header', async (body) => {
        vi.mocked(fetch).mockResolvedValueOnce(answered(body));
        renderList();
        expect(await screen.findByText('The posts could not be loaded. Please try again later.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'More posts' })).toBeNull();
    });

    it.each(['{}', 'null', '{"data":null}', '{"data":{}}'])('counts a next page answered 200 with %s as failed, and asks again on the next press', async (body) => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(page(posts(1, 50), 1, 2))
            .mockResolvedValueOnce(answered(body))
            .mockResolvedValueOnce(page([post(51)], 2, 2));
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });

        fireEvent.click(more);
        expect(await screen.findByRole('alert')).toHaveTextContent(/next posts could not be loaded/i);
        expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
        expect(screen.getByText('Post 50', { selector: 'h2' })).toBeInTheDocument();

        fireEvent.click(more);
        expect(await screen.findByText('Post 51', { selector: 'h2' })).toBeInTheDocument();
        expect(vi.mocked(fetch).mock.calls.map(([path]) => path)).toEqual([first, `${first}&page=2`, `${first}&page=2`]);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    const lab = { tags: [{ name: 'lab' }] };

    it.each([
        ['a protected post on page 1', [post(1, { isProtected: true }), ...posts(2, 50)], null],
        ['a tag chosen', [...posts(1, 49).map((p) => ({ ...p, ...lab })), post(50)], '#lab'],
    ])('starts the first post a load adds at once, with %s', async (_, data, tag) => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(page(data, 1, 2))
            .mockResolvedValueOnce(page([post(51, lab), post(52, lab)], 2, 2));
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });
        if (tag) fireEvent.click(screen.getByRole('button', { name: tag }));

        fireEvent.click(more);
        const added = (await screen.findByText('Post 51', { selector: 'h2' })).closest('li')!;
        await waitFor(() => expect(Number(added.style.opacity)).toBeGreaterThan(0), { timeout: 1000 });
    });

    it.each([
        ['#lab', 'All'],
        ['All', '#lab'],
    ])('focuses the first post a load added, with the tag changed from %s to %s during the load', async (from, to) => {
        let answer: (page: Response) => void = () => {};
        vi.mocked(fetch)
            .mockResolvedValueOnce(page([post(1, lab), post(2, lab), ...posts(3, 50)], 1, 2))
            .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });
        fireEvent.click(screen.getByRole('button', { name: from }));

        fireEvent.click(more);
        fireEvent.click(screen.getByRole('button', { name: to }));
        const shown = to === 'All' ? 50 : 2;
        await waitFor(() => expect(document.querySelectorAll('li h2')).toHaveLength(shown));
        answer(page([post(51, lab), post(52)], 2, 2));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Post 51').closest('a')));
    });

    const firstHidden = () =>
        vi.mocked(fetch)
            .mockResolvedValueOnce(page([post(1, lab), ...posts(2, 50)], 1, 2))
            .mockResolvedValueOnce(page([...posts(51, 85), post(86, lab), post(87, lab)], 2, 2));

    it('starts at once the first shown post of a load whose first post the tag hides', async () => {
        firstHidden();
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });
        fireEvent.click(screen.getByRole('button', { name: '#lab' }));

        fireEvent.click(more);
        const added = (await screen.findByText('Post 86', { selector: 'h2' })).closest('li')!;
        await waitFor(() => expect(Number(added.style.opacity)).toBeGreaterThan(0), { timeout: 1000 });
    });

    it('focuses the first shown post of a load whose first post the tag hides', async () => {
        firstHidden();
        renderList();
        const more = await screen.findByRole('button', { name: 'More posts' });
        fireEvent.click(screen.getByRole('button', { name: '#lab' }));

        fireEvent.click(more);
        await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Post 86').closest('a')));
    });

    it('shows each post once, keeps protected posts out, and offers the tags of every page loaded', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(page([...posts(1, 49), post(50, { tags: [{ name: 'first' }] })], 1, 2))
            .mockResolvedValueOnce(
                page([post(50, { tags: [{ name: 'first' }] }), post(51, { tags: [{ name: 'second' }] }), post(52, { isProtected: true })], 2, 2),
            );
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'More posts' }));
        expect(await screen.findByText('Post 51', { selector: 'h2' })).toBeInTheDocument();
        await animationsEnded();
        expect(titles()).toEqual(posts(1, 51).map((p) => p.title));
        expect(screen.getByRole('button', { name: '#second' })).toBeInTheDocument();
    }, 20000);
});

describe("the list's head, once its scripts have run", () => {
    const head = [
        '<title>Blog | Kha (Kane) Nguyen (KaneNguyen03)</title>',
        '<meta name="description" content="Notes from the lab">',
        '<meta name="robots" content="index, follow">',
        '<link rel="canonical" href="https://kanenguyen.com/blog">',
        '<link rel="alternate" hreflang="en" href="https://kanenguyen.com/blog">',
        '<link rel="alternate" hreflang="vi" href="https://kanenguyen.com/vi/blog">',
        '<meta property="og:type" content="website">',
        '<meta property="og:url" content="https://kanenguyen.com/blog">',
    ].join('');

    beforeEach(() => {
        vi.mocked(fetch).mockReset();
        vi.stubEnv('VITE_SITE_URL', 'https://kanenguyen.com');
        document.head.innerHTML = head;
    });
    afterEach(() => vi.unstubAllEnvs());

    it('still says what the Worker wrote, with the list rendered and after a next page loaded', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(page(posts(1, 50), 1, 2))
            .mockResolvedValueOnce(page([post(51)], 2, 2));
        renderList();
        expect(await screen.findByText('Post 50', { selector: 'h2' })).toBeInTheDocument();
        expect(document.head.innerHTML).toBe(head);

        fireEvent.click(screen.getByRole('button', { name: 'More posts' }));
        expect(await screen.findByText('Post 51', { selector: 'h2' })).toBeInTheDocument();
        expect(document.head.innerHTML).toBe(head);
    });
});
