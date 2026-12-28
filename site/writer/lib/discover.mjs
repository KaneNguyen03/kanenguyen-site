import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { matchEntry } from './fetch.mjs';
import { extract, htmlToText, pageTitle, parseFeed, parseReleases, screen } from './text.mjs';

/**
 * Items of the window [end - hours, end], each news, on the allow-list, past the screen and not used by an earlier run,
 * ranked by area rotation (an area other than the last run's first), then newest first.
 */
export function discover(feeds, { entries, end, hours, seen, lastArea, top }) {
    const start = end - hours * 3_600_000;
    const found = new Map();
    const skipped = [];
    const notes = [];
    for (const { entry: from, xml } of feeds) {
        const read = from?.format === 'github-releases' ? parseReleases(xml) : { items: parseFeed(xml) };
        if (read.note) notes.push({ entry: from.id, note: read.note });
        for (const item of read.items) {
            const at = Date.parse(item.date);
            if (!(at >= start && at <= end)) continue;
            if (item.notNews) {
                skipped.push({ url: item.url, why: `not news: ${item.notNews}` });
                continue;
            }
            const { entry, problem } = matchEntry(item.url, entries);
            const hit = screen(`${item.title}\n${htmlToText(item.summary, true)}`);
            if (problem) skipped.push({ url: item.url, why: problem });
            else if (hit) skipped.push({ url: item.url, why: `screen: ${hit.found} at offset ${hit.offset}` });
            else if (!seen.has(item.url) && !found.has(item.url)) {
                found.set(item.url, { entry: entry.id, area: entry.area, url: item.url, title: item.title, published: new Date(at).toISOString() });
            }
        }
    }
    const items = [...found.values()].sort((a, b) => (a.area === lastArea) - (b.area === lastArea) || b.published.localeCompare(a.published));
    return { window: { start: new Date(start).toISOString(), end: new Date(end).toISOString() }, items, top: items.slice(0, top), skipped, notes };
}

/**
 * Stores a fetched document as `sources/<n>.raw` and returns its manifest row. Only a 200 whose title and extracted
 * text the screen passes also gets `sources/<n>.txt`, the only file the writing agent reads, with its allow-listed links.
 */
export function keepDocument(dir, n, answer, entries) {
    const file = `sources/${n}.raw`;
    writeFileSync(join(dir, file), answer.body);
    const type = answer.headers['content-type'] ?? '';
    const raw = answer.body.toString('utf8');
    const text = extract(raw, type);
    const title = pageTitle(raw);
    const hit = answer.status === 200 ? screen(`${pageTitle(raw, true)}\n${extract(raw, type, true)}`) : null;
    const row = {
        n, url: answer.url, final_url: answer.final_url, redirects: answer.redirects, status: answer.status, content_type: type, bytes: answer.body.length,
        sha256: createHash('sha256').update(answer.body).digest('hex'), file, address: answer.address, fetched_at: new Date().toISOString(),
        screen: hit ? `tripped at offset ${hit.offset} (${hit.found})` : answer.status === 200 ? 'pass' : 'not read',
    };
    if (row.screen !== 'pass') return row;
    const entry = matchEntry(answer.final_url, entries).entry;
    const links = [...raw.matchAll(/\bhref\s*=\s*["']([^"'#]+)/gi)].map(([, h]) => URL.parse(h.replaceAll('&amp;', '&'), answer.final_url)?.href);
    Object.assign(row, { title, entry: entry.id, text: `sources/${n}.txt`, links: [...new Set(links)].filter((h) => h && h !== answer.final_url && matchEntry(h, entries).entry).slice(0, 30) });
    const head = [`source: ${n}`, `url: ${answer.final_url}`, `title: ${title}`, `publisher: ${entry.publisher}`, `licence: ${entry.licence_class} (${entry.licence_name})`, `fetched: ${row.fetched_at}`];
    writeFileSync(join(dir, row.text), `---\n${head.join('\n')}\n---\n${text}\n`);
    return row;
}
