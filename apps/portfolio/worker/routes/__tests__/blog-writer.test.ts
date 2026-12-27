// @vitest-environment node
/// <reference path="../../../ottabase/__tests__/node-sqlite.d.ts" />
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getSession } from '@ottabase/auth/backend';
import { createD1Driver } from '@ottabase/db/drizzle-d1';
import { OttablogPlugin, Post, PostTranslation } from '@ottabase/ottablog';
import { autoInit } from '@ottabase/ottaorm';
import { Role, User } from '@ottabase/ottaorm/models';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import workerHandler from '../../../cloudflare-worker';
import { getAllSchemas } from '../../../ottabase/db/schemas-helper';
import { buildAppMigrations } from '../../../ottabase/migrations';
import { packages } from '../../../ottabase/packages';
import { memoryKv, sqliteD1 } from '../../../ottabase/__tests__/sqlite-d1';
import appRoutes from '../../lib/app-routes.json';
import { coverSha256, RESERVED_SLUGS, WRITER_AUTHOR_ID, WRITER_PLUGIN_ID } from '../../lib/blog-writer';

vi.mock('@ottabase/auth/backend', async () => {
    const actual = await vi.importActual<Record<string, unknown>>('@ottabase/auth/backend');
    return { ...actual, getSession: vi.fn() };
});

const ORIGIN = 'https://acme.test';
const KEY = randomBytes(36).toString('base64url');
const DAY = 86_400_000;
let env: CloudflareEnv;
let d1: D1Database;
let ip = 1;
let aiLine: Record<string, string>;
let authorName = '';

type Call = { status: number; body: any };

async function call(path: string, init: RequestInit & { key?: string | null; from?: string } = {}): Promise<Call> {
    const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as unknown as ExecutionContext;
    const headers = new Headers(init.headers);
    if (init.key !== undefined && init.key !== null) headers.set('authorization', `Bearer ${init.key}`);
    if (init.body) headers.set('content-type', 'application/json');
    headers.set('CF-Connecting-IP', init.from ?? `198.18.${Math.floor(ip / 250)}.${(ip++ % 250) + 1}`);
    const response = await workerHandler.fetch!(new Request(`${ORIGIN}${path}`, { ...init, headers }), env, ctx);
    const text = await response.text();
    let body: any = null;
    try {
        body = text ? JSON.parse(text) : null;
    } catch {
        body = text;
    }
    return { status: response.status, body };
}

const para = (text: string) => ({ type: 'paragraph', data: { text } });
const source = '<a href="https://react.dev/blog">React blog</a>';
const signed = (language = 'en') => para(`${aiLine[language]} ${source}`);
const refs = (data: Record<string, unknown> = {}) => ({
    type: 'references',
    data: { style: 'numbered', items: [{ id: 's1', url: 'https://react.dev/blog', title: 'React blog', accessedDate: '2027-01-01' }], ...data },
});

function post(over: Record<string, unknown> = {}, blocks: unknown[] = [para('Body text.'), signed()]) {
    return { title: `A writer note ${ip}`, content: { blocks }, ...over };
}

const draft = (body: unknown = post(), key: string | null = KEY) =>
    call('/api/blog-writer/posts', { method: 'POST', key, body: JSON.stringify(body) });
const publish = (id: string, key: string | null = KEY) =>
    call(`/api/blog-writer/posts/${id}/publish`, { method: 'POST', key });

const viBody = (over: Record<string, unknown> = {}) => ({
    title: `Ghi chú ${ip}`,
    slug: `ghi-chu-${ip}-${day}`,
    content: { blocks: [para('Nội dung.'), signed('vi')] },
    ...over,
});
const translate = (id: string, body: unknown = viBody(), key: string | null = KEY) =>
    call(`/api/blog-writer/posts/${id}/translation`, { method: 'POST', key, body: JSON.stringify(body) });
const translations = (id: string) =>
    d1.prepare('SELECT COUNT(*) AS n FROM post_translations WHERE post_id = ?').bind(id).first<number>('n');

const putTags = (id: string, tags: unknown, key: string | null = KEY) =>
    call(`/api/blog-writer/posts/${id}/tags`, { method: 'PUT', key, body: JSON.stringify({ tags }) });
const linked = async (id: string) =>
    (
        await d1
            .prepare('SELECT g.slug FROM post_tag_links l JOIN post_tags g ON g.id = l.tag_id WHERE l.post_id = ? ORDER BY g.slug')
            .bind(id)
            .all<{ slug: string }>()
    ).results.map((row) => row.slug);

const storeReport = (id: string, body: unknown, key: string | null = KEY) =>
    call(`/api/blog-writer/posts/${id}/report`, { method: 'PUT', key, body: JSON.stringify(body) });

async function covers(id: string): Promise<Record<string, string>> {
    const columns = 'language, slug, title, excerpt, content, seo_meta';
    const rows = [
        ...(await d1.prepare(`SELECT ${columns} FROM posts WHERE id = ?`).bind(id).all<any>()).results,
        ...(await d1.prepare(`SELECT ${columns} FROM post_translations WHERE post_id = ?`).bind(id).all<any>()).results,
    ];
    const tags = await linked(id);
    const parsed = (value: string | null) => {
        const once = value === null ? null : JSON.parse(value);
        return typeof once === 'string' ? JSON.parse(once) : once;
    };
    const version = (row: any) => ({ ...row, content: parsed(row.content), seoMeta: parsed(row.seo_meta) });
    return Object.fromEntries(await Promise.all(rows.map(async (row) => [row.language, await coverSha256(id, row.language, version(row), tags)])));
}

async function report(id: string, passed = true): Promise<void> {
    const res = await storeReport(id, { passed, contentSha256: await covers(id), report: { checks: [] } });
    expect(res.status).toBe(200);
}

async function newDraft(body: unknown = post()): Promise<string> {
    const res = await draft(body);
    expect(res.status).toBe(201);
    await report(res.body.id);
    return res.body.id;
}

function afterTheRead(change: () => Promise<unknown>) {
    const real = d1.batch.bind(d1);
    return vi.spyOn(d1, 'batch').mockImplementationOnce(async (statements) => {
        const results = await real(statements);
        await change();
        return results;
    });
}

const status = async (id: string) => (await Post.find(id))?.get('status');
const versions = async (id: string) =>
    d1.prepare('SELECT COUNT(*) AS n FROM post_versions WHERE post_id = ?').bind(id).first<number>('n');
const setSwitch = (on: boolean) =>
    d1.prepare('UPDATE ottablog_plugins SET enabled = ? WHERE plugin_id = ?').bind(on ? 1 : 0, WRITER_PLUGIN_ID).run();

let day = Date.UTC(2027, 0, 1);
function nextDay(offset = 12 * 3600_000) {
    day += DAY;
    vi.setSystemTime(day + offset);
}

function admin(on: boolean) {
    vi.mocked(getSession).mockResolvedValue(
        on ? ({ user: { id: 'kane', organizationId: null, roles: [], permissions: ['*:*'], platformAdmin: true } } as never) : null,
    );
}

