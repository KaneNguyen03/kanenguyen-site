import {
	AdditiveBlending,
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	CylinderGeometry,
	DirectionalLight,
	EdgesGeometry,
	Group,
	HalfFloatType,
	HemisphereLight,
	InstancedMesh,
	LineBasicMaterial,
	LineSegments,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	NeutralToneMapping,
	NormalBlending,
	Object3D,
	PerspectiveCamera,
	Plane,
	PlaneGeometry,
	PMREMGenerator,
	PointLight,
	Points,
	PointsMaterial,
	Raycaster,
	RingGeometry,
	Scene,
	ShaderMaterial,
	SRGBColorSpace,
	Vector2,
	Vector3,
	WebGLRenderer,
	WebGLRenderTarget,
	type Blending,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { LAYER_COLORS, STACK_LAYERS, type StackLayer, type StackTheme } from "./types";

export interface StackHandle {
	setTheme(theme: StackTheme): void;
	setScroll(progress: number): void;
	setActive(layer: StackLayer | null): void;
	setPaused(paused: boolean): void;
	ping(): void;
	dispose(): void;
}

export interface StackOptions {
	canvas: HTMLCanvasElement;
	container: HTMLElement;
	labels: Partial<Record<StackLayer, HTMLElement | null>>;
	theme: StackTheme;
	compact: boolean;
	onPick: (layer: StackLayer) => void;
	onHover: (layer: StackLayer | null) => void;
	onContextLost: () => void;
}

interface Palette {
	body: number;
	bodyRough: number;
	bodyMetal: number;
	clearcoat: number;
	env: number;
	module: number;
	grid: number;
	gridOpacity: number;
	request: number;
	response: number;
	hero: number;
	glowBlend: Blending;
	underglow: number;
	edge: number;
	hdr: number;
	tint: number;
	hemiSky: number;
	hemiGround: number;
	hemi: number;
	key: number;
	rim: number;
	lamp: number;
	lampColor: number;
	moteOpacity: number;
	moteGain: number;
	pool: number;
	bloom: boolean;
}

const PALETTES: Record<StackTheme, Palette> = {
	dark: {
		body: 0x16264a,
		bodyRough: 0.32,
		bodyMetal: 0.72,
		clearcoat: 0.55,
		env: 0.32,
		module: 0x2c3a52,
		grid: 0x94a3b8,
		gridOpacity: 0.12,
		request: 0x4ade80,
		response: 0x38bdf8,
		hero: 0xf8fafc,
		glowBlend: AdditiveBlending,
		underglow: 0.7,
		edge: 0.6,
		hdr: 2.4,
		tint: 0,
		hemiSky: 0xc7d2fe,
		hemiGround: 0x0b1120,
		hemi: 0.7,
		key: 1.6,
		rim: 2.2,
		lamp: 15,
		lampColor: 0xbfdbfe,
		moteOpacity: 0.85,
		moteGain: 1.15,
		pool: 0.5,
		bloom: true,
	},
	light: {
		body: 0xffffff,
		bodyRough: 0.42,
		bodyMetal: 0.05,
		clearcoat: 1,
		env: 0.6,
		module: 0xe2e8f0,
		grid: 0x0f172a,
		gridOpacity: 0.09,
		request: 0x16a34a,
		response: 0x0284c7,
		hero: 0x0f172a,
		glowBlend: NormalBlending,
		underglow: 0.45,
		edge: 0.85,
		hdr: 1,
		tint: 0.45,
		hemiSky: 0xffffff,
		hemiGround: 0xb6c2d2,
		hemi: 0.85,
		key: 2.4,
		rim: 0.6,
		lamp: 9,
		lampColor: 0xffffff,
		moteOpacity: 0.65,
		moteGain: 0.7,
		pool: 0.22,
		bloom: false,
	},
};

const SLAB = 3;
const SLAB_H = 0.26;
const GAP_OPEN = 1.02;
const GAP_CLOSED = 0.36;
const LANES: Array<[number, number]> = [
	[-0.85, 0.55],
	[0.6, 0.85],
	[0.75, -0.7],
	[-0.55, -0.8],
];
const MAX_PACKETS = 20;

const damp = (current: number, target: number, rate: number, dt: number) =>
	current + (target - current) * (1 - Math.exp(-rate * dt));

function radialTexture(stops: Array<[number, string]>, size = 128, core = 0): CanvasTexture {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (ctx) {
		const h = size / 2;
		const g = ctx.createRadialGradient(h, h, 0, h, h, h);
		for (const [at, color] of stops) g.addColorStop(at, color);
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, size, size);
		if (core) {
			ctx.fillStyle = "#fff";
			ctx.fillRect(h - core / 2, h - core / 2, core, core);
		}
	}
	const tex = new CanvasTexture(canvas);
	tex.colorSpace = SRGBColorSpace;
	return tex;
}

