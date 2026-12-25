import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "../router-shim";
import PageHeader from "../components/PageHeader";
import SEO from "../components/SEO";
import { useTranslation } from "../i18n/useTranslation";
import { blogFailures, blogLanguage, blogPath, KeepHead, postDate, useBlogApi, useLanguageAddress, type BlogPost } from "../lib/blog";
import { EASING } from "../lib/motion";
import { cn } from "../lib/utils";

const tagsOf = (post: BlogPost) => (post.tags ?? []).map((tag) => tag.name);

const postPath = (post: BlogPost) => blogPath(post.language === "vi" ? "vi" : "en", post.baseSlug ?? post.slug);

type ListPage = { data: BlogPost[]; pagination?: { page: number; totalPages: number } };

const PER_PAGE = 50;
const listPath = `/api/blog/posts?lang=${blogLanguage}&perPage=${PER_PAGE}`;

const moreWords = {
	en: { more: "More posts", loading: "Loading posts…", failed: "The next posts could not be loaded. Press the button to try again." },
	vi: { more: "Xem thêm bài viết", loading: "Đang tải bài viết…", failed: "Không tải được các bài viết tiếp theo. Vui lòng bấm nút để thử lại." },
};

const BlogPage = () => {
	const answer = useBlogApi<ListPage>(listPath);
	const list = answer === undefined || answer === "failed" || Array.isArray(answer?.data) ? answer : "failed";
	const [more, setMore] = useState<ListPage[]>([]);
	const [load, setLoad] = useState<"idle" | "loading" | "failed">("idle");
	const pending = useRef(false);
	const focusLoad = useRef<number | null>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const moreRef = useRef<HTMLButtonElement>(null);
	const pages = useMemo(() => (list && list !== "failed" ? [list, ...more] : []), [list, more]);
	const [blogPosts, loadOf] = useMemo(() => {
		const bySlug = new Map<string, BlogPost>();
		const loadOf = new Map<string, number>();
		pages.forEach((page, load) => {
			for (const post of page.data) {
				if (post.isProtected || bySlug.has(post.slug)) continue;
				bySlug.set(post.slug, post);
				loadOf.set(post.slug, load);
			}
		});
		return [[...bySlug.values()], loadOf] as const;
	}, [pages]);
	const last = pages.at(-1)?.pagination;
	const next = last && last.page < last.totalPages ? last.page + 1 : null;
	const { t, language } = useTranslation();
	useLanguageAddress((language) => blogPath(language));
	const allTags = useMemo(() => [...new Set(blogPosts.flatMap(tagsOf))].sort(), [blogPosts]);
	const [activeTag, setActiveTag] = useState<string | null>(null);
	const filtered = activeTag ? blogPosts.filter((p) => tagsOf(p).includes(activeTag)) : blogPosts;
	const shownOfLoad = new Map<number | undefined, number>();
	const places = filtered.map((post) => {
		const load = loadOf.get(post.slug);
		const place = shownOfLoad.get(load) ?? 0;
		shownOfLoad.set(load, place + 1);
		return place;
	});

	useEffect(() => {
		if (focusLoad.current === null) return;
		const post = filtered.find((p) => loadOf.get(p.slug) === focusLoad.current);
		const link = post && Array.from(listRef.current?.querySelectorAll("a") ?? []).find((a) => a.getAttribute("href") === postPath(post));
		(link ?? moreRef.current ?? listRef.current)?.focus();
		focusLoad.current = null;
	});

	const loadMore = () => {
		if (!next || pending.current) return;
		pending.current = true;
		setLoad("loading");
		const load = pages.length;
		// eslint-disable-next-line no-restricted-globals -- Kane's pages run without the framework's client (F19)
		fetch(`${listPath}&page=${next}`, { headers: { Accept: "application/json" } })
			.then((res) => (res.ok ? (res.json() as Promise<ListPage | null>) : Promise.reject(new Error(`status ${res.status}`))))
			.then((page) => (Array.isArray(page?.data) ? page : Promise.reject(new Error("no data array"))))
			.then(
				(page) => {
					focusLoad.current = load;
					setMore((loaded) => [...loaded, page]);
					setLoad("idle");
				},
				() => setLoad("failed"),
			)
			.finally(() => {
				pending.current = false;
			});
	};

	const tagButton = (active: boolean) =>
		cn(
			"min-h-9 rounded-full border px-3.5 font-mono text-[11px] tracking-wide",
			active ? "border-ink bg-ink text-paper" : "border-line text-muted hover:border-line-strong hover:text-ink",
		);

	return (
		<div className="pb-24 pt-14 sm:pt-20">
			<SEO title={t.seo.pages.blog.title} description={t.seo.pages.blog.description} />
			<KeepHead />

			<div className="container-width">
				<PageHeader eyebrow={t.nav.blog} title={t.home.technicalLabTitle} subtitle={t.home.technicalLabSubtitle} className="mb-10 md:mb-12" />

				<div className="mb-8 flex flex-wrap gap-2">
					<button type="button" onClick={() => setActiveTag(null)} aria-pressed={activeTag === null} className={tagButton(activeTag === null)}>
						{t.common.all}
					</button>
					{allTags.map((tag) => (
						<button
							key={tag}
							type="button"
							onClick={() => setActiveTag(tag === activeTag ? null : tag)}
							aria-pressed={activeTag === tag}
							className={tagButton(activeTag === tag)}
						>
							#{tag}
						</button>
					))}
				</div>

				<ul ref={listRef} tabIndex={-1} className="border-t border-line" style={{ overflowWrap: "anywhere" }}>
					<AnimatePresence mode="popLayout" initial={false}>
						{filtered.map((post, i) => (
							<motion.li
								key={post.slug}
								layout
								initial={{ opacity: 0, y: 16 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, transition: { duration: 0.15 } }}
								transition={{
									duration: 0.6,
									ease: EASING,
									delay: places[i] * 0.04,
									layout: { duration: 0.6, ease: EASING, delay: (i % PER_PAGE) * 0.04 },
								}}
								className="border-b border-line"
							>
								<Link to={postPath(post)} className="group grid gap-3 py-8 md:grid-cols-12 md:items-baseline md:gap-6">
									<span className="font-mono text-[11px] tracking-wide text-muted md:col-span-2">{postDate(post)}</span>
									<div className="md:col-span-7">
										<h2 className="display text-2xl leading-snug text-ink transition-colors duration-300 group-hover:text-accent md:text-3xl">{post.title}</h2>
										<p className="mt-2 text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
									</div>
									<span className="flex items-center justify-between gap-3 md:col-span-3 md:justify-end">
										<span className="flex flex-wrap gap-1.5">
											{tagsOf(post).map((tag) => (
												<span key={tag} className="chip">
													#{tag}
												</span>
											))}
										</span>
										<ArrowRight size={18} className="shrink-0 text-faint transition-all duration-300 group-hover:translate-x-1 group-hover:text-ink" />
									</span>
								</Link>
							</motion.li>
						))}
					</AnimatePresence>
				</ul>

				{filtered.length === 0 && activeTag && <p className="py-12 text-center text-muted">{t.home.noPostsWithTag(activeTag)}</p>}
				{list === "failed" && <p className="py-12 text-center text-muted">{blogFailures[language].list}</p>}
				{next !== null && (
					<div className="mt-12 flex flex-col items-center gap-4">
						<button
							ref={moreRef}
							type="button"
							onClick={loadMore}
							aria-disabled={load === "loading"}
							className={cn("inline-flex h-12 items-center rounded-full border border-line-strong px-6 text-sm font-medium hover:border-ink", load === "loading" ? "text-muted" : "text-ink")}
						>
							{load === "loading" ? moreWords[language].loading : moreWords[language].more}
						</button>
						{load === "failed" && (
							<p role="alert" className="text-center text-muted">
								{moreWords[language].failed}
							</p>
						)}
					</div>
				)}
			</div>
		</div>
	);
};

export default memo(BlogPage);
