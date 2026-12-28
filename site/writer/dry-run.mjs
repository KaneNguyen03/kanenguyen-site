import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { NOT_BUILT, runChecks } from './lib/checks.mjs';
import { checker } from './lib/model.mjs';
import { discover, keepDocument } from './lib/discover.mjs';
import { fetchUrl, matchEntry, newRun } from './lib/fetch.mjs';
import { coverSha256, localSite } from './lib/site.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const read = (file) => readFileSync(join(here, file));
const config = JSON.parse(read('config.json'));
const entries = JSON.parse(read('allowlist.json')).entries;
const { positionals, values: opt } = parseArgs({
    allowPositionals: true,
    options: { date: { type: 'string' }, work: { type: 'string' }, url: { type: 'string', multiple: true, default: [] }, site: { type: 'string' }, 'key-file': { type: 'string' }, 'checker-key-file': { type: 'string' } },
});
const stage = positionals[0];
const dayStart = Date.parse(`${opt.date}T00:00:00Z`);
if (!['discover', 'fetch', 'check', 'draft'].includes(stage) || !opt.work || !/^\d{4}-\d{2}-\d{2}$/.test(opt.date ?? '') || new Date(dayStart).toISOString().slice(0, 10) !== opt.date || dayStart > Date.now()) {
    console.error('usage: node site/writer/dry-run.mjs <discover|fetch|check|draft> --date YYYY-MM-DD (today or earlier) --work <folder> [--url <address>]... [--checker-key-file <file>] [--site http://127.0.0.1:<port>/ --key-file <file>]');
    process.exit(2);
}
const runId = opt.date;
const dir = join(opt.work, runId);
for (const sub of ['feeds', 'sources']) mkdirSync(join(dir, sub), { recursive: true });
const load = (file, fallback) => (existsSync(join(dir, file)) ? JSON.parse(readFileSync(join(dir, file), 'utf8')) : fallback);
const save = (file, value) => writeFileSync(join(dir, file), `${JSON.stringify(value, null, 2)}\n`);
const safe = (s) => String(s).replace(/[^\x20-\x7e]/g, (c) => `\\u{${c.codePointAt(0).toString(16)}}`);
const run = newRun(entries, config);
for (const host of load('refused.json', [])) run.refusedHosts.add(host);
const waitFile = join(opt.work, 'wait.json');
run.waitUntil = existsSync(waitFile) ? JSON.parse(readFileSync(waitFile, 'utf8')) : {};
const keep = () => {
    save('robots.json', { ...load('robots.json', {}), ...run.robots });
    save('refused.json', [...run.refusedHosts]);
    writeFileSync(waitFile, `${JSON.stringify(run.waitUntil, null, 2)}\n`);
    appendFileSync(join(dir, 'requests.jsonl'), run.answers.map((a) => `${JSON.stringify({ stage, ...a })}\n`).join(''));
    const hosts = {};
    for (const a of run.answers) {
        const host = new URL(a.url).hostname;
        hosts[host] = (hosts[host] ?? 0) + 1;
        const limits = Object.entries(a).filter(([k]) => k.startsWith('x-ratelimit-') || k === 'retry-after').map(([k, v]) => `${k.replace('x-ratelimit-', '')}=${safe(v)}`);
        console.log(`request ${safe(a.url)}: ${a.error ? `no answer: ${safe(a.error)}` : a.status}${limits.length ? ` ${limits.join(' ')}` : ''}`);
    }
    for (const [host, n] of Object.entries(hosts)) console.log(`requests to ${host}: ${n}`);
};
const seenFile = join(opt.work, 'seen.jsonl');
const seen = existsSync(seenFile) ? readFileSync(seenFile, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)).filter((s) => s.date !== runId) : [];

