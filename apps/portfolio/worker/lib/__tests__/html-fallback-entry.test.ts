import { beforeEach, describe, expect, it, vi } from 'vitest';
import workerHandler from '../../../cloudflare-worker';
import { invalidatePlatformStateCache, KV_PLATFORM_STATE_KEY } from '../../bootstrap';

describe('an HTML request the static assets do not answer', () => {
    let env: any;
    const assets = vi.fn(async (input: Request | URL) => {
        const { pathname } = new URL(input instanceof Request ? input.url : input);
        if (pathname === '/app') return new Response('the shell', { headers: { 'Content-Type': 'text/html' } });
        if (pathname === '/404') return new Response("Kane's 404", { headers: { 'Content-Type': 'text/html' } });
        if (pathname === '/about/') return new Response(null, { status: 307, headers: { Location: '/about' } });
        return new Response(null, { status: 404 });
    });
    const fetch = (path: string, accept = 'text/html') =>
        workerHandler.fetch!(new Request(`https://app.test${path}`, { headers: { Accept: accept } }) as any, env, {
            waitUntil: vi.fn(),
            passThroughOnException: vi.fn(),
        } as unknown as ExecutionContext);

    beforeEach(() => {
        vi.clearAllMocks();
        invalidatePlatformStateCache();
        env = {
            OBCF_D1: (global as any).OBCF_D1,
            OBCF_KV: (global as any).OBCF_KV,
            OBCF_ASSETS: { fetch: assets },
            ENVIRONMENT: 'production',
        };
        env.OBCF_KV.get.mockImplementation(async (key: string) => (key === KV_PLATFORM_STATE_KEY ? 'READY' : null));
        env.OBCF_D1.prepare.mockImplementation(() => ({
            bind: vi.fn().mockReturnThis(),
            raw: vi.fn().mockResolvedValue([]),
            all: vi.fn().mockResolvedValue({ results: [], success: true }),
            first: vi.fn().mockResolvedValue(null),
            run: vi.fn().mockResolvedValue({ success: true, meta: { changes: 0 } }),
        }));
    });

    it('gets 404.html with status 404 when it is not a framework route', async () => {
        const response = await fetch('/no-such-page');
        expect(response.status).toBe(404);
        expect(await response.text()).toBe("Kane's 404");
    });

    it("gets the framework's shell when it is one", async () => {
        const response = await fetch('/admin/access/users');
        expect(response.status).toBe(200);
        expect(await response.text()).toContain('the shell');
    });

    it('keeps the asset redirect of a path that is not a framework route', async () => {
        const response = await fetch('/about/');
        expect(response.status).toBe(307);
        expect(response.headers.get('Location')).toBe('/about');
    });

    it('gets the plain asset 404 when it does not accept text/html', async () => {
        const response = await fetch('/no-such-page', '*/*');
        expect(response.status).toBe(404);
        expect(await response.text()).toBe('');
    });
});
