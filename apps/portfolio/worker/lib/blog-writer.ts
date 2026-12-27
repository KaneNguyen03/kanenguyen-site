export const WRITER_AUTHOR_ID = 'ai-writer';
export const WRITER_PLUGIN_ID = 'blog-writer';
export const WRITER_LANGUAGES = ['en', 'vi'] as const;
export const RESERVED_SLUGS = ['index', 'archive', 'author', 'category', 'series', 'tag'];

export const reservedSlugProblem = (slug: string, path: string): string | null =>
    RESERVED_SLUGS.includes(slug) ? `${path}: "${slug}" is reserved by the blog's addresses` : null;

const MIN_KEY = /^[\x21-\x7e]{32,}$/;

export function usableWriterKey(secret: unknown): secret is string {
    return typeof secret === 'string' && MIN_KEY.test(secret);
}

async function sha256(value: string): Promise<Uint8Array> {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

export async function writerKeyMatches(authorization: string | null, secret: string): Promise<boolean> {
    const sent = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
    const [a, b] = await Promise.all([sha256(sent), sha256(secret)]);
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
}

export interface WriterPostInput {
    title: string;
    slug?: string;
    excerpt?: string;
    language: (typeof WRITER_LANGUAGES)[number];
    content: { blocks: Block[]; time?: number; version?: string };
    seoMeta?: { noIndex: boolean };
}

type Block = { id?: string; type: string; data: Record<string, unknown> };
type Fields = Record<string, (value: unknown, path: string) => string | null>;

const ONE_LINE_BAD = /[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;
const INLINE_TAG = /<(?:\/?(?:b|i|code)|\/a|a href="(https:\/\/[^"<>\s]+)")>/y;
const MAX_TEXT = 10_000;
const MAX_BLOCKS = 200;

const isObject = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === 'object' && !Array.isArray(value);

function httpsUrl(value: string): boolean {
    try {
        const url = new URL(value.replaceAll('&amp;', '&'));
        return url.protocol === 'https:' && url.hostname !== '';
    } catch {
        return false;
    }
}

function text(value: unknown, path: string, { required = true, max = MAX_TEXT } = {}): string | null {
    if (typeof value !== 'string') return `${path}: must be a string`;
    if (required && !value.trim()) return `${path}: must not be empty`;
    if (value.length > max) return `${path}: at most ${max} characters`;
    return null;
}

function plain(value: unknown, path: string, options?: { required?: boolean; max?: number }): string | null {
    const problem = text(value, path, options);
    if (problem) return problem;
    return (value as string).includes('<') ? `${path}: raw HTML is not allowed` : null;
}

export function inlineHtmlProblem(value: string, path: string): string | null {
    for (let at = value.indexOf('<'); at !== -1; at = value.indexOf('<', at + 1)) {
        INLINE_TAG.lastIndex = at;
        const match = INLINE_TAG.exec(value);
        if (!match) {
            const tag = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(value.slice(at))?.[1];
            return tag ? `${path}: <${tag.toLowerCase()}> is not allowed` : `${path}: raw HTML is not allowed`;
        }
        if (match[1] !== undefined && !httpsUrl(match[1])) return `${path}: a link must be an https address`;
    }
    return null;
}

function inline(value: unknown, path: string, options?: { required?: boolean }): string | null {
    return text(value, path, options) ?? inlineHtmlProblem(value as string, path);
}

function oneOf(...allowed: unknown[]) {
    return (value: unknown, path: string) =>
        allowed.includes(value) ? null : `${path}: must be one of ${allowed.map((a) => JSON.stringify(a)).join(', ')}`;
}

const optional =
    (check: (value: unknown, path: string) => string | null) => (value: unknown, path: string) =>
        value === undefined ? null : check(value, path);

function shape(value: unknown, path: string, fields: Fields, required: string[] = []): string | null {
    const at = (key: string) => (path ? `${path}.${key.slice(0, 40)}` : key.slice(0, 40));
    if (!isObject(value)) return `${path || 'body'}: must be an object`;
    for (const key of Object.keys(value)) if (!Object.hasOwn(fields, key)) return `${at(key)}: field not allowed`;
    for (const key of required) if (value[key] === undefined) return `${at(key)}: required`;
    for (const [key, check] of Object.entries(fields)) {
        const problem = check(value[key], at(key));
        if (problem) return problem;
    }
    return null;
}

function list(value: unknown, path: string, max: number, each: (item: unknown, path: string) => string | null) {
    if (!Array.isArray(value) || value.length === 0 || value.length > max) return `${path}: 1-${max} items`;
    for (let i = 0; i < value.length; i++) {
        const problem = each(value[i], `${path}[${i}]`);
        if (problem) return problem;
    }
    return null;
}

function listItem(depth: number) {
    return (value: unknown, path: string): string | null =>
        shape(
            value,
            path,
            {
                content: (v, p) => inline(v, p),
                items: (v, p) =>
                    v === undefined || (Array.isArray(v) && v.length === 0)
                        ? null
                        : depth >= 3
                          ? `${p}: lists nest at most 3 deep`
                          : list(v, p, 100, listItem(depth + 1)),
            },
            ['content'],
        );
}

const reference = (value: unknown, path: string) =>
    shape(
        value,
        path,
        {
            id: optional((v, p) => plain(v, p, { max: 64 })),
            url: (v, p) => plain(v, p, { max: 2048 }) ?? (httpsUrl(v as string) ? null : `${p}: must be an https address`),
            title: (v, p) => plain(v, p, { max: 500 }),
            authors: optional((v, p) => plain(v, p, { required: false, max: 500 })),
            year: optional((v, p) => plain(v, p, { required: false, max: 16 })),
            accessedDate: optional((v, p) => plain(v, p, { required: false, max: 32 })),
            note: optional((v, p) => plain(v, p, { required: false, max: 500 })),
        },
        ['url', 'title'],
    );

const BLOCKS: Record<string, { fields: Fields; required: string[] }> = {
    paragraph: { fields: { text: (v, p) => inline(v, p) }, required: ['text'] },
    header: { fields: { text: (v, p) => plain(v, p, { max: 300 }), level: oneOf(2, 3) }, required: ['text', 'level'] },
    list: {
        fields: { style: oneOf('unordered', 'ordered'), items: (v, p) => list(v, p, 100, listItem(1)) },
        required: ['style', 'items'],
    },
    quote: {
        fields: {
            text: (v, p) => plain(v, p),
            caption: optional((v, p) => inline(v, p, { required: false })),
            alignment: optional(oneOf('left', 'center')),
        },
        required: ['text'],
    },
    code: {
        fields: {
            code: (v, p) => text(v, p, { max: 20_000 }),
            language: optional((v, p) =>
                typeof v === 'string' && /^[a-z0-9][a-z0-9+#.-]{0,31}$/.test(v) ? null : `${p}: not a language name`,
            ),
        },
        required: ['code'],
    },
    table: {
        fields: {
            withHeadings: optional((v, p) => (typeof v === 'boolean' ? null : `${p}: must be true or false`)),
            content: (v, p) =>
                list(v, p, 100, (row, rp) => list(row, rp, 20, (cell, cp) => plain(cell, cp, { required: false }))),
        },
        required: ['content'],
    },
    warning: {
        fields: { title: (v, p) => plain(v, p, { required: false, max: 300 }), message: (v, p) => inline(v, p) },
        required: ['title', 'message'],
    },
    delimiter: { fields: {}, required: [] },
    references: {
        fields: { style: oneOf('numbered', 'footnote'), items: (v, p) => list(v, p, 50, reference) },
        required: ['style', 'items'],
    },
};

function blockProblem(value: unknown, path: string): string | null {
    if (!isObject(value)) return `${path}: must be an object`;
    const type = value.type;
    if (typeof type !== 'string') return `${path}.type: required`;
    const spec = Object.hasOwn(BLOCKS, type) ? BLOCKS[type] : null;
    if (!spec) return `${path}.type: ${JSON.stringify(type.slice(0, 40))} is not allowed`;
    return shape(
        value,
        path,
        {
            id: optional((v, p) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? null : `${p}: not an id`)),
            type: () => null,
            data: (v, p) => shape(v, p, spec.fields, spec.required),
        },
        ['data'],
    );
}

export function contentProblem(value: unknown): string | null {
    return shape(
        value,
        'content',
        {
            time: optional((v, p) => (Number.isSafeInteger(v) ? null : `${p}: must be a whole number`)),
            version: optional((v, p) => plain(v, p, { max: 32 })),
            blocks: (v, p) => list(v, p, MAX_BLOCKS, blockProblem),
        },
        ['blocks'],
    );
}

function oneLine(value: unknown, path: string, min: number, max: number): string | null {
    if (typeof value !== 'string') return `${path}: must be a string`;
    const trimmed = value.trim();
    if (trimmed.length < min || trimmed.length > max) return `${path}: ${min}-${max} characters`;
    return ONE_LINE_BAD.test(value) ? `${path}: control or direction characters are not allowed` : null;
}

export function writerTextProblem(post: Record<string, unknown>): string | null {
    return (
        oneLine(post.title, 'title', 3, 200) ??
        (post.excerpt === undefined || post.excerpt === null ? null : oneLine(post.excerpt, 'excerpt', 0, 500)) ??
        contentProblem(post.content)
    );
}

const seoMeta = optional((v, p) =>
    shape(v, p, { noIndex: (x, q) => (typeof x === 'boolean' ? null : `${q}: must be true or false`) }, ['noIndex']),
);

const slug = (v: unknown, p: string) =>
    typeof v === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= 120
        ? null
        : `${p}: lowercase letters, digits and single hyphens, at most 120`;

export type WriterTranslationInput = Omit<WriterPostInput, 'language'> & { slug: string };

function parseVersion(body: unknown, fields: Fields, required: string[]): WriterTranslationInput | string {
    if (!isObject(body)) return 'Body must be a JSON object';
    const all: Fields = { title: () => null, excerpt: () => null, content: () => null, seoMeta, ...fields };
    const problem = shape(body, '', all, required) ?? writerTextProblem(body);
    if (problem) return problem;
    return {
        title: (body.title as string).trim(),
        slug: body.slug as string,
        excerpt: (body.excerpt as string | undefined)?.trim() || undefined,
        content: body.content as WriterPostInput['content'],
        seoMeta: body.seoMeta as WriterPostInput['seoMeta'],
    };
}

export function parseWriterPost(body: unknown): WriterPostInput | string {
    const fields = { slug: optional(slug), language: optional(oneOf(...WRITER_LANGUAGES)) };
    const version = parseVersion(body, fields, ['title', 'content']);
    if (typeof version === 'string') return version;
    return { ...version, language: ((body as Record<string, unknown>).language as WriterPostInput['language']) ?? 'en' };
}

export const parseWriterTranslation = (body: unknown) => parseVersion(body, { slug }, ['title', 'slug', 'content']);

export interface WriterReportInput {
    passed: boolean;
    contentSha256: Record<string, string>;
    report: Record<string, unknown>;
}

export function parseWriterReport(body: unknown): WriterReportInput | string {
    const hex = optional((v, p) => (typeof v === 'string' && /^[0-9a-f]{64}$/.test(v) ? null : `${p}: 64 lowercase hex characters`));
    const languages = Object.fromEntries(WRITER_LANGUAGES.map((language) => [language, hex]));
    const fields: Fields = {
        passed: (v, p) => (typeof v === 'boolean' ? null : `${p}: must be true or false`),
        contentSha256: (v, p) => shape(v, p, languages) ?? (Object.keys(v as object).length ? null : `${p}: names no language`),
        report: (v, p) => (isObject(v) ? null : `${p}: must be an object`),
    };
    return shape(body, '', fields, ['passed', 'contentSha256', 'report']) ?? (body as WriterReportInput);
}

export interface CoveredVersion {
    slug: unknown;
    title: unknown;
    excerpt: unknown;
    content: unknown;
    seoMeta: unknown;
}

/**
 * The SHA-256, in lowercase hex, that a check report gives for one language of a writer post: of
 * JSON.stringify([postId, language, slug, title, excerpt, content, seoMeta, tags]), where content and
 * seoMeta are objects, an absent excerpt, content or seoMeta is null, and tags are the post's tag slugs, sorted.
 */
export async function coverSha256(postId: string, language: string, v: CoveredVersion, tags: string[]): Promise<string> {
    const covered = [postId, language, v.slug, v.title, v.excerpt ?? null, v.content ?? null, v.seoMeta ?? null, [...tags].sort()];
    return [...(await sha256(JSON.stringify(covered)))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function parseWriterTags(body: unknown): string[] | string {
    const tag = (v: unknown, p: string) => (typeof v === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= 100 ? null : `${p}: not a tag's slug`);
    const tags = (v: unknown, p: string) => (Array.isArray(v) && v.length === 0 ? null : list(v, p, 10, tag));
    return shape(body, '', { tags }, ['tags']) ?? [...new Set((body as { tags: string[] }).tags)];
}

export function aiLineProblem(content: unknown, wording: unknown, path: string): string | null {
    if (typeof wording !== 'string' || !wording.trim()) return `${path}: no AI line is set for this language`;
    const blocks = isObject(content) && Array.isArray(content.blocks) ? content.blocks : [];
    const last = blocks[blocks.length - 1] as Block | undefined;
    if (last?.type !== 'paragraph' || typeof last.data?.text !== 'string') {
        return `${path}: the last block must be the AI line paragraph`;
    }
    if (!last.data.text.startsWith(wording)) return `${path}: the last paragraph does not start with the AI line`;
    const rest = last.data.text.slice(wording.length);
    return /<a href="https:\/\/[^"<>\s]+">/.test(rest) ? null : `${path}: the AI line links no source`;
}
