import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function start(loadVietnamese: (again?: boolean) => Promise<unknown>) {
    vi.resetModules();
    Reflect.deleteProperty(globalThis, 'vietnamesePack');
    const [{ LanguageProvider, useLanguage }, { useTranslation }] = await Promise.all([
        import('../../contexts/LanguageContext'),
        import('../../i18n/useTranslation'),
    ]);
    function Page() {
        const { setLanguage } = useLanguage();
        const { t } = useTranslation();
        return (
            <>
                <p>{t.nav.projects}</p>
                <button onClick={() => setLanguage('vi')}>VI</button>
            </>
        );
    }
    render(
        <LanguageProvider loadVietnamese={loadVietnamese}>
            <Page />
        </LanguageProvider>,
    );
}

const loadPack = () => import('../../i18n/pack.vi');
const shown = () => [
    screen.getByRole('paragraph').textContent,
    document.documentElement.lang,
    window.localStorage.getItem('language'),
];

describe('the home page and its Vietnamese pack', () => {
    beforeEach(() => window.localStorage.clear());

    it('shows English, with vi still stored, until the pack is there', async () => {
        window.localStorage.setItem('language', 'vi');
        let arrive = () => {};
        await start(() => new Promise<void>((resolve) => (arrive = resolve)).then(loadPack));
        expect(shown()).toEqual(['Projects', 'en', 'vi']);
        await act(async () => {
            arrive();
            await loadPack();
        });
        expect(shown()).toEqual(['Dự án', 'vi', 'vi']);
    });

    it('stays whole in English when the pack fails, and asks again when VI is pressed', async () => {
        window.localStorage.setItem('language', 'vi');
        const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockImplementation(loadPack);
        await start(load);
        await act(async () => {});
        expect(shown()).toEqual(['Projects', 'en', 'vi']);
        await act(async () => {
            fireEvent.click(screen.getByText('VI'));
            await loadPack();
        });
        expect(load).toHaveBeenCalledTimes(2);
        expect(shown()).toEqual(['Dự án', 'vi', 'vi']);
    });

    it.each(['en', 'vi'])('asks a new address at each press after a failure, with %s stored', async (stored) => {
        window.localStorage.setItem('language', stored);
        let down = true;
        const requests = new Map<string, Promise<unknown>>();
        const importLikeABrowser = (address: string) => {
            if (!requests.has(address)) requests.set(address, down ? Promise.reject(new Error('offline')) : loadPack());
            return requests.get(address)!;
        };
        const { createPackLoader } = await import('../loadVietnamese');
        const load = createPackLoader(importLikeABrowser);
        const quietly = () => act(() => load().catch(() => {}));
        const press = () =>
            act(async () => {
                fireEvent.click(screen.getByText('VI'));
                await Promise.allSettled(requests.values());
            });
        await start(load);
        await quietly();
        expect([requests.size, ...shown()]).toEqual([1, 'Projects', 'en', stored]);
        await press();
        expect([requests.size, ...shown()]).toEqual([2, 'Projects', 'en', 'vi']);
        down = false;
        await quietly();
        expect(requests.size).toBe(2);
        await press();
        expect([requests.size, ...shown()]).toEqual([3, 'Dự án', 'vi', 'vi']);
    });

    it('shows a pack that came by another request as soon as VI is pressed', async () => {
        window.localStorage.setItem('language', 'vi');
        await start(() => Promise.reject(new Error('offline')));
        await act(async () => {});
        await loadPack();
        expect(shown()).toEqual(['Projects', 'en', 'vi']);
        fireEvent.click(screen.getByText('VI'));
        expect(shown()).toEqual(['Dự án', 'vi', 'vi']);
    });

    it('asks for nothing while English is stored', async () => {
        const load = vi.fn(loadPack);
        await start(load);
        expect(load).not.toHaveBeenCalled();
        expect(shown()).toEqual(['Projects', 'en', 'en']);
    });
});
