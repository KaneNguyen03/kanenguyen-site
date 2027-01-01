import { type CSSProperties, Fragment, type MouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { canRunScene, useCompactScene, useMedia, usePrefersReducedMotion, whenIdleAfterLoad } from "../components/stack/StackScene";
import { usePortfolioData } from "../data/portfolio";
import { useTranslation } from "../i18n/useTranslation";
import { Link } from "../router-shim";
import Words from "./Words";
import { SKIES, screensAt, turnAt, twoLines, type World } from "./stage";
import type { WorldsHandle } from "./worldsRenderer";

interface Featured {
	name: string;
	world: World;
	size: [number, number];
	text?: number;
	pictured?: string;
	playable?: boolean;
}

const FEATURED: Featured[] = [
	{ name: "B-eInvoice – AP Automation for Enterprises", world: "paper", size: [1590, 776], text: 1 },
	{ name: "Poke Life v2 – Agent-built Rebuild", world: "bowl", size: [1600, 843], pictured: "Poke Life Food Management" },
	{ name: "Neon Arcade – Rust + WebAssembly Game Hub", world: "arcade", size: [1600, 835], playable: true },
	{ name: "Moon Rabbit Tea Garden – Cozy Idle Game in Unity", world: "garden", size: [1080, 564], playable: true },
];

const NO_ROOM = [
	"(max-height: 559.98px)",
	"(max-width: 820px) and (max-height: 619.98px)",
	"(max-width: 350px) and (max-height: 639.98px)",
].join();

const TURN_MS = 800;

const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const lines = (title: string) =>
	twoLines(title).map((line, i) => (
		<Fragment key={line}>
			{i > 0 && " "}
			<i>{line}</i>
		</Fragment>
	));

const Out = ({ href, label, about }: { href: string; label: string; about: string }) => {
	const { t } = useTranslation();
	return (
		<a className="hm-link hm-out" href={href} target="_blank" rel="noopener noreferrer">
			{label}
			<span className="hm-sr">
				{" "}
				{about} ({t.common.opensInNewTab})
			</span>
		</a>
	);
};

let tooSlow = false;

interface WorldsProps {
	paused: boolean;
	held: boolean;
	onLiveChange: (live: boolean) => void;
	onHold: (held: boolean) => void;
}

const Worlds = ({ paused, held, onLiveChange, onHold }: WorldsProps) => {
	const { projects } = usePortfolioData();
	const { t } = useTranslation();
	const reduceMotion = usePrefersReducedMotion();
	const compact = useCompactScene();
	const pinned = !useMedia(NO_ROOM);
	const section = useRef<HTMLElement>(null);
	const stage = useRef<HTMLDivElement>(null);
	const scene = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const list = useRef<HTMLOListElement>(null);
	const full = useRef<HTMLDialogElement>(null);
	const handle = useRef<WorldsHandle | null>(null);
	const turn = useRef(0);
	const latest = useRef({ paused, held });
	const [front, setFront] = useState(0);
	const [near, setNear] = useState(false);
	const [asked, setAsked] = useState<number[]>([]);
	const [state, setState] = useState<"poster" | "live" | "still">("poster");
	const [canvasKey, setCanvasKey] = useState(0);
	const [picture, setPicture] = useState<{ src: string; title: string } | null>(null);

	const find = (name?: string) => projects.find((project) => project.name === name);
	const items = FEATURED.flatMap((featured) => {
		const project = find(featured.name);
		if (!project) return [];
		const [title, subtitle] = project.name.split(/\s+[–-]\s+/);
		const shown = find(featured.pictured) ?? project;
		return [{ ...featured, project, title, subtitle, shown, called: shown === project ? title : shown.name }];
	});
	const count = items.length;
	const worlds = items.map((item) => item.world).join();

	const turnTo = useCallback(
		(index: number) => {
			if (!pinned) return list.current?.children[index]?.scrollIntoView();
			if (!section.current || !stage.current) return;
			const top = section.current.getBoundingClientRect().top + window.scrollY;
			window.scrollTo({ top: top + index * stage.current.offsetHeight });
		},
		[pinned],
	);

	useEffect(() => {
		latest.current = { paused, held };
		handle.current?.setPaused(paused);
		handle.current?.setHeld(held);
	}, [paused, held]);

	useEffect(() => {
		let cancelSchedule = () => {};
		const watch = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				watch.disconnect();
				cancelSchedule = whenIdleAfterLoad(() => setNear(true));
			},
			{ rootMargin: "100% 0px" },
		);
		if (section.current) watch.observe(section.current);
		return () => {
			watch.disconnect();
			cancelSchedule();
		};
	}, []);

	useEffect(() => {
		if (!near) return;
		setAsked((before) => [...new Set([...before, front - 1, front, front + 1])]);
	}, [near, front]);

	useLayoutEffect(() => {
		const fit = () => {
			for (const title of list.current?.querySelectorAll<HTMLElement>(".hm-title") ?? []) {
				const { width, fontSize } = getComputedStyle(title);
				title.style.setProperty("--hm-wide", (parseFloat(width) / parseFloat(fontSize)).toFixed(3));
			}
		};
		fit();
		document.fonts?.addEventListener("loadingdone", fit);
		return () => document.fonts?.removeEventListener("loadingdone", fit);
	}, [worlds, pinned]);

	useLayoutEffect(() => {
		let frame = 0;
		let last = 0;
		let started = false;
		const goal = () => {
			if (!section.current || !stage.current || !list.current) return 0;
			if (!pinned) {
				const tops = [...list.current.children].map((item) => item.getBoundingClientRect().top);
				return screensAt(tops.filter((top) => top < window.innerHeight / 2).length - 1, count);
			}
			const screens = -section.current.getBoundingClientRect().top / (stage.current.offsetHeight || 1);
			return reduceMotion ? Math.round(screensAt(screens, count)) : turnAt(screens, count);
		};
		const wake = () => {
			frame ||= requestAnimationFrame(tick);
		};
		const tick = (now: number) => {
			frame = 0;
			const to = goal();
			const jump = !started || !pinned || reduceMotion || Math.abs(to - turn.current) < 0.0005;
			const seconds = last ? Math.min(now - last, 60) / 1000 : 0.016;
			started = true;
			turn.current = jump ? to : turn.current + (to - turn.current) * (1 - Math.exp(-10 * seconds));
			stage.current?.style.setProperty("--hm-turn", turn.current.toFixed(4));
			handle.current?.setTurn(turn.current);
			setFront(Math.round(turn.current));
			last = jump ? 0 : now;
			if (!jump) wake();
		};
		tick(0);
		window.addEventListener("scroll", wake, { passive: true });
		window.addEventListener("resize", wake);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", wake);
			window.removeEventListener("resize", wake);
		};
	}, [pinned, reduceMotion, count]);

	useEffect(() => {
		let aim = 0;
		let pressed = -Infinity;
		const onKeyDown = (e: KeyboardEvent) => {
			const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
			const box = section.current?.getBoundingClientRect();
			if (!step || !box || !stage.current || !pinned || e.defaultPrevented) return;
			if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			if (box.top > 1 || box.bottom < stage.current.offsetHeight - 1) return;
			if (document.querySelector("dialog[open]") || (e.target as Element).closest?.("header")) return;
			e.preventDefault();
			const turning = e.timeStamp - pressed < TURN_MS;
			const from = turning ? aim : Math.round(-box.top / stage.current.offsetHeight);
			aim = screensAt(from + step, count);
			pressed = e.timeStamp;
			turnTo(aim);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [pinned, count, turnTo]);

	useEffect(() => {
		if (picture) full.current?.showModal();
		onHold(picture !== null);
	}, [picture, onHold]);

	useEffect(() => {
		if (reduceMotion || !pinned || tooSlow) {
			setState("still");
			return;
		}
		if (!near) {
			setState("poster");
			return;
		}
		if (!canRunScene()) {
			setState("still");
			return;
		}
		let cancelled = false;
		const teardown = () => {
			if (cancelled) return;
			cancelled = true;
			onLiveChange(false);
			setState("poster");
			if (!handle.current) return;
			handle.current.dispose();
			handle.current = null;
			setCanvasKey((key) => key + 1);
		};
		const giveUp = () => {
			if (cancelled) return;
			teardown();
			setState("still");
		};
		import("./worldsRenderer")
			.then(({ createWorlds }) => {
				if (cancelled || !canvas.current || !scene.current || !list.current) return;
				handle.current = createWorlds({
					canvas: canvas.current,
					container: scene.current,
					titles: [...list.current.querySelectorAll<HTMLElement>(".hm-title")],
					worlds: worlds.split(",") as World[],
					turn: turn.current,
					...latest.current,
					compact,
					onReady: () => {
						setState("live");
						onLiveChange(true);
					},
					onStop: (slow) => {
						tooSlow ||= slow;
						giveUp();
					},
				});
				if (!handle.current) giveUp();
			})
			.catch(giveUp);
		return teardown;
	}, [near, reduceMotion, pinned, compact, worlds, onLiveChange]);

	if (count === 0) return null;

	const onTurnLink = (e: MouseEvent, index: number) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		turnTo(index);
		list.current?.children[index]?.querySelector<HTMLElement>(".hm-title")?.focus({ preventScroll: true });
	};

	return (
		<section
			ref={section}
			className="hm hm-worlds"
			aria-labelledby="work-title"
			data-pinned={pinned}
			style={{ "--hm-count": count } as CSSProperties}
		>
			{pinned && items.map((item, i) => <i key={item.name} id={slug(item.title)} className="hm-mark" style={{ top: `${i * 100}svh` }} />)}
			<h2 id="work-title">
				<span>{t.home.selectedWork}</span>
			</h2>
			<div
				ref={stage}
				className="hm-stage"
				data-scene="gallery"
				data-state={state}
				style={{ "--hm-cap": SKIES[items[front].world].cap } as CSSProperties}
			>
				<div ref={scene} className="hm-sky" aria-hidden="true">
					<canvas key={canvasKey} ref={canvas} />
				</div>
				<div className="hm-intro">
					<p>{t.home.selectedWorkSubtitle}</p>
					<Link to="/projects" className="hm-link">
						{t.home.viewAllProjects}
					</Link>
				</div>
				<ol ref={list}>
					{items.map(({ name, world, project, title, subtitle, shown, called, size, text = 0, playable }, i) => (
						<li
							key={name}
							id={pinned ? undefined : slug(title)}
							data-front={i === front}
							style={{ "--hm-place": i, ...(!pinned && { "--hm-cap": SKIES[world].cap }) } as CSSProperties}
							onFocus={() => pinned && i !== front && turnTo(i)}
						>
							<i
								className="hm-still"
								aria-hidden="true"
								data-world={world}
								data-asked={asked.includes(i)}
								style={{ "--hm-top": SKIES[world].top, "--hm-horizon": SKIES[world].horizon, "--hm-floor": SKIES[world].ground } as CSSProperties}
							/>
							<h3 className="hm-title" tabIndex={-1} onClick={() => pinned && i !== front && turnTo(i)}>
								<span>{lines(title)}</span>
								<span className="hm-edge" aria-hidden="true">
									{lines(title)}
								</span>
							</h3>
							<div className="hm-facts">
								{subtitle && (
									<p lang="en">
										<strong>{subtitle}</strong>
									</p>
								)}
								<p>
									<Words text={project.responsibilities[text]} />
								</p>
								<p className="hm-soft">{[project.period, ...project.technologies.slice(0, 5)].join("\u00a0· ")}</p>
								<p className="hm-ways">
									{project.liveDemo && (
										<Out href={project.liveDemo} label={playable ? t.home.playInBrowser : t.common.liveDemo} about={title} />
									)}
									{project.github && <Out href={project.github} label={t.common.sourceCode} about={title} />}
									<Link to="/projects" className="hm-link">
										{t.common.readMore}
										<span className="hm-sr">: {title}</span>
									</Link>
								</p>
							</div>
							{shown.image && (
								<div className="hm-shot">
									<button
										type="button"
										aria-haspopup="dialog"
										onClick={() => setPicture({ src: shown.image!, title: called })}
									>
										<img
											src={asked.includes(i) ? shown.image : undefined}
											alt={called}
											width={size[0]}
											height={size[1]}
											decoding="async"
										/>
									</button>
									{shown !== project && (
										<div>
											<p>
												<span lang="en">{shown.name}</span>
												<br />
												{shown.period}
											</p>
											{shown.liveDemo && <Out href={shown.liveDemo} label={t.common.liveDemo} about={shown.name} />}
										</div>
									)}
								</div>
							)}
						</li>
					))}
				</ol>
				<nav className="hm-turns" aria-label={t.home.selectedWork}>
					{items.map(({ name, title }, i) => (
						<a key={name} href={`#${slug(title)}`} aria-current={i === front || undefined} onClick={(e) => onTurnLink(e, i)}>
							<span aria-hidden="true">{i + 1}</span>
							<b>{title}</b>
						</a>
					))}
				</nav>
			</div>
			<dialog
				ref={full}
				className="hm-full"
				aria-label={picture?.title}
				onClose={() => setPicture(null)}
				onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
			>
				<button type="button" onClick={() => full.current?.close()}>
					{t.common.close}
				</button>
				{picture && <img src={picture.src} alt={picture.title} />}
			</dialog>
		</section>
	);
};

export default Worlds;
