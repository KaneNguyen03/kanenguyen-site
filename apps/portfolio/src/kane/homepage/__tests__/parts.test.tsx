import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STACK_LAYERS } from '../../components/stack/types';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import HomePage from '../../pages/HomePage';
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
        expect(container.querySelector('.hm-sr')).toHaveTextContent('45 → 5 phút');
    });

    it.each(['4M+ / mo', '45', '5 → 45 min', '45 → 0 min', '45 to 5 min', '1000 → 5 min'])('%s is plain text', (value) => {
        expect(readSlats(value)).toBeNull();
        const { container } = render(<Slats value={value} />);
        expect(container.querySelector('svg')).toBeNull();
        expect(container.querySelector('.hm-sr')).toBeNull();
        expect(container).toHaveTextContent(value);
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

describe('the whole page', () => {
    const show = (language: string) => {
        window.localStorage.setItem('language', language);
        const quiet = () => {};
        return render(
            <ThemeProvider>
                <LanguageProvider>
                    <HomePage
                        live={false}
                        paused={false}
                        held={false}
                        loopSeen={false}
                        onLiveChange={quiet}
                        onWorldsLiveChange={quiet}
                        onHold={quiet}
                        onLoopSeen={quiet}
                    />
                </LanguageProvider>
            </ThemeProvider>,
        );
    };

    it.each([
        ['en', ['Three years of production systems', 'Selected Work', 'AI-driven delivery', 'Tech Stack', 'Certifications', 'Technical Lab', "Let's build something that ships"], ['Brief', 'Build', 'Review', 'Gate']],
        ['vi', ['Ba năm làm hệ thống production', 'Công việc tiêu biểu', 'Làm sản phẩm theo hướng AI', 'Công nghệ sử dụng', 'Chứng chỉ', 'Technical Lab', 'Cùng xây dựng sản phẩm thực sự ra mắt'], ['Brief', 'Build', 'Review', 'Cổng CI']],
    ])('has one title, a heading for each part in order and four whole words in the loop, in %s', (language, parts, words) => {
        show(language);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(parts);
        const loop = within(screen.getByRole('region', { name: parts[2] }));
        expect(loop.getAllByRole('heading', { level: 3 })).toEqual(words.map((name) => loop.getByRole('heading', { level: 3, name })));
    });

    it('sends each of the tower\'s labels to its own layer', () => {
        const { container } = show('en');
        const links = [...container.querySelectorAll('.hm-tags a')].map((a) => a.getAttribute('href'));
        expect(links).toEqual(STACK_LAYERS.map((layer) => `#stack-${layer}`));
        for (const link of links) expect(container.querySelectorAll(link!)).toHaveLength(1);
    });

    it('asks for no still of its parts until one is near', () => {
        const { container } = show('en');
        const plates = [...container.querySelectorAll('.hm-plate')];
        expect(plates.map((plate) => plate.getAttribute('data-plate'))).toEqual([...STACK_LAYERS, 'cloud', 'all']);
        expect(plates.every((plate) => plate.getAttribute('data-near') === 'false')).toBe(true);
        expect([...container.querySelectorAll('.hm-built img')].map((img) => img.hasAttribute('src'))).toEqual([false, false]);
    });
});
