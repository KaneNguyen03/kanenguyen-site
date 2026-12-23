import type { RendererData } from '@ottabase/ottarenderer';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLanguage, type Language } from '../contexts/LanguageContext';
import { mount } from '../mount';
import { pageRedirect, readBlogAddress } from './blog-address';

export { authorName, blogPath } from './blog-address';

export interface BlogPost {
    slug: string;
    baseSlug?: string;
    title: string;
    excerpt?: string | null;
    language?: string;
    publishedAt?: number | string | null;
    tags?: { name: string }[];
    author?: { name?: string | null } | null;
    meta?: { byline?: unknown } | null;
    content?: RendererData | null;
    availableLanguages?: { code: string }[];
    isProtected?: boolean | number | null;
}

export const blogAddress = readBlogAddress(window.location.pathname);

export const blogLanguage: Language = blogAddress?.language ?? 'en';

export const postDate = (post: BlogPost): string =>
    post.publishedAt ? new Date(post.publishedAt).toISOString().slice(0, 10) : '';

export const blogFailures = {
    en: {
        body: 'The body of this post could not load. Reload the page to try again.',
        post: 'This post could not be loaded',
        postBody: 'Something went wrong on our side. Please try again later.',
        list: 'The posts could not be loaded. Please try again later.',
    },
    vi: {
        body: 'Không tải được nội dung bài viết. Hãy tải lại trang để thử lại.',
        post: 'Không tải được bài viết này',
        postBody: 'Đã có lỗi từ phía máy chủ. Vui lòng thử lại sau.',
        list: 'Không tải được danh sách bài viết. Vui lòng thử lại sau.',
    },
};

export function useBlogApi<T>(path: string): T | null | undefined | 'failed' {
    const [data, setData] = useState<T | null | undefined | 'failed'>(undefined);
    useEffect(() => {
        // eslint-disable-next-line no-restricted-globals -- Kane's pages run without the framework's client (F19)
        fetch(path, { headers: { Accept: 'application/json' } })
            .then((res) => (res.ok ? res.json() : res.status === 404 ? null : 'failed'))
            .then(setData, () => setData('failed'));
    }, [path]);
    return data;
}

const HEAD_TAGS = 'title, meta, link[rel="canonical"], link[rel="alternate"], script[type="application/ld+json"]';

export function KeepHead() {
    const [first] = useState(() =>
        Array.from(document.head.querySelectorAll(HEAD_TAGS), (tag) => [tag, tag.cloneNode(true) as Element] as const),
    );
    useEffect(() => {
        for (const tag of document.head.querySelectorAll(HEAD_TAGS)) {
            if (!first.some(([kept]) => kept === tag)) tag.remove();
        }
        for (const [tag, copy] of first) {
            if (!tag.isConnected) document.head.append(tag);
            for (const { name, value } of Array.from(copy.attributes)) tag.setAttribute(name, value);
            tag.textContent = copy.textContent;
        }
    });
    return null;
}

export function useLanguageAddress(address: (language: Language) => string) {
    const { language } = useLanguage();
    const first = useRef(language);
    useEffect(() => {
        if (language !== first.current) window.location.assign(address(language));
    }, [language, address]);
}

export function mountBlog(page: ReactNode, kind: 'list' | 'post') {
    let stored: string | null = null;
    try {
        stored = window.localStorage.getItem('language');
    } catch {}
    const target = pageRedirect(kind, window.location.pathname, stored);
    if (target) return window.location.replace(target);
    try {
        window.localStorage.setItem('language', blogLanguage);
    } catch {}
    mount(page);
}
