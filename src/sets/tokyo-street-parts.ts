/**
 * What stands and drives about Shibuya crossing, at true size: 1.77 units to the
 * metre. Signs, lamps, taxis and buses, the dog, the telephone, the police box
 * and the way into the station. OWNER: the Tokyo lane.
 */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon, toonGradient } from "../engine/materials";
import { NO_OUTLINE } from "../engine/layers";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import * as T from "./tokyo-street-textures";

const WHITE = "#ffffff";

export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const litCache = new Map<string, THREE.Material>();
/** Painted walls that keep some of their own light: windows stay bright at night. */
export function lit(map: THREE.Texture, strength = 0.4) {
  const key = `${map.uuid}|${strength}`;
  let m = litCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      map,
      gradientMap: toonGradient(),
      emissive: WHITE,
      emissiveMap: map,
      emissiveIntensity: strength,
    });
    litCache.set(key, m);
  }
  return m;
}

/** Unlit artwork, pushed up so the tonemap leaves it its colours. */
export function shining(map: THREE.Texture, boost = 1.25) {
  const key = `glow|${map.uuid}|${boost}`;
  let m = litCache.get(key);
  if (!m) {
    const basic = new THREE.MeshBasicMaterial({ map });
    basic.color.setScalar(boost);
    litCache.set(key, (m = basic));
  }
  return m;
}

const sizeOf = (t: THREE.Texture) => t.image as { width: number; height: number };

/** How big one dot of lettering is drawn: a fifth of a unit reads right across the junction. */
export const DOT = 0.2;

/**
 * A lit board on a wall or a frame, its foot at y, leaning back a little so the
 * raised eye of the walking view meets it square. Returns its height.
 */
export function sign(k: Kit, map: THREE.Texture, x: number, y: number, z: number, dot = DOT, lean = 0.12, boost = 1.2) {
  const { width, height } = sizeOf(map);
  const w = width * dot;
  const h = height * dot;
  const rot: [number, number, number] = [-lean, 0, 0];
  k.box(w + 0.24, h + 0.24, 0.3, x, y - 0.12, z, toon(C.ink2), { rot, cast: false });
  k.add(new THREE.PlaneGeometry(w, h), x, y + h / 2 + 0.17 * lean, z + 0.17, shining(map, boost), { rot, cast: false });
  return h;
}

/** A sign that stands out from a wall over the pavement, readable from both ways along it. */
export function blade(k: Kit, map: THREE.Texture, x: number, y: number, z: number, dot = DOT) {
  const { width, height } = sizeOf(map);
  const w = width * dot;
  const h = height * dot;
  k.box(w + 0.24, h + 0.24, 0.5, x, y - 0.12, z, toon(C.ink2), { cast: false });
  k.panel(w, h, x, y + h / 2, z + 0.27, shining(map, 1.2));
}

/** Part of a drum standing up, its middle toward the camera: `w` wide, bowed out by `bow`. */
export function bowed(w: number, bow: number, h: number, seg = 14) {
  const r = (w * w) / (8 * bow) + bow / 2;
  const a = Math.asin(w / 2 / r);
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1, true, -a, a * 2);
  g.translate(0, h / 2, bow - r);
  return g;
}

/**
 * A house: painted storeys on the faces one can see, a parapet, something on the
 * roof. The texture repeats, so any height will do. `y0` is where the storeys start.
 */
export function house(
  k: Kit,
  [x0, x1, z0, z1]: readonly [number, number, number, number],
  y0: number,
  y1: number,
  tone: T.Tone,
  seed: number,
  strength = 0.5,
) {
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const wall = lit(T.storeys(tone, seed), strength);
  k.box(w, y1 - y0, d, cx, y0, cz, wall, { worldUV: [T.TILE.w, T.TILE.h], cast: false });
  k.box(w + 0.5, 0.7, d + 0.5, cx, y1, cz, toon(C.ink4), { cast: false });
  if (seed % 3 === 0) k.cyl(1.7, 1.7, 2.8, cx + w * 0.2, y1 + 0.7, cz, toon(C.grey1), 10, { cast: false });
  else if (seed % 3 === 1) k.box(w * 0.4, 3.2, d * 0.4, cx - w * 0.1, y1 + 0.7, cz, toon(C.grey0), { cast: false });
  else k.box(0.2, 7, 0.2, cx + w * 0.25, y1, cz, toon(C.grey2), { cast: false });
}

