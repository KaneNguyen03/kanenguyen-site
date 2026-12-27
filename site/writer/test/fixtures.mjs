import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const config = JSON.parse(readFileSync(new URL('../config.json', import.meta.url)));
export const RUN = '2026-12-20';

const entry = (id, host, path, more = {}) => ({
    id, host, path, feed: `https://${host}/feed.xml`, publisher: `${id} team`, area: id, licence_class: 'open',
    licence_name: 'CC BY 4.0', licence_url: `https://${host}/licence`, enabled: true, ...more,
});
export const entries = [
    entry('alpha', 'alpha.example', '/notes/[a-z0-9-]+'),
    entry('beta', 'beta.example', '/r/[0-9.]+', { query: 'tab=[a-z]+', licence_class: 'repo' }),
    entry('gamma', 'gamma.example', '/[a-z]+', { licence_class: 'all-rights-reserved' }),
    entry('off', 'off.example', '/[a-z]+', { enabled: false }),
];

const SENTENCES = [
    'The widget cache now keeps each warm entry for twelve minutes before it reads the store again.',
    'A loader that asked for the same key twice used to wait on two reads, and now it waits on one.',
    'Teams that pinned the older release can move in two steps, first the types and then the runtime.',
    'The change is small in code but it moves where the cost of a cold start is paid.',
    'Nothing in the public interface was renamed, so callers keep their imports as they are.',
];
const text = (n, from = 0) => {
    const out = [];
    for (let i = from; out.join(' ').split(' ').length < n; i++) out.push(SENTENCES[i % SENTENCES.length]);
    return out.join(' ');
};
const p = (id, n, from) => ({ id, type: 'paragraph', data: { text: text(n, from) } });
const h = (id, words) => ({ id, type: 'header', data: { text: words, level: 2 } });

export function goodCandidate() {
    const title = 'A made-up widget release moves the cost of cold starts';
    return {
        run_id: RUN,
        language: 'en',
        title,
        slug: 'a-made-up-widget-release-moves-the-cost-of-cold-starts',
        excerpt: 'The made-up widget toolkit now shares one read between callers that ask for the same key, and keeps entries warm longer.',
        tags: ['typescript'],
        primary_source_url: 'https://alpha.example/notes/widgets-two',
        writer_model: 'written by hand for a test',
        outline: { what_changed: 'h1', example: 'h2', tradeoffs: 'h3' },
        blocks: [
            { id: 'p0', type: 'paragraph', data: { text: `${text(40)} See <a href="https://beta.example/r/2.0">the release</a>.` } },
            h('h1', 'What changed'),
            p('p1', 120, 1),
            { id: 'l1', type: 'list', data: { style: 'unordered', items: [{ content: text(20, 2), items: [] }, { content: `<b>Types</b> ${text(20, 3)}` }] } },
            h('h2', 'An example'),
            p('p2', 100, 2),
            { id: 'c1', type: 'code', data: { code: 'const cache = createCache({ ttl: 720 });\nawait cache.get("key");', language: 'typescript' } },
            h('h3', 'Tradeoffs'),
            p('p3', 120, 3),
            { id: 't1', type: 'table', data: { withHeadings: true, content: [['Release', 'Reads'], ['1.0', '2'], ['2.0', '1']] } },
            { id: 'w1', type: 'warning', data: { title: 'Upgrade order', message: text(20, 4) } },
            { id: 'q1', type: 'quote', data: { text: 'Keys are read once.', caption: '<a href="https://beta.example/r/2.0">Beta</a>', alignment: 'left' } },
            p('p4', 120, 4),
            { id: 'd1', type: 'delimiter', data: {} },
            {
                id: 'r1',
                type: 'references',
                data: {
                    style: 'numbered',
                    items: [
                        { id: 's1', url: 'https://alpha.example/notes/widgets-two', title: 'Widgets two', authors: 'alpha team', accessedDate: RUN, note: 'CC BY 4.0' },
                        { id: 's2', url: 'https://beta.example/r/2.0', title: 'Release 2.0', authors: 'beta team', year: '2026', accessedDate: RUN },
                    ],
                },
            },
        ],
    };
}

const PAGE = (title, body) => `<!doctype html><html><head><title>${title}</title></head><body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;

export function world() {
    const dir = mkdtempSync(join(tmpdir(), 'writer-test-'));
    const manifest = { run_id: RUN, documents: [], refused: [] };
    const fetched = (url, { title = 'A page', body = text(60), status = 200, type = 'text/html; charset=utf-8', final = url } = {}) => {
        const n = manifest.documents.length + 1;
        const bytes = Buffer.from(PAGE(title, body));
        writeFileSync(join(dir, `${n}.raw`), bytes);
        const row = { n, url, final_url: final, status, content_type: type, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), file: `${n}.raw`, title };
        manifest.documents.push(row);
        return row;
    };
    const rewrite = (i, body, title = manifest.documents[i].title) => {
        const row = manifest.documents[i];
        const bytes = Buffer.from(PAGE(title, `${text(40)} ${body}`));
        writeFileSync(join(dir, row.file), bytes);
        Object.assign(row, { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    };
    fetched('https://alpha.example/notes/widgets-two', { title: 'Widgets two is out' });
    fetched('https://beta.example/r/2.0', { title: 'Release 2.0' });
    const robots = {
        'alpha.example': { status: 200, text: 'User-agent: *\nDisallow: /notes/held-\n' },
        'beta.example': { status: 404, text: '' },
        'gamma.example': { status: 404, text: '' },
        'off.example': { status: 404, text: '' },
    };
    return { dir, manifest, robots, fetched, rewrite, ctx: () => ({ config, entries, run_id: RUN, dir, manifest, robots }) };
}
