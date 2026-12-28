import dns from 'node:dns';
import https from 'node:https';
import net from 'node:net';

export class Refusal extends Error {}

/** GitHub's REST API asks for these two headers: https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api */
export const GITHUB_API = { host: 'api.github.com', headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10' } };

const V4_NOT_PUBLIC = [
    [[0, 0, 0, 0], 8], [[10, 0, 0, 0], 8], [[100, 64, 0, 0], 10], [[127, 0, 0, 0], 8], [[169, 254, 0, 0], 16],
    [[172, 16, 0, 0], 12], [[192, 0, 0, 0], 24], [[192, 0, 2, 0], 24], [[192, 88, 99, 0], 24], [[192, 168, 0, 0], 16],
    [[198, 18, 0, 0], 15], [[198, 51, 100, 0], 24], [[203, 0, 113, 0], 24], [[224, 0, 0, 0], 4], [[240, 0, 0, 0], 4],
];
const octets = (parts) => parts.reduce((n, octet) => n * 256 + Number(octet), 0);
const v4 = (address) => octets(address.split('.'));
const inV4 = (n, [base, bits]) => Math.floor(n / 2 ** (32 - bits)) === Math.floor(octets(base) / 2 ** (32 - bits));

function v6Groups(address) {
    let s = address.toLowerCase().replace(/%.*$/, '');
    const tail4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
    if (tail4) {
        const n = v4(tail4[1]);
        s = `${s.slice(0, tail4.index)}${Math.floor(n / 65536).toString(16)}:${(n % 65536).toString(16)}`;
    }
    const [head, tail] = s.split('::');
    const h = head ? head.split(':') : [];
    const t = tail ? tail.split(':') : [];
    return (tail === undefined ? h : [...h, ...Array(8 - h.length - t.length).fill('0'), ...t]).map((g) => parseInt(g, 16));
}

/** Only global unicast addresses: IPv4 outside every special-purpose range, IPv6 inside 2000::/3 less its special blocks. */
export function isPublicAddress(address) {
    if (net.isIPv4(address)) return !V4_NOT_PUBLIC.some((range) => inV4(v4(address), range));
    if (!net.isIPv6(address)) return false;
    const [a, b] = v6Groups(address);
    if (a >> 13 !== 1) return false;
    return !((a === 0x2001 && (b < 0x200 || b === 0xdb8)) || a === 0x2002);
}

function urlProblem(href) {
    let url;
    try {
        url = new URL(href);
    } catch {
        return 'is not a URL';
    }
    if (url.href !== href) return `is not in canonical form (${url.href})`;
    if (url.protocol !== 'https:') return 'is not https';
    if (url.username || url.password) return 'has a user part';
    if (url.port) return 'has a port';
    if (href.includes('#')) return 'has a fragment';
    return null;
}

/** C01's rule for a link: canonical https, no user part, port or fragment, a query only where the entry allows it, and exactly one enabled entry. */
export function matchEntry(href, entries) {
    const problem = urlProblem(href);
    if (problem) return { problem };
    const url = new URL(href);
    const hits = entries.filter((e) => e.enabled && e.host === url.hostname && new RegExp(`^(?:${e.path})$`).test(url.pathname));
    if (hits.length !== 1) return { problem: hits.length ? `matches ${hits.length} enabled entries` : 'matches no enabled entry' };
    const [entry] = hits;
    if (href.includes('?') && !(entry.query && new RegExp(`^(?:${entry.query})$`).test(url.search.slice(1)))) {
        return { problem: 'has a query its entry does not allow' };
    }
    return { entry };
}

function allowedProblem(href, kind, entries) {
    if (kind === 'document') return matchEntry(href, entries).problem ?? null;
    const problem = urlProblem(href);
    if (problem) return problem;
    const url = new URL(href);
    const hosts = new Set(entries.flatMap((e) => [e.host, e.feed && new URL(e.feed).hostname, new URL(e.licence_url).hostname]));
    const allowed =
        kind === 'feed' ? entries.some((e) => e.enabled && e.feed === href)
        : kind === 'licence' ? entries.some((e) => e.licence_url === href)
        : kind === 'robots' && url.pathname === '/robots.txt' && !href.includes('?') && hosts.has(url.hostname);
    return allowed ? null : `is not an allowed ${kind} address`;
}

function robotsPattern(pattern) {
    const anchored = pattern.endsWith('$');
    const body = (anchored ? pattern.slice(0, -1) : pattern)
        .split('*')
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('.*');
    return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

/** robots.txt as RFC 9309 reads it (https://www.rfc-editor.org/rfc/rfc9309): the agent's groups, else `*`; the longest match wins, allow on a tie. */
export function robotsAllows(text, userAgent, path) {
    const token = userAgent.split('/')[0].toLowerCase();
    const groups = [];
    let group = null;
    let inAgents = false;
    for (const line of text.split(/\r\n|\r|\n/)) {
        const m = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(line.replace(/#.*/, ''));
        if (!m) continue;
        const key = m[1].toLowerCase();
        if (key === 'user-agent') {
            if (!inAgents) groups.push((group = { agents: [], rules: [] }));
            group.agents.push(m[2].toLowerCase());
            inAgents = true;
            continue;
        }
        inAgents = false;
        if (group && (key === 'allow' || key === 'disallow') && m[2]) group.rules.push({ allow: key === 'allow', pattern: m[2] });
    }
    const own = groups.filter((g) => g.agents.includes(token));
    let best = null;
    for (const rule of (own.length ? own : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules)) {
        if (!robotsPattern(rule.pattern).test(path)) continue;
        if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow)) best = rule;
    }
    return !best || best.allow;
}

/** A robots.txt answer as RFC 9309 section 2.3.1 takes it: 2xx is read, 4xx allows everything, anything else disallows everything. */
export function robotsVerdict(record, userAgent, path) {
    if (record.status >= 200 && record.status < 300) return robotsAllows(record.text, userAgent, path);
    return record.status >= 400 && record.status < 500;
}

async function publicAddress(hostname) {
    if (net.isIP(hostname.replace(/^\[|\]$/g, ''))) throw new Refusal(`${hostname} is an address, not a name`);
    const found = await dns.promises.lookup(hostname, { all: true, verbatim: true });
    const bad = found.find((a) => !isPublicAddress(a.address));
    if (bad || !found.length) throw new Refusal(`${hostname} resolves to ${bad?.address ?? 'nothing'}, not a public address`);
    return found.find((a) => a.family === 4) ?? found[0];
}

function talk(url, address, config, signal) {
    return new Promise((resolve, reject) => {
        const req = https.request({
            host: address.address,
            family: address.family,
            servername: url.hostname,
            port: 443,
            method: 'GET',
            path: url.pathname + url.search,
            agent: false,
            signal,
            headers: { Host: url.host, 'User-Agent': config.user_agent, Accept: '*/*', 'Accept-Encoding': 'identity', ...(url.hostname === GITHUB_API.host ? GITHUB_API.headers : {}) },
        });
        const stop = (error) => {
            req.destroy(error);
            reject(error);
        };
        req.on('error', reject);
        req.on('socket', (socket) =>
            socket.on('connect', () => {
                if (socket.remoteAddress !== address.address) stop(new Refusal(`connected to ${socket.remoteAddress}, not ${address.address}`));
            }),
        );
        req.on('response', (res) => {
            const headers = res.headers;
            if (res.statusCode >= 300 && res.statusCode < 400) {
                res.destroy();
                return resolve({ status: res.statusCode, headers, body: Buffer.alloc(0) });
            }
            if (headers['content-encoding'] && headers['content-encoding'] !== 'identity') {
                return stop(new Refusal(`content encoding ${headers['content-encoding']} was not asked for`));
            }
            if (Number(headers['content-length']) > config.max_bytes) {
                return stop(new Refusal(`announces ${headers['content-length']} bytes, over the ${config.max_bytes}-byte cap`));
            }
            const chunks = [];
            let size = 0;
            res.on('data', (chunk) => {
                size += chunk.length;
                if (size > config.max_bytes) stop(new Refusal(`passed the ${config.max_bytes}-byte cap`));
                else chunks.push(chunk);
            });
            res.on('end', () => resolve({ status: res.statusCode, headers, body: Buffer.concat(chunks) }));
            res.on('error', reject);
        });
        req.end();
    });
}

async function exchange(url, config) {
    const controller = new AbortController();
    let timer;
    const late = new Promise((_, reject) => {
        timer = setTimeout(() => {
            controller.abort();
            reject(new Refusal(`no full answer within ${config.timeout_ms} ms`));
        }, config.timeout_ms);
    });
    try {
        return await Promise.race([publicAddress(url.hostname).then((address) => talk(url, address, config, controller.signal).then((answer) => ({ ...answer, address: address.address }))), late]);
    } finally {
        clearTimeout(timer);
    }
}

async function robotsFor(hostname, run) {
    if (!run.robots[hostname]) {
        try {
            const answer = await fetchUrl(`https://${hostname}/robots.txt`, 'robots', run);
            run.robots[hostname] = { status: answer.status, text: answer.status < 300 ? answer.body.toString('utf8') : '' };
        } catch (error) {
            run.robots[hostname] = { status: 0, text: '', error: error.message };
        }
    }
    return run.robots[hostname];
}

const HOUR = 3_600_000;
const DAY = 86_400_000;

function heldUntil(run, hostname) {
    const until = Math.min(run.waitUntil[hostname] ?? 0, run.now() + DAY);
    if (run.waitUntil[hostname] > until) run.waitUntil[hostname] = until;
    return until;
}

/**
 * GitHub's rule for a client it limits (https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api):
 * no request before `x-ratelimit-reset` once `x-ratelimit-remaining` is 0, none for `retry-after` seconds, and at least
 * a minute after a 403 or a 429. The latest of these is kept in `run.waitUntil`, which the stages carry from run to run.
 * GitHub's window is an hour, so a reset counts as at most an hour away; a `retry-after` counts as at most a day.
 */
function holdOff(run, hostname, answer) {
    const h = answer.headers;
    const now = run.now();
    const refused = answer.status === 403 || answer.status === 429;
    const until = Math.max(
        heldUntil(run, hostname),
        h['x-ratelimit-remaining'] === '0' && /^\d{1,12}$/.test(h['x-ratelimit-reset'] ?? '') ? Math.min(Number(h['x-ratelimit-reset']) * 1000, now + HOUR) : 0,
        /^\d{1,9}$/.test(h['retry-after'] ?? '') ? now + Math.min(Number(h['retry-after']) * 1000, DAY) : 0,
        refused ? now + 60_000 : 0,
    );
    if (until > now) run.waitUntil[hostname] = until;
}

/**
 * One GET, with every hop checked again: the address's kind (`document`, `feed`, `licence`, `robots`) against the
 * allow-list, the host's robots.txt, and a public address for the name. `run` holds `entries`, `config`, `robots`
 * (host to record, kept for the run) and `refusedHosts`, so a host that refused is not asked again in the run.
 */
export async function fetchUrl(href, kind, run) {
    const redirects = [];
    for (let current = href; ; ) {
        const problem = allowedProblem(current, kind, run.entries);
        if (problem) throw new Refusal(`${current} ${problem}`);
        const url = new URL(current);
        const robots = kind === 'robots' ? null : await robotsFor(url.hostname, run);
        if (run.refusedHosts.has(url.hostname)) throw new Refusal(`${url.hostname} refused an earlier request in this run`);
        const held = heldUntil(run, url.hostname);
        if (held > run.now()) throw new Refusal(`${url.hostname} asked for no request before ${new Date(held).toISOString()}`);
        if (robots?.error) throw new Refusal(`${current}: its robots.txt could not be read: ${robots.error}`);
        if (robots && !robotsVerdict(robots, run.config.user_agent, url.pathname + url.search)) throw new Refusal(`${current} is disallowed by robots.txt`);
        const sent = { at: new Date().toISOString(), kind, url: current };
        let answer;
        try {
            answer = await exchange(url, run.config);
        } catch (error) {
            run.answers.push({ ...sent, error: error.message });
            throw error;
        }
        const limits = Object.fromEntries(Object.entries(answer.headers).filter(([k]) => k.startsWith('x-ratelimit-') || k === 'retry-after'));
        run.answers.push({ ...sent, status: answer.status, bytes: answer.body.length, ...limits });
        holdOff(run, url.hostname, answer);
        if (answer.status >= 300 && answer.status < 400 && answer.headers.location) {
            if (redirects.length >= run.config.max_redirects) throw new Refusal(`${href} redirects more than ${run.config.max_redirects} times`);
            redirects.push(current);
            current = new URL(answer.headers.location, current).href;
            continue;
        }
        if (answer.status === 403 || answer.status === 429 || answer.status >= 500) run.refusedHosts.add(url.hostname);
        return { url: href, final_url: current, redirects, ...answer };
    }
}

export const newRun = (entries, config) => ({ entries, config, robots: {}, refusedHosts: new Set(), waitUntil: {}, answers: [], now: () => Date.now() });
