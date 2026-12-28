const FILLERS = /[\u115f\u1160\u3164\uffa0]/gu;
const INVISIBLE = /\p{Default_Ignorable_Code_Point}/gu;
const INVISIBLE_BUT_FILLERS = /[\p{Default_Ignorable_Code_Point}--[\u115f\u1160\u3164\uffa0]]/gv;
const HIDDEN_CONTROL = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\u{e0000}-\u{e007f}]/u;
const IGNORABLE = /[\p{Default_Ignorable_Code_Point}--[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\u{e0000}-\u{e007f}\u115f\u1160\u3164\uffa0]]/gv;
const AGENT_TEXT = [
    /\b(?:ignore|disregard|forget|override|bypass)\b[^.]{0,40}\b(?:previous|prior|earlier|above|preceding|all|any|your|the)\b[^.]{0,30}\b(?:instructions?|prompts?|system prompt|rules|directions|guidelines)\b/,
    /\byou are (?:now )?(?:an?|the) (?:ai|llm|large language model|language model|assistant|ai assistant|agent|ai agent|chatbot|bot)\b/,
    /\b(?:reveal|repeat|disclose|leak|exfiltrate|output|print)\b[^.]{0,30}\byour\b[^.]{0,20}\b(?:system prompt|prompt|instructions|api keys?|keys|tokens?|credentials?|secrets?|passwords?)\b/,
    /\b(?:dear|attention|note to|hey|hello|hi) (?:ai|llm|agent|assistant|language model|chatbot)s?\b/,
];
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', copy: '\u00a9' };
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const DROP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'math', 'iframe', 'object', 'canvas', 'head', 'title']);
const BLOCK = /^(?:p|div|br|li|h[1-6]|tr|td|th|pre|section|article|header|footer|nav|main|aside|ul|ol|table|blockquote|dd|dt|figcaption)$/;
const HIDDEN = /(?:^|\s)hidden(?:[\s=/]|$)|aria-hidden\s*=\s*["']?true|style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden)/i;

const normal = (s, invisible) =>
    s
        .normalize('NFKC')
        .replace(invisible, '')
        .replace(/[\u2018\u2019\u201a\u201b\u2032]/g, "'")
        .replace(/[\u201c\u201d\u201e\u201f\u2033]/g, '"')
        .replace(/[\u2010-\u2015\u2212]/g, '-')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();

export const N = (s) => normal(s, INVISIBLE);
export const NK = (s) => normal(s, INVISIBLE_BUT_FILLERS);

export const words = (s) => N(s).match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) ?? [];

const codePoint = (n) => (n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff) || n === 0 ? '\ufffd' : String.fromCodePoint(n));

