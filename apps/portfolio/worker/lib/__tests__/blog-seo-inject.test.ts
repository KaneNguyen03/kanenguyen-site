import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { injectBlogSeo, type BlogSeoPost } from '../blog-seo-inject';

const SITE = 'https://kanenguyen.com';
const SUFFIX = ' | Kha (Kane) Nguyen (KaneNguyen03)';
const SHARE_IMAGE = `${SITE}/og-image.jpg`;

const file = (name: string) => readFileSync(`${import.meta.dirname}/../../../${name}`, 'utf8');
const page = (name: string) =>
    new Response(file(name), {
        headers: { 'Content-Type': 'text/html; charset=utf-8', ETag: '"asset"', 'Content-Length': '1' },
    });
interface Tag {
    tagName: string;
    textContent: string | null;
    outerHTML: string;
    getAttribute(name: string): string | null;
}
interface Parsed {
    documentElement: { lang: string };
    head: { children: ArrayLike<Tag> };
    body: { innerHTML: string };
    querySelector(selector: string): Tag | null;
    querySelectorAll(selector: string): ArrayLike<Tag>;
}
const { DOMParser } = globalThis as unknown as {
    DOMParser: new () => { parseFromString(html: string, type: 'text/html'): Parsed };
};
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

const en: BlogSeoPost = {
    slug: 'queue-notes',
    baseSlug: 'queue-notes',
    title: 'Queue notes',
    excerpt: 'Why a queue fills.',
    publishedAt: Date.UTC(2026, 11, 1),
    updatedAt: Date.UTC(2026, 11, 2),
    tags: [{ name: 'queues' }, { name: 'cloudflare' }],
    author: null,
    meta: { byline: 'Writer Example' },
    availableLanguages: [{ code: 'en' }, { code: 'vi' }],
};
const vi: BlogSeoPost = { ...en, title: 'Ghi chú hàng đợi', excerpt: 'Vì sao hàng đợi đầy.', translationId: 'vi-1' };

async function render(name: string, language: 'en' | 'vi', post?: BlogSeoPost) {
    const response = await injectBlogSeo(page(name), language, post);
    const html = await response.text();
    const doc = parse(html);
    const values = (selector: string) =>
        Array.from(doc.querySelectorAll(selector)).map(
            (el) => el.getAttribute('content') ?? el.getAttribute('href') ?? el.textContent,
        );
    const one = (selector: string) => {
        expect(values(selector), selector).toHaveLength(1);
        return values(selector)[0];
    };
    const alternates = Object.fromEntries(
        Array.from(doc.querySelectorAll('link[rel="alternate"][hreflang]')).map((el) => [
            el.getAttribute('hreflang'),
            el.getAttribute('href'),
        ]),
    );
    const jsonLd = values('script[type="application/ld+json"]').map((text) => JSON.parse(text ?? ''));
    return { response, html, doc, values, one, alternates, jsonLd };
}

