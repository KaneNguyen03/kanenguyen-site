import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Header from '../components/Header';
import { LanguageProvider } from '../contexts/LanguageContext';
import { ThemeProvider } from '../contexts/ThemeContext';

describe("the navigation's Blog link", () => {
    it.each([
        ['/blog', 'page'],
        ['/blog/a-post', 'page'],
        ['/vi/blog', 'page'],
        ['/vi/blog/a-post', 'page'],
        ['/about', null],
        ['/vi/about', null],
    ])('on %s carries aria-current %s, and the dot with it', (path, current) => {
        window.history.replaceState({}, '', path);
        render(
            <ThemeProvider>
                <LanguageProvider>
                    <Header />
                </LanguageProvider>
            </ThemeProvider>,
        );
        const blog = screen.getByRole('link', { name: 'Blog' });
        expect(blog).toHaveAttribute('href', '/blog');
        expect(blog.getAttribute('aria-current')).toBe(current);
        expect(blog.querySelector('span') !== null).toBe(current !== null);
    });
});
