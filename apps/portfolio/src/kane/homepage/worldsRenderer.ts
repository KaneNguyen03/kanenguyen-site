import {
	AdditiveBlending,
	BufferAttribute,
	BufferGeometry,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	Group,
	LatheGeometry,
	LinearSRGBColorSpace,
	Matrix4,
	Mesh,
	PerspectiveCamera,
	PlaneGeometry,
	Points,
	Scene,
	ShaderMaterial,
	Shape,
	SphereGeometry,
	SplineCurve,
	TorusGeometry,
	Vector2,
	Vector3,
	WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import { createPace, follow, mix, NOISE, Parts, pill, place, type Rgb, rgb } from "./scene";
import { SKIES, smooth, type World } from "./stage";

export interface WorldsHandle {
	setTurn(turn: number): void;
	setPaused(paused: boolean): void;
	setHeld(held: boolean): void;
	dispose(): void;
}

export interface WorldsOptions {
	canvas: HTMLCanvasElement;
	container: HTMLElement;
	titles: HTMLElement[];
	worlds: World[];
	turn: number;
	paused: boolean;
	held: boolean;
	compact: boolean;
	onReady: () => void;
	onStop: (tooSlow: boolean) => void;
}

const RADIUS = 9;
const STEP = 1.5;
const SPREAD = 0.76;
const EYE = 1.55;
const START = 3;
const PHONE = 820;

const [MOON, SCREEN, LINES, LIT, STRIPES] = [1, 2, 3, 4, 5];

const SKY = `
	uniform vec2 uSize;
	uniform vec3 uTop, uHorizon, uGround, uLight, uSpot, uEye;
	uniform mat4 uUnproject, uFacing;
	${NOISE}
	vec3 ray() {
		vec4 v = uUnproject * vec4(gl_FragCoord.xy / uSize * 2. - 1., 1., 1.);
		return normalize(mat3(uFacing) * (v.xyz / v.w));
	}
	vec3 sky(vec3 d) {
		float drift = clouds(vec2(atan(d.x, -d.z) * 2.6 + uTime * .012, d.y * 8.));
		float away = acos(clamp(dot(d, normalize(uSpot + vec3(0., 1.9, 0.) - uEye)), -1., 1.));
		vec3 c = mix(uHorizon, uTop, smoothstep(-.02, .38, d.y + (drift - .5) * .16));
		c += uLight * (.34 * exp(-away * away * 26.) + .1 * exp(-away * away * 5.));
		if (d.y < 0.) {
			float far = uEye.y / max(-d.y, .0004);
			vec2 p = uEye.xz + d.xz * far;
			float r = length(p - uSpot.xz);
			vec3 ground = mix(uGround, uHorizon * .42, .35 + .3 * noise(p * .8));
			ground += uLight * (.3 * exp(-r * r * .22) + .05 * exp(-r * .35) * smoothstep(.75, 1., sin(r * 5. - uTime * .7)));
			c = mix(ground, c, 1. - exp(-max(far - 7., 0.) * .075));
		}
		return c;
	}
	void main() {
		gl_FragColor = vec4(sky(ray()), 1.);
	}
`;

const AIR = `
	uniform vec2 uSize;
	uniform sampler2D uAir;
	${NOISE}
	vec3 air() {
		return texture2D(uAir, gl_FragCoord.xy / uSize).rgb;
	}
`;

const VERTEX = `
	attribute vec2 look;
	attribute vec3 color;
	uniform float uTime, uMirror;
	varying vec3 vWorld, vLocal, vFacing, vNormal, vColor;
	varying vec2 vLook, vUv;
	void main() {
		vec4 world = modelMatrix * vec4(position, 1.);
		world.x += uMirror * .05 * sin(world.y * 11. + uTime * 1.3);
		vWorld = world.xyz;
		vLocal = position;
		vFacing = normal;
		vNormal = mat3(modelMatrix) * normal;
		vColor = color;
		vLook = look;
		vUv = uv;
		gl_Position = projectionMatrix * viewMatrix * world;
	}
`;

const SOLID = `${AIR}
	uniform vec3 uKey, uSun, uLight, uEye;
	uniform float uMirror;
	varying vec3 vWorld, vLocal, vFacing, vNormal, vColor;
	varying vec2 vLook, vUv;
	bool is(int kind) {
		return int(vLook.y + .5) == kind;
	}
	vec3 moon(vec3 c) {
		vec3 n = normalize(vFacing);
		return c * mix(.72, 1.06, smoothstep(.36, .62, clouds(n.xy * 2.3 + 3.))) * (.93 + .12 * clouds(n.yx * 5.1 + 9.));
	}
	vec3 screen() {
		vec2 grid = vUv * vec2(22., 30.), cell = floor(grid), gap = step(.12, fract(grid));
		vec3 c = vec3(.05, .03, .16) + vec3(.05, .02, .14) * vUv.y;
		float lit = 0.;
		vec2 flock = cell - vec2(3. + floor(2. * sin(uTime * .8) + .5), 18.);
		if (flock.x >= 0. && flock.x < 20. && flock.y >= 0. && flock.y < 9.) {
			vec2 bird = mod(flock, vec2(5., 3.));
			if (bird.x < 3. && bird.y < 2. && (bird.y > .5 || bird.x != 1.)) {
				lit = 1.;
				c = mix(vec3(1., .35, .66), vec3(.42, .95, 1.), floor(flock.y / 3.) * .5);
			}
		}
		float ship = 11. + floor(5. * sin(uTime * .6) + .5), side = abs(cell.x - ship);
		if (cell.y >= 3. && cell.y < 6. && side < 5.5 - cell.y) {
			lit = 1.;
			c = vec3(1., .95, .75);
		}
		if (side < .5 && mod(cell.y - floor(uTime * 9.), 5.) < 2. && cell.y > 5. && cell.y < 18.) {
			lit = 1.;
			c = vec3(1., .86, .4);
		}
		c += .3 * step(.965, hash(cell + 3.));
		return c * mix(.55, 1., gap.x * gap.y) * mix(1., 1.15, lit);
	}
	float lines() {
		float row = vUv.y * 9., end = .45 + .45 * hash(vec2(floor(row), 2.));
		return step(.5, fract(row)) * step(.12, vUv.x) * step(vUv.x, end) * step(.08, vUv.y) * step(vUv.y, .94);
	}
	void main() {
		vec3 view = normalize(uEye - vWorld), n = normalize(vNormal), own = vColor;
		if (!gl_FrontFacing) n = -n;
		if (is(${MOON})) own = moon(own);
		else if (is(${SCREEN})) own = screen();
		else if (is(${LINES})) own *= 1. - .42 * lines();
		else if (is(${STRIPES})) own *= .72 + .28 * smoothstep(.12, .34, abs(fract(vLocal.y * 8.) - .5));
		vec3 c = own * (mix(vec3(.24, .22, .27), vec3(.62, .61, .66), n.y * .5 + .5) + uKey * max(dot(n, uSun), 0.));
		c += uKey * pow(max(dot(n, normalize(uSun + view)), 0.), 48.) * .22;
		c += uKey * pow(1. - clamp(dot(n, view), 0., 1.), 3.) * .3;
		c = mix(c, own, vLook.x);
		if (is(${LIT})) c += uLight * (.51 + .21 * sin(vLocal.y * 3.4 - uTime * 1.1)) * exp(-dot(vLocal.xz, vLocal.xz) * 1.5);
		vec3 behind = air();
		float fog = 1. - exp(-max(length(vWorld - uEye) - 8., 0.) * .075);
		c = mix(c, behind, fog * (1. - .5 * vLook.x));
		if (uMirror > .5) c = mix(behind, c, .42 * exp(vWorld.y * .75));
		gl_FragColor = vec4(c + grain() * .03, 1.);
	}
`;

type Random = () => number;
type Point = [number, number];

const seeded = (seed: number): Random => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const vectors = (points: Point[]) => points.map((point) => new Vector2(...point));
const curve = (points: Point[], steps: number) => new SplineCurve(vectors(points)).getPoints(steps);
const ball = (across = 24, down = 16) => new SphereGeometry(1, across, down);
const onRing = (angle: number, radius: number) => [Math.sin(angle) * radius, RADIUS - Math.cos(angle) * radius];

const OBJECTS: Record<World, () => Parts> = {
	paper() {
		const parts = new Parts();
		const sheet = pill(1.95, 0.034, 1.38, 0.05, 0.012, 3);
		const print = new PlaneGeometry(1.75, 1.2);
		for (let i = 0; i < 40; i++) {
			const waist = 1 - 0.12 * Math.sin((i / 39) * Math.PI);
			const at = place(0.05 * Math.sin(i * 0.35), 0.1 + i * 0.07, 0.04 * Math.cos(i * 0.5), 0.35 + i * 0.052, waist);
			parts.add(sheet, at, rgb("#f6ead6"), 0.12, LIT);
		}
		for (let i = 0; i < 5; i++) {
			const turn: Rgb = [0.34 + i * 0.09, 0.5 - i * 0.12, -0.12 - i * 0.1];
			const at = place(0.1 + i * 0.3, 2.98 + i * 0.2 + i * i * 0.02, 0.1 + i * 0.1, turn, 1 - i * 0.05);
			const face = at.clone().multiply(place(0, 0.02, 0, [-Math.PI / 2, 0, 0]));
			parts.add(sheet, at, rgb("#fff4dc"), 0.8).add(print, face, rgb("#fff7e6"), 0.88, LINES);
		}
		return parts;
	},
	bowl() {
		const parts = new Parts();
		const tip = place(0, 0.02, 0, [0.2, 0, 0]);
		const cube = pill(1, 0.8, 0.86, 0.16, 0.12, 4);
		const bead = ball(14, 10);
		const put = (shape: BufferGeometry, at: Matrix4, color: string, glow = 0.22) =>
			parts.add(shape, tip.clone().multiply(at), rgb(color), glow);
		const around = (count: number, radius: number, y: number, add: (i: number, at: Rgb, angle: number) => void) => {
			for (let i = 0; i < count; i++) {
				const angle = (i / count) * Math.PI * 2;
				add(i, [Math.cos(angle) * radius, y + 0.05 * Math.sin(i * 2.3), Math.sin(angle) * radius], angle);
			}
		};
		const outside = curve([[0.52, 0], [0.6, 0.05], [0.52, 0.16], [0.95, 0.34], [1.36, 0.78], [1.52, 1.22]], 28);
		const inside = curve([[1.44, 1.22], [1.26, 0.82], [0.86, 0.46], [0.01, 0.34]], 16);
		const rim = vectors([[1.5, 1.255], [1.46, 1.255]]);
		put(new LatheGeometry([new Vector2(0.01, 0), ...outside, ...rim, ...inside], 56), place(0, 0, 0), "#f7f3ea", 0.3);
		for (const [y, radius] of [[0.98, 1.462], [0.86, 1.408]])
			put(new TorusGeometry(radius, 0.02, 8, 64), place(0, y, 0, [Math.PI / 2, 0, 0]), "#2fb7a6", 0.6);
		put(ball(32, 16), place(0, 0.98, 0, 0, [1.28, 0.42, 1.28]), "#fbf6ea", 0.2);
		const slice = new TorusGeometry(0.2, 0.09, 10, 18, 3.9);
		around(8, 0.98, 1.25, (i, at, angle) =>
			i % 2
				? put(cube, place(...at, [0.3, angle, 0.4], 0.34), "#ff7d5c", 0.3)
				: put(slice, place(...at, [1.2, angle, 0], 1.05), "#a9cf57", 0.25),
		);
		around(11, 0.62, 1.4, (i, at, angle) =>
			i % 3
				? put(bead, place(...at, [0, angle, 0.3], [0.13, 0.105, 0.17]), "#7fc24b", 0.3)
				: put(cube, place(...at, [0.5, angle, 0.2], 0.3), "#ff6a55", 0.32),
		);
		around(7, 0.28, 1.5, (_, at) => put(bead, place(...at, 0, 0.09), "#ffd15c", 0.5));
		const ring = new TorusGeometry(0.2, 0.055, 10, 26);
		const inAir: Array<[BufferGeometry, number, string]> = [
			[cube, 0.36, "#ff7d5c"],
			[bead, 0.15, "#8fd05a"],
			[ring, 1.05, "#f6d7ef"],
			[bead, 0.11, "#ffd15c"],
			[cube, 0.3, "#ff6a55"],
			[bead, 0.14, "#8fd05a"],
			[pill(0.5, 0.05, 0.5, 0.249, 0.02, 8), 0.9, "#ff9fb5"],
			[bead, 0.1, "#ffd15c"],
			[cube, 0.27, "#ff8d68"],
			[bead, 0.12, "#8fd05a"],
			[ring, 0.8, "#f6d7ef"],
			[bead, 0.09, "#ffd15c"],
			[bead, 0.1, "#8fd05a"],
		];
		inAir.forEach(([shape, size, color], i) => {
			const angle = 0.6 + i * 1.32;
			const radius = 0.95 - i * 0.045;
			const [x, z] = [Math.cos(angle) * radius, 0.25 + Math.sin(angle) * radius * 0.7];
			parts.add(shape, place(x, 1.95 + i * 0.145, z, [angle, i * 0.9, 0.5 * i], size), rgb(color), 0.42);
		});
		return parts;
	},
	arcade() {
		const parts = new Parts();
		const outline: Point[] = [
			[0.78, 0],
			[0.78, 1.12],
			[1.04, 1.26],
			[1, 1.44],
			[0.52, 1.62],
			[0.26, 2.72],
			[0.6, 2.88],
			[0.6, 3.3],
			[-0.55, 3.3],
			[-0.78, 0],
		];
		const side = new Shape(vectors(outline));
		const across = (x: number) => place(0, 0, 0, -Math.PI / 2).multiply(place(0, 0, x));
		const cheek = { depth: 0.09, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.02, bevelSegments: 2 };
		parts.add(new ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: false }), across(-0.75), rgb("#2a1857"));
		for (const [x, color] of [[0.87, "#ff5fae"], [-0.87, "#7ff0ff"]] as const) {
			parts.add(new ExtrudeGeometry(side, cheek), across(-Math.sign(x) * 0.8 - 0.045), rgb("#3a2080"));
			outline.forEach(([z, y], i) => {
				const [nextZ, nextY] = outline[(i + 1) % outline.length];
				parts.rod(new Vector3(x, y, z), new Vector3(x, nextY, nextZ), 0.03, rgb(color), 1);
			});
		}
		parts
			.add(new PlaneGeometry(1.34, 1.02), place(0, 2.17, 0.415, [-Math.atan2(0.26, 1.1), 0, 0]), rgb("#ffffff"), 1, SCREEN)
			.add(new PlaneGeometry(1.4, 0.36), place(0, 3.09, 0.612), rgb("#ff4f9e"), 0.95);
		for (let i = 0; i < 5; i++)
			parts.add(pill(0.16, 0.16, 0.03, 0.03, 0.01), place(-0.5 + i * 0.25, 3.09, 0.63), rgb("#fff3d6"), 1);
		const deck = (x: number, z: number, up = 0): Rgb => [x, 1.53 + up + (0.76 - z) * 0.37, z];
		parts
			.rod(new Vector3(...deck(-0.42, 0.78)), new Vector3(...deck(-0.42, 0.76, 0.22)), 0.03, rgb("#d8d2ff"), 0.2)
			.add(ball(18, 12), place(...deck(-0.42, 0.76, 0.28), 0, 0.085), rgb("#ff4f7d"), 0.75);
		for (const [color, x, z] of [
			["#7ff0ff", 0.08, 0.86],
			["#ffe07a", 0.28, 0.76],
			["#ff5fae", 0.48, 0.86],
			["#8dffb0", 0.28, 0.94],
		] as const)
			parts.add(pill(0.14, 0.06, 0.14, 0.069, 0.02, 6), place(...deck(x, z, 0.02), [0.36, 0, 0]), rgb(color), 0.95);
		parts.add(pill(0.5, 0.42, 0.03, 0.05, 0.01), place(0, 0.55, 0.79), rgb("#1a0e3a"));
		for (const x of [-0.12, 0.12])
			parts.add(pill(0.12, 0.03, 0.02, 0.009, 0.005, 2), place(x, 0.62, 0.81), rgb("#ffe07a"), 1);
		return parts;
	},
	garden() {
		const parts = new Parts();
		const round = ball(40, 26);
		const [fur, pink] = ["#fffaf0", "#f3a9a0"];
		const egg = (at: Rgb, size: Rgb, color: string, glow = 0.24, tiltX = 0, tiltZ = 0) =>
			parts.add(round, place(...at, [tiltX, 0, tiltZ], size), rgb(color), glow);
		parts.add(ball(72, 48), place(0.42, 2.12, -0.95, 0, 1.52), rgb("#fff1c9"), 0.94, MOON);
		egg([-0.2, 0.3, 0.45], [0.98, 0.3, 0.78], "#bfe0b0", 0.12);
		egg([-0.2, 1.04, 0.4], [0.56, 0.62, 0.52], fur);
		egg([-0.2, 1.82, 0.55], [0.46, 0.42, 0.42], fur);
		egg([0.36, 0.8, 0.02], [0.2, 0.2, 0.2], fur);
		for (const side of [-1, 1]) {
			const x = -0.2 + side * 0.22;
			const lean = side < 0 ? 0.2 : -0.24;
			egg([side < 0 ? x : 0.04, 2.5, 0.46], [0.125, 0.52, 0.085], fur, 0.24, -0.12, lean);
			egg([side < 0 ? x : 0.045, 2.5, 0.535], [0.06, 0.4, 0.03], pink, 0.2, -0.12, lean);
			egg([-0.2 + side * 0.32, 0.62, 0.78], [0.24, 0.15, 0.34], fur);
			egg([-0.2 + side * 0.2, 1.26, 0.86], [0.13, 0.12, 0.2], fur, 0.24, 0.5);
			egg([-0.2 + side * 0.16, 1.88, 0.94], [0.045, 0.06, 0.03], "#2a1d1a");
			egg([-0.2 + side * 0.27, 1.74, 0.87], [0.08, 0.05, 0.03], pink, 0.25);
		}
		egg([-0.2, 1.77, 0.975], [0.035, 0.025, 0.02], pink, 0.3);
		const cup = vectors([[0.01, 0], [0.09, 0], [0.1, 0.03], [0.17, 0.09], [0.2, 0.2], [0.18, 0.2], [0.15, 0.1], [0.01, 0.07]]);
		parts
			.add(new LatheGeometry(cup, 32), place(-0.2, 1.22, 1.02, [0.12, 0, 0]), rgb("#4fa58a"), 0.15)
			.add(new CylinderGeometry(0.175, 0.175, 0.01, 28), place(-0.2, 1.39, 1.035, [0.12, 0, 0]), rgb("#c9f08a"), 0.8);
		for (const [x, y, z, color] of [
			[1.12, 0.2, 0.72, "#fdeee6"],
			[1.52, 0.2, 0.6, "#cfe6b4"],
			[1.3, 0.2, 1.02, "#f7c3c6"],
			[1.31, 0.53, 0.78, fur],
		] as const)
			egg([x, y, z], [0.235, 0.19, 0.235], color, 0.18);
		const leaf = (x: number, y: number, z: number, size: number, tiltX: number, tiltZ: number) =>
			egg([x, y, z], [0.075 * size, 0.24 * size, 0.03], "#7fc58c", 0.14, tiltX, tiltZ);
		for (const [at, [x, z]] of [[-1.5, 0.2], [-1.78, -0.1], [-1.28, -0.25]].entries()) {
			const height = 1.25 + 0.45 * at;
			parts.rod(new Vector3(x, 0, z), new Vector3(x + 0.06, height, z), 0.018, rgb("#4d8f66"));
			for (let i = 0; i < 6; i++) {
				const right = i % 2;
				leaf(x + (right ? 0.16 : -0.1), 0.32 + (i * height) / 6.4, z + 0.04, 1.05 - i * 0.06, 0.2, right ? -0.9 : 0.9);
			}
			leaf(x + 0.06, height + 0.18, z, 0.9, 0, 0);
		}
		return parts;
	},
};

