import { matchEntry } from './fetch.mjs';
import { decode, extract, N, pageTitle, untag, words } from './text.mjs';

const B = '(?<![\\p{L}\\p{N}])';
const E = '(?![\\p{L}\\p{N}])';
const MONTH = '(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\\.?';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAY = '(\\d{1,2})(?:st|nd|rd|th)?';
const YEAR = '(\\d{4})';
const month = (s) => (/^\d/.test(s) ? Number(s) : MONTHS.indexOf(s.toLowerCase().slice(0, 3)) + 1);
const pad = (n) => String(n).padStart(2, '0');
const date = (pattern, order, only) => ({ re: new RegExp(`${B}${pattern}${E}`, 'giu'), order, only });
const DATES = [
    date(`${YEAR}-(\\d{1,2})-(\\d{1,2})`, 'ymd'),
    date(`${MONTH} ${DAY},? ${YEAR}`, 'mdy'),
    date(`${DAY} ${MONTH},? ${YEAR}`, 'dmy'),
    date(`(?:ngày )?${DAY} tháng (\\d{1,2}),? (?:năm )?${YEAR}`, 'dmy'),
    date(`(\\d{1,2})/(\\d{1,2})/${YEAR}`, 'dmy', 'slash'),
    date(`${MONTH},? ${YEAR}`, 'my'),
    date(`tháng (\\d{1,2})(?:,? năm |/)${YEAR}`, 'my'),
    date(`${MONTH} ${DAY}`, 'md'),
    date(`${DAY} ${MONTH}`, 'dm'),
    date(`(?:ngày )?${DAY} tháng (\\d{1,2})`, 'dm'),
    date('tháng (\\d{1,2})', 'm'),
    date('(january|february|march|april|may|june|july|august|september|october|november|december)', 'm', 'source'),
];
const REFS = [
    [new RegExp(`${B}cve-\\d{4}-\\d{4,}${E}`, 'giu'), (m) => m[0].toLowerCase()],
    [new RegExp(`${B}rfc ?(\\d{1,5})${E}`, 'giu'), (m) => `rfc${m[1]}`],
    [new RegExp(`(?<![\\p{L}\\p{N}&#])#(\\d+)${E}`, 'gu'), (m) => `#${m[1]}`],
];
const UNITS = {
    ms: ['ms', 'msec', 'msecs', 'millisecond', 'milliseconds', 'mili giây'],
    'µs': ['µs', 'us', 'microsecond', 'microseconds', 'micro giây'],
    ns: ['ns', 'nanosecond', 'nanoseconds', 'nano giây'],
    s: ['s', 'sec', 'secs', 'second', 'seconds', 'giây'],
    min: ['min', 'mins', 'minute', 'minutes', 'phút'],
    h: ['h', 'hr', 'hrs', 'hour', 'hours', 'giờ'],
    day: ['day', 'days', 'ngày'],
    week: ['week', 'weeks', 'tuần'],
    month: ['month', 'months', 'tháng'],
    year: ['year', 'years', 'năm'],
    '%': ['%', 'percent', 'per cent', 'phần trăm'],
    byte: ['b', 'byte', 'bytes'],
    kb: ['kb', 'kilobyte', 'kilobytes'],
    mb: ['mb', 'megabyte', 'megabytes'],
    gb: ['gb', 'gigabyte', 'gigabytes'],
    tb: ['tb', 'terabyte', 'terabytes'],
    kib: ['kib'],
    mib: ['mib'],
    gib: ['gib'],
    x: ['x', '×', 'lần'],
    px: ['px'],
    em: ['em'],
    rem: ['rem'],
    fps: ['fps'],
    hz: ['hz'],
    khz: ['khz'],
    mhz: ['mhz'],
    ghz: ['ghz'],
    thousand: ['k', 'thousand', 'thousands', 'nghìn', 'ngàn'],
    million: ['million', 'millions', 'triệu'],
    billion: ['billion', 'billions', 'tỷ', 'tỉ'],
};
const UNIT_OF = new Map(Object.entries(UNITS).flatMap(([unit, spellings]) => spellings.map((spelling) => [spelling.normalize('NFKC'), unit])));
const UNIT = [...UNIT_OF.keys()].sort((a, b) => b.length - a.length).map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll(' ', '\\s+')).join('|');
const NUMBER = {
    en: new RegExp(`${B}(v?)(\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?(?!\\d)|\\d+(?:\\.\\d+)*)(?:\\s?(${UNIT})(?!\\s*\\d))?${E}`, 'giu'),
    vi: new RegExp(`${B}(v?)(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?(?!\\d|\\.\\d)|\\d+(?:,\\d+)?(?:\\.\\d+)*)(?:\\s?(${UNIT})(?!\\s*\\d))?${E}`, 'giu'),
};
const WORD = /[\p{L}\p{N}]+(?:[._+-][\p{L}\p{N}]+)*/gu;
const blankEach = (s, re, f) => s.replace(re, (...args) => (f(Object.assign(args.slice(0, -2), { index: args.at(-2) })), ' '.repeat(args[0].length)));

