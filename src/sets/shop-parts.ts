/**
 * The shop's own furniture: floor-to-ceiling bookshelves built book by book,
 * the two lamps, the police work light and the small things on the counter.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { capTexture, grainTexture, pick, rng, WALL_H } from "../engine/textures";
import { engravingTexture } from "./shop-textures";

export const SHELF_H = 4.58;
/** Top surfaces of the five shelf boards. */
export const ROWS = [0.14, 1.0, 1.86, 2.72, 3.58];
const ROW_GAP = 0.86;

/** Second-hand stock is mostly pale: paper wrappers and washed-out cloth, a dark set here and there. */
const BINDINGS = [
  C.grey5,
  C.grey5,
  C.grey4,
  C.wood7,
  C.wood7,
  C.skin0,
  C.wood6,
  C.grey3,
  C.brass1,
  C.wood5,
  C.red2,
  C.red3,
  C.red1,
  C.green2,
  C.green3,
  C.blue1,
  C.blue2,
  C.wood4,
  C.ink5,
  C.dusk0,
  C.wood3,
] as const;

export interface BookWallOpts {
  w: number;
  seed: number;
  /** Depth of the case; the front is at local z = d. */
  d?: number;
  /** An empty slot: centre x, shelf row (0 = lowest) and width. */
  gap?: { x: number; row: number; w: number };
  /** Books and folios lying along the top of the case. */
  heaped?: boolean;
  /** A pale wash on the spines for the sealed, dusty shop of 2014. */
  dusty?: boolean;
}

/**
 * A run of bookcases, local x from 0 to w, back at z = 0 and front toward +Z.
 * Every spine is real geometry, so the lamps and the outline pass pick them out.
 */
export function bookWall(k: Kit, { w, seed, d = 0.6, gap, heaped, dusty }: BookWallOpts) {
  const r = rng(seed);
  const board = toon(C.wood3);
  const lip = toon(dusty ? C.grey2 : C.wood4);
  const post = toon(C.wood3);
  k.box(w, SHELF_H - 0.08, 0.06, w / 2, 0, 0.03, toon(C.wood0), { cast: false });
  k.box(w, 0.14, d, w / 2, 0, d / 2, toon(C.wood2));
  k.box(w + 0.06, 0.12, d + 0.08, w / 2, SHELF_H - 0.18, d / 2 + 0.02, toon(C.wood4));
  k.box(w, 0.08, d, w / 2, SHELF_H - 0.06, d / 2, toon(C.wood2));
  for (let i = 1; i < ROWS.length; i++) {
    k.box(w, 0.08, d - 0.04, w / 2, ROWS[i] - 0.08, d / 2 - 0.02, board);
    k.box(w, 0.08, 0.04, w / 2, ROWS[i] - 0.08, d - 0.02, lip, { cast: false });
  }
  // the oxblood moulding under the top row, where the ladder's work begins
  k.box(w + 0.04, 0.17, 0.05, w / 2, ROWS[4] - 0.2, d + 0.01, toon(C.red1), { cast: false });
  k.box(w + 0.06, 0.03, 0.08, w / 2, ROWS[4] - 0.03, d + 0.01, lip, { cast: false });
  if (heaped) heap(k, { x0: 0.25, x1: w - 0.25, y: SHELF_H + 0.02, z: d / 2, seed: seed + 1, max: 4, dusty });
  const bays = Math.max(1, Math.round(w / 1.6));
  const bay = w / bays;
  for (let b = 0; b <= bays; b++) {
    const x = Math.min(w - 0.05, Math.max(0.05, b * bay));
    k.box(0.1, SHELF_H - 0.12, d + 0.02, x, 0, d / 2 + 0.01, post);
  }

  for (let row = 0; row < ROWS.length; row++) {
    const y = ROWS[row];
    const top = row === ROWS.length - 1 ? SHELF_H - 0.2 - y : ROW_GAP - 0.1;
    for (let b = 0; b < bays; b++) {
      let x = b * bay + 0.08;
      const end = (b + 1) * bay - 0.08;
      let colour: string = pick(r, BINDINGS);
      let h = 0.5;
      let run = 0;
      while (x < end - 0.1) {
        if (run <= 0) {
          // books come in sets: a few volumes alike, then something else
          run = 1 + Math.floor(r() * r() * 6);
          colour = pick(r, BINDINGS);
          h = Math.min(top, 0.4 + Math.floor(r() * 6) * 0.0625);
        }
        run--;
        const bw = Math.min(end - x, pick(r, [0.125, 0.125, 0.1875, 0.1875, 0.25]));
        if (gap && row === gap.row && x + bw > gap.x - gap.w / 2 && x < gap.x + gap.w / 2) {
          x = gap.x + gap.w / 2;
          continue;
        }
        const roll = r();
        const z = d - 0.04 - Math.floor(r() * 3) * 0.03;
        if (roll < 0.035) {
          x += 0.1875 + r() * 0.2;
          run = 0;
          continue;
        }
        if (roll < 0.075 && x + 0.56 < end && !(gap && row === gap.row && Math.abs(x - gap.x) < 1)) {
          // a few volumes laid flat
          let sy = y;
          for (let s = 0; s < 2 + Math.floor(r() * 3) && sy - y < top - 0.14; s++) {
            const sw = 0.5 - r() * 0.12;
            k.box(sw, 0.11, 0.36, x + 0.28, sy, d - 0.24, toon(pick(r, BINDINGS)), { cast: false });
            k.box(sw - 0.06, 0.06, 0.02, x + 0.28, sy + 0.025, d - 0.05, toon(C.grey5), { cast: false });
            sy += 0.115;
          }
          x += 0.58;
          run = 0;
          continue;
        }
        const depth = 0.36;
        k.box(bw - 0.012, h, depth, x + bw / 2, y, z - depth / 2, toon(colour), { cast: false });
        if (r() < 0.45) {
          const gilt = r() < 0.6 ? C.brass2 : r() < 0.5 ? C.brass3 : C.grey5;
          k.box(bw - 0.012, 0.055, 0.012, x + bw / 2, y + h - 0.16, z + 0.004, toon(gilt), { cast: false });
        }
        if (dusty && r() < 0.5) k.box(bw - 0.012, 0.02, 0.1, x + bw / 2, y + h, z - 0.05, toon(C.grey2));
        x += bw;
      }
      if (row > 0 && r() < 0.22) {
        k.box(0.34, 0.09, 0.02, b * bay + bay * (0.3 + r() * 0.4), y - 0.09, d, toon(C.grey5), { cast: false });
      }
    }
  }
}

