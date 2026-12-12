import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const WRANGLER = join(APP, 'node_modules', '.bin', 'wrangler');
const ENV = { ...process.env, TURBO_TELEMETRY_DISABLED: '1', WRANGLER_SEND_METRICS: 'false' };

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;
const CLOSE: Record<string, string> = { "'": "'", '"': '"', '`': '`', '[': ']', '--': '\n', '/*': '*/' };

export function dump(db: DatabaseSync): string[] {
    const objects = db
        .prepare(
            `SELECT type, name, sql FROM sqlite_master
             WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'
             ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 WHEN 'view' THEN 2 ELSE 3 END, name`,
        )
        .all() as { type: string; name: string; sql: string }[];
    const tables = objects.filter((o) => o.type === 'table');
    const out = ['PRAGMA defer_foreign_keys = true;', ...tables.map((t) => `${t.sql};`)];
    for (const { name } of tables) {
        const info = db.prepare('SELECT name FROM pragma_table_info(?) ORDER BY cid').all(name);
        const { wr } = db.prepare('SELECT wr FROM pragma_table_list WHERE name = ?').get(name) as { wr: number };
        const values = (info as { name: string }[]).map((c) => `quote(${ident(c.name)})`).join(` || ',' || `);
        const rows = db
            .prepare(
                `SELECT 'INSERT INTO ${ident(name).replace(/'/g, "''")} VALUES(' || ${values} || ');' AS s
                 FROM ${ident(name)}${wr ? '' : ' ORDER BY rowid'}`,
            )
            .all() as { s: string }[];
        for (const { s } of rows) out.push(s);
    }
    return [...out, ...objects.filter((o) => o.type !== 'table').map((o) => `${o.sql};`)];
}

