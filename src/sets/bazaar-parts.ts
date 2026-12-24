/**
 * Primitive builders for the Istanbul set. `propOr` places a Blender prop when
 * it has been modelled and a hand-built stand-in until then, so the set never
 * shows a grey box.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { propMeshes, type PropId } from "../engine/models";
import { C } from "../engine/palette";
import { booksTexture, grainTexture, rng } from "../engine/textures";
import { mosaicTexture } from "./bazaar-textures";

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

/** Trestle table for the second-hand books of the court. */
export function bookStall(k: Kit, x: number, z: number, seed: number, rotY = 0) {
  k.push(x, 0, z, rotY);
  k.box(2.6, 0.1, 1.2, 0, 0.95, 0, wood("mid"), { worldUV: G });
  k.box(2.66, 0.5, 0.04, 0, 0.45, 0.6, toon(seed % 2 ? C.red2 : C.blue1));
  for (const sx of [-1.15, 1.15]) {
    k.box(0.1, 0.95, 0.9, sx, 0, 0, wood("dark"));
  }
  for (let i = 0; i < 4; i++)
    bookPile(k, -0.95 + i * 0.63, 1.05, -0.2 + (i % 2) * 0.18, 2 + ((seed + i) % 4), seed + i);
  bookRow(k, -0.45, 1.05, 0.25, 1.3, 0.42, seed + 9);
  k.collide(0, 0, 2.6, 1.2);
  k.pop();
}

/** A painted pointed arch of alternating voussoirs, flat against a wall facing +Z. */
export function arch(k: Kit, cx: number, spring: number, z: number, radius: number, depth = 0.28) {
  const n = 13;
  const red = toon(C.red3);
  const bone = toon(C.grey5);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const a = Math.PI * (1 - t);
    // slightly pointed: the crown is lifted
    const lift = Math.pow(Math.sin(a), 4) * 0.14;
    const x = cx + Math.cos(a) * radius;
    const y = spring + Math.sin(a) * radius * 0.92 + lift;
    const len = (Math.PI * radius) / n + 0.04;
    k.add(new THREE.BoxGeometry(len, 0.3, depth), x, y, z, i % 2 ? bone : red, { rot: [0, 0, a - Math.PI / 2] });
  }
}

/** A square pilaster with a moulded capital, carrying the arches. */
export function pilaster(k: Kit, x: number, z: number, h: number, w = 0.5) {
  const stone = toon(C.grey3);
  k.box(w + 0.16, 0.24, w * 0.7 + 0.1, x, 0, z, toon(C.grey1));
  k.box(w, h, w * 0.7, x, 0, z, stone);
  k.box(w + 0.18, 0.18, w * 0.7 + 0.14, x, h - 0.18, z, toon(C.grey5));
  k.box(w * 0.34, h - 0.8, 0.04, x, 0.4, z + w * 0.36, toon(C.blue1));
}

/**
 * A mosaic lantern hanging by a chain from the origin of its own group, so the
 * caller can swing it. Returns the drop to the middle of the glass.
 */
