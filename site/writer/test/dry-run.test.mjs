import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { goodCandidate, world } from './fixtures.mjs';

const DATE = '2026-12-20';
const POST = 'https://react.dev/blog/2026/12/19/a-made-up-post';
const file = (path) => fileURLToPath(new URL(path, import.meta.url));

function stage(work, args, answers = {}) {
    const log = join(work, `net-${args[0]}.log`);
    const net = join(work, `net-${args[0]}.json`);
    writeFileSync(net, JSON.stringify({ log, answers }));
    const r = spawnSync(process.execPath, ['--import', file('./net-stub.mjs'), file('../dry-run.mjs'), ...args, '--date', DATE, '--work', work], {
        env: { ...process.env, WRITER_TEST_NET: net },
        encoding: 'utf8',
        timeout: 30_000,
    });
    const requests = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : [];
    return { status: r.status, out: r.stdout + r.stderr, requests, urls: requests.map((q) => q.url) };
}

const workFolder = () => {
    const work = mkdtempSync(join(tmpdir(), 'writer-stage-'));
    mkdirSync(join(work, DATE), { recursive: true });
    return work;
};

test('the fetch stage reads robots.txt itself: a record left in the work folder does not replace it', () => {
    const work = workFolder();
    writeFileSync(join(work, DATE, 'robots.json'), JSON.stringify({ 'react.dev': { status: 404, text: '' } }));
    const r = stage(work, ['fetch', '--url', POST], { 'https://react.dev/robots.txt': { status: 200, body: 'User-agent: *\nDisallow: /blog/\n' } });
    assert.deepEqual(r.urls, ['https://react.dev/robots.txt'], r.out);
    assert.match(r.out, /is disallowed by robots\.txt/);
    assert.equal(JSON.parse(readFileSync(join(work, DATE, 'robots.json'), 'utf8'))['react.dev'].status, 200);
});

