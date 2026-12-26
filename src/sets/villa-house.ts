/**
 * The two rooms of Aldana's house a visitor comes through first: the marble hall
 * with its stair and iron inner door, and the library with a gallery of books
 * over the bookcases. The plan and the panelling follow the town palaces of
 * Retiro and Recoleta (docs/reference/buenosaires.md, "Reference pass").
 */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { clockTexture, paperTexture } from "../engine/textures";
import * as P from "./props";
import * as V from "./villa-kit";
import * as X from "./villa-textures";

export const tex = (map: THREE.Texture) => toon("#ffffff", { map });
const G: [number, number] = [1.5, 1.5];

/** An unlit picture: the night outside, which no lamp in the room can reach. */
export const night = (map: THREE.Texture, boost = 0.9) => {
  const m = new THREE.MeshBasicMaterial({ map });
  m.color.setScalar(boost);
  return m;
};

/** A bar from a to b. */
export function rod(
  k: Kit,
  a: [number, number, number],
  b: [number, number, number],
  r: number,
  mat: THREE.Material,
  seg = 5,
) {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  const mid = from.addScaledVector(way, 0.5);
  k.add(g, mid.x, mid.y, mid.z, mat);
}

// ---------------------------------------------------------------------------
// The hall
// ---------------------------------------------------------------------------

/**
 * The marble stair against the left wall, climbing away from the camera to the
 * landing. Origin: the right-hand foot of the stair on the floor, `w` to the left.
 */
export function stair(k: Kit, w: number, landing: number) {
  const N = 14;
  const run = 0.48;
  const rise = 0.328;
  const tread = tex(X.marble("white"));
  const side = toon(C.grey3);
  const carpet = toon(C.red2);
  const iron = toon(C.ink4);
  for (let i = 0; i < N; i++) {
    const y = (i + 1) * rise;
    const z = -(i + 0.5) * run;
    k.box(w, y, run, -w / 2, 0, z, side);
    k.box(w + 0.06, 0.07, run + 0.06, -w / 2, y - 0.05, z + 0.03, tread, { worldUV: [2, 2] });
    k.box(w * 0.6, 0.02, run + 0.02, -w / 2, y + 0.02, z + 0.02, carpet, { cast: false });
    k.box(w * 0.6, rise, 0.03, -w / 2, y - rise + 0.03, z + run / 2 + 0.07, toon(C.red1), { cast: false });
    k.box(w * 0.68, 0.035, 0.035, -w / 2, y - rise + 0.06, z + run / 2 + 0.1, toon(C.brass2), { cast: false });
    // the iron balustrade: two bars to a step, a ring on every other one
    for (const dz of [-0.12, 0.12]) k.box(0.04, 0.95, 0.04, -0.06, y, z + dz, iron, { cast: false });
    if (i % 2) k.add(new THREE.TorusGeometry(0.13, 0.025, 4, 9), -0.06, y + 0.5, z, iron, { rot: [0, Math.PI / 2, 0] });
  }
  const top = N * rise;
  rod(k, [-0.06, rise + 0.95, -run / 2], [-0.06, top + 0.95, -(N - 0.5) * run], 0.06, toon(C.brass2), 6);
  // the first post, with its brass ball
  k.cyl(0.1, 0.13, 1.35, -0.06, 0, 0.16, iron, 8);
  k.sphere(0.15, -0.06, 1.46, 0.16, toon(C.brass3));
  // landing
  const z1 = -N * run;
  k.box(w, top, landing, -w / 2, 0, z1 - landing / 2, side);
  k.box(w + 0.06, 0.06, landing, -w / 2, top - 0.03, z1 - landing / 2, tread, { worldUV: [2, 2] });
  k.box(w * 0.6, 0.02, landing, -w / 2, top + 0.03, z1 - landing / 2, carpet, { cast: false });
  // a bronze lamp-bearer lights the head of the stair
  k.cyl(0.14, 0.2, 0.9, -w + 0.32, top, z1 - 0.5, toon(C.wood2), 8);
  k.sphere(0.2, -w + 0.32, top + 1.1, z1 - 0.5, glow(C.skin1, 1.5), { cast: false });
  k.light({
    kind: "point",
    pos: [-w + 0.6, top + 1.4, z1 - 0.4],
    color: "#ffcf8a",
    intensity: 7,
    distance: 7,
    decay: 1.5,
    flicker: "bulb",
    seed: 12,
  });
  for (let d = 0.1; d < landing; d += 0.24) k.box(0.04, 0.95, 0.04, -0.06, top, z1 - d, iron, { cast: false });
  k.box(0.1, 0.09, landing, -0.06, top + 0.95, z1 - landing / 2, toon(C.brass2));
  k.collide(-w / 2 + 0.03, (z1 - landing + 0.35) / 2, w + 0.1, -(z1 - landing) + 0.35);
}