function canonical(raw, language) {
    if (language === 'vi') return /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(raw) ? raw.replaceAll('.', '').replace(',', '.') : raw.replace(',', '.');
    return /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(raw) ? raw.replaceAll(',', '') : raw;
}

function dateKeys(m, order, all) {
    const group = (c) => (order.includes(c) ? m[order.indexOf(c) + 1] : undefined);
    const parts = { y: group('y'), m: group('m'), d: group('d') };
    const mo = month(parts.m);
    const d = parts.d === undefined ? null : Number(parts.d);
    if (!(mo >= 1 && mo <= 12) || (d !== null && !(d >= 1 && d <= 31))) return null;
    const keys = [];
    if (parts.y && d) keys.push(`d:${parts.y}-${pad(mo)}-${pad(d)}`);
    if (parts.y && (all || !d)) keys.push(`d:${parts.y}-${pad(mo)}`);
    if (d && (all || !parts.y)) keys.push(`d:--${pad(mo)}-${pad(d)}`);
    if (all || (!d && !parts.y)) keys.push(`d:--${pad(mo)}`);
    if (all && parts.y) keys.push(`n:${parts.y}`);
    return keys;
}

/**
 * The hard tokens of a text, as keys: dates (`d:`; one written d/m/yyyy is read day first in a Vietnamese post, and
 * either way round in an English post and in a source, as `d:2026-01-02 or 2026-02-01`), numbers and versions (`n:`,
 * with the unit of UNITS that follows, as `n:12 min`), CVE, RFC and issue references (`r:`), words with a digit or a
 * capital letter that does not start the text (`w:`). In `source` mode every number counts, a number with a unit also gives the number alone, a date also
 * gives its month, its day and month, its year and month and its year as a number, and a month's name alone gives its
 * month.
 */
export function tokenize(text, language = 'en', { source = false } = {}) {
    let s = text.normalize('NFKC');
    const tokens = [];
    const add = (key, m) => tokens.push({ key, start: m.index, end: m.index + m[0].length });
    for (const { re, order, only } of DATES) {
        if (only === 'source' && !source) continue;
        s = s.replace(re, (...args) => {
            const m = Object.assign(args.slice(0, -2), { index: args.at(-2) });
            const orders = only === 'slash' && (source || language !== 'vi') ? ['dmy', 'mdy'] : [order];
            const each = orders.map((o) => dateKeys(m, o, source)).filter(Boolean);
            if (!each.length) return m[0];
            const keys = source ? [...new Set(each.flat())] : [`d:${[...new Set(each.map((k) => k[0].slice(2)))].sort().join(' or ')}`];
            for (const key of keys) add(key, m);
            return ' '.repeat(m[0].length);
        });
    }
    for (const [re, key] of REFS) s = blankEach(s, re, (m) => add(`r:${key(m)}`, m));
    s = blankEach(s, NUMBER[language] ?? NUMBER.en, (m) => {
        const value = canonical(m[2], language);
        const unit = m[3] && UNIT_OF.get(m[3].toLowerCase().replace(/\s+/g, ' '));
        if (source || m[1] || m[3] || value.includes('.') || value.replace(/\D/g, '').length >= 2) {
            if (source || !unit) add(`n:${value}`, m);
            if (unit) add(`n:${value} ${unit}`, m);
        }
    });
    if (!source) {
        const first = text.normalize('NFKC').match(WORD)?.[0] ? text.normalize('NFKC').search(WORD) : -1;
        for (const m of s.matchAll(WORD)) {
            const w = m[0];
            if ([...w].length < 2) continue;
            const capital = /\p{Lu}/u.test(w.slice(1)) || (/^\p{Lu}/u.test(w) && m.index !== first);
            if (/\p{N}/u.test(w) || capital) add(`w:${w.toLowerCase()}`, m);
        }
    }
    return tokens;
}

