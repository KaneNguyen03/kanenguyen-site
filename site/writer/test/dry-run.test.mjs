import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { goodCandidate } from './fixtures.mjs';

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
    assert.deepEqual([...new Set(c01.failures)], [`C01 robots: ${disallowed} is disallowed`]);
});
