import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