test('the fetch stage stops at 15 documents a run', () => {
    const urls = Array.from({ length: 16 }, (_, i) => `${POST}-${i + 1}`);
    const r = stage(workFolder(), ['fetch', ...urls.flatMap((u) => ['--url', u])]);
    assert.equal(r.urls.filter((u) => !u.endsWith('/robots.txt')).length, 15, r.out);
    assert.match(r.out, /not fetched, the run's 15 documents are used: .*a-made-up-post-16/);
});

test('a host that refused in the discover stage is not asked again by the fetch stage', () => {
    const work = workFolder();
    stage(work, ['discover'], { 'https://react.dev/rss.xml': { status: 429 } });
    const r = stage(work, ['fetch', '--url', POST]);
    assert.deepEqual(r.urls, [], r.out);
    assert.match(r.out, /react\.dev refused an earlier request in this run/);
});

test('the draft stage sends nothing for a candidate that failed C00', () => {
    const work = workFolder();
    writeFileSync(join(work, DATE, 'candidate.json'), JSON.stringify({ draft: true }));
    writeFileSync(join(work, 'key'), 'k'.repeat(40));
    assert.match(stage(work, ['check']).out, /C00 fail/);
    const r = stage(work, ['draft', '--site', 'http://127.0.0.1:3007/', '--key-file', join(work, 'key')]);
    assert.equal(r.status, 1);
    assert.match(r.out, /nothing is sent: C00 did not pass/);
    assert.deepEqual(r.requests, []);
});

test('the check stage gives C01 the robots.txt records the stages saved: one link allowed, one disallowed', () => {
    const work = workFolder();
    const allowed = 'https://react.dev/blog/2026/12/19/a-made-up-post';
    const disallowed = 'https://web.dev/blog/a-made-up-post';
    const candidate = JSON.stringify(goodCandidate()).replaceAll('https://alpha.example/notes/widgets-two', allowed).replaceAll('https://beta.example/r/2.0', disallowed);
    writeFileSync(join(work, DATE, 'candidate.json'), candidate);
    writeFileSync(join(work, DATE, 'robots.json'), JSON.stringify({ 'react.dev': { status: 200, text: 'User-agent: *\nAllow: /\n' }, 'web.dev': { status: 200, text: 'User-agent: *\nDisallow: /blog/\n' } }));
    stage(work, ['check']);
    const c01 = JSON.parse(readFileSync(join(work, DATE, 'report.json'), 'utf8')).checks.find((c) => c.id === 'C01');
    assert.deepEqual([...new Set(c01.failures)], [`C01 robots: ${disallowed} is disallowed`, `C01 vi: robots: ${disallowed} is disallowed`]);
});

const REAL = (candidate) => {
    const c = JSON.parse(JSON.stringify(candidate).replaceAll('https://alpha.example/notes/widgets-two', POST).replaceAll('https://beta.example/r/2.0', 'https://web.dev/blog/a-made-up-post'));
    for (const post of [c, c.translation]) post.blocks.find((b) => b.id === 'r1').data.items[1].note = 'CC BY 4.0, code Apache 2.0';
    return c;
};

function checkedFolder() {
    const work = workFolder();
    const w = world();
    for (const row of w.manifest.documents) copyFileSync(join(w.dir, row.file), join(work, DATE, row.file));
    w.manifest.documents[0].url = w.manifest.documents[0].final_url = POST;
    w.manifest.documents[1].url = w.manifest.documents[1].final_url = 'https://web.dev/blog/a-made-up-post';
    writeFileSync(join(work, DATE, 'manifest.json'), JSON.stringify(w.manifest));
    writeFileSync(join(work, DATE, 'robots.json'), JSON.stringify({ 'react.dev': { status: 404, text: '' }, 'web.dev': { status: 404, text: '' } }));
    writeFileSync(join(work, DATE, 'candidate.json'), JSON.stringify(REAL(goodCandidate())));
    const key = join(work, 'checker-key');
    writeFileSync(key, `made-up-test-key-${'k'.repeat(40)}\n`);
    return { work, key };
}

test('the check stage runs both posts through every check, the second model through the stand-in, logs each call, and writes the key nowhere', () => {
    const { work, key } = checkedFolder();
    const r = spawnSync(process.execPath, ['--import', file('./model-stand-in.mjs'), file('../dry-run.mjs'), 'check', '--date', DATE, '--work', work, '--checker-key-file', key], { encoding: 'utf8', timeout: 30_000 });
    const report = JSON.parse(readFileSync(join(work, DATE, 'report.json'), 'utf8'));
    assert.deepEqual(report.checks.filter((c) => c.status !== 'pass').map((c) => `${c.id}: ${c.failures.join(' | ')}`), [], r.stdout + r.stderr);
    assert.equal(report.passed, false);
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(work, DATE, 'content.json'), 'utf8'))), ['en', 'vi']);
    const calls = readFileSync(join(work, DATE, 'checker-calls.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    assert.deepEqual(calls.map((c) => [c.language, c.attempt, c.http_status, c.stop_reason, c.outcome]), [['en', 1, 200, 'end_turn', 'read'], ['vi', 1, 200, 'end_turn', 'read']]);
    assert.ok(calls.every((c) => c.usage.input_tokens > 0 && c.usd > 0));
    assert.match(r.stdout, /checker en attempt 1: 200 end_turn/);
    const secret = readFileSync(key, 'utf8').trim();
    for (const name of readdirSync(work, { recursive: true })) if (name !== 'checker-key' && statSync(join(work, name)).isFile()) assert.ok(!readFileSync(join(work, name)).includes(secret), name);
    assert.ok(!r.stdout.includes(secret) && !r.stderr.includes(secret));
});

test('the check stage holds every primary source seen.jsonl records for an earlier date, not only that date\'s last candidate\'s', () => {
    const { work, key } = checkedFolder();
    const earlier = '2026-12-10';
    const other = 'https://web.dev/blog/another-made-up-post';
    mkdirSync(join(work, earlier), { recursive: true });
    writeFileSync(join(work, earlier, 'candidate.json'), JSON.stringify({ primary_source_url: other, title: 'Notes on garden tools and the weather in spring', blocks: [] }));
    writeFileSync(join(work, 'seen.jsonl'), [POST, other].map((url) => `${JSON.stringify({ date: earlier, url, area: 'x' })}\n`).join(''));
    const r = spawnSync(process.execPath, ['--import', file('./model-stand-in.mjs'), file('../dry-run.mjs'), 'check', '--date', DATE, '--work', work, '--checker-key-file', key], { encoding: 'utf8', timeout: 30_000 });
    const c07 = JSON.parse(readFileSync(join(work, DATE, 'report.json'), 'utf8')).checks.find((c) => c.id === 'C07');
    assert.deepEqual(c07.failures, [`C07 repeat: ${POST} was used on ${earlier} (seen.jsonl)`], r.stdout + r.stderr);
});

