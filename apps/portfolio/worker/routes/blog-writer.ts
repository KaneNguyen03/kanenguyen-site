import {
    normalizeSlugInput,
    OttablogPlugin,
    OttablogSettings,
    Post,
    PostTag,
    PostTranslation,
    resolveUniqueSlug,
} from '@ottabase/ottablog';
import { DomainValidationError } from '@ottabase/ottaorm';
import { User } from '@ottabase/ottaorm/models';
import { errorResponse, redactErrorForLog } from '@ottabase/utils/http-errors';
import { jsonResponse } from '@ottabase/utils/http-response';
import { getOttabaseConfig } from '../../ottabase/config.loader';
import type { ApiRouteContext } from '../lib/api-context';
import {
    aiLineProblem,
    parseWriterPost,
    parseWriterTags,
    parseWriterTranslation,
    reservedSlugProblem,
    usableWriterKey,
    WRITER_AUTHOR_ID,
    WRITER_PLUGIN_ID,
    writerKeyMatches,
    writerTextProblem,
} from '../lib/blog-writer';
import { initDbConnection } from '../lib/db-utils';
import { enforceBruteForceThrottle } from '../lib/rate-limiting';
import { getClientIpAddress } from '../lib/utils';

type WriterEnv = CloudflareEnv & { BLOG_WRITER_KEY?: string };

const MAX_BODY_BYTES = 256 * 1024;
const DAY_MS = 86_400_000;
const MAX_DRAFTS = 10;

const DRAFTS_THAT_DAY = `SELECT COUNT(*) AS n FROM posts d
WHERE d.author_id = ?1 AND d.created_at >= ?2 AND d.created_at < ?2 + ${DAY_MS}
  AND d.rowid <= COALESCE((SELECT rowid FROM posts WHERE id = ?3), d.rowid)`;

const SNAPSHOT_IF_PUBLISHABLE = `INSERT INTO post_versions
  (id, post_id, version_number, title, content, excerpt, private_notes, footnotes, word_count, organization_id, app_id, changed_by, change_note, created_at)
SELECT ?1, p.id, (SELECT COALESCE(MAX(v.version_number), 0) + 1 FROM post_versions v WHERE v.post_id = p.id),
  p.title, p.content, p.excerpt, p.private_notes, p.footnotes, p.word_count, p.organization_id, p.app_id, ?3, 'blog-writer publish', ?2
FROM posts p
WHERE p.id = ?4 AND p.author_id = ?3 AND p.app_id = ?5 AND p.organization_id IS NULL AND p.status = 'draft'
  AND EXISTS (SELECT 1 FROM ottablog_plugins s WHERE s.plugin_id = ?6 AND s.app_id = ?5 AND s.organization_id IS NULL AND s.enabled = 1)
  AND NOT EXISTS (SELECT 1 FROM posts d WHERE d.author_id = ?3 AND d.status = 'published' AND d.posted_at >= ?7 AND d.posted_at < ?8)`;

const PUBLISH_IF_SNAPSHOT = `UPDATE posts
SET status = 'published', published_at = COALESCE(published_at, ?2), posted_at = ?2, publish_at = NULL, updated_at = ?2
WHERE id = ?3 AND EXISTS (SELECT 1 FROM post_versions WHERE id = ?1)
RETURNING slug, published_at, (SELECT version_number FROM post_versions WHERE id = ?1) AS version`;

const PUBLISH_TRANSLATIONS_IF_SNAPSHOT = `UPDATE post_translations
SET status = 'published', published_at = COALESCE(published_at, ?2), posted_at = COALESCE(posted_at, ?2), publish_at = NULL, updated_at = ?2
WHERE post_id = ?3 AND EXISTS (SELECT 1 FROM post_versions WHERE id = ?1)`;

const WHY_NOT_PUBLISHED = `SELECT
  (SELECT enabled FROM ottablog_plugins WHERE plugin_id = ?1 AND app_id = ?2 AND organization_id IS NULL) AS enabled,
  (SELECT status FROM posts WHERE id = ?3) AS status`;

const WRITER_DRAFT = `EXISTS (SELECT 1 FROM posts
  WHERE id = ?1 AND author_id = ?2 AND app_id = ?3 AND organization_id IS NULL AND status = 'draft')`;

const WRITER_POST_STATUS = `SELECT
  (SELECT status FROM posts WHERE id = ?1 AND author_id = ?2 AND app_id = ?3 AND organization_id IS NULL) AS status`;

