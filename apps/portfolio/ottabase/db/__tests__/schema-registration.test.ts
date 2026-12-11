// ============================================================
// A table can be registered in three places and STILL be skipped by auto-init,
// with no error anywhere — the symptom is an empty result that sends people to
// debug the wrong layer.
//
// These assertions are cheap and they are the only thing standing between
// "I listed the package in ottabase/packages.ts" and "the table actually exists in D1".
// ============================================================

import { describe, expect, it } from 'vitest';
import { packages } from '../../packages';
import { getAllSchemas, getSchemaSummary } from '../schemas-helper';
import * as drizzleSchema from '../schema';

/**
 * `collectTableSchemas` (the auto-init migrator) picks up entries whose KEY ends in
 * `Table`. A correctly-shaped table exported under a key that does not is invisible to it.
 */
describe('core tables reach auto-init', () => {
    it('exports the user and account tables through the runtime and drizzle-kit adapters', () => {
        const runtimeTables = getAllSchemas() as Record<string, unknown>;
        const staticTables = drizzleSchema as Record<string, unknown>;
        for (const tableKey of ['usersTable', 'accountsTable']) {
            expect(runtimeTables[tableKey], `getAllSchemas().${tableKey}`).toBeDefined();
            expect(staticTables[tableKey], `db/schema.${tableKey}`).toBe(runtimeTables[tableKey]);
        }
    });
});