/** Weisz's brass reading lamp, standing where somebody put it, switched off. */
export function readingLamp(k: Kit, shade: THREE.Material = toon(C.green3, { side: THREE.DoubleSide })) {
  k.cyl(0.24, 0.28, 0.07, 0, 0, 0, toon(C.brass1), 10);
  k.cyl(0.035, 0.035, 0.62, 0, 0.07, 0, toon(C.brass2), 6);
  k.add(new THREE.BoxGeometry(0.07, 0.07, 0.36), 0, 0.68, 0.14, toon(C.brass2), { rot: [-0.35, 0, 0] });
  k.cyl(0.14, 0.3, 0.3, 0, 0.62, 0.34, shade, 10);
  k.cyl(0.11, 0.11, 0.05, 0, 0.6, 0.34, toon(C.grey5), 8);
}

/** A flex lying on the boards through the given floor points. */
export function flex(k: Kit, points: [number, number][]) {
  const m = toon(C.ink1);
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    k.box(0.07, 0.035, len + 0.06, (ax + bx) / 2, 0.008, (az + bz) / 2, m, {
      rot: [0, Math.atan2(bx - ax, bz - az), 0],
      cast: false,
    });
  }
}

/** Green-shaded lamp on the counter. Returns the bulb position. */
export function counterLamp(k: Kit, on: boolean) {
  k.box(0.5, 0.06, 0.3, 0, 0, 0, toon(C.brass2));
  k.cyl(0.035, 0.035, 0.6, 0, 0.06, -0.06, toon(C.brass2), 6);
  k.add(
    new THREE.CylinderGeometry(0.18, 0.24, 0.86, 10, 1, true, 0, Math.PI),
    0,
    0.7,
    0.02,
    toon(C.green4, { emissive: on ? C.green1 : C.ink0, side: THREE.DoubleSide }),
    { rot: [0, 0, Math.PI / 2] },
  );
  for (const x of [-0.44, 0.44]) k.box(0.04, 0.2, 0.42, x, 0.66, 0.02, toon(C.brass2));
  if (on) k.box(0.5, 0.05, 0.06, 0, 0.66, 0.04, glow(C.light, 2.6), { cast: false });
  return new THREE.Vector3(0, 0.55, 0.12);
}

