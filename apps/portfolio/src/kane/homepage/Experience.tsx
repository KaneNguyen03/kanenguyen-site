import type { CSSProperties } from "react";
import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import { Link } from "../router-shim";
import Slats from "./Slats";
import Words from "./Words";

const COLORS = ["--hm-green", "--hm-amber", "--hm-violet", "--hm-blue"];
const PROJECT = "Building Maintenance and Crack Monitoring System";

const Experience = () => {
	const { workExperience, education, projects } = usePortfolioData();
	const { t } = useTranslation();
	const [first, ...others] = t.home.impact;
	const project = projects.find(({ name }) => name === PROJECT);
	const numbers = (company: string) => others.filter(({ source }) => source.startsWith(`${company} · `));

	return (
		<>
			<section className="hm hm-part hm-record" aria-labelledby="record-title">
				<div className="hm-head">
					<h2 id="record-title">{t.home.recordTitle}</h2>
					<Link to="/experience" className="hm-link">
						{t.home.fullExperienceTimeline}
					</Link>
				</div>
				<figure>
					<Slats value={first.value} />
					<figcaption>
						<p>
							<Words text={first.label} />
						</p>
						<p className="hm-dim">{first.source}</p>
					</figcaption>
				</figure>
			</section>
			<section className="hm hm-part hm-jobs" aria-label={t.nav.experience}>
				<ol className="hm-line" style={{ "--hm-count": workExperience.length } as CSSProperties}>
					{workExperience.map(({ company, position, period }, i) => (
						<li
							key={company}
							style={{ "--hm-at": workExperience.length - i, "--hm-c": `var(${COLORS[i % COLORS.length]})` } as CSSProperties}
						>
							<div className="hm-made" data-many={numbers(company).length > 1}>
								{numbers(company).map(({ value, label, source }) => (
									<div key={value}>
										<strong>{value}</strong>
										<p>{label}</p>
										<p className="hm-dim">{source}</p>
									</div>
								))}
							</div>
							<h3>{company}</h3>
							<i className="hm-tube" aria-hidden="true" />
							<p className="hm-what">
								{position}
								<br />
								<span className="hm-dim">{period}</span>
							</p>
						</li>
					))}
				</ol>
				<ul className="hm-beside">
					{project && (
						<li>
							<h3 lang="en">{project.name}</h3>
							<p>{project.role.split(" — ")[0]}</p>
							<p className="hm-dim">{project.period}</p>
							<Link to="/projects" className="hm-link">
								{t.nav.projects}
							</Link>
						</li>
					)}
					{education.map(({ institution, degree, period, honors }) => (
						<li key={institution}>
							<h3>{institution}</h3>
							<p className="hm-dim">
								{degree}
								<br />
								{[period, honors].filter(Boolean).join("\u00a0· ")}
							</p>
						</li>
					))}
				</ul>
			</section>
		</>
	);
};

export default Experience;
