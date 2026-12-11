import { act, render, waitFor } from '@testing-library/react';
import { createMemoryHistory, Router, RouterProvider } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { router } from '../router';

vi.mock('@ottabase/brand-engine-react', () => ({
    BrandPathSync: () => null,
    LayoutResolver: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/components/UrlNotices', () => ({ UrlNotices: () => null }));

describe('framework pages send no page-view tracking (decision C7)', () => {
    afterEach(() => vi.useRealTimers());

    it('/, /login and /blog send nothing to /api/analytics/track', async () => {
        const beacon = vi.fn<(url: string, data?: string) => boolean>(() => true);
        Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
        vi.mocked(fetch).mockImplementation(async () => new Response('{}'));
        const pageRouter = new Router({ routeTree: router.routeTree, history: createMemoryHistory() });
        render(<RouterProvider router={pageRouter} />);

        for (const path of ['/', '/login', '/blog'] as const) {
            await act(() => pageRouter.navigate({ to: path }));
            await waitFor(() => expect(pageRouter.state.status).toBe('idle'), { timeout: 8000 });
            expect(pageRouter.state.location.pathname).toBe(path);
        }

        const sent = [...beacon.mock.calls, ...vi.mocked(fetch).mock.calls].map(([url]) => String(url));
        expect(sent.filter((url) => url.includes('/api/analytics/track'))).toEqual([]);
    });
});
