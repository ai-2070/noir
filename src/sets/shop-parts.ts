/**
 * The shop's own furniture: floor-to-ceiling bookshelves built book by book,
 * the two lamps, the police work light and the small things on the counter.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { pick, rng } from "../engine/textures";

export const SHELF_H = 4.58;
/** Top surfaces of the five shelf boards. */
export const ROWS = [0.14, 1.0, 1.86, 2.72, 3.58];
const ROW_GAP = 0.86;

const BINDINGS = [
  C.red2,
  C.red3,
  C.red1,
  C.green2,
  C.green3,
  C.blue1,
  C.blue2,
  C.wood4,
  C.wood5,
  C.brass1,
  C.ink5,
  C.dusk0,
  C.grey2,
  C.grey4,
  C.wood3,
  C.wood6,
] as const;

export interface BookWallOpts {
  w: number;
  seed: number;
  /** Depth of the case; the front is at local z = d. */
  d?: number;
  /** An empty slot: centre x, shelf row (0 = lowest) and width. */
  gap?: { x: number; row: number; w: number };
  /** A pale wash on the spines for the sealed, dusty shop of 2014. */
  dusty?: boolean;
}

/**
 * A run of bookcases, local x from 0 to w, back at z = 0 and front toward +Z.
 * Every spine is real geometry, so the lamps and the outline pass pick them out.
 */
export function bookWall(k: Kit, { w, seed, d = 0.6, gap, dusty }: BookWallOpts) {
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