/** Shops with no name along the foot of a wall facing the camera. */
export function shops(k: Kit, x0: number, x1: number, z: number, seed: number, h = 7) {
  k.add(new THREE.PlaneGeometry(x1 - x0, h), (x0 + x1) / 2, h / 2, z, lit(T.shopRow(seed), 0.75), {
    worldUV: [44, h],
    cast: false,
  });
  k.box(x1 - x0, 0.3, 1.6, (x0 + x1) / 2, h, z + 0.6, toon(C.ink3), { cast: false });
}

/** The same along a wall that runs away from the camera; `face` is +1 if it looks toward +x. */
export function shopsAside(k: Kit, x: number, z0: number, z1: number, face: 1 | -1, seed: number, h = 7) {
  k.add(new THREE.BoxGeometry(0.2, h, z1 - z0), x, h / 2, (z0 + z1) / 2, lit(T.shopRow(seed), 0.75), {
    worldUV: [44, h],
    cast: false,
  });
  k.box(1.5, 0.3, z1 - z0, x + face * 0.7, h, (z0 + z1) / 2, toon(C.ink3), { cast: false });
}

// ---------------------------------------------------------------------------
// Street furniture
// ---------------------------------------------------------------------------

/** A road lamp, eleven units high, its arm over the road along x. */
export function lamp(k: Kit, x: number, z: number, arm: 1 | -1) {
  k.cyl(0.13, 0.22, 10.6, x, 0, z, toon(C.grey1), 8);
  k.cyl(0.32, 0.36, 0.8, x, 0, z, toon(C.grey0), 8);
  k.box(3.2, 0.16, 0.16, x + arm * 1.5, 10.5, z, toon(C.grey1));
  k.box(1.5, 0.3, 0.6, x + arm * 3.0, 10.3, z, toon(C.grey3));
  k.box(1.3, 0.1, 0.5, x + arm * 3.0, 10.22, z, glow(C.skin1, 2.4), { cast: false });
  k.collide(x, z, 0.5, 0.5);
}

/** A big street tree: zelkova, the trunk forking at a man's height and a half. */
export function tree(k: Kit, x: number, z: number, seed: number, h = 17) {
  const r = rng(seed);
  const bark = toon(C.wood2);
  k.cyl(0.4, 0.62, h * 0.32, x, 0, z, bark, 7);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r();
    k.cyl(0.12, 0.3, h * 0.42, x + Math.cos(a) * h * 0.09, h * 0.27, z + Math.sin(a) * h * 0.09, bark, 5, {
      rot: [Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42],
    });
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2;
    const up = r();
    const d = Math.sqrt(r()) * h * 0.32 * (1.1 - up * 0.6);
    k.sphere(
      h * (0.09 + r() * 0.05),
      x + Math.cos(a) * d,
      h * (0.5 + up * 0.42),
      z + Math.sin(a) * d,
      toon([C.green1, C.green2, C.green3][i % 3]!, { emissive: C.ink1 }),
      { squash: [1.15, 0.7, 1.05], cast: false },
    );
  }
  k.box(3, 0.24, 3, x, 0, z, toon(C.grey1));
  k.collide(x, z, 1.7, 1.7);
}

/** White railing along x or z, waist high. */
export function railing(k: Kit, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const m = toon(C.grey4);
  k.push((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0));
  const n = Math.max(1, Math.round(len / 3.5));
  for (let i = 0; i <= n; i++) k.box(0.16, 1.6, 0.16, -len / 2 + (len * i) / n, 0, 0, m);
  for (const y of [0.6, 1.05, 1.5]) k.box(len, 0.11, 0.11, 0, y, 0, m, { cast: false });
  k.collide(0, 0, len, 0.4);
  k.pop();
}

/** Stone posts with a chain between them, along x. */
export function chainPosts(k: Kit, x0: number, x1: number, z: number) {
  const n = Math.max(1, Math.round((x1 - x0) / 2.8));
  const gap = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) {
    k.cyl(0.28, 0.33, 1.15, x0 + i * gap, 0, z, toon(C.grey3), 8);
    k.sphere(0.28, x0 + i * gap, 1.15, z, toon(C.grey4), { squash: [1, 0.6, 1] });
    if (i < n)
      for (const [f, y] of [
        [0.17, 0.82],
        [0.5, 0.62],
        [0.83, 0.82],
      ] as const)
        k.box(gap / 3 + 0.06, 0.09, 0.09, x0 + (i + f) * gap, y, z, toon(C.grey4), { cast: false });
  }
  k.collide((x0 + x1) / 2, z, x1 - x0 + 0.5, 0.5);
}

