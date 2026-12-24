/** Furniture of the Windsor that has no Blender model, built from primitives. */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { booksTexture, rng } from "../engine/textures";
import { wood } from "./bazaar-parts";

const G: [number, number] = [1.5, 1.5];

/** A tub chair cut from a barrel, opening toward +Z. */
export function barrelChair(k: Kit, x: number, z: number, rotY: number) {
  k.push(x, 0, z, rotY);
  k.cyl(0.55, 0.48, 0.7, 0, 0, 0, wood("mid"), 12);
  k.cyl(0.57, 0.57, 0.08, 0, 0.12, 0, toon(C.ink3), 12);
  k.cyl(0.58, 0.58, 0.08, 0, 0.55, 0, toon(C.ink3), 12);
  k.cyl(0.46, 0.46, 0.16, 0, 0.66, 0.04, toon(C.green3), 12);
  for (let i = -3; i <= 3; i++) {
    const a = Math.PI + i * 0.36;
    const h = 0.85 - Math.abs(i) * 0.09;
    k.box(0.2, h, 0.1, Math.sin(a) * 0.52, 0.66, Math.cos(a) * 0.52, wood("light"), { rot: [0, a, 0] });
  }
  k.pop();
  k.collide(x, z, 1, 1);
}

/**
 * A cane planter's chair, front toward +Z: open legs, a horseshoe of slats and a
 * pale rail that reads as a chair from above, a cushion in its own colour.
 */
export function caneChair(k: Kit, cushion: string) {
  const frame = wood("mid");
  const cane = toon(C.wood6);
  const rail = toon(C.wood7);
  for (const x of [-0.62, 0.62]) {
    k.box(0.13, 0.62, 0.13, x, 0, 0.55, frame);
    k.box(0.13, 0.62, 0.13, x * 0.85, 0, -0.55, frame);
    // the arm's front post
    k.box(0.11, 0.62, 0.11, x * 1.12, 0.74, 0.55, frame);
    k.box(0.2, 0.09, 1.0, x * 1.12, 1.36, 0.12, rail);
  }
  k.box(1.4, 0.12, 1.3, 0, 0.62, 0, cane);
  k.box(1.1, 0.2, 1.0, 0, 0.74, 0.1, toon(cushion));
  k.box(1.12, 0.03, 0.08, 0, 0.93, 0.56, toon(C.brass2), { cast: false });
  // the rounded back: slats on a half circle, capped by a bent rail
  const R = 0.72;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI / 2 + (i / 6) * Math.PI;
    const x = Math.sin(a) * R;
    const z = Math.cos(a) * R * 0.8 - 0.12;
    const top = 1.45 + Math.sin((i / 6) * Math.PI) * 0.45;
    k.box(0.09, top - 0.74, 0.07, x, 0.74, z, cane, { rot: [0, a, 0] });
    k.box(0.4, 0.1, 0.16, x, top, z, rail, { rot: [0, a, 0] });
  }
  k.box(0.74, 0.55, 0.18, 0, 0.94, -0.46, toon(cushion), { rot: [-0.18, 0, 0] });
}

/** A stool-height barrel used as a table. */
export function barrelTable(k: Kit, x: number, z: number) {
  k.cyl(0.42, 0.34, 0.45, x, 0, z, wood("mid"), 12);
  k.cyl(0.34, 0.42, 0.45, x, 0.45, z, wood("mid"), 12);
  for (const y of [0.08, 0.45, 0.82]) k.cyl(0.44, 0.44, 0.06, x, y - 0.02, z, toon(C.ink3), 12);
  k.cyl(0.58, 0.58, 0.07, x, 0.9, z, wood("light"), 14);
  k.collide(x, z, 1.1, 1.1);
}

