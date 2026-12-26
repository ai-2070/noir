/**
 * Primitive builders for the Istanbul set. `propOr` places a Blender prop when
 * it has been modelled and a hand-built stand-in until then, so the set never
 * shows a grey box.
 */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { propMeshes, type PropId } from "../engine/models";
import { C } from "../engine/palette";
import { booksTexture, capTexture, grainTexture, rng } from "../engine/textures";
import * as T from "./bazaar-textures";
import { extra, type Extra } from "./court-people";
import { pigeon } from "./square-parts";

export function propOr(
  k: Kit,
  id: PropId,
  x: number,
  y: number,
  z: number,
  rotY: number,
  stand: () => void,
  opts: { collide?: boolean; scale?: number } = {},
) {
  if (propMeshes(id)) {
    k.prop(id, x, y, z, rotY, opts);
    return;
  }
  k.push(x, y, z, rotY);
  stand();
  k.pop();
}

export const wood = (tone: "dark" | "mid" | "light") => toon("#ffffff", { map: grainTexture(tone) });
const G: [number, number] = [1.5, 1.5];

/** A tulip tea glass on a saucer. */
export function teaGlass(k: Kit, x: number, y: number, z: number) {
  propOr(k, "teaGlass", x, y + 0.02, z, 0, () => {
    k.cyl(0.07, 0.04, 0.07, 0, 0, 0, toon(C.red4, { emissive: C.red1 }), 6);
    k.cyl(0.045, 0.045, 0.05, 0, 0.07, 0, toon(C.red3, { emissive: C.red1 }), 6);
    k.cyl(0.075, 0.045, 0.06, 0, 0.12, 0, toon(C.blue4), 6);
  });
  k.cyl(0.13, 0.11, 0.025, x, y, z, toon(C.grey6), 8);
}

/** The two stacked pots of Turkish tea on a small burner. */
export function caydanlik(k: Kit, x: number, y: number, z: number) {
  k.box(0.55, 0.1, 0.55, x, y, z, toon(C.ink3));
  k.box(0.3, 0.02, 0.3, x, y + 0.1, z, glow(C.red5, 1.6), { cast: false });
  k.cyl(0.22, 0.27, 0.36, x, y + 0.12, z, toon(C.grey4), 10);
  k.cyl(0.24, 0.24, 0.04, x, y + 0.48, z, toon(C.grey5), 10);
  k.cyl(0.14, 0.18, 0.26, x, y + 0.52, z, toon(C.grey4), 10);
  k.cyl(0.08, 0.14, 0.07, x, y + 0.78, z, toon(C.grey5), 8);
  k.sphere(0.045, x, y + 0.88, z, toon(C.ink2));
  k.box(0.26, 0.05, 0.07, x + 0.28, y + 0.36, z, toon(C.grey4), { rot: [0, 0, 0.6] });
  k.box(0.07, 0.26, 0.07, x - 0.3, y + 0.24, z, toon(C.ink2));
}

/** A round brass tray table with a tea set on it. */
export function teaTable(k: Kit, x: number, z: number, glasses = 2) {
  k.cyl(0.55, 0.55, 0.06, x, 0.9, z, toon(C.brass2), 14);
  k.cyl(0.58, 0.58, 0.04, x, 0.9, z, toon(C.brass1), 14);
  for (const a of [0.4, 2.5, 4.6]) {
    k.box(0.08, 0.95, 0.08, x + Math.sin(a) * 0.3, 0, z + Math.cos(a) * 0.3, wood("dark"), { rot: [0, a, 0] });
  }
  for (let i = 0; i < glasses; i++) teaGlass(k, x - 0.2 + i * 0.4, 0.96, z + (i % 2) * 0.18);
  k.box(0.2, 0.08, 0.14, x + 0.05, 0.96, z - 0.25, toon(C.grey6));
  k.collide(x, z, 1, 1);
}

/** Low upholstered stool, seat about 1.0 high (actors sit on it). */
export function stool(k: Kit, x: number, z: number, cover: string = C.red3) {
  k.box(0.85, 0.22, 0.85, x, 0.72, z, toon(cover));
  k.box(0.9, 0.08, 0.9, x, 0.66, z, wood("dark"));
  for (const sx of [-0.33, 0.33])
    for (const sz of [-0.33, 0.33]) k.box(0.1, 0.68, 0.1, x + sx, 0, z + sz, wood("dark"));
  k.box(0.4, 0.03, 0.4, x, 0.94, z, toon(C.brass2), { rot: [0, 0.78, 0] });
}

