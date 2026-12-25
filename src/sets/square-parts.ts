/**
 * Primitive-built furniture of the square: the rock fountain and its channel,
 * lanterns, the gate, trees, pigeons and the tin elephant.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";

/** An irregular flake of limestone, lying flat with its thickness upward. */
function flake(r: () => number, rx: number, rz: number, thick: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 7; i++) {
    const a = ((i + (r() - 0.5) * 0.5) / 7) * Math.PI * 2;
    const f = 0.72 + r() * 0.4;
    const x = Math.cos(a) * rx * f;
    const y = Math.sin(a) * rz * f;
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

/** Last year's leaves, blown into a corner and left there. */
export function leaves(k: Kit, x: number, z: number, w: number, d: number, count: number, seed: number, y = 0.03) {
  const r = rng(seed);
  const tones = [C.wood3, C.wood4, C.wood5, C.brass0, C.wood4];
  for (let i = 0; i < count; i++)
    k.decal(
      0.1 + r() * 0.08,
      0.07 + r() * 0.05,
      x + (r() - 0.5) * w,
      y + r() * 0.02,
      z + (r() - 0.5) * d,
      toon(tones[Math.floor(r() * tones.length)]!),
      { rot: [0, 0, r() * 3] },
    );
}

/** A skin of old ice: grey-blue, white where it has cracked, rime round the rim. */
export function ice(k: Kit, x: number, z: number, w: number, d: number, y = 0.03) {
  k.decal(w + 0.1, d * 0.72, x, y, z, toon(C.grey4));
  k.decal(w * 0.7, d + 0.1, x, y + 0.001, z, toon(C.grey4));
  k.decal(w, d * 0.6, x, y + 0.003, z, toon(C.blue2));
  k.decal(w * 0.6, d, x, y + 0.004, z, toon(C.blue2));
  k.decal(w * 0.5, 0.06, x - w * 0.12, y + 0.007, z - d * 0.12, toon(C.blue4), { rot: [0, 0, 0.4] });
  k.decal(w * 0.3, 0.06, x + w * 0.16, y + 0.007, z + d * 0.18, toon(C.blue4), { rot: [0, 0, -0.5] });
}

/**
 * The two-part fountain: limestone heaved out of the paving like a split crust,
 * each half a stack of flakes tipped up toward the cleft where the water wells
 * in summer. Both visits fall in February, when it is drained: dry stone,
 * leaves in the split, a little ice where the thaw ran down.
 */
export function rockFountain(k: Kit) {
  const r = rng(2001);
  // years of lime have left a pale ring where the water ran, a dark stain inside it
  k.cyl(1.55, 1.55, 0.012, 0.05, 0, 0.1, toon(C.grey4), 11, { cast: false });
  k.cyl(1.4, 1.4, 0.012, 0.05, 0.006, 0.1, toon(C.grey2), 9, { cast: false });
  // the split: empty, its bed in shadow
  k.box(0.55, 0.06, 1.9, 0.12, 0.02, 0.05, toon(C.ink4), { rot: [0, 0.22, 0], cast: false });
  // bed faces alternate dark and pale so that every layer shows its edge
  const stone = [C.grey2, C.skin0, C.grey3, C.grey5, C.grey4, C.grey6];
  for (const [side, rx, rz, height] of [
    [-1, 0.95, 1.05, 1.15],
    [1, 0.75, 0.85, 0.78],
  ] as const) {
    const layers = 6;
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1);
      const w = rx * (1 - t * 0.45);
      const tilt = 0.12 + t * 0.55;
      // the high end of every flake stays over the split
      const x = 0.12 + side * (0.22 + w * Math.cos(tilt));
      const y = 0.03 + t * height * 0.62 + w * Math.sin(tilt) * 0.45;
      k.add(flake(r, w, rz * (1 - t * 0.4), 0.11), x, y, 0.05 + (r() - 0.5) * 0.25, toon(stone[i]!), {
        rot: [(r() - 0.5) * 0.14, (r() - 0.5) * 0.4, -side * tilt],
      });
    }
    // loose chips that have come off it
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.28;
      k.add(
        flake(r, 0.14 + r() * 0.12, 0.12 + r() * 0.1, 0.07),
        0.1 + side * (0.6 + r() * 0.8),
        0.02,
        0.1 + Math.sin(a) * 1.05,
        toon(r() < 0.5 ? C.grey5 : C.grey4),
        { rot: [0, a, 0] },
      );
    }
  }
  // the dry mouth of the spring, the lime it has left down the front, leaves, ice
  k.box(0.2, 0.14, 0.2, 0.12, 0.5, -0.4, toon(C.ink2), { cast: false });
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    k.box(0.12, 0.07, 0.2, 0.12 + (r() - 0.5) * 0.08, 0.5 * (1 - t) * (1 - t) + 0.08, -0.3 + t * 0.9, toon(C.grey3), {
      cast: false,
    });
  }
  leaves(k, 0.14, 0.45, 0.5, 1.0, 26, 71, 0.1);
  leaves(k, -0.7, 0.95, 1.5, 0.4, 14, 72);
  ice(k, 0.35, 1.05, 0.62, 0.34, 0.034);
  k.collide(0.1, 0.1, 2.9, 2.2);
}

