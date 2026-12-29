import type { Block } from '@ottabase/ottarenderer';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PostBody from '../components/PostBody';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

function Toggle() {
    const { toggleTheme } = useTheme();
    return <button onClick={toggleTheme}>theme</button>;
}

const show = (blocks: Block[]) =>
    render(
        <ThemeProvider>
            <Toggle />
            <PostBody data={{ blocks }} />
        </ThemeProvider>,
    );

describe("a post's images", () => {
    it.each(['/og-image.jpg', '/blog/a-picture.webp'])('shows %s, an address of the site', (image) => {
        const { container } = show([{ type: 'image', data: { image, caption: 'A caption' } }]);
        expect(container.querySelector('img')).toHaveAttribute('src', image);
    });

    it.each([
        'https://elsewhere.example/a.png',
        '//elsewhere.example/a.png',
        'data:image/png;base64,iVBORw0KGgo=',
        'javascript:alert(1)',
        '/blog/../../a.png',
        '/./a.png',
        '/%2e%2e/a.png',
        '/a.png?x=1',
        '\\\\elsewhere.example\\a.png',
        '/api/blog/posts',
    ])('shows nothing for %s', (image) => {
        const { container } = show([{ type: 'image', data: { image } }]);
        expect(container.querySelector('img')).toBeNull();
    });
});

describe("a post's diagram", () => {
    it('shows the light file, the dark one in the dark theme, and follows a switch of theme', () => {
        localStorage.setItem('theme', 'light');
        const image = '/diagrams/a-post.en.light.svg';
        const { container } = show([{ type: 'image', data: { image, alt: 'The summary. A part' } }]);
        const img = () => container.querySelector('img');
        expect(img()).toHaveAttribute('src', image);
        expect(img()).toHaveAttribute('alt', 'The summary. A part');
        fireEvent.click(screen.getByRole('button', { name: 'theme' }));
        expect(img()).toHaveAttribute('src', '/diagrams/a-post.en.dark.svg');
        fireEvent.click(screen.getByRole('button', { name: 'theme' }));
        expect(img()).toHaveAttribute('src', image);
    });

    it.each([
        ['light', '/diagrams/a-post.en.dark.svg'],
        ['dark', '/diagrams/a-post.en.light.svg'],
    ])('on the first switch from %s, shows no picture until the other file has loaded', (theme, other) => {
        localStorage.setItem('theme', theme);
        const { container } = show([{ type: 'image', data: { image: '/diagrams/a-post.en.light.svg' } }]);
        const img = container.querySelector('img')!;
        expect(img).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'theme' }));
        expect(img).toHaveAttribute('src', other);
        expect(img).not.toBeVisible();
        fireEvent.load(img);
        expect(img).toBeVisible();
    });

    it('shows the waiting picture again after 3 s with neither load nor error, at once on load, and leaves no timer', () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        try {
            localStorage.setItem('theme', 'light');
            const { container } = show([{ type: 'image', data: { image: '/diagrams/a-post.en.light.svg' } }]);
            const img = container.querySelector('img')!;
            const theme = screen.getByRole('button', { name: 'theme' });
            fireEvent.click(theme);
            act(() => vi.advanceTimersByTime(2999));
            expect(img).not.toBeVisible();
            act(() => vi.advanceTimersByTime(1));
            expect(img).toBeVisible();
            expect(img).toHaveAttribute('src', '/diagrams/a-post.en.dark.svg');

            for (let i = 0; i < 5; i++) {
                fireEvent.click(theme);
                act(() => vi.advanceTimersByTime(500));
            }
            expect(img).toHaveAttribute('src', '/diagrams/a-post.en.light.svg');
            expect(img).not.toBeVisible();
            expect(vi.getTimerCount()).toBe(1);
            fireEvent.load(img);
            expect(img).toBeVisible();
            expect(vi.getTimerCount()).toBe(0);
        } finally {
            vi.useRealTimers();
        }
    });

    it('shows the picture again when the other file fails to load', () => {
        localStorage.setItem('theme', 'light');
        const { container } = show([{ type: 'image', data: { image: '/diagrams/a-post.en.light.svg' } }]);
        const img = container.querySelector('img')!;
        fireEvent.click(screen.getByRole('button', { name: 'theme' }));
        expect(img).not.toBeVisible();
        fireEvent.error(img);
        expect(img).toBeVisible();
    });

    it('keeps the waiting picture in its place and in the accessibility tree', () => {
        localStorage.setItem('theme', 'light');
        const { container } = show([{ type: 'image', data: { image: '/diagrams/a-post.en.light.svg', alt: 'The summary. A part' } }]);
        const img = container.querySelector('img')!;
        fireEvent.click(screen.getByRole('button', { name: 'theme' }));
        expect(img).not.toBeVisible();
        for (let box: HTMLElement | null = img; box; box = box.parentElement) expect(getComputedStyle(box).display).not.toBe('none');
        expect(screen.getByRole('img', { name: 'The summary. A part' })).toBe(img);
    });

    it.each([
        ['light', '/diagrams/a-post.en.light'],
        ['dark', '/diagrams/a-post.en.dark'],
    ])('in the %s theme, names the wide file from 1024 px and the narrow one below it', (theme, file) => {
        localStorage.setItem('theme', theme);
        const { container } = show([{ type: 'image', data: { image: '/diagrams/a-post.en.light.svg' } }]);
        const picture = container.querySelector('picture')!;
        const sources = Array.from(picture.querySelectorAll('source'), (s) => [s.getAttribute('media'), s.getAttribute('srcset')]);
        expect(sources).toEqual([['(min-width: 1024px)', `${file}.wide.svg`]]);
        expect(picture.querySelector('img')).toHaveAttribute('src', `${file}.svg`);
    });

    it.each(['/og-image.jpg', '/blog/a-picture.light.svg', '/a.light.svg', '/blog/diagrams/a.light.svg'])(
        'keeps %s, not a diagram, at its address in the dark theme, with no wide file',
        (image) => {
            localStorage.setItem('theme', 'dark');
            const { container } = show([{ type: 'image', data: { image } }]);
            expect(container.querySelector('img')).toHaveAttribute('src', image);
            expect(container.querySelector('picture')).toBeNull();
        },
    );
});

