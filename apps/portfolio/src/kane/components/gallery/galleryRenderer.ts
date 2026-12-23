import {
	AdditiveBlending,
	type Blending,
	CanvasTexture,
	CatmullRomCurve3,
	Color,
	DoubleSide,
	Group,
	Mesh,
	NormalBlending,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	SRGBColorSpace,
	type Texture,
	TextureLoader,
	Vector2,
	Vector3,
	WebGLRenderer,
} from "three";
import type { StackTheme } from "../stack/types";

export interface GalleryHandle {
	setProgress(progress: number): void;
	setTheme(theme: StackTheme): void;
	setItems(items: GalleryItem[]): void;
	dispose(): void;
}

export interface GalleryItem {
	image?: string;
	title: string;
	period: string;
}

export interface GalleryOptions {
	canvas: HTMLCanvasElement;
	container: HTMLElement;
	items: GalleryItem[];
	theme: StackTheme;
	progress: number;
	onReady: () => void;
	onContextLost: () => void;
}

const SPOTS: Array<[number, number, number]> = [
	[0, 0, -0.16],
	[2.5, -0.1, 0.24],
	[-2.3, 0.15, -0.22],
	[2.1, -0.05, 0.2],
];
const spot = (i: number): [number, number, number, number] => {
	const [x, y, rot] = SPOTS[i % SPOTS.length];
	return [x, y, -4.8 * i, rot];
};
const WIDTH = 2.9;

const THEMES: Record<StackTheme, { bg: number; edge: number; edgeAmt: number; glow: number; glowBlend: Blending; reflect: number; sheen: number }> = {
	dark: { bg: 0x0a1222, edge: 0xffffff, edgeAmt: 0.35, glow: 0.55, glowBlend: AdditiveBlending, reflect: 0.2, sheen: 0.2 },
	light: { bg: 0xe8edf4, edge: 0x0f172a, edgeAmt: 0.18, glow: 0.4, glowBlend: NormalBlending, reflect: 0.16, sheen: 0.14 },
};

const PICTURE_VERTEX = `
	varying vec2 vUv;
	void main() {
		vUv = uv;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`;

const PICTURE_FRAGMENT = `
	uniform sampler2D uMap;
	uniform float uAspect;
	uniform float uFocus;
	uniform vec2 uSheen;
	uniform float uSheenAmt;
	uniform vec3 uEdge;
	uniform float uEdgeAmt;
	uniform vec3 uBg;
	uniform float uReflect;
	uniform float uReflectAmt;
	uniform float uReady;
	varying vec2 vUv;

	float roundedBox(vec2 p, vec2 b, float r) {
		vec2 q = abs(p) - b + r;
		return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
	}

	void main() {
		vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
		float d = roundedBox(p, vec2(uAspect, 1.0) * 0.5, 0.045);
		float aa = fwidth(d) * 1.2;
		float inside = 1.0 - smoothstep(-aa, aa, d);
		vec3 tex = texture2D(uMap, vUv).rgb;
		float grey = dot(tex, vec3(0.2126, 0.7152, 0.0722));
		tex = mix(vec3(grey), tex, 0.3 + 0.7 * uFocus);
		tex = mix(uBg, tex, (0.28 + 0.72 * uFocus) * uReady);
		float sheen = exp(-pow(length((vUv - uSheen) * vec2(uAspect, 1.0)) / 0.5, 2.0));
		tex += sheen * uSheenAmt * uFocus;
		float rim = 1.0 - smoothstep(0.0, aa * 2.5, abs(d));
		tex = mix(tex, uEdge, rim * uEdgeAmt);
		float alpha = inside;
		if (uReflect > 0.5) alpha *= uReflectAmt * (1.0 - smoothstep(0.0, 0.55, vUv.y)) * (0.4 + 0.6 * uFocus);
		gl_FragColor = vec4(tex, alpha);
		#include <colorspace_fragment>
	}
`;

const GLOW_FRAGMENT = `
	uniform sampler2D uMap;
	uniform float uFocus;
	uniform float uStrength;
	uniform float uDark;
	uniform float uReady;
	varying vec2 vUv;
	void main() {
		vec2 inner = (vUv - 0.5) * 1.45 + 0.5;
		vec3 c = texture2D(uMap, clamp(inner, 0.0, 1.0), 6.0).rgb;
		vec2 q = (vUv - 0.5) * 2.0;
		float fall = 1.0 - smoothstep(0.25, 1.0, length(q * vec2(0.8, 1.0)));
		float a = fall * fall * uStrength * (0.25 + 0.75 * uFocus) * uReady;
		if (uDark < 0.5) {
			c *= 0.55;
			a *= 0.6;
		}
		gl_FragColor = vec4(c, a);
		#include <colorspace_fragment>
	}
`;

