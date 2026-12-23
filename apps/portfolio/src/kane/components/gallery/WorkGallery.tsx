import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import { cn } from "../../lib/utils";
import ProjectPlaceholder from "../ProjectPlaceholder";
import { canRunScene, whenIdleAfterLoad } from "../stack/StackScene";
import type { GalleryHandle, GalleryItem } from "./galleryRenderer";

interface WorkGalleryProps {
	items: GalleryItem[];
	renderText: (index: number, active: boolean) => ReactNode;
}

const pad = (n: number) => String(n).padStart(2, "0");

const WorkGallery = ({ items, renderText }: WorkGalleryProps) => {
	const count = items.length;
	const { theme } = useTheme();
	const blocks = useRef<Array<HTMLElement | null>>([]);
	const stageRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const handleRef = useRef<GalleryHandle | null>(null);
	const progressRef = useRef(0);
	const themeRef = useRef(theme);
	const [active, setActive] = useState(0);
	const [state, setState] = useState<"poster" | "live" | "still">("poster");
	const [canvasKey, setCanvasKey] = useState(0);
	const itemsRef = useRef(items);
	itemsRef.current = items;
	const itemKey = items.map((it) => it.image ?? it.title).join("|");
	const textKey = items.map((it) => `${it.title}\n${it.period}`).join("\n");

	useEffect(() => {
		themeRef.current = theme;
		handleRef.current?.setTheme(theme);
	}, [theme]);

	useEffect(() => {
		handleRef.current?.setItems(itemsRef.current);
	}, [textKey]);

	useEffect(() => {
		let raf = 0;
		const read = () => {
			raf = 0;
			const mid = window.innerHeight * 0.5;
			const centers = blocks.current.map((el) => {
				const r = el?.getBoundingClientRect();
				return r ? r.top + r.height / 2 : 0;
			});
			let p = 0;
			if (mid >= centers[centers.length - 1]) p = centers.length - 1;
			else if (mid > centers[0]) {
				const k = centers.findIndex((c, i) => i < centers.length - 1 && mid >= c && mid < centers[i + 1]);
				p = k + (mid - centers[k]) / Math.max(1, centers[k + 1] - centers[k]);
			}
			progressRef.current = p;
			handleRef.current?.setProgress(p);
			setActive(Math.round(p));
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
		};
	}, []);

	useEffect(() => {
		const stage = stageRef.current;
		if (!stage || !canRunScene()) {
			setState("still");
			return;
		}
		let cancelled = false;
		let cancelSchedule = () => {};
		const teardown = () => {
			handleRef.current?.dispose();
			handleRef.current = null;
			setState("poster");
			setCanvasKey((k) => k + 1);
		};
		const near = new IntersectionObserver(
			(entries) => {
				if (!entries[0]?.isIntersecting) return;
				near.disconnect();
				cancelSchedule = whenIdleAfterLoad(() => {
					import("./galleryRenderer")
						.then(({ createGallery }) => {
							const canvas = canvasRef.current;
							if (cancelled || !canvas) return;
							handleRef.current = createGallery({
								canvas,
								container: stage,
								items: itemsRef.current,
								theme: themeRef.current,
								progress: progressRef.current,
								onReady: () => !cancelled && setState("live"),
								onContextLost: () => {
									cancelled = true;
									teardown();
									setState("still");
								},
							});
							if (!handleRef.current) setState("still");
						})
						.catch(() => setState("still"));
				});
			},
			{ rootMargin: "100% 0px" },
		);
		near.observe(stage);
		return () => {
			cancelled = true;
			near.disconnect();
			cancelSchedule();
			teardown();
		};
	}, [itemKey]);

	return (
		<div className="grid grid-cols-12 gap-12">
			<div className="col-span-5">
				{Array.from({ length: count }, (_, i) => (
					<article
						key={i}
						ref={(el) => {
							blocks.current[i] = el;
						}}
						className="flex min-h-[68vh] flex-col justify-center border-t border-line py-12"
					>
						{renderText(i, i === active)}
					</article>
				))}
			</div>
			<div className="col-span-7 border-t border-line pt-12">
				<div
					ref={stageRef}
					aria-hidden="true"
					data-scene="gallery"
					data-state={state}
					className="gallery-stage sticky top-[calc(16vh+2rem)] h-[68vh] overflow-hidden rounded-[18px] border border-line"
				>
					{items.map((it, i) => {
						const poster = cn(
							"absolute left-1/2 top-[45%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-xl shadow-[0_30px_60px_-20px_rgb(2_6_23/0.45)] transition-opacity duration-700 ease-orbit",
							i === active && state !== "live" ? "opacity-100" : "opacity-0",
						);
						return it.image ? (
							<img key={it.image} src={it.image} alt="" decoding="async" loading={i === 0 ? "eager" : "lazy"} className={poster} />
						) : (
							<ProjectPlaceholder key={it.title} title={it.title} period={it.period} className={cn(poster, "aspect-[16/10] border border-line bg-paper-2")} />
						);
					})}
					<canvas key={canvasKey} ref={canvasRef} className={cn("absolute inset-0 h-full w-full transition-opacity duration-1000 ease-orbit", state === "live" ? "opacity-100" : "opacity-0")} />
					<p className="pointer-events-none absolute bottom-4 left-5 font-mono text-[11px] tracking-[0.18em] text-muted">
						{pad(active + 1)} / {pad(count)}
					</p>
				</div>
			</div>
		</div>
	);
};

export default WorkGallery;