/** What a text can ground: its token keys (source mode), and every word and word part of N(text). */
export function indexOf(T) {
    const keys = new Set(tokenize(T, 'en', { source: true }).map((t) => t.key));
    const all = new Set();
    for (const [w] of T.matchAll(WORD)) {
        all.add(w);
        for (const part of w.split(/[._+-]/)) all.add(part);
    }
    return { T, keys, words: all };
}

const hasSpan = (T, code) => {
    for (let at = T.indexOf(code); at >= 0; at = T.indexOf(code, at + 1)) {
        if (!/[\p{L}\p{N}_]/u.test(T[at - 1] ?? ' ') && !/[\p{L}\p{N}_]/u.test(T[at + code.length] ?? ' ')) return true;
    }
    return false;
};

const inside = (T, i) => {
    const [a, b, c, d] = [T[i - 2] ?? ' ', T[i - 1] ?? ' ', T[i] ?? ' ', T[i + 1] ?? ' '];
    return (/[\p{L}\p{N}_]/u.test(b) && /[\p{L}\p{N}_]/u.test(c)) || (/\d/.test(b) && /[.,]/.test(c) && /\d/.test(d)) || (/\d/.test(a) && /[.,]/.test(b) && /\d/.test(c));
};

/** Whether `quote` is a run of T that begins and ends on a word boundary, never inside a word or a number. */
export function holds(T, quote) {
    for (let at = T.indexOf(quote); at >= 0; at = T.indexOf(quote, at + 1)) if (!inside(T, at) && !inside(T, at + quote.length)) return true;
    return false;
}

export function grounded(key, index) {
    if (key.startsWith('w:')) return index.words.has(key.slice(2));
    if (key.startsWith('c:')) return hasSpan(index.T, key.slice(2));
    if (key.startsWith('d:')) return key.slice(2).split(' or ').some((day) => index.keys.has(`d:${day}`));
    return index.keys.has(key);
}

/** The hard-token keys of a sentence: its tokens and its code spans. */
export const sentenceTokens = (sentence, language) => [
    ...new Set([...tokenize(sentence.text, language).map((t) => t.key), ...sentence.codes.map((c) => `c:${N(c)}`).filter((k) => k.length > 2)]),
];

const ABBREVIATIONS = /(?:^|\s)(?:e\.g|i\.e|etc|vs|cf|v\.v|no|fig|approx|mr|mrs|dr)\.$/i;

