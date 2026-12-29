import { useLanguage } from "../contexts/LanguageContext";
import { vietnamesePack } from "../i18n/pack";
import type { BlogPost } from "../types/blog";
import { blogPostsEn } from "./blog.en";

export const useBlogPosts = (): BlogPost[] => {
	const { language } = useLanguage();
	return (language === "vi" && vietnamesePack()?.posts) || blogPostsEn;
};

export const useBlogPost = (slug: string): BlogPost | undefined => {
	const posts = useBlogPosts();
	return posts.find((p) => p.slug === slug);
};
