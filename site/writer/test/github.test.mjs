import assert from 'node:assert/strict';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { discover } from '../lib/discover.mjs';
import { fetchUrl, GITHUB_API, matchEntry, newRun } from '../lib/fetch.mjs';
import { notNews, parseReleases } from '../lib/text.mjs';
import { config } from './fixtures.mjs';

const entries = JSON.parse(readFileSync(new URL('../allowlist.json', import.meta.url))).entries;
const byId = (id) => entries.find((e) => e.id === id);
const END = Date.parse('2026-12-21T00:00:00Z');
const REL = (tag, more = {}) => ({
    html_url: `https://github.com/nestjs/nest/releases/tag/${tag}`, tag_name: tag, name: tag, draft: false, prerelease: false,
    created_at: '2026-12-19T09:00:00Z', published_at: '2026-12-19T10:00:00Z', body: 'Notes of a made-up release.', ...more,
});
const found = (list, entry = byId('nestjs-releases')) =>
    discover([{ entry, xml: typeof list === 'string' ? list : JSON.stringify(list) }], { entries, end: END, hours: 48, seen: new Set(), top: 3 });

test('seven GitHub entries are on, read through the REST API, and TypeScript and workerd stay off with a reason', () => {
    const on = entries.filter((e) => e.format === 'github-releases');
    assert.deepEqual(on.map((e) => [e.id, e.enabled]), ['react', 'nestjs', 'vitest', 'playwright', 'jest', 'workers-sdk', 'node'].map((n) => [`${n}-releases`, true]));
    for (const e of on) assert.match(e.feed, /^https:\/\/api\.github\.com\/repos\/[a-z-]+\/[a-z-]+\/releases\?per_page=10$/);
    assert.equal(byId('react-releases').feed, 'https://api.github.com/repos/react/react/releases?per_page=10');
    for (const id of ['typescript-releases', 'workerd-releases']) assert.equal(byId(id).enabled, false);
    assert.match(byId('typescript-releases').reason, /DevBlogs/);
    assert.match(byId('workerd-releases').reason, /compare/);
    assert.equal(entries.filter((e) => e.enabled).length, 13);
});

test('a release list gives its items: name or tag, html_url, published_at and body', () => {
    const r = found([REL('v12.7.6', { name: 'v12.7.6 (made up)' }), REL('v12.7.5', { name: null, body: null, published_at: '2026-12-20T08:00:00Z' })]);
    assert.deepEqual(r.items.map((i) => [i.entry, i.title, i.url, i.published]), [
        ['nestjs-releases', 'v12.7.5', 'https://github.com/nestjs/nest/releases/tag/v12.7.5', '2026-12-20T08:00:00.000Z'],
        ['nestjs-releases', 'v12.7.6 (made up)', 'https://github.com/nestjs/nest/releases/tag/v12.7.6', '2026-12-19T10:00:00.000Z'],
    ]);
    assert.deepEqual(r.notes, []);
    assert.deepEqual(found([]).items, []);
});

test('a release whose html_url is off the list is skipped', () => {
    const r = found([REL('v1.0.0', { html_url: 'https://github.com/someone/else/releases/tag/v1.0.0' }), REL('v5.9.3', { html_url: 'https://github.com/microsoft/TypeScript/releases/tag/v5.9.3' }), REL('v12.7.6')]);
    assert.deepEqual(r.items.map((i) => i.url), ['https://github.com/nestjs/nest/releases/tag/v12.7.6']);
    assert.deepEqual(r.skipped.map((s) => s.why), ['matches no enabled entry', 'matches no enabled entry']);
});

test('a workers-sdk tag with a slash matches its entry, and only there', () => {
    const tag = (repo, t) => matchEntry(`https://github.com/${repo}/releases/tag/${t}`, entries);
    assert.equal(tag('cloudflare/workers-sdk', '%40cloudflare/vite-plugin%401.72.4').entry?.id, 'workers-sdk-releases');
    assert.equal(tag('cloudflare/workers-sdk', 'wrangler%404.177.0').entry?.id, 'workers-sdk-releases');
    assert.match(tag('cloudflare/workers-sdk', '%40cloudflare/a/b%401.0.0').problem, /matches no enabled entry/);
    assert.match(tag('nestjs/nest', 'a/v1.0.0').problem, /matches no enabled entry/);
    assert.equal(tag('react/react', 'v19.3.1').entry?.id, 'react-releases');
    assert.match(tag('facebook/react', 'v19.3.1').problem, /matches no enabled entry/);
});

