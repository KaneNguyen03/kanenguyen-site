import { afterEach, describe, expect, it, vi } from 'vitest';
import { withD1Counter, type CounterEnv } from '../d1-counter';

function fakeD1(): D1Database {
    const stmt = (sql: string, params: unknown[] = []): D1PreparedStatement =>
        ({
            sql,
            params,
            bind: (...args: unknown[]) => stmt(sql, args),
            first: async () => null,
            all: async () => ({ results: [], success: true, meta: {} }),
            run: async () => ({ results: [], success: true, meta: {} }),
            raw: async () => [],
        }) as unknown as D1PreparedStatement;
    return {
        prepare: (sql: string) => stmt(sql),
        batch: async (stmts: D1PreparedStatement[]) => stmts.map(() => ({ results: [], success: true, meta: {} })),
        exec: async () => ({ count: 1, duration: 0 }),
    } as unknown as D1Database;
}

async function threeQueries(env: CounterEnv): Promise<void> {
    const db = env.OBCF_D1!;
    await db.prepare('SELECT 1').first();
    await db.batch([db.prepare('INSERT INTO t VALUES (?)').bind('a'), db.prepare('DELETE FROM t')]);
    await db.exec('CREATE TABLE u (id TEXT)');
}

const ctx = {} as ExecutionContext;
const request = (url = 'http://localhost/__bootstrap__/api/seed') => new Request(url, { method: 'POST' });

function app() {
    const seen: CounterEnv[] = [];
    const scheduled = vi.fn();
    const handler = {
        async fetch(_request: Request, env: CounterEnv, _ctx: ExecutionContext): Promise<Response> {
            seen.push({ ...env });
            await threeQueries(env);
            return new Response('ok', { status: 200 });
        },
        scheduled,
    };
    return { handler, seen, scheduled };
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('withD1Counter', () => {
    it('is off by default: the handler gets the same database and nothing is logged', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        for (const value of [undefined, '', '1', 'true', 'on']) {
            const { handler, seen, scheduled } = app();
            const wrapped = withD1Counter(handler);
            const db = fakeD1();
            const env: CounterEnv = { OBCF_D1: db, D1_QUERY_COUNTER: value };
            const response = await wrapped.fetch(request(), env, ctx);
            expect(await response.text()).toBe('ok');
            expect(seen[0].OBCF_D1).toBe(db);
            expect(env.OBCF_D1).toBe(db);
            expect(wrapped.scheduled).toBe(scheduled);
        }
        expect(log).not.toHaveBeenCalled();
    });

    it('stays off for any host but the local machine, whatever the variable says', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        const hosts = ['https://site.example/', 'https://portfolio.example.workers.dev/', 'http://127.0.0.1.example/'];
        for (const url of hosts) {
            const { handler, seen } = app();
            const db = fakeD1();
            const env: CounterEnv = { OBCF_D1: db, D1_QUERY_COUNTER: 'sql' };
            await withD1Counter(handler).fetch(request(url), env, ctx);
            expect(seen[0].OBCF_D1).toBe(db);
            expect(env.OBCF_D1).toBe(db);
        }
        expect(log).not.toHaveBeenCalled();
    });

    it('logs nothing for a later request to another host on the same env', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        const env: CounterEnv = { OBCF_D1: fakeD1(), D1_QUERY_COUNTER: 'sql' };
        const wrapped = withD1Counter(app().handler);
        await wrapped.fetch(request('http://127.0.0.1:3007/'), env, ctx);
        log.mockClear();
        await wrapped.fetch(request('https://site.example/'), env, ctx);
        expect(log).not.toHaveBeenCalled();
    });

    it('counts a batch and an exec as one query each with count, and logs no statement', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        const { handler } = app();
        await withD1Counter(handler).fetch(request(), { OBCF_D1: fakeD1(), D1_QUERY_COUNTER: 'count' }, ctx);
        expect(log.mock.calls.map((c) => c[0])).toEqual(['[d1-count] POST /__bootstrap__/api/seed 200 queries=3']);
    });

    it('counts a statement run twice as two queries', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        const handler = {
            async fetch(_request: Request, env: CounterEnv, _ctx: ExecutionContext): Promise<Response> {
                const statement = env.OBCF_D1!.prepare('SELECT 1');
                await statement.first();
                await statement.first();
                return new Response('ok');
            },
        };
        await withD1Counter(handler).fetch(request(), { OBCF_D1: fakeD1(), D1_QUERY_COUNTER: 'count' }, ctx);
        expect(log.mock.calls.map((c) => c[0])).toEqual(['[d1-count] POST /__bootstrap__/api/seed 200 queries=2']);
    });

    it('logs every statement with its parameters with sql', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        const { handler } = app();
        const local = request('http://127.0.0.1:3007/__bootstrap__/api/seed');
        await withD1Counter(handler).fetch(local, { OBCF_D1: fakeD1(), D1_QUERY_COUNTER: 'sql' }, ctx);
        expect(log.mock.calls.map((c) => c[0])).toEqual([
            '[d1-sql] {"sql":"SELECT 1","params":[]}',
            '[d1-sql] {"sql":"INSERT INTO t VALUES (?)","params":["a"]}',
            '[d1-sql] {"sql":"DELETE FROM t","params":[]}',
            '[d1-sql] {"sql":"CREATE TABLE u (id TEXT)","params":[]}',
            '[d1-count] POST /__bootstrap__/api/seed 200 queries=3',
        ]);
    });
});