beforeAll(async () => {
    d1 = sqliteD1();
    env = {
        OBCF_KV: memoryKv(),
        OBCF_D1: d1,
        ENVIRONMENT: 'test',
        AUTH_SECRET: 'an-auth-secret-long-enough-to-seal-with',
        AUTH_URL: ORIGIN,
        BLOG_WRITER_KEY: KEY,
    } as unknown as CloudflareEnv;
    const result = await autoInit({
        driver: createD1Driver(d1),
        schema: getAllSchemas(),
        customMigrations: buildAppMigrations(),
        suppressIndexes: packages.suppressIndexes(),
        verbose: false,
    });
    expect(result.details.errors).toEqual([]);
    admin(false);
    await call('/api/health');
    const kane = (await User.create({ id: 'kane', email: 'kane@acme.test', name: 'Kane' } as never)) as User;
    const owner = (await Role.create({ name: 'test_platform_owner', permissions: JSON.stringify(['*:*']) } as never)) as Role;
    await kane.assignRole(String(owner.get('id')), undefined, 'system');
    await d1.exec(readFileSync(`${import.meta.dirname}/../../../db/agent-author.sql`, 'utf8'));
    await d1.exec(readFileSync(`${import.meta.dirname}/../../../db/migrations/0001-writer-check-reports.sql`, 'utf8'));
    const config = await d1.prepare('SELECT config FROM ottablog_plugins WHERE plugin_id = ?').bind(WRITER_PLUGIN_ID).first<string>('config');
    aiLine = JSON.parse(String(config)).aiLine;
    authorName = String((await User.find(WRITER_AUTHOR_ID))?.get('name'));
    await setSwitch(true);
    await d1
        .prepare('INSERT INTO ottablog_settings (id, app_id, default_language, supported_languages, fallback_to_default, created_at, updated_at) VALUES (?, ?, ?, ?, 1, 1, 1)')
        .bind('settings', 'portfolio', 'en', JSON.stringify([{ code: 'en', name: 'English' }, { code: 'vi', name: 'Vietnamese' }]))
        .run();
    for (const [slug, app, type] of [['typescript', 'portfolio', 'post'], ['react', 'portfolio', 'post'], ['nodejs', 'portfolio', 'post'], ['elsewhere', 'otta-web', 'post'], ['a-kind', 'portfolio', 'category']]) {
        await d1
            .prepare('INSERT INTO post_tags (id, name, slug, app_id, organization_id, type, created_at) VALUES (?, ?, ?, ?, NULL, ?, 1)')
            .bind(`tag-${slug}`, slug, slug, app, type)
            .run();
    }
}, 60_000);

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    nextDay();
    admin(false);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    (env as { BLOG_WRITER_KEY?: string }).BLOG_WRITER_KEY = KEY;
});

describe('the key', () => {
    const setKey = (value: string | undefined) => ((env as { BLOG_WRITER_KEY?: string }).BLOG_WRITER_KEY = value);

    it('closes the route when no secret is set, or one shorter than 32 characters', async () => {
        setKey(undefined);
        expect((await draft()).status).toBe(503);
        setKey(KEY.slice(0, 31));
        expect((await draft(post(), KEY.slice(0, 31))).status).toBe(503);
        setKey(`${KEY.slice(0, 31)} `);
        expect((await draft(post(), KEY.slice(0, 31))).status).toBe(503);
    });

    it('answers 401 to a missing, empty, short, long, spaced, misplaced or lower-case key', async () => {
        const before = await d1.prepare('SELECT COUNT(*) AS n FROM posts').first<number>('n');
        const cases: Array<[string, RequestInit & { key?: string | null }, string]> = [
            ['none', {}, '/api/blog-writer/posts'],
            ['empty', { key: '' }, '/api/blog-writer/posts'],
            ['prefix', { key: KEY.slice(0, -1) }, '/api/blog-writer/posts'],
            ['longer', { key: `${KEY}x` }, '/api/blog-writer/posts'],
            ['space inside', { key: ` ${KEY}` }, '/api/blog-writer/posts'],
            ['word after', { key: `${KEY} x` }, '/api/blog-writer/posts'],
            ['query string', {}, `/api/blog-writer/posts?key=${KEY}&authorization=Bearer%20${KEY}`],
            ['lower-case scheme', { headers: { authorization: `bearer ${KEY}` } }, '/api/blog-writer/posts'],
            ['other scheme', { headers: { authorization: `Basic ${KEY}` } }, '/api/blog-writer/posts'],
        ];
        for (const [label, init, path] of cases) {
            const res = await call(path, { method: 'POST', body: JSON.stringify(post()), ...init });
            expect([label, res.status, JSON.stringify(res.body).includes(KEY.slice(4, 12))]).toEqual([label, 401, false]);
        }
        expect(await d1.prepare('SELECT COUNT(*) AS n FROM posts').first<number>('n')).toBe(before);
    });

    it('takes the right key', async () => {
        expect((await draft()).status).toBe(201);
    });

    it('puts the rate limiter in front: the 11th call in a minute from one address gets 429', async () => {
        const answers: number[] = [];
        for (let i = 0; i < 11; i++) answers.push((await call('/api/blog-writer/posts', { method: 'POST', from: '198.51.100.9' })).status);
        expect(answers).toEqual([...Array(10).fill(401), 429]);
    });
});