/** One leaf of the iron and glass inner door, hinged at x = 0, opening along +X. */
function cancelLeaf(k: Kit, w: number, h: number) {
  const iron = toon(C.ink5);
  k.box(w - 0.08, h - 0.9, 0.02, w / 2, 0.85, 0, toon(C.blue2, { transparent: true, opacity: 0.4 }), { cast: false });
  k.box(w, 0.8, 0.07, w / 2, 0.05, 0, toon(C.ink4));
  k.box(w - 0.3, 0.5, 0.09, w / 2, 0.2, 0, toon(C.ink5));
  for (const x of [0.04, w - 0.04]) k.box(0.09, h, 0.09, x, 0, 0, iron);
  for (const y of [0.82, h * 0.62, h - 0.08]) k.box(w, 0.07, 0.08, w / 2, y, 0, iron);
  for (const x of [w * 0.36, w * 0.64]) k.box(0.04, h - 0.85, 0.05, x, 0.82, 0, iron);
  for (const [y, r] of [
    [1.25, 0.2],
    [1.72, 0.14],
    [h * 0.62 + 0.42, 0.22],
  ] as const) {
    k.add(new THREE.TorusGeometry(r, 0.03, 4, 12), w / 2, y, 0, iron);
    k.sphere(0.05, w / 2, y, 0.03, toon(C.brass2), { cast: false });
  }
  k.box(0.06, 0.32, 0.12, w - 0.1, 1.35, 0.05, toon(C.brass3));
}

/**
 * The _puerta cancel_: iron and glass between the vestibule and the house. One
 * leaf stands open. Origin on the threshold; the opening is `w` by `h`.
 */
export function cancel(k: Kit, w: number, h: number) {
  const stone = toon(C.grey4);
  k.panel(w, h, 0, h / 2, -0.55, night(X.nightGate()));
  for (const s of [-1, 1]) k.box(0.2, h, 0.24, s * (w / 2 + 0.06), 0, 0.02, stone);
  k.box(w + 0.5, 0.2, 0.32, 0, h, 0.04, stone);
  k.box(w + 0.7, 0.08, 0.4, 0, h + 0.2, 0.06, toon(C.grey5));
  k.push(-w / 2, 0, -0.12);
  cancelLeaf(k, w / 2, h);
  k.pop();
  k.push(w / 2, 0, -0.05, Math.PI + 1.1);
  cancelLeaf(k, w / 2, h);
  k.pop();
}

// ---------------------------------------------------------------------------
// The library
// ---------------------------------------------------------------------------

/** Two carved leaves folded back beside a doorway in a wall that runs along Z. */
export function doorLeaves(k: Kit, x: number, a: number, b: number, h: number) {
  const w = (b - a) / 2 - 0.05;
  for (const z of [a - w / 2 - 0.2, b + w / 2 + 0.2]) {
    k.box(0.1, h - 0.1, w, x, 0, z, V.wood.mid(), { worldUV: G });
    for (const [y, ph] of [
      [0.25, 1.1],
      [1.55, 1.9],
    ])
      k.box(0.14, ph, w - 0.4, x, y, z, V.wood.dark(), { worldUV: G });
    k.box(0.16, 0.04, w - 0.3, x, h - 0.14, z, toon(C.brass1));
    k.collide(x, z, 0.16, w);
  }
}

/** Open shelves of books on the gallery; origin at the middle of the back, on the deck. */
function upperCase(k: Kit, w: number, h: number, seed: number) {
  const m = V.wood.dark();
  const rows = 4;
  const gap = (h - 0.25) / rows;
  k.box(w, h, 0.1, 0, 0, 0.05, toon(C.wood0));
  const bays = Math.max(1, Math.round(w / 1.6));
  for (let i = 0; i <= bays; i++) k.box(0.14, h, 0.55, -w / 2 + (w * i) / bays, 0, 0.28, m, { worldUV: G });
  for (let i = 0; i < rows; i++) {
    const y = 0.12 + i * gap;
    k.box(w, 0.08, 0.5, 0, y - 0.08, 0.27, m, { worldUV: G });
    for (let b = 0; b < bays; b++) {
      const bw = w / bays - 0.2;
      const x = -w / 2 + (w * (b + 0.5)) / bays;
      const bh = gap - 0.16;
      k.panel(bw, bh, x, y + bh / 2, 0.36, tex(X.oldBooks(bw, bh, seed * 31 + i * 7 + b)));
    }
  }
  k.box(w + 0.2, 0.18, 0.75, 0, h - 0.08, 0.34, V.wood.mid(), { worldUV: G });
  k.box(w + 0.3, 0.08, 0.85, 0, h + 0.1, 0.38, toon(C.brass0));
}

