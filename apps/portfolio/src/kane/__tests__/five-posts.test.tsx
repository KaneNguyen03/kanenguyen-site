import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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

async function shownTags(language: Language, answer: Record<string, unknown>) {
    window.history.replaceState({}, '', `${language === 'vi' ? '/vi' : ''}/blog/a-post`);
    vi.resetModules();
    const [{ default: BlogPostPage }, { LanguageProvider }] = await Promise.all([
        import('../pages/BlogPostPage'),
        import('../contexts/LanguageContext'),
    ]);
    const body = { slug: 'a-post', title: 'A post', language, publishedAt: 0, content: { blocks: [] }, ...answer };
    vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify(body), { status: 200 }));
    const { container } = render(
        <LanguageProvider>
            <BlogPostPage />
        </LanguageProvider>,
    );
    await screen.findByRole('heading', { level: 1, name: 'A post' });
    const line = container.querySelector('.kane-post-head .eyebrow')?.textContent ?? '';
    return line.includes('#') ? line.slice(line.indexOf('#')) : '';
}

const named = (...names: string[]) => names.map((name) => ({ name }));

describe("a post's tags on its page", () => {
    it.each((['en', 'vi'] as const).flatMap((language) => posts[language].map((post) => [language, post.slug, post] as const)))(
        "%s %s: in its data file's order, from the import, where the API gives them in name order",
        async (language, slug, post) => {
            const tags = named(...[...post.tags].sort());
            expect(tags.map((t) => t.name)).not.toEqual(post.tags);
            expect(await shownTags(language, { tags, meta: metaOf(slug) })).toBe(post.tags.map((t) => `#${t}`).join('  '));
        },
    );

    it('a recorded order: the tags in that order', async () => {
        const meta = { byline: 'Kane', tagOrder: ['aws', 'nodejs', 'architecture'] };
        expect(await shownTags('en', { tags: named('architecture', 'aws', 'nodejs'), meta })).toBe(
            '#aws  #nodejs  #architecture',
        );
    });

    it.each([undefined, null, { byline: 'Kane' }, { tagOrder: 'aws,nodejs' }, { tagOrder: { 0: 'aws' } }])(
        'no recorded order (meta %j): the tags in the order the API gives, as before',
        async (meta) => {
            expect(await shownTags('en', { tags: named('nodejs', 'aws', 'architecture'), meta })).toBe(
                '#nodejs  #aws  #architecture',
            );
        },
    );

    it.each([
        [['nodejs', 'gone', 'aws', 'nodejs', 7], '#nodejs  #aws  #architecture  #react'],
        [['gone'], '#architecture  #aws  #nodejs  #react'],
        [[], '#architecture  #aws  #nodejs  #react'],
    ])('a recorded order %j that disagrees with the tags: each tag once, recorded ones first', async (tagOrder, shown) => {
        const meta = { tagOrder };
        expect(await shownTags('en', { tags: named('architecture', 'aws', 'nodejs', 'react'), meta })).toBe(shown);
    });

    it('a recorded order that leaves some tags out: those follow in the order the API gives, not by name', async () => {
        const tags = named('nodejs', 'zeta', 'aws', 'react', 'architecture');
        expect(await shownTags('en', { tags, meta: { tagOrder: ['react', 'aws'] } })).toBe(
            '#react  #aws  #nodejs  #zeta  #architecture',
        );
    });

    it('a recorded order and no tags: no tags, and the page shows', async () => {
        expect(await shownTags('en', { tags: [], meta: { tagOrder: ['aws'] } })).toBe('');
    });
});