/** A bed of clipped azalea in a stone kerb. */
export function hedge(k: Kit, x0: number, x1: number, z: number, seed: number) {
  const r = rng(seed);
  const leaf = toon(WHITE, { map: T.leaves(), emissive: C.green1 });
  k.box(x1 - x0, 0.3, 2.2, (x0 + x1) / 2, 0, z, toon(C.grey2));
  for (let x = x0 + 0.8; x < x1 - 0.4; x += 0.95)
    k.sphere(0.7 + r() * 0.2, x, 0.42, z + (r() - 0.5) * 0.4, leaf, {
      worldUV: [3, 3],
      squash: [1, 0.75, 0.85],
      cast: false,
    });
  k.collide((x0 + x1) / 2, z, x1 - x0, 2.2);
}

/**
 * The bronze Akita, no bigger than he is: a metre of dog on a plinth as high as a
 * man's chest. He sits in profile, looking to the station exit, one ear up and
 * the other fallen.
 */
export function hachiko(k: Kit) {
  const stone = toon(C.grey3);
  const bronze = toon(C.wood3, { emissive: C.wood0 });
  const shine = toon(C.brass1, { emissive: C.wood1 });
  k.box(4.6, 0.3, 3.6, 0, 0, 0, toon(C.grey2));
  k.box(2.7, 2.1, 1.9, 0, 0.3, 0, stone);
  k.box(2.95, 0.22, 2.1, 0, 2.4, 0, toon(C.grey4));
  k.box(1.5, 0.75, 0.06, 0, 1.0, 0.96, toon(C.brass0));
  for (let i = 0; i < 3; i++) k.box(1.1, 0.06, 0.03, 0, 1.2 + i * 0.17, 1.0, toon(C.brass3), { cast: false });
  const y = 2.6;
  const g = 1.42;
  const ball = (r: number, x: number, dy: number, z: number, m: THREE.Material, squash?: [number, number, number]) =>
    k.sphere(r * g, x * g, y + dy * g, z * g, m, { squash });
  /** A round limb from one point to another, in side view. */
  const limb = (x0: number, y0: number, x1: number, y1: number, z: number, r0: number, r1: number, m = bronze) =>
    k.add(
      new THREE.CylinderGeometry(r1 * g, r0 * g, Math.hypot(x1 - x0, y1 - y0) * g, 8),
      ((x0 + x1) / 2) * g,
      y + ((y0 + y1) / 2) * g,
      z * g,
      m,
      { rot: [0, 0, Math.atan2(x0 - x1, y1 - y0)] },
    );
  for (const z of [-0.18, 0.18]) {
    ball(0.25, -0.3, 0.23, z, bronze, [1.15, 1, 0.75]);
    limb(-0.3, 0.07, 0.02, 0.05, z * 1.35, 0.08, 0.07, shine);
  }
  limb(-0.3, 0.2, 0.06, 0.78, 0, 0.27, 0.25);
  ball(0.27, 0.09, 0.66, 0, bronze, [1, 1.2, 1]);
  limb(0.06, 0.76, 0.14, 1.1, 0, 0.25, 0.19);
  for (const z of [-0.13, 0.13]) {
    limb(0.24, 0.02, 0.2, 0.62, z, 0.07, 0.1);
    ball(0.08, 0.29, 0.05, z, shine, [1.4, 0.8, 1]);
  }
  ball(0.23, 0.18, 1.2, 0, shine, [1.05, 0.95, 1.05]);
  limb(0.3, 1.13, 0.5, 1.12, 0, 0.13, 0.1, shine);
  ball(0.05, 0.51, 1.17, 0, toon(C.ink1));
  for (const z of [-0.12, 0.12]) ball(0.035, 0.34, 1.26, z * 1.3, toon(C.ink1));
  k.cyl(0.0, 0.1 * g, 0.22 * g, 0.08 * g, y + 1.33 * g, -0.13 * g, bronze, 4);
  k.cyl(0.02, 0.1 * g, 0.18 * g, 0.1 * g, y + 1.3 * g, 0.19 * g, shine, 4, { rot: [1.5, 0, 0] });
  k.add(new THREE.TorusGeometry(0.13 * g, 0.075 * g, 5, 12, Math.PI * 1.7), -0.54 * g, y + 0.42 * g, 0, shine);
  k.collide(0, 0, 4.6, 3.6);
}