describe('the payload', () => {
    const refusals: Array<[string, () => unknown, RegExp]> = [
        ['an image block', () => post({}, [{ type: 'image', data: { file: { url: 'https://x.test/a.png' } } }, signed()]), /blocks\[0\]\.type: "image" is not allowed/],
        ['an image field', () => post({}, [{ type: 'paragraph', data: { text: 'x', image: 'https://x.test/a.png' } }, signed()]), /blocks\[0\]\.data\.image: field not allowed/],
        ['a hero image', () => post({ heroImage: { url: 'https://x.test/a.png' } }), /^heroImage: field not allowed/],
        ['raw HTML', () => post({}, [para('<div>x</div>'), signed()]), /<div> is not allowed/],
        ['a script', () => post({}, [para('<script>alert(1)</script>'), signed()]), /<script> is not allowed/],
        ['an inline image', () => post({}, [para('<img src="https://x.test/a.png">'), signed()]), /<img> is not allowed/],
        ['a raw block', () => post({}, [{ type: 'raw', data: { html: '<b>x</b>' } }, signed()]), /"raw" is not allowed/],
        ['a javascript: link', () => post({}, [para('<a href="javascript:alert(1)">x</a>'), signed()]), /raw HTML is not allowed|<a> is not allowed/],
        ['an http link', () => post({}, [para('<a href="http://x.test/">x</a>'), signed()]), /<a> is not allowed/],
        ['a link with a handler', () => post({}, [para('<a href="https://x.test/" onclick="x()">x</a>'), signed()]), /<a> is not allowed/],
        ['a status', () => post({ status: 'published' }), /^status: field not allowed/],
        ['an author', () => post({ authorId: 'kane' }), /^authorId: field not allowed/],
        ['noIndex as the text "false"', () => post({ seoMeta: { noIndex: 'false' } }), /^seoMeta\.noIndex: must be true or false/],
        ['noIndex as the text "true"', () => post({ seoMeta: { noIndex: 'true' } }), /^seoMeta\.noIndex: must be true or false/],
        ['noIndex as 1', () => post({ seoMeta: { noIndex: 1 } }), /^seoMeta\.noIndex: must be true or false/],
        ['noIndex as null', () => post({ seoMeta: { noIndex: null } }), /^seoMeta\.noIndex: must be true or false/],
        ['search settings without noIndex', () => post({ seoMeta: {} }), /^seoMeta\.noIndex: required/],
        ['a search setting other than noIndex', () => post({ seoMeta: { noIndex: false, title: 'x' } }), /^seoMeta\.title: field not allowed/],
        ['search settings as text', () => post({ seoMeta: '{"noIndex":true}' }), /^seoMeta: must be an object/],
        ['a block field off the list', () => post({}, [{ type: 'header', data: { text: 'x', level: 2, anchor: 'y' } }, signed()]), /data\.anchor: field not allowed/],
        ['a references style other than numbered or footnote', () => post({}, [refs({ style: 'numbered fixed inset-0 z-50' }), signed()]), /data\.style: must be one of "numbered", "footnote"/],
        ['a code language outside the pattern', () => post({}, [{ type: 'code', data: { code: 'x', language: 'ts fixed inset-0' } }, signed()]), /data\.language: not a language name/],
        ['references items that are not a list', () => post({}, [refs({ items: 'x' }), signed()]), /data\.items: 1-50 items/],
        ['a reference that is null', () => post({}, [refs({ items: [null] }), signed()]), /data\.items\[0\]: must be an object/],
        ['a reference address that is a number', () => post({}, [refs({ items: [{ url: 42, title: 'X' }] }), signed()]), /items\[0\]\.url: must be a string/],
        ['a reference address that is not https', () => post({}, [refs({ items: [{ url: 'http://x.test/', title: 'X' }] }), signed()]), /items\[0\]\.url: must be an https address/],
        ['a reference title that is an object', () => post({}, [refs({ items: [{ url: 'https://x.test/', title: {} }] }), signed()]), /items\[0\]\.title: must be a string/],
        ['a reference note that is a number', () => post({}, [refs({ items: [{ url: 'https://x.test/', title: 'X', note: 0 }] }), signed()]), /items\[0\]\.note: must be a string/],
        ['a warning message with raw HTML', () => post({}, [{ type: 'warning', data: { title: 'Note', message: '<div>x</div>' } }, signed()]), /data\.message: <div> is not allowed/],
        ['a delimiter with data', () => post({}, [{ type: 'delimiter', data: { style: 'x' } }, signed()]), /data\.style: field not allowed/],
    ];
    for (const [label, body, message] of refusals) {
        it(`refuses ${label} by name`, async () => {
            const res = await draft(body());
            expect(res.status).toBe(400);
            expect(res.body.error).toMatch(message);
        });
    }

    it('stores noIndex as the boolean it was sent', async () => {
        for (const noIndex of [true, false]) {
            const id = await newDraft(post({ seoMeta: { noIndex } }));
            const stored = await d1.prepare('SELECT seo_meta FROM posts WHERE id = ?').bind(id).first<string>('seo_meta');
            expect(JSON.parse(String(stored))).toEqual({ noIndex });
        }
    });

    it('takes the nine block types of the writer study, each of which the post page shows', async () => {
        const blocks = [
            { id: 'b1', type: 'paragraph', data: { text: 'A <b>bold</b>, <i>slanted</i>, <code>x</code> and <a href="https://x.test/">link</a>.' } },
            { id: 'b2', type: 'header', data: { text: 'Heading', level: 2 } },
            { id: 'b3', type: 'list', data: { style: 'unordered', items: [{ content: 'One', items: [] }] } },
            { id: 'b4', type: 'quote', data: { text: 'Words', caption: source, alignment: 'left' } },
            { id: 'b5', type: 'code', data: { code: 'const a: Array<number> = [];', language: 'typescript' } },
            { id: 'b6', type: 'table', data: { withHeadings: true, content: [['A', 'B'], ['1', '2']] } },
            { id: 'b7', type: 'warning', data: { title: 'Note', message: 'Careful with <code>any</code>.' } },
            { id: 'b8', type: 'delimiter', data: {} },
            refs({ style: 'footnote' }),
            signed(),
        ];
        expect((await draft(post({}, blocks))).status).toBe(201);
    });
});