function paintPlaceholder(canvas: HTMLCanvasElement, title: string, period: string) {
	const w = 1600;
	const h = 1000;
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	const css = getComputedStyle(document.documentElement);
	const v = (name: string) => css.getPropertyValue(name).trim();
	ctx.fillStyle = v("--paper-2");
	ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = v("--grid-dot");
	for (let y = 22; y < h; y += 44) for (let x = 22; x < w; x += 44) ctx.fillRect(x - 2, y - 2, 4, 4);
	(["cloud", "data", "api", "interface"] as const).forEach((layer, i) => {
		const x = 1200;
		const y = (150 - i * 30) * 4;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x + 360, y - 160);
		ctx.lineTo(x, y - 320);
		ctx.lineTo(x - 360, y - 160);
		ctx.closePath();
		ctx.fillStyle = v("--paper-2");
		ctx.fill();
		ctx.globalAlpha = i === 3 ? 1 : 0.55;
		ctx.strokeStyle = v(`--layer-${layer}`);
		ctx.lineWidth = 6;
		ctx.lineJoin = "round";
		ctx.stroke();
		ctx.globalAlpha = 1;
	});
	const label = period.toUpperCase();
	ctx.fillStyle = ctx.strokeStyle = v("--muted");
	ctx.lineWidth = 4;
	ctx.font = '500 66px "JetBrains Mono", ui-monospace, monospace';
	const mono = Math.min(66, Math.floor((66 * 740) / ctx.measureText(label).width));
	ctx.font = `500 ${mono}px "JetBrains Mono", ui-monospace, monospace`;
	ctx.fillText(label, 80, 120);
	ctx.strokeText(label, 80, 120);
	ctx.fillStyle = v("--ink");
	ctx.font = '600 170px "Space Grotesk", ui-sans-serif, sans-serif';
	const size = Math.min(170, Math.floor((170 * (w - 144)) / ctx.measureText(title).width));
	ctx.font = `600 ${size}px "Space Grotesk", ui-sans-serif, sans-serif`;
	ctx.fillText(title, 72, h - 96);
}

interface Picture {
	group: Group;
	pic: ShaderMaterial;
	reflect: ShaderMaterial;
	glow: ShaderMaterial;
	glowMesh: Mesh;
	base: number;
	tiltX: number;
	tiltY: number;
}

