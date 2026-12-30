import { Fragment, useRef } from "react";
import cvFile from "../assets/Kane_Nguyen_CV.pdf";
import StackScene from "../components/stack/StackScene";
import { STACK_LAYERS } from "../components/stack/types";
import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import Words from "./Words";

interface FirstScreenProps {
	live: boolean;
	paused: boolean;
	held: boolean;
	onLiveChange: (live: boolean) => void;
}

const FirstScreen = ({ live, paused, held, onLiveChange }: FirstScreenProps) => {
	const { personalInfo } = usePortfolioData();
	const { t } = useTranslation();
	const nameRef = useRef<HTMLSpanElement>(null);
	const { title } = personalInfo;
	const cut = title.lastIndexOf(" ", title.indexOf(","));

	return (
		<section className="hm hm-first" aria-labelledby="hero-title" data-live={live}>
			<StackScene
				name={nameRef}
				title={t.home.stackTitle}
				labels={STACK_LAYERS.map((layer) => t.home.stackLayers[layer].label)}
				paused={paused}
				held={held}
				live={live}
				onLiveChange={onLiveChange}
			/>
			<p className="hm-open">
				<strong>{t.home.heroStatus}</strong>
				<span>
					<Words text={t.home.heroWhere} />
				</span>
			</p>
			<h1 id="hero-title">
				<span ref={nameRef} className="hm-name">
					<i className="hm-tower hm-rear" aria-hidden="true" />
					{personalInfo.name.split(" ").map((word) => (
						<Fragment key={word}>
							<span className="hm-word">{word}</span>{" "}
						</Fragment>
					))}
					<i className="hm-tower hm-fore" aria-hidden="true" />
				</span>
				<span className="hm-role">
					<span>{title.slice(0, cut)}</span> <span>{title.slice(cut + 1)}</span>
				</span>
			</h1>
			<div className="hm-foot">
				<div>
					<p className="hm-lead">
						<Words text={t.home.heroLead} />
					</p>
					<p className="hm-do">
						<a className="hm-btn hm-go" href="#work-title">
							{t.heroSection.viewProjects}
						</a>
						<a className="hm-btn" href={cvFile} download="Kane_Nguyen_CV.pdf">
							{t.heroSection.downloadCv}
						</a>
						<a className="hm-link" href={`mailto:${personalInfo.email}`}>
							{t.home.ctaSecondary}
						</a>
					</p>
				</div>
				<ul className="hm-proof">
					{t.home.heroProof.map((item) => (
						<li key={item.value}>
							<strong>
								<Words text={item.value} />
							</strong>{" "}
							<span>
								<Words text={item.label} />
							</span>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
};

export default FirstScreen;
