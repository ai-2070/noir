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
import { NO_OUTLINE } from "../engine/PixelRenderer";
import { C } from "../engine/palette";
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
  const tyre = toon(C.ink1);
  const chrome = toon(C.grey4);
  k.box(3.9, 0.6, 1.8, 0, 0.36, 0, body);
  k.box(3.96, 0.14, 1.86, 0, 0.36, 0, toon(C.ink3));
  const cabin = opts.hatch ? { x: -0.5, w: 2.4 } : { x: -0.3, w: 1.9 };
  k.box(cabin.w, 0.62, 1.66, cabin.x, 0.96, 0, glass);
  for (const x of [cabin.x - cabin.w / 2 + 0.06, cabin.x, cabin.x + cabin.w / 2 - 0.06])
    k.box(0.12, 0.62, 1.7, x, 0.96, 0, body);
  k.box(cabin.w + 0.04, 0.14, 1.72, cabin.x, 1.56, 0, body);
  if (opts.snow) k.box(cabin.w - 0.2, 0.1, 1.5, cabin.x, 1.7, 0, toon(C.grey6));
  for (const x of [-1.3, 1.3]) {
    for (const z of [-0.86, 0.86]) {
      k.cyl(0.36, 0.36, 0.22, x, 0.36 - 0.11, z, tyre, 10, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.16, 0.16, 0.24, x, 0.36 - 0.12, z, chrome, 8, { rot: [Math.PI / 2, 0, 0] });
    }
  }
  for (const z of [-0.58, 0.58]) {
    k.box(0.06, 0.16, 0.36, 1.96, 0.66, z, toon(C.light));
    k.box(0.06, 0.16, 0.36, -1.96, 0.66, z, toon(C.red3));
  }
  k.box(0.08, 0.16, 0.6, 1.97, 0.46, 0, toon(C.grey5));
  if (opts.taxi) {
    k.box(0.7, 0.24, 0.4, cabin.x, 1.7, 0, glow(C.brass3, 1.2));
    k.box(3.9, 0.08, 1.84, 0, 0.72, 0, toon(C.brass2));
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
