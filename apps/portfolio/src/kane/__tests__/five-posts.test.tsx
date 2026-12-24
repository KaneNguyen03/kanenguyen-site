import { readFileSync } from 'node:fs';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AI_LINE, BYLINE, postBlocks, postsSql, type Language } from '../../../db/posts';
import PostBody from '../components/PostBody';
import { ThemeProvider } from '../contexts/ThemeContext';
import { blogPostsEn } from '../data/blog.en';
import { blogPostsVi } from '../data/blog.vi';
import { strings } from '../i18n/strings';
import type { BlogPost } from '../types/blog';

vi.mock('mermaid', () => ({
    default: {
        initialize: () => {},
        detectType: () => 'flowchart-v2',
        render: async (id: string) => ({ svg: `<svg id="${id}"></svg>` }),
        mermaidAPI: { defaultConfig: {} },
    },
}));

const posts: Record<Language, BlogPost[]> = { en: blogPostsEn, vi: blogPostsVi };
const headings = { en: strings.en.blog, vi: strings.vi.blog };
const words = (texts: string[]) => texts.join(' ').split(/\s+/).filter(Boolean);

function shownWords(root: Element) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts: string[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode.textContent ?? '');
    return words(texts);
}

describe("the current site's five posts", () => {
    it('are in the import file as the converter makes them now', () => {
        expect(readFileSync(`${import.meta.dirname}/../../../db/generated/posts.sql`, 'utf8')).toBe(
            postsSql(posts, headings),
        );
    });

    it.each((['en', 'vi'] as const).flatMap((language) => posts[language].map((post) => [language, post.slug, post] as const)))(
        '%s %s: every word of the source, in order, then the AI line and nothing after it',
        async (language, _slug, post) => {
            const { architecture: a } = post;
            const blocks = postBlocks(post, headings[language], language);
            const { container } = render(
                <ThemeProvider>
                    <PostBody data={{ blocks }} />
                </ThemeProvider>,
            );
            await waitFor(() => expect(container.querySelector('.otta-code')).toBeNull());
            expect(shownWords(container)).toEqual(
                words([
                    headings[language].overview,
                    post.overview,
                    headings[language].architectureOverview,
                    a.summary,
                    ...a.components.flatMap((c) => [c.name, c.description]),
                    headings[language].implementation,
                    ...post.implementation,
                    headings[language].results,
                    ...post.results,
                    AI_LINE[language],
                ]),
            );
            expect(container.querySelector('.kane-post > :last-child')?.textContent).toBe(AI_LINE[language]);
            expect(blocks.filter((b) => b.type === 'code').map((b) => b.data)).toEqual(
                a.diagram ? [{ code: a.diagram, language: 'mermaid' }] : [],
            );
        },
    );

    it("keep their slugs and angle brackets, and name Kane as their author", () => {
        const sql = readFileSync(`${import.meta.dirname}/../../../db/generated/posts.sql`, 'utf8');
        for (const post of blogPostsEn) expect(sql).toContain(`'${post.slug}', 'en'`);
        expect(sql.match(/'\{"byline":"Kane"\}'/g)).toHaveLength(5);
        expect(BYLINE).toBe('Kane');
        expect(sql).toContain('Partial&lt;T&gt;');
    });
});
