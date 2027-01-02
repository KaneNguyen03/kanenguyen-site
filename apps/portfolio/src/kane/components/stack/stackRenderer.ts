import {
	type BufferGeometry,
	CanvasTexture,
	Color,
	DoubleSide,
	FrontSide,
	Group,
	LinearMipmapLinearFilter,
	LinearSRGBColorSpace,
	Mesh,
	MeshBasicMaterial,
	OrthographicCamera,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import { createPace, follow, mix, NOISE, Parts, pill, place, type Rgb, rgb, VERTEX } from "../../homepage/scene";
import { LAYER_TINTS, STACK_LAYERS, type StackLayer, type StackTheme } from "./types";

export interface StackHandle {
	setTheme(theme: StackTheme): void;
	setPaused(paused: boolean): void;
	setHeld(held: boolean): void;
	dispose(): void;
}

export interface StackOptions {
	canvas: HTMLCanvasElement;
	glass: HTMLCanvasElement;
	section: HTMLElement;
	name: HTMLElement;
	labels: HTMLElement[];
	theme: StackTheme;
	compact: boolean;
	paused: boolean;
	held: boolean;
	onReady: () => void;
	onStop: (tooSlow: boolean) => void;
}

const TOP = 0.055;
const GAP = 0.68;
const TILT = 0.43;
const TURN = 0.62;
const START = 2.03;

const TONES = {
	uHigh: ["#cfdbe8", "#0a1c30"],
	uLow: ["#cfdbe8", "#0b1a22"],
	uWarm: ["#ffd5ab", "#54393a"],
	uMint: ["#cfdbe8", "#0f4136"],
	uPage: ["#edf1ee", "#090f12"],
	uInk: ["#0f1d19", "#eef4ef"],
	uAbove: ["#dfe7ea", "#7d8f8c"],
	uBelow: ["#9db0bb", "#2a3432"],
	uKey: ["#35302a", "#a08a72"],
} as const;

const HEAD = `
	uniform float uDark, uPixel, uEdge, uFront, uBlurred;
	uniform vec2 uSize, uSpot;
	uniform vec3 uHigh, uLow, uWarm, uMint, uPage;
	uniform vec4 uSheet;
	uniform sampler2D uLetters;
	${NOISE}
	vec3 clearOfLetters(vec3 c) {
		vec2 uv = (gl_FragCoord.xy / uPixel - uSheet.xy) / uSheet.zw;
		if (uFront + uBlurred > 0. || uv != clamp(uv, 0., 1.)) return c;
		return mix(c, uLow, .78 * smoothstep(0., .13, textureLod(uLetters, uv, 3. + log2(uPixel)).a));
	}
`;

const AIR = `${HEAD}
	void main() {
		vec2 uv = gl_FragCoord.xy / uSize;
		float aspect = uSize.x / uSize.y;
		vec2 p = vec2(uv.x * aspect, uv.y);
		float n = clouds(p * 1.6 + vec2(uTime * .035, -uTime * .02));
		vec2 d = p - vec2(uSpot.x * aspect, uSpot.y) - vec2(.06 * sin(uTime * .11), .05 * cos(uTime * .09));
		float warm = exp(-dot(d, d) * (5.2 - 2.2 * n) * (1.4 - .4 * uDark) * max(1., .8 / aspect));
		vec2 e = p - vec2(.12 * aspect, .18);
		float mint = exp(-dot(e, e) * 2.4);
		vec3 c = mix(uLow, uHigh, smoothstep(.1, 1., uv.y + (n - .5) * .35));
		c = mix(c, uMint, mint * (.35 + .6 * n));
		c = mix(c, uWarm, warm * (.62 + .5 * n));
		gl_FragColor = vec4(mix(uPage, c, smoothstep(0., .24, uv.y)), 1.);
	}
`;

const BACKDROP = `${HEAD}
	uniform sampler2D uAir;
	void main() {
		gl_FragColor = vec4(texture2D(uAir, gl_FragCoord.xy / uSize).rgb + grain() * .022, 1.);
	}
`;

const CUT = "if (uFront > 0. && (vFront < 0. || gl_FragCoord.x < uEdge * uSize.x)) discard;";

const GLASS = `${HEAD}
	uniform sampler2D uBehind, uPrint;
	uniform vec3 uTint;
	uniform float uHaze, uLight, uLevel;
	varying vec3 vWorld, vLocal, vNormal, vOut;
	varying float vFront;
	float pane(vec2 p, vec2 centre, vec2 size, float soft) {
		vec2 d = abs(p - centre) - size;
		return 1. - smoothstep(-soft, soft, max(d.x, d.y));
	}
	void main() {
		${CUT}
		vec3 view = normalize(cameraPosition - vWorld), n = normalize(vNormal);
		float fresnel = .04 + .96 * pow(1. - clamp(dot(n, view), 0., 1.), 5.);
		vec2 q = abs(vLocal.xz) - .8;
		float inside = max(0., .2 - length(max(q, 0.)) - min(max(q.x, q.y), 0.));
		float flatness = smoothstep(.55, .98, abs(n.y)), side = 1. - flatness;
		float rim = exp(-inside * 42.) * flatness, soft = exp(-inside * 5.) * flatness;
		float line = smoothstep(.45, 1., abs(vLocal.y) / ${TOP}) * side;
		float lit = exp(-abs(uLight - uLevel) * 1.7);
		float core = exp(-dot(vLocal.xz, vLocal.xz) * 2.4) * lit * flatness;
		vec3 pale = mix(uTint, vec3(1.), .35);
		if (uHaze > .5) {
			float a = clamp(mix(.07 + .45 * rim + .1 * soft, .28 + .45 * line, side) + core * .2, 0., 1.);
			gl_FragColor = vec4(mix(mix(uTint, vec3(1.), .3 * flatness), mix(uTint * .8, pale, side * .4), uDark), a);
			return;
		}
		vec2 uv = gl_FragCoord.xy / uSize;
		vec2 bend = (viewMatrix * vec4(n, 0.)).xy * vec2(-6., -7.)
			- (viewMatrix * vec4(normalize(vOut + 1e-4), 0.)).xy * (rim * 30. + soft * 7.);
		bend *= uPixel / uSize;
		float blur = .5 + 1.5 * side;
		vec3 behind = vec3(
			textureLod(uBehind, uv + bend * .84, blur).r,
			textureLod(uBehind, uv + bend, blur).g,
			textureLod(uBehind, uv + bend * 1.16, blur).b
		);
		vec2 foot = vLocal.xz * vec2(.5, -.5) + .5;
		float shadow = (textureLod(uPrint, foot + vec2(-.012, .02), 2.6).r * .55
			+ textureLod(uPrint, foot + vec2(-.03, .05), 4.2).r * .45) * flatness;
		vec3 day = behind * mix(vec3(1.), uTint, .1 * flatness + .05 * soft);
		day = mix(day, vec3(1.), .2 * flatness * (1. - shadow));
		day *= 1. - shadow * (.42 - .3 * uTint);
		day = mix(day, uTint, clamp(rim * .62 + soft * .09 + core * .22, 0., 1.));
		vec3 edge = mix(uTint, vec3(1.), .34 * (1. - line) + .16 * smoothstep(-.3, .6, n.x));
		day = mix(day, edge, side * (.34 + .5 * line));
		vec3 dusk = behind * (.95 - .4 * shadow) + uTint * (.03 + .09 * soft + .85 * rim + .5 * core);
		dusk = mix(dusk, behind * .5 + mix(uTint, pale, .25 + .4 * lit) * (.42 + .5 * line + .4 * lit), side * .82);
		vec3 c = mix(day, dusk, uDark), bounce = reflect(-view, n);
		if (bounce.y > .03) {
			vec2 h = (vWorld.xz + bounce.xz / bounce.y * 900.) / 900.;
			float panes = pane(h, vec2(.3, -2.05), vec2(.13, .9), .02)
				+ .7 * pane(h, vec2(.56, -2.05), vec2(.06, .9), .02)
				+ .3 * pane(h, vec2(-.05, -1.9), vec2(.12, .8), .12);
			c = mix(c, vec3(1.), clamp(panes * mix(.34, .1, uDark) * flatness + fresnel * mix(.5, .25, uDark), 0., .9));
		}
		c += side * smoothstep(.45, .75, n.y) * (1. - smoothstep(.8, .98, n.y)) * .4;
		gl_FragColor = vec4(clearOfLetters(c) + grain() * .018, 1.);
	}
`;

const SOLID = `${HEAD}
	uniform vec3 uAbove, uBelow, uKey, uSun, uTint;
	varying vec3 vWorld, vLocal, vNormal, vColor;
	varying vec2 vLook;
	varying float vFront;
	void main() {
		${CUT}
		if (uBlurred * vLook.y > .5) discard;
		vec3 view = normalize(cameraPosition - vWorld), n = normalize(vNormal);
		vec3 c = vColor * (mix(uBelow, uAbove, n.y * .5 + .5) + uKey * max(dot(n, uSun), 0.));
		c += uKey * pow(max(dot(n, normalize(uSun + view)), 0.), 48.) * .22;
		c += uKey * pow(1. - clamp(dot(n, view), 0., 1.), 3.) * .125;
		c = mix(c, vColor, vLook.x);
		float low = exp(-max(vLocal.y - .05, 0.) * 9.) * .75 * (1. - vLook.x) * (1. - .6 * max(n.y, 0.));
		c = mix(c, c * mix(vec3(.62), uTint, .55) + uTint * .12, low);
		gl_FragColor = vec4(clearOfLetters(c) + grain() * .03, mix(1., .34, vLook.y));
	}
`;

const WHITE: Rgb = [1, 1, 1];

const PARTS: Record<StackLayer, (tint: Rgb) => Parts> = {
	interface(tint) {
		const window = new Parts()
			.add(pill(1.62, 0.05, 0.2, 0.06, 0.018), place(0, TOP + 0.025, -0.72), WHITE)
			.add(pill(0.98, 0.05, 0.92, 0.07, 0.018), place(-0.32, TOP + 0.025, -0.06), WHITE, 0, 1)
			.add(pill(0.54, 0.05, 0.34, 0.06, 0.018), place(0.54, TOP + 0.025, 0.24), WHITE, 0, 1)
			.add(pill(0.98, 0.05, 0.2, 0.06, 0.018), place(-0.32, TOP + 0.025, 0.68), WHITE)
			.add(pill(0.54, 0.08, 0.2, 0.1, 0.025), place(0.54, TOP + 0.04, 0.68), tint, 0.65);
		for (let i = 0; i < 3; i++)
			window.add(pill(0.075, 0.03, 0.075, 0.037, 0.008, 8), place(-0.7 + i * 0.13, TOP + 0.055, -0.72), tint, 0.6);
		[0.1, 0.2, 0.14, 0.3].forEach((h, i) =>
			window.add(
				pill(0.11, h, 0.11, 0.03, 0.014),
				place(-0.66 + i * 0.22, TOP + 0.05 + h / 2, 0.1),
				i === 3 ? tint : WHITE,
				i === 3 ? 0.6 : 0,
			),
		);
		return window;
	},
	api(tint) {
		const nodes = [
			[-0.62, -0.55],
			[0.62, -0.6],
			[0.66, 0.5],
			[-0.55, 0.62],
		].map(([x, z]) => new Vector3(x, TOP + 0.07, z));
		const centre = new Vector3(0, TOP + 0.07, 0);
		const pale = tint.map((v) => mix(1, v, 0.7)) as Rgb;
		const graph = new Parts().add(pill(0.27, 0.15, 0.27, 0.07, 0.03), place(0, TOP + 0.075, 0, 1.2), tint, 0.75);
		nodes.forEach((at, i) =>
			graph
				.add(pill(0.27, 0.15, 0.27, 0.07, 0.03), place(at.x, TOP + 0.075, at.z, 0.3 * i), WHITE)
				.rod(centre, at, 0.012, pale, 0.9),
		);
		return graph.rod(nodes[0], nodes[3], 0.008, pale, 0.9).rod(nodes[1], nodes[2], 0.008, pale, 0.9);
	},
	data(tint) {
		const discs = new Parts();
		const pale = tint.map((v) => mix(1, v, 0.35)) as Rgb;
		for (const [x, z, count] of [
			[-0.52, -0.42, 4],
			[0.5, -0.5, 2],
			[0.5, 0.48, 3],
			[-0.46, 0.55, 1],
		])
			for (let i = 0; i < count; i++) {
				const last = i === count - 1;
				discs
					.add(pill(0.52, 0.05, 0.52, 0.259, 0.018, 10), place(x, TOP + 0.03 + i * 0.072, z), WHITE)
					.add(
						pill(0.46, 0.03, 0.46, 0.229, 0.005, 10),
						place(x, TOP + 0.062 + i * 0.072, z),
						last ? pale : tint,
						last ? 0.5 : 0.8,
					);
			}
		return discs;
	},
	cloud(tint) {
		const racks = new Parts();
		[0.26, 0.38, 0.3, 0.42, 0.22].forEach((h, i) => {
			const x = -0.66 + i * 0.33;
			racks
				.add(pill(0.22, h, 0.6, 0.035, 0.016), place(x, TOP + h / 2, -0.25), WHITE)
				.add(pill(0.22, 0.045, 0.34, 0.035, 0.014), place(x, TOP + 0.022, 0.55), WHITE, 0, 1);
			for (let y = 0.06; y < h - 0.09; y += 0.075)
				racks.add(pill(0.13, 0.018, 0.02, 0.008, 0.003, 2), place(x, TOP + y, 0.052), tint, 0.95);
		});
		return racks;
	},
};

export function createStack(options: StackOptions): StackHandle | null {
	const { canvas, glass, section, name, labels, compact } = options;
	const pen = glass.getContext("2d");
	let renderer: WebGLRenderer;
	try {
		renderer = new WebGLRenderer({ canvas, antialias: !compact, alpha: true, failIfMajorPerformanceCaveat: true });
	} catch {
		return null;
	}
	renderer.outputColorSpace = LinearSRGBColorSpace;
	renderer.autoClear = false;
	renderer.setClearColor(0, 0);

	const owned: Array<{ dispose(): void }> = [];
	const own = <T extends { dispose(): void }>(item: T) => {
		owned.push(item);
		return item;
	};

	const letters = document.createElement("canvas");
	const sheet = own(new CanvasTexture(letters));
	const shared = {
		uLetters: { value: sheet },
		uTime: { value: START },
		uDark: { value: options.theme === "dark" ? 1 : 0 },
		uPixel: { value: 1 },
		uEdge: { value: 0 },
		uLight: { value: 0 },
		uBlurred: { value: 0 },
		uSize: { value: new Vector2() },
		uSpot: { value: new Vector2() },
		uSheet: { value: new Vector4() },
		uSun: { value: new Vector3(-0.45, 0.8, 0.55).normalize() },
	};
	const tones = Object.entries(TONES).map(([key, [light, dark]]) => {
		const uniform = { value: new Color() };
		Object.assign(shared, { [key]: uniform });
		return { value: uniform.value, light: rgb(light), dark: rgb(dark) };
	});

	const scene = new Scene();
	const camera = new PerspectiveCamera();
	const flat = own(new PlaneGeometry(2, 2));
	const airTarget = own(new WebGLRenderTarget(2, 2, { depthBuffer: false }));
	const screen = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) => {
		const material = own(
			new ShaderMaterial({
				uniforms,
				vertexShader: "void main() { gl_Position = vec4(position.xy, 1., 1.); }",
				fragmentShader,
				depthTest: false,
				depthWrite: false,
				transparent: true,
			}),
		);
		const mesh = new Mesh(flat, material);
		mesh.frustumCulled = false;
		mesh.renderOrder = -10;
		return mesh;
	};
	const air = new Scene().add(screen(AIR, shared));
	const backdrop = screen(BACKDROP, { ...shared, uAir: { value: airTarget.texture } });

	const word = new Mesh(
		flat,
		own(
			new ShaderMaterial({
				uniforms: shared,
				vertexShader:
					"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
				fragmentShader:
					"uniform sampler2D uLetters; uniform vec3 uInk; varying vec2 vUv; void main() { vec4 t = texture2D(uLetters, vUv); gl_FragColor = vec4(uInk, t.r * t.a); }",
				depthTest: false,
				depthWrite: false,
				transparent: true,
			}),
		),
	);
	word.renderOrder = 25;

	const tilt = new Group();
	const tower = new Group();
	tilt.add(tower);
	scene.add(backdrop, word, tilt);

	const behind = own(
		new WebGLRenderTarget(2, 2, {
			generateMipmaps: true,
			minFilter: LinearMipmapLinearFilter,
			samples: compact ? 0 : 4,
		}),
	);
	behind.scissorTest = true;

	const above = new OrthographicCamera(-1, 1, 1, -1, 0, 4);
	above.position.y = 2;
	above.up.set(0, 0, -1);
	above.lookAt(0, 0, 0);
	const white = own(new MeshBasicMaterial());
	const footprint = (parts: BufferGeometry) => {
		const target = own(
			new WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter }),
		);
		renderer.setRenderTarget(target);
		renderer.clear();
		renderer.render(new Scene().add(new Mesh(parts, white)), above);
		renderer.setRenderTarget(null);
		return target.texture;
	};

	const halves = [0, 1].map(() => ({ haze: [] as Mesh[], glass: [] as Mesh[], solid: [] as Mesh[] }));
	const slab = own(pill(2, TOP * 2, 2, 0.2, 0.024, 12));
	const layers = STACK_LAYERS.map((layer, i) => {
		const group = new Group();
		const tint = rgb(LAYER_TINTS[layer]);
		const parts = own(PARTS[layer](tint).build());
		const print = footprint(parts);
		const add = (front: number, haze: number, solid: boolean) => {
			const material = own(
				new ShaderMaterial({
					uniforms: {
						...shared,
						uTint: { value: new Vector3(...tint) },
						uPrint: { value: print },
						uBehind: { value: haze ? null : behind.texture },
						uFront: { value: front },
						uHaze: { value: haze },
						uLevel: { value: i },
					},
					vertexShader: VERTEX,
					fragmentShader: solid ? SOLID : GLASS,
					transparent: true,
					depthWrite: !haze,
					side: haze ? DoubleSide : FrontSide,
				}),
			);
			const mesh = new Mesh(solid ? parts : slab, material);
			mesh.renderOrder = front * 30 + (solid ? 12 : (haze ? 19 : 9) - i);
			group.add(mesh);
			return mesh;
		};
		halves.forEach((half, front) => {
			half.haze.push(add(front, 1, false));
			half.glass.push(add(front, 0, false));
			half.solid.push(add(front, 0, true));
		});
		tower.add(group);
		return group;
	});

	let ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
	let width = 1;
	let height = 1;
	let cut = { left: 0, top: 0, width: 1, height: 1 };

	const write = (left: number, top: number, w: number, h: number, size: number, words: Element[]) => {
		const ink = letters.getContext("2d");
		letters.width = Math.max(1, Math.round(w * ratio));
		letters.height = Math.max(1, Math.round(h * ratio));
		if (!ink) return;
		ink.scale(ratio, ratio);
		ink.font = `300 expanded ${size}px "Archivo Variable"`;
		const range = document.createRange();
		words.forEach((element, at) => {
			const node = element.firstChild;
			if (!(node instanceof Text)) return;
			const text = node.data.toUpperCase();
			ink.fillStyle = at === 1 ? "#f00" : "#00f";
			for (let i = 0; i < text.length; i++) {
				range.setStart(node, i);
				range.setEnd(node, i + 1);
				const box = range.getBoundingClientRect();
				ink.fillText(text[i], box.left - left, box.top - top + ink.measureText(text).fontBoundingBoxAscent);
			}
		});
	};

	const fit = () => {
		const area = section.getBoundingClientRect();
		const box = name.getBoundingClientRect();
		const style = getComputedStyle(name);
		const size = parseFloat(style.fontSize);
		const number = (key: string) => parseFloat(style.getPropertyValue(key)) * size;
		const unit = number("--hm-tower-size");
		const x = box.left - area.left + number("--hm-tower-x");
		const y = box.top - area.top + number("--hm-tower-y");
		width = Math.max(1, area.width);
		height = Math.max(1, area.height);
		renderer.setPixelRatio(ratio);
		renderer.setSize(width, height, false);

		const away = Math.max(width, height) * 1.35;
		camera.position.z = away;
		camera.aspect = width / height;
		camera.fov = (2 * Math.atan(height / 2 / away) * 180) / Math.PI;
		camera.near = away * 0.3;
		camera.far = away * 2;
		camera.updateProjectionMatrix();
		tilt.position.set(x - width / 2, height / 2 - y, 0);
		tilt.scale.setScalar(unit);
		shared.uSpot.value.set(x / width, 1 - y / height);
		const words = [...name.querySelectorAll(".hm-word")];
		const right = words.at(-1)?.getBoundingClientRect().right ?? area.left;
		shared.uEdge.value = (right - area.left + size * 0.02) / width;

		cut = {
			left: Math.floor(x - unit * 1.8),
			top: Math.floor(y - unit * 2.1),
			width: Math.ceil(unit * 3.6),
			height: Math.ceil(unit * 4.2),
		};
		glass.width = Math.round(cut.width * ratio);
		glass.height = Math.round(cut.height * ratio);
		for (const [key, value] of Object.entries(cut)) glass.style.setProperty(key, `${value}px`);
		const bottom = height - cut.top - cut.height;
		renderer.setScissor(cut.left, bottom, cut.width, cut.height);
		behind.setSize(Math.max(2, Math.round((width * ratio) / 2)), Math.max(2, Math.round((height * ratio) / 2)));
		airTarget.setSize(Math.ceil(width / 8), Math.ceil(height / 8));
		behind.scissor
			.set(cut.left - 40, bottom - 40, cut.width + 80, cut.height + 80)
			.multiplyScalar(ratio / 2)
			.round();

		const pad = size * 0.12;
		const [w, h] = [box.width + pad * 2, box.height + pad * 2].map((v) => (Math.ceil((v * ratio) / 16) * 16) / ratio);
		write(box.left - pad, box.top - pad, w, h, size, words);
		sheet.dispose();
		sheet.needsUpdate = true;
		const base = height - (box.top - area.top - pad) - h;
		shared.uSheet.value.set(box.left - area.left - pad, base, w, h);
		word.scale.set(w / 2, h / 2, 1);
		word.position.set(box.left - area.left - pad + (w - width) / 2, base + (h - height) / 2, 0);
	};

	const pointer = { x: 0, y: 0, goalX: 0, goalY: 0 };
	let darkGoal = shared.uDark.value;
	let paused = options.paused;

	const show = (back: "haze" | "glass" | null, front: boolean, text: boolean, sky: boolean) => {
		for (const mesh of halves[0].haze) mesh.visible = back === "haze";
		for (const mesh of halves[0].glass) mesh.visible = back === "glass";
		for (const mesh of halves[0].solid) mesh.visible = back !== null;
		for (const mesh of halves[1].haze) mesh.visible = false;
		for (const mesh of [...halves[1].glass, ...halves[1].solid]) mesh.visible = front;
		word.visible = text;
		backdrop.visible = sky;
	};

	const drawBehind = (text: boolean) => {
		show("haze", false, text, true);
		shared.uSize.value.set(behind.width, behind.height);
		shared.uPixel.value = ratio / 2;
		shared.uBlurred.value = 1;
		renderer.setRenderTarget(behind);
		renderer.clear();
		renderer.render(scene, camera);
		renderer.setRenderTarget(null);
		renderer.getDrawingBufferSize(shared.uSize.value);
		shared.uPixel.value = ratio;
		shared.uBlurred.value = 0;
	};

	const corner = new Vector3();
	const draw = () => {
		const time = shared.uTime.value;
		const scrolled = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / height));
		for (const { value, light, dark } of tones)
			value.setRGB(...(light.map((v, i) => mix(v, dark[i], shared.uDark.value)) as Rgb));
		shared.uLight.value = 1.5 - 1.9 * Math.cos(time * 0.42);
		tilt.rotation.set(TILT + pointer.y * 0.09, pointer.x * 0.12, 0);
		tower.rotation.y = TURN + scrolled * 0.9;
		layers.forEach((group, i) => {
			group.position.y = (1.5 - i) * (GAP + 0.05 * pointer.y + 0.12 * scrolled) + 0.018 * Math.sin(time * 0.7 + i * 1.3);
			group.rotation.y = pointer.x * 0.05 * (i - 1.5);
		});

		shared.uSize.value.set(airTarget.width, airTarget.height);
		renderer.setRenderTarget(airTarget);
		renderer.render(air, camera);
		drawBehind(true);
		show(null, true, false, false);
		renderer.setScissorTest(true);
		renderer.clear();
		renderer.render(scene, camera);
		renderer.setScissorTest(false);
		pen?.clearRect(0, 0, glass.width, glass.height);
		pen?.drawImage(
			canvas,
			cut.left * ratio,
			cut.top * ratio,
			cut.width * ratio,
			cut.height * ratio,
			0,
			0,
			glass.width,
			glass.height,
		);

		drawBehind(false);
		show("glass", false, false, true);
		renderer.clear();
		renderer.render(scene, camera);

		layers.forEach((group, i) => {
			const right = new Vector3(-Infinity, 0, 0);
			for (const [x, z] of [
				[1, 1],
				[1, -1],
				[-1, 1],
				[-1, -1],
			]) {
				corner.set(x * 0.94, 0, z * 0.94).applyMatrix4(group.matrixWorld).project(camera);
				if (corner.x > right.x) right.copy(corner);
			}
			const x = ((right.x + 1) / 2) * width + 12;
			const y = ((1 - right.y) / 2) * height - 13;
			labels[i].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
		});
	};

	const pace = createPace();
	let ready = false;
	let visible = true;
	let held = options.held;
	let frame = 0;
	let last = 0;

	const wake = () => {
		if (ready && visible && !held && !document.hidden && !frame) frame = requestAnimationFrame(tick);
	};
	const rest = () => {
		cancelAnimationFrame(frame);
		frame = 0;
		last = 0;
	};

	function tick(now: number) {
		frame = 0;
		const lag = last && now - last;
		if (lag && lag < 12) return wake();
		last = now;
		if (lag) {
			const verdict = pace(lag);
			if (verdict === "still") return options.onStop(true);
			if (verdict === "lower" && ratio > 1) {
				ratio = Math.max(1, ratio - 0.35);
				fit();
			}
		}
		const dt = Math.min(lag, 60) / 1000;
		if (!paused) shared.uTime.value += dt;
		pointer.x = follow(pointer.x, pointer.goalX, 4, dt);
		pointer.y = follow(pointer.y, pointer.goalY, 4, dt);
		shared.uDark.value = follow(shared.uDark.value, darkGoal, 7, dt);
		draw();
		if (!paused || pointer.x !== pointer.goalX || pointer.y !== pointer.goalY || shared.uDark.value !== darkGoal) wake();
		else last = 0;
	}

	const onPointer = (e: PointerEvent) => {
		pointer.goalX = (e.clientX / window.innerWidth) * 2 - 1;
		pointer.goalY = (e.clientY / window.innerHeight) * 2 - 1;
		wake();
	};
	const onVisibility = () => (document.hidden ? rest() : wake());
	const onLost = (e: Event) => {
		e.preventDefault();
		options.onStop(false);
	};
	const seen = new IntersectionObserver((entries) => {
		visible = entries[entries.length - 1].isIntersecting;
		if (visible) wake();
		else rest();
	});
	const resized = new ResizeObserver(() => {
		if (!ready) return;
		fit();
		if (visible && !document.hidden) draw();
	});
	seen.observe(section);
	resized.observe(section);
	resized.observe(name);
	window.addEventListener("pointermove", onPointer, { passive: true });
	window.addEventListener("scroll", wake, { passive: true });
	document.addEventListener("visibilitychange", onVisibility);
	canvas.addEventListener("webglcontextlost", onLost);

	let disposed = false;
	Promise.all([
		renderer.compileAsync(scene, camera),
		renderer.compileAsync(air, camera),
		document.fonts.load('300 expanded 100px "Archivo Variable"', name.innerText.replace(/\s/g, "")),
	]).then(
		() => {
			if (disposed) return;
			fit();
			draw();
			ready = true;
			options.onReady();
			wake();
		},
		() => !disposed && options.onStop(false),
	);

	return {
		setTheme(theme) {
			darkGoal = theme === "dark" ? 1 : 0;
			wake();
		},
		setPaused(next) {
			paused = next;
			wake();
		},
		setHeld(next) {
			held = next;
			if (held) rest();
			else wake();
		},
		dispose() {
			disposed = true;
			ready = false;
			rest();
			seen.disconnect();
			resized.disconnect();
			window.removeEventListener("pointermove", onPointer);
			window.removeEventListener("scroll", wake);
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onLost);
			for (const item of owned) item.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