async function discoverStage() {
    const feeds = [];
    const feedsRead = [];
    for (const entry of entries.filter((e) => e.enabled)) {
        try {
            const answer = await fetchUrl(entry.feed, 'feed', run);
            writeFileSync(join(dir, 'feeds', `${entry.id}.${entry.format ? 'json' : 'xml'}`), answer.body);
            feedsRead.push({ entry: entry.id, url: entry.feed, status: answer.status, bytes: answer.body.length, ...(answer.status === 200 ? {} : { note: `answered ${answer.status}: no item` }) });
            if (answer.status === 200) feeds.push({ entry, xml: answer.body.toString('utf8') });
        } catch (error) {
            feedsRead.push({ entry: entry.id, url: entry.feed, refused: error.message });
        }
    }
    const end = Math.min(Date.now(), dayStart + 86_400_000);
    const found = discover(feeds, { entries, end, hours: config.window_hours, seen: new Set(seen.map((s) => s.url)), lastArea: seen.at(-1)?.area, top: config.top_candidates });
    save('candidates.json', { run_id: runId, feeds: feedsRead, ...found });
    keep();
    for (const f of feedsRead) console.log(`feed ${f.entry}: ${f.refused ? `refused: ${safe(f.refused)}` : `${f.status}, ${f.bytes} bytes${f.note ? `, ${f.note}` : ''}`}`);
    for (const n of found.notes) console.log(`feed ${n.entry}: ${safe(n.note)}: no item`);
    console.log(`window ${found.window.start} to ${found.window.end}: ${found.items.length} new items, ${found.skipped.length} skipped`);
    for (const s of found.skipped) console.log(`  skipped ${safe(s.url)}: ${safe(s.why)}`);
    for (const [i, c] of found.top.entries()) console.log(`  top ${i + 1}: ${c.entry} ${c.published} ${safe(c.url)}`);
    if (!found.items.length) console.log('no new item in the window: no_new_source');
}

async function fetchStage() {
    const manifest = load('manifest.json', { run_id: runId, documents: [], refused: [] });
    const urls = [...(opt.url.length ? [] : (load('candidates.json', { top: [] }).top ?? []).map((c) => c.url)), ...opt.url];
    for (const url of urls) {
        if (manifest.documents.some((d) => d.url === url || d.final_url === url)) continue;
        if (manifest.documents.length + manifest.refused.length >= config.max_documents) {
            console.log(`not fetched, the run's ${config.max_documents} documents are used: ${safe(url)}`);
            continue;
        }
        const n = manifest.documents.length + manifest.refused.length + 1;
        try {
            const answer = await fetchUrl(url, 'document', run);
            const row = keepDocument(dir, n, answer, entries);
            const type = row.content_type;
            manifest.documents.push(row);
            console.log(`document ${n}: ${answer.status}, ${row.bytes} bytes, ${safe(type)}, screen ${row.screen}: ${safe(answer.final_url)}${answer.redirects.length ? ` (from ${safe(url)})` : ''}`);
        } catch (error) {
            manifest.refused.push({ n, url, reason: error.message });
            console.log(`document ${n} refused: ${safe(error.message)}`);
        }
    }
    save('manifest.json', manifest);
    keep();
    for (const [host, r] of Object.entries(run.robots)) console.log(`robots ${host}: ${r.status}${r.error ? ` ${safe(r.error)}` : ''}`);
}

function history() {
    const dates = [...new Set(seen.map((s) => s.date))].filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date < runId);
    return dates.map((date) => {
        const primaries = seen.filter((s) => s.date === date).map((s) => s.url);
        try {
            return { date, primaries, candidate: JSON.parse(readFileSync(join(opt.work, date, 'candidate.json'), 'utf8')) };
        } catch (error) {
            return { date, primaries, problem: error.message };
        }
    });
}

