import { useEffect, useLayoutEffect, useRef } from "react";
import arcade from "./stills/arcade-cutout.avif";
import bowl from "./stills/bowl-cutout.avif";
import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import NewTab from "./NewTab";
import { useNear } from "./useNear";

const BUILT = [
	{ name: "Neon Arcade – Rust + WebAssembly Game Hub", picture: arcade, width: 273, height: 420 },
	{ name: "Poke Life v2 – Agent-built Rebuild", picture: bowl, width: 333, height: 420 },
];
const RING = ["hm-lit", "hm-rim-out", "hm-rim-in", "hm-gloss-out", "hm-gloss", "hm-gloss-in"];
const NARROW = /[ILTU]/i;

export const weave = (word: string) => {
	let under = false;
	return [...word].map((letter) => {
		under = !under && NARROW.test(letter);
		return { letter, under };
	});
};

interface LoopProps {
	seen: boolean;
	paused: boolean;
	onSeen: (seen: boolean) => void;
}

const Loop = ({ seen, paused, onSeen }: LoopProps) => {
	const { projects } = usePortfolioData();
	const { t } = useTranslation();
	const loop = useRef<HTMLDivElement>(null);
	const bead = useRef<HTMLElement>(null);
	const [pictures, near] = useNear<HTMLUListElement>();

	useEffect(() => {
		const watch = new IntersectionObserver((entries) => onSeen(entries[entries.length - 1].isIntersecting));
		if (loop.current) watch.observe(loop.current);
		return () => {
			watch.disconnect();
			onSeen(false);
		};
	}, [onSeen]);

	useLayoutEffect(() => {
		const ring = bead.current?.parentElement;
		if (!bead.current || !ring) return;
		const fit = () => {
			const half = parseFloat(getComputedStyle(ring).getPropertyValue("--hm-thick")) / 2;
			const corner = parseFloat(getComputedStyle(ring).getPropertyValue("--hm-round")) - half;
			const [right, bottom] = [ring.offsetWidth - half, ring.offsetHeight - half];
			const turn = (x: number, y: number) => `A${corner} ${corner} 0 0 1 ${x} ${y}`;
			const path = `M${half + corner} ${half}H${right - corner}${turn(right, half + corner)}V${bottom - corner}${turn(right - corner, bottom)}H${half + corner}${turn(half, bottom - corner)}V${half + corner}${turn(half + corner, half)}Z`;
			bead.current?.style.setProperty("offset-path", `path("${path}")`);
		};
		fit();
		const resized = new ResizeObserver(fit);
		resized.observe(ring);
		return () => resized.disconnect();
	}, []);

	return (
		<section className="hm hm-part hm-how" aria-labelledby="ship-title">
			<div ref={loop} className="hm-loop">
				<div className="hm-mid">
					<h2 id="ship-title">{t.home.shipTitle}</h2>
					<p>{t.home.shipSubtitle}</p>
				</div>
				<div className="hm-track">
					<div className="hm-ring" aria-hidden="true">
						<i className="hm-air" />
						<svg>
							{RING.map((part) => (
								<rect key={part} className={part} />
							))}
						</svg>
					</div>
					<div className="hm-ring hm-front" aria-hidden="true">
						<i className="hm-blur" />
						<i className="hm-air" />
						<b ref={bead} className="hm-bead" data-moves={seen && !paused} />
					</div>
					<ol className="hm-steps">
						{t.home.shipSteps.map(({ title, body }) => (
							<li key={title}>
								<h3 className="hm-step">
									<span className="hm-sr">{title}</span>
									<span aria-hidden="true">
										{weave(title).map(({ letter, under }, i) => (
											<span key={i} className={under ? undefined : "hm-up"}>
												{letter}
											</span>
										))}
									</span>
								</h3>
								<p>{body}</p>
							</li>
						))}
					</ol>
				</div>
				<div className="hm-built">
					<ul ref={pictures}>
						{BUILT.map(({ name, picture, width, height }) => {
							const project = projects.find((p) => p.name === name);
							const href = project?.liveDemo || project?.github;
							return (
								href && (
									<li key={name}>
										<a href={href} target="_blank" rel="noopener noreferrer">
											<img src={near ? picture : undefined} alt="" width={width} height={height} decoding="async" />
											<span className="hm-out">{name.split(" – ")[0]}</span>
											<NewTab />
										</a>
									</li>
								)
							);
						})}
					</ul>
					<p className="hm-dim">{t.home.builtWithAgents}</p>
				</div>
			</div>
		</section>
	);
};

export default Loop;
