import { useBlogPosts } from "../data/blog";
import { useTranslation } from "../i18n/useTranslation";
import { Link } from "../router-shim";

const POSTS = 3;

const Writing = () => {
	const posts = useBlogPosts().slice(0, POSTS);
	const { t } = useTranslation();
	return (
		<section className="hm hm-part hm-writing" aria-labelledby="writing-title">
			<h2 id="writing-title" lang="en">
				{t.home.technicalLabTitle}
			</h2>
			<div className="hm-head">
				<p>{t.home.technicalLabSubtitle}</p>
				<Link to="/blog" className="hm-link">
					{t.home.allPosts}
				</Link>
			</div>
			<ol className="hm-posts">
				{posts.map(({ slug, title, excerpt, date, tags }) => (
					<li key={slug}>
						<h3>
							<Link to={`/blog/${slug}`}>{title}</Link>
						</h3>
						<p>{excerpt}</p>
						<p className="hm-dim">
							<time dateTime={date}>{date}</time> {tags.slice(0, 2).map((tag) => `#${tag}`).join(" ")}
						</p>
					</li>
				))}
			</ol>
		</section>
	);
};

export default Writing;