const DISTANCE: Record<World, (parts: Parts, random: Random) => void> = {
	paper(parts, random) {
		for (let i = 0; i < 44; i++) {
			const angle = (random() - 0.5) * 1.36;
			const radius = 13 + random() * 20;
			const height = 0.35 + random() * random() * 3.6;
			if (Math.abs(angle) < 0.12) continue;
			const [x, z] = onRing(angle, radius);
			parts.add(pill(1.45, height, 1.02, 0.04, 0.02, 2), place(x, height / 2, z, random() * 3), rgb("#8e8cab"), 0.04, STRIPES);
		}
	},
	bowl(parts, random) {
		for (let i = 0; i < 30; i++) {
			const angle = (random() - 0.5) * 1.36;
			const radius = 11.5 + random() * 18;
			const size = 0.35 + random() * 1.5;
			if (Math.abs(angle) < 0.15) continue;
			const [x, z] = onRing(angle, radius);
			parts.add(ball(20, 12), place(x, size * 0.12, z, random() * 3, [size, size * 0.42, size * 0.8]), rgb("#8d4b43"));
		}
	},
	arcade(parts, random) {
		for (let i = 0; i < 30; i++) {
			const angle = (random() - 0.5) * 1.36;
			const radius = 11.5 + random() * 19;
			const height = 1 + random() * 5;
			if (Math.abs(angle) < 0.14) continue;
			const [x, z] = onRing(angle, radius);
			parts.add(pill(1.1, height, 1.1, 0.04, 0.02, 2), place(x, height / 2, z, -angle), rgb("#3b2380"));
			for (let floor = 0; floor < height * 1.6; floor++) {
				if (random() >= 0.6) continue;
				const light = pill(0.16 + random() * 0.5, 0.05, 0.02, 0.009, 0.005, 2);
				const aside = (random() - 0.5) * 0.4;
				const at = place(x - Math.sin(angle) * 0.57 + aside, 0.4 + floor * 0.55, z + Math.cos(angle) * 0.57, -angle);
				parts.add(light, at, rgb(random() < 0.5 ? "#e0529a" : "#5fb6c4"), 0.9);
			}
		}
	},
	garden(parts, random) {
		for (let row = 0; row < 4; row++)
			for (let i = 0; i < 13; i++) {
				const angle = -0.69 + i * 0.115 + 0.05 * (row % 2);
				if (Math.abs(angle) < 0.1 && row < 1) continue;
				const size = 0.62 + 0.25 * random();
				const [x, z] = onRing(angle, 11.5 + row * 3.6);
				parts.add(ball(16, 10), place(x, size * 0.3, z, random(), [size * 1.25, size * 0.72, size]), rgb("#4fa079"));
			}
		for (const [angle, radius, y] of [
			[-0.33, 12, 3.3],
			[0.3, 13, 3.9],
			[0.2, 19, 6],
			[-0.19, 18, 5.3],
		]) {
			const [x, z] = onRing(angle, radius);
			parts
				.add(ball(20, 14), place(x, y, z, 0, [0.3, 0.36, 0.3]), rgb("#ffc873"), 0.95)
				.rod(new Vector3(x, y + 0.36, z), new Vector3(x, y + 0.6, z), 0.02, rgb("#ffe2ad"), 0.5);
		}
	},
};

