import { describe, expect, it, vi } from 'vitest';

const languageAt = async (path: string) => {
    window.history.replaceState({}, '', path);
    vi.resetModules();
    return (await import('../lib/blog')).blogLanguage;
};

describe("a blog page's language", () => {
    it('comes from the rule the Worker reads a blog address with', async () => {
        expect(await languageAt('/vi/blog/a-post')).toBe('vi');
        expect(await languageAt('/VI/Blog/a-post')).toBe('vi');
        expect(await languageAt('/blog/vi-notes')).toBe('en');
        expect(await languageAt('/vi/blog-post')).toBe('en');
    });
});
