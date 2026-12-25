/**
 * Street things shared by the two Pécs outdoor places (pecs-centre.ts and
 * uranvaros.ts): cars, walkers, pigeons, trees, benches, lamps and snow.
 * Static things go into the caller's Kit; anything that moves gets its own.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { applyFrame, basePose, makeFrame, STRIDE, walk } from "../engine/animate";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { makeCharacter } from "../engine/models";
import { NO_OUTLINE } from "../engine/layers";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { cached, makeCanvas, rect, rng, toTexture } from "../engine/textures";

type Ctx = CanvasRenderingContext2D;

/** A canvas painted at `per` texels per world unit, cached by key. */
export function surface(
  key: string,
  w: number,
  h: number,
  repeat: boolean,
  paint: (ctx: Ctx, W: number, H: number) => void,
  per = 16,
) {
  return cached(key, () => {
    const W = Math.round(w * per);
    const H = Math.round(h * per);
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx, W, H);
    return toTexture(canvas, repeat);
  });
}

/** An unlit material for a painted picture that must keep its own colours. */
const painted = new Map<string, THREE.MeshBasicMaterial>();
export function unlit(tex: THREE.Texture, boost = 1) {
  const key = `${tex.uuid}|${boost}`;
  let m = painted.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: tex, transparent: false, alphaTest: 0.5 });
    m.color.setScalar(boost);
    painted.set(key, m);
  }
  return m;
}

// ---------------------------------------------------------------------------
// Painting texel by texel, for large grounds and skies in one piece
// ---------------------------------------------------------------------------

/** A repeatable random number in 0..1 for a lattice point. */
export function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise in 0..1, two octaves, one bump per unit. */
export function noise(x: number, y: number, seed: number) {
  const one = (px: number, py: number, s: number) => {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const u = (px - ix) ** 2 * (3 - 2 * (px - ix));
    const v = (py - iy) ** 2 * (3 - 2 * (py - iy));
    const top = hash(ix, iy, s) * (1 - u) + hash(ix + 1, iy, s) * u;
    const low = hash(ix, iy + 1, s) * (1 - u) + hash(ix + 1, iy + 1, s) * u;
    return top * (1 - v) + low * v;
  };
  return one(x, y, seed) * 0.68 + one(x * 2.3 + 7, y * 2.3 + 3, seed + 1) * 0.32;
}

/** Fill a canvas from a function of the texel; `null` leaves it clear. */
export function paintTexels(ctx: Ctx, W: number, H: number, ink: (x: number, y: number) => string | null) {
  const img = ctx.createImageData(W, H);
  const seen = new Map<string, [number, number, number]>();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = ink(x, y);
      if (!c) continue;
      let rgb = seen.get(c);
      if (!rgb) {
        const n = parseInt(c.slice(1), 16);
        seen.set(c, (rgb = [n >> 16, (n >> 8) & 255, n & 255]));
      }
      const o = (y * W + x) * 4;
      img.data[o] = rgb[0];
      img.data[o + 1] = rgb[1];
      img.data[o + 2] = rgb[2];
      img.data[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}

/** A step of an ink ramp, the value kept inside it. */
export const step = (ramp: readonly string[], v: number) =>
  ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length)))]!;

// ---------------------------------------------------------------------------
// Light: what stands outside the picture and shades it
// ---------------------------------------------------------------------------

/**
 * Houses and trees off the edge of the diorama. They are never drawn and draw
 * no outline, but they stand in the shadow map, so that the sun reaches the
 * paving only through the gaps between them.
 */
export function unseen(build: (k: Kit) => void) {
  const k = new Kit();
  build(k);
  const group = k.build();
  const nothing = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  for (const mesh of group.children as THREE.Mesh[]) {
    mesh.material = nothing;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.layers.set(NO_OUTLINE);
  }
  return group;
}

