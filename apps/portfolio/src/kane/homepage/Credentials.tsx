import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import { Link } from "../router-shim";
import NewTab from "./NewTab";
import Plate from "./Plate";

const OTHERS = 3;

const Credentials = () => {
	const { certifications } = usePortfolioData();
	const { t } = useTranslation();
	const featured = certifications.find((c) => c.featured) ?? certifications[0];
	if (!featured) return null;
	const others = certifications.filter((c) => c !== featured).slice(0, OTHERS);

	const verify = (name: string, url: string, className: string) => (
		<a className={`${className} hm-out`} href={url} target="_blank" rel="noopener noreferrer">
			{t.education.verify}
			<span className="hm-sr">: {name}</span>
			<NewTab />
		</a>
	);

	return (
		<section className="hm hm-part hm-cred" aria-labelledby="credentials-title">
			<h2 id="credentials-title">{t.home.credentialsTitle}</h2>
			<ul>
				<li className="hm-card">
					<Plate of="cloud" />
					<h3 lang="en">{featured.name.replace(" –", "\u00a0–")}</h3>
					<div>
						<p>{featured.summary}</p>
						<p className="hm-dim">
							{featured.issuer} · {featured.date}
						</p>
					</div>
					<p>{verify(featured.name, featured.url, "hm-btn")}</p>
				</li>
				{others.map(({ name, issuer, date, url }) => (
					<li key={url} className="hm-row">
						<h3 lang="en">{name}</h3>
						<p className="hm-dim">
							{issuer} · {date}
						</p>
						{verify(name, url, "hm-link")}
					</li>
				))}
			</ul>
			<Link to="/education" className="hm-link">
				{t.home.viewAllCredentials}
			</Link>
		</section>
	);
};

export default Credentials;
