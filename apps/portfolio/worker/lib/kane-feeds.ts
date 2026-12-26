import { OttablogSettings, Post, PostTranslation } from '@ottabase/ottablog';
import { User } from '@ottabase/ottaorm/models';
import { getOttabaseConfig } from '../../ottabase/config.loader';
import { blogPath, type BlogLanguage } from '../../src/kane/lib/blog-address';
import { feedAddress, hiddenFromSearch, SITE_ORIGIN, VI_LIST_DESCRIPTION } from './blog-seo-inject';
import { WRITER_AUTHOR_ID } from './blog-writer';
import { ensureDbConnection } from './db-utils';

const PAGES = ['/', '/about', '/projects', '/experience', '/education', '/contact'];
const LANGUAGES: BlogLanguage[] = ['en', 'vi'];
const FEED_ITEMS = 25;
const FEED_TITLE = 'Blog | Kha (Kane) Nguyen (KaneNguyen03)';
const FEED_DESCRIPTION: Record<BlogLanguage, string> = {
    en: 'Notes, deep dives and architectural decisions from Kha (Kane) Nguyen.',
    vi: VI_LIST_DESCRIPTION,
};
const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

interface Version {
    title: string;
    excerpt: string | null;
    publishedAt: unknown;
}

interface PublicPost {
    slug: string;
    versions: Map<BlogLanguage, Version>;
}

type Row = { get(key: string): unknown };
type FeedItem = Version & { slug: string; author: string | null };

const xml = (text: string) => text.replace(NOT_XML, '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const address = (language: BlogLanguage, slug?: string) => SITE_ORIGIN + blogPath(language, slug);
const version = (row: Row): Version => ({
    title: String(row.get('title')),
    excerpt: (row.get('excerpt') as string | null) ?? null,
    publishedAt: row.get('publishedAt'),
});
const supportedCodes = (settings: OttablogSettings | null) =>
    new Set((settings?.config().supportedLanguages ?? [{ code: 'en' }]).map(({ code }) => code));

async function publicPosts(env: CloudflareEnv): Promise<PublicPost[]> {
    ensureDbConnection(env);
    const { appId } = getOttabaseConfig(env);
    const [settings, posts, translations] = await Promise.all([
        OttablogSettings.forScopeOrPlatform({ appId }),
        Post.where(
            { status: 'published', appId, contentType: { $ne: 'changelog' } },
            { select: ['id', 'slug', 'language', 'title', 'excerpt', 'publishedAt', 'isProtected', 'seoMeta'] },
        ),
        PostTranslation.where(
            { status: 'published', appId },
            { select: ['postId', 'language', 'title', 'excerpt', 'publishedAt'] },
        ),
    ]);
    const supported = supportedCodes(settings);
    const translated = new Map(
        translations
            .filter((row) => supported.has(row.get('language') as string))
            .map((row) => [`${row.get('postId')} ${row.get('language')}`, row]),
    );
    return posts
        .filter((post) => !post.get('isProtected') && !hiddenFromSearch(post.get('seoMeta')))
        .map((post) => {
            const base = post.get('language') ?? 'en';
            const versions = new Map<BlogLanguage, Version>();
            for (const language of LANGUAGES) {
                const row = language === base ? post : translated.get(`${post.get('id')} ${language}`);
                if (row) versions.set(language, version(row));
            }
            return { slug: String(post.get('slug')), versions };
        });
}

async function feedItems(env: CloudflareEnv, language: BlogLanguage): Promise<FeedItem[]> {
    ensureDbConnection(env);
    const { appId } = getOttabaseConfig(env);
    const [settings, posts] = await Promise.all([
        OttablogSettings.forScopeOrPlatform({ appId }),
        Post.where(
            { status: 'published', appId, contentType: { $ne: 'changelog' }, isProtected: false },
            {
                select: ['id', 'slug', 'language', 'title', 'excerpt', 'publishedAt', 'authorId'],
                orderBy: 'publishedAt',
                orderDirection: 'desc',
                limit: FEED_ITEMS,
            },
        ),
    ]);
    const others = posts.filter((post) => post.get('language') !== language).map((post) => post.get('id'));
    const translations =
        supportedCodes(settings).has(language) && others.length
            ? await PostTranslation.where(
                  { postId: others, language },
                  { select: ['postId', 'status', 'appId', 'title', 'excerpt', 'publishedAt'] },
              )
            : [];
    const translated = new Map(
        translations
            .filter((row) => row.get('status') === 'published' && row.get('appId') === appId)
            .map((row) => [row.get('postId'), row]),
    );
    const writer = posts.some((post) => post.get('authorId') === WRITER_AUTHOR_ID) ? await User.find(WRITER_AUTHOR_ID) : null;
    const agent = writer ? `${writer.get('email')} (${writer.get('name')})` : null;
    return posts.flatMap((post) => {
        const row = post.get('language') === language ? post : translated.get(post.get('id'));
        const author = post.get('authorId') === WRITER_AUTHOR_ID ? agent : null;
        return row ? [{ slug: String(post.get('slug')), author, ...version(row) }] : [];
    });
}

function sitemap(posts: PublicPost[]): string {
    const groups = [
        new Map(LANGUAGES.map((language) => [language, address(language)])),
        ...posts.map(({ slug, versions }) => new Map([...versions.keys()].map((code) => [code, address(code, slug)]))),
    ];
    const urls = [
        ...PAGES.map((path) => `<url><loc>${xml(SITE_ORIGIN + path)}</loc></url>`),
        ...groups.flatMap((group) => {
            const english = group.get('en');
            const links = [...group, ...(english ? [['x-default', english]] : [])]
                .map(([code, href]) => `<xhtml:link rel="alternate" hreflang="${code}" href="${xml(href)}"/>`)
                .join('');
            return [...group.values()].map((loc) => `<url><loc>${xml(loc)}</loc>${links}</url>`);
        }),
    ];
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
        ...urls,
        '</urlset>\n',
    ].join('\n');
}