/** A green card telephone in its glass box, lit from the top. Origin at the middle of the floor. */
export function phoneBooth(k: Kit) {
  const frame = toon(C.grey5);
  const glass = toon(C.blue4, { transparent: true, opacity: 0.14, emissive: C.blue0 });
  k.box(2.1, 0.14, 2.0, 0, 0, 0, toon(C.grey2));
  for (const x of [-0.95, 0.95]) for (const z of [-0.9, 0.9]) k.box(0.13, 4.1, 0.13, x, 0.1, z, frame);
  for (const x of [-0.95, 0.95]) k.box(0.04, 3.7, 1.8, x, 0.3, 0, glass, { cast: false });
  k.box(1.9, 3.7, 0.04, 0, 0.3, -0.9, glass, { cast: false });
  k.box(1.9, 0.1, 0.1, 0, 2.1, -0.9, frame, { cast: false });
  k.box(2.2, 0.55, 2.1, 0, 4.1, 0, toon(C.green3));
  k.box(1.7, 0.08, 1.6, 0, 4.02, 0, glow(C.neonTealLt, 1.7), { cast: false });
  sign(k, T.board("電話", C.grey6, C.green3), 0, 4.62, 0.4, 0.085, 0);
  // the shelf, and the big green telephone with its handset and keys
  const green = toon(C.green5, { emissive: C.green2 });
  k.box(1.5, 0.1, 0.7, 0, 1.75, -0.5, toon(C.grey5));
  k.box(0.85, 0.95, 0.5, 0.12, 1.85, -0.58, green);
  k.box(0.2, 0.85, 0.24, -0.46, 1.95, -0.42, toon(C.green3, { emissive: C.green1 }));
  k.box(0.4, 0.34, 0.06, 0.2, 2.05, -0.32, toon(C.grey5), { cast: false });
  k.box(0.44, 0.16, 0.06, 0.18, 2.5, -0.32, glow(C.neonTealLt, 1.2), { cast: false });
  // the ring a paper cup has left
  k.cyl(0.14, 0.14, 0.02, -0.5, 1.86, -0.2, toon(C.wood4), 10, { cast: false });
  k.collide(0, 0, 2.1, 2.0);
}

/** The police box at the corner of the square: two storeys, its light always on. Front toward +z at z1. */
export function koban(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const w = x1 - x0;
  const d = z1 - z0;
  const wall = toon(C.grey4);
  k.box(w, 0.4, d, cx, 0, cz, toon(C.grey2));
  k.box(w, 9.6, d - 0.8, cx, 0.4, cz - 0.4, wall);
  for (const x of [x0 + 0.3, x1 - 0.3]) k.box(0.6, 5.4, 1, x, 0.4, z1 - 0.5, wall);
  k.box(w, 4.3, 0.8, cx, 5.7, z1 - 0.4, wall);
  // the office behind its glass, set back under the upper floor
  const gw = w - 1.2;
  k.panel(gw, 5.2, cx, 3.05, z1 - 0.76, shining(T.kobanFront(gw, 5.2), 0.9));
  k.box(w + 0.8, 0.3, d + 0.8, cx, 10, cz, toon(C.grey2));
  k.box(w + 0.3, 0.35, 1.6, cx, 5.6, z1 + 0.2, toon(C.blue1));
  // upstairs: a pair of windows, one dark
  for (const [dx, on] of [
    [-w * 0.26, true],
    [w * 0.26, false],
  ] as const) {
    k.box(w * 0.36, 2.0, 0.08, cx + dx, 7.5, z1 + 0.02, toon(C.grey2));
    k.box(w * 0.36 - 0.3, 1.7, 0.08, cx + dx, 7.65, z1 + 0.05, on ? glow(C.skin1, 1) : toon(C.blue0), { cast: false });
  }
  // the side toward the square
  k.box(0.08, 2.4, d * 0.5, x0 - 0.02, 2.2, cz, toon(C.blue2, { emissive: C.blue0 }), { cast: false });
  sign(k, T.board("交番", C.ink1, C.grey6), cx - w * 0.22, 5.95, z1 + 1.05, 0.1, 0);
  sign(k, T.board("KOBAN", C.grey6, C.blue1), cx + w * 0.23, 5.95, z1 + 1.05, 0.13, 0);
  // the red lamp over the door
  k.cyl(0.16, 0.24, 0.3, cx, 6.0, z1 + 0.9, toon(C.grey1), 8);
  k.sphere(0.42, cx, 6.6, z1 + 0.9, glow(C.red5, 2.4));
  // a noticeboard of faces, a bicycle rack's worth of cones
  k.box(2.2, 2.6, 0.12, x0 + 1.5, 1.3, z1 + 0.04, toon(C.green4));
  for (let i = 0; i < 6; i++)
    k.box(0.5, 0.7, 0.04, x0 + 0.8 + (i % 3) * 0.7, 1.6 + Math.floor(i / 3) * 1.1, z1 + 0.13, toon(C.grey6), {
      cast: false,
    });
  for (const dx of [0.7, 1.7]) {
    k.cyl(0.06, 0.34, 1.2, x1 + dx, 0, z1 - 0.6, toon(C.red5), 8);
    k.box(0.8, 0.08, 0.8, x1 + dx, 0, z1 - 0.6, toon(C.ink3));
  }
  k.collide(cx, cz, w, d);
}

