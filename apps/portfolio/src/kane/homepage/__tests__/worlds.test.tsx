import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { turnAt, twoLines } from '../stage';
import Worlds from '../Worlds';

describe('the turn', () => {
    it('rests at each project, whatever their number, and ends at the last', () => {
        for (const count of [1, 3, 4, 5]) {
            for (let i = 0; i < count; i++) expect(turnAt(i, count)).toBe(i);
            expect(turnAt(-2, count)).toBe(0);
            expect(turnAt(count + 2, count)).toBe(count - 1);
        }
    });

    it('stands still at both ends of a screen and is half way in its middle', () => {
        expect([turnAt(1.18, 4), turnAt(1.5, 4), turnAt(1.82, 4)].map((v) => Number(v.toFixed(6)))).toEqual([1, 1.5, 2]);
    });
});

describe('a title', () => {
    it.each([
        ['B-eInvoice', ['B-eInvoice']],
        ['Poke Life v2', ['Poke', 'Life v2']],
        ['Neon Arcade', ['Neon', 'Arcade']],
    ])('%s stands on lines as even as its words allow', (title, lines) => {
        expect(twoLines(title)).toEqual(lines);
    });
});

describe('Selected Work', () => {
    const usual = window.matchMedia;
    const { scrollIntoView: usualScroll } = Element.prototype;
    afterEach(() => {
        vi.unstubAllGlobals();
        Element.prototype.scrollIntoView = usualScroll;
        window.matchMedia = usual;
        window.localStorage.clear();
    });

    function renderIn(room: boolean) {
        const heights = Object.assign(new EventTarget(), { matches: !room });
        const others = Object.assign(new EventTarget(), { matches: false });
        window.matchMedia = ((query: string) => (query.includes('max-height') ? heights : others)) as never;
        render(
            <LanguageProvider>
                <Worlds paused={false} held={false} onLiveChange={() => {}} onHold={() => {}} />
            </LanguageProvider>,
        );
        return (next: boolean) =>
            act(() => {
                heights.matches = !next;
                heights.dispatchEvent(new Event('change'));
            });
    }

    beforeEach(() => {
        vi.stubGlobal('IntersectionObserver', class {
            observe() {}
            disconnect() {}
        });
        vi.stubGlobal('scrollTo', vi.fn());
    });

    it.each([
        ['en', 'Selected Work', 'Read more'],
        ['vi', 'Công việc tiêu biểu', 'Đọc thêm'],
    ])('holds the text and links of all three projects, in %s', (language, title, more) => {
        window.localStorage.setItem('language', language);
        render(
            <LanguageProvider>
                <Worlds paused={false} held={false} onLiveChange={() => {}} onHold={() => {}} />
            </LanguageProvider>,
        );
        const section = within(screen.getByRole('region', { name: title }));
        const projects = ['B-eInvoice', 'Poke Life v2', 'Neon Arcade'];
        const headings = projects.map((name) => section.getByRole('heading', { level: 3, name }));
        expect(section.getAllByRole('heading', { level: 3 })).toEqual(headings);
        expect(section.getAllByRole('link', { name: new RegExp(`^${more}: `) }).map((a) => a.textContent)).toEqual(
            projects.map((name) => `${more}: ${name}`),
        );
        expect(section.getAllByRole('img').every((picture) => !picture.hasAttribute('src'))).toBe(true);
        fireEvent.focus(section.getByRole('link', { name: `${more}: Neon Arcade` }));
        expect(window.scrollTo).toHaveBeenCalled();
    });

    it('asks for no scroll when a control takes the focus where there is no stage', () => {
        const scrollIntoView = vi.fn();
        vi.stubGlobal('scrollTo', scrollIntoView);
        Element.prototype.scrollIntoView = scrollIntoView;
        const resize = renderIn(false);
        const link = screen.getByRole('link', { name: 'Read more: Neon Arcade' });
        fireEvent.focus(link);
        expect(scrollIntoView).not.toHaveBeenCalled();
        resize(true);
        fireEvent.focus(link);
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it('measures the titles again when the stage comes back', () => {
        const resize = renderIn(false);
        const title = screen.getByRole('heading', { level: 3, name: 'Neon Arcade' });
        title.style.fontSize = '100px';
        title.style.width = '520px';
        resize(true);
        expect(title.style.getPropertyValue('--hm-wide')).toBe('5.200');
    });
});
