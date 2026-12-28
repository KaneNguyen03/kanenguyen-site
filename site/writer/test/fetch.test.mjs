import assert from 'node:assert/strict';
import dns from 'node:dns';
import { EventEmitter } from 'node:events';
import https from 'node:https';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { fetchUrl, isPublicAddress, matchEntry, newRun, robotsAllows, robotsVerdict } from '../lib/fetch.mjs';
import { config, entries } from './fixtures.mjs';

const small = { ...config, max_bytes: 1000, timeout_ms: 20_000 };
const PUBLIC = '93.184.216.34';
const ip = (...octets) => octets.join('.');
const v6 = (...groups) => groups.join(':');
const page = { status: 200, headers: { 'content-type': 'text/html' }, body: 'hello' };

function network(t, { answers = {}, robots = {}, serve = () => page }) {
    const lookups = [];
    const requests = [];
    t.mock.method(dns.promises, 'lookup', async (host) => {
        lookups.push(host);
        const answer = typeof answers[host] === 'function' ? answers[host](lookups.filter((h) => h === host).length) : (answers[host] ?? PUBLIC);
        return [answer].flat().map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
    });
    t.mock.method(https, 'request', (options) => {
        requests.push(options);
        const req = new EventEmitter();
        req.destroy = (error) => {
            if (!req.destroyed && error) req.emit('error', error);
            req.destroyed = true;
        };
        options.signal?.addEventListener('abort', () => req.destroy(new Error('aborted')));
        req.end = () =>
            queueMicrotask(() => {
                const url = `https://${options.headers.Host}${options.path}`;
                const answer = url.endsWith('/robots.txt') ? (robots[options.servername] ?? { status: 404, body: '' }) : serve(url, options);
                if (answer === 'never') return;
                if (answer.socket) {
                    const socket = Object.assign(new EventEmitter(), { remoteAddress: answer.socket });
                    req.emit('socket', socket);
                    socket.emit('connect');
                    if (req.destroyed) return;
                }
                const res = answer.stream ?? Readable.from([answer.body ?? ''].flat().map((b) => Buffer.from(b)));
                Object.assign(res, { statusCode: answer.status, headers: answer.headers ?? {} });
                req.emit('response', res);
            });
        return req;
    });
    return { lookups, requests, documents: () => requests.filter((r) => !r.path.endsWith('/robots.txt')) };
}

const get = (url, run = newRun(entries, small)) => fetchUrl(url, 'document', run);
const URL_OK = 'https://alpha.example/notes/widgets-two';

test('isPublicAddress refuses private, loopback, link-local, mapped and special addresses', () => {
    const refused = ['0.0.0.0', ip(10, 1, 2, 3), ip(100, 64, 0, 1), '127.0.0.1', '127.255.0.9', ip(169, 254, 169, 254), ip(172, 16, 0, 1), ip(172, 31, 255, 255), '192.0.0.8', '192.0.2.1', ip(192, 168, 1, 1), '198.18.0.1', '198.51.100.7', '203.0.113.9', '224.0.0.1', '240.0.0.1', '255.255.255.255',
        '::', '::1', '::ffff:127.0.0.1', '::ffff:7f00:1', `::ffff:${ip(10, 0, 0, 1)}`, '::ffff:8.8.8.8', '::127.0.0.1', '64:ff9b::a00:1', '100::1', v6('fc00', '', '1'), v6('fd12', '3456', '', '1'), v6('fe80', '', '1'), v6('fe80', '', '1%eth0'), 'fec0::1', 'ff02::1', '2001::1', '2001:db8::1', '2002:a00:1::1', 'localhost', 'not an address'];
    const allowed = [PUBLIC, '8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700::1111', '2a00:1450:4001::1'];
    assert.deepEqual(refused.filter(isPublicAddress), []);
    assert.deepEqual(allowed.filter((a) => !isPublicAddress(a)), []);
});

