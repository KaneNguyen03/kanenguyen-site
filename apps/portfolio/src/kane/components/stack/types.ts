export type StackLayer = "interface" | "api" | "data" | "cloud";
export type StackTheme = "light" | "dark";

export const STACK_LAYERS: StackLayer[] = ["interface", "api", "data", "cloud"];

export const LAYER_TINTS: Record<StackLayer, string> = {
	interface: "#2f66ff",
	api: "#8a4bff",
	data: "#10b45c",
	cloud: "#ff7a26",
};