describe("a blog post's first HTML", () => {
    it.each([
        ['en', en, '/blog/queue-notes', 'en_US', 'vi_VN'],
        ['vi', vi, '/vi/blog/queue-notes', 'vi_VN', 'en_US'],
    ] as const)('holds every tag in %s', async (language, post, path, locale, otherLocale) => {
        const { doc, one, values, alternates, jsonLd } = await render('blog-post.html', language, post);
        const title = `${post.title}${SUFFIX}`;

        expect(doc.documentElement.lang).toBe(language);
        expect(one('title')).toBe(title);
        expect(one('meta[name="title"]')).toBe(title);
        expect(one('meta[name="description"]')).toBe(post.excerpt);
        expect(one('meta[name="author"]')).toBe('Writer Example');
        expect(one('meta[name="robots"]')).toBe('index, follow');
        expect(one('link[rel="canonical"]')).toBe(`${SITE}${path}`);
        expect(alternates).toEqual({
            en: `${SITE}/blog/queue-notes`,
            vi: `${SITE}/vi/blog/queue-notes`,
            'x-default': `${SITE}/blog/queue-notes`,
        });
        expect(one('meta[property="og:type"]')).toBe('article');
        expect(one('meta[property="og:title"]')).toBe(title);
        expect(one('meta[property="og:description"]')).toBe(post.excerpt);
        expect(one('meta[property="og:url"]')).toBe(`${SITE}${path}`);
        expect(one('meta[property="og:locale"]')).toBe(locale);
        expect(one('meta[property="og:locale:alternate"]')).toBe(otherLocale);
        expect(one('meta[property="og:site_name"]')).toBe('Kane Nguyen Portfolio');
        expect(one('meta[property="article:published_time"]')).toBe('2026-12-01T00:00:00.000Z');
        expect(values('meta[property="article:modified_time"]')).toEqual(
            language === 'en' ? ['2026-12-02T00:00:00.000Z'] : [],
        );
        expect(values('meta[property="article:tag"]')).toEqual(['queues', 'cloudflare']);
        expect(one('meta[name="twitter:card"]')).toBe('summary_large_image');
        expect(one('meta[name="twitter:title"]')).toBe(title);
        expect(one('meta[name="twitter:description"]')).toBe(post.excerpt);
        expect(one('meta[name="twitter:url"]')).toBe(`${SITE}${path}`);
        expect(jsonLd).toEqual([
            {
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: post.title,
                description: post.excerpt,
                url: `${SITE}${path}`,
                mainEntityOfPage: `${SITE}${path}`,
                inLanguage: language,
                image: [SHARE_IMAGE],
                datePublished: '2026-12-01T00:00:00.000Z',
                dateModified: language === 'en' ? '2026-12-02T00:00:00.000Z' : undefined,
                author: { '@type': 'Person', name: 'Writer Example' },
                keywords: ['queues', 'cloudflare'],
            },
        ]);
    });

    it.each(['en', 'vi'] as const)(
        "gives the site's one share image (C11) in %s, in place of entry 2's skipped og:image test",
        async (language) => {
            const { one, jsonLd } = await render('blog-post.html', language, language === 'en' ? en : vi);
            expect(one('meta[property="og:image"]')).toBe(SHARE_IMAGE);
            expect(one('meta[name="twitter:image"]')).toBe(SHARE_IMAGE);
            expect(jsonLd[0].image).toEqual([SHARE_IMAGE]);
        },
    );

    it('names the author record before the byline, as the post page does', async () => {
        const { one, jsonLd } = await render('blog-post.html', 'en', { ...en, author: { name: 'Record Name' } });
        expect(one('meta[name="author"]')).toBe('Record Name');
        expect(jsonLd[0].author).toEqual({ '@type': 'Person', name: 'Record Name' });
    });

    it('names no author for a post with neither an author record nor a byline', async () => {
        const { values, jsonLd } = await render('blog-post.html', 'en', { ...en, author: null, meta: null });
        expect(values('meta[name="author"]')).toEqual([]);
        expect(jsonLd[0].author).toBeUndefined();
    });

    it('points the two languages at each other', async () => {
        const english = await render('blog-post.html', 'en', en);
        const vietnamese = await render('blog-post.html', 'vi', vi);
        expect(english.alternates.vi).toBe(vietnamese.one('link[rel="canonical"]'));
        expect(vietnamese.alternates.en).toBe(english.one('link[rel="canonical"]'));
    });

    it('points the two languages at each other when the translation has a slug of its own', async () => {
        const english = await render('blog-post.html', 'en', en);
        const vietnamese = await render('blog-post.html', 'vi', { ...vi, slug: 'ghi-chu-hang-doi-vi' });
        expect(vietnamese.one('link[rel="canonical"]')).toBe(`${SITE}/vi/blog/queue-notes`);
        expect(vietnamese.one('meta[property="og:url"]')).toBe(`${SITE}/vi/blog/queue-notes`);
        expect(vietnamese.jsonLd[0].url).toBe(`${SITE}/vi/blog/queue-notes`);
        expect(english.alternates.vi).toBe(vietnamese.one('link[rel="canonical"]'));
        expect(vietnamese.alternates).toEqual(english.alternates);
    });

    it('gives a page dates of one thing, which never run backwards', async () => {
        const translation = await render('blog-post.html', 'vi', {
            ...vi,
            publishedAt: Date.UTC(2026, 11, 12),
            updatedAt: Date.UTC(2026, 11, 11),
        });
        expect(translation.one('meta[property="article:published_time"]')).toBe('2026-12-12T00:00:00.000Z');
        expect(translation.values('meta[property="article:modified_time"]')).toEqual([]);
        expect(translation.jsonLd[0].datePublished).toBe('2026-12-12T00:00:00.000Z');
        expect(translation.jsonLd[0].dateModified).toBeUndefined();

        const backwards = await render('blog-post.html', 'en', { ...en, updatedAt: Date.UTC(2026, 10, 30) });
        expect(backwards.one('meta[property="article:published_time"]')).toBe('2026-12-01T00:00:00.000Z');
        expect(backwards.values('meta[property="article:modified_time"]')).toEqual([]);
        expect(backwards.jsonLd[0].dateModified).toBeUndefined();
    });

    it('has no Vietnamese alternate for a post in English only', async () => {
        const { alternates, values } = await render('blog-post.html', 'en', {
            ...en,
            availableLanguages: [{ code: 'en' }],
        });
        expect(alternates).toEqual({ en: `${SITE}/blog/queue-notes`, 'x-default': `${SITE}/blog/queue-notes` });
        expect(values('meta[property="og:locale:alternate"]')).toEqual([]);
    });
});

