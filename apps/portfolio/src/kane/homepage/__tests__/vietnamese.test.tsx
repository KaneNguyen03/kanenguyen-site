import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function start(loadVietnamese: () => Promise<unknown>) {
    vi.resetModules();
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

    it('asks for nothing while English is stored', async () => {
        const load = vi.fn(loadPack);
        await start(load);
        expect(load).not.toHaveBeenCalled();
        expect(shown()).toEqual(['Projects', 'en', 'en']);
    });
});