/** The spike of till slips and notes beside the register. */
export function receiptSpike(k: Kit) {
  k.cyl(0.16, 0.18, 0.05, 0, 0, 0, toon(C.wood2), 8);
  k.cyl(0.015, 0.015, 0.55, 0, 0.05, 0, toon(C.grey4), 4);
  const papers = [C.grey6, C.wood7, C.grey5, C.grey6, C.blue5, C.grey5];
  papers.forEach((c, i) => {
    k.box(0.3, 0.02, 0.36, 0, 0.09 + i * 0.045, 0, toon(c), { rot: [0, (i % 3) * 0.5 - 0.4, 0] });
  });
}

/** The scene-of-crime halogen on its tripod. Returns the lamp position. */
export function workLamp(k: Kit) {
  k.prop("tripod", 0, 0, 0);
  k.box(0.62, 0.4, 0.26, 0, 2.38, 0, toon(C.brass2), { rot: [0.45, 0, 0] });
  k.box(0.5, 0.3, 0.03, 0, 2.34, 0.13, glow(C.light, 3), { rot: [0.45, 0, 0], cast: false });
  k.collide(0, 0, 0.9, 0.9);
  return new THREE.Vector3(0, 2.5, 0.4);
}

/** A bundle of old newspapers or folios tied with string. */
export function bundle(k: Kit, h: number, paper: string) {
  k.box(0.8, h, 0.56, 0, 0, 0, toon(paper));
  for (let y = 0.08; y < h; y += 0.11) k.box(0.81, 0.02, 0.57, 0, y, 0, toon(C.grey2), { cast: false });
  k.box(0.05, h + 0.02, 0.58, -0.18, 0, 0, toon(C.wood2), { cast: false });
  k.box(0.05, h + 0.02, 0.58, 0.18, 0, 0, toon(C.wood2), { cast: false });
}

interface HeapOpts {
  x0: number;
  x1: number;
  y: number;
  z: number;
  seed: number;
  /** Most volumes in one pile. */
  max: number;
  dusty?: boolean;
}

/** Books lying in uneven piles along a line, a gap here and there. */
export function heap(k: Kit, { x0, x1, y, z, seed, max, dusty }: HeapOpts) {
  const r = rng(seed);
  let x = x0;
  while (x < x1 - 0.2) {
    const w = 0.42 + r() * 0.16;
    if (r() < 0.16) {
      x += w * 0.7;
      continue;
    }
    pile(k, x + w / 2, y, z + (r() - 0.5) * 0.08, { n: 1 + Math.floor(r() * max), w, seed: seed * 31 + x * 7, dusty });
    x += w + 0.04;
  }
}

/** One pile of books, spines and fore-edges showing by turns. */
export function pile(
  k: Kit,
  x: number,
  y: number,
  z: number,
  { n, w = 0.56, seed, dusty }: { n: number; w?: number; seed: number; dusty?: boolean },
) {
  const r = rng(Math.floor(seed * 1000));
  let at = y;
  for (let i = 0; i < n; i++) {
    const h = r() < 0.35 ? 0.125 : 0.0833;
    const bw = w - r() * 0.12;
    const rot: [number, number, number] = [0, (r() - 0.5) * 0.35, 0];
    const cover = toon(pick(r, BINDINGS));
    k.box(bw, h, 0.4, x, at, z, cover, { rot });
    if (r() < 0.5) k.box(bw - 0.05, h - 0.035, 0.41, x, at + 0.018, z, toon(C.grey5), { rot, cast: false });
    if (dusty && i === n - 1) k.box(bw - 0.08, 0.012, 0.3, x, at + h, z, toon(C.grey2), { rot, cast: false });
    at += h;
  }
  return at;
}

