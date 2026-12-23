import { decodeSlug, type BlogAddress } from '../../src/kane/lib/blog-address';
import { handleBlogPostBySlug } from '../routes/blog';

export { readBlogAddress } from '../../src/kane/lib/blog-address';

const VI_LIST_DESCRIPTION = 'Ghi chú, phân tích chuyên sâu và các quyết định kiến trúc của Kha (Kane) Nguyen.';

export const blogRedirect = (address: BlogAddress, url: URL): Response =>
    new Response(null, { status: 307, headers: { Location: `${address.canonical}${url.search}` } });

export async function notFoundPage(request: Request, env: CloudflareEnv): Promise<Response> {
    const notFound = await env.OBCF_ASSETS.fetch(new URL('/404', request.url));
    return new Response(notFound.body, { status: 404, headers: notFound.headers });
}

async function publishedIn(language: string, segment: string, request: Request, env: CloudflareEnv): Promise<boolean> {
    const slug = decodeSlug(segment);
    if (slug === null) return false;
    const url = new URL(`/api/blog/posts/by-slug/${encodeURIComponent(slug)}?lang=${language}`, request.url);
    const response = await handleBlogPostBySlug({ request: new Request(url), env, url }, slug);
    if (response.status === 404) return false;
    if (!response.ok) throw new Error(`the blog post lookup answered ${response.status}`);
    const post = (await response.json()) as { language?: unknown; isProtected?: unknown };
    return post.language === language && !post.isProtected;
}

export async function blogDocument(
    { language, segment }: BlogAddress,
    request: Request,
    env: CloudflareEnv,
): Promise<Response> {
    if (segment) {
        if (!(await publishedIn(language, segment, request, env))) return notFoundPage(request, env);
        return env.OBCF_ASSETS.fetch(new URL('/blog-post', request.url));
    }
    const list = await env.OBCF_ASSETS.fetch(new URL('/blog', request.url));
    if (language !== 'vi' || !list.ok) return list;
    const html = (await list.text())
        .replace(/(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*/g, `$1${VI_LIST_DESCRIPTION}`)
        .replaceAll('https://kanenguyen.com/blog"', 'https://kanenguyen.com/vi/blog"');
    const headers = new Headers(list.headers);
    headers.delete('Content-Length');
    headers.delete('ETag');
    return new Response(html, { status: list.status, headers });
}
