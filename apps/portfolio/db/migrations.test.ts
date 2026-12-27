import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { dump } from './schema-sql';

const file = (name: string) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), name), 'utf8');
const MIGRATION = 'migrations/0001-writer-check-reports.sql';

it('applies to a database made from init.sql, again with no change, and adds one table of its own', () => {
    const db = new DatabaseSync(':memory:');
    db.exec(file('init.sql'));
    const before = dump(db);
    db.exec(file(MIGRATION));
    const once = dump(db);
    db.exec(file(MIGRATION));
    expect(dump(db)).toEqual(once);
    expect(once.filter((statement) => !before.includes(statement))).toEqual([
        expect.stringMatching(/^CREATE TABLE writer_check_reports \(/),
    ]);
    expect(before.filter((statement) => !once.includes(statement))).toEqual([]);
});