test('matchEntry: C01\'s rule for one link', () => {
    const cases = {
        [URL_OK]: null,
        'https://beta.example/r/2.0?tab=notes': null,
        'http://alpha.example/notes/a': 'is not https',
        'ftp://alpha.example/notes/a': 'is not https',
        'https://alpha.example:8443/notes/a': 'has a port',
        'https://alpha.example:443/notes/a': 'is not in canonical form (https://alpha.example/notes/a)',
        'https://ALPHA.example/notes/a': 'is not in canonical form (https://alpha.example/notes/a)',
        'https://alpha.example/notes/../notes/a': 'is not in canonical form (https://alpha.example/notes/a)',
        'https://u:p@alpha.example/notes/a': 'has a user part',
        'https://:p@alpha.example/notes/a': 'has a user part',
        'https://evilalpha.example/notes/a': 'matches no enabled entry',
        'https://alpha.example/notes/a#x': 'has a fragment',
        'https://alpha.example/notes/a#': 'has a fragment',
        'https://alpha.example/notes/a?b=1': 'has a query its entry does not allow',
        'https://beta.example/r/2.0?tab=1': 'has a query its entry does not allow',
        'https://alpha.example/notes/a/b': 'matches no enabled entry',
        'https://alpha.example.evil.example/notes/a': 'matches no enabled entry',
        'https://alpha.example./notes/a': 'matches no enabled entry',
        'https://off.example/page': 'matches no enabled entry',
        'https://127.0.0.1/notes/a': 'matches no enabled entry',
        'https://[::1]/notes/a': 'matches no enabled entry',
        'not a url': 'is not a URL',
    };
    for (const [url, problem] of Object.entries(cases)) assert.equal(matchEntry(url, entries).problem ?? null, problem, url);
    const twice = [...entries, { ...entries[0], id: 'alpha-again' }];
    assert.equal(matchEntry(URL_OK, twice).problem, 'matches 2 enabled entries');
});

test('robots.txt: the agent\'s own group, else *, longest match, allow on a tie, * and $', () => {
    const text = 'User-agent: other\nDisallow: /\n\nUser-agent: *\nDisallow: /notes/\nAllow: /notes/open-\nDisallow: /*.atom$\nDisallow:\n';
    const ua = config.user_agent;
    assert.equal(robotsAllows(text, ua, '/notes/a'), false);
    assert.equal(robotsAllows(text, ua, '/notes/open-a'), true);
    assert.equal(robotsAllows(text, ua, '/r/feed.atom'), false);
    assert.equal(robotsAllows(text, ua, '/r/feed.atom?x'), true);
    assert.equal(robotsAllows(text, ua, '/elsewhere'), true);
    assert.equal(robotsAllows(`User-agent: ${ua.split('/')[0].toUpperCase()}\nDisallow: /notes/a\n\n${text}`, ua, '/notes/b'), true);
    assert.equal(robotsAllows('User-agent: *\nAllow: /a\nDisallow: /a\n', ua, '/a'), true);
    assert.equal(robotsVerdict({ status: 404, text: '' }, ua, '/x'), true);
    assert.equal(robotsVerdict({ status: 503, text: '' }, ua, '/x'), false);
    assert.equal(robotsVerdict({ status: 301, text: '' }, ua, '/x'), false);
    assert.equal(robotsVerdict({ status: 0, text: '' }, ua, '/x'), false);
});

test('a public name is fetched by the address it was checked at, with the configured agent and nothing else', async (t) => {
    const net = network(t, {});
    const answer = await get(URL_OK);
    assert.equal(answer.status, 200);
    assert.equal(answer.body.toString(), 'hello');
    const [request] = net.documents();
    assert.equal(request.host, PUBLIC);
    assert.equal(request.servername, 'alpha.example');
    assert.equal(request.method, 'GET');
    assert.equal(request.port, 443);
    assert.equal(request.agent, false);
    assert.deepEqual(request.headers, { Host: 'alpha.example', 'User-Agent': config.user_agent, Accept: '*/*', 'Accept-Encoding': 'identity' });
});

test('the fetcher\'s name is C34\'s string, and robots.txt is read for the part before its first slash', () => {
    assert.equal(config.user_agent, 'kanenguyen-writer/1.0 (+https://kanenguyen.com)');
    assert.equal(robotsAllows('User-agent: kanenguyen-writer\nDisallow: /\n\nUser-agent: *\nAllow: /\n', config.user_agent, '/x'), false);
});