/** A rolled carpet standing against something. */
export function rugRoll(k: Kit, x: number, z: number, color: string, h = 2, lean = 0.08) {
  propOr(k, "rugRoll", x, 0, z, 0, () => {
    k.cyl(0.2, 0.22, h, 0, 0, 0, toon(color), 8, { rot: [0, 0, lean] });
    for (const f of [0.22, 0.75])
      k.cyl(0.225, 0.225, 0.07, -lean * h * (f - 0.5), h * f, 0, toon(C.brass2), 8, { rot: [0, 0, lean] });
    k.cyl(0.1, 0.1, 0.03, -lean * h * 0.5, h - 0.01, 0, toon(C.ink2), 8);
  });
}

export function crate(k: Kit, x: number, z: number, y = 0, rotY = 0.2) {
  propOr(k, "crate", x, y, z, rotY, () => {
    k.box(1, 0.8, 1, 0, 0, 0, wood("light"), { worldUV: G });
    for (const h of [0.08, 0.66]) k.box(1.04, 0.1, 1.04, 0, h, 0, wood("mid"), { worldUV: G });
    k.box(0.08, 0.8, 1.02, 0, 0, 0, wood("mid"), { worldUV: G });
  });
}

/** A leaning pile of books, each its own colour. */
export function bookPile(k: Kit, x: number, y: number, z: number, n: number, seed: number) {
  const r = rng(seed);
  const inks = [C.red2, C.red3, C.green2, C.green3, C.blue1, C.wood4, C.wood5, C.ink5, C.brass0];
  let h = y;
  for (let i = 0; i < n; i++) {
    const w = 0.42 + r() * 0.24;
    const t = 0.09 + r() * 0.07;
    const c = inks[Math.floor(r() * inks.length)];
    const rot = (r() - 0.5) * 0.7;
    k.box(w, t, w * 0.72, x + (r() - 0.5) * 0.08, h, z, toon(c), { rot: [0, rot, 0] });
    k.box(w - 0.08, t - 0.04, 0.02, x, h + 0.02, z + w * 0.36, toon(C.grey5), { rot: [0, rot, 0], cast: false });
    h += t;
  }
}

/** A row of upright spines in a shallow box facing +Z. */
export function bookRow(k: Kit, x: number, y: number, z: number, w: number, h: number, seed: number) {
  k.box(w, h, 0.3, x, y, z - 0.02, toon(C.ink3));
  k.panel(w, h, x, y + h / 2, z + 0.14, toon("#ffffff", { map: booksTexture(w, h, seed) }));
}

/** Floor-to-shoulder bookshelves against a wall, facing +Z. */
export function stallShelves(k: Kit, x: number, z: number, w: number, h: number, seed: number) {
  const m = wood("dark");
  k.box(w, h, 0.12, x, 0, z - 0.24, toon(C.wood1));
  for (const sx of [-w / 2, w / 2]) k.box(0.14, h, 0.6, x + sx, 0, z, m, { worldUV: G });
  const gap = 0.82;
  for (let y = 0.2, i = 0; y + 0.7 < h; y += gap, i++) {
    k.box(w, 0.08, 0.6, x, y - 0.08, z, m, { worldUV: G });
    bookRow(k, x, y, z + 0.05, w - 0.24, 0.62, seed + i);
    if (i % 2 === 0) bookPile(k, x + w / 2 - 0.5, y + 0.62, z + 0.1, 2, seed + i * 3);
  }
  k.box(w + 0.16, 0.14, 0.7, x, h, z, m, { worldUV: G });
  k.collide(x, z, w, 0.6);
}

/**
 * A mosaic lantern hanging by a chain from the origin of its own group, so the
 * caller can swing it. Returns the drop to the middle of the glass.
 */
