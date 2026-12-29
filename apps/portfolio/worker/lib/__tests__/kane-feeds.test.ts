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
import appRoutes from '../app-routes.json';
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
    '/app': 'app.html',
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

const call = (path: string, accept = '*/*', origin = SITE, method = 'GET') =>
    workerHandler.fetch!(
        new Request(`${origin}${path}`, { method, headers: { Accept: accept } }),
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

const translation = (
    postId: string,
    title: string,
    day: number,
    status = 'published',
    extra: Record<string, unknown> = {},
) =>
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
        ...extra,
    });

const SETTINGS = 'UPDATE ottablog_settings SET supported_languages = ?';
const languages = (...codes: string[]) => JSON.stringify(codes.map((code) => ({ code, name: code })));
const FILES = [
    ['/sitemap.xml', 'application/xml; charset=utf-8'],
    ['/rss.xml', 'application/rss+xml; charset=utf-8'],
    ['/vi/rss.xml', 'application/rss+xml; charset=utf-8'],
];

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

async function world() {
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
        supported_languages: languages('en', 'vi'),
        fallback_to_default: 1,
        created_at: D,
        updated_at: D,
    });
}

beforeAll(async () => {
    await world();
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
    await post('undated', 'viet-undated', 'Không ngày', 0, {
        language: 'vi',
        excerpt: 'Không ngày, tóm tắt.',
        published_at: null,
    });
    await post('other-app', 'other-app', 'OTHERAPP post', 8, { app_id: 'otta-web' });
    await translation('other-app', 'OTHERAPP bài', 8, 'published', { app_id: 'otta-web' });
}, 60_000);

describe("a post's own switch, whatever its translation's seoMeta says", () => {
    const pages = (slug: string) => [`/blog/${slug}`, `/vi/blog/${slug}`];
    const robots = async (path: string) => {
        const response = await call(path, 'text/html');
        expect(response.status, path).toBe(200);
        return /<meta name="robots" content="([^"]*)">/.exec(await response.text())?.[1];
    };
    const named = async () =>
        (await read('/sitemap.xml', 'application/xml; charset=utf-8')).urlset.url.flatMap(
            (url: { loc: string; 'xhtml:link'?: { href: string }[] }) => [
                url.loc,
                ...(url['xhtml:link'] ?? []).map(({ href }) => href),
            ],
        );

    beforeAll(async () => {
        const shared = env;
        await world();
        const editorSwitch = JSON.stringify({ noIndex: true, ogType: 'article', twitterCard: 'summary_large_image' });
        await post('vi-on-empty', 'vi-on-empty', 'Bật, bài tiếng Việt', 4, { language: 'vi', seo_meta: editorSwitch });
        await translation('vi-on-empty', 'Switch on, Vietnamese post, translation {}', 4, 'published', {
            id: 'vi-on-empty-en',
            slug: 'vi-on-empty-en',
            language: 'en',
            seo_meta: '{}',
        });
        await post('on-empty', 'on-empty', 'Switch on, translation {}', 3, { seo_meta: editorSwitch });
        await translation('on-empty', 'Bật, bản dịch {}', 3, 'published', { seo_meta: '{}' });
        await post('on-title', 'on-title', 'Switch on, translation title', 2, { seo_meta: editorSwitch });
        await translation('on-title', 'Bật, bản dịch có tiêu đề', 2, 'published', {
            seo_meta: JSON.stringify({ title: 'Tiêu đề SEO riêng' }),
        });
        await post('off-tr-on', 'off-tr-on', 'Switch off, translation noIndex', 1);
        await translation('off-tr-on', 'Tắt, bản dịch noIndex', 1, 'published', {
            seo_meta: JSON.stringify({ noIndex: true }),
        });
        return () => {
            env = shared;
        };
    }, 60_000);

    it('says noindex on both pages of a post whose switch is on, and the sitemap names neither', async () => {
        const locs = await named();
        for (const path of [...pages('on-empty'), ...pages('on-title'), ...pages('vi-on-empty')]) {
            expect(await robots(path), path).toBe('noindex');
            expect(locs, path).not.toContain(SITE + path);
        }
    });

    it('says index, follow on both pages of a post whose switch is off, and the sitemap names both', async () => {
        const locs = await named();
        for (const path of pages('off-tr-on')) {
            expect(await robots(path), path).toBe('index, follow');
            expect(locs, path).toContain(SITE + path);
        }
    });

    it('leaves every one of them in both feeds', async () => {
        for (const [path, prefix] of [
            ['/rss.xml', '/blog/'],
            ['/vi/rss.xml', '/vi/blog/'],
        ]) {
            const { rss } = await read(path, 'application/rss+xml; charset=utf-8');
            expect(
                rss.channel.item.map(({ link }: { link: string }) => link),
                path,
            ).toEqual(['vi-on-empty', 'on-empty', 'on-title', 'off-tr-on'].map((slug) => SITE + prefix + slug));
        }
    });
});

