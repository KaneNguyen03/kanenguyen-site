import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { changedStatements, changes, dump, failure, inline, normalise, summary, writes } from './schema-sql';

function sample(): DatabaseSync {
    const db = new DatabaseSync(':memory:');
    db.exec(`
        CREATE TABLE "users" (id TEXT PRIMARY KEY, name TEXT, score REAL, avatar BLOB, created_at INTEGER);
        CREATE TABLE logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT REFERENCES users(id), note TEXT);
        CREATE TABLE _cf_KV (key TEXT PRIMARY KEY, value BLOB);
        CREATE INDEX idx_logs_user ON logs(user_id);
        CREATE VIEW names AS SELECT name FROM users;
        INSERT INTO users VALUES ('u2', 'O''Brien', 1.5, x'00ff', 1796754649000);
        INSERT INTO users VALUES ('u1', 'two
lines', NULL, NULL, 1);
        INSERT INTO logs (user_id, note) VALUES ('u2', 'first');
        INSERT INTO _cf_KV VALUES ('k', x'01');
    `);
    return db;
}

describe('dump', () => {
    it('writes the tables, then their rows, then indexes and views, and leaves out internal tables', () => {
        expect(dump(sample())).toEqual([
            'PRAGMA defer_foreign_keys = true;',
            'CREATE TABLE logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT REFERENCES users(id), note TEXT);',
            'CREATE TABLE "users" (id TEXT PRIMARY KEY, name TEXT, score REAL, avatar BLOB, created_at INTEGER);',
            `INSERT INTO "logs" VALUES(1,'u2','first');`,
            `INSERT INTO "users" VALUES('u2','O''Brien',1.5,X'00FF',1796754649000);`,
            `INSERT INTO "users" VALUES('u1','two\nlines',NULL,NULL,1);`,
            'CREATE INDEX idx_logs_user ON logs(user_id);',
            'CREATE VIEW names AS SELECT name FROM users;',
        ]);
    });

    it('reads back to the same dump', () => {
        const first = dump(sample());
        const copy = new DatabaseSync(':memory:');
        copy.exec(['BEGIN;', ...first, 'COMMIT;'].join('\n'));
        expect(dump(copy)).toEqual(first);
    });
});

function setup(): string[] {
    const now = 1796754647000 + Math.floor(Math.random() * 100000);
    const roleIds = [1, 2, 3].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
    const hex = () => randomBytes(16).toString('hex').toUpperCase();
    const task = randomUUID();
    return [
        'CREATE TABLE "_ottabase_meta" (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);',
        `INSERT INTO "_ottabase_meta" VALUES('platform_state','BOOTSTRAPPING',${now});`,
        `INSERT INTO "_ottabase_migrations" VALUES(1,'009_add_rbac_and_audit',${now + 12},'d1-drizzle');`,
        ...['users:read', 'users:create'].map(
            (name) => `INSERT INTO "permissions" VALUES('${hex()}','${name}','x','users','read',${now},${now});`,
        ),
        ...roleIds.map((id) => `INSERT INTO "roles" VALUES('${id}','admin','x','["*:*"]',1,${now},${now});`),
        `INSERT INTO "scheduled_tasks" VALUES('${task}','audit:prune',NULL,'${task}',${now + 40});`,
        'INSERT INTO "seconds" VALUES(1796754647);',
        'CREATE TABLE t (n INTEGER DEFAULT 1796754649000);',
    ];
}

describe('normalise', () => {
    it('gives the same statements for two runs whose random ids and times differ', () => {
        const [a, b] = [setup(), setup()];
        expect(a).not.toEqual(b);
        expect(normalise(a, 1796700000)).toEqual(normalise(b, 1796700000));
    });

    it('numbers each random id in the order it first appears and keeps the fixed role ids', () => {
        const out = normalise(setup(), 1796700000);
        const t = '1796700000000';
        expect(out).toEqual([
            'CREATE TABLE "_ottabase_meta" (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);',
            `INSERT INTO "_ottabase_meta" VALUES('platform_state','BOOTSTRAPPING',${t});`,
            `INSERT INTO "_ottabase_migrations" VALUES(1,'009_add_rbac_and_audit',${t},'d1-drizzle');`,
            `INSERT INTO "permissions" VALUES('A${'1'.padStart(31, '0')}','users:read','x','users','read',${t},${t});`,
            `INSERT INTO "permissions" VALUES('A${'2'.padStart(31, '0')}','users:create','x','users','read',${t},${t});`,
            ...[1, 2, 3].map(
                (n) =>
                    `INSERT INTO "roles" VALUES('00000000-0000-0000-0000-00000000000${n}','admin','x','["*:*"]',1,${t},${t});`,
            ),
            `INSERT INTO "scheduled_tasks" VALUES('00000000-0000-4000-8000-000000000001','audit:prune',NULL,'00000000-0000-4000-8000-000000000001',${t});`,
            'INSERT INTO "seconds" VALUES(1796754647);',
            'CREATE TABLE t (n INTEGER DEFAULT 1796754649000);',
        ]);
        expect(normalise(out, 1796700000)).toEqual(out);
    });
});