/**
 * A waist-high double-sided case, the sort that fills the middle of every
 * second-hand bookshop: shaped end boards, two rows of spines toward the
 * camera, a third standing on top and piles lying over that. Centred on the
 * frame's origin, spines toward +Z; it blocks its own footprint.
 */
export function islandCase(k: Kit, { w, seed, dusty }: { w: number; seed: number; dusty?: boolean }) {
  const r = rng(seed);
  const d = 0.86;
  const H = 1.12;
  const grain = toon("#ffffff", { map: grainTexture("mid") });
  const edge = toon(dusty ? C.grey2 : C.wood5);
  k.box(w, 0.12, d, 0, 0, 0, toon(C.wood1));
  k.box(w, H, 0.1, 0, 0, 0, toon(C.wood0));
  for (const y of [0.12, 0.62, H]) {
    k.box(w, 0.07, d, 0, y - 0.07, 0, toon(C.wood3));
    k.box(w, 0.07, 0.03, 0, y - 0.07, d / 2, edge, { cast: false });
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.04);
    k.box(0.1, H + 0.12, d + 0.06, x, 0, 0, grain, { worldUV: [1.5, 1.5] });
    k.box(0.1, 0.14, d * 0.6, x, H + 0.12, 0, grain, { worldUV: [1.5, 1.5] });
    k.box(0.12, 0.04, d * 0.6, x, H + 0.26, 0, edge, { cast: false });
  }
  for (const y of [0.12, 0.62, H]) {
    const room = y === H ? 0.38 : 0.4;
    let x = -w / 2 + 0.06;
    let colour: string = pick(r, BINDINGS);
    let h = 0.36;
    let run = 0;
    while (x < w / 2 - 0.12) {
      if (run-- <= 0) {
        run = Math.floor(r() * r() * 6);
        colour = pick(r, BINDINGS);
        h = Math.min(room, 0.28 + Math.floor(r() * 3) * 0.0625);
      }
      const bw = Math.min(w / 2 - 0.05 - x, pick(r, [0.125, 0.125, 0.1875]));
      k.box(bw - 0.012, h, 0.3, x + bw / 2, y, d / 2 - 0.2 - Math.floor(r() * 2) * 0.03, toon(colour), { cast: false });
      x += bw;
    }
  }
  // on top the rows stand back to back, and what found no place lies across them
  heap(k, { x0: -w / 2 + 0.1, x1: w / 2 - 0.1, y: H, z: -0.18, seed: seed + 5, max: 6, dusty });
  k.collide(0, 0, w + 0.18, d + 0.04);
}

/** A slatted plastic vegetable crate full of books nobody has sorted yet. */
export function bookCrate(k: Kit, colour: string, seed: number) {
  const m = toon(colour);
  k.box(1.0, 0.06, 0.7, 0, 0, 0, toon(C.ink3));
  for (const y of [0.06, 0.24, 0.42]) {
    for (const s of [-1, 1]) {
      k.box(1.0, 0.12, 0.05, 0, y, s * 0.33, m);
      k.box(0.05, 0.12, 0.7, s * 0.48, y, 0, m);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.09, 0.54, 0.09, sx * 0.46, 0, sz * 0.31, m);
  const r = rng(seed);
  for (let x = -0.4; x < 0.38; x += 0.125) {
    const h = 0.42 + r() * 0.16;
    k.box(0.11, h, 0.5, x + 0.05, 0.06, 0, toon(pick(r, BINDINGS)), { cast: false });
    k.box(0.07, 0.012, 0.44, x + 0.05, 0.06 + h, 0, toon(C.grey5), { cast: false });
  }
}

/** Shallow steel shelving for the narrow store: file boxes and tied parcels. Front toward +Z. */
export function storeShelf(k: Kit, w: number) {
  const steel = toon(C.grey1);
  const d = 0.6;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) k.box(0.07, 3.3, 0.07, x, 0, z, steel);
  const r = rng(77);
  for (let i = 0; i < 4; i++) {
    const y = 0.2 + i * 0.98;
    k.box(w + 0.06, 0.06, d, 0, y, 0, toon(C.grey2));
    for (let x = -w / 2 + 0.1; x < w / 2 - 0.35;) {
      const bw = 0.34 + r() * 0.3;
      const h = 0.35 + r() * 0.3;
      if (r() < 0.85 && x + bw < w / 2) {
        k.box(
          bw,
          h,
          0.46,
          x + bw / 2,
          y + 0.06,
          0,
          toon(pick(r, [C.wood6, C.wood5, C.grey4, C.brass1, C.ink4, C.grey3])),
        );
        k.box(bw * 0.5, 0.12, 0.02, x + bw / 2, y + 0.06 + h * 0.5, 0.235, toon(C.grey6), { cast: false });
      }
      x += bw + 0.05;
    }
  }
  k.collide(0, 0, w, d);
}