/** A tall case on the library floor: cupboards, a ledge, four shelves behind wire doors. */
export function floorCase(k: Kit, w: number, seed: number, h: number) {
  const d = 0.8;
  const m = V.wood.dark();
  const bays = Math.max(1, Math.round(w / 1.4));
  k.box(w, h, 0.08, 0, 0, -d / 2 + 0.04, toon(C.wood0));
  k.box(w, 0.9, d, 0, 0, 0, m, { worldUV: G });
  k.box(w + 0.1, 0.1, d + 0.12, 0, 0.9, 0, V.wood.light(), { worldUV: G });
  for (let i = 0; i <= bays; i++) k.box(0.16, h, d, -w / 2 + (w * i) / bays, 0, 0, V.wood.mid(), { worldUV: G });
  const gap = (h - 1.15) / 4;
  for (let b = 0; b < bays; b++) {
    const bw = w / bays - 0.2;
    const x = -w / 2 + (w * (b + 0.5)) / bays;
    k.box(bw - 0.14, 0.6, 0.05, x, 0.16, d / 2, toon(C.wood3));
    k.box(0.08, 0.08, 0.06, x + bw / 2 - 0.2, 0.46, d / 2 + 0.04, toon(C.brass2));
    for (let i = 0; i < 4; i++) {
      const y = 1.0 + i * gap;
      const bh = gap - 0.14;
      k.panel(bw, bh, x, y + bh / 2, 0.2, tex(X.oldBooks(bw, bh, seed * 13 + i * 5 + b)));
      k.box(bw, 0.08, d - 0.1, x, y + gap - 0.11, 0, m, { worldUV: G });
    }
  }
  k.box(w + 0.18, 0.14, d + 0.16, 0, h, 0, V.wood.mid(), { worldUV: G });
  k.collide(0, 0, w, d);
}

/** Turned balusters under a rail, along local X, standing at y = 0. */
function balustrade(k: Kit, x0: number, x1: number) {
  const m = V.wood.light();
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  k.box(w, 0.1, 0.16, cx, 0, 0, m, { worldUV: G });
  k.box(w + 0.04, 0.1, 0.2, cx, 0.86, 0, V.wood.light(), { worldUV: G });
  const n = Math.round(w / 0.34);
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.06 + ((w - 0.12) * i) / n;
    if (i % 6 === 0) k.box(0.16, 0.98, 0.18, x, 0, 0, m, { worldUV: G });
    else {
      k.cyl(0.035, 0.075, 0.45, x, 0.1, 0, m, 6, { cast: false });
      k.cyl(0.075, 0.035, 0.32, x, 0.54, 0, m, 6, { cast: false });
    }
  }
}

/** The iron spiral up to the gallery: pole, wedge treads, a rail that winds with them. */
function spiral(k: Kit, height: number, radius: number) {
  const iron = toon(C.grey1);
  const tread = V.wood.light();
  const N = 15;
  k.cyl(0.09, 0.09, height + 1.0, 0, 0, 0, iron, 8);
  k.sphere(0.14, 0, height + 1.08, 0, toon(C.brass3));
  k.cyl(0.3, 0.36, 0.08, 0, 0, 0, iron, 10);
  const at = (i: number) => 0.5 - (i / N) * Math.PI * 1.9;
  const rim = (i: number, up: number): [number, number, number] => [
    Math.cos(at(i)) * radius,
    ((i + 1) / N) * height + up,
    Math.sin(at(i)) * radius,
  ];
  for (let i = 0; i < N; i++) {
    const y = ((i + 1) / N) * height;
    k.push(0, y, 0, -at(i));
    k.box(radius, 0.06, 0.36, radius / 2, 0, 0, tread, { worldUV: G });
    k.box(0.04, 0.92, 0.04, radius - 0.04, 0.04, 0, iron, { cast: false });
    k.pop();
    if (i > 0) rod(k, rim(i - 1, 0.95), rim(i, 0.95), 0.045, toon(C.brass2));
  }
  k.collide(0, 0, radius * 2, radius * 2);
}

/**
 * The gallery over the bookcases of the back wall and along the right partition,
 * broken by the chimney breast; the spiral stair stands under the end of it.
 */
