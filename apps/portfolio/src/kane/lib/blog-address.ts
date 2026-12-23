const BLOG_ADDRESS = /^(\/vi)?\/blog(?:\/([^/]+))?\/?$/i;

export type BlogLanguage = 'en' | 'vi';

export interface BlogAddress {
    language: BlogLanguage;
    segment: string | null;
    canonical: string;
}

export function readBlogAddress(pathname: string): BlogAddress | null {
    const match = BLOG_ADDRESS.exec(pathname);
    if (!match) return null;
    const [, vi, segment = null] = match;
    return {
        language: vi ? 'vi' : 'en',
        segment,
        canonical: `${vi ? '/vi' : ''}/blog${segment ? `/${segment}` : ''}`,
    };
}

export const blogPath = (language: BlogLanguage, slug?: string): string =>
    `${language === 'vi' ? '/vi' : ''}/blog${slug ? `/${encodeURIComponent(slug)}` : ''}`;

export const authorName = (post: { author?: { name?: string | null } | null; meta?: { byline?: unknown } | null }) =>
    post.author?.name || (typeof post.meta?.byline === 'string' ? post.meta.byline : null);

export function decodeSlug(segment: string): string | null {
    try {
        return decodeURIComponent(segment);
    } catch {
        return null;
    }
}

export function pageRedirect(kind: 'list' | 'post', pathname: string, stored: string | null): string | null {
    const address = readBlogAddress(pathname);
    const listOfStored = stored === 'vi' ? '/vi/blog' : '/blog';
    if (kind === 'post') return address?.segment && decodeSlug(address.segment) !== null ? null : listOfStored;
    return address?.language !== 'vi' && stored === 'vi' ? '/vi/blog' : null;
}
