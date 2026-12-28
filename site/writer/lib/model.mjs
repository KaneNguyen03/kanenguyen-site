import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import https from 'node:https';

/** The provider's Messages API (https://platform.claude.com/docs/en/api/messages.md), read on 28 December 2026. */
const HOST = 'api.anthropic.com';
const PATH = '/v1/messages';
const VERSION = '2026-10-21';
const MAX_REPLY_BYTES = 4 * 1024 * 1024;

/** One key from a regular file of at most 4 KiB, opened without blocking, so a pipe or a device is refused before it is read. */
export function readKey(file) {
    const fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK);
    try {
        const stat = fstatSync(fd);
        if (!stat.isFile() || stat.size > 4096) throw new Error('the key file is not a regular file of at most 4 KiB');
        const bytes = Buffer.alloc(stat.size);
        readSync(fd, bytes, 0, stat.size, 0);
        const key = bytes.toString('utf8').trim();
        if (!/^[\x21-\x7e]{20,}$/.test(key)) throw new Error('the key file does not hold one key');
        return key;
    } finally {
        closeSync(fd);
    }
}

/**
 * The second model's client: one HTTPS POST to the provider's API host, with the key in `x-api-key` only. No proxy,
 * no redirect, no base address: the host is fixed here, the request makes its own agent, and a 3xx is an error.
 * It answers `{ status, message }`, or `{ status, error, retry, wait_s }`; every text it gives has the key struck out.
 */
export function checker(keyFile, { timeout_ms: timeout, retry_after_max_s: waitCap }) {
    const key = readKey(keyFile);
    const clean = (s) => String(s).split(key).join('[key]');
    return (body) =>
        new Promise((resolve) => {
            const json = JSON.stringify(body);
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            const done = (answer) => {
                clearTimeout(timer);
                resolve(answer);
            };
            const req = https.request(
                {
                    host: HOST,
                    port: 443,
                    servername: HOST,
                    method: 'POST',
                    path: PATH,
                    agent: false,
                    rejectUnauthorized: true,
                    signal: controller.signal,
                    headers: { 'x-api-key': key, 'anthropic-version': VERSION, 'content-type': 'application/json', 'content-length': Buffer.byteLength(json) },
                },
                (res) => {
                    const status = res.statusCode;
                    if (status >= 300 && status < 400) {
                        res.destroy();
                        return done({ status, error: `answered ${status}, which is not followed` });
                    }
                    const chunks = [];
                    let size = 0;
                    res.on('data', (chunk) => {
                        size += chunk.length;
                        if (size > MAX_REPLY_BYTES) {
                            res.destroy();
                            done({ status, error: `the reply passed ${MAX_REPLY_BYTES} bytes`, retry: true });
                        } else chunks.push(chunk);
                    });
                    res.on('error', (error) => done({ status, error: clean(error.message), retry: true }));
                    res.on('end', () => {
                        let reply = null;
                        try {
                            reply = JSON.parse(clean(Buffer.concat(chunks).toString('utf8')), (_, v) => (typeof v === 'string' ? clean(v) : v));
                        } catch {}
                        if (status === 200) return done(reply ? { status, message: reply } : { status, error: 'the reply is not JSON', retry: true });
                        const what = clean(`answered ${status}${reply?.error?.type ? ` ${reply.error.type}` : ''}${reply?.error?.message ? `: ${reply.error.message}` : ''}`).slice(0, 300);
                        const wait = Number(res.headers['retry-after']);
                        if (status === 429) return done({ status, error: what, retry: Number.isFinite(wait) && wait >= 0 && wait <= waitCap, wait_s: wait });
                        done({ status, error: what, retry: status >= 500 });
                    });
                },
            );
            req.on('error', (error) => done({ status: null, error: controller.signal.aborted ? `no full answer within ${timeout} ms` : clean(error.message), retry: true }));
            req.end(json);
        });
}