/** Framed engravings hung one under the other, as they cover a shelf end. Centred on x = 0. */
export function engravings(k: Kit, seed: number, sizes: [w: number, h: number, y: number][]) {
  sizes.forEach(([w, h, y], i) => {
    k.box(w + 0.12, h + 0.12, 0.05, 0, y - 0.06, 0, toon(i % 2 ? C.brass1 : C.wood1));
    k.panel(w, h, 0, y + h / 2, 0.03, toon("#ffffff", { map: engravingTexture(w, h, seed + i) }));
  });
}

/**
 * Old Pécs ground floors are vaulted. The room is cut open above the shelves,
 * so what is left is where the vault springs: a plastered pier against the
 * wall at local z = 0..w, and the foot of its arch reaching out toward +X,
 * sawn off level with the walls.
 */
export function vaultPier(k: Kit, w: number, plaster: THREE.Material) {
  const cap = toon("#ffffff", { map: capTexture() });
  k.box(0.75, WALL_H, w, 0.375, 0, w / 2, plaster, { worldUV: [2, WALL_H] });
  k.box(0.83, 0.34, w + 0.08, 0.415, 0, w / 2, toon(C.wood1));
  // the impost: a moulded band where the arch begins
  k.box(0.87, 0.09, w + 0.12, 0.435, 2.85, w / 2, toon(C.wood6));
  k.box(0.81, 0.07, w + 0.06, 0.405, 2.78, w / 2, toon(C.wood4));
  const shape = new THREE.Shape();
  shape.moveTo(0.75, 2.94);
  const reach = 1.15;
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    shape.lineTo(
      0.75 + reach * (1 - Math.cos(t * 1.25)),
      2.94 + (WALL_H - 2.94) * (Math.sin(t * 1.25) / Math.sin(1.25)),
    );
  }
  shape.lineTo(0.75, WALL_H);
  k.add(new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }), 0, 0, 0, plaster, {
    worldUV: [2, WALL_H],
  });
  const out = 0.75 + reach * (1 - Math.cos(1.25));
  k.box(out, 0.08, w, out / 2, WALL_H, w / 2, cap, { worldUV: [1, 1], cast: false });
  k.collide(0.375, w / 2, 0.83, w);
}

/**
 * The end of a barrel vault against a back wall: the two haunches that stay
 * when the crown is cut away, `out` thick, from x0 to x1.
 */
export function vaultEnd(k: Kit, x0: number, x1: number, spring: number, out: number, plaster: THREE.Material) {
  const cap = toon("#ffffff", { map: capTexture() });
  const cx = (x0 + x1) / 2;
  const half = (x1 - x0) / 2;
  const rise = WALL_H - spring + 0.12;
  const at = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - ((x - cx) / half) ** 2));
  for (const s of [-1, 1]) {
    // from the wall inward until the arch passes the height at which the room is cut
    const meet = half * Math.sqrt(1 - ((WALL_H - spring) / rise) ** 2);
    const shape = new THREE.Shape();
    const wall = cx + s * half;
    shape.moveTo(wall, WALL_H);
    for (let i = 0; i <= 12; i++) {
      const x = wall + (cx + s * meet - wall) * (i / 12) ** 1.8;
      shape.lineTo(x, Math.min(WALL_H, at(x)));
    }
    k.add(new THREE.ExtrudeGeometry(shape, { depth: out, bevelEnabled: false }), 0, 0, 0, plaster, {
      worldUV: [2, WALL_H],
    });
    const w = half - meet;
    k.box(w, 0.08, out, wall - (s * w) / 2, WALL_H, out / 2, cap, { worldUV: [1, 1], cast: false });
  }
}
