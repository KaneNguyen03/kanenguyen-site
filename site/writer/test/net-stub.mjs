import dns from 'node:dns';
import { EventEmitter } from 'node:events';
import { appendFileSync, readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';

const scenario = JSON.parse(readFileSync(process.env.WRITER_TEST_NET, 'utf8'));
const page = `<html><head><title>Notes</title></head><body><p>${'Plain release notes. '.repeat(20)}</p></body></html>`;

dns.promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
const fake = (scheme) => (options, onResponse) => {
    const req = new EventEmitter();
    req.destroy = () => {};
    req.end = (body) =>
        queueMicrotask(() => {
            const url = `${scheme}://${options.headers.Host ?? `${options.host}:${options.port}`}${options.path}`;
            appendFileSync(scenario.log, `${JSON.stringify({ method: options.method, url, headers: options.headers, ...(body === undefined ? {} : { body: String(body) }) })}\n`);
            const answer = scenario.answers[url] ?? (url.endsWith('/robots.txt') ? { status: 404 } : { status: 200, body: page });
            const res = Object.assign(Readable.from([Buffer.from(answer.body ?? '')]), { statusCode: answer.status, headers: { 'content-type': 'text/html', ...answer.headers } });
            onResponse?.(res);
            req.emit('response', res);
        });
    return req;
};
https.request = fake('https');
http.request = fake('http');