for (const [name, url, message] of [
    ['a URL on no enabled entry', 'https://elsewhere.example/notes/a', /matches no enabled entry/],
    ['a scheme other than https', 'http://alpha.example/notes/a', /is not https/],
    ['a port', 'https://alpha.example:8443/notes/a', /has a port/],
    ['a user part', 'https://u@alpha.example/notes/a', /has a user part/],
    ['a query', 'https://alpha.example/notes/a?x=1', /has a query/],
    ['an IP address', 'https://127.0.0.1/notes/a', /matches no enabled entry/],
]) {
    test(`refused before any lookup or request: ${name}`, async (t) => {
        const net = network(t, {});
        await assert.rejects(get(url), message);
        assert.deepEqual([net.lookups, net.requests], [[], []]);
    });
}

for (const [name, answer] of [
    ['a private address', ip(10, 0, 0, 7)],
    ['a loopback address', '127.0.0.1'],
    ['a link-local address', ip(169, 254, 169, 254)],
    ['an IPv6 loopback address', '::1'],
    ['an IPv4-mapped loopback address', '::ffff:127.0.0.1'],
    ['an IPv6 unique local address', v6('fd00', '', '5')],
    ['a public and a private address at once', [PUBLIC, ip(192, 168, 0, 2)]],
]) {
    test(`refused through DNS: ${name}`, async (t) => {
        const net = network(t, { answers: { 'alpha.example': answer } });
        await assert.rejects(get(URL_OK), /not a public address/);
        assert.deepEqual(net.documents(), []);
    });
}

test('a name that answers public and then private: each hop is looked up once and connected to by that address', async (t) => {
    const net = network(t, {
        answers: { 'alpha.example': (n) => (n <= 2 ? PUBLIC : '127.0.0.1') },
        serve: (url) => (url.endsWith('/notes/widgets-two') ? { status: 302, headers: { location: '/notes/next' } } : page),
    });
    await assert.rejects(get(URL_OK), /alpha\.example resolves to 127\.0\.0\.1, not a public address/);
    assert.deepEqual(net.documents().map((r) => [r.host, r.path]), [[PUBLIC, '/notes/widgets-two']]);
    assert.deepEqual(net.lookups, ['alpha.example', 'alpha.example', 'alpha.example']);
});

for (const [name, location, message] of [
    ['to a private address', 'https://beta.example/r/1.0', /beta\.example resolves to [\d.]+, not a public address/],
    ['to http', 'http://alpha.example/notes/b', /is not https/],
    ['to a path off the list', '/elsewhere', /matches no enabled entry/],
    ['to a loopback address', 'https://127.0.0.1/notes/b', /matches no enabled entry/],
]) {
    test(`a redirect ${name} is checked again and refused`, async (t) => {
        network(t, { answers: { 'beta.example': ip(10, 9, 9, 9) }, serve: (url) => (url === URL_OK ? { status: 301, headers: { location } } : page) });
        await assert.rejects(get(URL_OK), message);
    });
}

for (const [hops, settles] of [[5, true], [6, false]]) {
    test(`a chain of ${hops} redirects is ${settles ? 'followed' : 'refused'}: at most 5`, async (t) => {
        network(t, { serve: (url) => { const n = Number(/hop-(\d+)$/.exec(url)?.[1] ?? 0); return n < hops ? { status: 302, headers: { location: `/notes/hop-${n + 1}` } } : page; } });
        if (settles) assert.equal((await get(URL_OK)).redirects.length, 5);
        else await assert.rejects(get(URL_OK), /redirects more than 5 times/);
    });
}

test('a redirect\'s body is not read: its answer is closed at once, and the call settles', async (t) => {
    let sent = 0;
    const endless = new Readable({ read() { setImmediate(() => { sent += 100; if (!this.destroyed) this.push(Buffer.alloc(100)); }); } });
    t.after(() => endless.destroy());
    network(t, { serve: (url) => (url === URL_OK ? { status: 302, headers: { location: '/notes/next' }, stream: endless } : page) });
    assert.equal((await get(URL_OK)).final_url, 'https://alpha.example/notes/next');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(endless.destroyed, true);
    assert.ok(sent <= small.max_bytes, `${sent} bytes of the redirect's body read`);
});

