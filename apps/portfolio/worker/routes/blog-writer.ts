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
    coverSha256,
    parseWriterPost,
    parseWriterReport,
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

const COVERED = (id: string) => `SELECT quote(c.status) || quote(c.language) || quote(c.slug) || quote(c.title)
    || quote(c.excerpt) || quote(c.content) || quote(c.seo_meta) || quote(c.hero_image)
  || quote((SELECT group_concat(x, ',') FROM (SELECT quote(t.id) || quote(t.language) || quote(t.status) || quote(t.slug)
      || quote(t.title) || quote(t.excerpt) || quote(t.content) || quote(t.seo_meta) || quote(t.hero_image) AS x
    FROM post_translations t WHERE t.post_id = c.id ORDER BY t.id)))
  || quote((SELECT group_concat(x, ',') FROM (SELECT quote(g.slug) AS x
    FROM post_tag_links l JOIN post_tags g ON g.id = l.tag_id WHERE l.post_id = c.id ORDER BY g.slug)))
  || quote((SELECT quote(r.passed) || quote(r.content_sha256) FROM writer_check_reports r WHERE r.post_id = c.id))
FROM posts c WHERE c.id = ${id}`;

const READ_FOR_PUBLISH = [
    `SELECT status, language, slug, title, excerpt, content, seo_meta, hero_image FROM posts
     WHERE id = ?1 AND author_id = ?2 AND app_id = ?3 AND organization_id IS NULL`,
    'SELECT language, status, slug, title, excerpt, content, seo_meta, hero_image FROM post_translations WHERE post_id = ?1 ORDER BY language',
    'SELECT g.slug FROM post_tag_links l JOIN post_tags g ON g.id = l.tag_id WHERE l.post_id = ?1 ORDER BY g.slug',
    'SELECT passed, content_sha256 FROM writer_check_reports WHERE post_id = ?1',
    `SELECT (${COVERED('?1')}) AS covered`,
];

const SNAPSHOT_IF_PUBLISHABLE = `INSERT INTO post_versions
  (id, post_id, version_number, title, content, excerpt, private_notes, footnotes, word_count, organization_id, app_id, changed_by, change_note, created_at)
SELECT ?1, p.id, (SELECT COALESCE(MAX(v.version_number), 0) + 1 FROM post_versions v WHERE v.post_id = p.id),
  p.title, p.content, p.excerpt, p.private_notes, p.footnotes, p.word_count, p.organization_id, p.app_id, ?3, 'blog-writer publish', ?2
FROM posts p
WHERE p.id = ?4 AND p.author_id = ?3 AND p.app_id = ?5 AND p.organization_id IS NULL AND p.status = 'draft'
  AND EXISTS (SELECT 1 FROM ottablog_plugins s WHERE s.plugin_id = ?6 AND s.app_id = ?5 AND s.organization_id IS NULL AND s.enabled = 1)
  AND NOT EXISTS (SELECT 1 FROM posts d WHERE d.author_id = ?3 AND d.status = 'published' AND d.posted_at >= ?7 AND d.posted_at < ?8)
  AND (${COVERED('?4')}) = ?9`;

const PUBLISH_IF_SNAPSHOT = `UPDATE posts
SET status = 'published', published_at = COALESCE(published_at, ?2), posted_at = ?2, publish_at = NULL, updated_at = ?2
WHERE id = ?3 AND EXISTS (SELECT 1 FROM post_versions WHERE id = ?1)
RETURNING slug, published_at, (SELECT version_number FROM post_versions WHERE id = ?1) AS version`;

const PUBLISH_TRANSLATIONS_IF_SNAPSHOT = `UPDATE post_translations
SET status = 'published', published_at = COALESCE(published_at, ?2), posted_at = COALESCE(posted_at, ?2), publish_at = NULL, updated_at = ?2
WHERE post_id = ?3 AND EXISTS (SELECT 1 FROM post_versions WHERE id = ?1)`;

const WHY_NOT_PUBLISHED = `SELECT
  (SELECT enabled FROM ottablog_plugins WHERE plugin_id = ?1 AND app_id = ?2 AND organization_id IS NULL) AS enabled,
  (SELECT status FROM posts WHERE id = ?3) AS status,
  (${COVERED('?3')}) = ?4 AS unchanged`;

const WRITER_DRAFT = `EXISTS (SELECT 1 FROM posts
  WHERE id = ?1 AND author_id = ?2 AND app_id = ?3 AND organization_id IS NULL AND status = 'draft')`;

const WRITER_POST_STATUS = `SELECT
  (SELECT status FROM posts WHERE id = ?1 AND author_id = ?2 AND app_id = ?3 AND organization_id IS NULL) AS status`;

const STORE_REPORT = `INSERT INTO writer_check_reports (post_id, passed, content_sha256, report, created_at)
SELECT ?1, ?4, ?5, ?6, ?7 WHERE ${WRITER_DRAFT}
ON CONFLICT (post_id) DO UPDATE SET passed = excluded.passed, content_sha256 = excluded.content_sha256,
  report = excluded.report, created_at = excluded.created_at`;

const READ_REPORT = `SELECT r.passed, r.content_sha256, r.report, r.created_at FROM writer_check_reports r
JOIN posts p ON p.id = r.post_id
WHERE r.post_id = ?1 AND p.author_id = ?2 AND p.app_id = ?3 AND p.organization_id IS NULL`;

type Published = { slug: string; published_at: number; version: number };
type Row = Record<string, unknown>;