export function createGallery(options: GalleryOptions): GalleryHandle | null {
	const { canvas, container } = options;
	let renderer: WebGLRenderer;
	try {
		renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, failIfMajorPerformanceCaveat: true });
	} catch {
		return null;
	}
	const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
	renderer.setPixelRatio(dpr);
	renderer.setClearColor(0x000000, 0);

	const scene = new Scene();
	const camera = new PerspectiveCamera(34, 1, 0.1, 60);
	const loader = new TextureLoader();
	const disposables: Array<{ dispose: () => void }> = [];
	const total = options.items.filter((it) => it.image).length;
	const placeholders: Array<{ canvas: HTMLCanvasElement; texture: CanvasTexture; index: number }> = [];
	let items = options.items;
	let loaded = 0;
	let dirty = 30;
	let disposed = false;

	const spots = options.items.map((_, i) => spot(i));
	const pictures: Picture[] = spots.map(([x, y, z, rot], i) => {
		const group = new Group();
		group.position.set(x, y, z);
		group.rotation.y = rot;
		const uniforms = () => ({
			uMap: { value: null as Texture | null },
			uAspect: { value: 1.9 },
			uFocus: { value: 0 },
			uSheen: { value: new Vector2(0.3, 0.7) },
			uSheenAmt: { value: 0 },
			uEdge: { value: new Color() },
			uEdgeAmt: { value: 0.3 },
			uBg: { value: new Color() },
			uReflect: { value: 0 },
			uReflectAmt: { value: 0.2 },
			uReady: { value: 0 },
		});
		const pic = new ShaderMaterial({ vertexShader: PICTURE_VERTEX, fragmentShader: PICTURE_FRAGMENT, uniforms: uniforms(), transparent: true });
		const reflect = new ShaderMaterial({ vertexShader: PICTURE_VERTEX, fragmentShader: PICTURE_FRAGMENT, uniforms: uniforms(), transparent: true, depthWrite: false, side: DoubleSide });
		reflect.uniforms.uReflect.value = 1;
		const glow = new ShaderMaterial({
			vertexShader: PICTURE_VERTEX,
			fragmentShader: GLOW_FRAGMENT,
			uniforms: { uMap: { value: null }, uFocus: { value: 0 }, uStrength: { value: 0.5 }, uDark: { value: 1 }, uReady: { value: 0 } },
			transparent: true,
			depthWrite: false,
		});
		const geo = new PlaneGeometry(1, 1);
		const picMesh = new Mesh(geo, pic);
		const reflectMesh = new Mesh(geo, reflect);
		const glowMesh = new Mesh(geo, glow);
		glowMesh.position.z = -0.12;
		glowMesh.renderOrder = -1;
		group.add(glowMesh, picMesh, reflectMesh);
		scene.add(group);
		disposables.push(geo, pic, reflect, glow);
		const fit = (aspect: number) => {
			const h = WIDTH / aspect;
			picMesh.scale.set(WIDTH, h, 1);
			reflectMesh.scale.set(WIDTH, -h, 1);
			reflectMesh.position.y = -(h + 0.1);
			glowMesh.scale.set(WIDTH * 1.7, h * 2.1, 1);
			for (const m of [pic, reflect]) m.uniforms.uAspect.value = aspect;
		};
		fit(1.9);
		const item = options.items[i];
		const src = item.image;
		const toCard = () => {
			const paper = document.createElement("canvas");
			const texture = new CanvasTexture(paper);
			texture.colorSpace = SRGBColorSpace;
			disposables.push(texture);
			placeholders.push({ canvas: paper, texture, index: i });
			fit(1.6);
			for (const m of [pic, reflect, glow]) {
				m.uniforms.uMap.value = texture;
				m.uniforms.uReady.value = 1;
			}
			pic.uniforms.uSheenAmt.value = 0;
		};
		if (!src) toCard();
		if (src) {
			loader.load(src, (tex) => {
				if (disposed) return tex.dispose();
				tex.colorSpace = SRGBColorSpace;
				tex.anisotropy = 4;
				disposables.push(tex);
				const img = tex.image as { width: number; height: number };
				fit(img.width / img.height);
				for (const m of [pic, reflect, glow]) {
					m.uniforms.uMap.value = tex;
					m.uniforms.uReady.value = 1;
				}
				loaded++;
				dirty = 30;
				if (loaded === total) whenLoaded();
			}, undefined, () => {
				if (disposed) return;
				toCard();
				repaint();
				loaded++;
				if (loaded === total) whenLoaded();
			});
		}
		return { group, pic, reflect, glow, glowMesh, base: rot, tiltX: 0, tiltY: 0 };
	});
	const repaint = () => {
		for (const p of placeholders) {
			paintPlaceholder(p.canvas, items[p.index].title, items[p.index].period);
			p.texture.needsUpdate = true;
		}
		dirty = 30;
	};
	document.fonts.ready.then(() => !disposed && repaint());
	const applyTheme = (theme: StackTheme) => {
		const t = THEMES[theme];
		requestAnimationFrame(repaint);
		for (const p of pictures) {
			for (const m of [p.pic, p.reflect]) {
				m.uniforms.uEdge.value.set(t.edge);
				m.uniforms.uEdgeAmt.value = t.edgeAmt;
				m.uniforms.uBg.value.set(t.bg);
				m.uniforms.uReflectAmt.value = t.reflect;
			}
			p.pic.uniforms.uSheenAmt.value = p.pic.uniforms.uMap.value instanceof CanvasTexture ? 0 : t.sheen;
			p.glow.uniforms.uStrength.value = t.glow;
			p.glow.uniforms.uDark.value = theme === "dark" ? 1 : 0;
			p.glow.blending = t.glowBlend;
			p.glow.needsUpdate = true;
		}
		dirty = 30;
	};
	applyTheme(options.theme);

	const camPoints: Vector3[] = [];
	const lookPoints: Vector3[] = [];
	let camCurve = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0, 1)]);
	let lookCurve = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0, 1)]);
	let width = 1;
	let height = 1;
	const layout = () => {
		const tan = Math.tan((camera.fov * Math.PI) / 360);
		const aspect = width / height;
		const dist = Math.max(WIDTH / 0.8 / (2 * tan * aspect), WIDTH / 1.9 / 0.62 / (2 * tan));
		camPoints.length = 0;
		lookPoints.length = 0;
		for (const [x, y, z, rot] of spots) {
			camPoints.push(new Vector3(x + Math.sin(rot) * dist, y + 0.18, z + Math.cos(rot) * dist));
			lookPoints.push(new Vector3(x, y - 0.06, z));
		}
		camCurve = new CatmullRomCurve3(camPoints, false, "centripetal");
		lookCurve = new CatmullRomCurve3(lookPoints, false, "centripetal");
	};

	const resize = () => {
		const rect = container.getBoundingClientRect();
		width = Math.max(1, rect.width);
		height = Math.max(1, rect.height);
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		layout();
		dirty = 30;
	};

	const damp = (c: number, t: number, rate: number, dt: number) => c + (t - c) * (1 - Math.exp(-rate * dt));
	const last = spots.length - 1;
	const dwell = (p: number) => {
		const k = Math.min(last - 1, Math.floor(p));
		const f = Math.min(1, Math.max(0, p - k));
		return k + f * f * f * (f * (f * 6 - 15) + 10);
	};
	let target = dwell(Math.max(0, Math.min(last, options.progress)));
	let progress = target;
	const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, onTarget: 0 };
	const camPos = new Vector3();
	const lookAt = new Vector3();
	const sway = new Vector3();

	const step = (dt: number) => {
		const before = progress + pointer.x + pointer.y + pointer.on;
		progress = damp(progress, target, 4.5, dt);
		pointer.x = damp(pointer.x, pointer.tx, 6, dt);
		pointer.y = damp(pointer.y, pointer.ty, 6, dt);
		pointer.on = damp(pointer.on, pointer.onTarget, 4, dt);
		const moving = Math.abs(progress + pointer.x + pointer.y + pointer.on - before) > 1e-5;
		if (moving) dirty = Math.max(dirty, 8);
		const u = progress / last;
		camCurve.getPoint(u, camPos);
		lookCurve.getPoint(u, lookAt);
		sway.set(pointer.x * 0.18, -pointer.y * 0.1, 0);
		camera.position.copy(camPos).add(sway);
		camera.lookAt(lookAt);
		pictures.forEach((p, i) => {
			const focus = 1 - Math.min(1, Math.abs(i - progress) / 1.15);
			const f = focus * focus * (3 - 2 * focus);
			p.group.rotation.y = p.base * (1 - f * 0.65) + pointer.x * 0.16 * f * pointer.on;
			p.group.rotation.x = pointer.y * 0.1 * f * pointer.on;
			for (const m of [p.pic, p.reflect]) m.uniforms.uFocus.value = f;
			p.glow.uniforms.uFocus.value = f;
			p.pic.uniforms.uSheen.value.set(0.5 + pointer.x * 0.55, 0.5 - pointer.y * 0.55);
		});
	};

	const render = () => renderer.render(scene, camera);

	let raf = 0;
	let running = false;
	let visible = false;
	let ready = false;
	let lastT = 0;
	const tick = (now: number) => {
		const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
		lastT = now;
		step(dt);
		render();
		dirty--;
		if (dirty > 0) raf = requestAnimationFrame(tick);
		else running = false;
	};
	const wake = () => {
		dirty = Math.max(dirty, 8);
		if (!ready || running || !visible || document.hidden) return;
		running = true;
		lastT = performance.now();
		raf = requestAnimationFrame(tick);
	};
	const stop = () => {
		running = false;
		cancelAnimationFrame(raf);
	};

	const onPointerMove = (e: PointerEvent) => {
		if (e.pointerType !== "mouse") return;
		const r = container.getBoundingClientRect();
		pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
		pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
		pointer.onTarget = 1;
		wake();
	};
	const onPointerLeave = () => {
		pointer.onTarget = 0;
		pointer.tx = 0;
		pointer.ty = 0;
		wake();
	};
	const onVisibility = () => (document.hidden ? stop() : wake());
	const onContextLost = (e: Event) => {
		e.preventDefault();
		stop();
		options.onContextLost();
	};
	const io = new IntersectionObserver((entries) => {
		visible = entries[0]?.isIntersecting ?? false;
		if (visible) wake();
		else stop();
	});
	io.observe(container);
	const ro = new ResizeObserver(() => {
		resize();
		wake();
	});
	ro.observe(container);
	container.addEventListener("pointermove", onPointerMove);
	container.addEventListener("pointerleave", onPointerLeave);
	document.addEventListener("visibilitychange", onVisibility);
	canvas.addEventListener("webglcontextlost", onContextLost);

	resize();
	step(0);
	let readyOnce = false;
	function whenLoaded() {
		if (readyOnce || disposed) return;
		readyOnce = true;
		renderer.compileAsync(scene, camera).then(() => {
			if (disposed) return;
			ready = true;
			step(0);
			render();
			wake();
			requestAnimationFrame(() => !disposed && options.onReady());
		}, () => !disposed && options.onContextLost());
	}
	if (total === 0) whenLoaded();

	return {
		setProgress(p) {
			target = dwell(Math.max(0, Math.min(last, p)));
			wake();
		},
		setTheme(theme) {
			applyTheme(theme);
			wake();
		},
		setItems(next) {
			items = next;
			repaint();
			wake();
		},
		dispose() {
			disposed = true;
			stop();
			io.disconnect();
			ro.disconnect();
			container.removeEventListener("pointermove", onPointerMove);
			container.removeEventListener("pointerleave", onPointerLeave);
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onContextLost);
			for (const d of disposables) d.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