function split(text) {
    const out = [];
    for (const piece of text.split(/(?<=[.!?]["'”’)\]]*)\s+(?=["'“‘(]?[\p{Lu}\p{N}])/u)) {
        if (out.length && ABBREVIATIONS.test(out.at(-1))) out[out.length - 1] += ` ${piece}`;
        else out.push(piece);
    }
    return out.map((s) => s.trim()).filter(Boolean);
}


function stripInline(html) {
    const codes = [];
    const close = html.lastIndexOf('</code>');
    const cut = close < 0 ? 0 : close + 7;
    const text = html.slice(0, cut).replace(/<code>([\s\S]*?)<\/code>/g, (_, code) => `\u0002${codes.push(decode(untag(code)).trim()) - 1}\u0003`) + html.slice(cut);
    return { text: decode(untag(text)).replace(/\s+/g, ' ').trim(), codes };
}

const PROSE = { paragraph: [['text', '']], header: [['text', '']], warning: [['title', '.t'], ['message', '.m']] };

/**
 * The study's sentences of a post: its title, its excerpt, its prose, each quote's caption, and each reference's title
 * and note less the licence name of the cited source's entry, split by code, each with an id and its code spans; the
 * caption's, title's and note's are `added`, since the study's share and section counts leave them out.
 */
export function sentencesOf(post, sources = []) {
    const out = [];
    const field = (id, html, block, added = false) => {
        const { text, codes } = stripInline(html);
        for (const [k, s] of split(text).entries()) {
            const used = [...s.matchAll(/\u0002(\d+)\u0003/g)].map((m) => codes[Number(m[1])]);
            out.push({ id: `${id}.s${k + 1}`, block, text: s.replace(/\u0002(\d+)\u0003/g, (_, i) => codes[Number(i)]), codes: used, added });
        }
    };
    field('title', post.title, -1);
    field('excerpt', post.excerpt, -1);
    for (const [i, b] of post.blocks.entries()) {
        for (const [key, suffix] of PROSE[b.type] ?? []) field(`b${i}${suffix}`, b.data[key], i);
        if (b.type === 'list') {
            const items = (list, path) => list.forEach((item, j) => (field(`b${i}.i${path}${j}`, item.content, i), items(item.items ?? [], `${path}${j}.`)));
            items(b.data.items, '');
        }
        if (b.type === 'table') b.data.content.forEach((row, r) => row.forEach((cell, c) => field(`b${i}.r${r}c${c}`, cell, i)));
        if (b.type === 'quote' && b.data.caption) field(`b${i}.c`, b.data.caption, i, true);
        if (b.type !== 'references') continue;
        for (const [j, item] of b.data.items.entries()) {
            field(`b${i}.r${j}.t`, item.title, i, true);
            const licence = [...sources.values()].find((s) => s.url === item.url)?.entry.licence_name;
            const name = licence ? new RegExp(licence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'giu') : null;
            if (item.note) field(`b${i}.r${j}.n`, name ? item.note.replace(name, ' ') : item.note, i, true);
        }
    }
    return out;
}

/** A stored copy as the second model reads it: its title, publisher and publication date, then its extracted text. T(source) is N of it. */
export function sourceDocument(raw, type, { publisher = '', published = '' } = {}) {
    const day = published ? new Date(published) : null;
    const long = day && !Number.isNaN(day.getTime()) ? `${day.toISOString().slice(0, 10)} ${day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}` : '';
    return `${pageTitle(raw)}\n${publisher}\n${long}\n${extract(raw, type)}`;
}

const quotable = (text) => N(text).replace(/[«»]/g, '"');
const inlineQuotes = (text, min) => [...quotable(text).matchAll(/"([^"]*)"/g)].map((m) => m[1]).filter((q) => words(q).length >= min);

/** The text of every prose field of a post: paragraphs, headers, list items, table cells, warnings. */
export function proseFields(post) {
    return post.blocks.flatMap((b) => {
        if (b.type === 'paragraph' || b.type === 'header') return [b.data.text];
        if (b.type === 'warning') return [b.data.title, b.data.message];
        if (b.type === 'table') return b.data.content.flat();
        if (b.type !== 'list') return [];
        const all = (list) => list.flatMap((item) => [item.content, ...all(item.items ?? [])]);
        return all(b.data.items);
    }).map((html) => {
        const { text, codes } = stripInline(html);
        return text.replace(/\u0002(\d+)\u0003/g, (_, i) => codes[Number(i)]);
    });
}

/** C04: quotations verbatim, from one cited source each, within their licence class's caps and the post's and the source's shares. */
export function c04(post, sources, config) {
    const q = config.quotes;
    const failures = [];
    const found = [];
    const fieldTexts = proseFields(post);
    for (const b of post.blocks.filter((x) => x.type === 'quote')) {
        const links = [...(b.data.caption ?? '').matchAll(/<a href="([^"]*)">/g)].map((m) => m[1].replaceAll('&amp;', '&'));
        const source = links.length === 1 ? sources.get(links[0]) : null;
        if (!source) failures.push(`quote: ${b.id} caption links ${links.length === 1 ? `${links[0]}, not a source fetched in this run` : `${links.length} sources (allowed exactly one)`}`);
        else if (!holds(source.index.T, N(b.data.text))) failures.push(`quote: ${b.id} not found verbatim in ${source.id}`);
        else found.push({ source, text: b.data.text });
    }
    for (const text of fieldTexts) {
        for (const quote of inlineQuotes(text, q.inline_words)) {
            const source = [...sources.values()].find((s) => holds(s.index.T, N(quote)));
            if (!source) failures.push(`quote: "${quote.slice(0, 60)}" not found verbatim in any cited source`);
            else found.push({ source, text: quote });
        }
    }
    const postWords = fieldTexts.reduce((n, text) => n + words(text).length, 0) + post.blocks.filter((b) => b.type === 'quote').reduce((n, b) => n + words(b.data.text).length, 0);
    const perSource = new Map();
    for (const { source, text } of found) {
        const n = words(text).length;
        const [single] = q.caps[source.entry.licence_class] ?? [0, 0];
        if (n > single) failures.push(`cap: ${n} words in one quotation from ${source.id} (class ${source.entry.licence_class}, cap ${single})`);
        perSource.set(source, (perSource.get(source) ?? 0) + n);
    }
    const measured = { quotations: found.length, quoted_words: 0, post_words: postWords, sources: {} };
    for (const [source, n] of perSource) {
        const [, total] = q.caps[source.entry.licence_class] ?? [0, 0];
        const share = n / Math.max(1, source.words);
        measured.quoted_words += n;
        measured.sources[source.id] = { words: n, source_share: Math.round(share * 10_000) / 10_000 };
        if (n > total) failures.push(`cap: ${n} words from ${source.id} (class ${source.entry.licence_class}, cap ${total})`);
        if (share > q.source_share) failures.push(`share: quotations are ${(share * 100).toFixed(1)}% of ${source.id} (max ${q.source_share * 100}%)`);
        const note = post.blocks.find((b) => b.type === 'references')?.data.items.find((item) => item.url === source.url)?.note ?? '';
        if (source.entry.licence_class === 'open' && !N(note).includes(N(source.entry.licence_name))) failures.push(`licence note missing for ${source.id}`);
    }
    const share = measured.quoted_words / Math.max(1, postWords);
    measured.post_share = Math.round(share * 10_000) / 10_000;
    if (share > q.post_share) failures.push(`share: quotations are ${(share * 100).toFixed(1)}% of the post (max ${q.post_share * 100}%)`);
    return { failures, measured };
}

function hasher(vocabulary) {
    const id = (w) => vocabulary.get(w) ?? (vocabulary.set(w, vocabulary.size + 1), vocabulary.size);
    const prefix = (ids) => {
        const a = new Uint32Array(ids.length + 1);
        const b = new Uint32Array(ids.length + 1);
        for (let i = 0; i < ids.length; i++) {
            a[i + 1] = (Math.imul(a[i], 0x9e3779b1) + ids[i]) >>> 0;
            b[i + 1] = (Math.imul(b[i], 0x85ebca6b) + ids[i] * 7 + 3) >>> 0;
        }
        return { a, b };
    };
    const power = (base, n) => {
        let p = 1;
        for (let i = 0; i < n; i++) p = Math.imul(p, base) >>> 0;
        return p;
    };
    const key = (h, i, n, pa, pb) => ((h.a[i + n] - Math.imul(h.a[i], pa)) >>> 0) * 0x200000 + (((h.b[i + n] - Math.imul(h.b[i], pb)) >>> 0) >>> 11);
    return { id, prefix, power, key };
}

function compare(segments, sourceWords, n, hash) {
    const src = sourceWords.map(hash.id);
    const hs = hash.prefix(src);
    const segs = segments.map((ws) => ({ ws, ids: ws.map(hash.id) })).map((s) => ({ ...s, h: hash.prefix(s.ids) }));
    const runAt = (len) => {
        const pa = hash.power(0x9e3779b1, len);
        const pb = hash.power(0x85ebca6b, len);
        const wanted = new Map();
        for (const [k, s] of segs.entries()) {
            for (let i = 0; i + len <= s.ids.length; i++) {
                const h = hash.key(s.h, i, len, pa, pb);
                if (wanted.has(h)) wanted.get(h).push([k, i]);
                else wanted.set(h, [[k, i]]);
            }
        }
        const hits = new Set();
        for (let j = 0; j + len <= src.length; j++) for (const [k, i] of wanted.get(hash.key(hs, j, len, pa, pb)) ?? []) hits.add(`${k}:${i}`);
        return hits;
    };
    const grams = runAt(n);
    let low = 0;
    let high = Math.max(0, ...segs.map((s) => Math.min(s.ids.length, src.length)));
    let first = null;
    while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        const hits = runAt(mid);
        if (hits.size) {
            low = mid;
            const [k, i] = [...hits][0].split(':').map(Number);
            first = segs[k].ws.slice(i, i + 6).join(' ');
        } else high = mid - 1;
    }
    return { grams, longest: low, first };
}


/** C05: the English prose's word n-grams and identical runs against each cited source, and copied code lines. */
export function c05(post, sources, config) {
    const o = config.overlap;
    const failures = [];
    const cut = (text) => quotable(text).replace(/"([^"]*)"/g, (all, q) => (words(q).length >= config.quotes.inline_words ? '\u0000' : all)).split('\u0000');
    const segments = proseFields(post).flatMap((text) => cut(text).map(words)).filter((ws) => ws.length);
    const distinct = new Set(segments.flatMap((ws) => ws.slice(0, Math.max(0, ws.length - o.ngram + 1)).map((_, i) => ws.slice(i, i + o.ngram).join(' '))));
    const total = Math.max(1, distinct.size);
    const union = new Set();
    const measured = { ngrams: distinct.size, sources: {} };
    const hash = hasher(new Map());
    for (const source of sources.values()) {
        const { grams, longest, first } = compare(segments, words(source.index.T), o.ngram, hash);
        const shared = new Set([...grams].map((g) => g.split(':').map(Number)).map(([k, i]) => segments[k].slice(i, i + o.ngram).join(' ')));
        for (const g of shared) union.add(g);
        const share = shared.size / total;
        measured.sources[source.id] = { share: Math.round(share * 10_000) / 10_000, longest_run: longest };
        if (share > o.per_source) failures.push(`overlap: ${(share * 100).toFixed(1)}% of 5-grams shared with ${source.id} (max ${o.per_source * 100}%)`);
        if (longest > o.longest_run) failures.push(`run: ${longest} identical consecutive words with ${source.id} starting ${first} (max ${o.longest_run})`);
    }
    measured.all_sources = Math.round((union.size / total) * 10_000) / 10_000;
    if (union.size / total > o.all_sources) failures.push(`overlap: ${(measured.all_sources * 100).toFixed(1)}% of 5-grams shared with all sources (max ${o.all_sources * 100}%)`);
    const flat = (s) => s.replace(/\s+/g, ' ').trim();
    const notes = post.blocks.find((b) => b.type === 'references')?.data.items ?? [];
    for (const b of post.blocks.filter((x) => x.type === 'code')) {
        const lines = b.data.code.split('\n').map(flat).filter((l) => l.length >= o.code_line_chars);
        const from = new Set();
        let count = 0;
        for (const line of lines) {
            const holders = [...sources.values()].filter((source) => source.code.includes(line));
            for (const source of holders) from.add(source);
            if (holders.length) count += 1;
        }
        const share = count / Math.max(1, lines.length);
        measured[`code ${b.id}`] = { lines: lines.length, copied: count };
        if (share > o.code_share) failures.push(`code: ${(share * 100).toFixed(1)}% of the lines of ${b.id} copied from the sources (max ${o.code_share * 100}%)`);
        for (const source of from) {
            const note = N(notes.find((item) => item.url === source.url)?.note ?? '');
            if (!source.entry.code_licence || !note.includes(N(source.entry.code_licence))) failures.push(`code licence: ${b.id} copies from ${source.id}, whose code licence is not named in its references note`);
        }
    }
    return { failures, measured };
}

/** C06a: every hard token of every sentence in at least one cited source. */
export function c06a(post, sources) {
    const failures = [];
    let count = 0;
    for (const s of sentencesOf(post, sources)) {
        for (const key of sentenceTokens(s, post.language)) {
            count += 1;
            if (![...sources.values()].some((source) => grounded(key, source.index))) failures.push(`ungrounded: ${key.slice(2)} in ${s.id} appears in no fetched source`);
        }
    }
    return { failures, measured: { tokens: count, ungrounded: failures.length } };
}

const jaccard = (a, b) => {
    const x = new Set(a);
    const y = new Set(b);
    const both = [...x].filter((w) => y.has(w)).length;
    return both / Math.max(1, new Set([...x, ...y]).size);
};

/** C07: the earlier runs of the work folder, every one of them counted as a post, in the windows of the config. */
export function c07(post, history, ctx) {
    const r = ctx.config.repeats;
    const failures = [];
    const day = (date) => Date.parse(`${date}T00:00:00Z`);
    const ago = (date) => (day(ctx.run_id) - day(date)) / 86_400_000;
    const earlier = history.filter((h) => h.date < ctx.run_id && ago(h.date) <= r.primary_days).sort((a, b) => a.date.localeCompare(b.date));
    const topic = (url) => {
        const entry = matchEntry(url, ctx.entries).entry;
        const m = entry?.topic ? new RegExp(entry.topic).exec(new URL(url).pathname) : null;
        return m ? `${entry.id}:${m.slice(1).join('.')}` : url;
    };
    const cited = (c) => new Set([c.primary_source_url, ...c.blocks.flatMap((b) => (b.type === 'references' ? b.data.items.map((i) => i.url) : []))]);
    const proseGrams = (c) => new Set(proseFields(c).flatMap((text) => {
        const ws = words(text);
        return ws.slice(0, Math.max(0, ws.length - 4)).map((_, i) => ws.slice(i, i + 5).join(' '));
    }));
    const mine = proseGrams(post);
    const myCited = cited(post);
    const measured = { earlier: earlier.length, title_jaccard: 0, prose_overlap: 0 };
    for (const { date, candidate, problem, primaries = [] } of earlier) {
        const same = candidate?.primary_source_url === post.primary_source_url;
        if (same || primaries.includes(post.primary_source_url)) failures.push(`repeat: ${post.primary_source_url} was used on ${date} (${same ? candidate.slug : 'seen.jsonl'})`);
        if (problem) {
            failures.push(`ledger: the candidate of ${date} cannot be read (${problem})`);
            continue;
        }
        if (!same && ago(date) <= r.topic_days && topic(candidate.primary_source_url) === topic(post.primary_source_url)) failures.push(`topic: ${topic(post.primary_source_url)} used on ${date}`);
        if (ago(date) <= r.cited_days && [...myCited].every((u) => cited(candidate).has(u))) failures.push(`sources: every cited address was cited on ${date} (${candidate.slug})`);
        if (ago(date) <= r.title_days) {
            const j = jaccard(words(post.title), words(candidate.title));
            measured.title_jaccard = Math.max(measured.title_jaccard, Math.round(j * 1000) / 1000);
            if (j >= r.title_jaccard) failures.push(`title too close to ${candidate.title} (J=${j.toFixed(2)})`);
        }
        if (ago(date) <= r.prose_days) {
            const theirs = proseGrams(candidate);
            const share = [...mine].filter((g) => theirs.has(g)).length / Math.max(1, mine.size);
            measured.prose_overlap = Math.max(measured.prose_overlap, Math.round(share * 10_000) / 10_000);
            if (share > r.prose_overlap) failures.push(`overlap: ${(share * 100).toFixed(1)}% of 5-grams shared with ${date} (${candidate.slug}) (max ${r.prose_overlap * 100}%)`);
        }
    }
    const area = (url) => matchEntry(url, ctx.entries).entry?.area ?? null;
    const mineArea = area(post.primary_source_url);
    const areas = earlier.filter((h) => h.candidate).map((h) => area(h.candidate.primary_source_url));
    const lastSeven = areas.slice(-r.area_last).filter((a) => a === mineArea).length;
    Object.assign(measured, { area: mineArea, previous_area: areas.at(-1) ?? null, area_in_last: lastSeven });
    if (areas.length && areas.at(-1) === mineArea) failures.push(`area: ${mineArea} is the previous post's area`);
    if (lastSeven >= r.area_max + 1) failures.push(`area: ${mineArea} used in ${lastSeven} of the last ${r.area_last} (max ${r.area_max})`);
    return { failures, measured };
}
