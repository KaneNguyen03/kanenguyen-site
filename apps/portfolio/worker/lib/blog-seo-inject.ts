import { escapeHtml, jsonForScriptTag } from '@ottabase/ottablog/seo';
import { authorName, blogPath, type BlogLanguage } from '../../src/kane/lib/blog-address';

export const SITE_ORIGIN = 'https://kanenguyen.com';
const LOCALES: Record<BlogLanguage, string> = { en: 'en_US', vi: 'vi_VN' };
export const VI_LIST_DESCRIPTION = 'Ghi chú, phân tích chuyên sâu và các quyết định kiến trúc của Kha (Kane) Nguyen.';
const PAGE_TAGS =
    /\s*(?:<title>[^<]*<\/title>|<meta (?:name|property)="(?:title|description|author|robots|og:(?:type|title|description|url|locale|locale:alternate)|twitter:(?:title|description|url))" content="[^"]*">|<link rel="(?:canonical|alternate)"[^>]*>)/g;

export interface BlogSeoPost {
    slug: string;
    baseSlug?: string | null;
    baseLanguage?: string | null;
    title: string;
    excerpt?: string | null;
    publishedAt?: number | string | null;
    updatedAt?: number | string | null;
    translationId?: string | null;
    tags?: { name?: unknown }[] | null;
    author?: { name?: string | null } | null;
    meta?: { byline?: unknown } | null;
    seoMeta?: { noIndex?: unknown } | null;
    availableLanguages?: { code: string }[] | null;
}

export const feedAddress = (language: BlogLanguage) => `${SITE_ORIGIN}${language === 'vi' ? '/vi' : ''}/rss.xml`;

const iso = (value: number | string | null | undefined) => {
    const date = new Date(value ?? Number.NaN);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

const meta = (key: string, content: string) =>
    `<meta ${/^(og|article):/.test(key) ? 'property' : 'name'}="${key}" content="${content}">`;

export const hiddenFromSearch = (seoMeta: unknown) => (seoMeta as { noIndex?: unknown } | null)?.noIndex === true;

function blogHead(html: string, language: BlogLanguage, post?: BlogSeoPost): string {
    const read = (pattern: RegExp) => pattern.exec(html)?.[1] ?? '';
    const listTitle = read(/<title>([^<]*)<\/title>/);
    const title = post ? listTitle.replace(/^[^|]*/, () => `${escapeHtml(post.title)} `) : listTitle;
    const listDescription =
        language === 'vi' ? VI_LIST_DESCRIPTION : read(/<meta name="description" content="([^"]*)">/);
    const description = post?.excerpt ? escapeHtml(post.excerpt) : listDescription;
    const author = post ? authorName(post) : null;
    const image = read(/<meta property="og:image" content="([^"]*)">/);
    const languages = (['en', 'vi'] as const).filter(
        (code) =>
            code === language ||
            !post ||
            code === post.baseLanguage ||
            post.availableLanguages?.some((item) => item.code === code),
    );
    const address = (code: BlogLanguage) => SITE_ORIGIN + blogPath(code, post && (post.baseSlug || post.slug));
    const canonical = escapeHtml(address(language));
    const tags = (post?.tags ?? []).flatMap(({ name }) => (typeof name === 'string' && name ? [name] : []));

    const head = [
        `<title>${title}</title>`,
        meta('title', title),
        meta('description', description),
        post
            ? author
                ? meta('author', escapeHtml(author))
                : ''
            : meta('author', read(/<meta name="author" content="([^"]*)">/)),
        meta('robots', post && hiddenFromSearch(post.seoMeta) ? 'noindex' : 'index, follow'),
        `<link rel="canonical" href="${canonical}">`,
        ...languages.map((code) => `<link rel="alternate" hreflang="${code}" href="${escapeHtml(address(code))}">`),
        languages.includes('en')
            ? `<link rel="alternate" hreflang="x-default" href="${escapeHtml(address('en'))}">`
            : '',
        `<link rel="alternate" type="application/rss+xml" href="${feedAddress(language)}">`,
        meta('og:type', post ? 'article' : 'website'),
        meta('og:title', title),
        meta('og:description', description),
        meta('og:url', canonical),
        meta('og:locale', LOCALES[language]),
        ...languages.filter((code) => code !== language).map((code) => meta('og:locale:alternate', LOCALES[code])),
        meta('twitter:title', title),
        meta('twitter:description', description),
        meta('twitter:url', canonical),
    ];
    if (post) {
        const published = iso(post.publishedAt);
        const updated = post.translationId ? undefined : iso(post.updatedAt);
        const modified = updated && published && updated < published ? undefined : updated;
        if (published) head.push(meta('article:published_time', published));
        if (modified) head.push(meta('article:modified_time', modified));
        head.push(...tags.map((tag) => meta('article:tag', escapeHtml(tag))));
        const article = {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            description: post.excerpt || undefined,
            url: address(language),
            mainEntityOfPage: address(language),
            inLanguage: language,
            image: image ? [image] : undefined,
            datePublished: published,
            dateModified: modified,
            author: author ? { '@type': 'Person', name: author } : undefined,
            keywords: tags.length ? tags : undefined,
        };
        head.push(`<script type="application/ld+json">${jsonForScriptTag(article)}</script>`);
    }

    let block = head
        .filter(Boolean)
        .map((tag) => `\n    ${tag}`)
        .join('');
    return html.replace(/<html lang="[^"]*"/, `<html lang="${language}"`).replace(PAGE_TAGS, () => {
        const first = block;
        block = '';
        return first;
    });
}

export async function injectBlogSeo(page: Response, language: BlogLanguage, post?: BlogSeoPost): Promise<Response> {
    if (!page.ok || !(page.headers.get('Content-Type') ?? '').includes('text/html')) return page;
    const headers = new Headers(page.headers);
    for (const name of ['Content-Length', 'ETag', 'Last-Modified']) headers.delete(name);
    headers.set('Cache-Control', 'no-store');
    return new Response(blogHead(await page.text(), language, post), { status: page.status, headers });
}
