import { Post } from '@ottabase/ottablog';
import { decodeSlug, type BlogAddress, type BlogLanguage } from '../../src/kane/lib/blog-address';
import { handleBlogPostBySlug } from '../routes/blog';
import { injectBlogSeo, type BlogSeoPost } from './blog-seo-inject';
import { ensureDbConnection } from './db-utils';
import { handleUnhandledRequestError } from './http-error-boundary';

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
    const post = (await response.json()) as BlogSeoPost & { id?: unknown; language?: unknown; isProtected?: unknown };
    if (post.language !== language || post.isProtected) return null;
    if (!post.translationId) return post;
    ensureDbConnection(env);
    const [own] = await Post.where({ id: String(post.id) }, { select: ['seoMeta'] });
    return { ...post, seoMeta: own?.get('seoMeta') as BlogSeoPost['seoMeta'] };
}

export async function blogDocument(
    { language, segment }: BlogAddress,
    request: Request,
    env: CloudflareEnv,
    ctx: ExecutionContext,
): Promise<Response> {
    const asset = (path: string) => env.OBCF_ASSETS.fetch(new URL(path, request.url));
    if (!segment) return injectBlogSeo(await asset('/blog'), language);
    let post: BlogSeoPost | null;
    try {
        post = await publishedPost(language, segment, request, env);
    } catch (error) {
        const { status } = handleUnhandledRequestError(error, request, { env, ctx });
        const page = await asset('/blog-post');
        const headers = new Headers(page.headers);
        headers.set('Cache-Control', 'no-store');
        return new Response(page.body, { status, headers });
    }
    return post ? injectBlogSeo(await asset('/blog-post'), language, post) : notFoundPage(request, env);
}