const MOTE_VERTEX = `
	attribute float aSeed;
	uniform float uTime;
	uniform float uLift;
	uniform float uSize;
	uniform float uHeight;
	uniform vec3 uColors[4];
	varying vec3 vColor;
	varying float vAlpha;
	void main() {
		vec3 p = position;
		float speed = 0.05 + aSeed * 0.09;
		p.y = mod(p.y + uTime * speed + uLift * (0.6 + aSeed), uHeight) - uHeight * 0.42;
		float a = uTime * (0.15 + aSeed * 0.2) + aSeed * 40.0;
		p.x += sin(a) * 0.18;
		p.z += cos(a * 0.8) * 0.18;
		float band = clamp((1.6 - p.y) / 3.6 * 3.0, 0.0, 3.0);
		int i = int(floor(band));
		vColor = mix(uColors[i], uColors[min(i + 1, 3)], fract(band));
		vec4 mv = modelViewMatrix * vec4(p, 1.0);
		gl_Position = projectionMatrix * mv;
		float spark = step(0.94, aSeed);
		gl_PointSize = uSize * (0.55 + aSeed * 0.9 + spark * 1.2) / -mv.z;
		float edge = smoothstep(0.0, 0.18, (p.y + uHeight * 0.42) / uHeight) * (1.0 - smoothstep(0.7, 1.0, (p.y + uHeight * 0.42) / uHeight));
		float twinkle = 0.65 + 0.35 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 90.0);
		vAlpha = edge * twinkle * (0.45 + spark * 1.6);
	}
`;

const MOTE_FRAGMENT = `
	uniform float uOpacity;
	uniform float uGain;
	varying vec3 vColor;
	varying float vAlpha;
	void main() {
		vec2 d = gl_PointCoord - 0.5;
		float r = length(d);
		float disc = 1.0 - smoothstep(0.0, 0.5, r);
		gl_FragColor = vec4(vColor * uGain, disc * disc * vAlpha * uOpacity);
		#include <tonemapping_fragment>
		#include <colorspace_fragment>
	}
`;

interface Packet {
	lane: number;
	t: number;
	speed: number;
	down: boolean;
	hero: boolean;
	active: boolean;
	lastLayer: number;
}

interface Slab {
	layer: StackLayer;
	group: Group;
	body: Mesh;
	modules: InstancedMesh;
	edgeMat: LineBasicMaterial;
	moduleMat: MeshStandardMaterial;
	glowMat: MeshBasicMaterial;
	lift: number;
	flash: number;
	dim: number;
}