/** Smoke or steam climbing and leaning with the wind, in one- to three-pixel puffs. */
export function plume(
  x: number,
  y: number,
  z: number,
  opts: { height: number; lean?: number; count?: number; seed?: number; ink?: string; size?: number; opacity?: number },
): Mover {
  const n = opts.count ?? 26;
  const r = rng(opts.seed ?? 1);
  const seeds = Array.from({ length: n }, () => [r(), r(), r()] as const);
  const pos = new Float32Array(n * 3);
  const tint = new Float32Array(n * 4);
  const geo = new THREE.BufferGeometry()
    .setAttribute("position", new THREE.BufferAttribute(pos, 3))
    .setAttribute("color", new THREE.BufferAttribute(tint, 4));
  const mat = new THREE.PointsMaterial({
    vertexColors: true,
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
  });
  const object = new THREE.Points(geo, mat);
  object.layers.set(NO_OUTLINE);
  object.frustumCulled = false;
  const ink = new THREE.Color(opts.ink ?? C.grey4);
  return {
    object,
    update: (t) => {
      mat.size = (opts.size ?? 3) / rig.dpr;
      for (const [i, [a, b, c]] of seeds.entries()) {
        const u = (i / n + t * 0.07 * (0.85 + a * 0.3)) % 1;
        const spread = 0.08 + u * 0.55;
        pos[i * 3] = x + (opts.lean ?? 0.8) * u * u * opts.height + Math.sin(t * 0.6 + b * 9 + u * 5) * spread;
        pos[i * 3 + 1] = y + u * opts.height;
        pos[i * 3 + 2] = z + (c - 0.5) * spread * 2;
        tint.set([ink.r, ink.g, ink.b, (opts.opacity ?? 0.5) * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08))], i * 4);
      }
      geo.attributes.position!.needsUpdate = true;
      geo.attributes.color!.needsUpdate = true;
    },
  };
}

export interface Mover {
  object: THREE.Object3D;
  update: (t: number) => void;
}

/** Someone walking to and fro between two points, resting at each end. */
export function walker(
  who: CharacterId,
  from: [number, number],
  to: [number, number],
  opts: { speed?: number; offset?: number; recolor?: [string, string][]; rest?: number } = {},
): Mover {
  const rig = makeCharacter(who);
  const ink = (c: string) => toon(c, { side: THREE.FrontSide });
  const swaps = new Map<THREE.Material, THREE.Material>((opts.recolor ?? []).map(([f, t]) => [ink(f), ink(t)]));
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !Array.isArray(mesh.material)) mesh.material = swaps.get(mesh.material) ?? mesh.material;
  });
  const speed = opts.speed ?? 1.5;
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const leg = length / speed;
  const rest = opts.rest ?? 1.6;
  const frame = makeFrame();
  return {
    object: rig.root,
    update: (t) => {
      const u = (t + (opts.offset ?? 0)) % (2 * (leg + rest));
      const back = u >= leg + rest;
      const s = back ? u - leg - rest : u;
      const gone = Math.min(length, s * speed);
      const along = back ? length - gone : gone;
      rig.root.position.set(from[0] + (dx * along) / length, 0, from[1] + (dz * along) / length);
      rig.root.rotation.y = Math.atan2(dx, dz) + (back ? Math.PI : 0);
      basePose(frame, "stand");
      if (s < leg) walk(frame, (gone / STRIDE) * Math.PI * 2, 1, 0);
      applyFrame(rig, frame, 1);
    },
  };
}