for (const [name, body, note] of [
    ['an error object', { message: 'Not Found', documentation_url: 'https://docs.github.com/rest' }, /not a release list: object/],
    ['a rate-limit answer given with 200', { message: 'API rate limit exceeded for a made-up address.' }, /not a release list: object/],
    ['HTML', '<!doctype html><html><body><p>Unicorn!</p></body></html>', /not JSON/],
    ['a list of something else', [{ name: 'v1.0.0', commit: { sha: 'abc' } }], /not a release list: item 0 is not a release/],
    ['a list with one item that is not a release', [REL('v12.7.6'), { ...REL('v12.7.5'), draft: 'no' }], /item 1 is not a release/],
    ['null', null, /not a release list: null/],
    ['JSON cut short', '[{"html_url": "https://github.com/nestjs/nest/releases/tag/v1', /not JSON/],
]) {
    test(`an answer that is not a release list gives no item and a note: ${name}`, () => {
        const r = found(typeof body === 'string' ? body : body);
        assert.deepEqual(r.items, []);
        assert.equal(r.notes.length, 1);
        assert.match(r.notes[0].note, note);
        assert.equal(r.notes[0].entry, 'nestjs-releases');
    });
}

test('the window applies to published_at, not to created_at', () => {
    const r = found([
        REL('v1.0.1', { created_at: '2026-12-01T00:00:00Z', published_at: '2026-12-20T00:00:00Z' }),
        REL('v1.0.2', { created_at: '2026-12-20T00:00:00Z', published_at: '2026-12-18T23:59:59Z' }),
        REL('v1.0.3', { published_at: null }),
        REL('v1.0.4', { published_at: '2026-12-21T00:00:01Z' }),
    ]);
    assert.deepEqual(r.items.map((i) => i.url.split('/').pop()), ['v1.0.1']);
});

test('what counts as news: no draft, no flagged prerelease, no prerelease part after the version, a package name\'s hyphen kept', () => {
    const kept = ['v12.7.6', '19.3.1', '@cloudflare/vite-plugin@1.72.4', 'create-cloudflare@3.0.0', 'wrangler@4.177.0', 'v1.0.0+build.5', 'release-2.0', 'release-2026-12', 'nightly-2026-12-20', 'r2-v1.0.0'];
    const out = { 'v27.0.0-alpha.0.5.0': 'a prerelease tag', 'v5.2.0-beta.3': 'a prerelease tag', '@cloudflare/vite-plugin@2.0.0-rc.1': 'a prerelease tag', 'v1-next': 'a prerelease tag' };
    for (const t of kept) assert.equal(notNews(REL(t)), null, t);
    for (const [t, why] of Object.entries(out)) assert.equal(notNews(REL(t)), why, t);
    assert.equal(notNews(REL('v12.7.6', { draft: true })), 'a draft');
    assert.equal(notNews(REL('v5.2.0', { prerelease: true })), 'flagged a prerelease');
    const r = found([REL('v12.7.7', { draft: true }), REL('v12.8.0-beta.1'), REL('v12.8.0', { prerelease: true }), REL('v12.7.6')]);
    assert.deepEqual(r.items.map((i) => i.url.split('/').pop()), ['v12.7.6']);
    assert.deepEqual(r.skipped.map((s) => s.why), ['not news: a draft', 'not news: a prerelease tag', 'not news: flagged a prerelease']);
    assert.deepEqual(parseReleases(JSON.stringify([REL('v1.0.0-rc.1', { prerelease: false })])).items[0].notNews, 'a prerelease tag');
});

const PUBLIC = '93.184.216.34';

