// @vitest-environment node
/// <reference path="../../../ottabase/__tests__/node-sqlite.d.ts" />
import { createD1Driver } from '@ottabase/db/drizzle-d1';
import { autoInit } from '@ottabase/ottaorm';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import workerHandler from '../../../cloudflare-worker';
import { memoryKv, sqliteD1 } from '../../../ottabase/__tests__/sqlite-d1';
import { getAllSchemas } from '../../../ottabase/db/schemas-helper';
import { buildAppMigrations } from '../../../ottabase/migrations';
import { packages } from '../../../ottabase/packages';
import { invalidatePlatformStateCache, KV_PLATFORM_STATE_KEY } from '../../bootstrap';

const SITE = 'https://kanenguyen.com';
const D = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;
const HOSTILE = 'Tom & "Jerry" <3> \u0000it\'s';
const PAGES: Record<string, string> = {
    '/': 'index.html',
    '/about': 'about.html',
    '/projects': 'projects.html',
    '/experience': 'experience.html',
    '/education': 'education.html',
    '/contact': 'contact.html',
    '/blog': 'blog.html',
    '/blog-post': 'blog-post.html',
    '/404': '404.html',
};

let env: CloudflareEnv;
const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    isArray: (name) => ['url', 'xhtml:link', 'item'].includes(name),
});

const assets = {
    fetch: async (input: Request | URL) => {
        const file = PAGES[new URL(input instanceof Request ? input.url : input).pathname];
        if (!file) return new Response(null, { status: 404 });
        const html = readFileSync(`${import.meta.dirname}/../../../${file}`, 'utf8');
        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    },
};

const call = (path: string, accept = '*/*') =>
    workerHandler.fetch!(
        new Request(`${SITE}${path}`, { headers: { Accept: accept } }),
        env,
        { waitUntil: () => undefined, passThroughOnException: () => undefined } as unknown as ExecutionContext,
    );

const insert = (table: string, row: Record<string, unknown>) =>
    env.OBCF_D1.prepare(
        `INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.keys(row).map(() => '?').join(', ')})`,
    )
        .bind(...Object.values(row))
        .run();

const post = (id: string, slug: string, title: string, day: number, extra: Record<string, unknown> = {}) =>
    insert('posts', {
        id,
        slug,
        title,
        excerpt: `${title}, in short.`,
        content: JSON.stringify({ blocks: [{ type: 'paragraph', data: { text: `BODY of ${id}` } }] }),
        language: 'en',
        content_type: 'blog',
        status: 'published',
        app_id: 'portfolio',
        published_at: D + day * DAY,
        is_protected: 0,
        created_at: D,
        updated_at: D,
        ...extra,
    });

const translation = (postId: string, title: string, day: number, status = 'published') =>
    insert('post_translations', {
        id: `${postId}-vi`,
        post_id: postId,
        language: 'vi',
        slug: `${postId}-vi`,
        title,
        excerpt: `${title}, tóm tắt.`,
        content: JSON.stringify({ blocks: [{ type: 'paragraph', data: { text: `BODY of ${postId}-vi` } }] }),
        status,
        app_id: 'portfolio',
        published_at: D + day * DAY,
        created_at: D,
        updated_at: D,
    });

async function read(path: string, type: string) {
    const response = await call(path);
    expect(response.status, path).toBe(200);
    expect(response.headers.get('Content-Type'), path).toBe(type);
    const text = await response.text();
    expect(XMLValidator.validate(text), path).toBe(true);
    return parser.parse(text);
}

const alternates = (links: { hreflang: string; href: string }[] = []) =>
    Object.fromEntries(links.map(({ hreflang, href }) => [hreflang, href]));

const pageHead = (html: string) => ({
    lang: /<html lang="([^"]*)"/.exec(html)?.[1],
    canonical: /<link rel="canonical" href="([^"]*)">/.exec(html)?.[1],
    alternates: Object.fromEntries(
        [...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)">/g)].map(([, code, href]) => [
            code,
            href,
        ]),
    ),
});