export function lantern(k: Kit, hue: "teal" | "amber" | "red" | "blue", drop: number, size = 1) {
  const brass = toon(C.brass2);
  const rib = toon(C.brass0);
  const map = T.mosaicTexture(hue);
  const glass = lanternGlass.get(hue) ?? new THREE.MeshBasicMaterial({ map, toneMapped: false });
  glass.color.setScalar(0.82);
  lanternGlass.set(hue, glass);
  // chain links, turned against each other so they read as a chain and not a ray
  for (let y = 0, i = 0; y < drop; y += 0.14, i++)
    k.box(i % 2 ? 0.1 : 0.05, 0.11, 0.05, 0, -y - 0.11, 0, i % 2 ? toon(C.brass1) : rib, { cast: false });
  const y = -drop;
  k.cyl(0.04 * size, 0.24 * size, 0.24 * size, 0, y - 0.24 * size, 0, brass, 8, { cast: false });
  k.cyl(0.26 * size, 0.26 * size, 0.07, 0, y - 0.3 * size, 0, rib, 8, { cast: false });
  k.cyl(0.2 * size, 0.28 * size, 0.18 * size, 0, y - 0.46 * size, 0, glass, 8, { cast: false });
  k.cyl(0.28 * size, 0.13 * size, 0.3 * size, 0, y - 0.76 * size, 0, glass, 8, { cast: false });
  k.cyl(0.31 * size, 0.31 * size, 0.07, 0, y - 0.49 * size, 0, rib, 8, { cast: false });
  for (const a of [-0.8, 0, 0.8])
    k.box(0.05, 0.5 * size, 0.04, Math.sin(a) * 0.25 * size, y - 0.74 * size, Math.cos(a) * 0.25 * size, rib, {
      cast: false,
    });
  k.cyl(0.15 * size, 0.04 * size, 0.14 * size, 0, y - 0.9 * size, 0, brass, 8, { cast: false });
  k.box(0.04, 0.2 * size, 0.04, 0, y - 1.08 * size, 0, toon(C.red4), { cast: false });
  return drop + 0.5 * size;
}
const lanternGlass = new Map<string, THREE.MeshBasicMaterial>();

// ---------------------------------------------------------------------------
// The vault, cut open
// ---------------------------------------------------------------------------

const WHITE = "#ffffff";
const flat = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });

export interface Rib {
  /** Half the span. */
  r: number;
  /** Height the arch springs from, and how far it climbs. */
  spring: number;
  rise: number;
  /** Width of the painted face, and thickness of the arch. */
  band?: number;
  depth?: number;
  /** Part of the half circle that still stands, in radians from the left foot. */
  from?: number;
  to?: number;
}

/**
 * One transverse arch of the bazaar's vault in section: a painted face toward the
 * camera and the dark cut of the set along its back. Rib by rib the eye puts the
 * barrel vault together again. Origin on the floor, midway between its feet.
 */
export function vaultRib(k: Kit, x: number, z: number, o: Rib) {
  const { r, spring, rise, band = 0.62, depth = 0.5, from = 0, to = Math.PI } = o;
  const n = Math.max(3, Math.round(((to - from) / Math.PI) * 28));
  const at = (a: number, out: number): [number, number] => [
    x - Math.cos(a) * (r + out),
    spring + Math.sin(a) * (rise + out),
  ];
  const quads = (rows: [number, number, number][][], uvs: [number, number][][]) => {
    const pos: number[] = [];
    const uv: number[] = [];
    for (const [q, corners] of rows.entries())
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...corners[i]!);
        uv.push(...uvs[q]![i]!);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  const face: [number, number, number][][] = [];
  const back: [number, number, number][][] = [];
  const under: [number, number, number][][] = [];
  const faceUV: [number, number][][] = [];
  const capUV: [number, number][][] = [];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const a0 = from + ((to - from) * i) / n;
    const a1 = from + ((to - from) * (i + 1)) / n;
    const [ix0, iy0] = at(a0, 0);
    const [ix1, iy1] = at(a1, 0);
    const [ox0, oy0] = at(a0, band);
    const [ox1, oy1] = at(a1, band);
    const step = Math.hypot(ox1 - ox0, oy1 - oy0);
    const f = z + depth / 2;
    const b = z - depth / 2;
    face.push([
      [ix0, iy0, f],
      [ix1, iy1, f],
      [ox1, oy1, f],
      [ox0, oy0, f],
    ]);
    faceUV.push([
      [run, 0],
      [run + step, 0],
      [run + step, 1],
      [run, 1],
    ]);
    back.push([
      [ox0, oy0, f],
      [ox1, oy1, f],
      [ox1, oy1, b],
      [ox0, oy0, b],
    ]);
    under.push([
      [ix1, iy1, f],
      [ix0, iy0, f],
      [ix0, iy0, b],
      [ix1, iy1, b],
    ]);
    capUV.push([
      [run, 0],
      [run + step, 0],
      [run + step, depth],
      [run, depth],
    ]);
    run += step;
  }
  k.add(quads(face, faceUV), 0, 0, 0, flat(T.archBandTexture(), C.ink3), { cast: false });
  k.add(quads(back, capUV), 0, 0, 0, flat(capTexture()), { cast: false });
  k.add(quads(under, capUV), 0, 0, 0, toon(C.blue0), { cast: false });
  // where the crown has been cut away, the section shows
  for (const [a, cut] of [
    [from, from > 0.05],
    [to, to < Math.PI - 0.05],
  ] as const) {
    if (!cut) continue;
    const [mx, my] = at(a, band / 2);
    k.add(new THREE.BoxGeometry(band + 0.04, 0.08, depth + 0.04), mx, my, z, flat(capTexture()), {
      rot: [0, 0, Math.PI - a],
      cast: false,
    });
  }
}

