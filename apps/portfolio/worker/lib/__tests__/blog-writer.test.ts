// @vitest-environment node
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { aiLineProblem, inlineHtmlProblem, parseWriterPost, usableWriterKey, writerKeyMatches } from '../blog-writer';

const KEY = randomBytes(30).toString('base64url');

describe('writerKeyMatches', () => {
    it('is true only for "Bearer " and the whole key', async () => {
        expect(await writerKeyMatches(`Bearer ${KEY}`, KEY)).toBe(true);
        for (const sent of [null, '', 'Bearer', 'Bearer ', `Bearer ${KEY.slice(0, -1)}`, `Bearer ${KEY}x`, `bearer ${KEY}`, KEY, `Bearer ${KEY} `]) {
            expect([sent?.length, await writerKeyMatches(sent, KEY)]).toEqual([sent?.length, false]);
        }
    });
});

describe('usableWriterKey', () => {
    it('wants 32 visible ASCII characters or more', () => {
        expect(usableWriterKey(KEY)).toBe(true);
        expect(usableWriterKey(KEY.slice(0, 32))).toBe(true);
        for (const secret of [undefined, '', KEY.slice(0, 31), `${KEY.slice(0, 31)} `, `${KEY.slice(0, 31)}é`, 42]) {
            expect(usableWriterKey(secret)).toBe(false);
        }
    });
});

describe('inlineHtmlProblem', () => {
    it('keeps a with an https href, b, i and code, and names anything else', () => {
        expect(inlineHtmlProblem('<b>a</b> <i>b</i> <code>c</code> <a href="https://x.test/p?q=1&amp;r=2">d</a>', 't')).toBeNull();
        expect(inlineHtmlProblem('a &lt; b', 't')).toBeNull();
        const refused: Array<[string, string]> = [
            ['<strong>x</strong>', '<strong>'],
            ['<SCRIPT>x</SCRIPT>', '<script>'],
            ['<iframe src="https://x.test">', '<iframe>'],
            ['<a href="https://x.test" target="_blank">', '<a>'],
            ['<a href=\'https://x.test\'>', '<a>'],
            ['<a href="mailto:x@example.com">', '<a>'],
            ['<a href="https://%">x</a>', 'https address'],
            ['a < b', 'raw HTML'],
            ['<!-- x -->', 'raw HTML'],
        ];
        for (const [value, named] of refused) expect(inlineHtmlProblem(value, 't')).toContain(named);
    });
});

describe('parseWriterPost', () => {
    const body = (over: Record<string, unknown> = {}) => ({
        title: 'A title',
        content: { blocks: [{ type: 'paragraph', data: { text: 'x' } }] },
        ...over,
    });

    it('fills in English and trims', () => {
        expect(parseWriterPost(body({ title: '  A title ' }))).toMatchObject({ title: 'A title', language: 'en' });
    });

    it('refuses titles with control or direction characters, other languages, and nested lists past 3', () => {
        expect(parseWriterPost(body({ title: 'A\u202etitle' }))).toMatch(/^title: control/);
        expect(parseWriterPost(body({ excerpt: 'line\nbreak' }))).toMatch(/^excerpt: control/);
        expect(parseWriterPost(body({ language: 'fr' }))).toMatch(/^language:/);
        const deep = { content: '1', items: [{ content: '2', items: [{ content: '3', items: [{ content: '4' }] }] }] };
        expect(parseWriterPost(body({ content: { blocks: [{ type: 'list', data: { style: 'ordered', items: [deep] } }] } }))).toMatch(
            /nest at most 3/,
        );
        expect(parseWriterPost(body({ content: { blocks: [], extra: 1 } }))).toMatch(/^content\.extra: field not allowed/);
    });
});

describe('aiLineProblem', () => {
    const line = 'Written by AI:';
    const last = (text: string) => ({ blocks: [{ type: 'paragraph', data: { text: 'x' } }, { type: 'paragraph', data: { text } }] });

    it('wants the last paragraph to start with the wording and link a source', () => {
        expect(aiLineProblem(last(`${line} <a href="https://x.test/">X</a>`), line, 'c')).toBeNull();
        expect(aiLineProblem(last(`${line} X`), line, 'c')).toMatch(/links no source/);
        expect(aiLineProblem(last(`<a href="https://x.test/">X</a> ${line}`), line, 'c')).toMatch(/does not start/);
        expect(aiLineProblem(last(`${line} <a href="https://x.test/">X</a>`), undefined, 'c')).toMatch(/no AI line is set/);
    });
});