/** Bottles and glasses on two shelves against a back wall. */
export function backBar(k: Kit, x: number, z: number, w: number) {
  const r = rng(17);
  k.box(w + 0.3, 1.1, 0.5, x, 0, z, wood("dark"), { worldUV: G });
  for (const y of [1.6, 2.45]) {
    k.box(w, 0.09, 0.42, x, y, z - 0.04, wood("light"), { worldUV: G });
    for (let bx = -w / 2 + 0.2; bx < w / 2 - 0.1; bx += 0.26 + r() * 0.14) {
      const hue = [C.green3, C.brass1, C.red3, C.blue3, C.brass2][Math.floor(r() * 5)];
      const h = 0.34 + r() * 0.22;
      k.cyl(0.08, 0.09, h, x + bx, y + 0.09, z, toon(hue, { emissive: C.ink2 }), 6);
      k.cyl(0.03, 0.04, 0.14, x + bx, y + 0.09 + h, z, toon(hue), 5);
    }
  }
  k.collide(x, z, w + 0.3, 0.6);
}

/** A pair of antlers on a shield, facing +Z. */
export function antlers(k: Kit, x: number, y: number, z: number) {
  const bone = toon(C.grey5);
  k.box(0.34, 0.44, 0.1, x, y - 0.22, z, wood("dark"));
  k.sphere(0.13, x, y, z + 0.08, toon(C.wood6), { squash: [1, 1.2, 0.8] });
  for (const s of [-1, 1]) {
    k.box(0.07, 0.6, 0.07, x + s * 0.3, y - 0.02, z + 0.1, bone, { rot: [0, 0, -s * 0.95] });
    k.box(0.06, 0.55, 0.06, x + s * 0.62, y + 0.14, z + 0.12, bone, { rot: [0, 0, -s * 0.3] });
    k.box(0.05, 0.34, 0.05, x + s * 0.44, y + 0.28, z + 0.12, bone, { rot: [0, 0, s * 0.2] });
    k.box(0.05, 0.3, 0.05, x + s * 0.8, y + 0.42, z + 0.12, bone, { rot: [0, 0, s * 0.5] });
  }
}

/** A guitar hung by its neck, facing +Z. */
export function guitar(k: Kit, x: number, y: number, z: number) {
  const body = toon(C.wood6);
  k.sphere(0.34, x, y, z, body, { squash: [1, 1, 0.25] });
  k.sphere(0.26, x, y + 0.38, z, body, { squash: [1, 1, 0.25] });
  k.sphere(0.1, x, y + 0.14, z + 0.09, toon(C.ink1), { squash: [1, 1, 0.3] });
  k.box(0.09, 0.8, 0.05, x, y + 0.56, z + 0.02, wood("dark"));
  k.box(0.16, 0.2, 0.06, x, y + 1.34, z + 0.02, wood("mid"));
}

/** Mahogany reception counter, front toward +Z, top at 1.55. */
export function hotelCounter(k: Kit, x: number, z: number, w: number) {
  k.box(w, 1.42, 1.0, x, 0, z, wood("dark"), { worldUV: G });
  k.box(w + 0.3, 0.14, 1.3, x, 1.42, z, wood("mid"), { worldUV: G });
  k.box(w + 0.1, 0.12, 0.1, x, 0, z + 0.53, toon(C.wood1));
  const n = Math.floor(w / 1.1);
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + (w / n) * (i + 0.5);
    k.box(w / n - 0.24, 0.94, 0.06, px, 0.26, z + 0.52, wood("mid"), { worldUV: G });
    k.box(0.22, 0.22, 0.03, px, 0.62, z + 0.56, toon(C.brass1), { rot: [0, 0, 0.78] });
  }
  k.box(w + 0.1, 0.05, 0.05, x, 0.22, z + 0.72, toon(C.brass2));
  for (let i = 0; i <= n; i++) k.box(0.05, 0.05, 0.2, x - w / 2 + (w / n) * i, 0.22, z + 0.62, toon(C.brass1));
  k.collide(x, z, w + 0.3, 1.2);
}