export function lantern(k: Kit, hue: "teal" | "amber" | "red" | "blue", drop: number, size = 1) {
  const brass = toon(C.brass2);
  const rib = toon(C.brass0);
  const map = mosaicTexture(hue);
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

/** An old plane tree in a stone ring: pale mottled trunk, a canopy lit from above. */
export function planeTree(k: Kit, x: number, z: number) {
  const bark = toon(C.grey3);
  const barkDk = toon(C.grey1);
  const patch = toon(C.grey5);
  k.cyl(1.0, 1.05, 0.5, x, 0, z, toon(C.grey2), 14);
  k.cyl(0.85, 0.85, 0.02, x, 0.5, z, toon(C.wood1), 14);
  k.cyl(0.28, 0.46, 2.8, x, 0.4, z, bark, 7);
  for (const [dx, y, h, m] of [
    [-0.18, 1.0, 0.5, barkDk],
    [0.2, 1.5, 0.34, patch],
    [-0.08, 2.2, 0.3, patch],
    [0.1, 0.7, 0.3, barkDk],
  ] as const)
    k.box(0.14, h, 0.06, x + dx, y, z + 0.38, m);
  k.cyl(0.13, 0.22, 1.4, x - 0.5, 2.5, z, bark, 6, { rot: [0, 0, 0.7] });
  k.cyl(0.11, 0.2, 1.4, x + 0.5, 2.6, z - 0.1, bark, 6, { rot: [0, 0, -0.7] });
  // many small clumps: shade below, sunlit tips on top, gaps to show the limbs
  const r = rng(Math.round(x * 13));
  for (let i = 0; i < 64; i++) {
    const a = r() * Math.PI * 2;
    const d = 0.3 + r() * 1.5;
    const lift = r();
    const hue = lift > 0.78 ? C.green5 : lift > 0.5 ? C.green4 : lift > 0.22 ? C.green3 : C.green2;
    k.sphere(
      0.17 + r() * 0.17,
      x + Math.cos(a) * d * 1.2,
      3.2 + lift * 1.1 - d * 0.25,
      z + Math.sin(a) * d * 0.75,
      toon(hue),
      { squash: [1.25, 0.6, 1] },
    );
  }
  // fallen leaves on the cobbles
  for (let i = 0; i < 18; i++)
    k.box(0.16, 0.02, 0.1, x + (r() - 0.35) * 4, 0.01, z + 1.2 + r() * 1.8, toon(r() > 0.5 ? C.brass1 : C.green4), {
      rot: [0, r() * 3, 0],
      cast: false,
    });
  k.collide(x, z, 1.9, 1.9);
}

/** A portrait bust on a tall stone plinth. */
export function bust(k: Kit, x: number, z: number) {
  const stone = toon(C.grey5);
  const bronze = toon(C.brass0, { emissive: C.ink2 });
  const lit = toon(C.brass1);
  k.box(1.3, 0.24, 1.3, x, 0, z, toon(C.grey2));
  k.box(0.9, 1.5, 0.9, x, 0.24, z, stone);
  k.box(1.1, 0.16, 1.1, x, 1.74, z, toon(C.grey6));
  k.box(0.56, 0.3, 0.02, x, 1.0, z + 0.46, toon(C.brass2));
  k.box(0.86, 0.3, 0.45, x, 1.9, z, bronze);
  k.box(0.6, 0.22, 0.38, x, 2.2, z, bronze);
  k.box(0.2, 0.16, 0.2, x, 2.42, z, bronze);
  k.sphere(0.27, x, 2.74, z, lit);
  // the wound turban, and a full beard
  k.sphere(0.34, x, 2.98, z - 0.04, bronze, { squash: [1.15, 0.7, 1.1] });
  k.cyl(0.33, 0.33, 0.07, x, 2.9, z - 0.02, lit, 10);
  k.box(0.26, 0.34, 0.16, x, 2.36, z + 0.2, bronze);
  k.collide(x, z, 1.3, 1.3);
}

/** A marble wall fountain with a brass spout. Faces +Z. */
export function fountain(k: Kit) {
  const marble = toon(C.grey5);
  k.box(2.2, 2.6, 0.3, 0, 0, -0.15, marble);
  k.box(2.4, 0.2, 0.46, 0, 2.6, -0.1, toon(C.grey6));
  arch(k, 0, 1.6, 0.04, 0.8, 0.12);
  k.panel(1.3, 0.9, 0, 1.75, 0.02, toon(C.blue2));
  k.box(0.1, 0.1, 0.24, 0, 1.25, 0.12, toon(C.brass2));
  k.box(0.03, 0.4, 0.03, 0, 0.86, 0.24, glow(C.blue4, 1), { cast: false });
  k.box(1.7, 0.5, 0.7, 0, 0.34, 0.3, marble);
  k.box(1.5, 0.04, 0.54, 0, 0.83, 0.3, toon(C.blue3), { cast: false });
  k.box(1.9, 0.34, 0.8, 0, 0, 0.3, toon(C.grey3));
  k.collide(0, 0.2, 2.2, 1);
}
