import cvFile from "../assets/Kane_Nguyen_CV.pdf";
import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import { NAV_ITEMS } from "../lib/navigation";
import { Link } from "../router-shim";
import NewTab from "./NewTab";
import Plate from "./Plate";
import Words from "./Words";

const Contact = () => {
	const { personalInfo } = usePortfolioData();
	const { t } = useTranslation();
	return (
		<section className="hm hm-last" aria-labelledby="cta-title">
			<p className="hm-open">
				<strong>{t.home.heroStatus}</strong>
				<span>
					<Words text={t.home.heroWhere} />
				</span>
			</p>
			<div className="hm-asked">
				<h2 id="cta-title">{t.home.ctaTitle}</h2>
				<Plate of="all" />
			</div>
			<div className="hm-answer">
				<a className="hm-reply" href={`mailto:${personalInfo.email}`}>
					{t.home.ctaSecondary}
				</a>
				<div>
					<p>
						<Words text={t.home.ctaBody} />
					</p>
					<p className="hm-do">
						<a className="hm-btn" href={cvFile} download="Kane_Nguyen_CV.pdf">
							{t.heroSection.downloadCv}
						</a>
						{[
							["LinkedIn", personalInfo.linkedin],
							["GitHub", personalInfo.github],
						].map(([label, href]) => (
							<a key={label} className="hm-link hm-out" href={href} target="_blank" rel="noopener noreferrer">
								{label}
								<NewTab />
							</a>
						))}
					</p>
				</div>
			</div>
		</section>
	);
};

export const End = () => {
	const { personalInfo } = usePortfolioData();
	const { t } = useTranslation();
	return (
		<footer className="hm hm-end">
			<p className="hm-dim">
				&copy; {new Date().getFullYear()} {personalInfo.name}. {t.footer.allRightsReserved}
			</p>
			<nav aria-label={t.footer.quickLinks}>
				<ul>
					{NAV_ITEMS.filter(({ path }) => path !== "/").map(({ path, key }) => (
						<li key={path}>
							<Link to={path}>{t.nav[key]}</Link>
						</li>
					))}
				</ul>
			</nav>
		</footer>
	);
};

export default Contact;
