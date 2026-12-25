/**
 * Joinery of the county court, shared by the chamber and the foyer: the pale
 * oak, the dark oak and the bottle-green chairs of the 2005 extension
 * (docs/reference/pecs-court-office.md). OWNER: lane C2.
 */
import type * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { grainTexture } from "../engine/textures";
import * as X from "./court-textures";

export const flat = (map: THREE.Texture) => toon("#ffffff", { map });

/** The pale oak of rails and benches, the dark oak of the bench and the desks. */
export const oak = {
  pale: () => flat(X.oakGrain("pale")),
  paleDk: () => toon(C.wood5),
  dark: () => flat(grainTexture("mid")),
  darkLt: () => toon(C.wood4),
  darkDk: () => toon(C.wood2),
};

/** A straight run of joinery between two points on the floor plan. */
export function run(
  k: Kit,
  a: readonly [number, number],
  b: readonly [number, number],
  o: {
    y?: number;
    h: number;
    t: number;
    mat: THREE.Material;
    off?: number;
    over?: number;
    uv?: [number, number];
    collide?: boolean;
  },
) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  k.push((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-dz, dx));
  k.box(len + (o.over ?? 0), o.h, o.t, 0, o.y ?? 0, o.off ?? 0, o.mat, { worldUV: o.uv ?? [2, 2] });
  k.pop();
  if (o.collide) {
    const n = Math.max(1, Math.ceil(len / 0.5));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      k.collide(
        a[0] + dx * t,
        a[1] + dz * t,
        Math.abs(dx) / n + (Math.abs(dz) / len) * o.t,
        Math.abs(dz) / n + (Math.abs(dx) / len) * o.t,
      );
    }
  }
}

/** Bottle-green leather on oak legs, seat at 1.0, front toward +Z. */
export function greenChair(k: Kit, x: number, z: number, yaw: number, back = 2.05, y = 0) {
  const hide = toon(C.green3);
  k.push(x, y, z, yaw);
  k.box(0.94, 0.2, 0.9, 0, 0.8, 0, hide);
  k.box(0.94, 0.05, 0.9, 0, 0.75, 0, toon(C.green1));
  k.box(0.92, back - 0.95, 0.16, 0, 0.95, -0.42, hide, { rot: [-0.07, 0, 0] });
  k.box(0.94, 0.07, 0.18, 0, back, -0.45, toon(C.green4));
  for (const sx of [-0.38, 0.38]) for (const sz of [-0.38, 0.36]) k.box(0.1, 0.76, 0.1, sx, 0, sz, toon(C.wood4));
  k.pop();
}

/** One of the foyer's oak benches, thick as a box: seat at 1.0, front toward +Z. */
export function foyerBench(k: Kit, w: number, both = false) {
  const m = oak.pale();
  const dk = oak.paleDk();
  const back = both ? 0 : -0.42;
  const d = both ? 2.1 : 1.35;
  const mid = both ? 0 : -0.1;
  k.box(w, 0.16, d, 0, 0.84, mid, m, { worldUV: [2, 2] });
  k.box(w + 0.02, 0.05, d + 0.02, 0, 0.8, mid, dk);
  for (const s of [-1, 1]) k.box(0.18, 0.84, d, s * (w / 2 - 0.09), 0, mid, m, { worldUV: [2, 2] });
  k.box(w - 0.36, 0.5, 0.3, 0, 0.1, back, toon(C.wood2));
  k.box(w, 0.72, 0.44, 0, 1.0, back, m, { worldUV: [2, 2] });
  // the slotted top the warm air comes out of
  for (let i = 0; i < 3; i++)
    k.box(w - 0.2, 0.012, 0.05, 0, 1.72, back - 0.12 + i * 0.12, toon(C.wood2), { cast: false });
  k.collide(0, mid, w, d);
}

/** Microphone on a tripod, leaning toward local +Z. */
export function micStand(k: Kit, x: number, z: number, yaw: number) {
  const ink = toon(C.ink2);
  k.push(x, 0, z, yaw);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    k.box(0.04, 0.04, 0.44, Math.sin(a) * 0.2, 0.04, Math.cos(a) * 0.2, ink, { rot: [0.12, a, 0] });
  }
  k.cyl(0.025, 0.03, 1.5, 0, 0.05, 0, ink, 5);
  k.box(0.035, 0.035, 0.8, 0, 1.6, 0.28, ink, { rot: [-0.45, 0, 0] });
  k.sphere(0.075, 0, 1.84, 0.7, toon(C.ink3), { squash: [1, 1, 1.4] });
  k.pop();
}

/** Lamps of the hall: white glass cylinders on wires, each at its own height. */
export function glassLamps(k: Kit, at: readonly (readonly [number, number, number])[], lit = 1.5) {
  for (const [x, y, z] of at) {
    k.cyl(0.1, 0.1, 0.42, x, y, z, glow(C.light, lit), 8, { cast: false });
    k.cyl(0.11, 0.11, 0.05, x, y + 0.42, z, toon(C.grey5), 8, { cast: false });
    k.box(0.018, 0.4, 0.018, x, y + 0.45, z, toon(C.grey3), { cast: false });
  }
}

/** A flush oak door leaf in its frame, w wide, on the wall face at local z = 0. */
export function oakDoor(k: Kit, w: number, h: number) {
  k.box(w + 0.24, h + 0.12, 0.08, 0, 0, 0.02, toon(C.wood3));
  k.box(w, h, 0.08, 0, 0, 0.06, oak.pale(), { worldUV: [2, 2] });
  k.box(0.05, h, 0.02, -w / 2 + 0.02, 0, 0.1, toon(C.wood2), { cast: false });
  k.box(0.26, 0.06, 0.08, w / 2 - 0.24, 1.5, 0.13, toon(C.grey4));
}

/** The loudspeaker on its pole. */
export function speaker(k: Kit, x: number, z: number, yaw: number) {
  const ink = toon(C.ink2);
  k.push(x, 0, z, yaw);
  k.cyl(0.05, 0.05, 2.0, 0, 0, 0, ink, 6);
  for (const a of [0, 2.1, 4.2])
    k.box(0.06, 0.05, 0.5, Math.sin(a) * 0.22, 0.02, Math.cos(a) * 0.22, ink, { rot: [0, a, 0] });
  k.box(0.72, 1.05, 0.5, 0, 1.95, 0, ink);
  k.box(0.56, 0.5, 0.03, 0, 2.05, 0.26, toon(C.ink4));
  k.box(0.5, 0.2, 0.03, 0, 2.7, 0.26, toon(C.grey0));
  k.collide(0, 0, 0.6, 0.5);
  k.pop();
}