/** Pigeonholes and brass key tags, facing +Z. */
export function keyBoard(k: Kit, x: number, z: number) {
  k.box(2.0, 2.0, 0.14, x, 1.4, z, wood("dark"), { worldUV: G });
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 5; col++) {
      const px = x - 0.76 + col * 0.38;
      const py = 1.55 + row * 0.45;
      k.box(0.32, 0.34, 0.04, px, py, z + 0.07, toon(C.ink2));
      if ((row * 5 + col) % 3 !== 1) {
        k.box(0.05, 0.16, 0.04, px, py + 0.12, z + 0.11, toon(C.brass2), { cast: false });
        k.box(0.14, 0.1, 0.04, px, py + 0.04, z + 0.11, toon(C.brass3), { cast: false });
      }
      if ((row * 7 + col) % 6 === 0) k.box(0.22, 0.14, 0.03, px + 0.03, py, z + 0.1, toon(C.grey5), { cast: false });
    }
  k.box(2.1, 0.1, 0.24, x, 3.4, z + 0.04, wood("mid"));
}

/** A cord switchboard cabinet, facing +Z. */
export function switchboard(k: Kit, x: number, z: number) {
  k.box(1.5, 1.2, 0.8, x, 0, z, wood("dark"), { worldUV: G });
  k.box(1.6, 0.1, 0.95, x, 1.2, z + 0.06, wood("mid"), { worldUV: G });
  k.box(1.4, 1.2, 0.3, x, 1.3, z - 0.22, wood("mid"), { worldUV: G });
  k.box(1.24, 1.0, 0.04, x, 1.4, z - 0.05, toon(C.ink2));
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 6; col++) {
      k.box(0.09, 0.09, 0.04, x - 0.5 + col * 0.2, 1.52 + row * 0.22, z - 0.02, toon(C.brass2), { cast: false });
      if ((row * 6 + col) % 7 === 2)
        k.box(0.05, 0.05, 0.05, x - 0.5 + col * 0.2, 1.62 + row * 0.22, z, glow(C.red5, 1.6), { cast: false });
    }
  const cords: [number, number, string][] = [
    [-0.45, 0.1, C.red3],
    [-0.1, 0.5, C.green4],
    [0.35, -0.3, C.red4],
  ];
  for (const [a, b, hue] of cords) {
    k.box(0.04, 0.5, 0.04, x + a, 1.32, z + 0.1, toon(hue), { rot: [-0.5, 0, 0.12] });
    k.box(Math.abs(b - a) + 0.04, 0.04, 0.04, x + (a + b) / 2, 1.34, z + 0.22, toon(hue));
    k.cyl(0.04, 0.04, 0.16, x + b, 1.3, z + 0.34, toon(C.brass3), 6);
  }
  k.collide(x, z, 1.6, 0.9);
}

