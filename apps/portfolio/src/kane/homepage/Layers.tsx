import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import Plate from "./Plate";

const CLUSTERS = [
	{ layer: "interface", technologies: ["React", "Next.js", "Angular", "TypeScript", "React Query", "Tailwind CSS"] },
	{ layer: "api", technologies: ["Node.js", "NestJS", "Fastify", "GraphQL", "REST", "WebSockets", "gRPC"] },
	{ layer: "data", technologies: ["PostgreSQL", "Prisma", "MongoDB", "Redis", "Zod"] },
	{ layer: "cloud", technologies: ["AWS (EC2, Lambda, SQS)", "Docker", "Cloudflare Workers", "GitHub Actions", "Jenkins"] },
] as const;
const POKE_LIFE = "Poke Life v2 – Agent-built Rebuild";

const Layers = () => {
	const { projects } = usePortfolioData();
	const { t } = useTranslation();
	const proof = (layer: (typeof CLUSTERS)[number]["layer"]) => {
		const text = t.home.stackLayers[layer].proof;
		if (layer === "cloud") return text.slice(text.indexOf(". ") + 2);
		const poke = projects.find(({ name }) => name === POKE_LIFE);
		return layer === "data" && poke ? `${poke.name.split(" – ")[0]}: ${poke.responsibilities[4]}` : text;
	};

	return (
		<section className="hm hm-part hm-stack" aria-labelledby="stack-title">
			<div className="hm-head">
				<h2 id="stack-title">{t.home.techStackTitle}</h2>
				<p>{t.home.techStackSubtitle}</p>
			</div>
			<ul className="hm-layers">
				{CLUSTERS.map(({ layer, technologies }) => (
					<li key={layer} id={`stack-${layer}`}>
						<h3>
							<Plate of={layer} />
							{t.home.stackLayers[layer].label}
						</h3>
						<div>
							<p className="hm-tech">{technologies.join(", ")}</p>
							<p className="hm-dim">{proof(layer)}</p>
						</div>
					</li>
				))}
			</ul>
		</section>
	);
};

export default Layers;