/**
 * The station's side of the square: the way in under its canopy, gates and light
 * behind, the mosaic along the wall. The wall runs along z at x and looks to -x.
 */
export function stationExit(k: Kit, x: number, z0: number, z1: number) {
  const len = z1 - z0;
  const cz = (z0 + z1) / 2;
  k.push(x, 0, cz, -Math.PI / 2);
  // in this frame +z looks to the square and x runs along the wall
  const tile = toon(C.grey4);
  const mouth = 11;
  const m0 = -len / 2 + 4;
  // the hall behind the opening
  k.box(mouth, 0.1, 9, m0 + mouth / 2, 0, -4.5, toon(C.grey3, { emissive: C.grey1 }));
  k.box(mouth, 6.6, 0.3, m0 + mouth / 2, 0, -9, toon(C.grey5, { emissive: C.grey2 }));
  k.box(mouth, 0.3, 9, m0 + mouth / 2, 6.4, -4.5, toon(C.grey5));
  for (let i = 0; i < 3; i++)
    k.box(mouth - 1.5, 0.1, 0.35, m0 + mouth / 2, 6.3, -1.8 - i * 2.8, glow(C.light, 2), { cast: false });
  for (let i = 0; i < 6; i++) {
    const gx = m0 + 1.2 + i * 1.75;
    k.box(0.5, 1.8, 3.4, gx, 0, -5, toon(C.grey5));
    k.box(0.54, 0.08, 3.44, gx, 1.8, -5, toon(C.blue2));
    k.box(0.3, 0.06, 0.5, gx, 1.9, -3.7, glow(i === 3 ? C.red5 : C.neonTeal, 1.5), { cast: false });
  }
  // walls to either side, and the building over it all
  k.box(4, 6.6, 1, m0 - 2, 0, -0.5, tile);
  k.box(len - 4 - mouth, 6.6, 1, (m0 + mouth + len / 2) / 2, 0, -0.5, tile);
  k.box(len, 7.5, 9.6, 0, 6.7, -4.8, toon(C.grey3));
  k.box(len + 0.6, 0.5, 3, 0, 6.5, 0.9, toon(C.grey2));
  k.box(mouth + 1, 0.12, 0.3, m0 + mouth / 2, 6.3, 1.4, glow(C.light, 1.8), { cast: false });
  // white lattice on the wall above, as the department store over it had
  for (let i = 0; i < Math.floor(len / 2.2); i++)
    for (let j = 0; j < 3; j++)
      k.box(1.5, 1.5, 0.2, -len / 2 + 1.2 + i * 2.2, 7.8 + j * 2.1, 0.05, toon(C.grey5), {
        rot: [0, 0, Math.PI / 4],
        cast: false,
      });
  sign(k, T.board("ハチ公口", C.grey6, C.green3), m0 + mouth / 2, 7.1, 2.3, 0.17, 0);
  const mw = len - 5.5 - mouth;
  k.panel(mw, 5, m0 + mouth + 0.6 + mw / 2, 3.3, 0.03, lit(T.mosaic(), 0.6));
  k.pop();
}