/** The painted end wall of the vault, half an ellipse standing on `y`. */
export function lunette(k: Kit, x: number, y: number, z: number, w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.absellipse(0, 0, w / 2, h, 0, Math.PI, false, 0);
  const g = new THREE.ShapeGeometry(s, 24);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h);
  k.add(g, x, y, z, flat(T.lunetteTexture(w, h), C.ink3), { cast: false });
}

/** An arched opening with a picture in it, its head half as high as it is wide. */
export function archPanel(k: Kit, x: number, y: number, z: number, w: number, h: number, mat: THREE.Material) {
  const s = new THREE.Shape();
  const spring = h - w * 0.42;
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, spring);
  s.absellipse(0, spring, w / 2, h - spring, 0, Math.PI, false, 0);
  s.lineTo(-w / 2, 0);
  const g = new THREE.ShapeGeometry(s, 16);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h);
  k.add(g, x, y, z, mat, { cast: false });
}

/** Stones round an arched head, from springing to springing. */
export function voussoirs(k: Kit, x: number, spring: number, z: number, r: number, rise: number, a: string, b: string) {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const t = Math.PI * ((i + 0.5) / n);
    const len = (Math.PI * (r + rise)) / 2 / n + 0.05;
    k.add(
      new THREE.BoxGeometry(len, 0.36, 0.24),
      x - Math.cos(t) * (r + 0.16),
      spring + Math.sin(t) * (rise + 0.16),
      z,
      toon(i % 2 ? a : b),
      { rot: [0, 0, Math.PI / 2 - t] },
    );
  }
}

/** The white half-column with its moulded capital that stands between two shops. */
export function colonnette(k: Kit, x: number, z: number, h = 2.9) {
  const white = toon(C.grey5);
  k.box(0.52, 0.22, 0.42, x, 0, z, toon(C.grey3));
  k.cyl(0.17, 0.19, h - 0.5, x, 0.22, z, white, 8);
  k.cyl(0.23, 0.17, 0.12, x, h - 0.38, z, toon(C.grey4), 8);
  k.box(0.52, 0.14, 0.44, x, h - 0.26, z, toon(C.grey6));
  k.box(0.62, 0.12, 0.52, x, h - 0.12, z, white);
}