/** The old wooden cage lift, open front toward +Z. */
export function liftCage(k: Kit, x: number, z: number) {
  const mid = wood("mid");
  // the shaft behind
  k.box(2.6, 4.0, 0.1, x, 0, z - 0.9, toon(C.ink3));
  for (const sx of [-1.3, 1.3]) {
    k.box(0.2, 3.8, 0.2, x + sx, 0, z + 0.8, mid, { worldUV: G });
    k.box(0.2, 3.8, 0.2, x + sx, 0, z - 0.8, mid, { worldUV: G });
    k.sphere(0.16, x + sx, 3.95, z + 0.8, toon(C.brass3));
    // side lattice
    for (let i = 0; i < 6; i++) k.box(0.05, 3.3, 0.05, x + sx, 0.2, z - 0.55 + i * 0.22, mid);
    k.box(0.1, 0.1, 1.6, x + sx, 1.5, z, mid);
    k.box(0.1, 0.1, 1.6, x + sx, 3.5, z, mid);
  }
  // an open frame on top, so the car shows from above
  for (const dz of [-0.82, 0.82]) {
    k.box(2.8, 0.24, 0.18, x, 3.5, z + dz, wood("light"), { worldUV: G });
    k.box(2.82, 0.06, 0.2, x, 3.74, z + dz, toon(C.brass2));
  }
  for (const dx of [-1.3, -0.45, 0.45, 1.3]) k.box(0.08, 0.1, 1.6, x + dx, 3.56, z, mid);
  k.box(2.4, 0.08, 1.6, x, 0.02, z, mid, { worldUV: G });
  // back panel and bench
  k.box(2.4, 1.3, 0.08, x, 0.1, z - 0.72, wood("light"), { worldUV: G });
  k.box(2.2, 0.12, 0.4, x, 0.7, z - 0.5, toon(C.red2));
  k.panel(1.4, 1.2, x, 2.3, z - 0.66, toon(C.blue4, { emissive: C.blue1 }));
  k.box(1.5, 0.08, 0.04, x, 1.68, z - 0.65, mid);
  // folded gate
  for (let i = 0; i < 6; i++) k.box(0.06, 3.3, 0.06, x - 1.14 + i * 0.13, 0.1, z + 0.84, toon(C.brass2));
  for (let i = 0; i < 3; i++) k.box(0.06, 3.3, 0.06, x + 0.86 + i * 0.13, 0.1, z + 0.84, toon(C.brass2));
  for (const y of [0.3, 1.2, 2.2, 3.1]) k.box(0.75, 0.06, 0.06, x - 0.82, y, z + 0.85, toon(C.brass3));
  // lever and crown
  k.cyl(0.14, 0.14, 0.07, x + 0.85, 1.45, z + 0.55, toon(C.brass2), 10);
  k.box(0.06, 0.45, 0.06, x + 0.85, 1.5, z + 0.55, toon(C.brass3), { rot: [0, 0, -0.5] });
  k.sphere(0.08, x + 0.99, 1.95, z + 0.55, toon(C.ink2));
  k.sphere(0.12, x, 3.45, z + 0.4, glow(C.light, 2.0), { cast: false });
  k.collide(x, z - 0.1, 2.9, 1.9);
}

/** A short flight rising toward the back wall, with a brass handrail. */
export function stairs(k: Kit, x: number, zFront: number, w: number, steps: number) {
  for (let i = 0; i < steps; i++) {
    const z = zFront - i * 0.5;
    k.box(w, (i + 1) * 0.24, 0.5, x, 0, z - 0.25, wood("mid"), { worldUV: G });
    k.box(w * 0.6, 0.03, 0.44, x, (i + 1) * 0.24, z - 0.25, toon(C.red2), { cast: false });
    k.box(0.07, 0.95, 0.07, x - w / 2 + 0.1, (i + 1) * 0.24, z - 0.25, toon(C.brass1));
  }
  const run = steps * 0.5;
  const rise = steps * 0.24;
  k.box(0.1, 0.1, Math.hypot(run, rise), x - w / 2 + 0.1, rise / 2 + 1.1, zFront - run / 2, toon(C.brass2), {
    rot: [Math.atan2(rise, run), 0, 0],
  });
  k.collide(x, zFront - run / 2, w, run);
}

/** An iron bed with a white cover, head toward -Z. */
export function ironBed(k: Kit, x: number, z: number) {
  const iron = toon(C.ink4);
  k.box(2.1, 0.22, 3.2, x, 0.5, z, iron);
  k.box(2.0, 0.34, 3.1, x, 0.7, z, toon(C.grey3));
  k.box(2.04, 0.08, 2.1, x, 1.02, z + 0.5, toon(C.grey4));
  k.box(0.7, 0.06, 0.8, x + 0.5, 1.09, z + 0.9, toon(C.grey3), { rot: [0, 0.3, 0] });
  k.box(1.5, 0.22, 0.6, x, 1.04, z - 1.15, toon(C.grey5));
  k.box(2.06, 0.3, 0.1, x, 0.75, z + 1.52, toon(C.red2));
  for (const [zz, h] of [
    [-1.62, 2.1],
    [1.62, 1.35],
  ]) {
    for (const sx of [-1.02, 1.02]) {
      k.cyl(0.06, 0.06, h, x + sx, 0, z + zz, iron, 6);
      k.sphere(0.1, x + sx, h + 0.04, z + zz, toon(C.brass2));
    }
    k.box(2.04, 0.07, 0.07, x, h - 0.2, z + zz, iron);
    for (let i = 1; i < 8; i++) k.box(0.05, h - 0.8, 0.05, x - 1.02 + i * 0.255, 0.6, z + zz, iron);
  }
  k.collide(x, z, 2.3, 3.4);
}