describe("a post page's alternate links", () => {
    it.each(['en', 'vi'] as const)('each name a language, once, or a format other than HTML: none is stray, in %s', async (language) => {
        const { doc } = await render('blog-post.html', language, language === 'en' ? en : vi);
        const links = Array.from(doc.querySelectorAll('link[rel~="alternate" i]'));
        const languages = links.flatMap((link) => link.getAttribute('hreflang')?.toLowerCase() || []);
        const stray = links.filter(
            (link) => !link.getAttribute('hreflang') && /^(?:text\/html\b.*)?$/i.test(link.getAttribute('type') ?? ''),
        );
        expect(stray.map((link) => link.outerHTML)).toEqual([]);
        expect(languages).toEqual([...new Set(languages)]);
        expect(languages).toContain(language);
    });
});

describe("the blog lists' first HTML", () => {
    it('gives the Vietnamese list its own tags, from the one blog.html', async () => {
        const { doc, one, alternates, jsonLd } = await render('blog.html', 'vi');
        expect(doc.documentElement.lang).toBe('vi');
        expect(one('title')).toBe(`Blog${SUFFIX}`);
        expect(one('meta[name="description"]')).toBe(
            'Ghi chú, phân tích chuyên sâu và các quyết định kiến trúc của Kha (Kane) Nguyen.',
        );
        expect(one('link[rel="canonical"]')).toBe(`${SITE}/vi/blog`);
        expect(one('meta[property="og:url"]')).toBe(`${SITE}/vi/blog`);
        expect(one('meta[name="twitter:url"]')).toBe(`${SITE}/vi/blog`);
        expect(one('meta[property="og:type"]')).toBe('website');
        expect(one('meta[property="og:locale"]')).toBe('vi_VN');
        expect(one('meta[property="og:locale:alternate"]')).toBe('en_US');
        expect(one('meta[property="og:image"]')).toBe(SHARE_IMAGE);
        expect(alternates).toEqual({ en: `${SITE}/blog`, vi: `${SITE}/vi/blog`, 'x-default': `${SITE}/blog` });
        expect(jsonLd).toEqual([]);
        expect(one('meta[name="robots"]')).toBe('index, follow');
        expect(one('meta[name="author"]')).toBe('Kha (Kane) Nguyen');
        for (const selector of ['meta[name="title"]', 'meta[property="og:title"]', 'meta[name="twitter:title"]']) {
            expect(one(selector), selector).toBe(`Blog${SUFFIX}`);
        }
        for (const selector of ['meta[property="og:description"]', 'meta[name="twitter:description"]']) {
            expect(one(selector), selector).toBe(
                'Ghi chú, phân tích chuyên sâu và các quyết định kiến trúc của Kha (Kane) Nguyen.',
            );
        }
    });

    it('agrees, for the English list, with the tags blog.html already has', async () => {
        const injected = await render('blog.html', 'en');
        const staticDoc = parse(file('blog.html'));
        const selectors = [
            'title',
            'meta[name="description"]',
            'meta[name="author"]',
            'meta[name="robots"]',
            'link[rel="canonical"]',
        ];
        for (const selector of [
            ...selectors,
            'meta[property^="og:"]',
            'meta[name^="twitter:"]',
            'link[rel="alternate"]',
        ]) {
            const read = (doc: Parsed) =>
                Array.from(doc.querySelectorAll(selector))
                    .map((el) => el.outerHTML.replace(/\s+/g, ' '))
                    .sort();
            expect(read(injected.doc), selector).toEqual(read(staticDoc));
        }
        expect(injected.doc.documentElement.lang).toBe('en');
    });
});

