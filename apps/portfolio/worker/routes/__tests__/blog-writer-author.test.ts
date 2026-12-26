// @vitest-environment node
/// <reference path="../../../ottabase/__tests__/node-sqlite.d.ts" />
import { readFileSync } from 'node:fs';
import { completeSignIn } from '@ottabase/auth/backend';
import { createD1Driver } from '@ottabase/db/drizzle-d1';
import { autoInit } from '@ottabase/ottaorm';
import { User } from '@ottabase/ottaorm/models';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import workerHandler from '../../../cloudflare-worker';
import { getAllSchemas } from '../../../ottabase/db/schemas-helper';
import { buildAppMigrations } from '../../../ottabase/migrations';
import { packages } from '../../../ottabase/packages';
import { memoryKv, sqliteD1 } from '../../../ottabase/__tests__/sqlite-d1';
import { getAuthOptions } from '../../lib/auth-utils';
import { WRITER_AUTHOR_ID, WRITER_PLUGIN_ID } from '../../lib/blog-writer';

const mail = vi.hoisted(() => [] as string[]);
vi.mock('@ottabase/email', async (importOriginal) => ({
    ...((await importOriginal()) as object),
    sendTemplatedEmail: vi.fn(async (_mailer: unknown, message: unknown) => {
        mail.push(JSON.stringify(message));
        return { success: true };
    }),
}));

const ORIGIN = 'https://acme.test';
const PASSWORD = 'Str0ng!Passw0rd-for-the-test';
let env: CloudflareEnv & { OBCF_KV: ReturnType<typeof memoryKv> };
let d1: D1Database;
let ip = 1;
let agentEmail = '';

async function call(path: string, init: RequestInit & { cookie?: string } = {}) {
    const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as unknown as ExecutionContext;
    const headers = new Headers(init.headers);
    if (init.cookie) headers.set('cookie', init.cookie);
    if (init.body) headers.set('content-type', 'application/json');
    if (init.method && init.method !== 'GET') headers.set('origin', ORIGIN);
    headers.set('CF-Connecting-IP', `198.19.0.${ip++}`);
    const response = await workerHandler.fetch!(new Request(`${ORIGIN}${path}`, { ...init, headers }), env, ctx);
    const text = await response.text();
    let body: any = null;
    try {
        body = text ? JSON.parse(text) : null;
    } catch {
        body = text;
    }
    return { status: response.status, body, setCookie: response.headers.get('set-cookie') ?? '' };
}

async function csrf() {
    const res = await call('/api/auth/csrf');
    return { csrfToken: res.body.csrfToken as string, cookie: res.setCookie.split(';')[0] };
}

const hasSession = (setCookie: string) => /session-token=[^;]/.test(setCookie);

function mailedToken(kind: RegExp): string {
    const found = [...mail, ...[...env.OBCF_KV.store.values()].map((entry) => entry.value)]
        .filter((value) => value.includes(agentEmail) && kind.test(value))
        .map((value) => /token=([A-Za-z0-9_%.-]+)/.exec(value)?.[1])
        .filter(Boolean);
    expect(found.length).toBeGreaterThan(0);
    return decodeURIComponent(found[found.length - 1]!);
}

async function passwordSignIn() {
    const { csrfToken, cookie } = await csrf();
    return call('/api/auth/callback/credentials', {
        method: 'POST',
        cookie,
        body: JSON.stringify({ email: agentEmail, password: PASSWORD, csrfToken }),
    });
}

beforeAll(async () => {
    d1 = sqliteD1();
    env = {
        OBCF_KV: memoryKv(),
        OBCF_D1: d1,
        ENVIRONMENT: 'test',
        AUTH_SECRET: 'an-auth-secret-long-enough-to-seal-with',
        AUTH_URL: ORIGIN,
        DEV_EMAIL_TRAP_ENABLED: 'true',
    } as unknown as typeof env;
    const result = await autoInit({
        driver: createD1Driver(d1),
        schema: getAllSchemas(),
        customMigrations: buildAppMigrations(),
        suppressIndexes: packages.suppressIndexes(),
        verbose: false,
    });
    expect(result.details.errors).toEqual([]);
    await call('/api/health');
    await User.create({ id: 'owner', email: 'owner@acme.test', name: 'Owner' } as never);
    await d1.exec(readFileSync(`${import.meta.dirname}/../../../db/agent-author.sql`, 'utf8'));
    agentEmail = String((await User.find(WRITER_AUTHOR_ID))?.get('email'));
}, 60_000);

