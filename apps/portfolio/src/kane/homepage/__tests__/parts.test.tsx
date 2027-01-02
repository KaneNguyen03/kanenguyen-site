import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../contexts/LanguageContext';
import Loop, { weave } from '../Loop';
import Slats, { readSlats } from '../Slats';

type Watched = { at: Element; tell: (inView: boolean) => void };
let watched: Watched[] = [];
const usual = window.matchMedia;

beforeEach(() => {
    watched = [];
    vi.stubGlobal('IntersectionObserver', class {
        constructor(private heard: IntersectionObserverCallback) {}
        observe(at: Element) {
            const tell = (isIntersecting: boolean) =>
                act(() => this.heard([{ isIntersecting }] as never, this as never));
            watched.push({ at, tell });
        }
        disconnect() {}
    });
    window.matchMedia = (() => Object.assign(new EventTarget(), { matches: false })) as never;
    window.localStorage.clear();
});
afterEach(() => {
    vi.unstubAllGlobals();
    window.matchMedia = usual;
    window.localStorage.clear();
});

describe('the slats', () => {
    it('are as many as the first number, with the second number of them kept', () => {
        const { container } = render(<Slats value="45 → 5 phút" />);
        expect(container.querySelectorAll('.hm-slats > g[style]')).toHaveLength(45);
        expect(container.querySelectorAll('.hm-slats > .hm-kept')).toHaveLength(5);
        expect(container.querySelector('.hm-slats')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByText('45 → 5 phút')).toHaveClass('hm-sr');
    });

    it.each(['4M+ / mo', '45', '5 → 45 min', '45 → 0 min', '45 to 5 min', '1000 → 5 min'])('%s is plain text', (value) => {
        expect(readSlats(value)).toBeNull();
        const { container } = render(<Slats value={value} />);
        expect(container.querySelector('svg')).toBeNull();
        expect(screen.getByText(value)).not.toHaveClass('hm-sr');
    });
});

describe('the loop', () => {
    it('lets a narrow letter pass under the ring, and never two together', () => {
        const under = (word: string) => weave(word).map(({ letter, under }) => (under ? letter : '-')).join('');
        expect(['Brief', 'Build', 'Gate', 'Cổng CI'].map(under)).toEqual(['--i--', '-u-l-', '--t-', '------I']);
    });

    it('moves its bead while it is in view and the page is not paused', () => {
        const onSeen = vi.fn();
        const loop = (seen: boolean, paused: boolean) => (
            <LanguageProvider>
                <Loop seen={seen} paused={paused} onSeen={onSeen} />
            </LanguageProvider>
        );
        const { container, rerender } = render(loop(false, false));
        const bead = () => container.querySelector('.hm-bead')?.getAttribute('data-moves');
        const place = watched.find(({ at }) => at.className === 'hm-loop');
        place?.tell(true);
        place?.tell(false);
        expect(onSeen.mock.calls).toEqual([[true], [false]]);
        expect(bead()).toBe('false');
        rerender(loop(true, false));
        expect(bead()).toBe('true');
        rerender(loop(true, true));
        expect(bead()).toBe('false');
    });
});