/** Daylight falling from a skylight `a` to the floor at `b`, `w` wide. Goes in a kit of its own. */
export function shaft(k: Kit, a: [number, number, number], b: [number, number, number], w: number) {
  const g = new THREE.BufferGeometry();
  const [ax, ay, az] = a;
  const [bx, by, bz] = b;
  // spread across the beam, in the plane that faces the lens
  const dx = bx - ax;
  const dy = (by - ay) * 0.56 - (bz - az) * 0.83;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const nz = -(dx / len) * 1.2;
  const p = (x: number, y: number, z: number, s: number) => [x + nx * s, y, z + nz * s];
  const quad = [p(ax, ay, az, -w * 0.35), p(ax, ay, az, w * 0.35), p(bx, by, bz, w * 0.6), p(bx, by, bz, -w * 0.6)];
  const uvs = [
    [0, 1],
    [1, 1],
    [1, 0],
    [0, 0],
  ];
  const order = [0, 1, 2, 0, 2, 3];
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      order.flatMap((i) => quad[i]!),
      3,
    ),
  );
  g.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(
      order.flatMap((i) => uvs[i]!),
      2,
    ),
  );
  g.computeVertexNormals();
  k.add(g, 0, 0, 0, shaftMaterial(), { cast: false });
}
/** How bright the shafts stand just now, 1 being a clear sky. */
export function breatheShafts(level: number) {
  shaftMaterial().color.set(0.36, 0.39, 0.42).multiplyScalar(level);
}
let beam: THREE.MeshBasicMaterial | undefined;
function shaftMaterial() {
  beam ??= new THREE.MeshBasicMaterial({
    map: T.shaftTexture(),
    color: new THREE.Color(0.36, 0.39, 0.42),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  return beam;
}

// ---------------------------------------------------------------------------
// The streets' own furniture
// ---------------------------------------------------------------------------

/**
 * The fountain of the carpet sellers' street: a square marble pillar with carved
 * edges, a brass tap on every side, a lead cap, and a kerb round the wet stones.
 */
export function pillarFountain(k: Kit) {
  const marble = toon(C.grey5);
  const pale = toon(C.grey6);
  const shade = toon(C.grey4);
  for (const s of [-1, 1]) {
    k.box(2.3, 0.2, 0.3, 0, 0, s * 1.0, shade);
    k.box(0.3, 0.2, 1.7, s * 1.0, 0, 0, shade);
  }
  k.decal(1.7, 1.7, 0, 0.02, 0, toon(C.blue1));
  k.decal(1.1, 0.12, 0.1, 0.03, 0.72, glow(C.blue4, 0.8));
  k.box(1.24, 0.4, 1.24, 0, 0, 0, shade);
  k.box(1.0, 2.5, 1.0, 0, 0.4, 0, marble);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.14, 2.3, 0.14, sx * 0.49, 0.45, sz * 0.49, pale);
  // the sunk panel, with a beaded edge
  k.box(0.6, 1.85, 0.02, 0, 0.62, 0.5, shade);
  k.box(0.48, 1.72, 0.03, 0, 0.68, 0.505, marble);
  for (let y = 0.6; y < 2.6; y += 0.22)
    for (const s of [-1, 1]) k.box(0.06, 0.08, 0.05, s * 0.34, y, 0.5, toon(C.grey3), { cast: false });
  k.box(0.08, 0.08, 0.2, 0, 1.0, 0.58, toon(C.brass2));
  k.box(0.18, 0.05, 0.06, 0, 1.1, 0.6, toon(C.brass3));
  k.box(0.04, 0.72, 0.04, 0, 0.26, 0.68, glow(C.blue5, 0.9), { cast: false });
  k.box(1.3, 0.16, 1.3, 0, 2.9, 0, shade);
  k.box(1.46, 0.12, 1.46, 0, 3.06, 0, pale);
  // lead cap, swept up to a finial
  k.cyl(0.36, 0.98, 0.42, 0, 3.18, 0, toon(C.grey1), 4, { rot: [0, Math.PI / 4, 0] });
  k.cyl(0.08, 0.36, 0.5, 0, 3.56, 0, toon(C.grey2), 8);
  k.cyl(0.03, 0.05, 0.26, 0, 4.0, 0, toon(C.brass2), 5);
  k.sphere(0.08, 0, 4.28, 0, toon(C.brass3));
  k.collide(0, 0, 2.3, 2.3);
}

/** A jeweller's lit case on the stone sill, its length running along Z; `side` is the street's side. */
export function goldCase(k: Kit, x: number, z: number, len: number, side: 1 | -1, seed: number) {
  k.box(0.78, 0.5, len, x, 0.16, z, wood("dark"), { worldUV: G });
  k.box(0.74, 0.62, len - 0.06, x, 0.66, z, toon(C.wood2, { emissive: C.wood1 }));
  const n = Math.max(1, Math.round(len / 3));
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshBasicMaterial({ map: T.goldTexture(seed + i) });
    m.color.setScalar(1.35);
    k.decal(0.7, len / n - 0.06, x, 1.3, z - len / 2 + ((i + 0.5) * len) / n, m);
  }
  // the bright front pane, and the brass edge that catches the lamp
  k.box(0.03, 0.44, len - 0.1, x + side * 0.38, 0.76, z, glow(C.skin1, 0.9), { cast: false });
  k.box(0.06, 0.05, len, x + side * 0.38, 1.28, z, toon(C.brass3));
  k.box(0.06, 0.05, len, x - side * 0.38, 1.28, z, toon(C.brass1));
  k.collide(x, z, 0.9, len);
}

/** A stack of folded carpets, fold toward the street. */
export function rugStack(k: Kit, x: number, z: number, n: number, seed: number, w = 1.5, d = 1.0) {
  const r = rng(seed);
  const inks = [C.red2, C.red3, C.blue1, C.green3, C.red4, C.wood4, C.dusk0, C.brass1];
  for (let i = 0; i < n; i++) {
    const c = inks[Math.floor(r() * inks.length)]!;
    const rot: [number, number, number] = [0, (r() - 0.5) * 0.09, 0];
    k.box(w, 0.15, d, x, i * 0.15, z, toon(c), { rot });
    k.box(w - 0.2, 0.05, 0.02, x, i * 0.15 + 0.05, z + d / 2 + 0.005, toon(i % 2 ? C.brass2 : C.grey5), {
      cast: false,
    });
  }
  const top = n * 0.15 + 0.011;
  k.decal(w - 0.1, d - 0.1, x, top, z, flat(T.kilimTexture(w, d, seed % 2 ? "red" : "teal")));
}