describe('agent-author.sql', () => {
    it('makes a user with no password, no provider, no passkey, no role and an address that takes no mail', async () => {
        const row = await d1
            .prepare(
                `SELECT name, email, password_hash,
                   (SELECT COUNT(*) FROM accounts WHERE user_id = u.id) AS accounts,
                   (SELECT COUNT(*) FROM authenticators WHERE user_id = u.id) AS passkeys,
                   (SELECT COUNT(*) FROM user_roles WHERE user_id = u.id) AS roles,
                   (SELECT COUNT(*) FROM organization_members WHERE user_id = u.id) AS memberships
                 FROM users u WHERE id = ?`,
            )
            .bind(WRITER_AUTHOR_ID)
            .first<Record<string, unknown>>();
        expect(row).toMatchObject({ password_hash: null, accounts: 0, passkeys: 0, roles: 0, memberships: 0 });
        expect(String(row?.email)).toMatch(/@[a-z-]+\.invalid$/);
        expect(String(row?.name).length).toBeGreaterThan(0);
    });

    it('makes the switch off, so the key does nothing until Kane turns it on', async () => {
        const row = await d1
            .prepare('SELECT enabled, app_id, organization_id FROM ottablog_plugins WHERE plugin_id = ?')
            .bind(WRITER_PLUGIN_ID)
            .first();
        expect(row).toEqual({ enabled: 0, app_id: 'portfolio', organization_id: null });
    });

    it('creates nothing on a database with no account yet, so the owner wizard still runs', async () => {
        const empty = sqliteD1();
        await empty.exec('CREATE TABLE users (id text PRIMARY KEY, name text, email text NOT NULL UNIQUE, email_verified integer, password_hash text, created_at integer NOT NULL, updated_at integer NOT NULL)');
        await empty.exec('CREATE TABLE ottablog_plugins (id text PRIMARY KEY, plugin_id text NOT NULL, name text NOT NULL, description text, version text, enabled integer NOT NULL, config text, app_id text, organization_id text, created_at integer NOT NULL, updated_at integer NOT NULL)');
        await empty.exec(readFileSync(`${import.meta.dirname}/../../../db/agent-author.sql`, 'utf8'));
        expect(await empty.prepare('SELECT COUNT(*) AS n FROM users').first('n')).toBe(0);
        expect(await empty.prepare('SELECT COUNT(*) AS n FROM ottablog_plugins').first('n')).toBe(0);
    });
});

describe('the agent author gets no session by any way the framework gives one', () => {
    it('password: it has none, so sign-in is refused', async () => {
        const res = await passwordSignIn();
        expect(res.status).toBe(401);
        expect(hasSession(res.setCookie)).toBe(false);
    });

    it('reset, then password: even with the reset mail in hand, the new password signs nobody in', async () => {
        const { csrfToken, cookie } = await csrf();
        await call('/api/auth/password/reset/request', {
            method: 'POST',
            cookie,
            body: JSON.stringify({ email: agentEmail, csrfToken }),
        });
        const token = mailedToken(/reset/i);
        const reset = await call('/api/auth/password/reset/confirm', {
            method: 'POST',
            body: JSON.stringify({ email: agentEmail, token, password: PASSWORD }),
        });
        expect(reset.status).toBe(200);
        expect(hasSession(reset.setCookie)).toBe(false);
        const res = await passwordSignIn();
        expect(res.status).toBe(500);
        expect(res.body?.code).toBe('ACCOUNT_PROVISIONING_FAILED');
        expect(hasSession(res.setCookie)).toBe(false);
    });

    it('link: even with the sign-in mail in hand, the link signs nobody in', async () => {
        const { csrfToken, cookie } = await csrf();
        const sent = await call('/api/auth/signin/email', {
            method: 'POST',
            cookie,
            body: JSON.stringify({ email: agentEmail, csrfToken, callbackUrl: '/' }),
        });
        expect(sent.status).toBe(200);
        const token = mailedToken(/callback\/email/);
        const res = await call(
            `/api/auth/callback/email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(agentEmail)}`,
            { redirect: 'manual' },
        );
        expect(hasSession(res.setCookie)).toBe(false);
    });

    it('provider and passkey: none is linked, and the one tail every sign-in ends in refuses this user', async () => {
        expect((await call('/api/auth/signin/google', { redirect: 'manual' })).setCookie).not.toMatch(/session-token=[^;]/);
        const request = new Request(`${ORIGIN}/api/auth/callback/google`);
        const user = { id: WRITER_AUTHOR_ID, email: agentEmail, name: null, image: null, emailVerified: Date.now() };
        expect(await completeSignIn(user, env as never, request, getAuthOptions(env))).toBeNull();
    });

    it('an API route: registration is closed, and the owner wizard refuses once an account exists', async () => {
        expect((await call('/api/auth/register', { method: 'POST', body: '{}' })).status).toBe(403);
        const owner = await call('/__bootstrap__/api/create-owner', {
            method: 'POST',
            body: JSON.stringify({ email: agentEmail, password: PASSWORD }),
        });
        expect(owner.status).toBeGreaterThanOrEqual(400);
        expect(hasSession(owner.setCookie)).toBe(false);
    });
});

describe("Kane's words in agent-author.sql", () => {
    it('names the record as K32 records his choice, and writes the two AI lines of K22, less the sources', async () => {
        const decisions = readFileSync(`${import.meta.dirname}/../../../../../site/docs/decisions.md`, 'utf8');
        const row = /^\|\s*K32\s*\|\s*\d+ \w+ \d{4}\s*\|\s*"[^"]*"\s*\|\s*"([^"]+)"/m;
        const k32 = row.exec(decisions)?.[1];
        const realigned = decisions.replace(/^\| K32 \|.*$/m, (line) => line.replace(/ *\| */g, '  |  ').trim());
        const k22 = /In English: "([^"]+?:) …"; in Vietnamese: "([^"]+?:) …"/.exec(decisions.replace(/\s+/g, ' '));
        const stored = await d1.prepare('SELECT config FROM ottablog_plugins WHERE plugin_id = ?').bind(WRITER_PLUGIN_ID).first('config');
        const config = JSON.parse(String(stored));
        expect(k32).toBeTruthy();
        expect([realigned === decisions, row.exec(realigned)?.[1]]).toEqual([false, k32]);
        expect((await User.find(WRITER_AUTHOR_ID))?.get('name')).toBe(k32);
        expect(config.aiLine).toEqual({ en: k22?.[1], vi: k22?.[2] });
    });
});
