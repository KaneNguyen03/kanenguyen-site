import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Component, lazy, memo, Suspense, type ReactNode } from "react";
import { Link } from "../router-shim";
import SEO from "../components/SEO";
import { useTranslation } from "../i18n/useTranslation";
import {
	authorName,
	blogAddress,
	blogFailures,
	blogLanguage,
	blogPath,
	KeepHead,
	postDate,
	useBlogApi,
	useLanguageAddress,
	type BlogPost,
} from "../lib/blog";
import { decodeSlug } from "../lib/blog-address";
import { EASING } from "../lib/motion";
import "../post-body.css";

const PostBody = lazy(() => import("../components/PostBody"));

const slug = decodeSlug(blogAddress?.segment ?? "") ?? "";

type Post = BlogPost & { meta?: { tagOrder?: unknown } | null };

const tagsInOrder = ({ tags = [], meta }: Post) => {
	const order: unknown[] = Array.isArray(meta?.tagOrder) ? meta.tagOrder : [];
	const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);
	return [...tags].sort((a, b) => rank(a.name) - rank(b.name));
};

class BodyBoundary extends Component<{ message: string; children: ReactNode }, { failed: boolean }> {
	state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	render() {
		if (!this.state.failed) return this.props.children;
		return (
			<p role="alert" className="kane-post text-muted">
				{this.props.message}
			</p>
		);
	}
}

const NotFoundState = ({ failed = false }: { failed?: boolean }) => {
	const { t, language } = useTranslation();
	const title = failed ? blogFailures[language].post : t.blog.postNotFound;
	const body = failed ? blogFailures[language].postBody : t.blog.postNotFoundBody;
	return (
		<div className="flex min-h-[70vh] items-center py-24">
			<SEO title={title} description={body} noIndex />
			<KeepHead />
			<div className="container-width">
				<h1 className="display kane-post-missing">{title}</h1>
				<p className="mt-4 text-muted">{body}</p>
				<Link to={blogPath(blogLanguage)} className="group mt-8 inline-flex items-center gap-2 text-ink">
					<ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
					<span className="link-underline">{t.blog.backToLab}</span>
				</Link>
			</div>
		</div>
	);
};

const BlogPostPage = () => {
	const answer = useBlogApi<Post>(`/api/blog/posts/by-slug/${encodeURIComponent(slug)}?lang=${blogLanguage}`);
	const post = answer && answer !== "failed" ? answer : null;
	const { t, language } = useTranslation();
	useLanguageAddress((language) =>
		post?.availableLanguages?.some((item) => item.code === language)
			? blogPath(language, post.baseSlug ?? post.slug)
			: blogPath(language),
	);

	if (answer === undefined) return null;
	if (answer === "failed") return <NotFoundState failed />;
	if (!post || post.language !== blogLanguage || post.isProtected) return <NotFoundState />;
	const author = authorName(post);

	return (
		<article className="pb-24 pt-14 sm:pt-20">
			<SEO title={post.title} description={post.excerpt ?? undefined} />
			<KeepHead />

			<div className="container-width">
				<Link to={blogPath(blogLanguage)} className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink">
					<ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
					{t.blog.backToLab}
				</Link>

				<header className="kane-post-head mb-16 mt-10 md:mb-20">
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
								{tagsInOrder(post).map((tag) => `#${tag.name}`).join("  ")}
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

				<BodyBoundary message={blogFailures[language].body}>
					<Suspense fallback={null}>
						<PostBody data={post.content} />
					</Suspense>
				</BodyBoundary>
			</div>
		</article>
	);
};

export default memo(BlogPostPage);
