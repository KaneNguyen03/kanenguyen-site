import { EventEmitter } from 'node:events';
import https from 'node:https';
import { Readable } from 'node:stream';
import { standIn } from './stand-in.mjs';

https.request = (options, onResponse) => {
    const req = new EventEmitter();
    let body = '';
    req.write = (chunk) => (body += chunk);
    req.destroy = () => {};
    req.end = (chunk) => {
        if (chunk) body += chunk;
        queueMicrotask(() => {
            if (options.host !== 'api.anthropic.com' || options.path !== '/v1/messages') return req.emit('error', new Error(`the stand-in answers the provider's Messages API only, not ${options.host}`));
            const res = Object.assign(Readable.from([Buffer.from(JSON.stringify(standIn(JSON.parse(body))))]), { statusCode: 200, headers: {} });
            onResponse(res);
        });
    };
    return req;
};
