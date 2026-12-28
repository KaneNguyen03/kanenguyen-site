import { createHash } from 'node:crypto';
import http from 'node:http';

/** The site's own hash of one language of a writer post (`coverSha256` in apps/portfolio/worker/lib/blog-writer.ts). */
export const coverSha256 = (postId, language, v, tags) =>
    createHash('sha256')
        .update(JSON.stringify([postId, language, v.slug, v.title, v.excerpt ?? null, v.content ?? null, v.seoMeta ?? null, [...tags].sort()]))
        .digest('hex');

/** The dry run's only way to the site: plain HTTP to 127.0.0.1, and five writer routes, none of which puts a post live. */
export function localSite(base, key) {
    const url = new URL(base);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.href !== `${url.origin}/`) {
        throw new Error(`${base}: the dry run talks only to a local Worker at http://127.0.0.1:<port>/`);
    }
    if (!/^[\x21-\x7e]{32,}$/.test(key)) throw new Error('the writer key must be 32 or more printable characters');
    const call = (method, path, body) =>
        new Promise((resolve, reject) => {
            const req = http.request(
                { host: '127.0.0.1', port: url.port, method, path, agent: false, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } },
                (res) => {
                    const chunks = [];
                    res.on('data', (c) => chunks.push(c));
                    res.on('end', () => {
                        const text = Buffer.concat(chunks).toString('utf8');
                        let answer = text;
                        try {
                            answer = JSON.parse(text);
                        } catch {}
                        resolve({ method, path, status: res.statusCode, answer });
                    });
                },
            );
            req.on('error', reject);
            req.end(body === undefined ? undefined : JSON.stringify(body));
        });
    const post = (id) => `/api/blog-writer/posts/${encodeURIComponent(id)}`;
    return {
        createDraft: (draft) => call('POST', '/api/blog-writer/posts', draft),
        translate: (id, version) => call('POST', `${post(id)}/translation`, version),
        putTags: (id, tags) => call('PUT', `${post(id)}/tags`, { tags }),
        putReport: (id, report) => call('PUT', `${post(id)}/report`, report),
        getReport: (id) => call('GET', `${post(id)}/report`),
    };
}