describe('every blog address', () => {
    it.each([
        ['blog.html', 'en', undefined],
        ['blog.html', 'vi', undefined],
        ['blog-post.html', 'en', en],
        ['blog-post.html', 'vi', vi],
    ] as const)('%s in %s keeps one title, canonical, robots and set of alternates', async (name, language, post) => {
        const { values, doc } = await render(name, language, post);
        for (const selector of ['title', 'link[rel="canonical"]', 'meta[name="robots"]', 'meta[name="description"]']) {
            expect(values(selector), selector).toHaveLength(1);
        }
        expect(values('link[rel="alternate"][hreflang="x-default"]')).toHaveLength(1);
        expect(values('script[type="application/ld+json"]')).toHaveLength(post ? 1 : 0);
        expect(doc.body.innerHTML).toBe(parse(file(name)).body.innerHTML);
    });
});

describe('robots', () => {
    it('says noindex on the post page as the static assets serve it, at /blog-post', () => {
        expect(parse(file('blog-post.html')).querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
            'noindex',
        );
    });

    it.each(['en', 'vi'] as const)('never leaves a real post noindex, in %s', async (language) => {
        const { html, one } = await render('blog-post.html', language, language === 'en' ? en : vi);
        expect(one('meta[name="robots"]')).toBe('index, follow');
        expect(html).not.toContain('noindex');
    });
});

describe('text from a post', () => {
    const hostile = `"'<>& </script></title> $' $& line\nbreak <!-- x`;
    const post: BlogSeoPost = {
        ...en,
        slug: `a"b</script>`,
        baseSlug: `a"b</script>`,
        title: `T ${hostile}`,
        excerpt: `E ${hostile}`,
        tags: [{ name: `G ${hostile}` }],
        author: { name: `A ${hostile}` },
    };

    it('stays inside the element, the attribute and the JSON-LD it is written into', async () => {
        const { html, doc, one, values, jsonLd } = await render('blog-post.html', 'en', post);
        const original = parse(file('blog-post.html'));

        expect(one('title')).toBe(`T ${hostile}${SUFFIX}`);
        expect(one('meta[name="description"]')).toBe(`E ${hostile}`);
        expect(one('meta[name="author"]')).toBe(`A ${hostile}`);
        expect(values('meta[property="article:tag"]')).toEqual([`G ${hostile}`]);
        expect(one('link[rel="canonical"]')).toBe(`${SITE}/blog/a%22b%3C%2Fscript%3E`);
        expect(jsonLd).toHaveLength(1);
        expect(jsonLd[0]).toMatchObject({
            headline: `T ${hostile}`,
            description: `E ${hostile}`,
            author: { name: `A ${hostile}` },
            keywords: [`G ${hostile}`],
        });

        expect(html).toContain(
            'content="E &quot;&#39;&lt;&gt;&amp; &lt;/script&gt;&lt;/title&gt; $&#39; $&amp; line\nbreak &lt;!-- x"',
        );
        expect(html).toContain('"headline":"T \\"\'\\u003c\\u003e\\u0026 \\u003c/script\\u003e\\u003c/title\\u003e');
        expect(html).not.toContain('<!-- x');
        expect(doc.querySelectorAll('script')).toHaveLength(original.querySelectorAll('script').length + 1);
        const plain = await render('blog-post.html', 'en', {
            ...post,
            title: 'T',
            excerpt: 'E',
            tags: [{ name: 'G' }],
            author: { name: 'A' },
        });
        const shape = (d: Parsed) =>
            Array.from(d.head.children).map((el) =>
                [el.tagName, el.getAttribute('name') ?? el.getAttribute('property') ?? el.getAttribute('rel')].join(
                    ' ',
                ),
            );
        expect(shape(doc)).toEqual(shape(plain.doc));
        expect(doc.body.innerHTML).toBe(original.body.innerHTML);
    });
});

describe('the response', () => {
    it('drops the asset validators and is never cached', async () => {
        const { response } = await render('blog-post.html', 'en', en);
        expect(response.headers.get('ETag')).toBeNull();
        expect(response.headers.get('Content-Length')).toBeNull();
        expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('is left as it is when it is not an HTML page', async () => {
        const json = new Response('{}', { headers: { 'Content-Type': 'application/json' } });
        const missing = new Response('gone', { status: 404, headers: { 'Content-Type': 'text/html' } });
        expect(await injectBlogSeo(json, 'en', en)).toBe(json);
        expect(await injectBlogSeo(missing, 'en', en)).toBe(missing);
    });
});