/** A saloon or hatchback of the period, nose toward +x. */
export function car(k: Kit, paint: string, opts: { hatch?: boolean; taxi?: boolean; snow?: boolean } = {}) {
  const body = toon(paint);
  const glass = toon(C.blue1);
  const glint = toon(C.blue3);
  const tyre = toon(C.ink1);
  const chrome = toon(C.grey4);
  const seam = toon(C.ink3);
  // the flanks draw in toward the shoulder, so the body is not one slab
  k.taper(3.9, 0.6, 1.82, [3.74, 1.66], 0, 0.36, 0, body);
  k.box(3.96, 0.14, 1.86, 0, 0.34, 0, seam);
  // bonnet and boot lids, with the gaps round them
  const cabin = opts.hatch
    ? { x: -0.52, w: 2.62, top: 1.9, shift: -0.1 }
    : { x: -0.28, w: 2.34, top: 1.46, shift: -0.1 };
  const nose = cabin.x + cabin.w / 2;
  const tail = cabin.x - cabin.w / 2;
  k.box(1.82 - nose - 0.12, 0.05, 1.42, (nose + 1.82) / 2 + 0.02, 0.96, 0, body);
  if (tail + 1.82 > 0.4) k.box(tail + 1.82 - 0.1, 0.05, 1.42, (tail - 1.82) / 2, 0.96, 0, body);
  // the glasshouse narrows to the roof: raked screen, raked rear window
  k.taper(cabin.w, 0.62, 1.64, [cabin.top, 1.4, cabin.shift], cabin.x, 0.96, 0, glass);
  k.box(0.05, 0.6, 0.4, cabin.x + cabin.w / 2 - 0.2, 0.97, -0.3, glint, {
    rot: [0, 0, Math.atan2((cabin.w - cabin.top) / 2 - cabin.shift, 0.62)],
    cast: false,
  });
  for (const z of [-0.76, 0.76]) k.box(0.11, 0.64, 0.1, cabin.x - 0.1, 0.95, z, body, { rot: [z * 0.19, 0, 0] });
  const roof = cabin.x + cabin.shift;
  k.taper(cabin.top + 0.06, 0.13, 1.46, [cabin.top - 0.12, 1.28], roof, 1.57, 0, body);
  if (opts.snow) k.box(cabin.top - 0.24, 0.1, 1.14, roof, 1.7, 0, toon(C.grey6));
  for (const x of [-1.3, 1.3]) {
    for (const z of [-0.86, 0.86]) {
      // a dark arch over each wheel
      k.box(0.92, 0.3, 0.06, x, 0.4, z * 1.05, seam, { cast: false });
      k.cyl(0.36, 0.36, 0.22, x, 0.36 - 0.11, z * 1.02, tyre, 10, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.16, 0.16, 0.24, x, 0.36 - 0.12, z * 1.02, chrome, 8, { rot: [Math.PI / 2, 0, 0] });
    }
  }
  for (const z of [-0.88, 0.88]) k.box(0.16, 0.14, 0.2, nose - 0.14, 1.0, z, body);
  for (const z of [-0.58, 0.58]) {
    k.box(0.06, 0.16, 0.36, 1.94, 0.66, z, toon(C.light));
    k.box(0.06, 0.16, 0.36, -1.94, 0.66, z, toon(C.red3));
  }
  k.box(0.08, 0.16, 0.6, 1.95, 0.66, 0, toon(C.ink2));
  for (const x of [-1.98, 1.98]) k.box(0.14, 0.14, 1.8, x, 0.42, 0, chrome);
  if (opts.taxi) {
    k.box(0.7, 0.24, 0.4, roof, 1.7, 0, glow(C.brass3, 1.2));
    k.box(3.86, 0.08, 1.8, 0, 0.72, 0, toon(C.brass2));
  }
}

/** A car in its own group, to be driven by `animate`. */
export function movingCar(paint: string, opts: Parameters<typeof car>[2] = {}) {
  const k = new Kit();
  car(k, paint, opts);
  return k.build();
}

/** A feral pigeon about town. */
export function pigeonMover(x: number, z: number, seed: number): Mover {
  const k = new Kit();
  const r = rng(seed);
  const body = toon(r() < 0.5 ? C.grey2 : C.grey3);
  k.sphere(0.16, 0, 0.2, 0, body, { squash: [1.5, 1, 1] });
  k.sphere(0.09, 0.2, 0.36, 0, toon(C.blue1));
  k.box(0.1, 0.04, 0.04, 0.3, 0.34, 0, toon(C.ink3));
  k.box(0.2, 0.05, 0.14, -0.26, 0.2, 0, toon(C.grey1));
  const object = k.build();
  object.position.set(x, 0, z);
  const phase = r() * 10;
  const home = [x, z] as const;
  return {
    object,
    update: (t) => {
      const u = t * 0.6 + phase;
      const hop = Math.floor(u / 3);
      const q = rng(seed + hop * 17);
      const next = rng(seed + (hop + 1) * 17);
      const f = Math.min(1, (u % 3) * 2.5);
      const a = [home[0] + (q() - 0.5) * 2.2, home[1] + (q() - 0.5) * 1.6];
      const b = [home[0] + (next() - 0.5) * 2.2, home[1] + (next() - 0.5) * 1.6];
      object.position.set(
        a[0]! + (b[0]! - a[0]!) * f,
        f < 1 ? Math.sin(f * Math.PI) * 0.18 : 0,
        a[1]! + (b[1]! - a[1]!) * f,
      );
      object.rotation.y = Math.atan2(-(b[1]! - a[1]!), b[0]! - a[0]!);
      object.rotation.z = f >= 1 ? -Math.max(0, Math.sin(t * 7 + phase)) * 0.35 : 0;
    },
  };
}

