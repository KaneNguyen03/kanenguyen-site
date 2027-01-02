import { type RefObject, useEffect, useRef, useState } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import type { StackHandle } from "./stackRenderer";
import { STACK_LAYERS } from "./types";

const matches = (query: string) => window.matchMedia(query).matches;

export function canRunScene(): boolean {
	const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
	if (nav.connection?.saveData) return false;
	if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return false;
	if ((navigator.hardwareConcurrency || 4) <= 2) return false;
	if (matches("(forced-colors: active)") || matches("(prefers-reduced-data: reduce)")) return false;
	try {
		const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
		if (!gl) return false;
		gl.getExtension("WEBGL_lose_context")?.loseContext();
		return true;
	} catch {
		return false;
	}
}

export function useMedia(query: string): boolean {
	const [on, setOn] = useState(() => matches(query));
	useEffect(() => {
		const media = window.matchMedia(query);
		const read = () => setOn(media.matches);
		read();
		media.addEventListener("change", read);
		return () => media.removeEventListener("change", read);
	}, [query]);
	return on;
}

export const usePrefersReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

export const useCompactScene = () => useMedia("(max-width: 767px), (pointer: coarse)");

export function whenIdleAfterLoad(cb: () => void): () => void {
	let idleId = 0;
	let timeoutId = 0;
	const go = () => {
		if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(cb, { timeout: 1500 });
		else timeoutId = window.setTimeout(cb, 300);
	};
	if (document.readyState === "complete") go();
	else window.addEventListener("load", go, { once: true });
	return () => {
		window.removeEventListener("load", go);
		if (idleId) window.cancelIdleCallback(idleId);
		if (timeoutId) window.clearTimeout(timeoutId);
	};
}

let tooSlow = false;

interface StackSceneProps {
	name: RefObject<HTMLElement | null>;
	title: string;
	labels: string[];
	paused: boolean;
	held: boolean;
	live: boolean;
	onLiveChange: (live: boolean) => void;
}

const StackScene = ({ name, title, labels, paused, held, live, onLiveChange }: StackSceneProps) => {
	const { theme } = useTheme();
	const reduceMotion = usePrefersReducedMotion();
	const compact = useCompactScene();
	const scene = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const glass = useRef<HTMLCanvasElement>(null);
	const tags = useRef<HTMLUListElement>(null);
	const handle = useRef<StackHandle | null>(null);
	const latest = useRef({ theme, paused, held });
	const [still, setStill] = useState(false);
	const [canvasKey, setCanvasKey] = useState(0);

	useEffect(() => {
		latest.current = { theme, paused, held };
		handle.current?.setTheme(theme);
		handle.current?.setPaused(paused);
		handle.current?.setHeld(held);
	}, [theme, paused, held]);

	useEffect(() => {
		if (reduceMotion || tooSlow || !canRunScene()) {
			setStill(true);
			return;
		}
		setStill(false);
		let cancelled = false;
		const teardown = () => {
			if (cancelled) return;
			cancelled = true;
			onLiveChange(false);
			if (!handle.current) return;
			handle.current.dispose();
			handle.current = null;
			setCanvasKey((key) => key + 1);
		};
		const giveUp = () => {
			if (cancelled) return;
			teardown();
			setStill(true);
		};
		const cancelSchedule = whenIdleAfterLoad(() => {
			import("./stackRenderer")
				.then(({ createStack }) => {
					const section = scene.current?.parentElement;
					if (cancelled || !section || !canvas.current || !glass.current || !name.current || !tags.current) return;
					handle.current = createStack({
						canvas: canvas.current,
						glass: glass.current,
						section,
						name: name.current,
						labels: [...tags.current.children] as HTMLElement[],
						...latest.current,
						compact,
						onReady: () => onLiveChange(true),
						onStop: (slow) => {
							tooSlow ||= slow;
							giveUp();
						},
					});
					if (!handle.current) giveUp();
				})
				.catch(giveUp);
		});
		return () => {
			cancelSchedule();
			teardown();
		};
	}, [reduceMotion, compact, name, onLiveChange]);

	return (
		<>
			<div
				ref={scene}
				className="hm-scene"
				aria-hidden="true"
				data-scene="stack"
				data-state={live ? "live" : still ? "still" : "poster"}
			>
				<canvas key={canvasKey} ref={canvas} />
			</div>
			<canvas key={`glass-${canvasKey}`} ref={glass} className="hm-glass" aria-hidden="true" />
			<ul ref={tags} className="hm-tags" aria-label={title}>
				{STACK_LAYERS.map((layer, i) => (
					<li key={layer}>
						<a href={`#stack-${layer}`}>{labels[i]}</a>
					</li>
				))}
			</ul>
		</>
	);
};

export default StackScene;