async function checkStage() {
    const manifest = load('manifest.json', { run_id: runId, documents: [], refused: [] });
    const published = Object.fromEntries((load('candidates.json', { items: [] }).items ?? []).map((item) => [item.url, item.published]));
    const ask = opt['checker-key-file'] ? checker(opt['checker-key-file'], config.checker) : null;
    const log = (call) => appendFileSync(join(dir, 'checker-calls.jsonl'), `${JSON.stringify(call)}\n`);
    const ctx = { config, entries, run_id: runId, dir, manifest, robots: load('robots.json', {}), published, history: history(), ask, log };
    const result = await runChecks(readFileSync(join(dir, 'candidate.json')), ctx);
    const hash = (...files) => createHash('sha256').update(Buffer.concat(files.map(read))).digest('hex');
    const report = {
        run_id: runId,
        dry_run: true,
        built_checks_pass: result.checks.every((c) => c.status === 'pass'),
        passed: false,
        checks: result.checks,
        not_built: NOT_BUILT,
        checks_sha256: hash('lib/checks.mjs', 'lib/content.mjs', 'lib/claims.mjs', 'lib/model.mjs', 'lib/fetch.mjs', 'lib/text.mjs'),
        config_sha256: hash('config.json', 'allowlist.json'),
    };
    save('report.json', report);
    if (result.candidate) {
        save('content.json', result.content);
        const area = matchEntry(result.candidate.primary_source_url, entries).entry?.area ?? null;
        appendFileSync(seenFile, `${JSON.stringify({ date: runId, url: result.candidate.primary_source_url, area })}\n`);
    }
    for (const c of report.checks) console.log(`${c.id} ${c.status}${c.failures.length ? `\n  ${c.failures.map(safe).join('\n  ')}` : ''}`);
    const calls = result.checks.find((c) => c.id === 'C06b')?.measured;
    for (const call of [...(calls?.calls ?? []), ...(calls?.vi?.calls ?? [])]) console.log(`checker ${call.language} attempt ${call.attempt}: ${call.http_status ?? 'no answer'} ${call.stop_reason ?? ''} ${JSON.stringify(call.usage)} USD ${call.usd?.toFixed(6) ?? '0'} (${safe(call.outcome ?? '')})`);
    console.log(`the checks of 10a and 10b ${report.built_checks_pass ? 'pass' : 'do not pass'}; passed: false, since C03, C08 and C10 are not built`);
}

async function draftStage() {
    const report = load('report.json', null);
    if (report?.checks[0].status !== 'pass') throw new Error('nothing is sent: C00 did not pass');
    const candidate = JSON.parse(readFileSync(join(dir, 'candidate.json'), 'utf8'));
    const { translation } = candidate;
    const content = load('content.json', null);
    const site = localSite(opt.site ?? '', readFileSync(opt['key-file'] ?? '', 'utf8').trim());
    const calls = [await site.createDraft({ title: candidate.title, slug: candidate.slug, excerpt: candidate.excerpt, language: candidate.language, content: content.en })];
    if (calls[0].status === 201) {
        const { id, slug } = calls[0].answer;
        calls.push(await site.translate(id, { title: translation.title, slug: translation.slug, excerpt: translation.excerpt, content: content.vi }));
        const viSlug = calls[1].status === 201 ? calls[1].answer.slug : null;
        calls.push(await site.putTags(id, candidate.tags));
        const tags = calls[2].status === 200 ? calls[2].answer.tags : [];
        const cover = (language, v) => coverSha256(id, language, { ...v, title: v.title.trim(), excerpt: v.excerpt.trim(), seoMeta: null }, tags);
        const sha = { en: cover('en', { slug, title: candidate.title, excerpt: candidate.excerpt, content: content.en }) };
        if (viSlug) sha.vi = cover('vi', { slug: viSlug, title: translation.title, excerpt: translation.excerpt, content: content.vi });
        calls.push(await site.putReport(id, { passed: false, contentSha256: sha, report }));
        calls.push(await site.getReport(id));
    }
    save('site.json', calls);
    for (const c of calls) {
        const a = c.answer && typeof c.answer === 'object' ? { ...c.answer, ...(c.answer.report ? { report: '(the report above)' } : {}) } : c.answer;
        console.log(`${c.method} ${c.path} -> ${c.status} ${safe(JSON.stringify(a))}`);
    }
}

const stages = { discover: discoverStage, fetch: fetchStage, check: checkStage, draft: draftStage };
try {
    await stages[stage]();
} catch (error) {
    console.error(`${stage} stopped: ${safe(error.message)}`);
    process.exit(1);
}