/** A clipped dark cypress, as beside the mosque. */
export function cypress(k: Kit, h: number, snow = false) {
  k.cyl(0.08, 0.12, 0.5, 0, 0, 0, toon(C.wood1), 6);
  k.cyl(0.08, 0.48, h * 0.75, 0, 0.4, 0, toon(C.green1), 9);
  k.cyl(0, 0.26, h * 0.25, 0, 0.4 + h * 0.75, 0, toon(C.green2), 9);
  if (snow) k.cyl(0, 0.16, h * 0.16, 0, 0.45 + h * 0.84, 0, toon(C.grey6), 7);
}

/** A round-headed street tree; bare in winter. */
export function tree(k: Kit, seed: number, leaves: boolean, snow = false) {
  const r = rng(seed);
  const trunk = toon(C.wood2);
  k.cyl(0.11, 0.18, 2.2, 0, 0, 0, trunk, 7);
  if (leaves) {
    const tones = [C.green2, C.green3, C.green3, C.green4];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + r();
      const d = r() * 0.8;
      k.sphere(0.5 + r() * 0.2, Math.cos(a) * d, 2.5 + r() * 1.2, Math.sin(a) * d, toon(tones[Math.floor(r() * 4)]!));
    }
  } else {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + r();
      const tilt = 0.45 + r() * 0.5;
      const len = 1.0 + r() * 0.8;
      const y = 1.8 + (i % 3) * 0.3;
      k.box(0.07, len, 0.07, Math.cos(a) * 0.32, y, Math.sin(a) * 0.32, trunk, {
        rot: [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt],
      });
      if (snow) k.box(0.1, 0.1, 0.1, Math.cos(a) * 0.62, y + len * 0.85, Math.sin(a) * 0.62, toon(C.grey6));
    }
  }
  k.collide(0, 0, 0.5, 0.5);
}

/** A bench facing +z: slats on two end pieces. */
export function parkBench(k: Kit, wood: string, ends: string, w = 2.2) {
  const e = toon(ends);
  const s = toon(wood);
  for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) {
    k.box(0.14, 0.62, 0.62, x, 0, 0, e);
    k.box(0.14, 0.72, 0.14, x, 0.6, -0.26, e, { rot: [-0.14, 0, 0] });
  }
  for (const z of [-0.16, 0.04, 0.24]) k.box(w, 0.07, 0.16, 0, 0.62, z, s);
  for (const y of [0.92, 1.18]) k.box(w, 0.16, 0.06, 0, y, -0.3 - (y - 0.92) * 0.14, s);
  k.collide(0, 0, w, 0.75);
}

/** Snow falling over a box: one-pixel flakes on the no-outline layer. */
export function snowfall(min: THREE.Vector3, max: THREE.Vector3, count: number, seed: number): Mover {
  const r = rng(seed);
  const pos = new Float32Array(count * 3);
  const base: [number, number, number, number][] = [];
  for (let i = 0; i < count; i++)
    base.push([min.x + r() * (max.x - min.x), r() * (max.y - min.y), min.z + r() * (max.z - min.z), 0.5 + r() * 0.7]);
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const object = new THREE.Points(geo, new THREE.PointsMaterial({ color: C.blue5, size: 1, sizeAttenuation: false }));
  object.layers.set(NO_OUTLINE);
  object.frustumCulled = false;
  const height = max.y - min.y;
  return {
    object,
    update: (t) => {
      for (const [i, [x, y, z, v]] of base.entries()) {
        const fall = (((y - t * v) % height) + height) % height;
        pos[i * 3] = x + Math.sin(t * 0.7 + i) * 0.25;
        pos[i * 3 + 1] = min.y + fall;
        pos[i * 3 + 2] = z;
      }
      geo.attributes.position!.needsUpdate = true;
    },
  };
}

/** Fill a canvas with vertical bands, stippled where one gives way to the next. */
export function skyBands(ctx: Ctx, W: number, horizon: number, bands: string[]) {
  for (let y = 0; y < horizon; y++) {
    const t = Math.min(0.999, y / horizon) * bands.length;
    const i = Math.floor(t);
    rect(ctx, 0, y, W, 1, bands[i]!);
    if (t - i > 0.62 && i < bands.length - 1) for (let x = y % 2; x < W; x += 2) rect(ctx, x, y, 1, 1, bands[i + 1]!);
  }
}

/**
 * The Mecsek behind the town, with the red-and-white television tower on the
 * Misina. `ridge` is the row of the crest's highest point; `tower` its column.
 */
