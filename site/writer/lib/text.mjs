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

export function htmlToText(html) {
    const out = [];
    let skip = null;
    const tokens = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[!?][^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;
    for (const [token, close, rawName = '', attrs = ''] of html.matchAll(tokens)) {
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
        .replace(IGNORABLE, '')
        .replace(/[^\S\n]+/g, ' ')
        .replace(/ *\n\s*/g, '\n')
        .trim();
}

export function extract(raw, contentType = '') {
    const body = raw.replace(/^\ufeff?---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
    return /html|xml/.test(contentType) ? htmlToText(body) : body;
}

export const pageTitle = (html) => decode(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(IGNORABLE, '').replace(/\s+/g, ' ').trim();

/** C11's screen: bidi-control and tag characters in the text as extracted, then agent-directed text in N(text), with the four Hangul fillers removed and as spaces. */
export function screen(raw) {
    const hidden = HIDDEN_CONTROL.exec(raw);
    if (hidden) return { offset: hidden.index, found: `U+${hidden[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}` };
    const text = normal(raw, INVISIBLE_BUT_FILLERS);
    const joined = N(raw);
    const spaced = text.replace(FILLERS, ' ').replace(/ +/g, ' ');
    for (const pattern of AGENT_TEXT) {
        const match = pattern.exec(joined) ?? pattern.exec(spaced);
        if (match) return { offset: match.index, found: 'agent-directed text' };
    }
    return null;
}

export function parseFeed(xml) {
    const text = (s) => {
        const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(s);
        return cdata ? cdata[1] : decode(s);
    };
    const items = [];
    for (const [, , body] of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
        const field = (name) => text(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`).exec(body)?.[1] ?? '');
        const link = /<link\b[^>]*\brel=["']alternate["'][^>]*>/.exec(body)?.[0] ?? /<link\b(?![^>]*\brel=)[^>]*\bhref=[^>]*>/.exec(body)?.[0];
        items.push({
            title: field('title').trim(),
            url: (link ? decode(/\bhref=["']([^"']*)["']/.exec(link)?.[1] ?? '') : field('link')).trim(),
            date: field('published') || field('pubDate') || field('updated') || field('dc:date'),
            summary: field('description') || field('summary') || field('content'),
        });
    }
    return items;
}
