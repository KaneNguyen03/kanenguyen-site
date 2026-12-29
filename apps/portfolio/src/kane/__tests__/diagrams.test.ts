import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = `${import.meta.dirname}/../../../public/diagrams`;
const FILES = ['event-driven-aws-sqs-lambda', 'rag-pipelines-langchain', 'nestjs-grpc-microservices'].flatMap((slug) =>
    ['en', 'vi'].flatMap((lang) =>
        ['light', 'dark'].flatMap((theme) => [`${slug}.${lang}.${theme}.svg`, `${slug}.${lang}.${theme}.wide.svg`]),
    ),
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

describe('the 24 diagrams', () => {
    it.each(FILES)('%s is there, and holds SVG only, naming nothing outside itself', (file) => {
        expect(refusals(readFileSync(`${DIR}/${file}`, 'utf8'))).toEqual([]);
    });
});

const CLEAN = readFileSync(`${DIR}/event-driven-aws-sqs-lambda.en.light.svg`, 'utf8');
type Around = { version?: string; prolog?: string; root?: string; end?: string };

function hostile(inside: string, { version = '1.0', prolog = '', root = '', end = '' }: Around = {}) {
    const svg = CLEAN.replace('version="1.0"', () => `version="${version}"`)
        .replace('?>', () => `?>${prolog && `\n${prolog}`}`)
        .replace('<svg', () => `<svg${root}`)
        .replace('<rect width="100%"', () => `${inside && `${inside}\n`}<rect width="100%"`);
    const at = svg.lastIndexOf('</svg>');
    return `${svg.slice(0, at)}${end && `${end}\n`}${svg.slice(at)}`;
}

describe("the hostile drawings the reviews of #28 list as refused, each one of the twelve with that review's change", () => {
    it.each<[string, string, Around?]>([
    ['a-01-script (6499230278)', '<script>alert(1)</script>'],
    ['a-02-svg-prefix-script (6499230278)', '<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(1)</svg:script>'],
    ['a-03-foreignobject (6499230278)', '<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>'],
    ['a-04-onload (6499230278)', '', { root: ' onload="alert(1)"' }],
    ['a-05-mixed-case-OnClick (6499230278)', '<rect width="1" height="1" OnClick="alert(1)"/>'],
    ['a-06-href-javascript (6499230278)', '<a href="javascript:alert(1)"><text x="1" y="1">x</text></a>'],
    ['a-07-href-JavaScript (6499230278)', '<a href="JavaScript:alert(1)"><text x="1" y="1">x</text></a>'],
    ['a-08-href-entity-javascript (6499230278)', '<a href="&#106;avascript:alert(1)"><text x="1" y="1">x</text></a>'],
    ['a-09-xlink-href-other-host (6499230278)', '<a xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="https://elsewhere.example/"><text x="1" y="1">x</text></a>'],
    ['a-10-image-https (6499230278)', '<image href="https://example.com/x.png" width="1" height="1"/>'],
    ['a-11-image-protocol-relative (6499230278)', '<image href="//example.com/x.png" width="1" height="1"/>'],
    ['a-12-use-https (6499230278)', '<use href="https://example.com/s.svg#a"/>'],
    ['a-13-style-attr-url (6499230278)', '<rect width="1" height="1" style="fill:url(https://example.com/p.svg#p)"/>'],
    ['a-14-style-block-url (6499230278)', '<style>rect{fill:url(https://example.com/p.svg#p)}</style>'],
    ['a-15-style-import (6499230278)', '<style>@import url(https://fonts.googleapis.com/css2?family=Geist);</style>'],
    ['a-16-style-font-face (6499230278)', '<style>@font-face{font-family:q;src:local(Arial)}</style>'],
    ['a-17-data-html-script-link (6499989340)', '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=="><text x="1" y="1">x</text></a>'],
    ['a-18-data-svg-script-image (6499989340)', '<image href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxzY3JpcHQ+YWxlcnQoMSk8L3NjcmlwdD48L3N2Zz4=" width="1" height="1"/>'],
    ['a-19-doctype-external-entity (6499989340)', '', { prolog: '<!DOCTYPE svg [<!ENTITY ext SYSTEM "https://example.com/x.ent">]>' }],
    ['a-20-doctype-external-dtd (6499989340)', '', { prolog: '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "https://example.com/svg11.dtd">' }],
    ['a-21-css-escaped-import (6499989340)', '<style>@\\69mport url(htt\\70s://example.com/x.css);</style>'],
    ['a-22-css-escaped-url (6499989340)', '<style>rect{fill:url(htt\\70s://example.com/p.svg#p)}</style>'],
    ['a-23-xhtml-iframe-srcdoc (6499230278)', '<html:iframe xmlns:html="http://www.w3.org/1999/xhtml" srcdoc="&lt;script&gt;parent.alert(\'srcdoc:\'+parent.document.domain)&lt;/script&gt;"/>'],
    ['a-24-xhtml-img-onerror (6499230278)', '<html:img xmlns:html="http://www.w3.org/1999/xhtml" src="x" onerror="alert(1)"/>'],
    ['a-25-set-href-javascript (6499230278)', '<a><set attributeName="href" to="javascript:alert(1)"/><text x="1" y="1">x</text></a>'],
    ['a-26-xml-stylesheet-pi (6499230278)', '', { prolog: '<?xml-stylesheet href="https://example.com/x.css"?>' }],
    ['a-27-href-newline-javascript (6499230278)', '<a href="java&#10;script:alert(1)"><text x="1" y="1">x</text></a>'],
    ['a-28-xhtml-link-stylesheet (6499230278)', '<html:link xmlns:html="http://www.w3.org/1999/xhtml" rel="stylesheet" href="ht&#116;ps://example.com/x.css"/>'],
    ['a-29-image-tab-split-https (6499989340)', '<image href="ht&#9;tps://example.com/x.png" width="1" height="1"/>'],
    ['a-30-image-tab-split-protocol-relative (6499989340)', '<image href="/&#9;/example.com/x.png" width="1" height="1"/>'],
    ['a-31-image-backslash-host (6499989340)', '<image href="\\\\example.com/x.png" width="1" height="1"/>'],
    ['a-32-xhtml-default-ns-iframe-srcdoc (6499989340)', '<iframe xmlns="http://www.w3.org/1999/xhtml" srcdoc="&lt;script&gt;parent.alert(\'srcdoc:\'+parent.document.domain)&lt;/script&gt;"/>'],
    ['a-33-xhtml-default-ns-object-data (6499989340)', '<object xmlns="http://www.w3.org/1999/xhtml" data="data:text/html;base64,PHNjcmlwdD5hbGVydCgnb2JqZWN0OicrZG9jdW1lbnQuZG9tYWluKTwvc2NyaXB0Pg=="/>'],
    ['x-01-pi-same-origin-stylesheet (6499989340)', '', { prolog: '<?xml-stylesheet href="x.css"?>' }],
    ['x-02-image-same-origin (6499989340)', '<image href="/og-image.jpg" width="1" height="1"/>'],
    ['x-03-presentation-attribute-escaped-url (6499989340)', '<rect width="1" height="1" fill="url(htt\\70s://example.com/p.svg#p)"/>'],
    ['x-04-style-url-same-origin (6499989340)', '<style>rect{fill:url(/p.svg#p)}</style>'],
    ['x-05-style-image-set (6499989340)', '<style>rect{fill:image-set("x.png" 1x)}</style>'],
    ['x-06-set-href-data (6499989340)', '<a><set attributeName="href" to="data:text/html,x"/><text x="1" y="1">x</text></a>'],
    ['b-01-values-protocol-relative-image (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><animate attributeName="href" values="#qa;//example.com/v.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['b-02-values-protocol-relative-xlink (6500757317)', '<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#qa" x="0" y="0" width="20" height="20"><animate attributeName="xlink:href" values="#qa;//example.com/w.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['b-03-values-protocol-relative-use (6500757317)', '<use href="#qa"><animate attributeName="href" values="#qa;//example.com/u.svg#x" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></use>'],
    ['b-04-values-protocol-relative-feimage (6500757317)', '<filter id="qaf"><feImage href="#qa"><animate attributeName="href" values="#qa;//example.com/f.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></feImage></filter><rect width="20" height="20" filter="url(#qaf)"/>'],
    ['b-05-values-protocol-relative-tab (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><animate attributeName="href" values="#qa;/&#9;/example.com/t.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['b-06-set-to-same-origin-image (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><set attributeName="href" to="/og-image.jpg" begin="0s"/></image>'],
    ['b-07-set-to-same-origin-api (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><set attributeName="href" to="/api/blog/posts?qa=1" begin="0s"/></image>'],
    ['b-08-values-same-origin-use (6500757317)', '<use href="#qa"><animate attributeName="href" values="#qa;/diagrams/rag-pipelines-langchain.en.light.svg#x" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></use>'],
    ['b-09-set-to-same-origin-link (6500757317)', '<a href="#qa"><set attributeName="href" to="/blog" begin="0s"/><text x="1" y="12">qa-link</text></a>'],
    ['b-10-values-encoded-slashes (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><animate attributeName="href" values="#qa;/%2F%2Fexample.com/e.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['b-11-set-onclick (6500757317)', '<rect id="qa-click" x="0" y="0" width="60" height="60" fill="red"><set attributeName="onclick" to="alert(\'set:\'+document.domain)" begin="0s"/></rect>'],
    ['b-12-animate-onmouseover (6500757317)', '<rect id="qa-hover" x="0" y="0" width="60" height="60" fill="red"><animate attributeName="onmouseover" values="alert(\'anim:\'+document.domain)" begin="0s" dur="10s" fill="freeze"/></rect>'],
    ['b-13-set-onclick-xlink-ns (6500757317)', '<rect id="qa-click" x="0" y="0" width="60" height="60" fill="red"><set attributeName="ONCLICK" to="alert(\'upper:\'+document.domain)" begin="0s"/></rect>'],
    ['b-14-xml-base-other-host (6499989340)', '<g xml:base="//example.com/b/"><image href="#qa" x="0" y="0" width="1" height="1"/></g>'],
    ['b-15-xml-base-path-plus-set (6500757317)', '<g xml:base="/qa-base/"><image href="#qa" x="0" y="0" width="20" height="20"><set attributeName="href" to="rel.png" begin="0s"/></image></g>'],
    ['b-16-undeclared-entity (6499989340)', '<text x="1" y="12">&qa;</text>'],
    ['b-17-xml11-c0-before-slashes (6499989340)', '<image href="#qa" x="0" y="0" width="20" height="20"><animate attributeName="href" values="#qa;&#1;//example.com/c.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>', { version: '1.1', prolog: '<!--qa-->' }],
    ['b-18-values-ftp (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><animate attributeName="href" values="#qa;ftp://example.com/x.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['b-19-values-javascript (6499989340)', '<a href="#qa"><animate attributeName="href" values="#qa;javascript:alert(1)" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/><text x="1" y="12">x</text></a>'],
    ['b-20-set-fill-url-other-host (6499989340)', '<rect width="9" height="9"><set attributeName="fill" to="url(//example.com/p.svg#p)" begin="0s"/></rect>'],
    ['b-21-set-entity-slashes (6499989340)', '<image href="#qa" x="0" y="0" width="20" height="20"><set attributeName="href" to="&#47;&#47;example.com/n.png" begin="0s"/></image>'],
    ['b-22-svg-handler-element (6499989340)', '<handler xmlns:ev="http://www.w3.org/2001/xml-events" ev:event="load" type="application/ecmascript">alert(\'handler\')</handler>'],
    ['b-24-svg-ns-script-cased (6499989340)', '<SCRIPT>alert(\'cased\')</SCRIPT>'],
    ['b-26-requiredExtensions-url (6499989340)', '<g requiredExtensions="http://example.com/ext"><rect width="1" height="1"/></g>'],
    ['b-28-style-webkit-image-set (6499989340)', '<style>rect{background:-webkit-image-set("x.png" 1x)}</style>'],
    ['b-29-style-import-string (6499989340)', '<style>@import "//example.com/i.css";</style>'],
    ['b-30-xml-base-same-origin-file-fragment (6500757317)', '<g xml:base="/og-image.jpg"><image href="#qa" x="0" y="0" width="20" height="20"/></g>'],
    ['b-31-xml-base-same-origin-svg-use (6500757317)', '<g xml:base="/diagrams/rag-pipelines-langchain.en.light.svg"><use href="#rag-pipelines-langchain-en-light-arrow"/></g>'],
    ['e-01-set-onclick (6500757317)', '', { end: '<rect id="qa-click" x="0" y="0" width="60" height="60" fill="red"><set attributeName="onclick" to="alert(\'set:\'+document.domain)" begin="0s"/></rect>' }],
    ['e-02-animate-onmouseover (6500757317)', '', { end: '<rect id="qa-hover" x="0" y="0" width="60" height="60" fill="red"><animate attributeName="onmouseover" values="alert(\'anim:\'+document.domain)" begin="0s" dur="10s" fill="freeze"/></rect>' }],
    ['e-03-set-onclick-upper (6500757317)', '', { end: '<rect id="qa-click" x="0" y="0" width="60" height="60" fill="red"><set attributeName="ONCLICK" to="alert(\'upper:\'+document.domain)" begin="0s"/></rect>' }],
    ['e-04-set-href-same-origin-link-click (6500757317)', '', { end: '<a id="qa-click" href="#qa"><set attributeName="href" to="/blog?qa=link" begin="0s"/><rect x="0" y="0" width="60" height="60" fill="red"/></a>' }],
    ['e-05-values-protocol-relative-link-click (6500757317)', '', { end: '<a id="qa-click" href="#qa"><animate attributeName="href" values="#qa;//example.com/l" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/><rect x="0" y="0" width="60" height="60" fill="red"/></a>' }],
    ['c-02-upper-case-ANIMATE (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><ANIMATE attributeName="href" values="#qa;//example.com/c2.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['c-03-mixed-case-Set (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><Set attributeName="href" to="/og-image.jpg" begin="0s"/></image>'],
    ['c-04-svg-prefix-animate (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><s:animate xmlns:s="http://www.w3.org/2000/svg" attributeName="href" values="#qa;//example.com/c4.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['c-05-smil-namespace-animate (6500757317)', '<image href="#qa" x="0" y="0" width="20" height="20"><m:animate xmlns:m="urn:qa:smil" attributeName="href" values="#qa;//example.com/c5.png" begin="0s" dur="0.2s" fill="freeze" calcMode="discrete"/></image>'],
    ['c-06-animatecolor (6500757317)', '<rect width="9" height="9" fill="#fff"><animateColor attributeName="fill" from="#fff" to="#000" dur="1s"/></rect>'],
    ['c-07-xml-BASE-upper (6500757317)', '<g xml:BASE="/qa-base/"><image href="#qa" x="0" y="0" width="1" height="1"/></g>'],
    ['c-08-other-vocabulary-base (6500757317)', '<g xmlns:q="urn:qa" q:base="/qa-base/"><rect width="1" height="1"/></g>'],
    ['c-09-plain-base-attribute (6500757317)', '<g base="/qa-base/"><rect width="1" height="1"/></g>'],
    ])('refuses %s', (_, inside, around) => {
        expect(refusals(hostile(inside, around))).not.toEqual([]);
    });
});