export function gallery(k: Kit, o: { zl: number; y: number; left: number; right: number; stack: [number, number] }) {
  const { zl, y, left, right } = o;
  const deck = V.wood.mid();
  const front = zl + 1.0;
  const wing = right - 0.95;
  const wingEnd = -6.0;
  const runs: [number, number, number][] = [
    [left, o.stack[0], 41],
    [o.stack[1], right, 42],
  ];
  for (const [a, b, seed] of runs) {
    const w = b - a;
    const cx = (a + b) / 2;
    k.box(w, 0.16, 1.0, cx, y - 0.16, zl + 0.5, deck, { worldUV: G });
    k.box(w, 0.2, 0.08, cx, y - 0.3, front - 0.03, toon(C.wood2));
    k.box(w, 0.05, 0.1, cx, y - 0.1, front, toon(C.brass1), { cast: false });
    k.push(cx, y, zl);
    upperCase(k, w, 3.1, seed);
    k.pop();
    const n = Math.round(w / 1.7);
    for (let i = 0; i <= n; i++) {
      const x = a + 0.12 + ((w - 0.24) * i) / n;
      k.box(0.16, 0.45, 0.24, x, y - 0.62, front - 0.12, V.wood.dark());
    }
  }
  k.push(0, y, front - 0.06);
  balustrade(k, left, o.stack[0]);
  balustrade(k, o.stack[1], wing);
  k.pop();
  // the short wing, and the stair that comes up at the end of it
  const len = wingEnd - front;
  k.box(0.95, 0.16, len, wing + 0.475, y - 0.16, front + len / 2, deck, { worldUV: G });
  k.push(wing + 0.05, y, front + len / 2, Math.PI / 2);
  balustrade(k, -len / 2, len / 2);
  k.pop();
  k.push(right - 0.85, 0, wingEnd + 0.85);
  spiral(k, y, 0.82);
  k.pop();
}

/**
 * The chimney breast from the floor to the cornice: red marble below, Fogg's
 * route where another house would have a mirror, a bust above. Origin on the
 * floor at its middle, face at z = 0. Returns the flames, to be animated.
 */