// ---------------------------------------------------------------------------
// Vehicles
// ---------------------------------------------------------------------------

/** A boxy Tokyo saloon, nose toward +x: 7.4 long, 3 wide, 2.7 high. */
export function car(k: Kit, body: string, roof: string, taxi = false) {
  k.taper(7.4, 1.05, 3.0, [7.1, 2.8], 0, 0.55, 0, toon(body));
  k.box(7.45, 0.18, 3.06, 0, 0.82, 0, toon(C.grey4));
  k.taper(4.4, 1.0, 2.75, [3.1, 2.35, -0.1], -0.45, 1.6, 0, toon(C.ink3));
  k.taper(3.25, 0.16, 2.45, [3.0, 2.2], -0.55, 2.6, 0, toon(roof));
  for (const pz of [-1.27, 1.27]) {
    k.box(0.18, 1.02, 0.12, -0.6, 1.58, pz, toon(body), { rot: [pz * 0.15, 0, 0], cast: false });
    k.box(0.5, 0.1, 0.06, 0.4, 1.4, pz * 1.17, toon(C.grey5), { cast: false });
  }
  // the streets are wet: a line of sky on the screen and along the bonnet
  k.box(0.07, 0.95, 0.6, 1.3, 1.62, 0.5, toon(C.blue3), { rot: [0, 0, 0.6], cast: false });
  k.box(1.6, 0.06, 0.16, 2.7, 1.6, 0, toon(C.blue4), { cast: false });
  for (const wx of [-2.3, 2.35])
    for (const wz of [-1.4, 1.4]) {
      k.cyl(0.56, 0.56, 0.36, wx, 0.56 - 0.18, wz, toon(C.ink1), 10, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.26, 0.26, 0.4, wx, 0.56 - 0.2, wz, toon(C.grey4), 8, { rot: [Math.PI / 2, 0, 0] });
    }
  for (const wz of [-1.0, 1.0]) {
    k.box(0.1, 0.32, 0.62, 3.68, 1.0, wz, glow(C.light, 2.6), { cast: false });
    k.box(0.1, 0.32, 0.6, -3.68, 1.05, wz, glow(C.red4, 1.8), { cast: false });
  }
  if (taxi) {
    k.box(0.5, 0.4, 0.9, -0.5, 2.76, 0, glow(C.neonTealLt, 1.3), { cast: false });
    k.box(0.08, 0.24, 0.5, 1.55, 2.0, -0.7, glow(C.red5, 1.6), { cast: false });
  }
}

/** A city bus, nose toward +x: 19 long, 5.2 high, pale with a red band, every window lit. */
export function bus(k: Kit) {
  const L = 19;
  k.box(L, 4.2, 4.3, 0, 0.75, 0, toon(C.grey5));
  k.box(L + 0.06, 0.6, 4.36, 0, 1.4, 0, toon(C.red4));
  k.box(L - 1, 0.24, 3.8, 0, 4.95, 0, toon(C.grey4));
  k.box(3.4, 0.4, 2.4, -4, 5.1, 0, toon(C.grey3));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      k.box(2.1, 1.6, 0.08, -7.9 + i * 2.35, 2.75, s * 2.16, glow(C.skin0, 0.95), { cast: false });
    for (const x of [-7.6, -5.0, -3.1, 0.6, 2.2, 4.9]) {
      k.box(0.6, 0.9, 0.06, x, 2.75, s * 2.22, toon(C.ink4), { cast: false });
      k.box(0.36, 0.42, 0.06, x, 3.65, s * 2.22, toon(C.ink3), { cast: false });
    }
    k.box(1.5, 3.3, 0.08, 8.3, 0.95, s * 2.16, toon(C.blue1), { cast: false });
  }
  k.box(0.08, 2.1, 3.7, L / 2, 2.3, 0, toon(C.blue2, { emissive: C.blue0 }), { cast: false });
  k.box(0.1, 0.55, 2.9, L / 2, 4.3, 0, glow(C.brass3, 1.5), { cast: false });
  k.box(4.2, 0.62, 0.1, 5.4, 4.42, 2.17, glow(C.brass3, 1.2), { cast: false });
  for (const wx of [-5.6, 6.2])
    for (const wz of [-1.95, 1.95])
      k.cyl(0.85, 0.85, 0.5, wx, 0.85 - 0.25, wz, toon(C.ink1), 12, { rot: [Math.PI / 2, 0, 0] });
  for (const wz of [-1.5, 1.5]) {
    k.box(0.1, 0.4, 0.7, L / 2 + 0.02, 1.0, wz, glow(C.light, 2.6), { cast: false });
    k.box(0.1, 0.5, 0.5, -L / 2 - 0.02, 1.5, wz, glow(C.red4, 1.8), { cast: false });
  }
}

