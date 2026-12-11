import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../wrangler.jsonc');
const parsed = ts.parseConfigFileTextToJson(file, fs.readFileSync(file, 'utf8'));
if (parsed.error) throw new Error(ts.flattenDiagnosticMessageText(parsed.error.messageText, '\n'));
const config = parsed.config as Record<string, unknown> & { env: Record<string, Record<string, unknown>> };

const BLOCK_KEYS = ['assets', 'd1_databases', 'kv_namespaces', 'unsafe', 'vars', 'version_metadata'];
const TOP_LEVEL_ONLY = [
    '$schema',
    'alias',
    'compatibility_date',
    'compatibility_flags',
    'dev',
    'env',
    'main',
    'minify',
    'name',
    'observability',
    'preview_urls',
    'upload_source_maps',
];
const blocks: Array<[string, Record<string, unknown>]> = [
    ['top level', config],
    ...Object.entries(config.env).map(([name, block]): [string, Record<string, unknown>] => [`env.${name}`, block]),
];

describe('wrangler.jsonc binds only what the site uses (decision C6)', () => {
    afterEach(() => vi.useRealTimers());

    it('has the top level and the three environments, with no cron trigger or Durable Object migration', () => {
        expect(Object.keys(config).sort()).toEqual([...BLOCK_KEYS, ...TOP_LEVEL_ONLY].sort());
        expect(Object.keys(config.env).sort()).toEqual(['preview', 'production', 'staging']);
    });

    it.each(blocks.slice(1))('%s holds the kept bindings and its vars, nothing else', (_name, block) => {
        expect(Object.keys(block).sort()).toEqual(BLOCK_KEYS);
    });

    it.each(blocks)('%s binds D1, KV, assets, version metadata and the two rate limiters', (_name, block) => {
        const unsafe = block.unsafe as { bindings: Array<{ name: string; type: string }> };
        expect(unsafe.bindings.map(({ name, type }) => `${name}:${type}`)).toEqual([
            'OBCF_RATE_LIMITER:ratelimit',
            'OBCF_RATE_LIMITER_UPLOADS:ratelimit',
        ]);
        expect((block.d1_databases as Array<{ binding: string }>).map((d) => d.binding)).toEqual(['OBCF_D1']);
        expect((block.kv_namespaces as Array<{ binding: string }>).map((k) => k.binding)).toEqual(['OBCF_KV']);
        expect(block.assets).toMatchObject({ binding: 'OBCF_ASSETS' });
        expect(block.version_metadata).toEqual({ binding: 'OBCF_VERSION' });
    });
});