type Published = { slug: string; published_at: number; version: number };

const refuse = (message: string, status: number, code: string) =>
    errorResponse(message, status, { code, exposure: 'public' });
const dayOf = (at: number) => at - (at % DAY_MS);
const draftLimit = () => refuse(`The writer has created ${MAX_DRAFTS} drafts this UTC day`, 409, 'DRAFT_LIMIT');

async function draftsThatDay(dayStart: number, upTo: string | null): Promise<number> {
    const [counted] = (await Post.batch([
        { sql: DRAFTS_THAT_DAY, params: [WRITER_AUTHOR_ID, dayStart, upTo] },
    ])) as [D1Result<{ n: number }>];
    return counted.results?.[0]?.n ?? 0;
}

async function admit({ request, env }: ApiRouteContext): Promise<Response | null> {
    const ip = getClientIpAddress(request);
    const limited = await enforceBruteForceThrottle(request, env, `blog-writer:${ip}`, 'blog writer');
    if (limited) return limited;
    const secret = (env as WriterEnv).BLOG_WRITER_KEY;
    if (!usableWriterKey(secret)) return refuse('The blog writer is not configured', 503, 'WRITER_NOT_CONFIGURED');
    if (await writerKeyMatches(request.headers.get('authorization'), secret)) return null;
    return refuse('Unauthorized', 401, 'UNAUTHORIZED');
}

async function writerSetting(appId: string): Promise<Record<string, unknown> | Response> {
    const [setting, author] = await Promise.all([
        OttablogPlugin.findByPluginId(WRITER_PLUGIN_ID, { appId, organizationId: null }),
        User.find(WRITER_AUTHOR_ID),
    ]);
    if (!setting || !author) return refuse('The blog writer is not configured', 503, 'WRITER_NOT_CONFIGURED');
    if (!setting.get('enabled')) return refuse('The blog writer is switched off', 403, 'WRITER_DISABLED');
    return (setting.get('config') as Record<string, unknown> | null) ?? {};
}

async function readBody(request: Request): Promise<unknown> {
    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
        return refuse('Body too large', 413, 'PAYLOAD_TOO_LARGE');
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return refuse('Body too large', 413, 'PAYLOAD_TOO_LARGE');
    try {
        return JSON.parse(raw);
    } catch {
        return refuse('Body must be JSON', 400, 'VALIDATION_ERROR');
    }
}

async function writerDraft(postId: string, appId: string): Promise<Post | Response> {
    const [post] = await Post.where(
        { id: postId, authorId: WRITER_AUTHOR_ID, appId, organizationId: null },
        { select: ['id', 'status', 'language'] },
    );
    if (!post) return refuse('Post not found', 404, 'NOT_FOUND');
    return post.get('status') === 'draft' ? post : refuse('Only a draft can be changed', 409, 'NOT_A_DRAFT');
}

function draftAnswer(status: unknown): Response | null {
    if (status === undefined || status === null) return refuse('Post not found', 404, 'NOT_FOUND');
    return status === 'draft' ? null : refuse('Only a draft can be changed', 409, 'NOT_A_DRAFT');
}

function failure(error: unknown, event: string): Response {
    if (error instanceof DomainValidationError || (error instanceof Error && error.name.endsWith('ValidationError'))) {
        return refuse((error as Error).message, 422, 'VALIDATION_ERROR');
    }
    console.error(JSON.stringify({ event, error: redactErrorForLog(error) }));
    return errorResponse('Blog writer failed', 500, { code: 'BLOG_WRITER_FAILED' });
}