/** A tall wardrobe with a mirrorless double door, front toward +Z. */
export function wardrobe(k: Kit, x: number, z: number) {
  k.box(1.9, 3.3, 0.9, x, 0.15, z, wood("dark"), { worldUV: G });
  k.box(2.05, 0.18, 1.0, x, 3.45, z, wood("mid"), { worldUV: G });
  for (const s of [-1, 1]) {
    k.box(0.78, 2.9, 0.05, x + s * 0.44, 0.35, z + 0.47, wood("mid"), { worldUV: G });
    k.box(0.07, 0.2, 0.05, x + s * 0.1, 1.8, z + 0.52, toon(C.brass2));
    k.box(0.1, 0.15, 0.1, x + s * 0.85, 0, z + 0.3, toon(C.ink2));
  }
  k.collide(x, z, 2, 1);
}

/** Porcelain basin and jug on an iron stand. */
export function washstand(k: Kit, x: number, z: number) {
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.25, 0.25]) k.box(0.06, 1.2, 0.06, x + sx, 0, z + sz, toon(C.ink4));
  k.box(1.2, 0.1, 0.7, x, 1.2, z, toon(C.grey5));
  k.cyl(0.32, 0.22, 0.18, x - 0.18, 1.3, z, toon(C.grey6), 12);
  k.cyl(0.26, 0.26, 0.02, x - 0.18, 1.47, z, toon(C.blue4), 12);
  k.cyl(0.12, 0.18, 0.4, x + 0.34, 1.3, z - 0.05, toon(C.grey6), 10);
  k.box(0.5, 0.05, 0.5, x, 0.5, z, toon(C.wood4));
  k.box(0.3, 0.6, 0.05, x + 0.68, 0.75, z, toon(C.grey6));
  k.collide(x, z, 1.4, 0.8);
}

/** A ceiling fan as its own spinning object; the rod hangs from above. */
export function fan(x: number, y: number, z: number) {
  const still = new Kit();
  still.cyl(0.05, 0.05, 1.3, 0, 0.1, 0, toon(C.brass2), 6, { cast: false });
  still.cyl(0.14, 0.14, 0.1, 0, 1.4, 0, toon(C.brass1), 8, { cast: false });
  still.cyl(0.28, 0.24, 0.18, 0, -0.05, 0, toon(C.brass2), 10);
  // a milk-glass globe under the motor
  still.sphere(0.19, 0, -0.18, 0, glow(C.skin1, 1.25), { cast: false });
  const blades = new Kit();
  for (let i = 0; i < 4; i++) {
    blades.push(0, 0, 0, (i * Math.PI) / 2);
    blades.box(0.95, 0.04, 0.3, 0.86, 0, 0, toon(C.wood6, { emissive: C.wood1 }), { rot: [0.14, 0, 0] });
    blades.box(0.08, 0.05, 0.3, 1.34, 0, 0, toon(C.brass2), { rot: [0.14, 0, 0] });
    blades.box(0.34, 0.03, 0.09, 0.3, 0, 0, toon(C.brass2));
    blades.pop();
  }
  const group = still.build();
  const rotor = blades.build();
  group.add(rotor);
  group.position.set(x, y, z);
  return { group: group as THREE.Object3D, rotor: rotor as THREE.Object3D };
}

/** The hotel's books in a glazed case against the back wall. */
export function bookCase(k: Kit, x: number, z: number, w: number) {
  k.box(w, 2.6, 0.45, x, 0, z, wood("dark"), { worldUV: G });
  for (const y of [0.75, 1.6]) {
    k.panel(
      w - 0.3,
      0.6,
      x,
      y + 0.3,
      z + 0.24,
      toon("#ffffff", { map: booksTexture(w - 0.3, 0.6, Math.round(y * 9)) }),
    );
    k.box(w - 0.2, 0.07, 0.1, x, y - 0.07, z + 0.25, wood("mid"));
  }
  k.collide(x, z, w, 0.5);
}