function feed(language: BlogLanguage, candidates: FeedItem[]): string {
    const items = candidates
        .map((item) => ({ ...item, date: new Date((item.publishedAt ?? Number.NaN) as number) }))
        .sort((a, b) => (b.date.getTime() || 0) - (a.date.getTime() || 0))
        .map(({ slug, title, excerpt, date, author }) => {
            const link = xml(address(language, slug));
            const pubDate = Number.isNaN(date.getTime()) ? '' : `<pubDate>${date.toUTCString()}</pubDate>`;
            const byline = author ? `<author>${xml(author)}</author>` : '';
            const description = excerpt ? `<description>${xml(excerpt)}</description>` : '';
            return `<item><title>${xml(title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid>${pubDate}${byline}${description}</item>`;
        });
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '<channel>',
        `<title>${xml(FEED_TITLE)}</title>`,
        `<link>${xml(address(language))}</link>`,
        `<description>${xml(FEED_DESCRIPTION[language])}</description>`,
        `<language>${language}</language>`,
        `<atom:link href="${xml(feedAddress(language))}" rel="self" type="application/rss+xml"/>`,
        ...items,
        '</channel>',
        '</rss>\n',
    ].join('\n');
}

const RSS = 'application/rss+xml; charset=utf-8';
const FILES: Record<string, [string, (env: CloudflareEnv) => Promise<string>]> = {
    '/sitemap.xml': ['application/xml; charset=utf-8', async (env) => sitemap(await publicPosts(env))],
    '/rss.xml': [RSS, async (env) => feed('en', await feedItems(env, 'en'))],
    '/vi/rss.xml': [RSS, async (env) => feed('vi', await feedItems(env, 'vi'))],
};

export async function siteFile(pathname: string, env: CloudflareEnv): Promise<Response | null> {
    const file = FILES[pathname];
    if (!file) return null;
    const [type, build] = file;
    return new Response(await build(env), {
        headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' },
    });
}