const json = (value: unknown): unknown => {
    if (typeof value !== 'string') return value ?? null;
    try {
        const once = JSON.parse(value);
        return typeof once === 'string' ? JSON.parse(once) : once;
    } catch {
        return value;
    }
};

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

export async function handleBlogWriterReport(context: ApiRouteContext, postId: string): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    const body = await readBody(context.request);
    if (body instanceof Response) return body;
    const input = parseWriterReport(body);
    if (typeof input === 'string') return refuse(input, 400, 'VALIDATION_ERROR');

    initDbConnection(context.env);
    const appId = getOttabaseConfig(context.env).appId;
    const setting = await writerSetting(appId);
    if (setting instanceof Response) return setting;
    try {
        const scope = [postId, WRITER_AUTHOR_ID, appId];
        const stored = [input.passed ? 1 : 0, JSON.stringify(input.contentSha256), JSON.stringify(input.report), Date.now()];
        const [, after] = (await Post.batch([
            { sql: STORE_REPORT, params: [...scope, ...stored] },
            { sql: WRITER_POST_STATUS, params: scope },
        ])) as [unknown, D1Result<{ status: string | null }>];
        const { passed, contentSha256 } = input;
        return draftAnswer(after.results?.[0]?.status) ?? jsonResponse({ id: postId, passed, contentSha256 });
    } catch (error) {
        return failure(error, 'blog_writer_report_failed');
    }
}

export async function handleBlogWriterReportRead(context: ApiRouteContext, postId: string): Promise<Response> {
    const refused = await admit(context);
    if (refused) return refused;
    initDbConnection(context.env);
    const appId = getOttabaseConfig(context.env).appId;
    try {
        const [found] = (await Post.batch([
            { sql: READ_REPORT, params: [postId, WRITER_AUTHOR_ID, appId] },
        ])) as D1Result<Row>[];
        const row = found.results?.[0];
        if (!row) return refuse('No check report is stored for this post', 404, 'NOT_FOUND');
        return jsonResponse({
            id: postId,
            passed: row.passed === 1,
            contentSha256: json(row.content_sha256),
            report: json(row.report),
            storedAt: row.created_at,
        });
    } catch (error) {
        return failure(error, 'blog_writer_report_read_failed');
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
        const [posts, translations, tagRows, reports, covered] = (await Post.batch(
            READ_FOR_PUBLISH.map((sql, i) => ({ sql, params: i === 0 ? [postId, WRITER_AUTHOR_ID, appId] : [postId] })),
        )) as D1Result<Row>[];
        const post = posts.results?.[0];
        if (!post) return refuse('Post not found', 404, 'NOT_FOUND');
        if (post.status !== 'draft') return refuse('Only a draft can be published', 409, 'NOT_A_DRAFT');

        const tags = (tagRows.results ?? []).map((row) => String(row.slug));
        const sha: Record<string, string> = {};
        for (const version of [post, ...(translations.results ?? [])]) {
            const language = String(version.language);
            if (version !== post && version.status !== 'draft') {
                return refuse(`${language}: only a draft translation can be published`, 409, 'NOT_A_DRAFT');
            }
            const content = json(version.content);
            const seoMeta = json(version.seo_meta);
            const fields = { title: version.title, excerpt: version.excerpt, content };
            const image = json(version.hero_image) ?? (seoMeta as { ogImage?: unknown } | null)?.ogImage;
            const problem =
                (image ? 'an image is not allowed on a writer post' : null) ??
                writerTextProblem(fields) ??
                aiLineProblem(fields.content, aiLine[language], 'content');
            if (problem) return refuse(`${language}: ${problem}`, 422, 'WRITER_POST_REFUSED');
            sha[language] = await coverSha256(postId, language, { ...fields, slug: version.slug, seoMeta }, tags);
        }

        const report = reports.results?.[0];
        if (!report) return refuse('No check report is stored for this post', 422, 'NO_REPORT');
        if (report.passed !== 1) return refuse('The stored check report did not pass', 422, 'REPORT_FAILED');
        const covers = (json(report.content_sha256) ?? {}) as Record<string, unknown>;
        for (const language of new Set([...Object.keys(sha), ...Object.keys(covers)])) {
            const problem = !Object.hasOwn(sha, language)
                ? 'the check report covers a language the post does not have'
                : covers[language] === undefined
                  ? 'the check report does not cover this language'
                  : covers[language] !== sha[language]
                    ? 'the post changed after its check report'
                    : null;
            if (problem) return refuse(`${language}: ${problem}`, 422, 'REPORT_STALE');
        }

        const cover = covered.results?.[0]?.covered;
        const now = Date.now();
        const dayStart = now - (now % DAY_MS);
        const versionId = crypto.randomUUID();
        const [, published, , after] = (await Post.batch([
            {
                sql: SNAPSHOT_IF_PUBLISHABLE,
                params: [versionId, now, WRITER_AUTHOR_ID, postId, appId, WRITER_PLUGIN_ID, dayStart, dayStart + DAY_MS, cover],
            },
            { sql: PUBLISH_IF_SNAPSHOT, params: [versionId, now, postId] },
            { sql: PUBLISH_TRANSLATIONS_IF_SNAPSHOT, params: [versionId, now, postId] },
            { sql: WHY_NOT_PUBLISHED, params: [WRITER_PLUGIN_ID, appId, postId, cover] },
        ])) as [unknown, D1Result<Published>, unknown, D1Result<{ enabled: number | null; status: string | null; unchanged: number }>];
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
        if (!why.unchanged) return refuse('The post changed while it was being published', 409, 'CHANGED');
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
