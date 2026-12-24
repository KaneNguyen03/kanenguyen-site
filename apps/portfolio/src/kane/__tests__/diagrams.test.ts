import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = `${import.meta.dirname}/../../../public/diagrams`;
const FILES = ['event-driven-aws-sqs-lambda', 'rag-pipelines-langchain', 'nestjs-grpc-microservices'].flatMap((slug) =>
    ['en', 'vi'].flatMap((lang) => ['light', 'dark'].map((theme) => `${slug}.${lang}.${theme}.svg`)),
);
const NAMESPACE = new Set(['xmlns', 'xmlns:xlink']);
const OUTSIDE = /https?:|(^|[\s"'(,=])\/\//i;

function refusals(svg: string): string[] {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    if (doc.getElementsByTagNameNS('*', 'parsererror').length || doc.documentElement.localName !== 'svg') {
        return ['not a well-formed SVG'];
    }
    const found: string[] = [];
    const address = (where: string, value: string, namespace = false) => {
        if (value.replace(/[\u0000-\u0020]/g, '').toLowerCase().includes('javascript:')) found.push(`${where}: javascript:`);
        if (!namespace && OUTSIDE.test(value)) found.push(`${where}: an outside address`);
    };
    for (const element of Array.from(doc.getElementsByTagNameNS('*', '*'))) {
        const name = element.localName.toLowerCase();
        if (name === 'script' || name === 'foreignobject') found.push(`<${element.tagName}>`);
        for (const { name: attribute, localName, value } of Array.from(element.attributes)) {
            if (localName.toLowerCase().startsWith('on')) found.push(`${attribute} on <${element.tagName}>`);
            address(`${attribute} on <${element.tagName}>`, value, NAMESPACE.has(attribute.toLowerCase()));
        }
    }
    const texts = [doc.documentElement.textContent ?? '', ...Array.from(doc.childNodes, (node) => (node.nodeType === 7 ? (node as ProcessingInstruction).data : ''))];
    for (const text of texts) {
        if (/@import|@font-face/i.test(text)) found.push('@import or @font-face');
        address('text', text);
    }
    return found;
}

describe('the twelve diagrams', () => {
    it.each(FILES)('%s is there, and holds nothing that runs or reaches another host', (file) => {
        expect(refusals(readFileSync(`${DIR}/${file}`, 'utf8'))).toEqual([]);
    });
});