/** The shallow walkable channel between two points along one axis, drained for the winter. */
export function channel(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const [w, d] = alongX ? [len, 0.56] : [0.56, len];
  const strip = (across: number, off: number, y: number, ink: string) =>
    k.decal(alongX ? w : across, alongX ? across : d, cx + (alongX ? 0 : off), y, cz + (alongX ? off : 0), toon(ink));
  // the stone lip, the far wall of the cut in shadow, its near wall catching light, the bed
  strip(0.56, 0, 0.012, C.grey4);
  strip(0.34, 0, 0.018, C.grey1);
  strip(0.09, -0.12, 0.022, C.ink3);
  strip(0.05, 0.155, 0.022, C.grey5);
  const r = rng(Math.round(len * 31));
  for (let i = 0; i < len * 2; i++) {
    const t = (r() - 0.5) * len;
    k.decal(
      alongX ? 0.3 : 0.12,
      alongX ? 0.06 : 0.3,
      cx + (alongX ? t : 0),
      0.024,
      cz + (alongX ? 0.04 : t),
      toon(C.grey2),
    );
  }
  // drifts of leaves, thickest where the channel turns
  const drifts = alongX ? [-0.46, -0.31, -0.02, 0.17, 0.44] : [0.3];
  for (const [i, at] of drifts.entries())
    leaves(
      k,
      cx + (alongX ? at * len : 0),
      cz + (alongX ? 0.03 : at * len),
      alongX ? 1.1 : 0.26,
      alongX ? 0.26 : 0.8,
      15,
      200 + i,
    );
}

/** Stone-rimmed rectangular basin at the south end of the channel, empty but for leaves and a little ice. */
export function basin(k: Kit, w: number, d: number) {
  k.decal(w - 0.3, d - 0.3, 0, 0.03, 0, toon(C.grey2));
  const r = rng(8);
  // tide lines and the stain where the last of the water dried
  k.decal(w - 0.7, d - 0.75, 0.05, 0.032, 0.04, toon(C.grey1));
  k.decal(w - 0.9, d - 0.95, 0.1, 0.034, 0.06, toon(C.grey2));
  for (let i = 0; i < 22; i++)
    k.decal(
      0.12 + r() * 0.2,
      0.06,
      (r() - 0.5) * (w - 0.6),
      0.037,
      (r() - 0.5) * (d - 0.55),
      toon(r() < 0.5 ? C.grey1 : C.grey3),
    );
  k.box(0.26, 0.03, 0.26, 0.2, 0.03, 0.05, toon(C.ink2), { cast: false });
  ice(k, -0.55, 0.16, 0.95, 0.5, 0.042);
  leaves(k, w / 2 - 0.55, -d / 2 + 0.42, 0.8, 0.4, 34, 91, 0.04);
  leaves(k, -w / 2 + 0.6, d / 2 - 0.36, 0.7, 0.24, 14, 92, 0.05);
  for (const sz of [-1, 1]) k.box(w, 0.24, 0.2, 0, 0, sz * (d / 2 - 0.1), toon(C.grey4));
  for (const sx of [-1, 1]) k.box(0.2, 0.24, d - 0.4, sx * (w / 2 - 0.1), 0, 0, toon(C.grey4));
  // rime along the rim that the sun does not reach
  for (let i = 0; i < 12; i++)
    k.box(0.1 + r() * 0.18, 0.02, 0.05, (r() - 0.5) * (w - 0.3), 0.235, d / 2 - 0.17, toon(C.grey6), { cast: false });
  k.collide(0, 0, w, d);
}