test('the check stage without a checker key: C06b is an error, which is not a pass, and nothing is asked', () => {
    const { work } = checkedFolder();
    const r = spawnSync(process.execPath, ['--import', file('./model-stand-in.mjs'), file('../dry-run.mjs'), 'check', '--date', DATE, '--work', work], { encoding: 'utf8', timeout: 30_000 });
    const report = JSON.parse(readFileSync(join(work, DATE, 'report.json'), 'utf8'));
    assert.equal(report.checks.find((c) => c.id === 'C06b').status, 'error', r.stdout);
    assert.equal(report.built_checks_pass, false);
    assert.ok(!existsSync(join(work, DATE, 'checker-calls.jsonl')));
});

test('the draft stage sends the English post, then its Vietnamese translation, tags and a report covering both, to 127.0.0.1 only', () => {
    const { work, key } = checkedFolder();
    spawnSync(process.execPath, ['--import', file('./model-stand-in.mjs'), file('../dry-run.mjs'), 'check', '--date', DATE, '--work', work, '--checker-key-file', key], { encoding: 'utf8', timeout: 30_000 });
    writeFileSync(join(work, 'key'), 'k'.repeat(40));
    const site = 'http://127.0.0.1:3007/api/blog-writer/posts';
    const r = stage(work, ['draft', '--site', 'http://127.0.0.1:3007/', '--key-file', join(work, 'key')], {
        [site]: { status: 201, body: JSON.stringify({ id: 'p1', slug: 'a-made-up-widget-release-moves-the-cost-of-cold-starts' }) },
        [`${site}/p1/translation`]: { status: 201, body: JSON.stringify({ id: 't1', postId: 'p1', language: 'vi', slug: 'ban-widget-moi-doi-chi-phi-khoi-dong-lanh', status: 'draft' }) },
        [`${site}/p1/tags`]: { status: 200, body: JSON.stringify({ tags: ['typescript'] }) },
        [`${site}/p1/report`]: { status: 200, body: JSON.stringify({ id: 'p1', passed: false }) },
    });
    assert.deepEqual(r.requests.map((q) => `${q.method} ${q.url}`), [`POST ${site}`, `POST ${site}/p1/translation`, `PUT ${site}/p1/tags`, `PUT ${site}/p1/report`, `GET ${site}/p1/report`], r.out);
    const [en, vi, , report] = r.requests.map((q) => (q.body ? JSON.parse(q.body) : null));
    assert.equal(en.language, 'en');
    assert.equal(en.content.blocks.at(-2).data.text, 'References');
    assert.deepEqual(Object.keys(vi), ['title', 'slug', 'excerpt', 'content']);
    assert.equal(vi.content.blocks.at(-2).data.text, 'Nguồn tham khảo');
    assert.deepEqual(Object.keys(report.contentSha256), ['en', 'vi']);
    assert.equal(report.passed, false);
});

