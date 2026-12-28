import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { test } from 'node:test';
import { localSite } from '../lib/site.mjs';

test('the dry run talks to the site only through five writer routes on 127.0.0.1, and holds no publish code', async (t) => {
    const key = 'k'.repeat(40);
    for (const base of ['https://site.example/', 'http://localhost:3007/', 'http://127.0.0.1/', 'http://127.0.0.1:3007/api/', 'http://203.0.113.5:3007/', 'http://u@127.0.0.1:3007/']) {
        assert.throws(() => localSite(base, key), /only to a local Worker/, base);
    }
    assert.throws(() => localSite('http://127.0.0.1:3007/', 'short'), /32 or more/);
    const calls = [];
    t.mock.method(http, 'request', (options, onResponse) => {
        calls.push([options.host, options.method, options.path, options.headers.Authorization === `Bearer ${key}`]);
        const res = Object.assign(new EventEmitter(), { statusCode: 200 });
        return { on() {}, end: () => (onResponse(res), res.emit('data', Buffer.from('{"ok":true}')), res.emit('end')) };
    });
    const site = localSite('http://127.0.0.1:3007/', key);
    const answers = [await site.createDraft({}), await site.translate('p1', {}), await site.putTags('p/1', []), await site.putReport('p1', {}), await site.getReport('p1')];
    assert.deepEqual(answers.map((a) => [a.status, a.answer]), Array(5).fill([200, { ok: true }]));
    assert.deepEqual(calls, [
        ['127.0.0.1', 'POST', '/api/blog-writer/posts', true],
        ['127.0.0.1', 'POST', '/api/blog-writer/posts/p1/translation', true],
        ['127.0.0.1', 'PUT', '/api/blog-writer/posts/p%2F1/tags', true],
        ['127.0.0.1', 'PUT', '/api/blog-writer/posts/p1/report', true],
        ['127.0.0.1', 'GET', '/api/blog-writer/posts/p1/report', true],
    ]);
    const code = ['dry-run.mjs', ...readdirSync(new URL('../lib/', import.meta.url)).map((f) => `lib/${f}`)].map((f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n');
    assert.doesNotMatch(code, /\/(?:publish|disable)\b/);
});