beforeAll(async () => {
    const d1 = sqliteD1();
    const kv = memoryKv();
    await kv.put(KV_PLATFORM_STATE_KEY, 'READY');
    invalidatePlatformStateCache();
    env = { OBCF_D1: d1, OBCF_KV: kv, OBCF_ASSETS: assets, ENVIRONMENT: 'production' } as unknown as CloudflareEnv;
    const result = await autoInit({
        driver: createD1Driver(d1),
        schema: getAllSchemas(),
        customMigrations: buildAppMigrations(),
        suppressIndexes: packages.suppressIndexes(),
        verbose: false,
    });
    expect(result.details.errors).toEqual([]);
    await insert('ottablog_settings', {
        id: 'settings',
        app_id: 'portfolio',
        default_language: 'en',
        supported_languages: JSON.stringify([
            { code: 'en', name: 'English' },
            { code: 'vi', name: 'Vietnamese' },
        ]),
        fallback_to_default: 1,
        created_at: D,
        updated_at: D,
    });
    await post('both', 'both', 'Both languages', 5);
    await translation('both', 'Cả hai ngôn ngữ', 6);
    await post('english', 'english', 'English only', 4);
    await post('vi-draft', 'vi-draft', 'Vietnamese still a draft', 3);
    await translation('vi-draft', 'Bản nháp', 3, 'draft');
    await post('locked', 'locked', 'LOCKED post', 2, { is_protected: 1, password_hint: 'LOCKED hint' });
    await translation('locked', 'LOCKED bài', 2);
    await post('draft', 'draft', 'DRAFT post', 1, { status: 'draft', published_at: null });
    await post('changelog', 'changelog', 'CHANGELOG entry', 1, { content_type: 'changelog' });
    await post('viet', 'viet', 'Chỉ tiếng Việt', 1, { language: 'vi', excerpt: 'Chỉ tiếng Việt, tóm tắt.' });
    await post('hostile', 'hostile', HOSTILE, 7);
}, 60_000);

describe('the sitemap', () => {
    it('lists every public page and published post in each of its languages, and nothing else', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        expect(urlset.url.map(({ loc }: { loc: string }) => loc.slice(SITE.length)).sort()).toEqual(
            [
                ...['/', '/about', '/projects', '/experience', '/education', '/contact', '/blog', '/vi/blog'],
                ...['/blog/both', '/vi/blog/both', '/blog/english', '/blog/vi-draft', '/vi/blog/viet', '/blog/hostile'],
            ].sort(),
        );
    });

    it('has every alternate returned by its partner, with x-default on the English address', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        const byLoc = new Map(urlset.url.map((url: { loc: string }) => [url.loc, url]));
        for (const url of urlset.url) {
            const own = alternates(url['xhtml:link']);
            for (const [code, href] of Object.entries(own)) {
                if (code === 'x-default') continue;
                expect(byLoc.has(href), `${url.loc} names ${href}`).toBe(true);
                expect(alternates((byLoc.get(href) as typeof url)['xhtml:link']), `${href} names ${url.loc}`).toEqual(own);
            }
            if (own.en) expect(own['x-default'], url.loc).toBe(own.en);
        }
    });

    it('agrees with each page: it answers 200 in the language it claims, with the same canonical and alternates', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        for (const url of urlset.url) {
            const response = await call(url.loc.slice(SITE.length), 'text/html');
            expect(response.status, url.loc).toBe(200);
            const head = pageHead(await response.text());
            const own = alternates(url['xhtml:link']);
            expect(head.canonical, url.loc).toBe(url.loc);
            expect(head.alternates, url.loc).toEqual(own);
            const claimed = Object.keys(own).find((code) => code !== 'x-default' && own[code] === url.loc);
            expect(head.lang, url.loc).toBe(claimed ?? 'en');
        }
    });
});

describe('the feeds', () => {
    it.each([
        ['/rss.xml', 'en', ['/blog/hostile', '/blog/both', '/blog/english', '/blog/vi-draft']],
        ['/vi/rss.xml', 'vi', ['/vi/blog/both', '/vi/blog/viet']],
    ])('%s lists the posts published in %s, newest first, each with its own address', async (path, language, links) => {
        const { rss } = await read(path, 'application/rss+xml; charset=utf-8');
        expect(rss.channel.language).toBe(language);
        expect(rss.channel['atom:link'].href).toBe(`${SITE}${path}`);
        expect(rss.channel.item.map(({ link }: { link: string }) => link)).toEqual(links.map((link) => SITE + link));
        for (const item of rss.channel.item) {
            expect(item.guid['#text']).toBe(item.link);
            expect(item.description).toBe(`${item.title}, ${language === 'vi' ? 'tóm tắt' : 'in short'}.`);
            expect(new Date(item.pubDate).getTime()).toBeGreaterThan(D);
            expect(Object.keys(item).sort()).toEqual(['description', 'guid', 'link', 'pubDate', 'title']);
        }
    });

    it("keeps a title's text, less what XML cannot hold, and no body", async () => {
        const response = await call('/rss.xml');
        const text = await response.text();
        expect(parser.parse(text).rss.channel.item[0].title).toBe(HOSTILE.replace('\u0000', ''));
        expect(text).not.toContain('BODY');
        expect((await read('/vi/rss.xml', 'application/rss+xml; charset=utf-8')).rss.channel.item[0].title).toBe(
            'Cả hai ngôn ngữ',
        );
    });
});