const FACES: Record<World, number> = { paper: 0, bowl: 0, arcade: -0.5, garden: 0.06 };

export function createWorlds(options: WorldsOptions): WorldsHandle | null {
	const { canvas, container, titles, worlds, compact } = options;
	let renderer: WebGLRenderer;
	try {
		renderer = new WebGLRenderer({ canvas, antialias: !compact, failIfMajorPerformanceCaveat: true });
	} catch {
		return null;
	}
	renderer.outputColorSpace = LinearSRGBColorSpace;

	const owned: Array<{ dispose(): void }> = [];
	const own = <T extends { dispose(): void }>(item: T) => {
		owned.push(item);
		return item;
	};

	const air = own(new WebGLRenderTarget(2, 2, { depthBuffer: false }));
	const shared = {
		uAir: { value: air.texture },
		uTime: { value: START },
		uPixel: { value: 1 },
		uSize: { value: new Vector2() },
		uTop: { value: new Vector3() },
		uHorizon: { value: new Vector3() },
		uGround: { value: new Vector3() },
		uLight: { value: new Vector3() },
		uKey: { value: new Vector3() },
		uSun: { value: new Vector3(-0.45, 0.8, 0.55).normalize() },
		uSpot: { value: new Vector3() },
		uEye: { value: new Vector3(0, EYE, 0) },
		uUnproject: { value: new Matrix4() },
		uFacing: { value: new Matrix4() },
	};
	const skies = worlds.map((world) => {
		const { top, horizon, ground, light } = SKIES[world];
		return [top, horizon, ground, light].map((color) => new Vector3(...rgb(color)));
	});

	const scene = new Scene();
	const camera = new PerspectiveCamera(44, 1, 0.1, 120);
	const flat = own(new PlaneGeometry(2, 2));
	const screen = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) => {
		const vertexShader = "void main() { gl_Position = vec4(position.xy, 1., 1.); }";
		const mesh = new Mesh(flat, own(new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthWrite: false })));
		mesh.frustumCulled = false;
		return mesh;
	};
	const sky = new Scene().add(screen(SKY, shared));
	const backdrop = screen(`${AIR} void main() { gl_FragColor = vec4(air() + grain() * .03, 1.); }`, shared);
	backdrop.renderOrder = 3;
	scene.add(backdrop);

	const solid = (mirror: number) =>
		own(
			new ShaderMaterial({
				uniforms: { ...shared, uMirror: { value: mirror } },
				vertexShader: VERTEX,
				fragmentShader: SOLID,
				side: DoubleSide,
			}),
		);
	const real = solid(0);
	const mirrored = solid(1);
	const random = seeded(77);
	const places = worlds.map((world, i) => {
		const group = new Group();
		const angle = i * STEP;
		group.position.set(Math.sin(angle) * RADIUS, 0, -Math.cos(angle) * RADIUS);
		group.rotation.y = -angle;
		const shape = own(OBJECTS[world]().build());
		const object = new Group().add(new Mesh(shape, real), new Mesh(shape, mirrored));
		object.children[1].scale.y = -1;
		object.children[1].renderOrder = 2;
		const distance = new Parts();
		DISTANCE[world](distance, random);
		const far = new Mesh(own(distance.build()), real);
		far.renderOrder = 1;
		group.add(object, far);
		scene.add(group);
		return { group, object, face: FACES[world] };
	});

	const specks = new Float32Array((compact ? 44 : 130) * 3);
	for (let i = 0; i < specks.length; i += 3) {
		const angle = random() * ((worlds.length - 1) * STEP + 0.9) - 0.45;
		const radius = 4 + random() * 9;
		specks.set([Math.sin(angle) * radius, random() * 5, -Math.cos(angle) * radius], i);
	}
	const motes = new Points(
		own(new BufferGeometry().setAttribute("position", new BufferAttribute(specks, 3))),
		own(
			new ShaderMaterial({
				uniforms: shared,
				vertexShader: `
					uniform float uTime, uPixel;
					varying float vShown;
					void main() {
						vec3 p = position;
						p.y = mod(p.y + uTime * .05, 5.);
						p.x += .2 * sin(uTime * .2 + p.z * 3.);
						vec4 seen = viewMatrix * vec4(p, 1.);
						vShown = smoothstep(0., .8, p.y) * (1. - smoothstep(3.5, 5., p.y));
						gl_PointSize = uPixel * 26. / -seen.z;
						gl_Position = projectionMatrix * seen;
						vShown *= mix(1., .3, smoothstep(.3, .45, abs(gl_Position.x / gl_Position.w)));
					}
				`,
				fragmentShader: `
					uniform vec3 uLight;
					varying float vShown;
					void main() {
						float away = length(gl_PointCoord - .5) * 2.;
						gl_FragColor = vec4(uLight, (1. - smoothstep(0., 1., away)) * .4 * vShown);
					}
				`,
				transparent: true,
				depthWrite: false,
				blending: AdditiveBlending,
			}),
		),
	);
	motes.frustumCulled = false;
	scene.add(motes);

	let ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
	let width = 1;
	let height = 1;
	let floors: number[] = [];
	let turn = options.turn;
	let paused = options.paused;
	let held = options.held;
	const pointer = { x: 0, goal: 0 };

	const fit = () => {
		width = Math.max(1, container.clientWidth);
		height = Math.max(1, container.clientHeight);
		renderer.setPixelRatio(ratio);
		renderer.setSize(width, height, false);
		air.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
		shared.uPixel.value = ratio;
		floors = titles.map((title) => (width > PHONE ? height * 0.667 : title.offsetTop - 12));
	};

	const draw = () => {
		const from = Math.min(Math.floor(turn), Math.max(0, worlds.length - 2));
		const to = Math.min(from + 1, worlds.length - 1);
		const front = Math.round(turn);
		const between = (values: number[]) => mix(values[from], values[to], turn - from);
		[shared.uTop, shared.uHorizon, shared.uGround, shared.uLight].forEach(({ value }, i) =>
			value.lerpVectors(skies[from][i], skies[to][i], turn - from),
		);
		shared.uKey.value.copy(shared.uLight.value).multiplyScalar(0.62);
		shared.uLight.value.multiplyScalar(1 - 0.9 * smooth(Math.abs(turn - front) * 2));
		shared.uSpot.value.copy(places[front].group.position);

		const wide = width > PHONE;
		const top = wide ? height * 0.15 : 112;
		const low = between(floors);
		const unit = wide ? (low - top) / 4.3 : Math.max(1, Math.min((low - top) / 4.4, width / 4));
		const ground = wide ? low : low - Math.max(0, low - top - unit * 4.4) * 0.45;
		camera.aspect = width / height;
		camera.fov = (2 * Math.atan(height / (2 * RADIUS * unit)) * 180) / Math.PI;
		camera.position.y = EYE;
		camera.rotation.y = -turn * STEP;
		camera.setViewOffset(
			width,
			height,
			width * (wide ? -0.065 : -0.06),
			height / 2 + EYE * unit - ground,
			width,
			height,
		);
		camera.updateMatrixWorld();
		shared.uUnproject.value.copy(camera.projectionMatrixInverse);
		shared.uFacing.value.copy(camera.matrixWorld);

		const reach = Math.atan((0.565 * width) / unit / RADIUS) + SPREAD;
		const time = shared.uTime.value - START;
		places.forEach(({ group, object, face }, i) => {
			group.visible = Math.abs(i - turn) * STEP < reach && Math.abs(i - turn) < 1.35;
			object.rotation.y = face + 0.1 * Math.sin(time * 0.35) + pointer.x * 0.14 + (i - turn) * 0.7;
		});
		shared.uSize.value.set(air.width, air.height);
		renderer.setRenderTarget(air);
		renderer.render(sky, camera);
		renderer.setRenderTarget(null);
		renderer.getDrawingBufferSize(shared.uSize.value);
		renderer.render(scene, camera);
	};

	const pace = createPace();
	let ready = false;
	let visible = true;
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
		const seconds = Math.min(lag, 60) / 1000;
		if (!paused) shared.uTime.value += seconds;
		pointer.x = follow(pointer.x, pointer.goal, 4, seconds);
		draw();
		if (!paused || pointer.x !== pointer.goal) wake();
		else last = 0;
	}

	const onPointer = (e: PointerEvent) => {
		pointer.goal = (e.clientX / window.innerWidth) * 2 - 1;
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
		if (visible && !held && !document.hidden) draw();
	});
	seen.observe(container);
	resized.observe(container);
	for (const title of titles) for (const box of [title, title.nextElementSibling]) if (box) resized.observe(box);
	window.addEventListener("pointermove", onPointer, { passive: true });
	document.addEventListener("visibilitychange", onVisibility);
	canvas.addEventListener("webglcontextlost", onLost);

	let disposed = false;
	Promise.all([renderer.compileAsync(sky, camera), renderer.compileAsync(scene, camera)]).then(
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
		setTurn(next) {
			if (next === turn) return;
			turn = next;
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
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onLost);
			for (const item of owned) item.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