const API = 'https://api.github.com';
const list = (repo) => `${API}/repos/${repo}/releases?per_page=10`;
const LISTS = ['react/react', 'nestjs/nest', 'vitest-dev/vitest', 'microsoft/playwright', 'jestjs/jest', 'cloudflare/workers-sdk', 'nodejs/node'].map(list);
const limits = (remaining, reset = '1798394400') => ({ 'content-type': 'application/json', 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': String(remaining), 'x-ratelimit-used': String(60 - remaining), 'x-ratelimit-reset': reset, 'x-ratelimit-resource': 'core' });
const releases = (tag, published = '2026-12-20T10:00:00Z') => JSON.stringify([{ html_url: `https://github.com/nestjs/nest/releases/tag/${tag}`, tag_name: tag, name: tag, draft: false, prerelease: false, published_at: published, body: 'Made-up notes.' }]);

test('the discover stage reads the seven release lists with one request each, GitHub\'s headers to its API only, and reports each answer\'s x-ratelimit headers and each host\'s count', () => {
    const work = workFolder();
    const answers = Object.fromEntries(LISTS.map((u, i) => [u, { status: 200, headers: limits(58 - i), body: i === 1 ? releases('v12.7.6') : '[]' }]));
    answers[`${API}/robots.txt`] = { status: 404, headers: limits(59), body: '{"message":"Not Found"}' };
    const r = stage(work, ['discover'], answers);
    assert.equal(r.status, 0, r.out);
    assert.deepEqual(r.urls.filter((u) => u.startsWith(API)), [`${API}/robots.txt`, ...LISTS]);
    assert.match(r.out, /^requests to api\.github\.com: 8$/m);
    assert.match(r.out, /^request https:\/\/api\.github\.com\/repos\/nestjs\/nest\/releases\?per_page=10: 200 limit=60 remaining=57 used=3 reset=1798394400 resource=core$/m);
    assert.match(r.out, /top 1: nestjs-releases 2026-12-20T10:00:00\.000Z https:\/\/github\.com\/nestjs\/nest\/releases\/tag\/v12\.7\.6/);
    const logged = readFileSync(join(work, DATE, 'requests.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(logged.find((a) => a.url === LISTS[1])['x-ratelimit-remaining'], '57');
    for (const q of r.requests) {
        const github = q.url.startsWith(API);
        assert.equal(q.headers.Accept, github ? 'application/vnd.github+json' : '*/*', q.url);
        assert.equal(q.headers['X-GitHub-Api-Version'], github ? '2026-03-10' : undefined, q.url);
        assert.equal(q.headers['User-Agent'], 'kanenguyen-writer/1.0 (+https://kanenguyen.com)');
        assert.deepEqual(Object.keys(q.headers).filter((h) => /authorization|cookie/i.test(h)), []);
    }
});

for (const [name, answer, line] of [
    ['a 410', { status: 410, body: '{"message":"Gone"}' }, /^feed nestjs-releases: 410, \d+ bytes, answered 410: no item$/m],
    ['a 404', { status: 404, body: '{"message":"Not Found"}' }, /^feed nestjs-releases: 404, \d+ bytes, answered 404: no item$/m],
    ['a redirect', { status: 301, headers: { location: `${API}/repositories/1/releases?per_page=10` } }, /^feed nestjs-releases: refused: .*repositories\/1\/releases\?per_page=10 is not an allowed feed address$/m],
    ['HTML', { status: 200, body: '<html><body>Unicorn</body></html>' }, /^feed nestjs-releases: not JSON: no item$/m],
    ['an error object', { status: 200, body: '{"message":"Not Found"}' }, /^feed nestjs-releases: not a release list: object: no item$/m],
    ['a list of something else', { status: 200, body: '[{"name":"v1","commit":{}}]' }, /^feed nestjs-releases: not a release list: item 0 is not a release: no item$/m],
]) {
    test(`the discover stage goes on past ${name} from the API, with no item and a note`, () => {
        const r = stage(workFolder(), ['discover'], { [LISTS[1]]: answer, [LISTS[2]]: { status: 200, body: '[]' } });
        assert.equal(r.status, 0, r.out);
        assert.match(r.out, line);
        assert.deepEqual(r.urls.filter((u) => u.startsWith(API)), [`${API}/robots.txt`, ...LISTS], r.out);
        assert.doesNotMatch(r.out, /top 1: nestjs/);
    });
}

for (const [name, answer] of [
    ['a 403 at the rate limit', { status: 403, headers: limits(0, String(Math.floor(Date.now() / 1000) + 3600)), body: '{"message":"API rate limit exceeded"}' }],
    ['a 429 with retry-after', { status: 429, headers: { 'retry-after': '600' }, body: '{"message":"secondary rate limit"}' }],
]) {
    test(`after ${name}, the API is asked nothing more: not in the run, and not by a later run before GitHub's time`, () => {
        const work = workFolder();
        const r = stage(work, ['discover'], { [LISTS[0]]: answer });
        assert.equal(r.status, 0, r.out);
        assert.deepEqual(r.urls.filter((u) => u.startsWith(API)), [`${API}/robots.txt`, LISTS[0]]);
        assert.match(r.out, /feed nestjs-releases: refused: api\.github\.com refused an earlier request in this run/);
        assert.match(r.out, /^requests to api\.github\.com: 2$/m);
        assert.ok(JSON.parse(readFileSync(join(work, 'wait.json'), 'utf8'))['api.github.com'] > Date.now() + 500_000);
        writeFileSync(join(work, DATE, 'refused.json'), '[]');
        writeFileSync(join(work, 'net-discover.log'), '');
        const later = stage(work, ['discover'], {});
        assert.deepEqual(later.urls.filter((u) => u.startsWith(API)), [], later.out);
        assert.match(later.out, /feed react-releases: refused: api\.github\.com asked for no request before/);
    });
}
