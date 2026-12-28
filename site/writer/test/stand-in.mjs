import { tokenize } from '../lib/content.mjs';
import { N, words } from '../lib/text.mjs';

const WORD = /[\p{L}\p{N}]+(?:[._+-][\p{L}\p{N}]+)*/gu;

function whole(T, s) {
    for (let at = T.indexOf(s); at >= 0; at = T.indexOf(s, at + 1)) {
        if (!/[\p{L}\p{N}_]/u.test(T[at - 1] ?? ' ') && !/[\p{L}\p{N}_]/u.test(T[at + s.length] ?? ' ')) return [at, at + s.length];
    }
    return null;
}

function spanOf(key, source) {
    if (key.startsWith('w:')) {
        for (const m of source.T.matchAll(WORD)) if (m[0] === key.slice(2) || m[0].split(/[._+-]/).includes(key.slice(2))) return [m.index, m.index + m[0].length];
        return null;
    }
    if (key.startsWith('c:')) return whole(source.T, key.slice(2));
    source.tokens ??= tokenize(source.T, 'en', { source: true });
    const t = source.tokens.find((x) => x.key === key);
    return t ? [t.start, t.end] : null;
}

function window(T, [start, end]) {
    let a = start;
    let b = end;
    for (let n = 0; n < 4 && a > 0; n++) a = T.lastIndexOf(' ', a - 2) + 1;
    for (let n = 0; n < 4 && b < T.length; n++) b = T.indexOf(' ', b + 1) < 0 ? T.length : T.indexOf(' ', b + 1);
    return T.slice(a, b).trim();
}

function label(sentence, language, sources, examples) {
    const keys = [...new Set([...tokenize(sentence.text, language).map((t) => t.key), ...(sentence.code ?? []).map((c) => `c:${N(c)}`)])];
    const inCode = (e) => keys.find((k) => k.startsWith('w:') && whole(e.code, k.slice(2)));
    const example = examples.find(inCode);
    if (example) return { id: sentence.id, kind: 'example', verdict: 'supported', evidence: [{ source_id: example.id, quote: inCode(example).slice(2) }] };
    if (keys.length) {
        const evidence = [];
        for (const key of keys) {
            const source = sources.find((s) => spanOf(key, s));
            if (!source) return { id: sentence.id, kind: 'analysis', verdict: 'n/a', evidence: [] };
            evidence.push({ source_id: source.id, quote: window(source.T, spanOf(key, source)) });
        }
        return { id: sentence.id, kind: 'sourced', verdict: 'supported', evidence };
    }
    return { id: sentence.id, kind: words(sentence.text).length <= 8 ? 'navigational' : 'analysis', verdict: 'n/a', evidence: [] };
}

export function standIn(body, { edit, reply } = {}) {
    const data = JSON.parse(body.messages[0].content);
    const sources = data.sources.map((s) => ({ id: s.id, T: N(s.text) }));
    const examples = data.examples.map((e) => ({ id: e.id, code: N(e.code) }));
    const claims = data.sentences.map((s) => label(s, data.language, sources, examples));
    edit?.(claims, data.language);
    const message = {
        id: 'msg_stand_in',
        type: 'message',
        role: 'assistant',
        model: body.model,
        content: [{ type: 'thinking', thinking: '', signature: 'stand-in' }, { type: 'text', text: JSON.stringify({ claims }) }],
        stop_reason: 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: Math.ceil(JSON.stringify(body).length / 4), output_tokens: Math.ceil(JSON.stringify(claims).length / 4) },
    };
    return reply ? reply(message, data.language) : message;
}

export function standInClient(options = {}) {
    const requests = [];
    const ask = async (body) => {
        requests.push(body);
        const answer = options.answer?.(requests.length, body);
        return answer ?? { status: 200, message: standIn(body, options) };
    };
    return Object.assign(ask, { requests });
}
