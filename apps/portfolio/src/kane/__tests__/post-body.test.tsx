import type { Block } from '@ottabase/ottarenderer';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PostBody from '../components/PostBody';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

const mermaid = vi.hoisted(() => ({ loaded: 0, initialize: vi.fn(), detectType: vi.fn(), render: vi.fn() }));

vi.mock('mermaid', () => {
    mermaid.loaded++;
    return {
        default: {
            initialize: mermaid.initialize,
            detectType: mermaid.detectType,
            render: mermaid.render,
            mermaidAPI: { defaultConfig: { securityLevel: 'strict', themeCSS: '', flowchart: { htmlLabels: true } } },
        },
    };
});

const SVG = (id: string) =>
    `<svg id="${id}" xmlns="http://www.w3.org/2000/svg"><style>#${id} .node{fill:#fff}</style>` +
    '<style>.x{background:url(https://elsewhere.example/a.png)}</style>' +
    '<a href="https://elsewhere.example/"><text>Linked label</text></a>' +
    '<image href="https://elsewhere.example/i.png"></image><path marker-end="url(#arrow)" style="fill:url(#fill)"></path>' +
    '<g style="background:url(//elsewhere.example/b.png)"></g></svg>';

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

const diagram: Block = { type: 'code', data: { code: 'flowchart LR\n  A --> B', language: 'mermaid' } };

describe("a post's diagrams", () => {
    beforeEach(() => {
        localStorage.clear();
        mermaid.initialize.mockReset();
        mermaid.detectType.mockReset().mockReturnValue('flowchart-v2');
        mermaid.render.mockReset().mockImplementation(async (id: string) => ({ svg: SVG(id) }));
    });

    it('does not load Mermaid for a post without one', async () => {
        const { container } = show([{ type: 'code', data: { code: 'const a = 1;', language: 'javascript' } }]);
        expect(container.querySelector('.otta-code')).toHaveTextContent('const a = 1;');
        await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
        expect(mermaid.loaded).toBe(0);
        expect(mermaid.render).not.toHaveBeenCalled();
    });

    it('draws mermaid code in its own shadow root, from settings a post cannot change, with nothing that leaves the site', async () => {
        const { container } = show([diagram]);
        await waitFor(() => expect(container.querySelector('.kane-diagram')).not.toHaveAttribute('hidden'));
        const svg = container.querySelector('.kane-diagram')!.shadowRoot!.querySelector('svg')!;
        expect(mermaid.initialize).toHaveBeenCalledWith(
            expect.objectContaining({
                securityLevel: 'strict',
                theme: 'base',
                suppressErrorRendering: true,
                maxTextSize: 5000,
                dompurifyConfig: expect.objectContaining({ FORBID_TAGS: expect.arrayContaining(['a', 'img', 'style']) }),
                secure: ['securityLevel', 'themeCSS', 'flowchart', 'htmlLabels'],
                themeVariables: expect.objectContaining({ darkMode: false }),
            }),
        );
        expect(svg.querySelectorAll('style')).toHaveLength(1);
        expect(svg.querySelector('a')).toBeNull();
        expect(svg.textContent).toContain('Linked label');
        expect(svg.querySelector('image')!.hasAttribute('href')).toBe(false);
        expect(svg.querySelector('path')!.getAttribute('marker-end')).toBe('url(#arrow)');
        expect(svg.querySelector('path')!.getAttribute('style')).toBe('fill:url(#fill)');
        expect(svg.querySelector('g')!.hasAttribute('style')).toBe(false);
        expect(svg.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg');
        expect(container.querySelector('.otta-code')).toBeNull();
    });

    it('redraws in the dark theme when the theme switches', async () => {
        const { container } = show([diagram]);
        await waitFor(() => expect(container.querySelector('.kane-diagram')).not.toHaveAttribute('hidden'));
        fireEvent.click(screen.getByRole('button', { name: 'theme' }));
        await waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(2));
        expect(mermaid.initialize).toHaveBeenLastCalledWith(
            expect.objectContaining({ themeVariables: expect.objectContaining({ darkMode: true }) }),
        );
    });

    it('shows the code when the diagram cannot be drawn', async () => {
        mermaid.render.mockRejectedValue(new Error('Parse error'));
        const { container } = show([diagram]);
        await waitFor(() => expect(mermaid.render).toHaveBeenCalled());
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(container.querySelector('.otta-code')).toHaveTextContent('A --> B');
        expect(container.querySelector('.kane-diagram')).toHaveAttribute('hidden');
    });

    it('shows a kind of diagram this site does not draw as code, without drawing it', async () => {
        mermaid.detectType.mockReturnValue('xychart');
        const { container } = show([diagram]);
        await waitFor(() => expect(mermaid.detectType).toHaveBeenCalled());
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(container.querySelector('.otta-code')).toHaveTextContent('A --> B');
        expect(mermaid.render).not.toHaveBeenCalled();
    });

    it('shows a diagram longer than the limit as code, without drawing it', async () => {
        const { container } = show([{ type: 'code', data: { code: `flowchart LR\n${'  A --> B\n'.repeat(5000)}`, language: 'mermaid' } }]);
        await waitFor(() => expect(container.querySelector('.kane-diagram')).toHaveAttribute('aria-busy', 'false'));
        expect(container.querySelector('.otta-code')).toBeInTheDocument();
        expect(mermaid.render).not.toHaveBeenCalled();
    });
});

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