describe("a post's links", () => {
    it('all carry rel="ugc nofollow noopener"', () => {
        const link = (text: string) => `<a href="https://elsewhere.example/${text}">${text}</a>`;
        const { container } = show([
            { type: 'paragraph', data: { text: `${link('p')} <a href="/about" target="_blank">t</a>` } },
            { type: 'list', data: { style: 'unordered', items: [{ content: link('ul'), items: [] }] } },
            { type: 'list', data: { style: 'checklist', items: [{ content: link('check'), meta: { checked: true } }] } },
            { type: 'table', data: { content: [[link('td')]] } },
            { type: 'quote', data: { text: link('q'), caption: link('cite') } },
            { type: 'image', data: { image: '/og-image.jpg', linkUrl: 'https://elsewhere.example/img' } },
        ]);
        const links = Array.from(container.querySelectorAll('.kane-post a'));
        expect(links).toHaveLength(8);
        for (const a of links) expect(a.getAttribute('rel')?.split(' ')).toEqual(expect.arrayContaining(['ugc', 'nofollow', 'noopener']));
    });

    it("include a heading's anchor and a link in a heading", () => {
        const { container } = show([
            { type: 'header', data: { text: 'A section', level: 2 } },
            { type: 'header', data: { text: 'See <a href="https://elsewhere.example/">this</a>', level: 3 } },
        ]);
        expect(container.querySelector('h2')).toHaveAttribute('id', 'a-section');
        const links = Array.from(container.querySelectorAll('.kane-post a'));
        expect(links.map((a) => a.getAttribute('href'))).toEqual(['#a-section', 'https://elsewhere.example/', '#see-this']);
        for (const a of links) expect(a).toHaveAttribute('rel', 'ugc nofollow noopener');
    });
});

describe("a writer post's warning, delimiter and references", () => {
    it('shows a warning as a note, with its title and its message', () => {
        show([{ type: 'warning', data: { title: 'Check the version', message: 'It needs <code>v4</code> or later.' } }]);
        const note = screen.getByRole('note');
        expect(note).toHaveTextContent('Check the version');
        expect(note).toHaveTextContent('It needs v4 or later.');
        expect(within(note).getByText('v4').tagName).toBe('CODE');
    });

    it('shows a delimiter as a separator between two paragraphs', () => {
        const { container } = show([
            { type: 'paragraph', data: { text: 'Before' } },
            { type: 'delimiter', data: {} },
            { type: 'paragraph', data: { text: 'After' } },
        ]);
        const blocks = Array.from(container.querySelectorAll('.otta-block'));
        expect(blocks.map((block) => block.textContent)).toEqual(['Before', '', 'After']);
        expect(within(blocks[1] as HTMLElement).getByRole('separator')).toBeInTheDocument();
    });

    it("shows references as a numbered list, each linked by its title or else its address, with the page's rel", () => {
        const long = `https://example.com/${'a-very-long-path-segment/'.repeat(8)}end`;
        show([
            {
                type: 'references',
                data: {
                    style: 'numbered',
                    items: [
                        { id: 's1', url: 'https://example.com/a', title: 'A title', authors: 'A Publisher', year: '2026', note: 'CC BY 4.0' },
                        { id: 's2', url: 'https://example.com/b', title: 'Tiêu đề tiếng Việt' },
                        { id: 's3', url: long },
                    ],
                },
            },
        ]);
        const list = screen.getByRole('list');
        expect(list.tagName).toBe('OL');
        const items = within(list).getAllByRole('listitem');
        expect(items).toHaveLength(3);
        expect(items[0]).toHaveTextContent('A Publisher (2026). A title — CC BY 4.0');
        const links = within(list).getAllByRole('link');
        expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
            ['A title', 'https://example.com/a'],
            ['Tiêu đề tiếng Việt', 'https://example.com/b'],
            [long.slice('https://'.length), long],
        ]);
        for (const a of links) expect(a.getAttribute('rel')?.split(' ')).toEqual(expect.arrayContaining(['ugc', 'nofollow', 'noopener']));
    });
});
