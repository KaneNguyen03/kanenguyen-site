import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { lazy, memo, Suspense } from "react";
import { Link } from "../router-shim";
import SEO from "../components/SEO";
import { useTranslation } from "../i18n/useTranslation";
import { authorName, blogAddress, blogLanguage, blogPath, postDate, useBlogApi, useLanguageAddress, type BlogPost } from "../lib/blog";
import { decodeSlug } from "../lib/blog-address";
import { EASING } from "../lib/motion";
import "../post-body.css";

const PostBody = lazy(() => import("../components/PostBody"));

const slug = decodeSlug(blogAddress?.segment ?? "") ?? "";

const NotFoundState = () => {
	const { t } = useTranslation();
	return (
		<div className="flex min-h-[70vh] items-center py-24">
			<SEO title={t.blog.postNotFound} description={t.blog.postNotFoundBody} noIndex />
			<div className="container-width">
				<h1 className="display kane-post-missing">{t.blog.postNotFound}</h1>
				<p className="mt-4 text-muted">{t.blog.postNotFoundBody}</p>
				<Link to={blogPath(blogLanguage)} className="group mt-8 inline-flex items-center gap-2 text-ink">
					<ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
					<span className="link-underline">{t.blog.backToLab}</span>
				</Link>
			</div>
		</div>
	);
};

const BlogPostPage = () => {
	const post = useBlogApi<BlogPost>(`/api/blog/posts/by-slug/${encodeURIComponent(slug)}?lang=${blogLanguage}`);
	const { t } = useTranslation();
	useLanguageAddress((language) =>
		post?.availableLanguages?.some((item) => item.code === language)
			? blogPath(language, post.baseSlug ?? post.slug)
			: blogPath(language),
	);

	if (post === undefined) return null;
	if (!post || post.language !== blogLanguage) return <NotFoundState />;
	const author = authorName(post);

	return (
		<article className="pb-24 pt-14 sm:pt-20">
			<SEO title={post.title} description={post.excerpt ?? undefined} />

			<div className="container-width">
				<Link to={blogPath(blogLanguage)} className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink">
					<ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
					{t.blog.backToLab}
				</Link>

				<header className="mb-16 mt-10 md:mb-20">
					<p className="eyebrow border-t border-line pt-4">
						{postDate(post)}
						{author && (
							<>
								<span className="kane-post-sep text-faint">/</span>
								{author}
							</>
						)}
						{post.tags?.length ? (
							<>
								<span className="kane-post-sep text-faint">/</span>
								{post.tags.map((tag) => `#${tag.name}`).join("  ")}
							</>
						) : null}
					</p>
					<motion.h1
						initial={{ opacity: 0, y: 24 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.9, ease: EASING }}
						className="display kane-post-title mt-6 max-w-4xl leading-[1]"
					>
						{post.title}
					</motion.h1>
					<motion.p
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8, ease: EASING, delay: 0.1 }}
						className="mt-6 max-w-2xl text-lg leading-relaxed text-muted"
					>
						{post.excerpt}
					</motion.p>
				</header>

				<Suspense fallback={null}>
					<PostBody data={post.content} />
				</Suspense>
			</div>
		</article>
	);
};

export default memo(BlogPostPage);