export async function handleBlogWriterCreate(context: ApiRouteContext): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    const { request, env } = context;
    const body = await readBody(request);
    if (body instanceof Response) return body;
    const input = parseWriterPost(body);
    if (typeof input === 'string') return refuse(input, 400, 'VALIDATION_ERROR');
    const base = normalizeSlugInput(input.slug ?? input.title, input.title, 'post');
    const reserved = reservedSlugProblem(base, 'slug');
    if (reserved) return refuse(reserved, 400, 'VALIDATION_ERROR');

    initDbConnection(env);
    const appId = getOttabaseConfig(env).appId;
    const setting = await writerSetting(appId);
    if (setting instanceof Response) return setting;
    try {
        if ((await draftsThatDay(dayOf(Date.now()), null)) >= MAX_DRAFTS) return draftLimit();
        const slug = await resolveUniqueSlug(Post, base, { appId });
        if (await PostTranslation.first({ slug })) {
            return refuse(`slug: "${slug}" is the address of a translation`, 409, 'SLUG_TAKEN');
        }
        const post = await Post.create({
            title: input.title,
            slug,
            excerpt: input.excerpt,
            language: input.language,
            content: input.content,
            seoMeta: input.seoMeta,
            contentType: 'blog',
            status: 'draft',
            appId,
            organizationId: null,
            userId: WRITER_AUTHOR_ID,
            authorId: WRITER_AUTHOR_ID,
        });
        const id = String(post.get('id'));
        if ((await draftsThatDay(dayOf(new Date(post.get('createdAt') as Date).getTime()), id)) > MAX_DRAFTS) {
            await Post.batch([{ sql: 'DELETE FROM posts WHERE id = ?1 AND author_id = ?2', params: [id, WRITER_AUTHOR_ID] }]);
            return draftLimit();
        }
        return jsonResponse({ id, slug: post.get('slug'), status: post.get('status') }, 201);
    } catch (error) {
        return failure(error, 'blog_writer_create_failed');
    }
}

export async function handleBlogWriterTranslate(context: ApiRouteContext, postId: string): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    const body = await readBody(context.request);
    if (body instanceof Response) return body;
    const input = parseWriterTranslation(body);
    if (typeof input === 'string') return refuse(input, 400, 'VALIDATION_ERROR');
    const reserved = reservedSlugProblem(input.slug, 'slug');
    if (reserved) return refuse(reserved, 400, 'VALIDATION_ERROR');

    initDbConnection(context.env);
    const appId = getOttabaseConfig(context.env).appId;
    const setting = await writerSetting(appId);
    if (setting instanceof Response) return setting;
    try {
        const post = await writerDraft(postId, appId);
        if (post instanceof Response) return post;
        if (post.get('language') !== 'en') {
            return refuse('Only an English post takes a Vietnamese translation', 409, 'NOT_ENGLISH');
        }
        if (await PostTranslation.first({ slug: input.slug })) {
            return refuse(`slug: "${input.slug}" is the address of a translation`, 409, 'SLUG_TAKEN');
        }
        const settings = await OttablogSettings.forScopeOrPlatform({ appId });
        const translation = await PostTranslation.createForPost(
            postId,
            { ...input, language: 'vi', excerpt: input.excerpt ?? null, seoMeta: input.seoMeta ?? null, appId, organizationId: null },
            settings?.config() ?? { defaultLanguage: 'en', supportedLanguages: [], fallbackToDefault: true },
        );
        if ((await writerDraft(postId, appId)) instanceof Response) {
            await PostTranslation.delete(String(translation.get('id')));
            return refuse('Only a draft can be changed', 409, 'NOT_A_DRAFT');
        }
        const { id, slug, status } = translation.toJson() as Record<string, unknown>;
        return jsonResponse({ id, postId, language: 'vi', slug, status }, 201);
    } catch (error) {
        return failure(error, 'blog_writer_translate_failed');
    }
}

export async function handleBlogWriterTags(context: ApiRouteContext, postId: string): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    const body = await readBody(context.request);
    if (body instanceof Response) return body;
    const tags = parseWriterTags(body);
    if (typeof tags === 'string') return refuse(tags, 400, 'VALIDATION_ERROR');

    initDbConnection(context.env);
    const appId = getOttabaseConfig(context.env).appId;
    const setting = await writerSetting(appId);
    if (setting instanceof Response) return setting;
    try {
        const known = tags.length
            ? await PostTag.where({ slug: tags, appId, organizationId: null, type: 'post' }, { select: ['id', 'slug'] })
            : [];
        const unknown = tags.find((slug) => !known.some((tag) => tag.get('slug') === slug));
        if (unknown) return refuse(`tags: "${unknown}" is not a tag of this site`, 422, 'UNKNOWN_TAG');
        const scope = [postId, WRITER_AUTHOR_ID, appId];
        const results = (await Post.batch([
            { sql: `DELETE FROM post_tag_links WHERE post_id = ?1 AND ${WRITER_DRAFT}`, params: scope },
            ...known.map((tag) => ({
                sql: `INSERT INTO post_tag_links (id, post_id, tag_id, created_at)
                      SELECT ?4, ?1, g.id, ?6 FROM post_tags g WHERE g.id = ?5 AND ${WRITER_DRAFT}`,
                params: [...scope, crypto.randomUUID(), tag.get('id'), Date.now()],
            })),
            { sql: WRITER_POST_STATUS, params: scope },
        ])) as D1Result<{ status: string | null }>[];
        return draftAnswer(results.at(-1)?.results?.[0]?.status) ?? jsonResponse({ id: postId, tags });
    } catch (error) {
        return failure(error, 'blog_writer_tags_failed');
    }
}

