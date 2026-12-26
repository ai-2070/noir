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
  opts: {
    speed?: number;
    offset?: number;
    recolor?: [string, string][];
    rest?: number;
    /** How high the ground lies, where it is not flat. */
    ground?: (x: number, z: number) => number;
  } = {},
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
      const x = from[0] + (dx * along) / length;
      const z = from[1] + (dz * along) / length;
      rig.root.position.set(x, opts.ground?.(x, z) ?? 0, z);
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
export function pigeonMover(x: number, z: number, seed: number, y = 0): Mover {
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
        y + (f < 1 ? Math.sin(f * Math.PI) * 0.18 : 0),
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
 * Hunyadi on horseback (Pátzay, 1956), in profile: the horse walks west with its
 * head bowed to its chest and a foreleg lifted; the rider sits bolt upright in
 * plate, cloak down his back, the mace held straight out before him. Heights
 * are stretched, because the high camera squashes them. Origin at the middle of
 * the plinth's top.
 */
export function horseman(k: Kit, snow: boolean) {
  // all one bronze in the square. Here the horse keeps the dark of it and the
  // rider the verdigris, or from above they read as one lump
  const horse = toon(C.green1, { emissive: C.green0 });
  const mane = toon(C.ink3);
  const man = toon(C.green5, { emissive: C.green1 });
  const cloak = toon(C.green4, { emissive: C.green1 });
  const dk = toon(C.ink2);
  const S = 1.3;
  /** A limb from one point to another, in the horse's side view. */
  const limb = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    z: number,
    t: number,
    m: THREE.Material,
    z1 = z,
    thin = 0.8,
  ) => {
    const a = new THREE.Vector3(x0, y0 * S, z);
    const b = new THREE.Vector3(x1, y1 * S, z1);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const g = new THREE.CylinderGeometry(t * thin, t, len + t * 0.6, 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    k.add(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (z + z1) / 2, m);
  };
  const ball = (r: number, x: number, y: number, m: THREE.Material, z = 0) => k.sphere(r, x, y * S, z, m);
  // hind legs in mid stride, one foreleg straight, the other lifted and folded
  limb(0.72, 1.35, 0.9, 0.66, -0.24, 0.17, horse);
  limb(0.9, 0.66, 0.78, 0.02, -0.24, 0.1, horse);
  limb(0.6, 1.35, 0.42, 0.7, 0.24, 0.17, horse);
  limb(0.42, 0.7, 0.62, 0.04, 0.24, 0.1, horse);
  limb(-0.62, 1.3, -0.68, 0.65, -0.24, 0.14, horse);
  limb(-0.68, 0.65, -0.82, 0.02, -0.24, 0.1, horse);
  limb(-0.66, 1.35, -1.12, 0.98, 0.28, 0.14, horse);
  limb(-1.12, 0.98, -0.86, 0.52, 0.28, 0.1, horse);
  for (const [x, z] of [
    [0.76, -0.24],
    [0.6, 0.24],
    [-0.86, -0.24],
  ] as const)
    k.box(0.3, 0.14, 0.24, x - 0.05, 0, z, dk);
  // barrel, chest and rump
  k.add(new THREE.CylinderGeometry(0.42, 0.46, 1.3, 10), 0, 1.48 * S, 0, horse, { rot: [0, 0, Math.PI / 2] });
  ball(0.48, -0.58, 1.52, horse);
  ball(0.52, 0.62, 1.52, horse);
  // the neck arched high and the head drawn in to the chest
  limb(-0.62, 1.66, -1.1, 2.28, 0, 0.36, horse, 0, 0.74);
  ball(0.29, -1.16, 2.3, horse);
  limb(-1.2, 2.32, -1.62, 1.72, 0, 0.24, horse, 0, 0.66);
  for (const z of [-0.13, 0.13]) k.box(0.09, 0.26, 0.09, -1.24, 2.46 * S, z, horse, { rot: [0, 0, 0.35] });
  limb(-0.5, 2.0, -1.02, 2.58, 0, 0.13, mane);
  limb(-1.02, 2.58, -1.3, 2.42, 0, 0.11, mane);
  // the tail
  limb(1.02, 1.74, 1.34, 1.35, 0, 0.17, mane);
  limb(1.34, 1.35, 1.42, 0.62, 0, 0.2, mane, 0, 0.5);
  // saddle cloth, then the rider: legs long in the stirrups, breastplate, shoulders
  k.box(0.78, 0.5, 0.98, 0.1, 1.4 * S, 0, dk);
  for (const z of [-0.5, 0.5]) {
    limb(0.12, 1.98, -0.18, 1.5, z, 0.16, man);
    limb(-0.18, 1.5, -0.12, 0.92, z, 0.12, man);
    k.box(0.4, 0.14, 0.2, -0.24, 0.8 * S, z, man);
  }
  k.taper(0.5, 0.92, 0.6, [0.58, 0.78], 0.12, 1.88 * S, 0, man);
  for (const z of [-0.42, 0.42]) ball(0.19, 0.1, 2.56, man, z);
  // the near hand low on the reins; the far arm straight out, and the mace in it
  limb(0.06, 2.5, -0.2, 2.12, 0.46, 0.12, man);
  limb(-0.2, 2.12, -0.56, 2.14, 0.4, 0.1, man);
  limb(-0.56, 2.14, -1.5, 1.86, 0.3, 0.03, dk);
  limb(0.06, 2.56, -0.86, 2.62, -0.42, 0.13, man);
  limb(-0.8, 2.62, -1.42, 2.7, -0.42, 0.055, man);
  k.sphere(0.17, -1.56, 2.72 * S, -0.42, man, { squash: [1.5, 1, 1] });
  // head, moustache dark under it, the hair and the round cap
  k.sphere(0.25, 0.08, 2.98 * S, 0, man);
  k.box(0.12, 0.08, 0.24, -0.16, 2.88 * S, 0, dk);
  k.cyl(0.14, 0.28, 0.2, 0.12, 3.06 * S, 0, cloak, 8);
  // the cloak, falling from the shoulders over the horse's back
  k.box(0.14, 0.9, 0.96, 0.44, 1.95 * S, 0, cloak, { rot: [0, 0, 0.3] });
  k.box(0.14, 0.72, 1.12, 0.72, 1.62 * S, 0, cloak, { rot: [0, 0, 0.75] });
  if (snow) {
    k.box(0.4, 0.07, 0.7, 0.12, 2.64 * S, 0, toon(C.grey6));
    k.box(0.5, 0.07, 0.9, 0.86, 1.94 * S, 0, toon(C.grey6), { rot: [0, 0, -0.5] });
    k.box(0.5, 0.07, 0.3, -1.0, 2.66 * S, 0, toon(C.grey6), { rot: [0, 0, 0.6] });
  }
}

/**
 * The Zsolnay fountain (1912, set up 1930): nothing like a basin with a spout.
 * A dark stem on round steps carries a wide octagonal bowl; out of it stands a
 * block as tall as a man with an ox head on each side, and on that a little
 * open lantern under a scaled cap. All of it green-black eosin that catches
 * gold and blue. It stands in a round bed that keeps people off.
 */
export function oxFountain(k: Kit, x: number, z: number, winter: boolean) {
  const stone = toon(C.grey4);
  const eosin = toon(C.green1, { emissive: C.green0 });
  const sheen = toon(C.green3, { emissive: C.green0 });
  const gold = toon(C.brass2, { emissive: C.wood2 });
  const ox = toon(C.green5, { emissive: C.green1 });
  const snow = toon(C.grey6);
  const r = rng(1912);
  k.cyl(2.15, 2.2, 0.3, x, 0, z, stone, 22);
  k.cyl(1.98, 1.98, 0.06, x, 0.27, z, winter ? snow : toon(C.wood1), 22);
  if (!winter)
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2;
      const d = 1.2 + r() * 0.72;
      const px = x + Math.cos(a) * d;
      const pz = z + Math.sin(a) * d;
      // a gravel gap at the front, where the gardener gets in
      if (Math.abs(px - x) < 0.24 && pz > z) continue;
      const hue = i % 5 < 2 ? C.green3 : i % 5 === 2 ? C.dusk1 : i % 5 === 3 ? C.brass3 : C.red4;
      k.box(0.08, 0.14 + r() * 0.12, 0.08, px, 0.32, pz, toon(hue), { cast: false });
    }
  k.cyl(1.1, 1.16, 0.2, x, 0.3, z, stone, 18);
  k.cyl(0.92, 0.96, 0.16, x, 0.5, z, toon(C.grey5), 18);
  // stem and bowl
  k.cyl(0.66, 0.74, 0.9, x, 0.62, z, eosin, 8);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    k.box(0.14, 0.84, 0.14, x + Math.sin(a) * 0.68, 0.64, z + Math.cos(a) * 0.68, sheen, { rot: [0, a, 0] });
  }
  k.cyl(1.22, 0.8, 0.34, x, 1.5, z, eosin, 8);
  k.cyl(1.28, 1.24, 0.12, x, 1.84, z, sheen, 8);
  k.cyl(1.1, 1.1, 0.03, x, 1.95, z, winter ? snow : toon(C.blue2), 8);
  // the block with the four heads
  k.cyl(0.5, 0.62, 1.3, x, 1.9, z, eosin, 8);
  k.cyl(0.54, 0.54, 0.1, x, 3.0, z, sheen, 8);
  for (let i = 0; i < 4; i++) {
    k.push(x, 0, z, (i * Math.PI) / 2);
    k.box(0.36, 0.34, 0.3, 0, 2.3, 0.62, ox);
    k.box(0.24, 0.22, 0.2, 0, 2.14, 0.8, gold);
    for (const s of [-1, 1]) {
      k.box(0.07, 0.07, 0.03, s * 0.11, 2.48, 0.78, toon(C.ink1), { cast: false });
      k.box(0.24, 0.09, 0.09, s * 0.28, 2.56, 0.62, gold);
      k.box(0.09, 0.24, 0.09, s * 0.4, 2.58, 0.62, gold, { rot: [0, 0, s * -0.25] });
    }
    if (!winter) k.box(0.06, 0.3, 0.06, 0, 1.95, 0.92, toon(C.blue4), { cast: false });
    // shield of the town
    k.box(0.2, 0.24, 0.04, 0, 2.76, 0.5, gold, { cast: false });
    k.pop();
  }
  // the lantern and its cap of scales
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.cyl(0.06, 0.06, 0.42, x + Math.sin(a) * 0.3, 3.18, z + Math.cos(a) * 0.3, sheen, 5);
  }
  k.cyl(0.46, 0.4, 0.14, x, 3.6, z, gold, 8);
  k.cyl(0.26, 0.42, 0.34, x, 3.74, z, winter ? snow : toon(C.grey3), 8);
  k.cyl(0.04, 0.26, 0.42, x, 4.08, z, winter ? snow : toon(C.grey2), 8);
}