export function mecsek(
  ctx: Ctx,
  W: number,
  H: number,
  ridge: number,
  tower: number,
  tones: { far: string; near: string; houses: string[]; lights: boolean },
  seed: number,
) {
  const r = rng(seed);
  const crest = (x: number, lift: number, phase: number) => {
    const t = x / W;
    return Math.round(
      ridge + lift + Math.sin(t * 7 + phase) * 5 + Math.sin(t * 17 + phase * 2) * 2 + Math.abs(x - tower) * 0.05,
    );
  };
  for (let x = 0; x < W; x++) rect(ctx, x, crest(x, 0, 1), 1, H, tones.far);
  for (let x = 0; x < W; x++) rect(ctx, x, crest(x, 17, 4), 1, H, tones.near);
  // villas and vineyard houses on the lower slope
  for (let i = 0; i < W / 3; i++) {
    const x = Math.floor(r() * W);
    const y = crest(x, 22, 4) + Math.floor(r() * 18);
    rect(ctx, x, y, 2 + Math.floor(r() * 3), 2, tones.houses[Math.floor(r() * tones.houses.length)]!);
    if (tones.lights && r() < 0.4) rect(ctx, x + 1, y, 1, 1, C.brass3);
  }
  // the tower: a thin mast, its pod two thirds up, banded red and white
  const foot = crest(tower, 0, 1) + 2;
  for (let y = 0; y < 34; y++) rect(ctx, tower, foot - y, y < 24 ? 2 : 1, 1, y % 6 < 3 ? C.red4 : C.grey5);
  rect(ctx, tower - 3, foot - 25, 8, 5, C.grey5);
  rect(ctx, tower - 2, foot - 23, 6, 1, C.ink4);
  if (tones.lights) {
    rect(ctx, tower, foot - 34, 1, 2, C.neonPink);
    rect(ctx, tower, foot - 18, 2, 1, C.neonPink);
  }
}

/**
 * Hunyadi on horseback, in profile to the square: the horse faces west with one
 * foreleg raised, the rider upright with a hand on the reins. Heights are
 * stretched, because the high camera squashes them. Origin at the middle of the
 * plinth's top.
 */
export function horseman(k: Kit, snow: boolean) {
  // all one bronze in the square; here the horse keeps its dark patina and the
  // rider is rubbed pale, with a black saddle cloth between, or they read as one lump
  const horse = toon(C.green1, { emissive: C.green0 });
  const man = toon(C.green5, { emissive: C.green1 });
  const armour = toon(C.blue4, { emissive: C.green1 });
  const dk = toon(C.ink3);
  const S = 1.3;
  /** A limb from one point to another, in the horse's side view. */
  const limb = (x0: number, y0: number, x1: number, y1: number, z: number, t: number, m: THREE.Material) => {
    const dy = (y1 - y0) * S;
    const len = Math.hypot(x1 - x0, dy);
    k.add(new THREE.CylinderGeometry(t * 0.8, t, len + t, 6), (x0 + x1) / 2, ((y0 + y1) / 2) * S, z, m, {
      rot: [0, 0, Math.atan2(x0 - x1, dy)],
    });
  };
  const ball = (r: number, x: number, y: number, m: THREE.Material) => k.sphere(r, x, y * S, 0, m);
  // legs: one foreleg lifted and folded, the rest planted
  limb(0.6, 0, 0.52, 0.62, -0.24, 0.1, horse);
  limb(0.52, 0.62, 0.66, 1.3, -0.24, 0.13, horse);
  limb(0.56, 0, 0.5, 0.62, 0.24, 0.1, horse);
  limb(0.5, 0.62, 0.62, 1.3, 0.24, 0.13, horse);
  limb(-0.58, 1.3, -0.5, 0.65, -0.24, 0.13, horse);
  limb(-0.5, 0.65, -0.66, 0.02, -0.24, 0.1, horse);
  limb(-0.62, 1.35, -1.18, 1.05, 0.28, 0.13, horse);
  limb(-1.18, 1.05, -0.98, 0.55, 0.28, 0.1, horse);
  // barrel, chest and rump
  k.add(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 10), 0, 1.45 * S, 0, horse, { rot: [0, 0, Math.PI / 2] });
  ball(0.45, -0.6, 1.47, horse);
  ball(0.47, 0.6, 1.49, horse);
  // arched neck, a solid head tucked toward the chest, ears and mane
  limb(-0.72, 1.55, -1.24, 2.34, 0, 0.3, horse);
  limb(-1.2, 2.4, -1.72, 1.94, 0, 0.24, horse);
  k.sphere(0.18, -1.74, 1.9 * S, 0, dk);
  for (const z of [-0.14, 0.14]) k.box(0.12, 0.3, 0.1, -1.14, 2.52 * S, z, horse, { rot: [0, 0, 0.2] });
  limb(-0.66, 1.98, -1.1, 2.56, 0, 0.12, dk);
  // the tail sweeping out and down
  limb(0.98, 1.66, 1.45, 1.4, 0, 0.17, dk);
  limb(1.45, 1.4, 1.55, 0.6, 0, 0.19, dk);
  // saddle cloth, then the rider: legs, body, both arms forward to the reins, helmet
  k.box(0.85, 0.55, 0.92, 0.1, 1.32 * S, 0, dk);
  for (const z of [-0.5, 0.5]) {
    limb(0.14, 1.92, -0.32, 1.6, z, 0.14, man);
    limb(-0.32, 1.6, -0.14, 1.0, z, 0.12, man);
    k.box(0.32, 0.16, 0.2, -0.22, 0.86 * S, z, dk);
    limb(0.14, 2.6, -0.24, 2.22, z * 0.7, 0.12, man);
    limb(-0.24, 2.22, -0.64, 2.3, z * 0.4, 0.1, man);
  }
  k.box(0.46, 0.95, 0.56, 0.18, 1.86 * S, 0, man);
  k.box(0.56, 0.22, 0.76, 0.17, 2.5 * S, 0, armour);
  k.sphere(0.28, 0.12, 3.0 * S, 0, man);
  k.cyl(0.04, 0.33, 0.34, 0.12, 3.09 * S, 0, armour, 8);
  k.box(0.16, 1.2, 0.72, 0.62, 1.66 * S, 0, dk, { rot: [0, 0, 0.42] });
  // the reins
  limb(-0.64, 2.3, -1.6, 2.0, 0.22, 0.03, man);
  if (snow) {
    k.box(0.46, 0.08, 0.76, 0.17, 2.68 * S, 0, toon(C.grey6));
    k.box(0.42, 0.08, 0.66, 0.82, 1.86 * S, 0, toon(C.grey6));
  }
}