describe('slugs', () => {
    it("refuses a slug a translation holds, as Kane's Vietnamese one, and writes no post", async () => {
        await PostTranslation.create({
            postId: 'kanes-post',
            language: 'vi',
            title: 'Bài của Kane',
            slug: `kanes-post-vi-${day}`,
            content: { blocks: [para('Của tôi.')] },
            appId: 'portfolio',
            organizationId: null,
        } as never);
        const before = await d1.prepare('SELECT COUNT(*) AS n FROM posts').first<number>('n');
        const res = await draft(post({ slug: `kanes-post-vi-${day}` }));
        expect([res.status, res.body.code, res.body.error]).toEqual([409, 'SLUG_TAKEN', `slug: "kanes-post-vi-${day}" is the address of a translation`]);
        expect(await d1.prepare('SELECT COUNT(*) AS n FROM posts').first<number>('n')).toBe(before);
    });

    it('refuses index and the first segment of every route under /blog/, sent or made from the title', async () => {
        const segments = appRoutes.flatMap((route) => /^\/blog\/([a-z]+)\//.exec(route)?.[1] ?? []);
        expect(segments.length).toBeGreaterThan(0);
        expect(RESERVED_SLUGS).toEqual(expect.arrayContaining(['index', ...segments]));
        for (const slug of RESERVED_SLUGS) {
            const res = await draft(post({ slug }));
            expect([slug, res.status, res.body.error]).toEqual([slug, 400, `slug: "${slug}" is reserved by the blog's addresses`]);
        }
        expect((await draft(post({ title: 'Index' }))).body.error).toBe('slug: "index" is reserved by the blog\'s addresses');
        expect((await draft(post({ slug: 'index-of-changes' }))).status).toBe(201);
    });
});

describe('the draft limit', () => {
    const draftsOn = (start: number) =>
        d1
            .prepare('SELECT COUNT(*) AS n FROM posts WHERE author_id = ? AND created_at >= ? AND created_at < ?')
            .bind(WRITER_AUTHOR_ID, start, start + DAY)
            .first<number>('n');

    it('takes 10 drafts in a UTC day and refuses the 11th by name, until 00:00', async () => {
        vi.setSystemTime(day + DAY - 60_000);
        for (let i = 0; i < 10; i++) await newDraft();
        vi.setSystemTime(day + DAY - 1);
        const create = vi.spyOn(Post, 'create');
        const res = await draft();
        const inserts = create.mock.calls.length;
        create.mockRestore();
        expect([res.status, res.body.code, inserts]).toEqual([409, 'DRAFT_LIMIT', 0]);
        expect(await draftsOn(day)).toBe(10);
        vi.setSystemTime(day + DAY);
        expect((await draft()).status).toBe(201);
        day += DAY;
    });

    it('counts the drafts the writer created that day whatever became of them, and not one deleted since', async () => {
        for (let i = 0; i < 10; i++) await newDraft();
        await d1.prepare("UPDATE posts SET status = 'archived' WHERE author_id = ? AND created_at >= ?").bind(WRITER_AUTHOR_ID, day).run();
        expect((await draft()).status).toBe(409);
        await d1.prepare('DELETE FROM posts WHERE id = (SELECT id FROM posts WHERE author_id = ? AND created_at >= ? LIMIT 1)').bind(WRITER_AUTHOR_ID, day).run();
        expect((await draft()).status).toBe(201);
    });

    it('lets one of two drafts that both pass the first count at the limit through, twenty times over, and keeps nothing of the other', async () => {
        const create = Post.create.bind(Post) as (...args: unknown[]) => Promise<unknown>;
        for (let round = 0; round < 20; round++) {
            nextDay();
            for (let i = 0; i < 9; i++) await newDraft();
            let held: Array<() => void> = [];
            const both = vi.spyOn(Post, 'create').mockImplementation((async (...args: unknown[]) => {
                await new Promise<void>((go) => {
                    held.push(go);
                    if (held.length === 2) held.splice(0).forEach((release) => release());
                });
                return create(...args);
            }) as never);
            const answers = await Promise.all([draft(), draft()]);
            const inserts = both.mock.calls.length;
            both.mockRestore();
            held = [];
            expect([inserts, ...answers.map((r) => r.status).sort()]).toEqual([2, 201, 409]);
            expect(await draftsOn(day)).toBe(10);
        }
    });
});

describe('publish', () => {
    it('runs the trial scenario: a draft is not public, the publish puts it live under the agent, with a version', async () => {
        const created = await draft(post({ title: 'Daily note: typed contracts' }));
        expect(created.status).toBe(201);
        expect(created.body.status).toBe('draft');
        expect((await call(`/api/blog/posts/by-slug/${created.body.slug}`)).status).toBe(404);
        await report(created.body.id);
        const res = await publish(created.body.id);
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ status: 'published', version: 1 });
        const shown = await call(`/api/blog/posts/by-slug/${created.body.slug}`);
        expect(shown.status).toBe(200);
        expect(shown.body.status).toBe('published');
        expect(shown.body.author?.name).toBe(authorName);
        expect(shown.body.authorId).toBe(WRITER_AUTHOR_ID);
        expect(await versions(created.body.id)).toBe(1);
    });

    it('refuses a second publish on the same UTC day; the refused draft stays a draft with no version', async () => {
        const first = await newDraft();
        const second = await newDraft();
        expect((await publish(first)).status).toBe(200);
        const res = await publish(second);
        expect([res.status, res.body.code]).toEqual([409, 'DAILY_LIMIT']);
        expect([await status(second), await versions(second)]).toEqual(['draft', 0]);
    });

    it('counts the UTC day: 23:59 and 00:00 are two days, 00:00 and 00:01 one', async () => {
        const [a, b, c] = [await newDraft(), await newDraft(), await newDraft()];
        vi.setSystemTime(day + DAY - 60_000);
        expect((await publish(a)).status).toBe(200);
        vi.setSystemTime(day + DAY - 1);
        expect((await publish(b)).status).toBe(409);
        vi.setSystemTime(day + DAY);
        expect((await publish(b)).status).toBe(200);
        vi.setSystemTime(day + DAY + 60_000);
        expect((await publish(c)).status).toBe(409);
        day += DAY;
    });

    it('lets one of two publishes sent at once through, fifty times over, and leaves nothing of the other', async () => {
        for (let round = 0; round < 50; round++) {
            nextDay();
            const [a, b] = [await newDraft(), await newDraft()];
            const answers = await Promise.all([publish(a), publish(b)]);
            expect(answers.map((r) => r.status).sort()).toEqual([200, 409]);
            const loser = answers[0].status === 200 ? b : a;
            expect([await status(loser), await versions(loser)]).toEqual(['draft', 0]);
        }
        for (let round = 0; round < 10; round++) {
            nextDay();
            const id = await newDraft();
            const answers = await Promise.all([publish(id), publish(id)]);
            expect(answers.map((r) => r.status).sort()).toEqual([200, 409]);
            expect(await versions(id)).toBe(1);
        }
    });

    it('uses nothing of the day for a draft or a refused publish', async () => {
        const unsigned = await newDraft(post({}, [para('Body text.')]));
        expect((await publish(unsigned)).status).toBe(422);
        const good = await newDraft();
        expect((await publish(good)).status).toBe(200);
    });

    it('leaves the post a draft with no version when the publish fails half way', async () => {
        const id = await newDraft();
        const batch = afterTheRead(async () => undefined).mockRejectedValueOnce(new Error('D1 went away'));
        expect((await publish(id)).status).toBe(500);
        batch.mockRestore();
        expect([await status(id), await versions(id)]).toEqual(['draft', 0]);
        expect((await publish(id)).status).toBe(200);
    });
});