/** Iron lantern on a post. `lit` for the night. */
export function lantern(k: Kit, lit: boolean) {
  const iron = toon(C.ink3);
  k.cyl(0.2, 0.3, 0.3, 0, 0, 0, iron, 8);
  k.cyl(0.07, 0.11, 3.7, 0, 0.3, 0, iron, 7);
  k.cyl(0.14, 0.14, 0.1, 0, 2.6, 0, iron, 7);
  k.box(0.6, 0.06, 0.06, 0, 3.75, 0, iron);
  k.cyl(0.26, 0.17, 0.52, 0, 4.0, 0, lit ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
  k.cyl(0.06, 0.4, 0.24, 0, 4.52, 0, iron, 4);
  k.sphere(0.08, 0, 4.82, 0, iron);
  k.collide(0, 0, 0.5, 0.5);
}

/** Lantern on a bracket, hung on a wall facing +Z. */
export function wallLantern(k: Kit, lit: boolean) {
  const iron = toon(C.ink2);
  k.box(0.07, 0.07, 0.5, 0, 0.55, 0.25, iron);
  k.box(0.05, 0.3, 0.05, 0, 0.62, 0.05, iron, { rot: [0.8, 0, 0] });
  k.cyl(0.17, 0.11, 0.34, 0, 0.14, 0.48, lit ? glow(C.skin1, 2.4) : toon(C.blue4), 4);
  k.cyl(0.02, 0.24, 0.14, 0, 0.48, 0.48, iron, 4);
}

/** One leaf of a wrought-iron gate, hinged at the origin, running along +X. */
export function gateLeaf(k: Kit, w: number) {
  const iron = toon(C.ink4);
  for (const y of [0.18, 0.95, 2.35]) k.box(w, 0.08, 0.08, w / 2, y, 0, iron);
  const n = Math.round(w / 0.24);
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * (w - 0.06) + 0.03;
    const h = 2.55 + 0.45 * Math.sin((i / n) * Math.PI * 0.5);
    k.box(0.055, h - 0.1, 0.055, x, 0.1, 0, iron);
    k.cyl(0, 0.07, 0.16, x, h, 0, toon(C.brass1), 4);
  }
  for (const x of [w * 0.3, w * 0.72])
    k.cyl(0.18, 0.18, 0.05, x, 0.52, 0, toon(C.ink3), 8, { rot: [Math.PI / 2, 0, 0] });
}

/** Limbs forking up and out from a point, thinner at each fork: a tree in February. */
function limbs(k: Kit, seed: number, y: number, len: number, thick: number, spread: number, forks: number) {
  const r = rng(seed);
  const bark = toon(C.wood2);
  const twig = toon(C.wood3);
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, l: number, t: number, left: number) => {
    const to = from.clone().addScaledVector(dir, l);
    const geo = new THREE.CylinderGeometry(t * 0.62, t, l, 5);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    const mid = from.clone().lerp(to, 0.5);
    k.add(geo, mid.x, mid.y, mid.z, left > 1 ? bark : twig);
    if (left === 0) return;
    const n = left > 1 ? 3 : 2;
    const turn = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.28 + (r() - 0.5) * 0.7;
      const out = spread * (0.75 + r() * 0.5);
      const next = dir
        .clone()
        .add(new THREE.Vector3(Math.cos(a) * out, 0.12, Math.sin(a) * out))
        .normalize();
      grow(to, next, l * (0.66 + r() * 0.16), Math.max(0.028, t * 0.6), left - 1);
    }
  };
  grow(new THREE.Vector3(0, y, 0), new THREE.Vector3(0, 1, 0), len, thick, forks);
}

/** A modest linden in a square planter, bare. */
export function linden(k: Kit, seed: number) {
  k.box(1.7, 0.5, 1.7, 0, 0, 0, toon(C.grey3));
  k.box(1.5, 0.04, 1.5, 0, 0.5, 0, toon(C.wood1));
  leaves(k, 0, 0, 1.3, 1.3, 26, seed, 0.56);
  limbs(k, seed, 0.5, 1.9, 0.2, 0.55, 4);
  k.collide(0, 0, 1.7, 1.7);
}

/** The courtyard's old walnut: spreading, low, bare. */
export function yardTree(k: Kit, seed: number) {
  limbs(k, seed, 0, 1.6, 0.27, 0.85, 4);
  leaves(k, 0.3, 0.2, 3.4, 2.4, 40, seed);
  k.collide(0, 0, 0.8, 0.8);
}