export function createStack(options: StackOptions): StackHandle | null {
	const { canvas, container, labels, compact } = options;

	let renderer: WebGLRenderer;
	try {
		renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, failIfMajorPerformanceCaveat: true });
	} catch {
		return null;
	}

	const maxDpr = compact ? 1.5 : 1.75;
	let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
	renderer.setPixelRatio(dpr);
	renderer.setClearColor(0x000000, 0);
	renderer.toneMapping = NeutralToneMapping;
	renderer.toneMappingExposure = 1;

	const scene = new Scene();
	const camera = new PerspectiveCamera(26, 1, 0.1, 100);
	const rig = new Group();
	scene.add(rig);

	const disposables: Array<{ dispose: () => void }> = [];
	const track = <T extends { dispose: () => void }>(item: T): T => {
		disposables.push(item);
		return item;
	};

	const pmrem = new PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const envMap = track(pmrem.fromScene(room, 0.04).texture);
	room.dispose();
	pmrem.dispose();
	scene.environment = envMap;

	const hemi = new HemisphereLight(0xffffff, 0x000000, 1);
	const key = new DirectionalLight(0xffffff, 1);
	key.position.set(-4, 8, 6);
	const rim = new DirectionalLight(0x93c5fd, 1);
	rim.position.set(5, 3, -6);
	const lamp = new PointLight(0xffffff, 1, 0, 2);
	scene.add(hemi, key, rim, lamp);

	const bodyGeo = track(new RoundedBoxGeometry(SLAB, SLAB_H, SLAB, 3, 0.07));
	const edgeGeo = track(new EdgesGeometry(new BoxGeometry(SLAB + 0.02, SLAB_H + 0.02, SLAB + 0.02)));
	const glowGeo = track(new PlaneGeometry(SLAB * 1.9, SLAB * 1.9));
	const glowTex = track(radialTexture([[0, "rgba(255,255,255,1)"], [0.45, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]));
	const bodyMat = track(new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.3 }));

	const moduleGeos = {
		panel: track(new BoxGeometry(0.78, 0.05, 0.5)),
		node: track(new BoxGeometry(0.34, 0.2, 0.34)),
		disk: track(new CylinderGeometry(0.3, 0.3, 0.09, 28)),
		rack: track(new BoxGeometry(0.42, 0.34, 0.7)),
	};

	const layout: Record<StackLayer, { geo: BufferGeometry; at: Array<[number, number, number]> }> = {
		interface: {
			geo: moduleGeos.panel,
			at: [
				[-0.85, 0.16, -0.75], [0.05, 0.16, -0.75], [0.95, 0.16, -0.75],
				[-0.85, 0.16, -0.1], [0.5, 0.16, 0.05],
				[-0.85, 0.16, 0.6], [0.05, 0.16, 0.6], [0.95, 0.16, 0.75],
			],
		},
		api: {
			geo: moduleGeos.node,
			at: [[-0.9, 0.23, -0.9], [0.9, 0.23, -0.9], [0, 0.23, 0], [-0.9, 0.23, 0.9], [0.9, 0.23, 0.9]],
		},
		data: {
			geo: moduleGeos.disk,
			at: [
				[-0.6, 0.18, -0.3], [-0.6, 0.3, -0.3], [-0.6, 0.42, -0.3],
				[0.6, 0.18, 0.3], [0.6, 0.3, 0.3], [0.6, 0.42, 0.3],
				[0.75, 0.18, -0.85], [-0.75, 0.18, 0.85],
			],
		},
		cloud: {
			geo: moduleGeos.rack,
			at: [[-0.95, 0.3, -0.55], [-0.4, 0.3, -0.55], [0.15, 0.3, -0.55], [0.7, 0.3, -0.55], [-0.95, 0.3, 0.55], [-0.4, 0.3, 0.55], [0.15, 0.3, 0.55]],
		},
	};

	const apiLinkGeo = (() => {
		const pts = [[-0.9, -0.9], [0, 0], [0.9, -0.9], [0, 0], [-0.9, 0.9], [0, 0], [0.9, 0.9], [0, 0]];
		const arr = new Float32Array(pts.length * 3);
		pts.forEach(([x, z], i) => arr.set([x, 0.15, z], i * 3));
		const g = new BufferGeometry();
		g.setAttribute("position", new BufferAttribute(arr, 3));
		return track(g);
	})();

	const dummy = new Object3D();
	const slabs: Slab[] = STACK_LAYERS.map((layer) => {
		const group = new Group();
		const body = new Mesh(bodyGeo, bodyMat);
		body.userData.layer = layer;
		const edgeMat = track(new LineBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
		const edges = new LineSegments(edgeGeo, edgeMat);
		const moduleMat = track(new MeshStandardMaterial({ roughness: 0.4, metalness: 0.2, emissiveIntensity: 0.35 }));
		const { geo, at } = layout[layer];
		const modules = new InstancedMesh(geo, moduleMat, at.length);
		at.forEach(([x, y, z], i) => {
			dummy.position.set(x, y, z);
			dummy.updateMatrix();
			modules.setMatrixAt(i, dummy.matrix);
		});
		modules.userData.layer = layer;
		const glowMat = track(new MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0 }));
		const glow = new Mesh(glowGeo, glowMat);
		glow.rotation.x = -Math.PI / 2;
		glow.position.y = -SLAB_H / 2 - 0.02;
		group.add(glow, body, edges, modules);
		if (layer === "api") group.add(new LineSegments(apiLinkGeo, edgeMat));
		track(modules);
		rig.add(group);
		return { layer, group, body, modules, edgeMat, moduleMat, glowMat, lift: 0, flash: 0, dim: 0 };
	});
	const pickables = slabs.flatMap((s) => [s.body, s.modules]);

	const gridMat = track(
		new ShaderMaterial({
			transparent: true,
			depthWrite: false,
			uniforms: { uColor: { value: new Color() }, uOpacity: { value: 0.15 } },
			vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
			fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
				void main(){
					vec2 p = (vUv - 0.5) * 14.0;
					vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
					float line = 1.0 - min(min(g.x, g.y), 1.0);
					float fade = smoothstep(1.0, 0.15, length(vUv - 0.5) * 2.0);
					gl_FragColor = vec4(uColor, line * fade * uOpacity);
					#include <colorspace_fragment>
				}`,
		}),
	);
	const grid = new Mesh(track(new PlaneGeometry(14, 14)), gridMat);
	grid.rotation.x = -Math.PI / 2;
	rig.add(grid);

	const poolMat = track(new MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0 }));
	const pool = new Mesh(track(new PlaneGeometry(9, 9)), poolMat);
	pool.rotation.x = -Math.PI / 2;
	rig.add(pool);

	const MOTES = compact ? 480 : 1800;
	const HEIGHT = 5.4;
	const motePos = new Float32Array(MOTES * 3);
	const moteSeed = new Float32Array(MOTES);
	for (let i = 0; i < MOTES; i++) {
		const r = 0.6 + Math.sqrt(Math.random()) * 3.4;
		const a = Math.random() * Math.PI * 2;
		motePos.set([Math.cos(a) * r, Math.random() * HEIGHT, Math.sin(a) * r], i * 3);
		moteSeed[i] = Math.random();
	}
	const moteGeo = track(new BufferGeometry());
	moteGeo.setAttribute("position", new BufferAttribute(motePos, 3));
	moteGeo.setAttribute("aSeed", new BufferAttribute(moteSeed, 1));
	const moteMat = track(
		new ShaderMaterial({
			transparent: true,
			depthWrite: false,
			uniforms: {
				uTime: { value: 0 },
				uLift: { value: 0 },
				uSize: { value: 30 },
				uHeight: { value: HEIGHT },
				uOpacity: { value: 1 },
				uGain: { value: 1 },
				uColors: { value: STACK_LAYERS.map(() => new Color()) },
			},
			vertexShader: MOTE_VERTEX,
			fragmentShader: MOTE_FRAGMENT,
		}),
	);
	const motes = new Points(moteGeo, moteMat);
	motes.frustumCulled = false;
	scene.add(motes);

	const packetTex = track(radialTexture([[0, "rgba(255,255,255,0.85)"], [0.3, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]], 64, 12));
	const packetGeo = track(new BufferGeometry());
	const packetPos = new Float32Array(MAX_PACKETS * 3);
	const packetCol = new Float32Array(MAX_PACKETS * 3);
	packetGeo.setAttribute("position", new BufferAttribute(packetPos, 3));
	packetGeo.setAttribute("color", new BufferAttribute(packetCol, 3));
	const packetMat = track(
		new PointsMaterial({ size: 0.6, map: packetTex, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true, toneMapped: false }),
	);
	const packetPoints = new Points(packetGeo, packetMat);
	packetPoints.frustumCulled = false;
	rig.add(packetPoints);

	const TRAIL = 9;
	const heroGeo = track(new BufferGeometry());
	const heroPos = new Float32Array(TRAIL * 3);
	const heroCol = new Float32Array(TRAIL * 3);
	heroGeo.setAttribute("position", new BufferAttribute(heroPos, 3));
	heroGeo.setAttribute("color", new BufferAttribute(heroCol, 3));
	const heroMat = track(
		new PointsMaterial({ size: 1.15, map: packetTex, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: true, toneMapped: false }),
	);
	const heroPoints = new Points(heroGeo, heroMat);
	heroPoints.frustumCulled = false;
	heroPoints.renderOrder = 2;
	rig.add(heroPoints);

	const ringMat = track(new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
	const ring = new Mesh(track(new RingGeometry(0.92, 1, 64)), ringMat);
	ring.rotation.x = -Math.PI / 2;
	rig.add(ring);
	let ringT = 1;

	const packets: Packet[] = Array.from({ length: MAX_PACKETS }, () => ({
		lane: 0, t: 0, speed: 0, down: true, hero: false, active: false, lastLayer: -1,
	}));
	const ambientCount = compact ? 5 : 8;
	for (let i = 0; i < ambientCount; i++) {
		Object.assign(packets[i], { lane: i % LANES.length, t: (i * 0.37) % 1, speed: 0.16 + (i % 3) * 0.04, down: i % 2 === 0, active: true });
	}

	let composer: EffectComposer | null = null;
	let bloom: UnrealBloomPass | null = null;
	let output: OutputPass | null = null;
	const ensureComposer = () => {
		if (composer || compact) return;
		const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
		composer = new EffectComposer(renderer, target);
		composer.addPass(new RenderPass(scene, camera));
		bloom = new UnrealBloomPass(new Vector2(1, 1), 0.72, 0.62, 0.55);
		composer.addPass(bloom);
		output = new OutputPass();
		composer.addPass(output);
	};

	let palette = PALETTES[options.theme];
	const layerColors = { light: new Map<StackLayer, Color>(), dark: new Map<StackLayer, Color>() };
	for (const theme of ["light", "dark"] as StackTheme[]) {
		for (const layer of STACK_LAYERS) layerColors[theme].set(layer, new Color(LAYER_COLORS[theme][layer]));
	}
	let currentTheme: StackTheme = options.theme;
	const requestColor = new Color();
	const responseColor = new Color();
	const heroColor = new Color();
	let useBloom = false;

	const applyTheme = (theme: StackTheme) => {
		currentTheme = theme;
		palette = PALETTES[theme];
		useBloom = palette.bloom && !compact;
		if (useBloom) ensureComposer();
		const hdr = useBloom ? palette.hdr : 1;
		bodyMat.color.set(palette.body);
		bodyMat.roughness = palette.bodyRough;
		bodyMat.metalness = palette.bodyMetal;
		bodyMat.clearcoat = palette.clearcoat;
		bodyMat.envMapIntensity = palette.env;
		hemi.color.set(palette.hemiSky);
		hemi.groundColor.set(palette.hemiGround);
		hemi.intensity = palette.hemi;
		key.intensity = palette.key;
		rim.intensity = palette.rim;
		lamp.color.set(palette.lampColor);
		gridMat.uniforms.uColor.value.set(palette.grid);
		gridMat.uniforms.uOpacity.value = palette.gridOpacity;
		packetMat.blending = palette.glowBlend;
		packetMat.color.setScalar(hdr);
		packetMat.needsUpdate = true;
		heroMat.blending = palette.glowBlend;
		heroMat.color.setScalar(hdr);
		heroMat.needsUpdate = true;
		moteMat.blending = palette.glowBlend;
		moteMat.uniforms.uOpacity.value = palette.moteOpacity;
		moteMat.uniforms.uGain.value = palette.moteGain * (useBloom ? 1.4 : 1);
		moteMat.needsUpdate = true;
		STACK_LAYERS.forEach((layer, i) => moteMat.uniforms.uColors.value[i].copy(layerColors[theme].get(layer) as Color));
		poolMat.color.copy(layerColors[theme].get("interface") as Color).lerp(layerColors[theme].get("api") as Color, 0.4);
		if (theme === "light") poolMat.color.set(0x334155);
		poolMat.blending = palette.glowBlend;
		poolMat.opacity = palette.pool;
		poolMat.needsUpdate = true;
		requestColor.set(palette.request);
		responseColor.set(palette.response);
		heroColor.set(palette.hero);
		for (const s of slabs) {
			const c = layerColors[theme].get(s.layer) as Color;
			s.edgeMat.color.copy(c).multiplyScalar(hdr);
			s.moduleMat.color.set(palette.module).lerp(c, palette.tint);
			s.moduleMat.emissive.copy(c);
			s.glowMat.color.copy(c);
			s.glowMat.blending = palette.glowBlend;
			s.glowMat.needsUpdate = true;
		}
		ringMat.color.copy(requestColor).multiplyScalar(hdr);
		ringMat.blending = palette.glowBlend;
		ringMat.needsUpdate = true;
	};
	applyTheme(options.theme);

	let width = 1;
	let height = 1;
	let scroll = 0;
	let scrollTarget = 0;
	let lift = 0;
	let activeTarget: StackLayer | null = null;
	let hovered: StackLayer | null = null;
	let time = 0;
	const yaw = { drag: 0, target: 0 };
	const lean = { x: 0, y: 0, tx: 0, ty: 0 };
	const lampAt = new Vector3(2, 2.5, 3);
	const lampTarget = new Vector3(2, 2.5, 3);
	let pointerSeen = false;

	const placeCamera = () => {
		const aspect = width / height;
		camera.aspect = aspect;
		const tanV = Math.tan((camera.fov * Math.PI) / 360);
		const halfH = 3.2;
		const halfW = 3.55;
		const shift = 0.8;
		const dist = Math.max(halfH / tanV, halfW / (tanV * aspect));
		const elev = 0.5 + scroll * 0.22 + lean.y * 0.05;
		const az = Math.PI / 4 + lean.x * 0.1;
		const tx = Math.cos(Math.PI / 4) * shift;
		const tz = -Math.sin(Math.PI / 4) * shift;
		camera.position.set(tx + Math.sin(az) * Math.cos(elev) * dist, Math.sin(elev) * dist + 0.2, tz + Math.cos(az) * Math.cos(elev) * dist);
		camera.lookAt(tx, 0.2 - scroll * 0.25, tz);
		camera.updateProjectionMatrix();
	};

	const gap = () => GAP_CLOSED + (GAP_OPEN - GAP_CLOSED) * (1 - scroll * 0.75);
	const layerY = (i: number) => (1.5 - i) * gap() + 0.35;

	const spawnHero = () => {
		const slot = packets.find((p) => !p.active) ?? packets[MAX_PACKETS - 1];
		Object.assign(slot, { lane: Math.floor(time * 7) % LANES.length, t: 0, speed: 0.55, down: true, hero: true, active: true, lastLayer: -1 });
	};

	const flashCrossings = (p: Packet, y: number) => {
		for (let i = 0; i < slabs.length; i++) {
			const ly = layerY(i);
			const inside = Math.abs(y - ly) < SLAB_H;
			if (inside && p.lastLayer !== i) {
				p.lastLayer = i;
				slabs[i].flash = Math.max(slabs[i].flash, p.hero ? 1 : 0.22);
			}
		}
	};

	const step = (dt: number) => {
		time += dt;
		const prevScroll = scroll;
		scroll = Math.max(0, Math.min(1, damp(scroll, scrollTarget, 6, dt)));
		lift = damp(lift, 0, 2.5, dt) + Math.abs(scroll - prevScroll) * 3;
		const active = hovered ?? activeTarget;
		const top = layerY(0) + 0.75;
		const bottom = layerY(3) - 0.35;
		let n = 0;
		let h = 0;
		for (const p of packets) {
			if (!p.active) continue;
			p.t += p.speed * dt;
			if (p.t >= 1) {
				if (p.hero && p.down) {
					Object.assign(p, { t: 0, down: false, lastLayer: -1, lane: (p.lane + 2) % LANES.length });
				} else if (p.hero) {
					p.active = false;
					ringT = 0;
					slabs[0].flash = 1;
					continue;
				} else {
					Object.assign(p, { t: p.t - 1, down: !p.down, lane: (p.lane + 1) % LANES.length, lastLayer: -1 });
				}
			}
			const e = p.hero ? p.t * p.t * (3 - 2 * p.t) : p.t;
			const y = p.down ? top + (bottom - top) * e : bottom + (top - bottom) * e;
			const [lx, lz] = LANES[p.lane];
			flashCrossings(p, y);
			if (p.hero && h === 0) {
				const dir = p.down ? -1 : 1;
				for (let k = 0; k < TRAIL; k++) {
					const fade = (1 - k / TRAIL) ** 1.6;
					const c = k === 0 ? heroColor : requestColor;
					heroPos.set([lx, y - dir * k * 0.12, lz], k * 3);
					heroCol.set([c.r * fade, c.g * fade, c.b * fade], k * 3);
				}
				h = TRAIL;
				continue;
			}
			packetPos.set([lx, y, lz], n * 3);
			const c = p.down ? requestColor : responseColor;
			packetCol.set([c.r, c.g, c.b], n * 3);
			n++;
		}
		heroGeo.setDrawRange(0, h);
		heroGeo.attributes.position.needsUpdate = true;
		heroGeo.attributes.color.needsUpdate = true;
		packetGeo.setDrawRange(0, n);
		packetGeo.attributes.position.needsUpdate = true;
		packetGeo.attributes.color.needsUpdate = true;

		yaw.drag = damp(yaw.drag, yaw.target, dragging ? 18 : 3, dt);
		if (!dragging) yaw.target = damp(yaw.target, 0, 1.6, dt);
		lean.x = damp(lean.x, lean.tx, 3, dt);
		lean.y = damp(lean.y, lean.ty, 3, dt);
		rig.rotation.y = Math.sin(time * 0.22) * 0.16 + yaw.drag - scroll * 0.5 + lean.x * 0.14;
		rig.rotation.x = lean.y * 0.05;
		grid.position.y = layerY(3) - 0.55;
		pool.position.y = layerY(3) - 0.5;
		placeCamera();

		if (!pointerSeen) lampTarget.set(Math.cos(time * 0.35) * 2.6, 2.2 + Math.sin(time * 0.5) * 0.6, Math.sin(time * 0.35) * 2.6 + 1.2);
		lampAt.x = damp(lampAt.x, lampTarget.x, 5, dt);
		lampAt.y = damp(lampAt.y, lampTarget.y, 5, dt);
		lampAt.z = damp(lampAt.z, lampTarget.z, 5, dt);
		lamp.position.copy(lampAt);
		lamp.intensity = palette.lamp;

		moteMat.uniforms.uTime.value = time;
		moteMat.uniforms.uLift.value += lift * dt * 2;
		moteMat.uniforms.uSize.value = 30 * dpr * (height / 430);
		motes.rotation.y = rig.rotation.y * 0.5;

		slabs.forEach((s, i) => {
			const isActive = active === s.layer;
			s.lift = damp(s.lift, isActive ? 1 : 0, 9, dt);
			s.dim = damp(s.dim, active && !isActive ? 1 : 0, 7, dt);
			s.flash = Math.max(0, s.flash - dt * 1.6);
			s.group.position.set(s.lift * 0.62, layerY(i) + Math.sin(time * 1.1 + i * 1.3) * 0.035 + s.lift * 0.12, s.lift * 0.18);
			const glow = 0.12 + s.lift * 0.5 + s.flash * 0.6;
			s.edgeMat.opacity = Math.min(1, (palette.edge + s.lift * 0.45 + s.flash * 0.4) * (1 - s.dim * 0.6));
			s.glowMat.opacity = Math.min(1, glow * palette.underglow * (1 - s.dim * 0.7));
			s.moduleMat.emissiveIntensity = (currentTheme === "dark" ? 0.3 : 0.04) + s.lift * 0.5 + s.flash * 1.1;
		});

		if (bloom) bloom.strength = 0.72 + Math.min(0.35, lift * 0.4) + slabs.reduce((m, s) => Math.max(m, s.flash), 0) * 0.25;

		if (ringT < 1) {
			ringT = Math.min(1, ringT + dt * 1.4);
			const k = 1 - (1 - ringT) ** 3;
			ring.scale.setScalar(0.6 + k * 1.9);
			ring.position.set(slabs[0].group.position.x, slabs[0].group.position.y + SLAB_H, slabs[0].group.position.z);
			ringMat.opacity = (1 - ringT) * 0.9;
		} else {
			ringMat.opacity = 0;
		}
	};

	const anchor = new Vector3();
	const labelWidth: Partial<Record<StackLayer, number>> = {};
	const updateLabels = () => {
		slabs.forEach((s) => {
			const el = labels[s.layer];
			if (!el) return;
			const lw = labelWidth[s.layer] || (labelWidth[s.layer] = el.offsetWidth);
			anchor.set(SLAB / 2 + 0.12, 0, -SLAB / 2);
			s.group.localToWorld(anchor);
			anchor.project(camera);
			const x = (anchor.x * 0.5 + 0.5) * width;
			const y = (-anchor.y * 0.5 + 0.5) * height;
			el.style.transform = `translate3d(${Math.min(x + 16, width - lw - 10).toFixed(1)}px, ${(y - 8).toFixed(1)}px, 0)`;
		});
	};

	let ready = false;
	const render = () => {
		if (!ready) return;
		if (useBloom && composer) composer.render();
		else renderer.render(scene, camera);
		updateLabels();
	};

	const resize = () => {
		const rect = container.getBoundingClientRect();
		width = Math.max(1, rect.width);
		height = Math.max(1, rect.height);
		renderer.setSize(width, height, false);
		if (composer) {
			composer.setPixelRatio(dpr);
			composer.setSize(width, height);
		}
		placeCamera();
		for (const layer of STACK_LAYERS) labelWidth[layer] = labels[layer]?.offsetWidth ?? 0;
	};

	const raycaster = new Raycaster();
	const ndc = new Vector2();
	const lampPlane = new Plane();
	const planeNormal = new Vector3();
	const lampOrigin = new Vector3();
	let pointerDirty = false;
	let dragging = false;
	let downX = 0;
	let downY = 0;
	let downYaw = 0;
	let moved = false;

	const pick = (clientX: number, clientY: number): StackLayer | null => {
		const rect = canvas.getBoundingClientRect();
		ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
		raycaster.setFromCamera(ndc, camera);
		const hit = raycaster.intersectObjects(pickables, false)[0];
		return (hit?.object.userData.layer as StackLayer | undefined) ?? null;
	};

	const aimLamp = (clientX: number, clientY: number) => {
		const rect = canvas.getBoundingClientRect();
		const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
		const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
		lean.tx = Math.max(-1, Math.min(1, nx * 0.6));
		lean.ty = Math.max(-1, Math.min(1, ny * 0.6));
		ndc.set(Math.max(-1.3, Math.min(1.3, nx)), Math.max(-1.3, Math.min(1.3, ny)));
		raycaster.setFromCamera(ndc, camera);
		camera.getWorldDirection(planeNormal).negate();
		lampPlane.setFromNormalAndCoplanarPoint(planeNormal, lampOrigin.set(0, 0.5, 0).addScaledVector(planeNormal, 2.4));
		if (raycaster.ray.intersectPlane(lampPlane, lampTarget)) pointerSeen = true;
	};

	let lastPointer = { x: 0, y: 0 };
	const updateHover = () => {
		if (!pointerDirty) return;
		pointerDirty = false;
		aimLamp(lastPointer.x, lastPointer.y);
		const next = dragging ? hovered : pick(lastPointer.x, lastPointer.y);
		canvas.style.cursor = dragging ? "grabbing" : next ? "pointer" : "grab";
		if (next !== hovered) {
			hovered = next;
			options.onHover(next);
		}
	};

	const onPointerDown = (e: PointerEvent) => {
		if (!e.isPrimary || e.button !== 0) {
			dragging = false;
			return;
		}
		dragging = true;
		moved = false;
		downX = e.clientX;
		downY = e.clientY;
		downYaw = yaw.target;
	};
	const onPointerMove = (e: PointerEvent) => {
		if (dragging) {
			const dx = e.clientX - downX;
			if (Math.abs(dx) > 6 || Math.abs(e.clientY - downY) > 6) moved = true;
			yaw.target = Math.max(-1.1, Math.min(1.1, downYaw + (dx / Math.max(width, 1)) * 3.2));
		}
		if (e.pointerType === "mouse" && running) {
			lastPointer = { x: e.clientX, y: e.clientY };
			pointerDirty = true;
		}
	};
	const onPointerUp = (e: PointerEvent) => {
		if (!dragging || !e.isPrimary) return;
		dragging = false;
		if (moved) return;
		const layer = pick(e.clientX, e.clientY);
		if (layer) options.onPick(layer);
		else if (running) ping();
	};
	const onPointerCancel = () => {
		dragging = false;
	};
	const onPointerLeave = () => {
		if (hovered) {
			hovered = null;
			options.onHover(null);
		}
	};

	let raf = 0;
	let running = false;
	let visible = true;
	let last = 0;
	let sampleCount = 0;
	let sampleTime = 0;
	let warmup = 1;
	let downgrades = 0;

	const tick = (now: number) => {
		raf = requestAnimationFrame(tick);
		const raw = (now - last) / 1000;
		last = now;
		const dt = Math.max(0, Math.min(raw, 0.05));
		updateHover();
		step(dt);
		render();

		if (warmup > 0) {
			warmup -= raw;
		} else if (downgrades < 2) {
			sampleTime += raw;
			sampleCount++;
			if (sampleCount >= 90) {
				const avg = sampleTime / sampleCount;
				if (avg > 1 / 42 && dpr > 1) {
					dpr = Math.max(1, dpr * 0.7);
					renderer.setPixelRatio(dpr);
					resize();
					downgrades++;
				} else {
					downgrades = 2;
				}
				sampleCount = 0;
				sampleTime = 0;
			}
		}
	};

	let paused = false;
	const start = () => {
		if (!ready || running || paused || !visible || document.hidden) return;
		running = true;
		last = performance.now();
		raf = requestAnimationFrame(tick);
	};
	const stop = () => {
		if (!running) return;
		running = false;
		cancelAnimationFrame(raf);
	};

	function ping() {
		if (running) spawnHero();
	}

	const settle = () => {
		const active = hovered ?? activeTarget;
		for (const s of slabs) {
			s.lift = active === s.layer ? 1 : 0;
			s.dim = active && active !== s.layer ? 1 : 0;
		}
		step(0);
		render();
	};

	const onVisibility = () => (document.hidden ? stop() : start());
	const onContextLost = (e: Event) => {
		e.preventDefault();
		stop();
		options.onContextLost();
	};

	const io = new IntersectionObserver(
		(entries) => {
			visible = entries[0]?.isIntersecting ?? true;
			if (visible) start();
			else stop();
		},
		{ rootMargin: "80px" },
	);
	io.observe(container);
	const ro = new ResizeObserver(() => {
		resize();
		if (!running) render();
	});
	ro.observe(container);

	canvas.addEventListener("pointerdown", onPointerDown);
	window.addEventListener("pointermove", onPointerMove, { passive: true });
	window.addEventListener("pointerup", onPointerUp);
	window.addEventListener("pointercancel", onPointerCancel);
	canvas.addEventListener("pointerleave", onPointerLeave);
	document.addEventListener("visibilitychange", onVisibility);
	canvas.addEventListener("webglcontextlost", onContextLost);

	for (let i = 0; i < 90; i++) step(1 / 30);
	let disposed = false;
	const begin = () => {
		if (disposed) return;
		ready = true;
		resize();
		render();
		start();
	};
	const warmCanvas = () => renderer.compileAsync(scene, camera);
	const warmComposer = () => {
		ensureComposer();
		if (!composer || !bloom || !output) return;
		// OutputPass sets these defines on its first render: https://github.com/mrdoob/three.js/blob/r187/examples/jsm/postprocessing/OutputPass.js
		output.material.defines = { SRGB_TRANSFER: "", NEUTRAL_TONE_MAPPING: "" };
		const quad = new BufferGeometry();
		quad.setAttribute("position", new BufferAttribute(new Float32Array([-1, 3, 0, -1, -1, 0, 3, -1, 0]), 3));
		quad.setAttribute("uv", new BufferAttribute(new Float32Array([0, 2, 0, 0, 2, 0]), 2));
		const passes = new Scene();
		for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial, output.material]) passes.add(new Mesh(quad, m));
		const probe = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
		renderer.setRenderTarget(probe);
		const done = Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(passes, camera)]);
		renderer.setRenderTarget(null);
		return done.finally(() => {
			probe.dispose();
			quad.dispose();
		});
	};
	const [first, later] = useBloom ? [warmComposer, warmCanvas] : [warmCanvas, warmComposer];
	Promise.resolve(first())
		.then(begin, begin)
		.then(() => {
			if (!disposed) later();
		});

	return {
		setTheme(theme) {
			applyTheme(theme);
			resize();
			if (!running) render();
		},
		setScroll(progress) {
			scrollTarget = Math.max(0, Math.min(1, progress));
			if (!running) {
				scroll = scrollTarget;
				settle();
			}
		},
		setActive(layer) {
			activeTarget = layer;
			if (!running) settle();
		},
		setPaused(next) {
			paused = next;
			if (paused) stop();
			else start();
		},
		ping,
		dispose() {
			disposed = true;
			stop();
			io.disconnect();
			ro.disconnect();
			canvas.removeEventListener("pointerdown", onPointerDown);
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerup", onPointerUp);
			window.removeEventListener("pointercancel", onPointerCancel);
			canvas.removeEventListener("pointerleave", onPointerLeave);
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onContextLost);
			for (const d of disposables) d.dispose();
			composer?.dispose();
			for (const pass of composer?.passes ?? []) pass.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