/** Everything a kit holds in two meshes: what takes the light, and what gives it. */
export function baked(kit: Kit) {
  const parts = {
    lit: { p: [] as number[], n: [] as number[], c: [] as number[] },
    own: { p: [] as number[], n: [] as number[], c: [] as number[] },
  };
  kit.build().traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = mesh.material as THREE.MeshToonMaterial | THREE.MeshBasicMaterial;
    const to = (m as THREE.MeshToonMaterial).isMeshToonMaterial ? parts.lit : parts.own;
    const pos = mesh.geometry.getAttribute("position");
    const nor = mesh.geometry.getAttribute("normal");
    for (let i = 0; i < pos.count; i++) {
      to.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      to.n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      to.c.push(m.color.r, m.color.g, m.color.b);
    }
  });
  const mesh = (b: { p: number[]; n: number[]; c: number[] }, m: THREE.Material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
    return new THREE.Mesh(g, m);
  };
  vehiclePaint ??= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), emissive: C.ink1 });
  vehicleLamps ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  const g = new THREE.Group();
  g.add(mesh(parts.lit, vehiclePaint), mesh(parts.own, vehicleLamps));
  return g;
}
let vehiclePaint: THREE.Material | undefined;
let vehicleLamps: THREE.Material | undefined;

/** Light lying on the wet road: added to what is there, never outlined. */
export function sheen(map: THREE.Texture, strength: number, alphaMap?: THREE.Texture) {
  const m = new THREE.MeshBasicMaterial({
    map,
    alphaMap: alphaMap ?? null,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  m.color.setScalar(strength);
  return m;
}

/** A pool of lamplight on the ground along +x from the origin, `len` long. */
export function beamAt(tint: string, len: number, wide: number, strength: number) {
  const g = new THREE.PlaneGeometry(len, wide);
  g.rotateX(-Math.PI / 2);
  g.translate(len / 2, 0, 0);
  const m = new THREE.Mesh(g, sheen(T.beam(tint), strength));
  m.layers.set(NO_OUTLINE);
  return m;
}

/**
 * A sign or a screen seen upside down in the wet at its foot, `w` wide and `d`
 * deep. A reflection runs from the thing to the eye: `lean` slants it that way.
 */
export function reflection(
  map: THREE.Texture,
  x: number,
  z: number,
  w: number,
  d: number,
  strength: number,
  seed: number,
) {
  const g = new THREE.PlaneGeometry(w, d);
  const uv = g.getAttribute("uv");
  // the foot of the sign lies nearest to it, and the ripples start there
  const mirrored = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) mirrored.set([uv.getX(i), 1 - uv.getY(i)], i * 2);
  g.setAttribute("uv", new THREE.BufferAttribute(mirrored, 2));
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, d / 2);
  const ripple = T.ripples(w, d, seed);
  ripple.repeat.set(1, -1);
  ripple.offset.set(0, 1);
  const mesh = new THREE.Mesh(g, sheen(map, strength, ripple));
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  mesh.layers.set(NO_OUTLINE);
  const lean = (eye: THREE.Vector3) => {
    const away = Math.max(8, eye.z - z);
    mesh.matrix.set(1, 0, (eye.x - x) / away, x, 0, 1, 0, 0.025, 0, 0, 1, z, 0, 0, 0, 1);
    mesh.matrixWorldNeedsUpdate = true;
  };
  lean(new THREE.Vector3(0, 11, 30));
  return { mesh, lean };
}
