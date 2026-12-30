import {
	BufferGeometry,
	CapsuleGeometry,
	Euler,
	Float32BufferAttribute,
	Matrix3,
	Matrix4,
	Quaternion,
	Vector3,
} from "three";

export type Rgb = [number, number, number];

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;

export const follow = (value: number, goal: number, rate: number, dt: number) =>
	Math.abs(goal - value) < 0.002 ? goal : mix(value, goal, 1 - Math.exp(-rate * dt));

export const place = (x: number, y: number, z: number, turn: number | Rgb = 0, scale: number | Rgb = 1) =>
	new Matrix4().compose(
		new Vector3(x, y, z),
		new Quaternion().setFromEuler(typeof turn === "number" ? new Euler(0, turn, 0) : new Euler(...turn)),
		typeof scale === "number" ? new Vector3(scale, scale, scale) : new Vector3(...scale),
	);

export type Pace = "keep" | "lower" | "still";

const WINDOW_FRAMES = 20;
const SLOW_WINDOW_FRAMES = 4;
const SLOW_WINDOW_MS = 3000;

export function createPace(): (ms: number) => Pace {
	let frames = 0;
	let total = 0;
	return (ms) => {
		frames++;
		total += ms;
		if (frames < WINDOW_FRAMES && (frames < SLOW_WINDOW_FRAMES || total < SLOW_WINDOW_MS)) return "keep";
		const average = total / frames;
		frames = 0;
		total = 0;
		return average > 90 ? "still" : average > 30 ? "lower" : "keep";
	};
}

export function pill(width: number, height: number, depth: number, corner: number, bevel: number, steps = 6) {
	const outline: Array<[number, number, number, number]> = [];
	for (let quarter = 0; quarter < 4; quarter++)
		for (let i = 0; i <= steps; i++) {
			const angle = ((quarter + i / steps) * Math.PI) / 2;
			const [nx, nz] = [Math.cos(angle), Math.sin(angle)];
			const [sx, sz] = [quarter % 3 ? -1 : 1, quarter < 2 ? 1 : -1];
			outline.push([sx * (width / 2 - corner) + nx * corner, sz * (depth / 2 - corner) + nz * corner, nx, nz]);
		}

	const profile: Array<[number, number, number, number]> = [[bevel, height / 2, 0, 1]];
	for (const side of [1, -1])
		for (let i = 0; i <= 3; i++) {
			const angle = ((side > 0 ? 3 - i : -i) * Math.PI) / 6;
			const [out, up] = [Math.cos(angle), Math.sin(angle)];
			profile.push([bevel * (1 - out), side * (height / 2 - bevel) + bevel * up, out, up]);
		}
	profile.push([bevel, -height / 2, 0, -1]);

	const position: number[] = [];
	const normal: number[] = [];
	const index: number[] = [];
	for (const [inset, y, out, up] of profile)
		for (const [x, z, nx, nz] of outline) {
			position.push(x - nx * inset, y, z - nz * inset);
			normal.push(nx * out, up, nz * out);
		}
	const count = outline.length;
	for (let row = 1; row < profile.length - 2; row++)
		for (let i = 0; i < count; i++) {
			const [a, b] = [row * count + i, row * count + ((i + 1) % count)];
			index.push(a, b, a + count, b, b + count, a + count);
		}
	for (const [row, up] of [
		[0, 1],
		[profile.length - 1, -1],
	]) {
		const centre = position.length / 3;
		position.push(0, (up * height) / 2, 0);
		normal.push(0, up, 0);
		for (let i = 0; i < count; i++) {
			const [a, b] = [row * count + i, row * count + ((i + 1) % count)];
			index.push(centre, ...(up > 0 ? [b, a] : [a, b]));
		}
	}

	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
	geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
	geometry.setIndex(index);
	return geometry;
}

export class Parts {
	private position: number[] = [];
	private normal: number[] = [];
	private color: number[] = [];
	private look: number[] = [];
	private uv: number[] = [];
	private index: number[] = [];

	add(geometry: BufferGeometry, matrix: Matrix4, color: Rgb, glow = 0, kind = 0) {
		const { position, normal, uv } = geometry.attributes;
		const turn = new Matrix3().getNormalMatrix(matrix);
		const first = this.position.length / 3;
		const v = new Vector3();
		for (let i = 0; i < position.count; i++) {
			this.position.push(...v.fromBufferAttribute(position, i).applyMatrix4(matrix));
			this.normal.push(...v.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize());
			this.color.push(...color);
			this.look.push(glow, kind);
			this.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
		}
		const { index } = geometry;
		for (let i = 0; i < (index?.count ?? position.count); i++) this.index.push(first + (index?.getX(i) ?? i));
		return this;
	}

	rod(from: Vector3, to: Vector3, radius: number, color: Rgb, glow = 0) {
		const along = to.clone().sub(from);
		const matrix = new Matrix4().compose(
			from.clone().add(to).multiplyScalar(0.5),
			new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize()),
			new Vector3(1, 1, 1),
		);
		return this.add(new CapsuleGeometry(radius, along.length(), 4, 10), matrix, color, glow);
	}

	build() {
		const geometry = new BufferGeometry();
		geometry.setAttribute("position", new Float32BufferAttribute(this.position, 3));
		geometry.setAttribute("normal", new Float32BufferAttribute(this.normal, 3));
		geometry.setAttribute("color", new Float32BufferAttribute(this.color, 3));
		geometry.setAttribute("look", new Float32BufferAttribute(this.look, 2));
		geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
		geometry.setIndex(this.index);
		return geometry;
	}
}

export const NOISE = `
	uniform float uTime;
	float hash(vec2 p) {
		vec3 a = fract(vec3(p.xyx) * .1031);
		a += dot(a, a.yzx + 33.33);
		return fract((a.x + a.y) * a.z);
	}
	float noise(vec2 p) {
		vec2 i = floor(p), f = fract(p);
		f = f * f * (3. - 2. * f);
		return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
	}
	float clouds(vec2 p) {
		return noise(p) * .55 + noise(p * 2.1 + 7.3) * .28 + noise(p * 4.3 + 1.7) * .17;
	}
	float grain() {
		return hash(gl_FragCoord.xy + floor(uTime * 14.) * 17.) - .5;
	}
`;

export const VERTEX = `
	attribute vec2 look;
	attribute vec3 color;
	varying vec3 vWorld, vLocal, vNormal, vOut, vColor;
	varying vec2 vLook;
	varying float vFront;
	void main() {
		vec4 world = modelMatrix * vec4(position, 1.);
		vWorld = world.xyz;
		vLocal = position;
		vNormal = mat3(modelMatrix) * normal;
		vOut = mat3(modelMatrix) * vec3(position.x, 0., position.z);
		vFront = modelMatrix[3].z + vOut.z;
		vColor = color;
		vLook = look;
		gl_Position = projectionMatrix * viewMatrix * world;
	}
`;