function ownServer(t, answer) {
    const seen = [];
    const server = http.createServer((req, res) => {
        seen.push({ line: `${req.method} ${req.url} HTTP/${req.httpVersion}`, headers: req.rawHeaders });
        const a = answer(req);
        res.writeHead(a.status, a.headers ?? {});
        res.end(a.body ?? '');
    });
    t.after(() => server.close());
    t.mock.method(dns.promises, 'lookup', async () => [{ address: PUBLIC, family: 4 }]);
    const ready = new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.mock.method(https, 'request', (options) => {
        const { servername, signal, ...rest } = options;
        const req = http.request({ ...rest, host: '127.0.0.1', port: server.address().port });
        const on = req.on.bind(req);
        req.on = (event, f) => (event === 'socket' ? req : on(event, f));
        return req;
    });
    return { seen, ready };
}

test('what the writer sends: one GET for each address, GitHub\'s two headers to api.github.com only, no credential and no cookie', async (t) => {
    const s = ownServer(t, (req) =>
        req.url === '/robots.txt' ? { status: 404, headers: { 'set-cookie': 'made=up; Path=/' }, body: '{}' } : { status: 200, headers: { 'content-type': 'application/json', 'set-cookie': 'made=up; Path=/' }, body: '[]' },
    );
    await s.ready;
    const run = newRun(entries, config);
    assert.equal((await fetchUrl(byId('nestjs-releases').feed, 'feed', run)).status, 200);
    assert.equal((await fetchUrl('https://github.com/nestjs/nest/releases/tag/v12.7.6', 'document', run)).status, 200);
    const common = ['User-Agent', 'kanenguyen-writer/1.0 (+https://kanenguyen.com)', 'Accept-Encoding', 'identity'];
    const api = ['Host', 'api.github.com', 'User-Agent', common[1], 'Accept', 'application/vnd.github+json', 'Accept-Encoding', 'identity', 'X-GitHub-Api-Version', '2026-03-10', 'Connection', 'close'];
    const page = ['Host', 'github.com', 'User-Agent', common[1], 'Accept', '*/*', 'Accept-Encoding', 'identity', 'Connection', 'close'];
    assert.deepEqual(s.seen, [
        { line: 'GET /robots.txt HTTP/1.1', headers: api },
        { line: 'GET /repos/nestjs/nest/releases?per_page=10 HTTP/1.1', headers: api },
        { line: 'GET /robots.txt HTTP/1.1', headers: page },
        { line: 'GET /nestjs/nest/releases/tag/v12.7.6 HTTP/1.1', headers: page },
    ]);
    for (const { headers } of s.seen) assert.ok(!headers.some((h) => /^(authorization|cookie|proxy-authorization)$/i.test(h)));
    assert.deepEqual(GITHUB_API.headers, { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10' });
    assert.deepEqual(run.answers.map((a) => [a.kind, a.status]), [['robots', 404], ['feed', 200], ['robots', 404], ['document', 200]]);
});

test('a redirected release list is refused, and its new address is not asked', async (t) => {
    const s = ownServer(t, (req) => (req.url === '/robots.txt' ? { status: 404 } : { status: 301, headers: { location: 'https://api.github.com/repositories/1/releases?per_page=10' } }));
    await s.ready;
    await assert.rejects(fetchUrl(byId('react-releases').feed, 'feed', newRun(entries, config)), /repositories\/1\/releases\?per_page=10 is not an allowed feed address/);
    assert.deepEqual(s.seen.map((q) => q.line), ['GET /robots.txt HTTP/1.1', 'GET /repos/react/react/releases?per_page=10 HTTP/1.1']);
});

for (const [name, answer, wait] of [
    ['a 200 with x-ratelimit-remaining 0 waits for x-ratelimit-reset', { status: 200, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 1800) } }, [1790, 1801]],
    ['a 403 with x-ratelimit-remaining 0 waits for x-ratelimit-reset', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 3000) } }, [2990, 3001]],
    ['a 429 with retry-after waits that many seconds', { status: 429, headers: { 'retry-after': '120' } }, [110, 121]],
    ['a 403 with neither waits a minute', { status: 403 }, [50, 61]],
]) {
    test(`GitHub's limit: ${name}, and nothing is sent to the host before then, not even its robots.txt`, async (t) => {
        const s = ownServer(t, (req) => (req.url === '/robots.txt' ? { status: 404 } : { ...answer, body: '[]' }));
        await s.ready;
        const run = newRun(entries, config);
        await fetchUrl(byId('nestjs-releases').feed, 'feed', run);
        const seconds = (run.waitUntil['api.github.com'] - Date.now()) / 1000;
        assert.ok(seconds > wait[0] && seconds < wait[1], String(seconds));
        const again = newRun(entries, config);
        again.waitUntil = { ...run.waitUntil };
        await assert.rejects(fetchUrl(byId('vitest-releases').feed, 'feed', again), /api\.github\.com/);
        assert.equal(s.seen.length, 2);
    });
}

