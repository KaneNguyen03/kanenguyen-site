import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useMedia } from "../components/stack/StackScene";
import Words from "./Words";

export function readSlats(value: string) {
	const [, was, now, unit] = value.match(/^(\d+)\s*→\s*(\d+)\s*(\D*)$/) ?? [];
	const [count, left] = [Number(was), Number(now)];
	return count > left && left > 0 && count < 100 ? { was, now, unit: unit.trim(), count, left } : null;
}

const Slats = ({ value }: { value: string }) => {
	const tall = useMedia("(max-width: 820px)");
	const drawing = useRef<SVGSVGElement>(null);
	const [lit, setLit] = useState(false);
	const read = readSlats(value);

	useEffect(() => {
		const watch = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				watch.disconnect();
				setLit(true);
			},
			{ rootMargin: "0px 0px -35%" },
		);
		if (drawing.current) watch.observe(drawing.current);
		return () => watch.disconnect();
	}, []);

	if (!read)
		return (
			<strong className="hm-plain">
				<Words text={value} />
			</strong>
		);

	const { was, now, unit, count, left } = read;
	const [width, height] = tall ? [350, 480] : [1360, 400];
	const pitch = (tall ? height : width) / count;
	const gap = tall ? 0.4 : 1;
	const squeeze = tall ? 0.52 : 0.56;
	const middle = width - (left * pitch) / 2;
	const slats = Array.from({ length: count }, (_, i) => {
		const [start, size] = [i * pitch + gap, pitch - 2 * gap];
		const seen = start + size / 2 - size / 2 / squeeze;
		const box = tall ? { x: 0, y: start, width, height: size } : { x: start, y: 0, width: size, height };
		const view = tall ? [0, seen, width, size / squeeze] : [seen, 0, size / squeeze, height];
		const kept = i >= count - left;
		return { box, view: view.join(" "), kept, turn: kept ? i - count + left : i };
	});

	return (
		<>
			<strong className="hm-sr">
				<Words text={value} />
			</strong>
			<svg
				ref={drawing}
				className="hm-slats"
				viewBox={`0 0 ${width} ${height}`}
				aria-hidden="true"
				data-lit={lit}
			>
				<defs>
					<linearGradient id="hm-air" gradientUnits="userSpaceOnUse" x2={tall ? 0 : width} y2={tall ? height : 0}>
						<stop stopColor="var(--hm-blue)" />
						<stop offset="0.34" stopColor="var(--hm-violet)" />
						<stop offset="0.68" stopColor="var(--hm-amber)" />
						<stop offset="0.95" stopColor="var(--hm-peach)" />
					</linearGradient>
					<linearGradient id="hm-rib" x2={tall ? 0 : 1} y2={tall ? 1 : 0}>
						<stop stopColor="var(--hm-shine)" />
						<stop offset="0.16" stopColor="#fff" stopOpacity="0.22" />
						<stop offset="0.5" stopColor="#fff" stopOpacity="0" />
						<stop offset="0.84" stopColor="#0a1a1c" stopOpacity="0.07" />
						<stop offset="1" stopColor="#0a1a1c" stopOpacity="0.26" />
					</linearGradient>
					<g id="hm-was">
						<text x={tall ? -8 : -18} y={tall ? 206 : 356} fontSize={tall ? 256 : 456}>
							{was}
						</text>
						<path d={tall ? "M175 238V414M135 374l40 40 40-40" : "M690 199H1190M1112 121l78 78-78 78"} />
					</g>
				</defs>
				{slats.map(({ box, view, kept, turn }, i) => (
					<g key={i} className={kept ? "hm-kept" : undefined} style={{ "--hm-i": turn } as CSSProperties}>
						<rect {...box} rx={tall ? 2 : 4} fill={kept ? "var(--hm-go)" : "url(#hm-air)"} fillOpacity={kept ? 1 : 0.2} />
						{!kept && (
							<svg {...box} viewBox={view} preserveAspectRatio="none">
								<use href="#hm-was" />
							</svg>
						)}
						<rect {...box} rx={tall ? 2 : 4} fill="url(#hm-rib)" />
					</g>
				))}
				{tall ? (
					<text className="hm-now" x="10" y={height - 11} fontSize="46">
						{now} {unit}
					</text>
				) : (
					<g className="hm-now" textAnchor="middle">
						<text x={middle} y="290" fontSize="196">
							{now}
						</text>
						<text x={middle} y="356" fontSize={unit.length > 3 ? 46 : 58}>
							{unit}
						</text>
					</g>
				)}
			</svg>
		</>
	);
};

export default Slats;