export async function handleBlogWriterPublish(context: ApiRouteContext, postId: string): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    const { env } = context;
    initDbConnection(env);
    const appId = getOttabaseConfig(env).appId;
    const setting = await writerSetting(appId);
    if (setting instanceof Response) return setting;
    const aiLine = (setting.aiLine ?? {}) as Record<string, unknown>;

    try {
        const [post] = await Post.where(
            { id: postId, authorId: WRITER_AUTHOR_ID, appId, organizationId: null },
            { select: ['id', 'status', 'language', 'title', 'excerpt', 'content', 'heroImage', 'seoMeta'] },
        );
        if (!post) return refuse('Post not found', 404, 'NOT_FOUND');
        if (post.get('status') !== 'draft') return refuse('Only a draft can be published', 409, 'NOT_A_DRAFT');

        const translations = await PostTranslation.where(
            { postId },
            { select: ['language', 'status', 'title', 'excerpt', 'content', 'heroImage', 'seoMeta'] },
        );
        for (const version of [post, ...translations]) {
            const language = String(version.get('language'));
            if (version !== post && version.get('status') !== 'draft') {
                return refuse(`${language}: only a draft translation can be published`, 409, 'NOT_A_DRAFT');
            }
            const fields = { title: version.get('title'), excerpt: version.get('excerpt'), content: version.get('content') };
            const image = version.get('heroImage') ?? (version.get('seoMeta') as { ogImage?: unknown } | null)?.ogImage;
            const problem =
                (image ? 'an image is not allowed on a writer post' : null) ??
                writerTextProblem(fields) ??
                aiLineProblem(fields.content, aiLine[language], 'content');
            if (problem) return refuse(`${language}: ${problem}`, 422, 'WRITER_POST_REFUSED');
        }

        const now = Date.now();
        const dayStart = now - (now % DAY_MS);
        const versionId = crypto.randomUUID();
        const [, published, , after] = (await Post.batch([
            {
                sql: SNAPSHOT_IF_PUBLISHABLE,
                params: [versionId, now, WRITER_AUTHOR_ID, postId, appId, WRITER_PLUGIN_ID, dayStart, dayStart + DAY_MS],
            },
            { sql: PUBLISH_IF_SNAPSHOT, params: [versionId, now, postId] },
            { sql: PUBLISH_TRANSLATIONS_IF_SNAPSHOT, params: [versionId, now, postId] },
            { sql: WHY_NOT_PUBLISHED, params: [WRITER_PLUGIN_ID, appId, postId] },
        ])) as [unknown, D1Result<Published>, unknown, D1Result<{ enabled: number | null; status: string | null }>];
        const row = published.results?.[0];
        if (row) {
            return jsonResponse({
                id: postId,
                slug: row.slug,
                status: 'published',
                publishedAt: row.published_at,
                version: row.version,
            });
        }
        const why = after.results?.[0];
        if (!why?.enabled) return refuse('The blog writer is switched off', 403, 'WRITER_DISABLED');
        if (why.status !== 'draft') return refuse('Only a draft can be published', 409, 'NOT_A_DRAFT');
        return refuse('A writer post was already published this UTC day', 409, 'DAILY_LIMIT');
    } catch (error) {
        return failure(error, 'blog_writer_publish_failed');
    }
}

export async function handleBlogWriterDisable(context: ApiRouteContext): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    initDbConnection(context.env);
    const setting = await OttablogPlugin.findByPluginId(WRITER_PLUGIN_ID, {
        appId: getOttabaseConfig(context.env).appId,
        organizationId: null,
    });
    if (!setting) return refuse('The blog writer is not configured', 503, 'WRITER_NOT_CONFIGURED');
    if (setting.get('enabled')) {
        setting.set('enabled', false);
        await setting.save();
    }
    return jsonResponse({ enabled: false });
}
