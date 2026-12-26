/** Things of the new, true scale: full-grown trees, a bus, houses set by a line on the plan, far passers-by. */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { frame, ground, type Front } from "./pecs-centre-plan";
import { hipped } from "./pecs-centre-buildings";
import { leafage } from "./pecs-centre-grounds";

const WHITE = "#ffffff";
export const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
/** A picture with holes in it. */
export const cut = (map: THREE.Texture, lit = false) => {
  const m = flat(map, lit);
  m.alphaTest = 0.5;
  return m;
};

const UP = new THREE.Vector3(0, 1, 0);
function limb(k: Kit, a: THREE.Vector3, b: THREE.Vector3, t0: number, t1: number, m: THREE.Material, seg = 5) {
  const d = b.clone().sub(a);
  const len = d.length();
  const g = new THREE.CylinderGeometry(t1, t0, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  k.add(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, m);
}

/** A ragged lump of leaves: a ball whose every corner is pushed in or out. */
function clump(
  k: Kit,
  x: number,
  y: number,
  z: number,
  r: number,
  rand: () => number,
  m: THREE.Material,
  squash = 0.85,
) {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const moved = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(3)}|${pos.getY(i).toFixed(3)}|${pos.getZ(i).toFixed(3)}`;
    if (!moved.has(key)) moved.set(key, 0.74 + rand() * 0.5);
    const f = moved.get(key)!;
    pos.setXYZ(i, pos.getX(i) * f * 1.1, pos.getY(i) * f * squash, pos.getZ(i) * f * 1.1);
  }
  g.computeVertexNormals();
  k.add(g, x, y, z, m, { worldUV: [4, 4] });
}

/** A street tree at its height: a loose round crown in young leaf, or bare with snow along the boughs. */
export function tree(k: Kit, x: number, z: number, h: number, seed: number, leaves: boolean, snow = false) {
  const r = rng(seed);
  const y = ground(x, z);
  const bark = toon(C.wood2);
  const v = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
  const fork = h * 0.32;
  limb(k, v(x, y - 0.3, z), v(x, y + fork, z), h * 0.024, h * 0.017, bark, 7);
  limb(k, v(x, y + fork, z), v(x + h * 0.02, y + h * 0.8, z), h * 0.016, h * 0.004, bark, 5);
  const boughs = leaves ? 7 : 11;
  for (let i = 0; i < boughs; i++) {
    const a = i * 2.4 + r();
    const from = v(x, y + h * (0.3 + (i / boughs) * 0.32), z);
    const out = h * (0.19 - (i / boughs) * 0.08);
    const mid = v(x + Math.cos(a) * out, from.y + h * (0.12 + r() * 0.1), z + Math.sin(a) * out);
    limb(k, from, mid, h * 0.011, h * 0.006, bark);
    for (let j = 0; j < (leaves ? 1 : 4); j++) {
      const b = a + (r() - 0.5) * 2.2;
      const tip = v(
        mid.x + Math.cos(b) * h * (0.05 + r() * 0.1),
        mid.y + h * (0.1 + r() * 0.14),
        mid.z + Math.sin(b) * h * (0.05 + r() * 0.1),
      );
      limb(k, mid, tip, h * 0.006, h * 0.002, bark, 3);
      if (!leaves && j < 3)
        limb(
          k,
          tip,
          v(tip.x + (r() - 0.5) * h * 0.09, tip.y + h * 0.07, tip.z + (r() - 0.5) * h * 0.09),
          h * 0.003,
          h * 0.001,
          bark,
          3,
        );
    }
    if (snow)
      k.box(
        h * 0.012,
        h * 0.01,
        out * 0.8,
        (x + mid.x) / 2,
        (from.y + mid.y) / 2 + h * 0.008,
        (z + mid.z) / 2,
        toon(C.grey6),
        { rot: [0, Math.PI / 2 - a, 0] },
      );
  }
  if (leaves) {
    const m = flat(leafage("spring"));
    const n = 34;
    for (let i = 0; i < n; i++) {
      // over an egg, thick at the shoulder, holes left between
      const u = (i + 0.5) / n;
      const a = i * 2.4;
      const up = u * 2 - 1;
      const girth = Math.sqrt(1 - up * up) * (up < 0 ? 1.05 : 0.95);
      const q = 0.62 + r() * 0.42;
      clump(
        k,
        x + Math.cos(a) * girth * h * 0.24 * q,
        y + h * (0.66 + up * 0.27),
        z + Math.sin(a) * girth * h * 0.24 * q,
        h * (0.055 + r() * 0.035),
        r,
        m,
      );
    }
  }
  k.collide(x, z, 1.1, 1.1);
}

/** A shrub or hedge in many small lumps; `kind` picks the leaf. */
export function shrub(
  k: Kit,
  x: number,
  y: number,
  z: number,
  r: number,
  seed: number,
  kind: "bush" | "fir" | "spring" = "bush",
  snowy = false,
) {
  const q = rng(seed);
  const m = flat(leafage(kind));
  const white = toon(C.grey6);
  const n = 9 + Math.round(r * 7);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const up = q();
    const d = Math.sqrt(1 - up * up * 0.8) * r * (0.45 + q() * 0.42);
    clump(
      k,
      x + Math.cos(a) * d,
      y + r * (0.25 + up * 0.95),
      z + Math.sin(a) * d,
      r * (0.3 + q() * 0.18),
      q,
      snowy && up > 0.42 ? white : m,
      0.9,
    );
  }
}

/** A clipped ball of a crown on its stem, in the ring of white stone these have. */
export function globeTree(k: Kit, x: number, z: number, seed: number) {
  const y = ground(x, z);
  const q = rng(seed);
  const m = flat(leafage("spring"));
  k.cyl(1.5, 1.5, 0.05, x, y + 0.04, z, toon(C.grey6), 18, { cast: false });
  k.cyl(0.8, 0.8, 0.07, x, y + 0.04, z, toon(C.wood1), 14, { cast: false });
  k.cyl(0.11, 0.17, 4.4, x, y, z, toon(C.wood2), 7);
  for (let i = 0; i < 22; i++) {
    const up = ((i + 0.5) / 22) * 2 - 1;
    const d = Math.sqrt(1 - up * up) * 1.15;
    clump(k, x + Math.cos(i * 2.4) * d, y + 5.3 + up * 1.15, z + Math.sin(i * 2.4) * d, 0.62, q, m, 0.95);
  }
  k.collide(x, z, 0.8, 0.8);
}

/**
 * A car of the time at its size, nose toward +x: 7.3 long, 2.5 high. Panels, glass
 * between pillars, arches over the wheels, lamps, plates, seams.
 */
export function motor(k: Kit, paint: string, o: { hatch?: boolean; taxi?: boolean; snow?: boolean } = {}) {
  const body = toon(paint);
  const glass = toon(C.blue0);
  const sheen = toon(C.blue2);
  const black = toon(C.ink2);
  const dark = toon(C.ink1);
  const steel = toon(C.grey4);
  const W = 2.9;
  // sills, flanks drawing in to the shoulder, ends rounded in two steps
  k.box(6.7, 0.3, W - 0.2, 0, 0.42, 0, black);
  k.taper(7.0, 0.55, W, [7.1, W], 0, 0.62, 0, body);
  k.taper(7.1, 0.42, W, [6.8, W - 0.24], 0, 1.17, 0, body);
  // bonnet falling to the nose, boot lid
  const cab = o.hatch ? { a: -3.0, b: 1.55, ta: -2.5, tb: 0.55 } : { a: -2.15, b: 1.45, ta: -1.45, tb: 0.5 };
  k.taper(3.35 - cab.b, 0.12, W - 0.4, [3.0 - cab.b, W - 0.6, -0.1], (3.35 + cab.b) / 2, 1.57, 0, body);
  if (!o.hatch) k.box(cab.a + 3.35, 0.1, W - 0.42, (cab.a - 3.35) / 2, 1.57, 0, body);
  // the cabin: a body-coloured shell with the glass let into it
  const H = 1.0;
  const base = cab.b - cab.a;
  const top = cab.tb - cab.ta;
  k.taper(base, H, W - 0.3, [top, W - 0.86, (cab.ta + cab.tb - cab.a - cab.b) / 2], (cab.a + cab.b) / 2, 1.55, 0, body);
  k.taper(top + 0.1, 0.1, W - 0.8, [top - 0.3, W - 1.1], (cab.ta + cab.tb) / 2, 2.53, 0, body);
  const lean = Math.atan2(0.28, H);
  const pane = (pts: [number, number][], side: number) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(side > 0 ? a : -a, b))));
    k.add(g, 0, 1.6, side * ((W - 0.3) / 2 + 0.02), glass, {
      rot: [-side * lean, side > 0 ? 0 : Math.PI, 0],
      cast: false,
    });
  };
  const at = (x0: number, x1: number, t: number) => x0 + (x1 - x0) * t;
  const mid = cab.a + base * (o.hatch ? 0.56 : 0.5);
  for (const s of [-1, 1]) {
    pane(
      [
        [mid + 0.1, 0.04],
        [cab.b - 0.3, 0.04],
        [at(cab.b, cab.tb, 0.86) - 0.22, 0.86],
        [mid + 0.1, 0.86],
      ],
      s,
    );
    pane(
      [
        [at(cab.a, cab.ta, 0) + (o.hatch ? 0.95 : 0.4), 0.04],
        [mid - 0.1, 0.04],
        [mid - 0.1, 0.86],
        [at(cab.a, cab.ta, 0.86) + (o.hatch ? 0.8 : 0.24), 0.86],
      ],
      s,
    );
    if (o.hatch)
      pane(
        [
          [cab.a + 0.2, 0.1],
          [cab.a + 0.78, 0.1],
          [at(cab.a, cab.ta, 0.8) + 0.62, 0.8],
          [at(cab.a, cab.ta, 0.8) + 0.16, 0.8],
        ],
        s,
      );
    // seams of the doors, handles, the rubbing strip, mirror
    for (const x of [cab.b - 0.25, mid, cab.a + (o.hatch ? 0.9 : 0.35)])
      k.box(0.035, 0.9, 0.02, x, 0.68, s * (W / 2 + 0.005), black, { cast: false });
    for (const x of [mid + 0.35, cab.a + (o.hatch ? 1.15 : 0.6)])
      k.box(0.28, 0.06, 0.04, x, 1.32, s * (W / 2 - 0.02), black, { cast: false });
    k.box(5.2, 0.09, 0.05, 0, 0.98, s * (W / 2 + 0.01), black, { cast: false });
    k.box(0.22, 0.2, 0.3, cab.b - 0.35, 1.62, s * (W / 2 - 0.02), body);
    for (const x of [-2.25, 2.3]) {
      // the arch in shadow, tyre, rim and hub
      const g = new THREE.CircleGeometry(0.72, 14, 0, Math.PI);
      k.add(g, x, 0.52, s * (W / 2 + 0.012), dark, { rot: [0, s > 0 ? 0 : Math.PI, 0], cast: false });
      k.cyl(0.57, 0.57, 0.42, x, 0.57 - 0.21, s * (W / 2 - 0.16), dark, 14, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.36, 0.36, 0.46, x, 0.57 - 0.23, s * (W / 2 - 0.16), steel, 10, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.13, 0.13, 0.5, x, 0.57 - 0.25, s * (W / 2 - 0.16), black, 7, { rot: [Math.PI / 2, 0, 0] });
    }
  }
  // screens front and rear, with a streak of sky
  const screen = (x0: number, x1: number, dir: number) => {
    const slope = Math.atan2(Math.abs(x1 - x0), H);
    const len = Math.hypot(x1 - x0, H) - 0.2;
    const [x, y] = [(x0 + x1) / 2 + dir * 0.02, 1.56 + H / 2];
    k.box(0.03, len, W - 0.8, x + dir * 0.01, y - len / 2, 0, glass, { rot: [0, 0, dir * slope], cast: false });
    k.box(0.04, len * 0.8, 0.34, x + dir * 0.03, y - len * 0.4, -0.42, sheen, {
      rot: [0, 0, dir * slope],
      cast: false,
    });
  };
  screen(cab.b, cab.tb, 1);
  screen(cab.a, cab.ta, -1);
  // bumpers, plates, lamps, grille
  for (const s of [-1, 1]) {
    k.box(
      0.3,
      0.34,
      W - 0.02,
      s * 3.5,
      0.6,
      0,
      paint === C.ink5 ? toon(C.ink4) : s > 0 || o.hatch ? black : toon(C.ink3),
    );
    k.box(0.05, 0.2, 0.92, s * 3.67, 0.66, 0, toon(C.grey6), { cast: false });
    for (const z of [-1, 1]) {
      k.box(0.1, 0.3, 0.6, s * 3.46, 1.16, z * (W / 2 - 0.42), toon(s > 0 ? C.light : C.red3));
      k.box(0.11, 0.3, 0.14, s * 3.45, 1.16, z * (W / 2 - 0.09), toon(C.wood6));
    }
  }
  k.box(0.08, 0.26, 1.3, 3.48, 1.18, 0, black);
  k.box(0.1, 0.1, 0.18, 3.5, 1.26, 0, steel);
  if (o.taxi) {
    k.box(0.42, 0.34, 1.1, (cab.ta + cab.tb) / 2, 2.64, 0, toon(C.brass3, { emissive: C.brass1 }));
    k.box(0.44, 0.08, 0.7, (cab.ta + cab.tb) / 2, 2.76, 0, black);
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        k.box(0.2, 0.12, 0.02, -1.7 + i * 0.4, 1.12, s * (W / 2 + 0.03), i % 2 ? black : toon(C.brass3), {
          cast: false,
        });
  }
  if (o.snow) {
    k.box(top - 0.2, 0.16, W - 1.0, (cab.ta + cab.tb) / 2, 2.6, 0, toon(C.grey6));
    k.box(1.2, 0.08, W - 0.7, 2.4, 1.68, 0, toon(C.grey6));
  }
}

export interface Stand {
  h: number;
  depth?: number;
  face: THREE.Texture;
  wall: string;
  roof: THREE.Material;
  rise?: number;
  hip?: number;
  /** Height the front's foot stands at; left out, the ground at its middle. */
  y?: number;
  /** Pictures for the end walls, left and right. */
  ends?: readonly [THREE.Texture | null, THREE.Texture | null];
  snowy?: boolean;
  /** Blocks the way along its foot. */
  solid?: boolean;
}

/** A house on a line of the plan, built in its own frame: front at z = 0, x from its left end. */
export function stand(k: Kit, line: Front, o: Stand, build?: (w: number) => void) {
  const { x, z, yaw, w } = frame(line);
  const { h, depth = 14, rise = 5, hip = 0 } = o;
  const y = o.y ?? ground(x, z);
  k.push(x, y, z, yaw);
  k.box(w, h + 5, depth, 0, -5, -depth / 2 - 0.03, toon(o.wall));
  k.panel(w, h, 0, h / 2, 0, flat(o.face, o.snowy));
  for (const [i, end] of (o.ends ?? []).entries())
    if (end)
      k.panel(depth, h, (i ? 1 : -1) * (w / 2 + 0.02), h / 2, -depth / 2, flat(end, o.snowy), {
        rot: [0, i ? Math.PI / 2 : -Math.PI / 2, 0],
      });
  const stone = toon(C.grey5);
  k.box(w + 1.2, 0.5, 1.1, 0, h - 0.5, 0.42, stone);
  k.box(w + 0.8, 0.35, 0.8, 0, h - 0.95, 0.3, toon(C.grey4));
  if (o.snowy) k.box(w + 1.2, 0.18, 1.1, 0, h, 0.42, toon(C.grey6));
  hipped(
    k,
    w + 1.2,
    0.9,
    -depth - 0.6,
    h + (o.snowy ? 0.18 : 0),
    rise,
    hip,
    o.roof,
    toon(o.snowy ? C.grey6 : C.red1),
    8,
  );
  build?.(w);
  const n = Math.ceil(w / 1.8);
  const along = o.solid === false ? [] : Array.from({ length: n + 1 }, (_, i) => k.here(-w / 2 + (i * w) / n, 0, -1.2));
  k.pop();
  for (const p of along) k.collide(p.x, p.z, 2.6, 2.6);
}

/** A row of houses down a street that nobody walks: one picture each, a roof, no more. */
export function row(
  k: Kit,
  line: Front,
  widths: readonly number[],
  faces: readonly THREE.Texture[],
  roofs: readonly THREE.Material[],
  seed: number,
  snowy = false,
  low = false,
) {
  const [ax, az, bx, bz] = line;
  const len = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
  const r = rng(seed);
  let at = 0;
  for (const [i, w] of widths.entries()) {
    if (at + w > len + 0.1) break;
    const part: Front = [ax + ux * at, az + uz * at, ax + ux * (at + w - 0.1), az + uz * (at + w - 0.1)];
    const face = faces[(i * 3 + seed) % faces.length]!;
    stand(k, part, {
      h: low ? 9 + r() * 3 : 15 + r() * 5,
      depth: 11,
      face,
      wall: [C.grey4, C.skin0, C.wood7, C.grey5][(i + seed) % 4]!,
      roof: roofs[(i + seed) % roofs.length]!,
      ends: [i ? null : faces[(seed + 2) % faces.length]!, at + w > len - 3 ? faces[(seed + 4) % faces.length]! : null],
      rise: 3.5 + r() * 2,
      snowy,
      solid: false,
    });
    at += w;
  }
}

/** A town bus of the time, cream with a blue band, nose toward +x: twenty-one long, five and a half high. */
export function bus(k: Kit) {
  const body = toon(C.skin1);
  const blue = toon(C.blue2);
  const dark = toon(C.ink2);
  k.box(20.6, 3.9, 4.4, 0, 1.0, 0, body);
  k.box(20.7, 0.9, 4.46, 0, 1.5, 0, blue);
  k.box(20.8, 0.5, 4.3, 0, 0.6, 0, toon(C.ink3));
  k.box(20.0, 0.36, 3.9, 0, 4.9, 0, toon(C.grey5));
  for (const z of [-2.22, 2.22]) {
    for (let i = 0; i < 9; i++) {
      const door = i % 4 === 0;
      k.box(1.85, door ? 3.3 : 1.7, 0.08, -9 + i * 2.25, door ? 1.1 : 2.8, z, door ? toon(C.blue1) : dark);
      if (!door) k.box(0.5, 1.6, 0.1, -9.4 + i * 2.25, 2.85, z, toon(C.blue1), { cast: false });
    }
    for (const x of [-6.6, 6.2]) {
      k.cyl(0.95, 0.95, 0.5, x, 0.95 - 0.25, z * 0.96, toon(C.ink1), 12, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.45, 0.45, 0.56, x, 0.95 - 0.28, z * 0.97, toon(C.grey3), 9, { rot: [Math.PI / 2, 0, 0] });
    }
  }
  for (const x of [-10.32, 10.32]) {
    k.box(0.1, 2.0, 3.9, x, 2.6, 0, dark);
    k.box(0.12, 0.5, 2.2, x, 4.3, 0, toon(C.brass3));
    for (const z of [-1.6, 1.6]) k.box(0.12, 0.35, 0.6, x, 1.3, z, toon(x > 0 ? C.light : C.red4));
  }
}

/** Someone a street away: coat, legs, head, no more than a dozen art pixels tall. */
export function faraway(k: Kit, x: number, z: number, coat: string, y = ground(x, z)) {
  k.box(0.34, 1.5, 0.36, x, y, z, toon(C.ink2));
  k.taper(0.86, 1.35, 0.5, [0.7, 0.45], x, y + 1.35, z, toon(coat));
  k.sphere(0.24, x, y + 2.9, z, toon(C.skin0));
  k.sphere(0.25, x, y + 3.0, z - 0.06, toon(C.wood2));
}
