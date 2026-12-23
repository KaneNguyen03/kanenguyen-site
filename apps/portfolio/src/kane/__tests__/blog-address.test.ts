import { describe, expect, it } from 'vitest';
import { decodeSlug, pageRedirect, readBlogAddress } from '../lib/blog-address';

describe('a blog address, as the Worker and the page both read it', () => {
    it('gives the language, the slug segment and the canonical address', () => {
        expect(readBlogAddress('/blog')).toEqual({ language: 'en', segment: null, canonical: '/blog' });
        expect(readBlogAddress('/vi/blog/')).toEqual({ language: 'vi', segment: null, canonical: '/vi/blog' });
        expect(readBlogAddress('/blog/a%20post/')).toEqual({
            language: 'en',
            segment: 'a%20post',
            canonical: '/blog/a%20post',
        });
        expect(readBlogAddress('/Vi/BLOG/a-post')).toEqual({
            language: 'vi',
            segment: 'a-post',
            canonical: '/vi/blog/a-post',
        });
    });

    it('is no blog address for anything else', () => {
        for (const path of ['/blog-post', '/blog-post.html', '/blog/a/b', '/vi', '/vi/blogs', '/en/blog', '/']) {
            expect(readBlogAddress(path), path).toBeNull();
        }
    });

    it('decodes a slug, and refuses a malformed one', () => {
        expect(decodeSlug('a%20post')).toBe('a post');
        expect(decodeSlug('%E0%A4%A')).toBeNull();
    });

    it('sends the post page at an address that is no post to the list, and nowhere else', () => {
        expect(pageRedirect('post', '/blog-post', null)).toBe('/blog');
        expect(pageRedirect('post', '/blog-post.html', 'vi')).toBe('/vi/blog');
        expect(pageRedirect('post', '/blog/%E0%A4%A', null)).toBe('/blog');
        expect(pageRedirect('post', '/blog/a-post', 'vi')).toBeNull();
        expect(pageRedirect('post', '/vi/blog/a-post', 'en')).toBeNull();
    });

    it("sends the English list to the Vietnamese one when that is the visitor's language", () => {
        expect(pageRedirect('list', '/blog', 'vi')).toBe('/vi/blog');
        expect(pageRedirect('list', '/blog', 'en')).toBeNull();
        expect(pageRedirect('list', '/blog', null)).toBeNull();
        expect(pageRedirect('list', '/vi/blog', 'en')).toBeNull();
    });
});