/**
 * The Zsolnay fountain: an octagonal basin, a stem glazed in green eosin and
 * four gilded ox heads on it, one to each side, with nothing wide above to hide
 * them from a high camera.
 */
export function oxFountain(k: Kit, x: number, z: number, winter: boolean) {
  const stone = toon(C.grey5);
  const eosin = toon(C.green3, { emissive: C.green0 });
  const gold = toon(C.brass2, { emissive: C.wood2 });
  const horn = toon(C.brass3, { emissive: C.brass1 });
  k.cyl(1.55, 1.65, 0.3, x, 0, z, toon(C.grey4), 8);
  k.cyl(1.36, 1.42, 0.3, x, 0.3, z, stone, 8);
  k.cyl(1.2, 1.2, 0.06, x, 0.58, z, winter ? toon(C.grey6) : toon(C.blue2), 8);
  k.add(new THREE.TorusGeometry(1.3, 0.12, 4, 8), x, 0.64, z, toon(C.grey6), { rot: [Math.PI / 2, 0, 0] });
  k.cyl(0.26, 0.42, 1.2, x, 0.6, z, eosin, 8);
  k.cyl(0.46, 0.46, 0.14, x, 1.72, z, horn, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    k.push(x, 0, z, a);
    // skull, muzzle, eyes, and the horns sweeping out and up
    k.box(0.46, 0.42, 0.34, 0, 1.82, 0.5, gold);
    k.box(0.3, 0.26, 0.24, 0, 1.64, 0.7, toon(C.wood6));
    for (const s of [-1, 1]) {
      k.box(0.08, 0.08, 0.03, s * 0.13, 2.04, 0.68, toon(C.ink2), { cast: false });
      k.box(0.3, 0.11, 0.11, s * 0.34, 2.14, 0.5, horn);
      k.box(0.11, 0.36, 0.11, s * 0.5, 2.18, 0.5, horn, { rot: [0, 0, s * -0.25] });
    }
    if (!winter) k.box(0.07, 0.95, 0.07, 0, 0.66, 0.92, toon(C.blue4), { rot: [-0.18, 0, 0], cast: false });
    k.pop();
  }
  k.cyl(0.2, 0.3, 0.45, x, 2.2, z, eosin, 8);
  k.cyl(0.02, 0.2, 0.5, x, 2.65, z, gold, 8);
  if (winter) k.cyl(0.04, 0.16, 0.14, x, 3.05, z, toon(C.grey6), 8);
}