/** Handbags and satchels set out on a step, handles up. */
export function bags(k: Kit, x: number, y: number, z: number, w: number, seed: number) {
  const r = rng(seed);
  const inks = [C.wood4, C.wood2, C.wood6, C.red3, C.ink4, C.wood5, C.green2, C.brass1];
  for (let u = -w / 2 + 0.25; u < w / 2 - 0.1; u += 0.5) {
    const c = inks[Math.floor(r() * inks.length)]!;
    const h = 0.3 + r() * 0.16;
    const turn = (r() - 0.5) * 0.4;
    k.box(0.44, h, 0.24, x + u, y, z, toon(c), { rot: [0, turn, 0] });
    k.box(0.4, 0.05, 0.27, x + u, y + h * 0.55, z, toon(C.brass2), { rot: [0, turn, 0], cast: false });
    k.add(new THREE.TorusGeometry(0.13, 0.03, 4, 8, Math.PI), x + u, y + h, z, toon(c), { cast: false });
  }
}

/** Beaten copper and brass: trays leaning, ewers, a narghile. */
export function brassware(k: Kit, x: number, y: number, z: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < 3; i++) {
    const rad = 0.3 + r() * 0.1;
    k.cyl(rad, rad, 0.05, x - 0.9 + i * 0.75, y + 0.2, z + 0.32, toon([C.brass2, C.wood7, C.brass3][i]!), 12, {
      rot: [0.95, 0, 0],
    });
    k.cyl(rad * 0.5, rad * 0.5, 0.06, x - 0.9 + i * 0.75, y + 0.21, z + 0.34, toon(C.brass1), 10, {
      rot: [0.95, 0, 0],
    });
  }
  for (let i = 0; i < 4; i++) {
    const c = toon([C.wood7, C.brass2, C.wood6, C.brass3][i]!);
    const px = x - 1.0 + i * 0.6;
    const s = 0.8 + r() * 0.4;
    k.cyl(0.1 * s, 0.17 * s, 0.2 * s, px, y, z - 0.25, c, 8);
    k.cyl(0.07 * s, 0.1 * s, 0.24 * s, px, y + 0.2 * s, z - 0.25, c, 8);
    k.cyl(0.02, 0.1 * s, 0.1, px, y + 0.44 * s, z - 0.25, toon(C.brass1), 8);
    k.box(0.22 * s, 0.04, 0.04, px + 0.16 * s, y + 0.3 * s, z - 0.25, c, { rot: [0, 0, 0.6], cast: false });
  }
}

/** Glass lamps hung close as grapes, `n` of them along `w`, from the origin of their own group, to sway there. */
export function lampCluster(w: number, n: number, seed: number) {
  const k = new Kit();
  const [x, y, z] = [0, 0, 0];
  const r = rng(seed);
  const hues = [C.red5, C.brass3, C.neonTeal, C.green5, C.wood7, C.blue3, C.red4];
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + (w * (i + 0.5)) / n;
    const drop = 0.25 + ((i * 7) % 5) * 0.26 + r() * 0.12;
    const s = 0.2 + r() * 0.1;
    const c = hues[Math.floor(r() * hues.length)]!;
    const pz = z + (r() - 0.5) * 0.5;
    k.box(0.03, drop, 0.03, px, y - drop, pz, toon(C.brass0), { cast: false });
    k.cyl(0.05, s * 0.8, 0.09, px, y - drop - 0.06, pz, toon(C.brass2), 7, { cast: false });
    k.sphere(s, px, y - drop - s - 0.02, pz, glow(c, 0.95), { cast: false });
    k.cyl(s * 1.02, s * 1.02, 0.04, px, y - drop - s - 0.03, pz, toon(C.brass0), 8, { cast: false });
    k.sphere(0.04, px, y - drop - s * 2 - 0.04, pz, toon(C.brass2), { cast: false });
  }
  return k.build();
}

// ---------------------------------------------------------------------------
// The booksellers' court
// ---------------------------------------------------------------------------

/** Two rising steps of books laid face up before a shop, facing +Z. */
export function coverTable(k: Kit, x: number, z: number, w: number, seed: number) {
  k.box(w, 0.72, 0.62, x, 0, z + 0.36, wood("dark"), { worldUV: G });
  k.box(w, 1.05, 0.6, x, 0, z - 0.24, wood("dark"), { worldUV: G });
  for (const [y, dz, tilt] of [
    [0.82, 0.36, -0.95],
    [1.17, -0.24, -0.95],
  ] as const) {
    const m = flat(T.coversTexture(w, 0.75, seed + (y > 1 ? 40 : 0)), C.ink2);
    k.add(new THREE.PlaneGeometry(w - 0.06, 0.75), x, y, z + dz, m, { rot: [tilt, 0, 0], cast: false });
  }
  for (const dz of [0.68, 0.06]) k.box(w, 0.1, 0.05, x, dz > 0.5 ? 0.66 : 0.99, z + dz, toon(C.wood5));
  k.collide(x, z + 0.06, w, 1.25);
}

