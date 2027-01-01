export type World = "paper" | "bowl" | "arcade" | "garden";

export const SKIES: Record<World, { top: string; horizon: string; ground: string; light: string; cap: string }> = {
	paper: { top: "#0b1230", horizon: "#33498a", ground: "#090c1c", light: "#ffd7a0", cap: "#465482" },
	bowl: { top: "#1f0b16", horizon: "#80352f", ground: "#16080d", light: "#ffb08c", cap: "#963e3e" },
	arcade: { top: "#0d0620", horizon: "#47208a", ground: "#080412", light: "#7fe9ff", cap: "#644696" },
	garden: { top: "#051a1a", horizon: "#24645c", ground: "#05130f", light: "#fff0c4", cap: "#286458" },
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const smooth = (value: number) => {
	const t = clamp(value, 0, 1);
	return t * t * (3 - 2 * t);
};

export const screensAt = (screens: number, count: number) => clamp(screens, 0, count - 1);

export function turnAt(screens: number, count: number) {
	const at = screensAt(screens, count);
	const from = Math.floor(at);
	return from + smooth((at - from - 0.18) / 0.64);
}

export function twoLines(title: string) {
	const words = title.split(" ");
	const cuts = words.map((_, i) => [words.slice(0, i).join(" "), words.slice(i).join(" ")].filter(Boolean));
	const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
	return cuts.reduce((best, cut) => (longest(cut) < longest(best) ? cut : best));
}