const T = Date.parse('2026-12-28T12:00:00Z');
const HOUR = 3_600_000;
const DAY = 86_400_000;
const held = async (t, answer) => {
    const s = ownServer(t, (req) => (req.url === '/robots.txt' ? { status: 404 } : { ...answer, body: '[]' }));
    await s.ready;
    const run = newRun(entries, config);
    run.now = () => T;
    await fetchUrl(byId('nestjs-releases').feed, 'feed', run);
    return run.waitUntil['api.github.com'];
};

for (const [name, answer, until] of [
    ['an x-ratelimit-reset past an hour is held for an hour', { status: 200, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '999999999999' } }, T + HOUR],
    ['an x-ratelimit-reset within the hour is held to it', { status: 200, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(T / 1000 + 1800) } }, T + 1_800_000],
    ['a retry-after of 999999999 seconds is held for a day', { status: 429, headers: { 'retry-after': '999999999' } }, T + DAY],
    ['a retry-after of a year is held for a day', { status: 429, headers: { 'retry-after': '31536000' } }, T + DAY],
    ['a retry-after of 120 seconds is held for 120 seconds', { status: 429, headers: { 'retry-after': '120' } }, T + 120_000],
]) {
    test(`GitHub's limit, capped: ${name}`, async (t) => {
        assert.equal(await held(t, answer), until);
    });
}

test('GitHub\'s limit, capped: a hold already stored past a day is read as a day, and the host is asked once it ends', async (t) => {
    const s = ownServer(t, () => ({ status: 200, body: '[]' }));
    await s.ready;
    const run = newRun(entries, config);
    run.now = () => T;
    run.waitUntil = { 'api.github.com': 999999999999000 };
    await assert.rejects(fetchUrl(byId('nestjs-releases').feed, 'feed', run), /api\.github\.com asked for no request before 2026-12-29T12:00:00\.000Z/);
    assert.equal(run.waitUntil['api.github.com'], T + DAY);
    assert.equal(s.seen.length, 0);
    const later = newRun(entries, config);
    later.now = () => T + DAY + 1;
    later.waitUntil = { ...run.waitUntil };
    assert.equal((await fetchUrl(byId('nestjs-releases').feed, 'feed', later)).status, 200);
    assert.equal(s.seen.length, 2);
});

test('a hold on one host still lets the other be asked', async (t) => {
    const s = ownServer(t, () => ({ status: 200, body: '[]' }));
    await s.ready;
    const run = newRun(entries, config);
    run.now = () => T;
    run.waitUntil = { 'api.github.com': T + HOUR };
    await assert.rejects(fetchUrl(byId('nestjs-releases').feed, 'feed', run), /api\.github\.com asked for no request before/);
    assert.equal((await fetchUrl('https://github.com/nestjs/nest/releases/tag/v12.7.6', 'document', run)).status, 200);
    assert.deepEqual(s.seen.map((q) => q.line), ['GET /robots.txt HTTP/1.1', 'GET /nestjs/nest/releases/tag/v12.7.6 HTTP/1.1']);
    const other = newRun(entries, config);
    other.now = () => T;
    other.waitUntil = { 'github.com': T + HOUR };
    assert.equal((await fetchUrl(byId('nestjs-releases').feed, 'feed', other)).status, 200);
});

test('what counts as news: a capital V before a prerelease version, and a name of spaces gives the tag as title', () => {
    assert.equal(notNews(REL('V1.2.3-rc.1')), 'a prerelease tag');
    assert.deepEqual(parseReleases(JSON.stringify([REL('v1.0.3', { name: '   ' })])).items[0].title, 'v1.0.3');
});