const RANDOM = [
    {
        shape: /\b[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/g,
        fixed: (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    },
    { shape: /\b[0-9A-F]{32}\b/g, fixed: (n: number) => `A${String(n).padStart(31, '0')}` },
];

export function normalise(statements: string[], atSeconds: number): string[] {
    const seen = RANDOM.map(() => new Map<string, string>());
    return statements.map((statement) => {
        if (!statement.startsWith('INSERT INTO ')) return statement;
        let s = statement;
        RANDOM.forEach(({ shape, fixed }, kind) => {
            s = s.replace(shape, (id) => {
                if (!seen[kind].has(id)) seen[kind].set(id, fixed(seen[kind].size + 1));
                return seen[kind].get(id)!;
            });
        });
        return s.replace(/\b1\d{12}\b/g, String(atSeconds * 1000));
    });
}

export function failure(status: number, body: unknown): string | null {
    if (status !== 200) return `status ${status}`;
    const b = body as {
        success?: unknown;
        autoInit?: { errors?: string[] };
        details?: { errors?: string[] };
        sqlMigrations?: { errors?: string[] };
    } | null;
    if (b?.success !== true) return `success is ${JSON.stringify(b?.success)}`;
    const errors = [...(b.autoInit?.errors ?? []), ...(b.details?.errors ?? []), ...(b.sqlMigrations?.errors ?? [])];
    return errors.length > 0 ? errors.join('; ') : null;
}

export function changes(body: unknown): string[] {
    const d = (body as { details?: Record<string, string[] | undefined> }).details ?? {};
    return [
        ...(d.tablesCreated ?? []).map((t) => `creates table ${t}`),
        ...(d.columnsAdded ?? []).map((c) => `adds column ${c}`),
        ...(d.customMigrationsRun ?? []).map((m) => `runs migration ${m}`),
    ];
}

export function changedStatements(before: string[], after: string[]): number {
    const count = new Map<string, number>();
    for (const s of before) count.set(s, (count.get(s) ?? 0) + 1);
    for (const s of after) count.set(s, (count.get(s) ?? 0) - 1);
    return [...count.values()].reduce((n, c) => n + Math.abs(c), 0);
}

export function summary(body: unknown, before: string[], after: string[]): string {
    const found = changes(body);
    const changed = changedStatements(before, after);
    if (changed > 0) found.push(`${changed} statements of the database's dump changed`);
    return found.length > 0 ? `migrator: ${found.join(', ')}` : 'migrator: up to date';
}

function literal(value: unknown): string {
    if (value === null || value === undefined) return 'NULL';
    if (typeof value === 'boolean') return value ? '1' : '0';
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`;
    throw new Error(`unsupported parameter: ${JSON.stringify(value)}`);
}

export function inline(sql: string, params: unknown[]): string {
    let out = '';
    let next = 0;
    for (let i = 0; i < sql.length; i++) {
        const c = sql[i];
        const open = c === '-' || c === '/' ? sql.slice(i, i + 2) : c;
        const close = CLOSE[open];
        if (close) {
            const end = sql.indexOf(close, i + open.length);
            const stop = end < 0 ? sql.length : end + close.length;
            if (end < 0 && close !== '\n') throw new Error(`unterminated ${c} in: ${sql}`);
            out += sql.slice(i, stop);
            i = stop - 1;
        } else if (c === '?') {
            const digits = /^\d*/.exec(sql.slice(i + 1))![0];
            const index = digits ? Number(digits) - 1 : next++;
            if (index >= params.length) throw new Error(`no parameter ${index + 1} for: ${sql}`);
            out += literal(params[index]);
            i += digits.length;
        } else {
            out += c;
        }
    }
    return out;
}

const READ = /^\s*(SELECT|EXPLAIN|PRAGMA\s+[\w.]+\s*(\(|;|$))/i;

export function writes(log: string, request: string): string[] {
    let pending: string[] = [];
    for (const line of log.split('\n')) {
        const sql = /\[d1-sql\] (.*)$/.exec(line);
        if (sql) {
            const { sql: text, params } = JSON.parse(sql[1]) as { sql: string; params: unknown[] };
            if (!READ.test(text)) pending.push(inline(text.trim().replace(/;$/, ''), params) + ';');
        } else if (line.includes('[d1-count] ')) {
            if (line.includes(`[d1-count] ${request} `)) return pending;
            pending = [];
        }
    }
    throw new Error(`no [d1-count] line for ${request}: was the Worker started with D1_QUERY_COUNTER=sql?`);
}

function freePort(): Promise<number> {
    return new Promise((resolve, reject) => {
        const server = createServer().listen(0, '127.0.0.1', () => {
            const { port } = server.address() as { port: number };
            server.close(() => resolve(port));
        });
        server.on('error', reject);
    });
}

function wrangler(args: string[]): string {
    const run = spawnSync(WRANGLER, args, { cwd: APP, env: ENV, encoding: 'utf8' });
    const output = `${run.stdout}${run.stderr}`;
    if (run.status !== 0) throw new Error(`wrangler ${args.join(' ')} exited ${run.status}:\n${output}`);
    return output;
}

type Call = (method: string, path: string) => Promise<{ status: number; body: unknown }>;

async function withDev(dir: string, extra: string[], work: (call: Call) => Promise<void>): Promise<string> {
    for (const file of ['.dev.vars', '.dev.vars.production']) {
        if (existsSync(join(APP, file))) throw new Error(`move ${file} aside first: Wrangler would read it instead`);
    }
    const secret = () => randomBytes(32).toString('base64url');
    const bootstrap = secret();
    const migration = secret();
    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    const vars = join(dir, 'dev.env');
    writeFileSync(
        vars,
        `AUTH_SECRET=${secret()}\nAUTH_URL=${base}\nBOOTSTRAP_OWNER_SECRET=${bootstrap}\nMIGRATION_SECRET=${migration}\n`,
        { mode: 0o600 },
    );
    const args = ['dev', '--local', '--env', 'production', '--ip', '127.0.0.1', '--port', String(port)];
    args.push('--persist-to', dir, '--env-file', vars, '--show-interactive-dev-session=false', ...extra);
    const dev = spawn(WRANGLER, args, { cwd: APP, env: ENV, detached: true });
    let log = '';
    dev.stdout.on('data', (chunk) => (log += chunk));
    dev.stderr.on('data', (chunk) => (log += chunk));
    const exited = new Promise<void>((resolve) => dev.on('exit', () => resolve()));
    const call: Call = async (method, path) => {
        const response = await fetch(base + path, {
            method,
            headers: {
                Origin: base,
                'X-Bootstrap-Secret': bootstrap,
                Authorization: `Bearer ${migration}`,
                'Content-Type': 'application/json',
            },
            body: method === 'POST' ? '{}' : undefined,
        });
        const text = await response.text();
        try {
            return { status: response.status, body: JSON.parse(text) };
        } catch {
            return { status: response.status, body: text };
        }
    };
    try {
        for (let tries = 0; ; tries++) {
            if (dev.exitCode !== null) throw new Error(`wrangler dev exited ${dev.exitCode}:\n${log}`);
            const ready = await call('GET', '/__bootstrap__/api/status').catch(() => null);
            if (ready?.status === 200) break;
            if (tries > 240) throw new Error(`wrangler dev did not answer in 120 s:\n${log}`);
            await new Promise((resolve) => setTimeout(resolve, 500));
        }
        await work(call);
    } finally {
        if (dev.exitCode === null) process.kill(-dev.pid!, 'SIGTERM');
        await exited;
    }
    return log;
}

function localDump(dir: string): string[] {
    const folder = join(dir, 'v3', 'd1', 'miniflare-D1DatabaseObject');
    const files = readdirSync(folder).filter((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
    if (files.length !== 1) throw new Error(`expected one database in ${folder}, found ${files.join(', ')}`);
    const db = new DatabaseSync(join(folder, files[0]), { readOnly: true });
    try {
        return dump(db);
    } finally {
        db.close();
    }
}

async function init(atSeconds: number, out: string): Promise<void> {
    const dir = mkdtempSync(join(tmpdir(), 'schema-sql-'));
    try {
        await withDev(dir, [], async (call) => {
            const { status, body } = await call('POST', '/__bootstrap__/api/init');
            const why = failure(status, body);
            if (why) throw new Error(`the setup page's init failed: ${why}`);
        });
        const statements = normalise(localDump(dir), atSeconds);
        writeFileSync(out, `${statements.join('\n')}\n`);
        console.log(`${out}: ${statements.length} statements`);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

async function migration(current: string, out: string): Promise<void> {
    const dir = mkdtempSync(join(dirname(resolve(out)), 'schema-sql-'));
    try {
        wrangler([
            ...'d1 execute OBCF_D1 --local --env production --persist-to'.split(' '),
            dir,
            '--file',
            resolve(current),
        ]);
        const before = localDump(dir);
        let body: unknown;
        const log = await withDev(dir, ['--var', 'D1_QUERY_COUNTER:sql'], async (call) => {
            const answer = await call('POST', '/api/ottaorm/init');
            const why = failure(answer.status, answer.body);
            if (why) throw new Error(`the migrator failed: ${why}`);
            body = answer.body;
        });
        const statements = writes(log, 'POST /api/ottaorm/init');
        writeFileSync(out, `${statements.join('\n')}\n`);
        console.log(`${out}: ${statements.length} statements`);
        console.log(summary(body, before, localDump(dir)));
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

const USAGE = `usage: node db/schema-sql.ts init --at <unix seconds> [out.sql]
       node db/schema-sql.ts migration <current.sql> <out.sql>`;

async function main([command, ...args]: string[]): Promise<void> {
    if (command === 'init' && args[0] === '--at' && /^\d+$/.test(args[1] ?? '')) {
        return init(Number(args[1]), args[2] ?? join(APP, 'db', 'init.sql'));
    }
    if (command === 'migration' && args.length === 2) return migration(args[0], args[1]);
    throw new Error(USAGE);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
}
