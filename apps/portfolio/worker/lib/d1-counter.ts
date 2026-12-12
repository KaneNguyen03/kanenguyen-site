export interface CounterEnv {
    OBCF_D1?: D1Database;
    D1_QUERY_COUNTER?: string;
}

type Fetch<E> = (request: Request, env: E, ctx: ExecutionContext) => Promise<Response>;

interface Statement {
    sql: string;
    params: unknown[];
}

const RUNS = new Set<PropertyKey>(['first', 'all', 'run', 'raw']);
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);
const statements = new WeakMap<object, Statement & { target: D1PreparedStatement }>();
const counted = new WeakMap<D1Database, D1Database>();
const proxies = new WeakSet<object>();
let queries = 0;
let recording = false;

function note(sent: Statement[]): void {
    queries++;
    if (recording) for (const s of sent) console.log(`[d1-sql] ${JSON.stringify(s)}`);
}

function wrapStatement(target: D1PreparedStatement, sql: string, params: unknown[]): D1PreparedStatement {
    const proxy = new Proxy(target, {
        get(stmt, prop) {
            const value = Reflect.get(stmt, prop, stmt);
            if (typeof value !== 'function') return value;
            if (prop === 'bind') return (...args: unknown[]) => wrapStatement(value.apply(stmt, args), sql, args);
            if (RUNS.has(prop)) {
                return (...args: unknown[]) => {
                    note([{ sql, params }]);
                    return value.apply(stmt, args);
                };
            }
            return value.bind(stmt);
        },
    });
    statements.set(proxy, { sql, params, target });
    return proxy;
}

function countD1(db: D1Database): D1Database {
    if (proxies.has(db)) return db;
    const seen = counted.get(db);
    if (seen) return seen;
    const proxy = new Proxy(db, {
        get(target, prop) {
            const value = Reflect.get(target, prop, target);
            if (typeof value !== 'function') return value;
            if (prop === 'prepare') return (sql: string) => wrapStatement(value.call(target, sql), sql, []);
            if (prop === 'batch') {
                // A db.batch() is one query against the per-invocation limit: https://developers.cloudflare.com/d1/platform/limits/
                return (stmts: D1PreparedStatement[]) => {
                    note(
                        stmts.map((s) => ({
                            sql: statements.get(s)?.sql ?? '(unknown)',
                            params: statements.get(s)?.params ?? [],
                        })),
                    );
                    return value.call(
                        target,
                        stmts.map((s) => statements.get(s)?.target ?? s),
                    );
                };
            }
            if (prop === 'exec') {
                return (sql: string) => {
                    note([{ sql, params: [] }]);
                    return value.call(target, sql);
                };
            }
            return value.bind(target);
        },
    });
    counted.set(db, proxy);
    proxies.add(proxy);
    return proxy;
}

export function withD1Counter<H extends { fetch: Fetch<never> }>(app: H): H {
    return {
        ...app,
        async fetch(request: Request, env: CounterEnv, ctx: ExecutionContext): Promise<Response> {
            const mode = LOCAL_HOSTS.has(new URL(request.url).hostname) ? env.D1_QUERY_COUNTER : undefined;
            recording = mode === 'sql';
            if ((mode !== 'count' && mode !== 'sql') || !env.OBCF_D1) return app.fetch(request, env as never, ctx);
            // eslint-disable-next-line ottabase/no-raw-d1 -- wraps the binding to count its queries; sends none itself
            env.OBCF_D1 = countD1(env.OBCF_D1);
            const before = queries;
            let status = 'threw';
            try {
                const response = await app.fetch(request, env as never, ctx);
                status = String(response.status);
                return response;
            } finally {
                const label = `${request.method} ${new URL(request.url).pathname}`;
                console.log(`[d1-count] ${label} ${status} queries=${queries - before}`);
            }
        },
    };
}