describe('the sitemap', () => {
    it('lists every public page and published post in each of its languages, and nothing else', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        expect(urlset.url.map(({ loc }: { loc: string }) => loc.slice(SITE.length)).sort()).toEqual(
            [
                ...['/', '/about', '/projects', '/experience', '/education', '/contact', '/blog', '/vi/blog'],
                ...['/blog/both', '/vi/blog/both', '/blog/english', '/blog/vi-draft', '/vi/blog/viet', '/blog/hostile'],
                '/vi/blog/viet-undated',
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

describe('a post whose slug ends in a dot and digits', () => {
    const ADDRESSES = ['/blog/qa-node-24.1', '/vi/blog/qa-node-24.1'];

    beforeAll(async () => {
        const shared = env;
        await world();
        await post('dotted', 'qa-node-24.1', 'Node 24.1 notes', 1);
        await translation('dotted', 'Ghi chú Node 24.1', 1);
        return () => {
            env = shared;
        };
    }, 60_000);

    it('is listed, and answers 200 at both its addresses, to a browser and to any other client', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        const locs = urlset.url.map(({ loc }: { loc: string }) => loc);
        for (const path of ADDRESSES) {
            expect(locs, path).toContain(SITE + path);
            for (const accept of ['text/html', '*/*']) {
                const response = await call(path, accept);
                expect(response.status, `${path} ${accept}`).toBe(200);
                expect(pageHead(await response.text()).canonical, `${path} ${accept}`).toBe(SITE + path);
            }
        }
    });

    it("answers Kane's 404 for a missing file under /blog/ or /vi/blog/", async () => {
        const notFound = readFileSync(`${import.meta.dirname}/../../../404.html`, 'utf8');
        for (const path of ['/blog/missing.png', '/vi/blog/missing.js', '/blog/qa-node-24.2']) {
            const response = await call(path);
            expect(response.status, path).toBe(404);
            expect(await response.text(), path).toBe(notFound);
        }
    });
});

describe('the feeds', () => {
    it.each([
        ['/rss.xml', 'en', ['/blog/hostile', '/blog/both', '/blog/english', '/blog/vi-draft']],
        ['/vi/rss.xml', 'vi', ['/vi/blog/both', '/vi/blog/viet', '/vi/blog/viet-undated']],
    ])('%s lists the posts published in %s, newest first, undated last, each with its own address', async (path, language, links) => {
        const { rss } = await read(path, 'application/rss+xml; charset=utf-8');
        expect(rss.channel.language).toBe(language);
        expect(rss.channel['atom:link'].href).toBe(`${SITE}${path}`);
        expect(rss.channel.item.map(({ link }: { link: string }) => link)).toEqual(links.map((link) => SITE + link));
        for (const item of rss.channel.item) {
            expect(item.guid['#text']).toBe(item.link);
            expect(item.description).toBe(`${item.title}, ${language === 'vi' ? 'tóm tắt' : 'in short'}.`);
            const dated = item.link !== `${SITE}/vi/blog/viet-undated`;
            if (dated) expect(new Date(item.pubDate).getTime()).toBeGreaterThan(D);
            expect(Object.keys(item).sort()).toEqual(['description', 'guid', 'link', ...(dated ? ['pubDate'] : []), 'title']);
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

describe("another app's translation on this app's post", () => {
    beforeAll(async () => {
        const shared = env;
        await world();
        await post('own', 'own', 'Own translation', 2);
        await translation('own', 'Bản dịch của mình', 2);
        await post('own-vi', 'own-vi', 'Bài tiếng Việt', 2, { language: 'vi' });
        await translation('own-vi', 'Own English translation', 2, 'published', { language: 'en' });
        await post('crossed', 'crossed', 'Crossed', 1);
        await translation('crossed', 'OTHERAPP bản dịch', 1, 'published', { app_id: 'otta-web' });
        await post('crossed-vi', 'crossed-vi', 'Bài khác', 1, { language: 'vi' });
        await translation('crossed-vi', 'OTHERAPP translation', 1, 'published', { language: 'en', app_id: 'otta-web' });
        return () => {
            env = shared;
        };
    }, 60_000);

    it.each([
        ['/rss.xml', ['Crossed', 'Own English translation', 'Own translation']],
        ['/vi/rss.xml', ['Bài khác', 'Bài tiếng Việt', 'Bản dịch của mình']],
    ])("%s leaves it out, and keeps the post's own language and this app's translations", async (path, titles) => {
        const { rss } = await read(path, 'application/rss+xml; charset=utf-8');
        expect(rss.channel.item.map(({ title }: { title: string }) => title).sort(), path).toEqual(titles);
    });
});

describe('a post whose "Hide from search engines (noindex)" switch is on', () => {
    const HIDDEN = ['/blog/hidden', '/vi/blog/hidden'];
    const SHOWN = ['/blog/shown', '/vi/blog/shown'];
    const robots = async (path: string) => {
        const response = await call(path, 'text/html');
        expect(response.status, path).toBe(200);
        return /<meta name="robots" content="([^"]*)">/.exec(await response.text())?.[1];
    };
    const sitemapLocs = async () =>
        (await read('/sitemap.xml', 'application/xml; charset=utf-8')).urlset.url.flatMap(
            (url: { loc: string; 'xhtml:link'?: { href: string }[] }) => [
                url.loc,
                ...(url['xhtml:link'] ?? []).map(({ href }) => href),
            ],
        );
    const switchOn = (on: boolean) =>
        env.OBCF_D1.prepare('UPDATE posts SET seo_meta = ? WHERE id = ?')
            .bind(JSON.stringify({ noIndex: on }), 'hidden')
            .run();

    beforeAll(async () => {
        const shared = env;
        await world();
        await post('hidden', 'hidden', 'Hidden from search', 2, { seo_meta: JSON.stringify({ noIndex: true }) });
        await translation('hidden', 'Ẩn khỏi tìm kiếm', 2);
        await post('shown', 'shown', 'Shown to search', 1);
        await translation('shown', 'Hiện với tìm kiếm', 1);
        return () => {
            env = shared;
        };
    }, 60_000);

    it('is still listed by both feeds: a feed is not a search engine', async () => {
        for (const [path, links] of [
            ['/rss.xml', ['/blog/hidden', '/blog/shown']],
            ['/vi/rss.xml', ['/vi/blog/hidden', '/vi/blog/shown']],
        ] as const) {
            const { rss } = await read(path, 'application/rss+xml; charset=utf-8');
            expect(
                rss.channel.item.map(({ link }: { link: string }) => link),
                path,
            ).toEqual(links.map((link) => SITE + link));
        }
    });

    it('says noindex in its first HTML in each language, and the sitemap names neither address', async () => {
        for (const path of HIDDEN) expect(await robots(path), path).toBe('noindex');
        const locs = await sitemapLocs();
        for (const path of HIDDEN) expect(locs, path).not.toContain(SITE + path);
    });

    it('leaves another post as it was, and with the switch off is as any post', async () => {
        for (const path of SHOWN) expect(await robots(path), path).toBe('index, follow');
        expect(await sitemapLocs()).toEqual(expect.arrayContaining(SHOWN.map((path) => SITE + path)));
        await switchOn(false);
        try {
            for (const path of HIDDEN) expect(await robots(path), path).toBe('index, follow');
            expect(await sitemapLocs()).toEqual(expect.arrayContaining(HIDDEN.map((path) => SITE + path)));
        } finally {
            await switchOn(true);
        }
    });
});

describe('every file', () => {
    it('is sent with Cache-Control: public, max-age=3600 for GET and HEAD, and a failure is not', async () => {
        for (const [path] of FILES) {
            for (const method of ['GET', 'HEAD']) {
                const response = await call(path, '*/*', SITE, method);
                expect(response.status, `${method} ${path}`).toBe(200);
                expect(response.headers.get('Cache-Control'), `${method} ${path}`).toBe('public, max-age=3600');
            }
        }
        await env.OBCF_D1.exec('ALTER TABLE posts RENAME TO posts_off');
        try {
            for (const [path] of FILES) {
                const response = await call(path);
                expect(response.status, path).toBe(500);
                expect(response.headers.get('Cache-Control'), path).toBe('no-store');
            }
        } finally {
            await env.OBCF_D1.exec('ALTER TABLE posts_off RENAME TO posts');
        }
    });

    it('names https://kanenguyen.com, whatever host the request came to', async () => {
        for (const [path] of FILES) {
            const text = await (await call(path, '*/*', 'https://preview.example.workers.dev')).text();
            const origins = new Set(text.match(/https?:\/\/[^/"<]+/g));
            for (const namespace of ['http://www.sitemaps.org', 'http://www.w3.org']) origins.delete(namespace);
            expect([...origins], path).toEqual([SITE]);
        }
    });

    it('lists no translation in a language the settings do not support', async () => {
        await env.OBCF_D1.prepare(SETTINGS).bind(languages('en')).run();
        try {
            const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
            const locs = urlset.url.map(({ loc }: { loc: string }) => loc.slice(SITE.length));
            expect(locs).not.toContain('/vi/blog/both');
            expect(locs).toContain('/vi/blog/viet');
            const { rss } = await read('/vi/rss.xml', 'application/rss+xml; charset=utf-8');
            expect(rss.channel.item.map(({ link }: { link: string }) => link.slice(SITE.length))).toEqual([
                '/vi/blog/viet',
                '/vi/blog/viet-undated',
            ]);
        } finally {
            await env.OBCF_D1.prepare(SETTINGS).bind(languages('en', 'vi')).run();
        }
    });
});

describe('with the settings cut to en, a Vietnamese post with an English translation', () => {
    beforeAll(async () => {
        await world();
        await post('viet-first', 'viet-first', 'Viết trước', 1, { language: 'vi' });
        await translation('viet-first', 'Written first', 2, 'published', {
            id: 'viet-first-en',
            slug: 'viet-first-en',
            language: 'en',
        });
        await env.OBCF_D1.prepare(SETTINGS).bind(languages('en')).run();
    }, 60_000);

    it('names the same languages in the sitemap as on each of its pages, and each answers 200', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        const own = urlset.url.filter(({ loc }: { loc: string }) => loc.endsWith('/blog/viet-first'));
        expect(own.map(({ loc }: { loc: string }) => loc).sort()).toEqual([
            `${SITE}/blog/viet-first`,
            `${SITE}/vi/blog/viet-first`,
        ]);
        for (const url of own) {
            const response = await call(url.loc.slice(SITE.length), 'text/html');
            expect(response.status, url.loc).toBe(200);
            expect(pageHead(await response.text()).alternates, url.loc).toEqual(alternates(url['xhtml:link']));
        }
    });
});

describe('robots.txt', () => {
    it("is the current site's, keeping crawlers out of /admin and pointing at the sitemap", () => {
        expect(readFileSync(`${import.meta.dirname}/../../../public/robots.txt`, 'utf8')).toBe(
            'User-agent: *\nAllow: /\n\nDisallow: /admin\nDisallow: /private\nDisallow: /api/\n\n' +
                'Sitemap: https://kanenguyen.com/sitemap.xml\n',
        );
    });
});

describe('the first HTML of every route', () => {
    const head = (html: string) => ({
        title: /<title>([^<]*)<\/title>/.exec(html)?.[1],
        robots: [
            ...new Set(
                [...html.matchAll(/<meta\b[^>]*>/gi)]
                    .map(([tag]) => tag)
                    .filter((tag) => /\sname\s*=\s*["']?robots["'\s/>]/i.test(tag))
                    .map((tag) => /\scontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag)?.slice(1).join('')),
            ),
        ],
    });
    const file = (name: string) => readFileSync(`${import.meta.dirname}/../../../${name}`, 'utf8');
    const html = async (path: string, status = 200) => {
        const response = await call(path, 'text/html');
        expect(response.status, path).toBe(status);
        return head(await response.text());
    };
    const KANE = ['/', '/blog', '/blog/$slug'];
    const K25 = [
        '/blog/archive/$year',
        '/blog/archive/$year/$month',
        '/blog/author/$authorId',
        '/blog/category/$slug',
        '/blog/series/$slug',
        '/blog/tag/$slug',
    ];

    beforeAll(async () => {
        await world();
        await post('page', 'page', 'A page', 1);
        await translation('page', 'Một trang', 1);
    }, 60_000);

    it('of the shell is titled with the name the home page is titled with first, and says noindex', () => {
        const shell = head(file('app.html'));
        expect(shell.title).toBe('Kha (Kane) Nguyen');
        expect(head(file('index.html')).title?.startsWith(`${shell.title} — `)).toBe(true);
        expect(shell.robots, 'every robots tag of the shell').toEqual(['noindex']);
        expect(file('app.html')).toContain('<meta name="robots" content="noindex">');
    });

    it("says the shell's noindex on every route the Worker gives the shell, and on none of Kane's pages", async () => {
        const shell = { title: 'Kha (Kane) Nguyen', robots: ['noindex'] };
        const shown = { robots: ['index, follow'] };
        const notFound = head(file('404.html'));
        expect(notFound.robots, "every robots tag of Kane's 404").toEqual(['noindex, nofollow']);
        for (const route of appRoutes) {
            const path = route.replace(/\$[^/]*/g, 'page');
            if (KANE.includes(route)) expect(await html(path), path).toMatchObject(shown);
            else if (K25.includes(route)) expect(await html(path, 404), path).toEqual(notFound);
            else expect(await html(path), path).toEqual(shell);
        }
        for (const path of ['/about', '/projects', '/experience', '/education', '/contact', '/vi/blog', '/vi/blog/page']) {
            expect(await html(path), path).toMatchObject(shown);
        }
        expect(await html('/no-such-page', 404)).toEqual(notFound);
        expect(notFound.title).not.toBe(shell.title);
    });

});

describe('with more than 25 public posts', () => {
    const cap = (i: number) => `cap-${String(i).padStart(2, '0')}`;
    const links = (prefix: string, numbers: number[]) => numbers.map((i) => `${prefix}${cap(i)}`);
    const odd = Array.from({ length: 13 }, (_, k) => 27 - 2 * k).filter((i) => i !== 5);

    beforeAll(async () => {
        await world();
        for (let i = 1; i <= 27; i++) await post(cap(i), cap(i), `Capped ${i}`, i);
        for (const i of odd) await translation(cap(i), `Giới hạn ${i}`, i + 0.5);
        await translation(cap(5), 'Giới hạn 5, dịch sau', 28.5);
        await translation(cap(2), 'Giới hạn 2', 2.5);
        await translation(cap(1), 'Giới hạn 1, dịch hôm nay', 60);
        await translation(cap(4), 'Plafonné 4, traduction française', 4.5, 'published', {
            id: 'cap-04-fr',
            slug: 'cap-04-fr',
            language: 'fr',
        });
        await post('cap-undated', 'cap-undated', 'Capped undated', 0, { published_at: null });
        await post('cap-locked', 'cap-locked', 'LOCKED capped', 40, { is_protected: 1 });
        await post('cap-draft', 'cap-draft', 'DRAFT capped', 41, { status: 'draft' });
        await post('cap-log', 'cap-log', 'CHANGELOG capped', 42, { content_type: 'changelog' });
        for (const [id, day] of [['cap-locked', 50], ['cap-draft', 51], ['cap-log', 52]] as const) {
            await translation(id, `NOT PUBLIC ${id}`, day);
        }
    }, 60_000);

    const items = async (path: string) =>
        (await read(path, 'application/rss+xml; charset=utf-8')).rss.channel.item.map(({ link }: { link: string }) =>
            link.slice(SITE.length),
        );

    it('/rss.xml holds the 25 newest public posts in order, not the 26th; a protected post, a draft and a changelog entry take no place', async () => {
        expect(await items('/rss.xml')).toEqual(links('/blog/', Array.from({ length: 25 }, (_, k) => 27 - k)));
    });

    it('/vi/rss.xml lists, of the 25 newest public posts, only those translated, by the translation date: fewer than 25, though older translated posts exist (chosen)', async () => {
        expect(await items('/vi/rss.xml')).toEqual(links('/vi/blog/', [5, ...odd]));
    });

    it('a translation published today for a post older than the 25 newest is in no feed (chosen)', async () => {
        expect(await items('/vi/rss.xml')).not.toContain(`/vi/blog/${cap(1)}`);
        expect(await items('/rss.xml')).not.toContain(`/blog/${cap(1)}`);
    });

    it('a post among the 25 newest whose only translation is in a third language is in neither feed at that title', async () => {
        const { results } = await env.OBCF_D1.prepare(
            'SELECT language, status, app_id, title FROM post_translations WHERE post_id = ?',
        )
            .bind(cap(4))
            .all();
        expect(results, 'the French translation is there, and is the only one').toEqual([
            { language: 'fr', status: 'published', app_id: 'portfolio', title: 'Plafonné 4, traduction française' },
        ]);
        expect(await items('/vi/rss.xml')).not.toContain(`/vi/blog/${cap(4)}`);
        for (const path of ['/rss.xml', '/vi/rss.xml']) {
            expect(await (await call(path)).text(), path).not.toContain('traduction française');
        }
    });

    it('keeps every published post in each of its languages in the sitemap', async () => {
        const { urlset } = await read('/sitemap.xml', 'application/xml; charset=utf-8');
        const locs = urlset.url.map(({ loc }: { loc: string }) => loc.slice(SITE.length));
        expect(locs.filter((loc: string) => loc.startsWith('/blog/')).length).toBe(28);
        expect(locs.filter((loc: string) => loc.startsWith('/vi/blog/')).length).toBe(15);
        expect(locs).toContain(`/vi/blog/${cap(1)}`);
        expect(locs).toContain(`/vi/blog/${cap(2)}`);
    });
});

describe('the feed links', () => {
    beforeAll(async () => {
        await world();
        await post('linked', 'linked', 'Linked', 1);
        await translation('linked', 'Có liên kết', 1);
    }, 60_000);

    it.each([
        ['/blog', '/rss.xml'],
        ['/vi/blog', '/vi/rss.xml'],
        ['/blog/linked', '/rss.xml'],
        ['/vi/blog/linked', '/vi/rss.xml'],
    ])('%s links once, in its first HTML, to the feed of its language', async (path, feed) => {
        const response = await call(path, 'text/html');
        expect(response.status).toBe(200);
        const html = await response.text();
        const feeds = [...html.matchAll(/<link\b[^>]*>/gi)]
            .map(([tag]) => tag)
            .filter((tag) => /\stype\s*=\s*["']?\s*application\/(?:(?:rss|atom|rdf)\+xml|feed\+json)\b/i.test(tag));
        expect(feeds.map((tag) => /\shref\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1])).toEqual([SITE + feed]);
    });
});

describe("a writer post's items in the feeds", () => {
    const before: Record<string, string> = {};
    const text = async (path: string) => (await call(path)).text();

    beforeAll(async () => {
        await world();
        await post('kanes', 'kanes', "Kane's post", 1);
        await translation('kanes', 'Bài của Kane', 1);
        await insert('users', { id: 'kane', email: 'kane@example.com', name: 'Kane', created_at: D, updated_at: D });
        await env.OBCF_D1.exec(readFileSync(`${import.meta.dirname}/../../../db/agent-author.sql`, 'utf8'));
        before['/rss.xml'] = await text('/rss.xml');
        before['/vi/rss.xml'] = await text('/vi/rss.xml');
        await post('written', 'written', 'A writer post', 2, { author_id: 'ai-writer' });
        await translation('written', 'Bài của người viết', 2);
    }, 60_000);

    it.each([
        ['/rss.xml', '/blog/written'],
        ['/vi/rss.xml', '/vi/blog/written'],
    ])("%s names the agent as the item's author, as RSS 2.0 asks, and leaves every other byte as it was", async (path, link) => {
        const agent = await env.OBCF_D1.prepare("SELECT email, name FROM users WHERE id = 'ai-writer'").first<{ email: string; name: string }>();
        const { rss } = await read(path, 'application/rss+xml; charset=utf-8');
        const items = rss.channel.item as { link: string; author?: string }[];
        expect(items.map((item) => [item.link.slice(SITE.length), item.author])).toEqual([
            [link, `${agent?.email} (${agent?.name})`],
            [link.replace('written', 'kanes'), undefined],
        ]);
        const after = (await text(path)).split('\n').filter((line) => !line.includes(`<link>${SITE}${link}</link>`));
        expect(after.join('\n')).toBe(before[path]);
    });
});