/** A flat table of books, for looking down on. */
export function flatTable(k: Kit, w: number, d: number, seed: number, cloth: string = C.red2) {
  k.box(w, 0.08, d, 0, 0.86, 0, wood("mid"), { worldUV: G });
  k.box(w + 0.04, 0.4, 0.04, 0, 0.48, d / 2, toon(cloth));
  for (const s of [-1, 1]) k.box(0.1, 0.86, d - 0.1, s * (w / 2 - 0.1), 0, 0, wood("dark"));
  k.decal(w - 0.08, d - 0.08, 0, 0.95, 0, flat(T.coversTexture(w, d, seed), C.ink2));
  const r = rng(seed);
  for (let i = 0; i < Math.floor(w / 0.9); i++)
    bookPile(k, -w / 2 + 0.5 + i * 0.95, 0.95, (r() - 0.5) * (d - 0.7), 1 + Math.floor(r() * 4), seed * 3 + i);
  k.collide(0, 0, w, d);
}

/** A raised bed with ashlar sides, low enough to sit on, and bark under the trees. */
export function treeBed(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  k.box(w, 0.62, d, cx, 0, cz, flat(T.courtyardWallTexture()), { worldUV: [4, 4.6] });
  for (const s of [-1, 1]) {
    k.box(w + 0.12, 0.12, 0.42, cx, 0.62, cz + s * (d / 2 - 0.16), toon(C.grey4));
    k.box(0.42, 0.12, d + 0.1, cx + s * (w / 2 - 0.16), 0.62, cz, toon(C.grey4));
  }
  k.decal(w - 0.7, d - 0.7, cx, 0.7, cz, toon(C.wood2));
  const r = rng(Math.round(x0 * 7));
  for (let i = 0; i < 60; i++)
    k.box(
      0.12,
      0.03,
      0.07,
      x0 + 0.5 + r() * (w - 1),
      0.7,
      z0 + 0.5 + r() * (d - 1),
      toon([C.wood4, C.wood3, C.green3, C.brass1][Math.floor(r() * 4)]!),
      { rot: [0, r() * 3, 0], cast: false },
    );
  k.collide(cx, cz, w, d);
}

/** A plane: mottled trunk forking at head height, the crown kept thin so the court shows through. */
export function planeTree(k: Kit, x: number, z: number, y: number, lean: number, seed: number) {
  const bark = toon(C.grey2);
  const r = rng(seed);
  k.cyl(0.24, 0.4, 2.6, x, y, z, bark, 8, { rot: [0, 0, -lean * 0.4] });
  for (let i = 0; i < 8; i++)
    k.box(
      0.08 + r() * 0.06,
      0.1 + r() * 0.12,
      0.05,
      x - 0.18 + r() * 0.36,
      y + 0.3 + r() * 1.9,
      z + 0.32,
      toon(i % 2 ? C.grey4 : C.green1),
      {
        cast: false,
      },
    );
  const crown: [number, number, number][] = [];
  for (const [dx, dz, len] of [
    [-0.9 + lean, 0.1, 2.1],
    [0.8 + lean, -0.2, 2.2],
    [0.1 + lean, -0.7, 1.8],
  ] as const) {
    k.cyl(0.1, 0.2, len, x + dx * 0.6, y + 2.3, z + dz * 0.6, bark, 6, { rot: [dz * 0.7, 0, -dx * 0.55] });
    crown.push([x + dx * 1.5, y + 2.4 + len * 0.8, z + dz * 1.3]);
  }
  for (const [cx, cy, cz] of crown)
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 1.05;
      const lift = r();
      k.sphere(
        0.1 + r() * 0.13,
        cx + Math.cos(a) * d,
        cy + lift * 0.6 - d * 0.25,
        cz + Math.sin(a) * d * 0.7,
        toon(lift > 0.7 ? C.green5 : lift > 0.35 ? C.green4 : C.green3),
        { squash: [1.4, 0.6, 1] },
      );
    }
}

/**
 * Leaves of the crowns above the cut: they are never drawn, only their shade
 * falls on the court. Layer them NO_OUTLINE like the moon occluder.
 */
export function leafShade(x0: number, x1: number, z0: number, z1: number, y: number, n: number) {
  const k = new Kit();
  const r = rng(77);
  const none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (let i = 0; i < n; i++)
    k.box(0.3 + r() * 0.9, 0.05, 0.3 + r() * 0.8, x0 + r() * (x1 - x0), y + r(), z0 + r() * (z1 - z0), none, {
      rot: [r() - 0.5, r() * 3, r() - 0.5],
    });
  return k.build();
}