describe('the translation', () => {
    it('gives a draft of the writer one Vietnamese translation, a draft that no public address shows', async () => {
        const id = await newDraft();
        const body = viBody();
        const res = await translate(id, body);
        expect([res.status, res.body]).toEqual([201, { id: expect.any(String), postId: id, language: 'vi', slug: body.slug, status: 'draft' }]);
        expect((await call(`/api/blog/posts/by-slug/${body.slug}?lang=vi`)).status).toBe(404);
        const again = await translate(id, viBody());
        expect([again.status, again.body.error]).toEqual([422, expect.stringMatching(/already exists/)]);
        expect(await translations(id)).toBe(1);
    });

    it('goes live with its post in one publish, under the agent, at both addresses', async () => {
        const id = await newDraft();
        const body = viBody();
        expect((await translate(id, body)).status).toBe(201);
        await report(id);
        const res = await publish(id);
        expect(res.status).toBe(200);
        const en = await call(`/api/blog/posts/by-slug/${res.body.slug}?lang=en`);
        const vi = await call(`/api/blog/posts/by-slug/${body.slug}?lang=vi`);
        expect([en.status, en.body.language, en.body.author?.name]).toEqual([200, 'en', authorName]);
        expect([vi.status, vi.body.language, vi.body.title, vi.body.author?.name]).toEqual([200, 'vi', body.title, authorName]);
        const after = await translate(id, viBody());
        expect([after.status, after.body.code]).toEqual([409, 'NOT_A_DRAFT']);
    });

    it('is refused at publish when it is no longer a draft, and nothing goes live', async () => {
        const id = await newDraft();
        expect((await translate(id)).status).toBe(201);
        await d1.prepare("UPDATE post_translations SET status = 'archived' WHERE post_id = ?").bind(id).run();
        await report(id);
        const res = await publish(id);
        expect([res.status, res.body.code, res.body.error]).toEqual([409, 'NOT_A_DRAFT', 'vi: only a draft translation can be published']);
        expect([await status(id), await versions(id)]).toEqual(['draft', 0]);
    });

    it('leaves the post and its translation drafts together when the publish fails half way', async () => {
        const id = await newDraft();
        expect((await translate(id)).status).toBe(201);
        await report(id);
        const batch = afterTheRead(async () => undefined).mockRejectedValueOnce(new Error('D1 went away'));
        expect((await publish(id)).status).toBe(500);
        batch.mockRestore();
        const viStatus = () => d1.prepare('SELECT status FROM post_translations WHERE post_id = ?').bind(id).first<string>('status');
        expect([await status(id), await viStatus()]).toEqual(['draft', 'draft']);
        expect((await publish(id)).status).toBe(200);
        expect([await status(id), await viStatus()]).toEqual(['published', 'published']);
    });

    it('goes live in the same batch as its post: a statement refused inside it leaves both drafts, either way round', async () => {
        const real = d1.batch.bind(d1);
        vi.spyOn(d1, 'batch').mockImplementation(async (statements) => {
            await d1.exec('BEGIN');
            try {
                const results = await real(statements);
                await d1.exec('COMMIT');
                return results;
            } catch (error) {
                await d1.exec('ROLLBACK');
                throw error;
            }
        });
        const viStatus = (id: string) => d1.prepare('SELECT status FROM post_translations WHERE post_id = ?').bind(id).first<string>('status');
        for (const table of ['post_translations', 'posts']) {
            nextDay();
            const id = await newDraft();
            expect((await translate(id)).status).toBe(201);
            await report(id);
            await d1.exec(`CREATE TRIGGER refuse_publish BEFORE UPDATE ON ${table} WHEN NEW.status = 'published' BEGIN SELECT RAISE(ABORT, 'refused'); END`);
            const refused = await publish(id).finally(() => d1.exec('DROP TRIGGER refuse_publish'));
            expect([table, refused.status, await status(id), await viStatus(id), await versions(id)]).toEqual([table, 500, 'draft', 'draft', 0]);
            expect((await publish(id)).status).toBe(200);
            expect([await status(id), await viStatus(id)]).toEqual(['published', 'published']);
        }
    });

    it("refuses one for Kane's post, a Vietnamese post, or a post published between its check and its write, and leaves none", async () => {
        const kanes = await Post.create({
            title: "Kane's draft",
            slug: `kanes-translated-${day}`,
            status: 'draft',
            content: { blocks: [para('Mine.')] },
            appId: 'portfolio',
            organizationId: null,
            authorId: 'kane',
            userId: 'kane',
        } as never);
        const kaneId = String(kanes.get('id'));
        expect((await translate(kaneId)).status).toBe(404);
        const viet = await newDraft(post({ language: 'vi' }, [para('Nội dung.'), signed('vi')]));
        expect((await translate(viet)).body.code).toBe('NOT_ENGLISH');
        const raced = await newDraft();
        const create = PostTranslation.createForPost.bind(PostTranslation);
        const spy = vi.spyOn(PostTranslation, 'createForPost').mockImplementationOnce(async (...args) => {
            await d1.prepare("UPDATE posts SET status = 'published' WHERE id = ?").bind(raced).run();
            return create(...args);
        });
        const res = await translate(raced);
        spy.mockRestore();
        expect([res.status, res.body.code]).toEqual([409, 'NOT_A_DRAFT']);
        expect([await translations(kaneId), await translations(viet), await translations(raced)]).toEqual([0, 0, 0]);
    });

    it('refuses a reserved slug, a missing slug, a post\'s or a translation\'s slug and search settings other than a boolean noIndex', async () => {
        const id = await newDraft();
        const taken = await draft();
        const other = await newDraft();
        const translated = viBody();
        expect((await translate(other, translated)).status).toBe(201);
        const cases: Array<[Record<string, unknown>, number, RegExp]> = [
            [{ slug: 'index' }, 400, /^slug: "index" is reserved/],
            [{ slug: undefined }, 400, /^slug: required/],
            [{ slug: taken.body.slug }, 422, /used by a canonical post/],
            [{ slug: translated.slug }, 409, /^slug: "[^"]+" is the address of a translation$/],
            [{ seoMeta: { noIndex: 'true' } }, 400, /^seoMeta\.noIndex: must be true or false/],
            [{ language: 'en' }, 400, /^language: field not allowed/],
            [{ content: { blocks: [{ type: 'image', data: {} }, signed('vi')] } }, 400, /"image" is not allowed/],
        ];
        for (const [over, code, message] of cases) {
            const res = await translate(id, viBody(over));
            expect([JSON.stringify(over), res.status, res.body.error]).toEqual([JSON.stringify(over), code, expect.stringMatching(message)]);
        }
        expect(await translations(id)).toBe(0);
        const res = await translate(id, viBody({ seoMeta: { noIndex: true } }));
        expect(res.status).toBe(201);
        const [stored] = await PostTranslation.where({ postId: id }, { select: ['seoMeta'] });
        expect(stored.get('seoMeta')).toEqual({ noIndex: true });
    });
});

