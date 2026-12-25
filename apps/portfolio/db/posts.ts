import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { BlogPost } from '../src/kane/types/blog';

export type Language = 'en' | 'vi';
export type Headings = Record<'overview' | 'architectureOverview' | 'implementation' | 'results', string>;
type Value = string | number | null;

const LANGUAGES = [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
];
export const AI_LINE: Record<Language, string> = { en: 'Written by AI.', vi: 'Bài này do AI viết.' };
export const BYLINE = 'Kane';
const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(APP, 'db', 'generated', 'posts.sql');

const text = (raw: string) => raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const quote = (value: Value) =>
    value === null ? 'NULL' : typeof value === 'number' ? String(value) : `'${value.replace(/'/g, "''")}'`;
const insert = (table: string, row: Record<string, Value>) =>
    `INSERT INTO "${table}" (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(quote).join(', ')});`;

export function postBlocks(post: BlogPost, headings: Headings, language: Language) {
    const header = (raw: string) => ({ type: 'header', data: { text: text(raw), level: 2 } });
    const paragraph = (raw: string) => ({ type: 'paragraph', data: { text: text(raw) } });
    const list = (style: 'ordered' | 'unordered', items: string[]) => ({
        type: 'list',
        data: { style, items: items.map((content) => ({ content, items: [] })) },
    });
    const { architecture } = post;
    return [
        header(headings.overview),
        paragraph(post.overview),
        header(headings.architectureOverview),
        paragraph(architecture.summary),
        architecture.diagram
            ? {
                  type: 'image',
                  data: {
                      image: `/diagrams/${post.slug}.${language}.light.svg`,
                      alt: [architecture.summary, ...architecture.components.map((c) => `${c.name}. ${c.description}`)].join(' '),
                  },
              }
            : list(
                  'ordered',
                  architecture.components.map(({ name, description }) => `<b>${text(name)}</b><br>${text(description)}`),
              ),
        header(headings.implementation),
        list('ordered', post.implementation.map(text)),
        header(headings.results),
        list('unordered', post.results.map(text)),
        paragraph(AI_LINE[language]),
    ].map((block, i) => ({ id: `${post.slug}-${i + 1}`, ...block }));
}

export function postsSql(posts: Record<Language, BlogPost[]>, headings: Record<Language, Headings>): string {
    const content = (post: BlogPost, language: Language) =>
        JSON.stringify({ blocks: postBlocks(post, headings[language], language) });
    const times = posts.en.map((post) => Date.parse(`${post.date}T00:00:00Z`));
    const first = Math.min(...times);
    const blog = `app_id = 'portfolio' AND organization_id IS NULL`;
    const lines = [
        `INSERT INTO "ottablog_settings" (id, app_id, organization_id, default_language, supported_languages, fallback_to_default, created_at, updated_at) SELECT 'kane-blog-settings', 'portfolio', NULL, 'en', ${quote(JSON.stringify(LANGUAGES))}, 1, ${first}, ${first} WHERE NOT EXISTS (SELECT 1 FROM "ottablog_settings" WHERE ${blog});`,
        `UPDATE "ottablog_settings" SET supported_languages = json_insert(coalesce(supported_languages, '[]'), '$[#]', json(${quote(JSON.stringify(LANGUAGES[1]))})) WHERE ${blog} AND NOT EXISTS (SELECT 1 FROM json_each(coalesce(supported_languages, '[]')) WHERE json_extract(value, '$.code') = 'vi');`,
        ...[...new Set(posts.en.flatMap((post) => post.tags))].sort().map((tag) =>
            insert('post_tags', {
                id: `kane-tag-${tag}`,
                name: tag,
                slug: tag,
                app_id: 'portfolio',
                organization_id: null,
                type: 'post',
                created_at: first,
            }),
        ),
    ];
    posts.en.forEach((post, i) => {
        const vi = posts.vi.find((other) => other.slug === post.slug);
        if (!vi || vi.date !== post.date || vi.tags.join() !== post.tags.join()) {
            throw new Error(`${post.slug}: no Vietnamese post with the same date and tags`);
        }
        const id = `kane-post-${post.slug}`;
        const at = times[i];
        lines.push(
            insert('posts', {
                id,
                title: post.title,
                slug: post.slug,
                language: 'en',
                excerpt: post.excerpt,
                content: content(post, 'en'),
                content_type: 'blog',
                status: 'published',
                meta: JSON.stringify({ byline: BYLINE, tagOrder: post.tags }),
                author_id: null,
                organization_id: null,
                user_id: null,
                app_id: 'portfolio',
                published_at: at,
                created_at: at,
                updated_at: at,
            }),
            insert('post_translations', {
                id: `${id}-vi`,
                post_id: id,
                language: 'vi',
                title: vi.title,
                slug: `${post.slug}-vi`,
                excerpt: vi.excerpt,
                content: content(vi, 'vi'),
                status: 'published',
                app_id: 'portfolio',
                organization_id: null,
                published_at: at,
                created_at: at,
                updated_at: at,
            }),
            ...post.tags.map((tag) =>
                insert('post_tag_links', { id: `${id}-${tag}`, post_id: id, tag_id: `kane-tag-${tag}`, created_at: at }),
            ),
        );
    });
    return `${lines.join('\n')}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const load = (path: string) => import(pathToFileURL(join(APP, 'src', 'kane', path)).href);
    const [{ blogPostsEn }, { blogPostsVi }, { strings }] = await Promise.all([
        load('data/blog.en.ts'),
        load('data/blog.vi.ts'),
        load('i18n/strings.ts'),
    ]);
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, postsSql({ en: blogPostsEn, vi: blogPostsVi }, { en: strings.en.blog, vi: strings.vi.blog }));
    console.log(`db/generated/posts.sql: ${blogPostsEn.length} posts`);
}