test('a body past the size cap is refused, announced or not', async (t) => {
    network(t, { serve: (url) => (url.endsWith('-two') ? { status: 200, headers: { 'content-length': '1001' }, body: 'x' } : { status: 200, body: ['x'.repeat(600), 'x'.repeat(600)] }) });
    await assert.rejects(get(URL_OK), /announces 1001 bytes, over the 1000-byte cap/);
    await assert.rejects(get('https://alpha.example/notes/b'), /passed the 1000-byte cap/);
});

test('a wait past the time cap is refused, on fake timers, and the request is closed', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const net = network(t, { serve: () => 'never' });
    const pending = get(URL_OK);
    while (net.documents().length === 0) await new Promise((resolve) => setImmediate(resolve));
    t.mock.timers.tick(19_999);
    let settled = false;
    pending.catch(() => {}).finally(() => (settled = true));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(settled, false);
    t.mock.timers.tick(1);
    await assert.rejects(pending, /no full answer within 20000 ms/);
    assert.equal(net.documents()[0].signal.aborted, true);
});

test('a path the host\'s robots.txt disallows is refused, with no request for it', async (t) => {
    const net = network(t, { robots: { 'alpha.example': { status: 200, body: 'User-agent: *\nDisallow: /notes/' } } });
    await assert.rejects(get(URL_OK), /is disallowed by robots\.txt/);
    assert.deepEqual(net.documents(), []);
});

test('a feed is read only where its host\'s robots.txt allows it', async (t) => {
    const net = network(t, { robots: { 'alpha.example': { status: 200, body: 'User-agent: *\nDisallow: /feed.xml\n' } } });
    await assert.rejects(fetchUrl('https://alpha.example/feed.xml', 'feed', newRun(entries, small)), /is disallowed by robots\.txt/);
    assert.deepEqual(net.documents(), []);
});

test('a robots.txt that fails disallows the host, and a host that refused is not asked again in the run', async (t) => {
    const net = network(t, { robots: { 'alpha.example': { status: 503 } }, serve: () => ({ status: 429, body: 'slow down' }) });
    const run = newRun(entries, small);
    await assert.rejects(get(URL_OK, run), /alpha\.example/);
    assert.equal((await get('https://beta.example/r/2.0', run)).status, 429);
    await assert.rejects(get('https://beta.example/r/3.0', run), /beta\.example refused an earlier request in this run/);
    assert.equal(net.documents().length, 1);
});

for (const status of [403, 429]) {
    test(`a host whose robots.txt answered ${status} is not asked for the document`, async (t) => {
        const net = network(t, { robots: { 'alpha.example': { status } } });
        await assert.rejects(get(URL_OK), /alpha\.example refused an earlier request in this run/);
        assert.deepEqual(net.documents(), []);
    });
}

test('a compressed answer that was not asked for, or a socket at another address, is refused', async (t) => {
    const encoding = { '/notes/widgets-two': 'gzip', '/notes/br': 'br', '/notes/deflate': 'deflate' };
    network(t, { serve: (url, o) => (encoding[o.path] ? { status: 200, headers: { 'content-encoding': encoding[o.path] }, body: 'x' } : { ...page, socket: '127.0.0.1' }) });
    for (const [path, name] of Object.entries(encoding)) await assert.rejects(get(`https://alpha.example${path}`), new RegExp(`content encoding ${name} was not asked for`));
    await assert.rejects(get('https://alpha.example/notes/b'), /connected to 127\.0\.0\.1, not 93\.184\.216\.34/);
});

test('feeds, licence pages and robots.txt are fetched only at their exact allowed addresses', async (t) => {
    network(t, {});
    const run = newRun(entries, small);
    assert.equal((await fetchUrl('https://alpha.example/feed.xml', 'feed', run)).status, 200);
    assert.equal((await fetchUrl('https://alpha.example/licence', 'licence', run)).status, 200);
    await assert.rejects(fetchUrl('https://off.example/feed.xml', 'feed', run), /is not an allowed feed address/);
    await assert.rejects(fetchUrl('https://alpha.example/feed.xml?x=1', 'feed', run), /is not an allowed feed address/);
    await assert.rejects(fetchUrl('https://alpha.example/other', 'licence', run), /is not an allowed licence address/);
    await assert.rejects(fetchUrl('https://elsewhere.example/robots.txt', 'robots', run), /is not an allowed robots address/);
});