describe('tags', () => {
    const tagRows = () => d1.prepare('SELECT COUNT(*) AS n FROM post_tags').first<number>('n');

    it('links a draft of the writer to tags the site has, sets them again on each call, and creates none', async () => {
        const id = await newDraft();
        const before = await tagRows();
        const res = await putTags(id, ['typescript', 'react', 'typescript']);
        expect([res.status, res.body]).toEqual([200, { id, tags: ['typescript', 'react'] }]);
        expect(await linked(id)).toEqual(['react', 'typescript']);
        expect((await putTags(id, ['nodejs'])).status).toBe(200);
        expect(await linked(id)).toEqual(['nodejs']);
        expect((await putTags(id, [])).status).toBe(200);
        expect(await linked(id)).toEqual([]);
        expect(await tagRows()).toBe(before);
    });

    it("refuses by name a tag the site does not have, another app's, or another kind's, and links nothing", async () => {
        const id = await newDraft();
        await putTags(id, ['react']);
        for (const slug of ['no-such-tag', 'elsewhere', 'a-kind']) {
            const res = await putTags(id, ['typescript', slug]);
            expect([res.status, res.body.code, res.body.error]).toEqual([422, 'UNKNOWN_TAG', `tags: "${slug}" is not a tag of this site`]);
        }
        expect(await linked(id)).toEqual(['react']);
    });

    it("changes no link of Kane's post or of a published writer post", async () => {
        const kanes = await Post.create({
            title: "Kane's tagged post",
            slug: `kanes-tagged-${day}`,
            status: 'published',
            content: { blocks: [para('Mine.')] },
            appId: 'portfolio',
            organizationId: null,
            authorId: 'kane',
            userId: 'kane',
        } as never);
        const kaneId = String(kanes.get('id'));
        await d1.prepare("INSERT INTO post_tag_links (id, post_id, tag_id, created_at) VALUES (?, ?, 'tag-react', 1)").bind(`l-${kaneId}`, kaneId).run();
        expect((await putTags(kaneId, ['nodejs'])).status).toBe(404);
        expect((await putTags(kaneId, [])).status).toBe(404);
        expect(await linked(kaneId)).toEqual(['react']);
        const id = await newDraft();
        await putTags(id, ['typescript']);
        await report(id);
        expect((await publish(id)).status).toBe(200);
        const res = await putTags(id, ['nodejs']);
        expect([res.status, res.body.code]).toEqual([409, 'NOT_A_DRAFT']);
        expect(await linked(id)).toEqual(['typescript']);
        const shown = await call(`/api/blog/posts/by-slug/${(await Post.find(id))?.get('slug')}`);
        expect(shown.body.tags.map((tag: { slug: string }) => tag.slug)).toEqual(['typescript']);
    });

    it('refuses more than 10 tags, a slug that is not one, and a body of another shape', async () => {
        const id = await newDraft();
        const cases: Array<[unknown, RegExp]> = [
            [{ tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, /^tags: 1-10 items/],
            [{ tags: ['Type Script'] }, /^tags\[0\]: not a tag's slug/],
            [{ tags: 'typescript' }, /^tags: 1-10 items/],
            [{ tags: ['typescript'], create: true }, /^create: field not allowed/],
        ];
        for (const [body, message] of cases) {
            const res = await call(`/api/blog-writer/posts/${id}/tags`, { method: 'PUT', key: KEY, body: JSON.stringify(body) });
            expect([res.status, res.body.error]).toEqual([400, expect.stringMatching(message)]);
        }
    });
});

describe('the check report', () => {
    const refusedFor = async (id: string) => {
        const res = await publish(id);
        expect([await status(id), await versions(id)]).toEqual(['draft', 0]);
        return [res.status, res.body.code, res.body.error];
    };

    it('is needed to publish, must pass, and must cover the post as it is, in each language and with its tags', async () => {
        const created = await draft();
        const id = created.body.id;
        expect(await refusedFor(id)).toEqual([422, 'NO_REPORT', 'No check report is stored for this post']);
        await report(id, false);
        expect(await refusedFor(id)).toEqual([422, 'REPORT_FAILED', 'The stored check report did not pass']);
        await report(id);
        const edited = JSON.stringify({ blocks: [para('Edited after the report.'), signed()] });
        await d1.prepare('UPDATE posts SET content = ? WHERE id = ?').bind(edited, id).run();
        expect(await refusedFor(id)).toEqual([422, 'REPORT_STALE', 'en: the post changed after its check report']);
        await report(id);
        expect((await translate(id)).status).toBe(201);
        expect(await refusedFor(id)).toEqual([422, 'REPORT_STALE', 'vi: the check report does not cover this language']);
        await report(id);
        await d1.prepare("UPDATE post_translations SET title = 'Sửa sau báo cáo' WHERE post_id = ?").bind(id).run();
        expect(await refusedFor(id)).toEqual([422, 'REPORT_STALE', 'vi: the post changed after its check report']);
        await report(id);
        await putTags(id, ['react']);
        expect(await refusedFor(id)).toEqual([422, 'REPORT_STALE', 'en: the post changed after its check report']);
        await report(id);
        expect((await publish(id)).status).toBe(200);
    });

    it("binds a report to its own draft: another draft's report, the same content, does not cover it", async () => {
        const body = post();
        const [a, b] = [(await draft(body)).body.id, (await draft(body)).body.id];
        const aCovers = await covers(a);
        expect((await storeReport(b, { passed: true, contentSha256: aCovers, report: {} })).status).toBe(200);
        expect(await refusedFor(b)).toEqual([422, 'REPORT_STALE', 'en: the post changed after its check report']);
        const again = post({ slug: `kept-slug-${day}` });
        const first = (await draft(again)).body.id;
        const firstCovers = await covers(first);
        await d1.prepare('DELETE FROM posts WHERE id = ?').bind(first).run();
        const second = await draft(again);
        expect(second.body.slug).toBe(`kept-slug-${day}`);
        expect((await storeReport(second.body.id, { passed: true, contentSha256: firstCovers, report: {} })).status).toBe(200);
        expect(await refusedFor(second.body.id)).toEqual([422, 'REPORT_STALE', 'en: the post changed after its check report']);
        const extra = { ...(await covers(b)), vi: aCovers.en };
        expect((await storeReport(b, { passed: true, contentSha256: extra, report: {} })).status).toBe(200);
        expect(await refusedFor(b)).toEqual([422, 'REPORT_STALE', 'vi: the check report covers a language the post does not have']);
    });

    it('is the hash of what the writer sent: the post, its translation and its tags', async () => {
        const body = post({ excerpt: 'Short.', seoMeta: { noIndex: false } });
        const created = await draft(body);
        const translation = viBody({ excerpt: 'Ngắn.' });
        expect((await translate(created.body.id, translation)).status).toBe(201);
        await putTags(created.body.id, ['typescript', 'react']);
        const sent = async (language: string, v: any, slug: string) =>
            coverSha256(created.body.id, language, { slug, title: v.title, excerpt: v.excerpt, content: v.content, seoMeta: v.seoMeta }, ['typescript', 'react']);
        const contentSha256 = { en: await sent('en', body, created.body.slug), vi: await sent('vi', translation, translation.slug) };
        expect(contentSha256).toEqual(await covers(created.body.id));
        expect((await storeReport(created.body.id, { passed: true, contentSha256, report: {} })).status).toBe(200);
        expect((await publish(created.body.id)).status).toBe(200);
    });

    it('refuses a post that changes between its check and its publish, in either language, its tags or its report', async () => {
        const changes: Array<[string, (id: string) => Promise<unknown>]> = [
            ['en', (id) => d1.prepare("UPDATE posts SET title = 'Changed half way' WHERE id = ?").bind(id).run()],
            ['vi', (id) => d1.prepare("UPDATE post_translations SET content = '{\"blocks\":[]}' WHERE post_id = ?").bind(id).run()],
            ['tags', (id) => d1.prepare("INSERT INTO post_tag_links (id, post_id, tag_id, created_at) VALUES (?, ?, 'tag-nodejs', 1)").bind(`l-${id}`, id).run()],
            ['report', (id) => d1.prepare('UPDATE writer_check_reports SET passed = 0 WHERE post_id = ?').bind(id).run()],
        ];
        for (const [what, change] of changes) {
            nextDay();
            const id = await newDraft();
            expect((await translate(id)).status).toBe(201);
            await report(id);
            const spy = afterTheRead(() => change(id));
            const res = await publish(id);
            spy.mockRestore();
            expect([what, res.status, res.body.code, await status(id), await versions(id)]).toEqual([what, 409, 'CHANGED', 'draft', 0]);
            expect(await d1.prepare('SELECT status FROM post_translations WHERE post_id = ?').bind(id).first('status')).toBe('draft');
        }
    });

    it("is stored only for the writer's draft, read back only with the key, and carried by no public answer", async () => {
        const kanes = await Post.create({
            title: "Kane's post",
            slug: `kanes-reported-${day}`,
            status: 'draft',
            content: { blocks: [para('Mine.')] },
            appId: 'portfolio',
            organizationId: null,
            authorId: 'kane',
            userId: 'kane',
        } as never);
        const kaneId = String(kanes.get('id'));
        const hash = 'a'.repeat(64);
        expect((await storeReport(kaneId, { passed: true, contentSha256: { en: hash }, report: {} })).status).toBe(404);
        expect((await call(`/api/blog-writer/posts/${kaneId}/report`, { key: KEY })).status).toBe(404);
        const id = await newDraft();
        expect((await translate(id)).status).toBe(201);
        const marker = `REPORT-MARKER-${day}`;
        const contentSha256 = await covers(id);
        expect((await storeReport(id, { passed: true, contentSha256, report: { checks: [{ id: 'C09', note: marker }] } })).status).toBe(200);
        const read = await call(`/api/blog-writer/posts/${id}/report`, { key: KEY });
        expect([read.status, read.body]).toEqual([200, { id, passed: true, contentSha256, report: { checks: [{ id: 'C09', note: marker }] }, storedAt: expect.any(Number) }]);
        expect((await call(`/api/blog-writer/posts/${id}/report`)).status).toBe(401);
        expect((await call(`/api/blog-writer/posts/${id}/report`, { key: `${KEY}x` })).status).toBe(401);
        const published = await publish(id);
        expect(published.status).toBe(200);
        const kept = () => d1.prepare('SELECT * FROM writer_check_reports WHERE post_id = ?').bind(id).first();
        const before = await kept();
        expect(before).toMatchObject({ passed: 1, report: expect.stringContaining(marker) });
        expect((await storeReport(id, { passed: false, contentSha256, report: {} })).status).toBe(409);
        expect(await kept()).toEqual(before);
        const viSlug = await d1.prepare('SELECT slug FROM post_translations WHERE post_id = ?').bind(id).first<string>('slug');
        const paths = [
            `/api/blog/posts/by-slug/${published.body.slug}`,
            `/api/blog/posts/by-slug/${viSlug}?lang=vi`,
            '/api/blog/posts',
            '/api/blog/posts?lang=vi',
            `/api/blog/authors/${WRITER_AUTHOR_ID}`,
            '/api/blog/rss',
            '/api/blog/sitemap.xml',
            '/api/blog/export',
            '/rss.xml',
            '/vi/rss.xml',
            '/sitemap.xml',
        ];
        for (const path of paths) {
            const res = await call(path);
            const text = JSON.stringify(res.body);
            expect([path, text.includes(marker), Object.values(contentSha256).some((h) => text.includes(h)), text.includes('content_sha256')]).toEqual([path, false, false, false]);
        }
        const listed = await call(`/api/blog/posts/by-slug/${published.body.slug}`);
        expect(listed.status).toBe(200);
    });

    it('refuses a report body of another shape, by name', async () => {
        const id = await newDraft();
        const hash = 'b'.repeat(64);
        const cases: Array<[unknown, RegExp]> = [
            [{ passed: 'yes', contentSha256: { en: hash }, report: {} }, /^passed: must be true or false/],
            [{ passed: true, contentSha256: { en: hash.toUpperCase() }, report: {} }, /^contentSha256\.en: 64 lowercase hex/],
            [{ passed: true, contentSha256: { en: hash.slice(1) }, report: {} }, /^contentSha256\.en: 64 lowercase hex/],
            [{ passed: true, contentSha256: { fr: hash }, report: {} }, /^contentSha256\.fr: field not allowed/],
            [{ passed: true, contentSha256: {}, report: {} }, /^contentSha256: names no language/],
            [{ passed: true, contentSha256: { en: hash }, report: 'ok' }, /^report: must be an object/],
            [{ passed: true, contentSha256: { en: hash } }, /^report: required/],
            [{ passed: true, contentSha256: { en: hash }, report: {}, postId: 'x' }, /^postId: field not allowed/],
        ];
        for (const [body, message] of cases) {
            const res = await storeReport(id, body);
            expect([res.status, res.body.error]).toEqual([400, expect.stringMatching(message)]);
        }
    });
});

describe('only a draft', () => {
    it('refuses a writer post in any other state on a free day, and writes no version', async () => {
        for (const state of ['published', 'archived', 'scheduled', 'pending', 'trash']) {
            nextDay();
            const id = await newDraft();
            await d1.prepare('UPDATE posts SET status = ?, posted_at = ? WHERE id = ?').bind(state, day - 2 * DAY, id).run();
            const res = await publish(id);
            expect([state, res.status, res.body.code, await versions(id)]).toEqual([state, 409, 'NOT_A_DRAFT', 0]);
        }
    });

    it('refuses a draft that leaves draft between the check and the publish, and writes no version', async () => {
        const id = await newDraft();
        const spy = afterTheRead(() => d1.prepare("UPDATE posts SET status = 'archived' WHERE id = ?").bind(id).run());
        const res = await publish(id);
        spy.mockRestore();
        expect([res.status, res.body.code, await versions(id)]).toEqual([409, 'NOT_A_DRAFT', 0]);
    });
});

describe('the AI line', () => {
    const cases: Array<[string, () => unknown[], RegExp]> = [
        ['missing', () => [para('Body text.')], /does not start with the AI line/],
        ['not last', () => [signed(), para('Body text.')], /does not start with the AI line/],
        ['last block not a paragraph', () => [signed(), { type: 'header', data: { text: 'The end', level: 2 } }], /last block must be the AI line/],
        ['linking no source', () => [para('Body.'), para('LINE')], /links no source/],
    ];
    for (const [label, blocks, message] of cases) {
        it(`refuses a post whose AI line is ${label}`, async () => {
            const fixed = blocks().map((b: any) => (b.data?.text === 'LINE' ? para(aiLine.en) : b));
            const id = await newDraft(post({}, fixed));
            const res = await publish(id);
            expect(res.status).toBe(422);
            expect(res.body.error).toMatch(message);
            expect(await status(id)).toBe('draft');
        });
    }

    it("reads each language's own wording: a Vietnamese post needs the Vietnamese line", async () => {
        const wrong = await newDraft(post({ language: 'vi' }, [para('Nội dung.'), signed('en')]));
        expect((await publish(wrong)).status).toBe(422);
        const right = await newDraft(post({ language: 'vi' }, [para('Nội dung.'), signed('vi')]));
        expect((await publish(right)).status).toBe(200);
    });

    it('checks every language the post has, a translation added in the admin included', async () => {
        const id = await newDraft();
        const translation = await PostTranslation.create({
            postId: id,
            language: 'vi',
            title: 'Bản dịch',
            slug: `ban-dich-${id}`,
            content: { blocks: [para('Nội dung.')] },
            appId: 'portfolio',
            organizationId: null,
        } as never);
        const res = await publish(id);
        expect([res.status, res.body.error]).toEqual([422, expect.stringMatching(/^vi: /)]);
        translation.set('content', { blocks: [para('Nội dung.'), signed('vi')] });
        await translation.save();
        await report(id);
        expect((await publish(id)).status).toBe(200);
    });

    it('refuses a stored block the post page does not show, and the day stays free', async () => {
        const id = await newDraft();
        const content = JSON.stringify({ blocks: [{ type: 'image', data: { file: { url: '/images/x.png' } } }, signed()] });
        await d1.prepare('UPDATE posts SET content = ? WHERE id = ?').bind(content, id).run();
        const res = await publish(id);
        expect([res.status, res.body.error]).toEqual([422, expect.stringMatching(/"image" is not allowed/)]);
        expect([await status(id), await versions(id)]).toEqual(['draft', 0]);
        expect((await publish(await newDraft())).status).toBe(200);
    });

    it('refuses a draft that someone gave an image in the admin', async () => {
        const id = await newDraft();
        await Post.update(id, { heroImage: { image: '/images/x.png', alt: 'x' } } as never);
        const res = await publish(id);
        expect([res.status, res.body.error]).toEqual([422, expect.stringMatching(/image is not allowed/)]);
    });
});

describe('the switch', () => {
    afterEach(() => setSwitch(true));

    it('off refuses a draft and a publish', async () => {
        const id = await newDraft();
        await setSwitch(false);
        expect((await draft()).body.code).toBe('WRITER_DISABLED');
        expect((await publish(id)).body.code).toBe('WRITER_DISABLED');
        expect((await translate(id)).body.code).toBe('WRITER_DISABLED');
        expect((await putTags(id, ['react'])).body.code).toBe('WRITER_DISABLED');
        expect((await storeReport(id, { passed: false, contentSha256: await covers(id), report: {} })).body.code).toBe('WRITER_DISABLED');
        expect([await status(id), await versions(id), await translations(id), await linked(id)]).toEqual(['draft', 0, 0, []]);
    });

    it('reads it again inside the publish, so a switch turned off half way still refuses', async () => {
        const id = await newDraft();
        const read = OttablogPlugin.findByPluginId.bind(OttablogPlugin);
        const spy = vi.spyOn(OttablogPlugin, 'findByPluginId').mockImplementationOnce(async (...args) => {
            const row = await read(...args);
            await setSwitch(false);
            return row;
        });
        expect((await publish(id)).body.code).toBe('WRITER_DISABLED');
        spy.mockRestore();
        expect([await status(id), await versions(id)]).toEqual(['draft', 0]);
    });

    it('the key turns it off, and nothing the key sends turns it on', async () => {
        const off = await call('/api/blog-writer/disable', { method: 'POST', key: KEY, body: JSON.stringify({ enabled: true }) });
        expect([off.status, off.body]).toEqual([200, { enabled: false }]);
        expect((await draft()).status).toBe(403);
        const enable = JSON.stringify({ pluginId: WRITER_PLUGIN_ID, enabled: true });
        expect((await call('/api/blog/studio/plugin/enable', { method: 'POST', key: KEY, body: enable })).status).toBeGreaterThanOrEqual(400);
        expect((await call('/api/blog-writer/enable', { method: 'POST', key: KEY })).status).not.toBe(200);
        expect((await draft()).status).toBe(403);
        expect((await call('/api/blog-writer/disable', { method: 'POST', key: `${KEY}x` })).status).toBe(401);
    });

    it('Kane turns it on and off in the admin, where it is listed with the blog plugins', async () => {
        await setSwitch(false);
        admin(true);
        const state = await call('/api/blog/studio/state?full=1');
        expect(state.body.plugins.map((p: any) => [p.pluginId, p.enabled])).toContainEqual([WRITER_PLUGIN_ID, false]);
        const on = await call('/api/blog/studio/plugin/enable', {
            method: 'POST',
            headers: { origin: ORIGIN },
            body: JSON.stringify({ pluginId: WRITER_PLUGIN_ID, enabled: true }),
        });
        expect(on.status).toBe(200);
        const full = await call('/api/blog/studio/state?full=1');
        expect(full.body.plugins.find((p: any) => p.pluginId === WRITER_PLUGIN_ID)).toMatchObject({ name: 'Blog writer', enabled: true });
        admin(false);
        expect((await draft()).status).toBe(201);
    });
});

describe('what the key may do', () => {
    it("cannot publish, or even find, a post that is not the writer's", async () => {
        const kanes = await Post.create({
            title: "Kane's draft",
            slug: `kanes-draft-${day}`,
            status: 'draft',
            content: { blocks: [para('Mine.'), signed()] },
            appId: 'portfolio',
            organizationId: null,
            authorId: 'kane',
            userId: 'kane',
        } as never);
        const id = String(kanes.get('id'));
        expect((await publish(id)).status).toBe(404);
        expect([await status(id), await versions(id)]).toEqual(['draft', 0]);
    });

    it('opens no other route: posts, users, settings and the import all refuse it', async () => {
        const id = await newDraft();
        const tries: Array<[string, string, string?]> = [
            ['GET', '/api/ottaorm/posts'],
            ['POST', '/api/ottaorm/posts', JSON.stringify(post())],
            ['PATCH', `/api/ottaorm/posts/${id}`, JSON.stringify({ status: 'published' })],
            ['DELETE', `/api/ottaorm/posts/${id}`],
            ['GET', '/api/admin/users'],
            ['PATCH', '/api/users/me', JSON.stringify({ name: 'x' })],
            ['POST', '/api/blog/import', JSON.stringify({ posts: [] })],
            ['POST', '/api/blog/studio/languages', JSON.stringify({ defaultLanguage: 'en', supportedLanguages: ['en'] })],
            ['POST', '/api/blog/studio/plugin/config', JSON.stringify({ pluginId: WRITER_PLUGIN_ID, config: {} })],
            ['GET', '/api/admin/db/tables'],
            ['GET', '/api/admin/db/tables/writer_check_reports'],
            ['POST', `/api/blog/posts/${id}/translations`, JSON.stringify(viBody({ language: 'vi' }))],
            ['POST', '/api/ottaorm/post_tags', JSON.stringify({ name: 'new', slug: 'new', appId: 'portfolio' })],
            ['POST', '/api/ottaorm/post_tag_links', JSON.stringify({ postId: id, tagId: 'tag-react' })],
            ['POST', '/api/ottaorm/post_translations', JSON.stringify({ postId: id, language: 'vi', title: 'x', slug: 'x' })],
            ['GET', '/api/ottaorm/post_translations'],
        ];
        for (const [method, path, body] of tries) {
            const res = await call(path, { method, key: KEY, body, headers: { origin: ORIGIN } });
            expect([method, path, res.status >= 400]).toEqual([method, path, true]);
        }
        expect(await status(id)).toBe('draft');
    });

    it("leaves Kane's post, its translation and its tags as they were, whatever the key sends", async () => {
        const kanes = await Post.create({
            title: "Kane's translated post",
            slug: `kanes-whole-${day}`,
            status: 'draft',
            content: { blocks: [para('Mine.'), signed()] },
            appId: 'portfolio',
            organizationId: null,
            authorId: 'kane',
            userId: 'kane',
        } as never);
        const kaneId = String(kanes.get('id'));
        await PostTranslation.create({ postId: kaneId, language: 'vi', title: 'Bài của Kane', slug: `kanes-whole-vi-${day}`, content: { blocks: [para('Của tôi.'), signed('vi')] }, appId: 'portfolio', organizationId: null } as never);
        await d1.prepare("INSERT INTO post_tag_links (id, post_id, tag_id, created_at) VALUES (?, ?, 'tag-react', 1)").bind(`l-${kaneId}`, kaneId).run();
        await d1.prepare("INSERT INTO writer_check_reports VALUES (?, 1, '{}', '{\"by\":\"kane\"}', 1)").bind(kaneId).run();
        const rows = async () => [
            await d1.prepare('SELECT * FROM posts WHERE id = ?').bind(kaneId).all(),
            await d1.prepare('SELECT * FROM post_translations WHERE post_id = ?').bind(kaneId).all(),
            await d1.prepare('SELECT * FROM post_tag_links WHERE post_id = ?').bind(kaneId).all(),
            await d1.prepare('SELECT * FROM writer_check_reports WHERE post_id = ?').bind(kaneId).all(),
            await d1.prepare('SELECT * FROM post_tags ORDER BY id').all(),
        ];
        const before = JSON.stringify(await rows());
        const answers = [
            await translate(kaneId),
            await putTags(kaneId, ['nodejs']),
            await putTags(kaneId, []),
            await storeReport(kaneId, { passed: true, contentSha256: { en: 'c'.repeat(64) }, report: {} }),
            await call(`/api/blog-writer/posts/${kaneId}/report`, { key: KEY }),
            await publish(kaneId),
        ];
        expect(answers.map((res) => res.status)).toEqual([404, 404, 404, 404, 404, 404]);
        expect(JSON.stringify(await rows())).toBe(before);
    });

    it('gives the agent no grant: it holds no role and no membership', async () => {
        const row = await d1
            .prepare(
                `SELECT (SELECT COUNT(*) FROM user_roles WHERE user_id = ?1) AS roles,
                        (SELECT COUNT(*) FROM organization_members WHERE user_id = ?1) AS memberships`,
            )
            .bind(WRITER_AUTHOR_ID)
            .first();
        expect(row).toEqual({ roles: 0, memberships: 0 });
    });
});
