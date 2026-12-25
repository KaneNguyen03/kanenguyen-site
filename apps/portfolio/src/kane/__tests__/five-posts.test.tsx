import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BYLINE, postBlocks, postsSql, type Language } from '../../../db/posts';
import PostBody from '../components/PostBody';
import { ThemeProvider } from '../contexts/ThemeContext';
import { blogPostsEn } from '../data/blog.en';
import { blogPostsVi } from '../data/blog.vi';
import { strings } from '../i18n/strings';
import type { BlogPost } from '../types/blog';

const LAST_LINE: Record<Language, string> = { en: 'Written by AI.', vi: 'Bài này do AI viết.' };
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
        '%s %s: every word of the source in order, its diagram or its list of parts, then the AI line and nothing after it',
        (language, slug, post) => {
            const { architecture: a } = post;
            const blocks = postBlocks(post, headings[language], language);
            const { container } = render(
                <ThemeProvider>
                    <PostBody data={{ blocks }} />
                </ThemeProvider>,
            );
            const parts = a.components.flatMap((c) => [c.name, c.description]);
            expect(shownWords(container)).toEqual(
                words([
                    headings[language].overview,
                    post.overview,
                    headings[language].architectureOverview,
                    a.summary,
                    ...(a.diagram ? [] : parts),
                    headings[language].implementation,
                    ...post.implementation,
                    headings[language].results,
                    ...post.results,
                    LAST_LINE[language],
                ]),
            );
            const at = blocks.findIndex((b) => b.type === 'image');
            if (a.diagram) {
                const alt = [a.summary, ...a.components.map((c) => `${c.name}. ${c.description}`)].join(' ');
                expect(blocks[at].data).toEqual({ image: `/diagrams/${slug}.${language}.light.svg`, alt });
                expect(blocks[at + 1]).toMatchObject({ type: 'header', data: { text: headings[language].implementation } });
                expect(container.querySelector('img')).toHaveAttribute('alt', alt);
            } else {
                expect(at).toBe(-1);
                expect(container.querySelectorAll('.otta-list')).toHaveLength(3);
            }
            expect(container.querySelector('.kane-post > :last-child')?.textContent).toBe(LAST_LINE[language]);
        },
    );

    it('keep their slugs and angle brackets, name Kane as their author, and record their tags in their own order', () => {
        const sql = readFileSync(`${import.meta.dirname}/../../../db/generated/posts.sql`, 'utf8');
        for (const post of blogPostsEn) {
            expect(sql).toContain(`'${post.slug}', 'en'`);
            expect(metaOf(post.slug)).toEqual({ byline: 'Kane', tagOrder: post.tags });
        }
        expect(sql.match(/'\{"byline":"Kane",/g)).toHaveLength(5);
        expect(BYLINE).toBe('Kane');
        expect(sql).toContain('Partial&lt;T&gt;');
    });
});

const metaOf = (slug: string) => {
    const sql = readFileSync(`${import.meta.dirname}/../../../db/generated/posts.sql`, 'utf8');
    const row = sql.split('\n').find((line) => line.startsWith('INSERT INTO "posts"') && line.includes(`'${slug}', 'en'`));
    return JSON.parse(row?.match(/'(\{"byline"[^']*\})'/)?.[1] ?? 'null');
};