export function chimney(k: Kit, w: number, h: number) {
  const m = V.wood.dark();
  const mid = V.wood.mid();
  const stone = tex(X.marble("red"));
  const S: [number, number] = [2, 2];
  k.box(w, h, 0.9, 0, 0, -0.45, m, { worldUV: G });
  for (const s of [-1, 1]) {
    k.box(0.32, h, 0.16, s * (w / 2 - 0.16), 0, 0.04, mid, { worldUV: G });
    k.box(0.4, 0.2, 0.24, s * (w / 2 - 0.16), h - 0.62, 0.06, toon(C.brass1));
  }
  k.box(w + 0.3, 0.22, 1.2, 0, h - 0.2, -0.36, mid, { worldUV: G });
  k.box(w + 0.4, 0.1, 1.3, 0, h + 0.02, -0.36, toon(C.brass0));
  // hearth, jambs, lintel, shelf
  k.box(w, 0.08, 1.2, 0, 0, 0.55, stone, { worldUV: S });
  k.box(1.75, 1.5, 0.03, 0, 0.08, 0.03, toon(C.ink0), { cast: false });
  k.box(1.5, 0.9, 0.03, 0, 0.3, 0.05, toon(C.wood1), { cast: false });
  for (const s of [-1, 1]) {
    k.box(0.5, 1.6, 0.55, s * 1.12, 0.08, 0.27, stone, { worldUV: S });
    k.box(0.36, 0.34, 0.2, s * 1.12, 1.3, 0.6, toon(C.brass1));
  }
  k.box(2.8, 0.42, 0.58, 0, 1.6, 0.29, stone, { worldUV: S });
  k.sphere(0.26, 0, 1.8, 0.58, toon(C.brass1), { squash: [1.3, 0.7, 0.4] });
  k.box(3.05, 0.13, 0.85, 0, 2.02, 0.4, stone, { worldUV: S });
  // andirons, logs, embers, the brass fender
  for (const s of [-1, 1]) {
    k.box(0.08, 0.6, 0.08, s * 0.6, 0.1, 0.5, toon(C.brass2));
    k.sphere(0.09, s * 0.6, 0.74, 0.5, toon(C.brass3));
    k.box(0.05, 0.22, 0.9, s * 1.45, 0.08, 0.7, toon(C.brass2));
  }
  k.box(2.95, 0.06, 0.06, 0, 0.28, 1.13, toon(C.brass2));
  k.box(2.95, 0.05, 0.06, 0, 0.08, 1.13, toon(C.brass1));
  for (const [dx, a] of [
    [-0.15, 0.3],
    [0.2, -0.25],
  ])
    k.cyl(0.13, 0.13, 1.0, dx, -0.23, 0.4, toon(C.wood2), 7, { rot: [0, a, Math.PI / 2] });
  const flames: THREE.Mesh[] = [];
  for (const [dx, fh, c] of [
    [-0.32, 0.34, C.red5],
    [-0.08, 0.6, C.brass3],
    [0.17, 0.46, C.red5],
    [0.38, 0.28, C.brass3],
  ] as const) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, fh, 6).translate(0, fh / 2, 0), glow(c, 1.7));
    flame.position.copy(k.here(dx, 0.35, 0.34));
    flames.push(flame);
  }
  k.box(1.1, 0.07, 0.4, 0, 0.1, 0.4, glow(C.red4, 1.4), { cast: false });
  // half-burnt paper on the hearth
  k.decal(0.3, 0.2, 0.55, 0.1, 0.86, tex(paperTexture(31)), { rot: [0, 0, 0.5] });
  k.decal(0.22, 0.16, 0.2, 0.1, 0.95, toon(C.grey4), { rot: [0, 0, -0.3] });
  k.decal(0.14, 0.1, 0.44, 0.11, 0.98, toon(C.green4));
  // the shelf: clock, candlesticks, a pair of green vases
  k.box(0.6, 0.46, 0.26, 0, 2.15, 0.42, mid);
  k.add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 12), 0, 2.4, 0.57, tex(clockTexture()), {
    rot: [Math.PI / 2, 0, 0],
  });
  for (const s of [-1, 1]) {
    k.cyl(0.04, 0.1, 0.42, s * 1.3, 2.15, 0.45, toon(C.brass2), 8);
    k.box(0.08, 0.14, 0.08, s * 1.3, 2.57, 0.45, glow(C.light, 2), { cast: false });
    k.cyl(0.1, 0.16, 0.34, s * 0.8, 2.15, 0.45, toon(C.green3), 8);
    k.cyl(0.15, 0.08, 0.1, s * 0.8, 2.49, 0.45, toon(C.green4), 8);
  }
  // the map in its gilt frame, lit by a picture lamp
  k.box(3.02, 1.86, 0.08, 0, 2.86, 0.05, toon(C.brass1));
  k.box(2.88, 1.72, 0.1, 0, 2.93, 0.05, toon(C.brass2));
  k.panel(2.75, 1.62, 0, 3.79, 0.11, tex(X.routeMap()));
  k.box(0.07, 0.07, 0.42, 0, 4.86, 0.2, toon(C.brass1));
  k.box(1.5, 0.12, 0.18, 0, 4.82, 0.42, toon(C.brass2));
  k.box(1.3, 0.04, 0.1, 0, 4.78, 0.44, glow(C.skin1, 1.6), { cast: false });
  // the author, in plaster, on a bracket
  k.box(0.9, 0.12, 0.55, 0, 5.35, 0.3, mid);
  k.box(0.5, 0.3, 0.35, 0, 5.05, 0.2, m);
  const plaster = toon(C.grey3);
  const light = toon(C.grey4);
  k.cyl(0.14, 0.2, 0.12, 0, 5.47, 0.32, plaster, 8);
  k.taper(0.42, 0.42, 0.3, [0.86, 0.36], 0, 5.58, 0.32, plaster);
  k.cyl(0.13, 0.17, 0.2, 0, 5.98, 0.32, plaster, 8);
  k.sphere(0.27, 0, 6.38, 0.34, light, { squash: [0.88, 1.15, 1] });
  k.sphere(0.16, 0, 6.16, 0.44, plaster, { squash: [1, 1.1, 0.8] });
  k.collide(0, 0.1, w, 1.4);
  return flames;
}

