import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BUDGET = 192081;
const dist = new URL('../dist/', import.meta.url);
const fontHosts = /fonts\.(googleapis|gstatic)\.com/;
const offsite = /^(https?:)?\/\//i;
const failures = [];

const local = (ref, base = dist) => (ref.startsWith('/') ? new URL(`.${ref}`, dist) : new URL(ref, base));
const attrs = (tag) =>
    Object.fromEntries(
        [...tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)].map(([, k, a, b, c]) => [
            k.toLowerCase(),
            a ?? b ?? c,
        ]),
    );
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) => attrs(tag));
const offsiteLoads = (css) =>
    [
        ...[...css.matchAll(/@import\s*(?:url\()?\s*["']?([^"')\s;]+)/gi)].map((m) => m[1]),
        ...[...css.matchAll(/@font-face\s*{[^}]*}/gi)].flatMap(([face]) =>
            [...face.matchAll(/url\(\s*["']?([^"')]+)/gi)].map((m) => m[1]),
        ),
    ].filter((url) => offsite.test(url));

const pages = readdirSync(dist).filter((f) => f.endsWith('.html') && f !== 'app.html');
if (!pages.includes('index.html')) failures.push('index.html: not in dist');

for (const page of pages) {
    const fail = (reason) => failures.push(`${page}: ${reason}`);
    const html = readFileSync(new URL(page, dist), 'utf8');
    const links = tags(html, 'link');
    const rel = (a, word) => new RegExp(`\\b${word}\\b`, 'i').test(a.rel ?? '');
    const scripts = tags(html, 'script').filter((a) => a.type === 'module' && a.src);
    if (scripts.length === 0) fail('no module script');
    const counted = [
        ...new Set([
            ...scripts.map((a) => a.src),
            ...links.filter((a) => rel(a, 'modulepreload') || rel(a, 'stylesheet')).map((a) => a.href),
        ]),
    ];
    for (const a of links) {
        const loads = rel(a, 'preload') && /^(font|style)$/i.test(a.as ?? '');
        if (loads && offsite.test(a.href ?? '')) fail(`preloads ${a.href} from another host`);
    }
    const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
    for (const url of offsiteLoads(inline)) fail(`its inline style loads ${url} from another host`);
    if (fontHosts.test(html)) fail('names fonts.googleapis.com or fonts.gstatic.com');

    console.log(`${page}\n     gzip       raw  file`);
    let gzip = 0;
    let raw = 0;
    const fonts = new Map();
    for (const ref of counted) {
        if (offsite.test(ref)) {
            fail(`loads ${ref} from another host`);
            continue;
        }
        const file = local(ref);
        const bytes = readFileSync(file);
        const text = bytes.toString('utf8');
        const size = execFileSync('gzip', ['-9c', fileURLToPath(file)], { maxBuffer: 1 << 26 }).length;
        gzip += size;
        raw += bytes.length;
        console.log(`${String(size).padStart(9)} ${String(bytes.length).padStart(9)}  ${ref}`);
        if (/ottaeditor/.test(ref)) fail(`the editor chunk is preloaded: ${ref}`);
        if (ref.endsWith('.js') && text.includes('WebGLRenderer')) fail(`three.js is in the first load: ${ref}`);
        if (fontHosts.test(text)) fail(`${ref} names fonts.googleapis.com or fonts.gstatic.com`);
        if (!ref.endsWith('.css')) continue;
        for (const url of offsiteLoads(text)) fail(`${ref} loads ${url} from another host`);
        for (const [, url] of text.matchAll(/url\(\s*["']?([^"')]+\.woff2)/gi)) {
            if (!offsite.test(url)) fonts.set(url, readFileSync(local(url, file)).length);
        }
    }
    console.log(`${String(gzip).padStart(9)} ${String(raw).padStart(9)}  total, budget ${BUDGET} gzipped`);
    if (gzip > BUDGET) fail(`first load ${gzip} bytes gzipped, above the budget of ${BUDGET}`);
    const fontTotal = [...fonts.values()].reduce((sum, n) => sum + n, 0);
    console.log(
        `fonts, apart from the budget: ${fonts.size} .woff2 files, ${fontTotal} bytes named by its stylesheets`,
    );
    for (const [url, size] of fonts) console.log(`${String(size).padStart(9)}  ${url}`);
}

for (const reason of failures) console.log(`first-load: ${reason}`);
process.exitCode = failures.length ? 1 : 0;