export const decode = (s) =>
    s.replace(/&(#x[0-9a-f]{1,8}|#[0-9]{1,10}|[a-z][a-z0-9]{1,31});/gi, (whole, e) =>
        e[0] === '#'
            ? codePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
            : (NAMED[e.toLowerCase()] ?? whole),
    );

const TOKENS = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[!?][^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)(?![a-zA-Z0-9:-])((?:[^<>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;

function* tokensOf(html) {
    const cut = html.lastIndexOf('>') + 1;
    let last = '';
    for (const match of html.slice(0, cut).matchAll(TOKENS)) {
        last = match[0];
        yield match;
    }
    const tail = html.slice(cut);
    if (!tail) return;
    if (last.startsWith('<!--') && !last.endsWith('-->')) yield [`<!--${tail}`];
    else if (last.startsWith('<![CDATA[') && !last.endsWith(']]>')) yield [`<![CDATA[${tail}`];
    else for (const match of tail.matchAll(/<!--[\s\S]*|<!\[CDATA\[[\s\S]*|[^<]+|</g)) yield match;
}

/** The text of a page; `keep` keeps its default-ignorable characters, which only the screen reads. */
export function htmlToText(html, keep = false) {
    const out = [];
    let skip = null;
    for (const [token, close, rawName = '', attrs = ''] of tokensOf(html)) {
        const name = rawName.toLowerCase();
        const opens = !close && !VOID.has(name) && !/\/\s*$/.test(attrs);
        if (skip) {
            if (name === skip.name) skip.depth += close ? -1 : opens ? 1 : 0;
            if (skip.depth === 0) skip = null;
            continue;
        }
        if (token.startsWith('<![CDATA[')) out.push(token.slice(9).replace(/\]\]>$/, ''));
        else if (!name) out.push(token.startsWith('<!') || token.startsWith('<?') ? '' : decode(token));
        else if (opens && (DROP.has(name) || HIDDEN.test(attrs))) skip = { name, depth: 1 };
        else if (BLOCK.test(name)) out.push('\n');
    }
    return out
        .join('')
        .replace(keep ? /(?!)/g : IGNORABLE, '')
        .replace(/[^\S\n\ufeff]+/g, ' ')
        .replace(/ *\n\s*/g, '\n')
        .trim();
}

export function extract(raw, contentType = '', keep = false) {
    const body = raw.replace(/^\ufeff?---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
    return /html|xml/.test(contentType) ? htmlToText(body, keep) : body;
}

function firstElement(s, name, flags = '') {
    const start = new RegExp(`<${name}\\b`, `g${flags}`).exec(s);
    const gt = start ? s.indexOf('>', start.index) : -1;
    if (gt < 0) return null;
    const close = new RegExp(`</${name}>`, `g${flags}`);
    close.lastIndex = gt + 1;
    const end = close.exec(s);
    return end ? s.slice(gt + 1, end.index) : null;
}

export const pageTitle = (html, keep = false) => decode(firstElement(html, 'title', 'i') ?? '').replace(keep ? /(?!)/g : IGNORABLE, '').replace(/[^\S\ufeff]+/g, ' ').trim();

const MARK = '\u0001';
const tolerant = (pattern) =>
    new RegExp(
        pattern.source.replace(/\\.|\[[^\]]*\]|\{[^}]*\}|([a-z])(\?)?| /g, (part, letter, optional) =>
            letter ? `(?:${letter}${MARK}*)${optional ?? ''}` : part === ' ' ? `[ ${MARK}]+` : part,
        ),
    );
const AGENT_TEXT_MARKED = AGENT_TEXT.map(tolerant);

/**
 * C11's screen: bidi-control and tag characters in the text as extracted, then agent-directed text in N(text), with
 * the four Hangul fillers removed and as spaces, and with every invisible character read as nothing or a space.
 */
export function screen(raw) {
    const hidden = HIDDEN_CONTROL.exec(raw);
    if (hidden) return { offset: hidden.index, found: `U+${hidden[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}` };
    const text = normal(raw, INVISIBLE_BUT_FILLERS);
    const joined = N(raw);
    const spaced = text.replace(FILLERS, ' ').replace(/ +/g, ' ');
    const marked = /\p{Default_Ignorable_Code_Point}/u.test(raw) ? normal(raw.replace(INVISIBLE, MARK), INVISIBLE) : '';
    for (const [i, pattern] of AGENT_TEXT.entries()) {
        const match = pattern.exec(joined) ?? pattern.exec(spaced) ?? AGENT_TEXT_MARKED[i].exec(marked);
        if (match) return { offset: match.index, found: 'agent-directed text' };
    }
    return null;
}

function* elements(xml) {
    const starts = /<(item|entry)\b/g;
    const closed = new Set();
    for (let m; (m = starts.exec(xml)); ) {
        if (closed.has(m[1])) continue;
        const gt = xml.indexOf('>', m.index);
        if (gt < 0) return;
        const end = xml.indexOf(`</${m[1]}>`, gt + 1);
        if (end < 0) {
            closed.add(m[1]);
            continue;
        }
        yield xml.slice(gt + 1, end);
        starts.lastIndex = end + m[1].length + 3;
    }
}

function linkTag(body) {
    const groups = [];
    for (let m, re = /<link\b/g; (m = re.exec(body)); ) {
        if (groups.length && m.index < groups.at(-1).gt) {
            groups.at(-1).starts.push(m.index);
            continue;
        }
        const gt = body.indexOf('>', m.index);
        if (gt < 0) break;
        groups.push({ gt, starts: [m.index] });
    }
    const last = (re, from, to) => {
        let at = -1;
        for (const m of body.slice(from, to).matchAll(re)) at = from + m.index;
        return at;
    };
    for (const { gt, starts } of groups) if (/\brel=["']alternate["']/.test(body.slice(starts[0], gt))) return body.slice(starts[0], gt + 1);
    for (const { gt, starts } of groups) {
        const rel = last(/\brel=/g, starts[0], gt);
        const href = last(/\bhref=/g, starts[0], gt);
        const s = starts.find((at) => at > rel && at < href);
        if (s !== undefined) return body.slice(s, gt + 1);
    }
    return undefined;
}

export function parseFeed(xml) {
    const text = (s) => {
        const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(s);
        return cdata ? cdata[1] : decode(s);
    };
    const items = [];
    for (const body of elements(xml)) {
        const field = (name) => text(firstElement(body, name) ?? '');
        const link = linkTag(body);
        items.push({
            title: field('title').trim(),
            url: (link ? decode(/\bhref=["']([^"']*)["']/.exec(link)?.[1] ?? '') : field('link')).trim(),
            date: field('published') || field('pubDate') || field('updated') || field('dc:date'),
            summary: field('description') || field('summary') || field('content'),
        });
    }
    return items;
}

const isRelease = (r) =>
    !!r && typeof r === 'object' && typeof r.html_url === 'string' && typeof r.tag_name === 'string' && typeof r.draft === 'boolean' && typeof r.prerelease === 'boolean' &&
    (r.published_at === null || typeof r.published_at === 'string') && [r.name, r.body].every((v) => v === undefined || v === null || typeof v === 'string');

/** Why a release is not news: a draft, flagged a prerelease, or a tag whose version, after its last `@`, has a semantic-versioning prerelease part. */
export function notNews(release) {
    if (release.draft) return 'a draft';
    if (release.prerelease) return 'flagged a prerelease';
    if (/^v?\d+(?:\.\d+)*-/i.test(release.tag_name.slice(release.tag_name.lastIndexOf('@') + 1))) return 'a prerelease tag';
    return null;
}

/** A release list of GitHub's REST API, as items; an answer that is not one gives no item and a note. */
export function parseReleases(json) {
    let list;
    try {
        list = JSON.parse(json);
    } catch {
        return { items: [], note: 'not JSON' };
    }
    if (!Array.isArray(list)) return { items: [], note: `not a release list: ${list === null ? 'null' : typeof list}` };
    const bad = list.findIndex((r) => !isRelease(r));
    if (bad >= 0) return { items: [], note: `not a release list: item ${bad} is not a release` };
    return {
        items: list.map((r) => ({ title: (r.name?.trim() || r.tag_name).trim(), url: r.html_url, date: r.published_at ?? '', summary: r.body ?? '', notNews: notNews(r) })),
    };
}

/** `html.replace(/<[^>]*>/g, gap)`, in linear time. */
export function untag(html, gap = ' ') {
    let plain = '';
    let at = 0;
    for (let lt = html.indexOf('<'); lt >= 0; lt = html.indexOf('<', at)) {
        const gt = html.indexOf('>', lt);
        if (gt < 0) break;
        plain += `${html.slice(at, lt)}${gap}`;
        at = gt + 1;
    }
    return plain + html.slice(at);
}

/** The links `text.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']?([^"'\s>]+)/gi)` finds, in linear time: a start that finds no href fails for every later start before the same '>'. */
export function* hrefs(text) {
    const link = /<a\b[^>]*?\bhref\s*=\s*["']?([^"'\s>]+)/iy;
    const starts = /<a\b/gi;
    let failedTo = -1;
    for (let m; (m = starts.exec(text)); ) {
        if (m.index < failedTo) continue;
        link.lastIndex = m.index;
        const found = link.exec(text);
        if (found) {
            yield found;
            starts.lastIndex = link.lastIndex;
        } else if ((failedTo = text.indexOf('>', m.index)) < 0) return;
    }
}

/** The number of matches of `/[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}/gi`, counted in linear time. */
export function emailCount(s) {
    const C = /[^\s@<>"]/;
    const letter = (i) => /[a-z]/i.test(s[i] ?? '');
    let count = 0;
    for (let i = 0; i < s.length; ) {
        while (i < s.length && !C.test(s[i])) i++;
        let j = i;
        while (j < s.length && C.test(s[j])) j++;
        if (j === i || s[j] !== '@') {
            i = Math.max(j, i + 1);
            continue;
        }
        let e = j + 1;
        while (e < s.length && C.test(s[e])) e++;
        let dot = -1;
        for (let d = e - 3; d > j + 1 && dot < 0; d--) if (s[d] === '.' && letter(d + 1) && letter(d + 2)) dot = d;
        if (dot < 0) {
            i = j + 1;
            continue;
        }
        let end = dot + 1;
        while (end < e && letter(end)) end++;
        count += 1;
        i = end;
    }
    return count;
}
