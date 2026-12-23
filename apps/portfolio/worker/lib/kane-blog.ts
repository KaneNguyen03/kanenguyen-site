import { decodeSlug, type BlogAddress, type BlogLanguage } from '../../src/kane/lib/blog-address';
import { handleBlogPostBySlug } from '../routes/blog';
import { injectBlogSeo, type BlogSeoPost } from './blog-seo-inject';

export { readBlogAddress } from '../../src/kane/lib/blog-address';

export const blogRedirect = (address: BlogAddress, url: URL): Response =>
    new Response(null, { status: 307, headers: { Location: `${address.canonical}${url.search}` } });

export async function notFoundPage(request: Request, env: CloudflareEnv): Promise<Response> {
    const notFound = await env.OBCF_ASSETS.fetch(new URL('/404', request.url));
    return new Response(notFound.body, { status: 404, headers: notFound.headers });
}

async function publishedPost(
    language: BlogLanguage,
    segment: string,
    request: Request,
    env: CloudflareEnv,
): Promise<BlogSeoPost | null> {
    const slug = decodeSlug(segment);
    if (slug === null) return null;
    const url = new URL(`/api/blog/posts/by-slug/${encodeURIComponent(slug)}?lang=${language}`, request.url);
    const response = await handleBlogPostBySlug({ request: new Request(url), env, url }, slug);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`the blog post lookup answered ${response.status}`);
    const post = (await response.json()) as BlogSeoPost & { language?: unknown; isProtected?: unknown };
    return post.language === language && !post.isProtected ? post : null;
}

export async function blogDocument(
    { language, segment }: BlogAddress,
    request: Request,
    env: CloudflareEnv,
): Promise<Response> {
    const asset = (path: string) => env.OBCF_ASSETS.fetch(new URL(path, request.url));
    if (!segment) return injectBlogSeo(await asset('/blog'), language);
    const post = await publishedPost(language, segment, request, env);
    return post ? injectBlogSeo(await asset('/blog-post'), language, post) : notFoundPage(request, env);
}