/** A low club chair in worn brown leather. Front toward +Z. */
export function leatherChair(k: Kit) {
  const hide = toon(C.wood4);
  const shade = toon(C.wood2);
  const lit = toon(C.wood5);
  k.box(1.6, 0.6, 1.45, 0, 0.12, 0, shade);
  k.box(1.1, 0.24, 1.15, 0, 0.72, 0.14, hide);
  k.box(1.6, 1.0, 0.36, 0, 0.7, -0.56, hide);
  k.cyl(0.22, 0.22, 1.64, 0, 0.86, -0.58, lit, 8, { rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) {
    k.box(0.28, 0.6, 1.4, s * 0.68, 0.7, 0.02, hide);
    k.cyl(0.2, 0.2, 1.44, s * 0.7, 0.58, 0.02, lit, 8, { rot: [Math.PI / 2, 0, 0] });
    for (const z of [-0.6, 0.6]) k.sphere(0.07, s * 0.65, 0.07, z, toon(C.brass1), { cast: false });
  }
  k.box(0.5, 0.04, 0.6, 0.1, 0.97, 0.2, toon(C.red2), { rot: [0, 0.3, 0], cast: false });
  k.collide(0, 0, 1.65, 1.5);
}

/** The tall window with the cemetery behind it. Origin on the floor, at the wall's face. */
export function gardenWindow(k: Kit, w: number, top: number) {
  const m = V.wood.mid();
  k.panel(w, top - 0.3, 0, (top + 0.3) / 2, -0.3, night(X.nightGarden(), 1.05));
  for (const s of [-1, 1]) k.box(0.14, top, 0.2, s * (w / 2), 0, 0.02, m);
  k.box(0.1, top - 0.3, 0.12, 0, 0.3, 0.0, m);
  for (const y of [0.3, 1.5, top - 0.1]) k.box(w, 0.1, 0.12, 0, y, 0.0, m);
  const iron = toon(C.ink2);
  for (let x = -w / 2 + 0.3; x < w / 2 - 0.1; x += 0.3)
    k.box(0.035, 1.15, 0.035, x, 0.35, -0.16, iron, { cast: false });
  k.box(w + 0.2, 0.16, 0.45, 0, 0.2, 0.12, m);
  // velvet to the floor, looped back, and a deep pelmet
  const cloth = tex(X.velvet());
  const curtains = [-1, 1].map((s) => {
    k.box(0.62, top - 1.5, 0.3, s * (w / 2 + 0.1), 1.5, 0.36, cloth, { worldUV: [1, 1] });
    k.box(0.66, 0.12, 0.38, s * (w / 2 + 0.16), 1.46, 0.36, toon(C.brass2));
    // below the loop it hangs free, and an old window lets a little of the night in
    const free = new Kit();
    free.taper(0.75, 1.5, 0.34, [0.5, 0.3, s * 0.12], 0, -1.48, 0, cloth, { worldUV: [1, 1] });
    const tail = free.build();
    tail.position.copy(k.here(s * (w / 2 + 0.14), 1.5, 0.36));
    return tail;
  });
  k.box(w + 1.1, 0.42, 0.5, 0, top - 0.12, 0.36, cloth, { worldUV: [1, 1] });
  k.box(w + 1.2, 0.09, 0.56, 0, top + 0.28, 0.36, toon(C.brass1));
  return curtains;
}

/**
 * A chandelier of eight candles and cut glass on a chain. Hangs from its origin,
 * 1.5 u deep, in two pieces: the brass, and the drops that tremble under it.
 */
export function chandelier() {
  const brass = new Kit();
  const glass = new Kit();
  const candles: THREE.Vector3[] = [];
  for (let y = 0; y > -0.72; y -= 0.14) brass.box(0.05, 0.1, 0.05, 0, y - 0.1, 0, toon(C.brass1), { cast: false });
  brass.cyl(0.07, 0.12, 0.5, 0, -1.22, 0, toon(C.brass2), 8);
  brass.sphere(0.15, 0, -1.24, 0, toon(C.brass3), { squash: [1, 0.8, 1] });
  brass.add(new THREE.TorusGeometry(0.62, 0.035, 5, 20), 0, -1.06, 0, toon(C.brass2), { rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    rod(brass, [x * 0.08, -1.12, z * 0.08], [x * 0.62, -1.05, z * 0.62], 0.025, toon(C.brass1), 4);
    brass.cyl(0.04, 0.04, 0.15, x * 0.62, -1.02, z * 0.62, toon(C.grey6), 6, { cast: false });
    brass.box(0.055, 0.09, 0.055, x * 0.62, -0.87, z * 0.62, glow(C.light, 1.8), { cast: false });
    candles.push(new THREE.Vector3(x * 0.62, -0.82, z * 0.62));
    glass.box(0.05, 0.15, 0.05, x * 0.62, -1.26, z * 0.62, glow(i % 2 ? C.skin1 : C.blue5, 0.7), { cast: false });
    glass.box(0.05, 0.12, 0.05, x * 0.34, -1.33, z * 0.34, glow(i % 2 ? C.blue5 : C.skin1, 0.6), { cast: false });
  }
  glass.box(0.08, 0.14, 0.08, 0, -1.5, 0, glow(C.light, 0.7), { cast: false });
  return { brass: brass.build(), glass: glass.build(), candles };
}

/** The Verne case: thirty-one languages, then a gap with a brass plate. */
export function verneCase(k: Kit, w: number) {
  floorCase(k, w, 8, 4.1);
  const gap = (4.1 - 1.15) / 4;
  for (const i of [1, 2]) {
    const y = 1.0 + i * gap;
    const full = w - 0.32;
    const bw = i === 2 ? full - 0.42 : full;
    k.box(full, gap - 0.14, 0.02, 0, y, 0.19, toon(C.ink1), { cast: false });
    k.panel(bw, gap - 0.14, (bw - full) / 2, y + (gap - 0.14) / 2, 0.24, tex(X.verneRow(bw, gap - 0.14, i)));
  }
  k.box(0.36, 0.14, 0.05, w / 2 - 0.36, 1.0 + 2 * gap - 0.08, 0.42, toon(C.brass3, { emissive: C.brass0 }));
}

/** The rolling ladder on its brass rail; the case's face is 2u behind the origin's z. */
export function rollingLadder(k: Kit) {
  const m = V.wood.light();
  const h = 3.95;
  const run = 1.05;
  const len = Math.hypot(h, run);
  const tilt = -Math.atan2(run, h);
  for (const x of [-0.45, 0.45])
    k.add(new THREE.BoxGeometry(0.12, len, 0.12), x, h / 2, -run / 2, m, { rot: [tilt, 0, 0] });
  for (let i = 1; i < 10; i++) k.box(0.95, 0.08, 0.2, 0, (i / 10) * h, (-run * i) / 10, m);
  // the forgotten bookmark on the top step
  k.box(0.14, 0.02, 0.3, 0.2, 0.9 * h + 0.09, -run * 0.9 + 0.08, toon(C.grey6), { cast: false });
  for (const x of [-0.45, 0.45]) k.cyl(0.11, 0.11, 0.1, x, 0.02, 0, toon(C.brass1), 8, { rot: [0, 0, Math.PI / 2] });
  k.collide(0, -0.6, 1.2, 1.3);
}

/** The partners' desk under its green lamp. Returns nothing; spots are named here. */
export function desk(k: Kit) {
  const top = 1.5;
  const m = V.wood.dark();
  k.box(3.0, 0.14, 1.45, 0, top - 0.14, 0, m, { worldUV: G });
  k.box(2.4, 0.02, 1.0, 0, top, 0.02, toon(C.green2), { cast: false });
  for (const s of [-1, 1]) {
    k.box(0.78, top - 0.14, 1.25, s * 1.05, 0, 0, V.wood.mid(), { worldUV: G });
    for (let i = 0; i < 3; i++) {
      k.box(0.6, 0.3, 0.05, s * 1.05, 0.14 + i * 0.38, 0.64, m);
      k.box(0.18, 0.05, 0.05, s * 1.05, 0.27 + i * 0.38, 0.68, toon(C.brass2));
    }
  }
  k.collide(0, 0, 3.0, 1.45);
  k.push(-0.95, top, -0.1, 0.25);
  const bulb = P.bankerLamp(k);
  k.light({
    kind: "point",
    pos: [bulb.x, bulb.y + 0.1, bulb.z + 0.15],
    color: "#ffd59a",
    intensity: 11,
    distance: 10,
    decay: 1.6,
    shadow: true,
    flicker: "bulb",
  });
  k.pop();
  k.decal(0.55, 0.7, 0.0, top + 0.022, 0.1, tex(paperTexture(5)), { rot: [0, 0, 0.1] });
  k.decal(0.55, 0.7, 0.45, top + 0.024, 0.0, tex(paperTexture(6)), { rot: [0, 0, -0.14] });
  // the letter box, inkwell, pen, loupe
  k.box(0.62, 0.24, 0.44, 1.05, top, -0.25, V.wood.light());
  for (let i = 0; i < 4; i++) k.box(0.5, 0.2, 0.02, 1.05, top + 0.14, -0.4 + i * 0.1, toon(i % 2 ? C.grey5 : C.wood7));
  k.cyl(0.08, 0.1, 0.12, 0.7, top, 0.4, toon(C.ink2), 8);
  k.box(0.5, 0.03, 0.03, 0.25, top + 0.04, 0.5, toon(C.ink3), { rot: [0, 0.4, 0] });
  k.add(new THREE.TorusGeometry(0.13, 0.025, 4, 12), -0.4, top + 0.04, 0.5, toon(C.brass2), {
    rot: [Math.PI / 2, 0, 0],
  });
  k.spot("desk", 1.05, 2.0, 0.2, { reach: 2.8 });
}

/** The reading stand with the open volume, its pages toward the camera. */
export function readingStand(k: Kit) {
  k.cyl(0.4, 0.48, 0.1, 0, 0, 0, V.wood.dark(), 8);
  k.cyl(0.1, 0.13, 1.45, 0, 0.1, 0, V.wood.mid(), 8);
  k.box(1.25, 0.1, 0.85, 0, 1.55, 0, V.wood.dark(), { rot: [0.35, 0, 0] });
  for (const s of [-1, 1]) k.box(0.52, 0.09, 0.64, s * 0.27, 1.67, 0.02, toon(C.grey5), { rot: [0.35, 0, s * 0.05] });
  k.box(0.03, 0.1, 0.62, 0, 1.7, 0.03, toon(C.red3), { rot: [0.35, 0, 0] });
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      k.box(0.36, 0.01, 0.02, s * 0.27, 1.86 - i * 0.045, -0.18 + i * 0.12, toon(C.grey2), {
        rot: [0.35, 0, 0],
        cast: false,
      });
  k.collide(0, 0, 1.2, 0.9);
  k.spot("lectern", 0, 2.3, 0, { reach: 2.7 });
}

/** Five first editions on red velvet under glass, and the place of the sixth. */
export function vitrine(k: Kit) {
  const m = V.wood.dark();
  for (const sx of [-1.25, 1.25]) for (const sz of [-0.42, 0.42]) k.box(0.12, 1.05, 0.12, sx, 0, sz, m);
  k.box(2.75, 0.12, 1.05, 0, 1.05, 0, m, { worldUV: G });
  k.box(2.55, 0.04, 0.88, 0, 1.17, 0, toon(C.red2), { cast: false });
  for (const [i, c] of [C.red3, C.green3, C.blue2, C.brass1, C.wood5].entries()) {
    const x = -1.05 + i * 0.42;
    k.box(0.31, 0.07, 0.46, x, 1.21, -0.05, toon(c), { rot: [0, (i % 2 ? 1 : -1) * 0.1, 0] });
    k.box(0.17, 0.01, 0.12, x, 1.29, -0.1, toon(C.brass3), { cast: false });
    k.box(0.16, 0.01, 0.09, x, 1.22, 0.32, toon(C.grey6), { cast: false });
  }
  // the empty one: a paler patch where nothing has faded the cloth, and its card
  k.box(0.34, 0.012, 0.48, 1.05, 1.205, -0.05, toon(C.red3), { cast: false });
  k.box(0.16, 0.01, 0.09, 1.05, 1.22, 0.32, toon(C.grey6), { cast: false });
  for (const sx of [-1.3, 1.3]) {
    for (const sz of [-0.47, 0.47]) k.box(0.05, 0.3, 0.05, sx, 1.17, sz, toon(C.brass2));
    k.box(0.05, 0.04, 0.94, sx, 1.46, 0, toon(C.brass2));
  }
  for (const sz of [-0.47, 0.47]) k.box(2.64, 0.04, 0.05, 0, 1.46, sz, toon(C.brass2));
  k.collide(0, 0, 2.75, 1.05);
  k.spot("vitrine", 0, 1.9, 0, { reach: 2.6 });
}

/** A low cabinet for atlases, with one lying open on it. */
export function atlasCabinet(k: Kit, w: number) {
  const m = V.wood.mid();
  k.box(w, 1.05, 0.95, 0, 0, 0, m, { worldUV: G });
  k.box(w + 0.12, 0.09, 1.05, 0, 1.05, 0, V.wood.dark(), { worldUV: G });
  for (let i = 0; i < 4; i++) {
    k.box(w - 0.24, 0.17, 0.04, 0, 0.12 + i * 0.23, 0.48, V.wood.dark(), { worldUV: G });
    for (const x of [-w / 4, w / 4]) k.box(0.18, 0.05, 0.05, x, 0.18 + i * 0.23, 0.51, toon(C.brass2));
  }
  for (const s of [-1, 1]) k.box(0.55, 0.05, 0.7, -0.2 + s * 0.28, 1.14, 0, toon(s < 0 ? C.blue5 : C.grey5));
  k.box(0.3, 0.012, 0.36, -0.45, 1.19, 0.02, toon(C.wood6), { rot: [0, 0.3, 0], cast: false });
  k.box(0.34, 0.012, 0.22, 0.1, 1.19, -0.08, toon(C.green5), { cast: false });
  for (let i = 0; i < 3; i++)
    k.box(0.62 - i * 0.06, 0.11, 0.46, w / 2 - 0.4, 1.14 + i * 0.11, 0, toon([C.red2, C.green2, C.wood4][i]), {
      rot: [0, (i - 1) * 0.16, 0],
    });
  k.collide(0, 0, w + 0.1, 1.05);
}