/** A clay pot; in `winter` whatever is evergreen, and nothing in flower. */
export function pot(k: Kit, seed: number, scale = 1, winter = false) {
  const r = rng(seed);
  k.cyl(0.34 * scale, 0.24 * scale, 0.5 * scale, 0, 0, 0, toon(C.red3), 8);
  k.cyl(0.38 * scale, 0.38 * scale, 0.07 * scale, 0, 0.47 * scale, 0, toon(C.wood5), 8);
  for (let i = 0; i < 7; i++) {
    k.sphere(
      (0.14 + r() * 0.1) * scale,
      (r() - 0.5) * 0.4 * scale,
      (0.62 + r() * 0.4) * scale,
      (r() - 0.5) * 0.4 * scale,
      toon(winter ? (r() < 0.6 ? C.green2 : C.green3) : r() < 0.5 ? C.green3 : C.green4),
    );
  }
  if (winter) return;
  for (let i = 0; i < 3; i++)
    k.sphere(
      0.07 * scale,
      (r() - 0.5) * 0.55 * scale,
      (0.8 + r() * 0.3) * scale,
      0.18 * scale,
      toon(i % 2 ? C.red5 : C.neonPinkLt),
    );
}

export function pigeon(k: Kit, turn: number) {
  k.push(0, 0, 0, turn);
  k.sphere(0.15, 0, 0.19, 0, toon(C.grey3), { squash: [1.35, 0.9, 0.9] });
  k.sphere(0.075, 0.2, 0.33, 0, toon(C.blue3));
  k.box(0.07, 0.025, 0.03, 0.29, 0.31, 0, toon(C.brass2), { cast: false });
  k.box(0.18, 0.04, 0.12, -0.22, 0.17, 0, toon(C.grey2));
  k.box(0.03, 0.09, 0.03, 0.03, 0, 0.05, toon(C.red4), { cast: false });
  k.pop();
}

/** The little tin elephant on its iron bracket, the old spice shop's sign. */
export function tinElephant(k: Kit, s = 1.5) {
  const tin = toon(C.grey5);
  const dark = toon(C.grey3);
  const ball = (r: number, x: number, y: number, z: number, m = tin, squash?: [number, number, number]) =>
    k.sphere(r * s, x * s, y * s, z * s, m, { squash });
  const leg = (rt: number, rb: number, h: number, x: number, y: number, z: number, roll = 0) =>
    k.cyl(rt * s, rb * s, h * s, x * s, y * s, z * s, tin, 6, { rot: [0, 0, roll] });
  ball(0.34, 0, 0.46, 0, tin, [1.35, 1, 0.75]);
  ball(0.25, -0.52, 0.64, 0);
  for (const side of [-1, 1]) ball(0.18, -0.42, 0.64, side * 0.24, dark, [0.8, 1.25, 0.35]);
  leg(0.08, 0.11, 0.42, -0.74, 0.3, 0, -0.3);
  leg(0.06, 0.08, 0.22, -0.86, 0.14, 0, -0.9);
  ball(0.04, -0.7, 0.72, 0.19, toon(C.ink1));
  for (const [x, z] of [
    [-0.27, 0.15],
    [0.28, 0.15],
    [-0.27, -0.15],
    [0.28, -0.15],
  ])
    leg(0.09, 0.11, 0.32, x, 0, z);
  k.cyl(0.02 * s, 0.02 * s, 0.34 * s, 0.47 * s, 0.26 * s, 0, dark, 4, { rot: [0, 0, 0.6] });
}

/** A chimney with a clay pot, on a roof. */
export function chimney(k: Kit, h = 1.2) {
  k.box(0.6, h, 0.6, 0, 0, 0, toon(C.red2));
  k.box(0.76, 0.14, 0.76, 0, h, 0, toon(C.grey2));
  k.cyl(0.13, 0.15, 0.3, 0, h + 0.14, 0, toon(C.wood4), 6);
}

export function aerial(k: Kit) {
  const m = toon(C.ink4);
  k.box(0.04, 1.5, 0.04, 0, 0, 0, m, { cast: false });
  for (const [y, w] of [
    [1.45, 0.7],
    [1.2, 0.5],
    [0.95, 0.35],
  ])
    k.box(w, 0.035, 0.035, 0, y, 0, m, { cast: false });
}
