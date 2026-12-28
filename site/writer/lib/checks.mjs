import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { c06b } from './claims.mjs';
import { c04, c05, c06a, c07, indexOf, sentencesOf, sourceDocument } from './content.mjs';
import { matchEntry, robotsVerdict } from './fetch.mjs';
import { decode, emailCount, extract, hrefs, N, NK, pageTitle, screen, untag, words } from './text.mjs';

const S = 'string';
const B = 'boolean';
const oneOf = (...values) => ({ values });
const each = (item) => ({ each: item });
const obj = (fields, optional = []) => ({ fields, optional });
const ITEM = obj({ content: S, items: null }, ['items']);
ITEM.fields.items = each(ITEM);
const DATA = {
    paragraph: obj({ text: S }),
    header: obj({ text: S, level: oneOf(2, 3) }),
    list: obj({ style: oneOf('unordered', 'ordered'), items: each(ITEM) }),
    quote: obj({ text: S, caption: S, alignment: oneOf('left', 'center') }, ['caption', 'alignment']),
    code: obj({ code: S, language: { pattern: /^[a-z0-9][a-z0-9+#.-]{0,31}$/ } }, ['language']),
    table: obj({ withHeadings: B, content: each(each(S)) }, ['withHeadings']),
    warning: obj({ title: S, message: S }),
    delimiter: obj({}),
    references: obj({
        style: oneOf('numbered', 'footnote'),
        items: each(obj({ id: S, url: S, title: S, authors: S, year: S, accessedDate: S, note: S }, ['id', 'year', 'note'])),
    }),
};
const BLOCK = obj({ id: { pattern: /^[A-Za-z0-9_-]{1,64}$/ }, type: oneOf(...Object.keys(DATA)), data: 'data' });
const CANDIDATE = obj({
    run_id: S,
    language: oneOf('en'),
    title: S,
    slug: S,
    excerpt: S,
    tags: each(S),
    primary_source_url: S,
    writer_model: S,
    outline: obj({ what_changed: S, example: S, tradeoffs: S }),
    blocks: each(BLOCK),
    translation: obj({ language: oneOf('vi'), title: S, slug: S, excerpt: S, blocks: each(BLOCK) }),
});
const INLINE = { paragraph: ['text'], warning: ['message'], quote: ['caption'] };
const PLAIN = { header: ['text'], quote: ['text'], warning: ['title'] };
const ONE_LINE_BAD = /[\u0000-\u001f\u007f\u0085\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\u{e0000}-\u{e007f}]/u;
const ROLES = ['what_changed', 'example', 'tradeoffs'];
const TAG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hex = (s) => `U+${s.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const chars = (s) => [...s].length;

function walk(spec, value, at, errors, parentType) {
    if (spec === S || spec === B) {
        if (typeof value !== spec) errors.push(`${at}: must be a ${spec}`);
    } else if (spec === 'data') {
        walk(DATA[parentType], value, at, errors);
    } else if (spec.values) {
        if (!spec.values.includes(value)) errors.push(`${at}: must be one of ${spec.values.map((v) => JSON.stringify(v)).join(', ')}`);
    } else if (spec.pattern) {
        if (typeof value !== S || !spec.pattern.test(value)) errors.push(`${at}: does not match ${spec.pattern}`);
    } else if (spec.each) {
        if (!Array.isArray(value)) errors.push(`${at}: must be an array`);
        else value.forEach((v, i) => walk(spec.each, v, `${at}/${i}`, errors));
    } else if (!isObject(value)) {
        errors.push(`${at || '/'}: must be an object`);
    } else {
        for (const key of Object.keys(value)) if (!Object.hasOwn(spec.fields, key)) errors.push(`${at}/${key}: unknown key`);
        for (const [key, field] of Object.entries(spec.fields)) {
            if (value[key] === undefined) {
                if (!spec.optional.includes(key)) errors.push(`${at}/${key}: required`);
            } else if (spec === BLOCK && key === 'data' && !Object.hasOwn(DATA, value.type)) {
                continue;
            } else walk(field, value[key], `${at}/${key}`, errors, value.type);
        }
    }
}

function c00(bytes, ctx) {
    const limit = { bytes: ctx.config.structure.file_bytes, errors: 0 };
    let errors = [];
    let candidate = null;
    if (bytes.length > limit.bytes) errors.push(`/: ${bytes.length} bytes (allowed ${limit.bytes})`);
    else {
        try {
            candidate = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
            walk(CANDIDATE, candidate, '', errors);
            if (!errors.length && candidate.run_id !== ctx.run_id) errors.push(`/run_id: ${candidate.run_id} is not this run (${ctx.run_id})`);
        } catch (error) {
            errors = [`/: ${error.message}`];
        }
    }
    return { result: result('C00', 'schema', errors, { bytes: bytes.length, errors: errors.length }, limit), candidate: errors.length ? null : candidate };
}

function result(id, name, failures, measured, limit, language = 'en') {
    return { id, status: failures.length ? 'fail' : 'pass', measured, limit, failures: failures.map((f) => `${id} ${name ? `${name}: ` : ''}${language === 'en' ? '' : `${language}: `}${f}`) };
}

function both(en, vi) {
    const failures = [...en.failures, ...vi.failures];
    const status = [en, vi].some((r) => r.status === 'error') ? 'error' : failures.length ? 'fail' : 'pass';
    return { id: en.id, status, measured: { ...en.measured, vi: vi.measured }, limit: en.limit, failures };
}

const CAPS = { header: { text: 300 }, warning: { title: 300 }, references: { title: 500, authors: 500, note: 500, id: 64, url: 2048, year: 16, accessedDate: 32 }, code: { code: 20_000 } };
const OPTIONAL = { quote: ['caption'], warning: ['title'], table: ['content'], references: ['authors', 'note'] };

function* fields(blocks) {
    for (const [i, block] of blocks.entries()) {
        const at = `/blocks/${i}/data`;
        const d = block.data;
        const field = (path, key, text, more) => ({ at: `${at}/${path}`, text, block, cap: CAPS[block.type]?.[key], required: !OPTIONAL[block.type]?.includes(key), ...more });
        for (const key of INLINE[block.type] ?? []) if (d[key] !== undefined) yield field(key, key, d[key], { inline: true });
        for (const key of PLAIN[block.type] ?? []) yield field(key, key, d[key], { inline: false });
        if (block.type === 'list') {
            const items = function* (list, path) {
                for (const [j, item] of list.entries()) {
                    yield field(`${path}/${j}/content`, 'content', item.content, { inline: true });
                    if (item.items) yield* items(item.items, `${path}/${j}/items`);
                }
            };
            yield* items(d.items, 'items');
        }
        if (block.type === 'table') for (const [r, row] of d.content.entries()) for (const [c, cell] of row.entries()) yield field(`content/${r}/${c}`, 'content', cell, { inline: false });
        if (block.type === 'code') yield field('code', 'code', d.code, { code: true });
        if (block.type === 'references') for (const [j, item] of d.items.entries()) for (const k of ['title', 'authors', 'note']) if (item[k] !== undefined) yield field(`items/${j}/${k}`, k, item[k], { inline: false });
    }
}

const stripTags = (html) => untag(html);
const PROSE_TYPES = new Set(['paragraph', 'header', 'list', 'table', 'warning']);
const prose = (blocks) => [...fields(blocks)].filter((f) => PROSE_TYPES.has(f.block.type)).map((f) => stripTags(f.text)).join('\n');

export function citedUrls(candidate) {
    const urls = [{ at: '/primary_source_url', url: candidate.primary_source_url }];
    for (const f of fields(candidate.blocks)) {
        if (f.inline) for (const m of hrefs(f.text)) urls.push({ at: f.at, url: m[1].replaceAll('&amp;', '&') });
    }
    for (const [i, b] of candidate.blocks.entries()) if (b.type === 'references') for (const [j, item] of b.data.items.entries()) urls.push({ at: `/blocks/${i}/data/items/${j}/url`, url: item.url });
    return urls;
}

function c01(candidate, ctx) {
    const failures = [];
    const urls = citedUrls(candidate);
    for (const { url } of urls) {
        const { entry, problem } = matchEntry(url, ctx.entries);
        const robots = entry && ctx.robots[new URL(url).hostname];
        if (problem) failures.push(`allow-list: ${url} ${problem}`);
        else if (!ctx.config.licence_classes.includes(entry.licence_class)) failures.push(`licence: source ${entry.id} has no licence class`);
        else if (!robots || !robotsVerdict(robots, ctx.config.user_agent, new URL(url).pathname + new URL(url).search)) failures.push(`robots: ${url} is disallowed${robots ? '' : ' (no robots.txt fetched in this run)'}`);
    }
    return result('C01', null, failures, { urls: urls.length, violations: failures.length }, { violations: 0 }, candidate.language);
}

export function manifestRow(url, ctx) {
    return ctx.manifest.documents.find((d) => d.final_url === url) ?? ctx.manifest.documents.find((d) => d.url === url);
}

function c02(candidate, ctx, table) {
    const failures = [];
    const { min_bytes: min, max_bytes: max } = ctx.config;
    const distinct = [...new Set(citedUrls(candidate).map((u) => u.url))];
    for (const url of distinct) {
        const row = ctx.manifest.run_id === ctx.run_id ? manifestRow(url, ctx) : null;
        const type = row?.content_type?.split(';')[0].trim();
        if (!row || !row.file) failures.push(`link: ${url} was not fetched in this run`);
        else if (row.final_url !== url) failures.push(`link: ${url} redirects to ${row.final_url}, cite the final URL`);
        else if (row.status !== 200) failures.push(`link: ${url} returned ${row.status}`);
        else if (!ctx.config.content_types.includes(type)) failures.push(`link: ${url} is ${type} (allowed ${ctx.config.content_types.join(', ')})`);
        else if (row.bytes < min || row.bytes > max) failures.push(`link: ${url} is ${row.bytes} bytes (allowed ${min} to ${max})`);
        else if (sha256(readFileSync(join(ctx.dir, row.file))) !== row.sha256) failures.push(`link: ${url} no longer matches the copy fetched in this run`);
    }
    const [low, high] = ctx.config.structure.cited;
    if (distinct.length < low || distinct.length > high) failures.push(`sources: ${distinct.length} cited, need ${low} to ${high}`);
    const references = candidate.blocks.find((b) => b.type === 'references')?.data.items ?? [];
    if (table) {
        for (const item of references) if (!table.quoted.has(item.url)) failures.push(`unused reference: ${item.url}`);
        for (const url of table.quoted) if (!references.some((item) => item.url === url)) failures.push(`evidence source not in the references: ${url}`);
    }
    return result('C02', null, failures, { cited: distinct.length, violations: failures.length }, { cited: [low, high], status: 200, bytes: [min, max] }, candidate.language);
}

export function slugify(title) {
    return title
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

function sectionsOf(blocks) {
    const sections = new Map();
    let current = null;
    for (const block of blocks) {
        if (block.type === 'header' && block.data.level === 2) sections.set(block.id, (current = []));
        else if (current) current.push(block);
    }
    return sections;
}

function c09(candidate, content, ctx, table) {
    const t = ctx.config.structure;
    const failures = [];
    const measured = {};
    const rule = (name, value, ok, allowed) => {
        measured[name] = value;
        if (!ok) failures.push(`${name}: ${typeof value === 'string' ? value : JSON.stringify(value)} (allowed ${allowed})`);
    };
    const within = (n, [low, high]) => n >= low && n <= high;
    const blocks = content.blocks;
    const all = [...fields(blocks)];
    rule('blocks', blocks.length, within(blocks.length, t.blocks), t.blocks.join(' to '));
    const proseWords = words(prose(blocks)).length;
    rule('prose words', proseWords, within(proseWords, t.prose_words), t.prose_words.join(' to '));
    rule('title characters', chars(candidate.title), chars(candidate.title) >= t.title_min, `${t.title_min} or more`);
    const primaryTitle = (ctx.manifest.documents.find((d) => d.final_url === candidate.primary_source_url) ?? {}).title ?? '';
    rule('title', N(candidate.title) === N(primaryTitle) ? 'equals the primary source title' : 'differs', N(candidate.title) !== N(primaryTitle), 'a title other than the primary source title');
    const slug = slugify(candidate.title);
    const slugOk = candidate.slug === slug && /^[a-z0-9]+(-[a-z0-9]+){2,11}$/.test(slug) && slug.length <= t.slug_max;
    rule('slug', candidate.slug, slugOk, `"${slug}", 3 to 12 words, at most ${t.slug_max} characters`);
    rule('excerpt characters', chars(candidate.excerpt), chars(candidate.excerpt) >= t.excerpt_min, `${t.excerpt_min} or more`);
    rule('tags', candidate.tags.length, within(candidate.tags.length, t.tags), t.tags.join(' to '));
    const ids = blocks.map((b) => b.id);
    rule('repeated block ids', ids.filter((id, i) => ids.indexOf(id) !== i), new Set(ids).size === ids.length, 'none');
    const first = blocks[0]?.type === 'paragraph' ? words(stripTags(blocks[0].data.text)).length : 0;
    rule('first paragraph words', first, within(first, t.first_paragraph_words), `a paragraph of ${t.first_paragraph_words.join(' to ')}`);
    const sections = sectionsOf(blocks);
    rule('level-2 headers', sections.size, within(sections.size, t.sections), t.sections.join(' to '));
    const outline = ROLES.map((role) => candidate.outline[role]);
    const order = [...sections.keys()];
    rule('outline', outline.join(', '), outline.every((id, i) => sections.has(id) && (i === 0 || order.indexOf(id) > order.indexOf(outline[i - 1]))), 'what_changed, example and tradeoffs naming level-2 headers, in order');
    for (const [i, id] of outline.entries()) {
        const n = sections.has(id) ? words(prose(sections.get(id))).length : 0;
        rule(`${ROLES[i]} words`, n, n >= t.section_words, `${t.section_words} or more`);
    }
    const example = sections.get(candidate.outline.example) ?? [];
    rule('example code blocks', example.filter((b) => b.type === 'code').length, example.some((b) => b.type === 'code'), '1 or more');
    if (table) {
        const roles = sectionBlocks(candidate);
        const count = (role, kinds) => sentencesOf(candidate).filter((s) => !s.added && roles[role].has(s.block) && kinds.includes(table.kinds.get(s.id))).length;
        const examples = count('example', ['example']);
        const tradeoffs = count('tradeoffs', ['analysis', 'example']);
        rule('example sentences', examples, examples >= t.example_sentences, `${t.example_sentences} or more of kind example in the example section`);
        rule('tradeoff sentences', tradeoffs, tradeoffs >= t.tradeoff_sentences, `${t.tradeoff_sentences} or more of kind analysis or example in the tradeoffs section`);
    } else measured['sentence kinds'] = 'not read: C06b gave no table';
    const refs = blocks.flatMap((b, i) => (b.type === 'references' ? [i] : []));
    rule('references blocks', refs.length === 1 && refs[0] === blocks.length - 1 ? 'one, last' : `${refs.length} at ${refs.join(', ')}`, refs.length === 1 && refs[0] === blocks.length - 1, 'exactly one, last');
    const heading = ctx.config.references_heading[candidate.language];
    const either = Object.values(ctx.config.references_heading).map((h) => words(h).join(' '));
    const headings = blocks.flatMap((b, i) => (b.type === 'header' && either.includes(words(b.data.text).join(' ')) ? [i] : []));
    const before = blocks[headings[0] - 1]?.type === 'header' ? `, a header at ${headings[0] - 1} before it` : '';
    rule('references heading', (headings.map((i) => `${blocks[i].data.level}@${i}`).join(', ') || 'none') + before, headings.length === 1 && blocks[headings[0]].data.level === 2 && headings[0] === refs[0] - 1 && !before, `one level-2 "${heading}" directly before the references, in neither language's words elsewhere, after a block other than a header`);
    const items = refs.length ? blocks[refs[0]].data.items : [];
    rule('references items', items.length, within(items.length, t.references), t.references.join(' to '));
    const fetchedOn = (url) => (manifestRow(url, ctx)?.fetched_at ?? ctx.run_id).slice(0, 10);
    const stale = items.filter((item) => item.accessedDate !== fetchedOn(item.url)).map((item) => `${item.accessedDate} for ${fetchedOn(item.url)}`);
    rule('access dates', stale.join(', ') || 'the fetch dates', !stale.length, 'the UTC date each document was fetched in this run');
    const code = blocks.filter((b) => b.type === 'code');
    const codeChars = code.reduce((n, b) => n + chars(b.data.code), 0);
    const share = codeChars / Math.max(1, all.reduce((n, f) => n + chars(f.code ? f.text : stripTags(f.text)), 0));
    rule('code share', Math.round(share * 10_000) / 10_000, share <= t.code_share, `${t.code_share} or less`);
    rule('code blocks', code.length, code.length <= t.code_blocks, `${t.code_blocks} or fewer`);
    const lines = Math.max(0, ...code.map((b) => b.data.code.split('\n').length));
    rule('code lines', lines, lines <= t.code_lines, `${t.code_lines} or fewer in a block`);
    const tables = blocks.filter((b) => b.type === 'table').map((b) => [b.data.content.length, Math.max(0, ...b.data.content.map((r) => r.length))]);
    const emptyRows = blocks.some((b) => b.type === 'table' && b.data.content.some((row) => !row.length));
    rule('tables', (tables.map((s) => s.join('x')).join(', ') || 'none') + (emptyRows ? ', an empty row' : ''), !emptyRows && tables.every(([r, c]) => r >= 1 && r <= t.table_rows && c >= 1 && c <= t.table_columns), `1 to ${t.table_rows} rows of 1 to ${t.table_columns} cells`);
    const depth = (list, d) => Math.max(d, ...list.map((item) => (item.items?.length ? depth(item.items, d + 1) : d)));
    const widest = (list) => Math.max(list.length, ...list.map((item) => widest(item.items ?? [])));
    const lists = blocks.filter((b) => b.type === 'list');
    const deepest = Math.max(0, ...lists.map((b) => depth(b.data.items, 1)));
    rule('list depth', deepest, deepest <= t.list_depth && lists.every((b) => b.data.items.length), `1 to ${t.list_depth}, no empty list`);
    const listItems = Math.max(0, ...lists.map((b) => widest(b.data.items)));
    rule('list items', listItems, listItems <= t.list_items, `${t.list_items} or fewer in a list`);
    const refFields = blocks.flatMap((b, i) => (b.type === 'references' ? b.data.items.flatMap((item, j) => ['id', 'url', 'year', 'accessedDate'].filter((k) => item[k] !== undefined).map((k) => ({ at: `/blocks/${i}/data/items/${j}/${k}`, text: item[k], cap: CAPS.references[k] }))) : []));
    const long = [...all, ...refFields].filter((f) => f.text.length > (f.cap ?? t.field_characters)).map((f) => f.at);
    rule('field length', long.join(', ') || 'none', !long.length, `${t.field_characters} UTF-16 units a field, and the site's own caps: ${JSON.stringify(CAPS)}`);
    const blank = all.filter((f) => f.required && !f.text.trim()).map((f) => f.at);
    rule('blank text', blank.join(', ') || 'none', !blank.length, 'none in a field the site requires');
    const markup = all.flatMap((f) => {
        if (f.code) return [];
        const tags = f.text.match(/<[^>]*>?/g) ?? [];
        const bad = f.inline ? tags.filter((tag) => !/^<(?:\/?(?:b|i|code)|\/a|a href="[^"<>\s]+")>$/.test(tag)) : tags;
        return bad.length ? [`${f.at} ${bad[0]}`] : [];
    });
    rule('inline markup', markup.join('; ') || 'none', !markup.length, '<a href="…">, <b>, <i> and <code> in inline fields, none in plain fields');
    const texts = [candidate.title, candidate.excerpt, ...all.filter((f) => !f.code).map((f) => f.text.replace(/<a href="[^"]*">/g, ' '))].map(stripTags);
    const bare = texts.flatMap((s) => s.match(/\b(?:https?:\/\/|www\.)\S+/gi) ?? []);
    rule('bare URLs', bare.join(', ') || 'none', !bare.length, 'none');
    const emails = texts.reduce((n, s) => n + emailCount(s), 0);
    rule('email addresses', emails, !emails, 'none');
    const hygiene = ctx.config.hygiene.filter((phrase) => texts.some((s) => N(s).includes(phrase)));
    rule('hygiene', hygiene.join(', ') || 'none', !hygiene.length, 'none of the hygiene list');
    return result('C09', 'structure', failures, measured, Object.fromEntries(Object.entries(t).filter(([k]) => k !== 'file_bytes')), candidate.language);
}

function c11(candidate, ctx) {
    const failures = [];
    const sources = [...new Set(postsOf(candidate).flatMap(citedUrls).map((u) => u.url))].map((url) => manifestRow(url, ctx)).filter((row) => row?.file);
    for (const row of new Set(sources)) {
        const raw = readFileSync(join(ctx.dir, row.file), 'utf8');
        const hit = screen(`${pageTitle(raw, true)}\n${extract(raw, row.content_type, true)}`);
        if (hit) failures.push(`source ${row.n} contains agent-directed text at offset ${hit.offset} (${hit.found})`);
    }
    const strings = [];
    const { title, excerpt, tags, translation, ...rest } = candidate;
    const { title: viTitle, excerpt: viExcerpt, ...viRest } = translation;
    const oneLine = [title, excerpt, viTitle, viExcerpt];
    JSON.stringify({ ...rest, viRest }, (key, v) => (key === 'authors' ? (oneLine.push(v), undefined) : (typeof v === 'string' && strings.push(v), v)));
    const hit = screen([...strings, ...oneLine.map(NK)].join('\n'));
    if (hit) failures.push(`the candidate contains agent-directed text at offset ${hit.offset} (${hit.found})`);
    return result('C11', 'screen', failures, { sources: new Set(sources).size, matches: failures.length }, { matches: 0 });
}

function c12(candidate, ctx) {
    const failures = [];
    const L = ctx.config.limits;
    const check = (at, value, limit, tag) => {
        const bad = ONE_LINE_BAD.exec(value);
        if (chars(value) > limit) failures.push(`${at}: ${chars(value)} characters (allowed ${limit})`);
        if (bad) failures.push(`${at}: ${hex(bad[0])} at ${bad.index} (allowed no C0 control, U+007F, U+0085, U+2028, U+2029, bidi control or tag character)`);
        else if (tag && !TAG.test(value)) failures.push(`${at}: "${value}" is not a tag's slug (allowed lowercase letters, digits, single hyphens)`);
    };
    check('/title', candidate.title, L.title);
    check('/excerpt', candidate.excerpt, L.excerpt);
    candidate.tags.forEach((tag, i) => check(`/tags/${i}`, tag, L.tag, true));
    candidate.blocks.forEach((b, i) => b.type === 'references' && b.data.items.forEach((item, j) => check(`/blocks/${i}/data/items/${j}/authors`, item.authors, L.author)));
    return result('C12', 'one-line', failures, { violations: failures.length }, L, candidate.language);
}

const HANDLE = /(?<![\p{L}\p{N}_.+\-/@])@([a-z0-9](?:-?[a-z0-9]){0,38})(?![\p{L}\p{N}_/(@-])/gu;
const asShown = (html) =>
    decode(untag(html, '').replace(/&commat;/g, '@').replace(/&#([0-9]{1,10})(?![0-9;])/g, '&#$1;').replace(/&#x([0-9a-f]{1,8})(?![0-9a-f;])/gi, '&#x$1;'));
export const handles = (s) => new Set([...N(s).matchAll(HANDLE)].map((m) => m[1]));

function c13(post, sources) {
    const failures = [];
    const releases = sources.filter((s) => s.entry.format === 'github-releases').map((s) => ({ id: s.id, held: handles(s.document) }));
    const texts = [['/title', post.title], ['/excerpt', post.excerpt], ...[...fields(post.blocks)].filter((f) => !f.code).map((f) => [f.at, f.inline ? `${asShown(f.text)}\n${stripTags(f.text)}` : stripTags(f.text)])];
    for (const [at, text] of texts) {
        for (const name of handles(text)) for (const r of releases) if (r.held.has(name)) failures.push(`${at}: names a handle that release ${r.id} holds`);
    }
    return { failures, measured: { releases: releases.length, handles: releases.reduce((n, r) => n + r.held.size, 0), named: failures.length } };
}

/** The heading before the references block is the script's, not the writer's: its words are config values, one per language. */
export function compose(candidate, config) {
    const at = candidate.blocks.findIndex((b) => b.type === 'references');
    if (at < 0) return { blocks: candidate.blocks };
    const heading = { id: 'references-heading', type: 'header', data: { text: config.references_heading[candidate.language], level: 2 } };
    return { blocks: [...candidate.blocks.slice(0, at), heading, ...candidate.blocks.slice(at)] };
}

export const NOT_BUILT = {
    C03: ['freshness of the primary against its feed, on the gate\'s own re-fetch: 10c'],
    C08: ['an executed example: no entry (C18)'],
    C09: [
        'the example section holds the checked code block: the checked part needs C08 (C18); here, a code block',
        'SEO description of 80 to 160 characters: the site takes none',
    ],
    C10: ['the AI line: 10c'],
};

/** The English post, and the Vietnamese one, which shares its run, primary source, tags and outline. */
export function postsOf(candidate) {
    const { translation, ...en } = candidate;
    return [en, { ...en, ...translation }];
}

function sourcesOf(post, ctx, cache) {
    const out = [];
    for (const url of new Set(citedUrls(post).map((u) => u.url))) {
        const row = manifestRow(url, ctx);
        if (!row?.file || row.status !== 200) continue;
        if (!cache.has(row.file)) {
            const raw = readFileSync(join(ctx.dir, row.file), 'utf8');
            const entry = matchEntry(row.final_url, ctx.entries).entry ?? {};
            const document = sourceDocument(raw, row.content_type, { publisher: entry.publisher, published: ctx.published?.[row.final_url] });
            const index = indexOf(N(document));
            cache.set(row.file, { id: `d${row.n}`, url: row.final_url, entry, document, index, words: words(index.T).length, code: extract(raw, row.content_type).replace(/\s+/g, ' ') });
        }
        if (!out.includes(cache.get(row.file))) out.push(cache.get(row.file));
    }
    return out;
}

function sectionBlocks(post) {
    const out = {};
    const headers = post.blocks.flatMap((b, i) => (b.type === 'header' && b.data.level === 2 ? [i] : []));
    for (const [role, id] of Object.entries(post.outline)) {
        const at = post.blocks.findIndex((b) => b.id === id && b.type === 'header' && b.data.level === 2);
        const end = headers.find((h) => h > at) ?? post.blocks.length;
        out[role] = new Set(at < 0 ? [] : Array.from({ length: end - at - 1 }, (_, k) => at + 1 + k));
    }
    return out;
}

async function c06bBoth(posts, sourcesFor, ctx, writerModel) {
    const per = [];
    for (const post of posts) {
        if (per.some((r) => r.error)) {
            per.push({ language: post.language, error: 'not run, since the English post\'s check could not run' });
            continue;
        }
        const r = await c06b(post, sentencesOf(post, sourcesFor(post)), sourcesFor(post), { ...ctx, writer_model: writerModel });
        per.push({ language: post.language, ...r });
    }
    const tag = (r) => `C06b ${r.language === 'en' ? '' : `${r.language}: `}`;
    const failures = per.flatMap((r) => (r.error ? [`${tag(r)}${r.error}`] : r.failures.map((f) => `${tag(r)}${f}`)));
    const measured = (r) => (r.error ? { error: r.error, calls: r.calls ?? [] } : { ...r.measured, calls: r.calls });
    return {
        tables: per.map((r) => r.table ?? null),
        result: {
            id: 'C06b',
            status: per.some((r) => r.error) ? 'error' : failures.length ? 'fail' : 'pass',
            measured: { ...measured(per[0]), vi: measured(per[1]) },
            limit: { ...ctx.config.claims, model: ctx.config.checker.model },
            failures,
        },
    };
}

/**
 * Every check of 10a and 10b on a candidate's bytes: the English post, and the Vietnamese one under `vi`, through
 * every check but C05 and C07, which read the English one. `ctx` holds `config`, `entries`, `run_id`, `dir`,
 * `manifest`, `robots`, and for 10b `published` (address to publication time), `history` (earlier runs), `ask` (the
 * second model's client, or none) and `log` (each call to it).
 */
export async function runChecks(bytes, ctx) {
    const { result: schema, candidate } = c00(bytes, ctx);
    const ids = ['C01', 'C02', 'C04', 'C05', 'C06a', 'C06b', 'C07', 'C09', 'C11', 'C12', 'C13'];
    if (!candidate) return { run_id: ctx.run_id, checks: [schema, ...ids.map((id) => ({ id, status: 'not run', failures: [`${id}: not run, C00 failed`] }))] };
    const posts = postsOf(candidate);
    const [en, vi] = posts;
    const cache = new Map();
    const sourcesFor = (post) => sourcesOf(post, ctx, cache);
    const content = (post) => compose(post, ctx.config);
    const run = (id, name, f, limit) => (post) => {
        const { failures, measured } = f(post);
        return result(id, name, failures, measured, limit, post.language);
    };
    const pair = (f) => both(f(en), f(vi));
    const c04Run = run('C04', null, (p) => c04(p, new Map(sourcesFor(p).map((s) => [s.url, s])), ctx.config), ctx.config.quotes);
    const claims = await c06bBoth(posts, sourcesFor, ctx, candidate.writer_model);
    const table = (p) => claims.tables[p === en ? 0 : 1];
    const checks = [
        schema,
        pair((p) => c01(p, ctx)),
        pair((p) => c02(p, ctx, table(p))),
        pair(c04Run),
        run('C05', null, (p) => c05(p, sourcesFor(p), ctx.config), ctx.config.overlap)(en),
        pair(run('C06a', null, (p) => c06a(p, sourcesFor(p)), { ungrounded: 0 })),
        claims.result,
        run('C07', null, (p) => c07(p, ctx.history ?? [], ctx), ctx.config.repeats)(en),
        pair((p) => c09(p, content(p), ctx, table(p))),
        c11(candidate, ctx),
        pair((p) => c12(p, ctx)),
        pair(run('C13', 'handles', (p) => c13(p, sourcesFor(p)), { named: 0 })),
    ];
    return { run_id: ctx.run_id, checks, content: { en: content(en), vi: content(vi) }, candidate };
}