/** İbrahim Müteferrika: green bronze on a white plinth with its green plate, a pigeon at his foot. */
export function bust(k: Kit, x: number, z: number) {
  const bronze = toon(C.green3, { emissive: C.green0 });
  const lit = toon(C.green5);
  k.box(1.5, 0.3, 1.2, x, 0, z, toon(C.grey3));
  k.taper(1.2, 1.7, 0.85, [1.02, 0.75], x, 0.3, z, toon(C.grey6));
  // the plate: gilt lines of lettering nobody reads from here
  k.box(0.86, 1.3, 0.04, x, 0.48, z + 0.43, toon(C.green2), { rot: [-0.04, 0, 0] });
  for (const [y, w] of [
    [1.6, 0.4],
    [1.44, 0.62],
    [1.28, 0.7],
    [1.06, 0.5],
    [0.92, 0.6],
    [0.78, 0.44],
    [0.64, 0.56],
  ] as const)
    k.box(w, 0.06, 0.02, x, y, z + 0.47, toon(C.brass3), { cast: false });
  k.box(1.16, 0.14, 0.86, x, 2.0, z, toon(C.brass2));
  k.taper(0.6, 0.62, 0.42, [0.84, 0.46], x, 2.14, z, bronze);
  k.box(0.24, 0.2, 0.24, x, 2.7, z, bronze);
  k.sphere(0.27, x, 3.02, z + 0.02, lit, { squash: [0.9, 1.1, 1] });
  k.box(0.3, 0.24, 0.12, x, 2.76, z + 0.2, bronze);
  // the wound turban of the portrait
  k.sphere(0.35, x, 3.27, z - 0.03, bronze, { squash: [1.15, 0.62, 1.1] });
  k.cyl(0.33, 0.33, 0.06, x, 3.17, z - 0.02, lit, 10);
  k.push(x + 0.56, 0.3, z + 0.52, 0);
  pigeon(k, 2.2);
  k.pop();
  k.collide(x, z, 1.5, 1.2);
}

/** The long pale streak a lamp leaves on worn stone, drawn toward the lens. */
export function gloss(k: Kit, x: number, z: number, w: number, d: number) {
  sheen ??= shaftMaterial().clone();
  sheen.map = T.glossTexture();
  sheen.color.set(0.26, 0.25, 0.22);
  k.decal(w, d, x, 0.03, z, sheen);
}
let sheen: THREE.MeshBasicMaterial | undefined;

// ---------------------------------------------------------------------------
// The crowd
// ---------------------------------------------------------------------------

/** What tells two people with one body apart: clothes, and what they carry or wear. */
export interface Look {
  recolor?: [string, string][];
  /** A headscarf of this colour, or a flat cap. */
  scarf?: string;
  cap?: string;
  /** A carrier bag in the right hand, a rucksack, a carpet over the shoulder. */
  bag?: string;
  pack?: string;
  rug?: string;
}

/** A standing passer-by, dressed and laden. */
export function passer(k: Kit, e: Omit<Extra, "pose" | "recolor">, look: Look = {}) {
  extra(k, { ...e, pose: "stand", recolor: look.recolor });
  k.push(e.x, e.y ?? 0, e.z, e.yaw, e.scale ?? 1);
  if (look.scarf) {
    const cloth = toon(look.scarf);
    k.sphere(0.29, 0, 2.86, -0.06, cloth, { squash: [0.95, 1.06, 1] });
    k.cyl(0.18, 0.42, 0.34, 0, 2.36, -0.05, cloth, 9);
  }
  if (look.cap) {
    k.cyl(0.25, 0.28, 0.12, 0, 3.0, -0.02, toon(look.cap), 9);
    k.box(0.34, 0.05, 0.2, 0, 3.0, 0.24, toon(look.cap));
  }
  if (look.bag) {
    k.box(0.4, 0.46, 0.18, -0.62, 0.72, 0.08, toon(look.bag));
    k.box(0.2, 0.2, 0.05, -0.62, 1.16, 0.08, toon(look.bag), { cast: false });
  }
  if (look.pack) {
    k.box(0.58, 0.76, 0.28, 0, 1.6, -0.4, toon(look.pack));
    k.box(0.4, 0.3, 0.1, 0, 1.68, -0.57, toon(C.ink4), { cast: false });
  }
  if (look.rug) {
    k.cyl(0.2, 0.2, 2.1, 0.42, 1.5, -0.1, toon(look.rug), 8, { rot: [Math.PI / 2 - 0.12, 0, 0] });
    for (const z of [-0.8, 0.6])
      k.cyl(0.215, 0.215, 0.08, 0.42, 2.5, z, toon(C.brass2), 8, { rot: [Math.PI / 2 - 0.12, 0, 0] });
  }
  k.pop();
}
