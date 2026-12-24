import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = `${import.meta.dirname}/../../../public/diagrams`;
const FILES = ['event-driven-aws-sqs-lambda', 'rag-pipelines-langchain', 'nestjs-grpc-microservices'].flatMap((slug) =>
    ['en', 'vi'].flatMap((lang) => ['light', 'dark'].map((theme) => `${slug}.${lang}.${theme}.svg`)),
);
const SVG = 'http://www.w3.org/2000/svg';
const NAMESPACE = new Set(['xmlns', 'xmlns:xlink']);
const OUTSIDE = /https?:|(^|[\s"'(,=])\/\//i;
const DATA = /(^|[^a-z0-9+.-])data:/i;
const NOT_INSIDE = /url\(\s*(?!['"]?\s*#)|image-set\(/i;
const ANIMATION = new Set(['set', 'animate', 'animatetransform', 'animatemotion', 'animatecolor', 'mpath', 'discard']);

function refusals(svg: string): string[] {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const root = doc.documentElement;
    if (doc.getElementsByTagNameNS('*', 'parsererror').length || root.namespaceURI !== SVG || root.localName !== 'svg') {
        return ['not a well-formed SVG'];
    }
    const found: string[] = [];
    const address = (where: string, raw: string, { namespace = false, css = true } = {}) => {
        const value = raw.replace(/[\t\n\r]/g, '').replace(/\\/g, '/');
        if (value.replace(/[\u0000-\u0020]/g, '').toLowerCase().includes('javascript:')) found.push(`${where}: javascript:`);
        if (!namespace && OUTSIDE.test(value)) found.push(`${where}: an outside address`);
        if (css && DATA.test(value)) found.push(`${where}: a data: address`);
        if (css && NOT_INSIDE.test(value)) found.push(`${where}: an address outside the file`);
    };
    if (doc.doctype) found.push('a DOCTYPE');
    const instructions = doc.createTreeWalker(doc, NodeFilter.SHOW_PROCESSING_INSTRUCTION);
    while (instructions.nextNode()) found.push(`<?${(instructions.currentNode as ProcessingInstruction).target}?>`);
    for (const element of Array.from(doc.getElementsByTagNameNS('*', '*'))) {
        const where = `<${element.tagName}>`;
        const name = element.localName.toLowerCase();
        if (element.namespaceURI !== SVG) found.push(`${where}: outside the SVG namespace`);
        if (name === 'script' || name === 'foreignobject') found.push(where);
        if (ANIMATION.has(name)) found.push(`${where}: an animation`);
        if (name === 'style') {
            if (element.textContent?.includes('\\')) found.push(`${where}: a backslash`);
            address(where, element.textContent ?? '');
        }
        for (const { name: attribute, localName, value } of Array.from(element.attributes)) {
            const at = `${attribute} on ${where}`;
            if (localName.toLowerCase().startsWith('on')) found.push(at);
            if (localName.toLowerCase() === 'base') found.push(`${at}: a base address`);
            if (/^(href|src)$/i.test(localName) && !value.trim().startsWith('#')) found.push(`${at}: not a place in the file`);
            if (value.includes('\\')) found.push(`${at}: a backslash`);
            address(at, value, { namespace: NAMESPACE.has(attribute.toLowerCase()) });
        }
    }
    const text = root.textContent ?? '';
    if (/@import|@font-face/i.test(text)) found.push('@import or @font-face');
    address('text', text, { css: false });
    return found;
}

describe('the twelve diagrams', () => {
    it.each(FILES)('%s is there, and holds SVG only, naming nothing outside itself', (file) => {
        expect(refusals(readFileSync(`${DIR}/${file}`, 'utf8'))).toEqual([]);
    });
});