describe('failure', () => {
    it('reads the body, not only the status', () => {
        expect(failure(200, { success: false, message: 'Auto-migration failed' })).toBe('success is false');
        expect(
            failure(200, { success: true, sqlMigrations: { executed: [], errors: ['Core SQL migrations: x'] } }),
        ).toBe('Core SQL migrations: x');
        expect(failure(200, { success: true, autoInit: { errors: ['a'] }, details: { errors: ['b'] } })).toBe('a; b');
        expect(failure(200, 'Internal Server Error')).toBe('success is undefined');
        expect(failure(401, { success: true })).toBe('status 401');
        expect(failure(200, { success: true, details: { errors: [] }, sqlMigrations: { errors: [] } })).toBeNull();
    });
});

describe('changes', () => {
    it('lists what the migrator added, and nothing when the database is up to date', () => {
        expect(
            changes({
                details: { tablesCreated: ['tags'], columnsAdded: ['users.bio'], customMigrationsRun: ['011_x'] },
            }),
        ).toEqual(['creates table tags', 'adds column users.bio', 'runs migration 011_x']);
        expect(changes({ details: { tablesCreated: [], columnsAdded: [], indexesEnsured: ['idx_a'] } })).toEqual([]);
    });
});

describe('changedStatements', () => {
    it('counts each statement as often as it appears, so identical rows are compared too', () => {
        const before = ['CREATE TABLE t (k TEXT);', 'INSERT INTO t VALUES(NULL);', 'INSERT INTO t VALUES(NULL);'];
        expect(changedStatements(before, [...before])).toBe(0);
        expect(changedStatements(before, before.slice(0, 2))).toBe(1);
        expect(changedStatements(before, [...before, 'CREATE INDEX i ON t(k);'])).toBe(1);
        expect(changedStatements(before, ['CREATE TABLE t (k TEXT, v TEXT);', ...before.slice(1)])).toBe(2);
    });
});

describe('summary', () => {
    it('says up to date only when the migrator reports nothing and the dump did not change', () => {
        const dump = ['CREATE TABLE t (k TEXT);'];
        expect(summary({ details: { tablesCreated: [] } }, dump, [...dump])).toBe('migrator: up to date');
        expect(summary({ details: {} }, dump, [...dump, 'CREATE INDEX i ON t(k);'])).toBe(
            "migrator: 1 statements of the database's dump changed",
        );
        expect(summary({ details: { tablesCreated: ['t'] } }, [], dump)).toBe(
            "migrator: creates table t, 1 statements of the database's dump changed",
        );
    });
});

describe('inline', () => {
    it('puts each parameter in place as a SQL literal, outside quotes and comments', () => {
        expect(inline(`INSERT INTO t VALUES (?, ?, '?', ?) -- why?\n`, ["it's", null, true])).toBe(
            `INSERT INTO t VALUES ('it''s', NULL, '?', 1) -- why?\n`,
        );
        expect(inline('SELECT ?2, ?1, "a?" /* ? */', [1.5, 'b'])).toBe(`SELECT 'b', 1.5, "a?" /* ? */`);
    });

    it('refuses a parameter it cannot write exactly', () => {
        expect(() => inline('SELECT ?', [{}])).toThrow('unsupported parameter');
        expect(() => inline('SELECT ?, ?', [1])).toThrow('no parameter 2');
    });
});

describe('writes', () => {
    const log = [
        '[d1-sql] {"sql":"SELECT name FROM sqlite_master","params":[]}',
        '[d1-sql] {"sql":"INSERT INTO sessions VALUES (?)","params":["s1"]}',
        '[d1-count] GET /__bootstrap__/api/status 200 queries=2',
        '[wrangler:info] GET /__bootstrap__/api/status 200 OK (12ms)',
        '[d1-sql] {"sql":"SELECT name FROM sqlite_master WHERE type=\'table\'","params":[]}',
        '[d1-sql] {"sql":"PRAGMA table_info(\\"tags\\")","params":[]}',
        '[d1-sql] {"sql":"CREATE TABLE IF NOT EXISTS tags (id text)","params":[]}',
        '[d1-sql] {"sql":"CREATE INDEX IF NOT EXISTS idx_tags ON tags(id);","params":[]}',
        '[d1-sql] {"sql":"PRAGMA defer_foreign_keys = true","params":[]}',
        '[d1-sql] {"sql":"insert into \\"brand_kits\\" (\\"id\\", \\"name\\") values (?, ?)","params":["k1","Ottabase"]}',
        '[d1-count] POST /api/ottaorm/init 200 queries=5',
    ].join('\n');

    it('keeps the statements of that request that change the database, with their parameters', () => {
        expect(writes(log, 'POST /api/ottaorm/init')).toEqual([
            'CREATE TABLE IF NOT EXISTS tags (id text);',
            'CREATE INDEX IF NOT EXISTS idx_tags ON tags(id);',
            'PRAGMA defer_foreign_keys = true;',
            `insert into "brand_kits" ("id", "name") values ('k1', 'Ottabase');`,
        ]);
    });

    it('stops when the request was not recorded', () => {
        expect(() => writes(log, 'POST /__bootstrap__/api/init')).toThrow('no [d1-count] line');
    });
});

describe('the query counter', () => {
    it('is switched on by no environment of wrangler.jsonc', () => {
        const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'wrangler.jsonc');
        const { config, error } = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
        expect(error).toBeUndefined();
        const blocks = [config, ...Object.values(config.env ?? {})] as { vars?: object }[];
        const keys = blocks.flatMap((b) => Object.keys(b.vars ?? {}));
        expect(keys).toContain('ENVIRONMENT');
        expect(keys).not.toContain('D1_QUERY_COUNTER');
    });
});
