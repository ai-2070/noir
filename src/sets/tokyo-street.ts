/**
 * Shibuya, an evening of August 2006: the scramble crossing in warm rain, seen
 * from Hachiko square toward the north-west. In front the square: the dog, the
 * telephone, the police box, the station exit at the right. Across the junction,
 * from the left: the round 109 tower at its fork, a noodle counter, a bookshop,
 * the mouth of Center-gai, the bowed glass front with the screen, a road going
 * north, 109-2 with its round corner, and shops under the railway. The order is
 * the real one; the distances are not, and the shops are invented. See
 * docs/reference/tokyo.md. OWNER: the Tokyo lane.
 */
import { OUTDOORS } from "./outdoors";
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon, toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/layers";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { shell } from "./shell";
import { BOTH_VIEWS, signPlate } from "./signs";
import { canopy, LOOKS, walker, type Walker } from "./tokyo-street-crowd";
import * as T from "./tokyo-street-textures";

const FRONT = 3;
/** Where the shopfronts stand. */
const ROW = -13.3;
const WHITE = "#ffffff";
/** The bowed glass building across the junction. */
const GLASS = { x: 3, w: 7.2, h: 13.6, bow: 1.1 } as const;
/** The railway: a point on it, and the way it runs, out of the picture at the front right. */
const RAIL = { x: 17, z: -13.3, ux: 0.625, uz: 0.781, turn: -0.896 } as const;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const litCache = new Map<string, THREE.Material>();
/** Painted walls that keep some of their own light: windows stay bright at night. */
function lit(map: THREE.Texture, strength = 0.4) {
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
function shining(map: THREE.Texture, boost = 1.25) {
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

/** A lettered board tipped back to the camera, its foot at (x, y, z). */
function nameboard(k: Kit, map: THREE.Texture, x: number, y: number, z: number, scale = 1) {
  k.push(x, y, z);
  signPlate(k, map, { lit: true, scale, tilt: BOTH_VIEWS });
  k.pop();
}

/** Lettering on a wall is hung this large: from the arrival view one texel is then one art pixel. */
const FAR = 1.36;

/** A vertical sign standing out from a wall. */
function blade(k: Kit, map: THREE.Texture, x: number, y: number, z: number) {
  const { width, height } = sizeOf(map);
  const w = (width / 16) * FAR;
  const h = (height / 16) * FAR;
  k.box(w + 0.1, h + 0.1, 0.3, x, y - 0.05, z, toon(C.ink2), { cast: false });
  k.panel(w, h, x, y + h / 2, z + 0.16, shining(map, 1.2));
}

/** A lit board flat on a wall, its foot at y. */
function wallSign(k: Kit, map: THREE.Texture, x: number, y: number, z: number, scale = FAR) {
  const { width, height } = sizeOf(map);
  const w = (width / 16) * scale;
  const h = (height / 16) * scale;
  k.box(w + 0.1, h + 0.1, 0.12, x, y - 0.05, z, toon(C.ink2), { cast: false });
  k.panel(w, h, x, y + h / 2, z + 0.07, shining(map, 1.15));
}

/** Part of a drum standing up, its middle toward the camera: `w` wide, bowed out by `bow`. */
function bowed(w: number, bow: number, h: number, seg = 14) {
  const r = (w * w) / (8 * bow) + bow / 2;
  const a = Math.asin(w / 2 / r);
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1, true, -a, a * 2);
  g.translate(0, h / 2, bow - r);
  return g;
}

// ---------------------------------------------------------------------------
// Things on the pavement
// ---------------------------------------------------------------------------

/** An umbrella held or hung: canopy at height `y`, seen from above. */
function umbrella(k: Kit, x: number, y: number, z: number, color: string | "vinyl", tilt = 0) {
  const clear = color === "vinyl";
  const m = clear
    ? toon(C.blue5, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, emissive: C.blue0 })
    : toon(color, { side: THREE.DoubleSide });
  k.add(new THREE.ConeGeometry(0.86, 0.38, 8, 1, true), x, y, z, m, { rot: [tilt, 0, 0] });
  k.box(0.06, 0.14, 0.06, x, y + 0.16, z, toon(C.ink2));
  k.box(0.05, 1.4, 0.05, x - 0.05, y - 1.25, z + 0.14, toon(C.grey4), { cast: false });
}

/** Where somebody stands still with an umbrella, to be hung once the set is built. */
type Held = { color: string; x: number; z: number };

/** Somebody standing still, under an umbrella or not. */
function waiting(k: Kit, held: Held[], look: (typeof LOOKS)[number], x: number, z: number, yaw: number, head = 0) {
  extra(k, { who: look.who, x, z, yaw, head, pose: "stand", recolor: look.recolor });
  if (look.umbrella) held.push({ color: look.umbrella, x, z });
  k.collide(x, z, 0.7, 0.7);
}

/** A boxy Tokyo saloon. `dir` is +1 nose toward +x, -1 toward -x. */
function car(k: Kit, x: number, z: number, dir: 1 | -1, body: string, roof: string, taxi = false, turn = 0) {
  k.push(x, 0, z, (dir === 1 ? 0 : Math.PI) + turn);
  k.taper(4.0, 0.62, 1.82, [3.82, 1.66], 0, 0.36, 0, toon(body));
  k.box(4.02, 0.1, 1.86, 0, 0.5, 0, toon(C.grey5));
  k.taper(2.45, 0.62, 1.66, [1.76, 1.42, -0.06], -0.25, 0.98, 0, toon(C.ink3));
  k.taper(1.86, 0.12, 1.48, [1.68, 1.3], -0.31, 1.6, 0, toon(roof));
  for (const pz of [-0.76, 0.76])
    k.box(0.11, 0.64, 0.1, -0.35, 0.97, pz, toon(body), { rot: [pz * 0.19, 0, 0], cast: false });
  // the streets are wet: a line of sky on the screen and along the bonnet
  k.box(0.05, 0.58, 0.34, 0.74, 0.99, 0.28, toon(C.blue3), { rot: [0, 0, 0.5], cast: false });
  k.box(0.9, 0.04, 0.09, 1.45, 0.98, 0, toon(C.blue4), { cast: false });
  for (const wx of [-1.35, 1.35])
    for (const wz of [-0.86, 0.86]) {
      k.cyl(0.36, 0.36, 0.24, wx, 0.36 - 0.12, wz, toon(C.ink1), 10, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.14, 0.14, 0.26, wx, 0.36 - 0.13, wz, toon(C.grey4), 8, { rot: [Math.PI / 2, 0, 0] });
    }
  for (const wz of [-0.55, 0.55]) {
    k.box(0.08, 0.18, 0.34, 2.0, 0.66, wz, glow(C.light, 2.6), { cast: false });
    k.box(0.08, 0.16, 0.4, -2.0, 0.68, wz, glow(C.red4, 1.8), { cast: false });
  }
  if (taxi) {
    k.box(0.55, 0.28, 0.3, -0.25, 1.72, 0, glow(C.neonTealLt, 1.3), { cast: false });
    // the fare flag in the windscreen
    k.box(0.06, 0.16, 0.3, 0.84, 1.36, -0.45, glow(C.red5, 1.6), { cast: false });
  }
  k.pop();
}

/** A city bus, nose toward +x: pale, a red band, every window lit. */
function bus(k: Kit) {
  const L = 7.6;
  k.box(L, 2.35, 2.2, 0, 0.42, 0, toon(C.grey5));
  k.box(L + 0.03, 0.34, 2.24, 0, 0.8, 0, toon(C.red4));
  k.box(L - 0.5, 0.1, 1.9, 0, 2.77, 0, toon(C.grey4));
  k.box(1.6, 0.2, 1.2, -1.4, 2.85, 0, toon(C.grey3));
  for (let i = 0; i < 6; i++) k.box(0.92, 0.82, 0.05, -3.1 + i * 1.08, 1.45, 1.1, glow(C.skin0, 0.95), { cast: false });
  // people strap-hanging against the light
  for (const x of [-2.9, -1.75, -0.9, 0.35, 1.3]) {
    k.box(0.26, 0.42, 0.03, x, 1.46, 1.14, toon(C.ink4), { cast: false });
    k.box(0.16, 0.18, 0.03, x, 1.88, 1.14, toon(C.ink3), { cast: false });
  }
  k.box(0.06, 1.15, 1.9, L / 2, 1.3, 0, toon(C.blue2, { emissive: C.blue0 }), { cast: false });
  k.box(0.07, 0.3, 1.5, L / 2, 2.4, 0, glow(C.brass3, 1.5), { cast: false });
  wallSign(k, T.board("渋谷駅", C.brass3, C.ink1), 0.6, 2.32, 1.12, 0.62);
  for (const wx of [-2.5, 2.4])
    for (const wz of [-1.02, 1.02])
      k.cyl(0.46, 0.46, 0.24, wx, 0.46 - 0.12, wz, toon(C.ink1), 10, { rot: [Math.PI / 2, 0, 0] });
  for (const wz of [-0.75, 0.75]) {
    k.box(0.08, 0.2, 0.36, L / 2, 0.66, wz, glow(C.light, 2.6), { cast: false });
    k.box(0.08, 0.24, 0.3, -L / 2, 0.8, wz, glow(C.red4, 1.8), { cast: false });
  }
}

/** Light lying on the wet road: added to what is there, never outlined. */
function sheen(map: THREE.Texture, strength: number, alphaMap?: THREE.Texture) {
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

/** A sign or a screen seen upside down in the road at its foot. */
function reflection(map: THREE.Texture, x: number, w: number, d: number, strength: number, seed: number) {
  const g = new THREE.PlaneGeometry(w, d);
  const uv = g.getAttribute("uv");
  // the foot of the sign lies nearest to it, and the ripples start there
  const mirrored = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) mirrored.set([uv.getX(i), 1 - uv.getY(i)], i * 2);
  g.setAttribute("uv", new THREE.BufferAttribute(mirrored, 2));
  const ripple = T.ripples(w, d, seed);
  ripple.repeat.set(1, -1);
  ripple.offset.set(0, 1);
  const mesh = new THREE.Mesh(g, sheen(map, strength, ripple));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.02, T.CROSSING.z0 + d / 2 + 0.05);
  return mesh;
}

/** A street lamp with a bent arm. */
function lamp(k: Kit, x: number, z: number, arm: 1 | -1) {
  k.cyl(0.09, 0.13, 4.6, x, 0, z, toon(C.grey1), 8);
  k.box(0.9, 0.09, 0.09, x + arm * 0.42, 4.5, z, toon(C.grey1));
  k.box(0.46, 0.18, 0.34, x + arm * 0.86, 4.36, z, toon(C.grey3));
  k.box(0.36, 0.06, 0.26, x + arm * 0.86, 4.32, z, glow(C.skin1, 2.4), { cast: false });
  k.collide(x, z, 0.3, 0.3);
}

/** The square's zelkova. */
function tree(k: Kit, x: number, z: number, seed: number) {
  const r = rng(seed);
  k.cyl(0.14, 0.24, 2.4, x, 0, z, toon(C.wood2), 7);
  k.box(1.5, 0.3, 1.5, x, 0, z, toon(C.grey1));
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 1.25;
    k.sphere(
      0.45 + r() * 0.35,
      x + Math.cos(a) * d,
      2.7 + r() * 1.4,
      z + Math.sin(a) * d * 0.7,
      toon([C.green1, C.green2, C.green3][i % 3]!),
      { squash: [1, 0.75, 1] },
    );
  }
  k.collide(x, z, 1.5, 1.5);
}

/**
 * The bronze Akita on his granite block, sitting in profile, looking to the
 * station exit. Heavy all over: a chest and neck as thick as the haunch, a big
 * level head with a short muzzle, one ear up and the other fallen.
 */
function hachiko(k: Kit) {
  const stone = toon(C.grey3);
  const bronze = toon(C.wood2, { emissive: C.wood0 });
  const shine = toon(C.brass0, { emissive: C.wood1 });
  k.box(2.1, 0.18, 1.6, 0, 0, 0, toon(C.grey2));
  k.box(1.6, 1.05, 1.15, 0, 0.18, 0, stone);
  k.box(1.75, 0.16, 1.3, 0, 1.23, 0, toon(C.grey4));
  k.panel(0.9, 0.46, 0, 0.76, 0.59, toon(C.brass0));
  // larger than life: he is what everyone looks for
  const y = 1.39;
  const g = 1.5;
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
  // haunches on the stone, hind paws forward
  for (const z of [-0.18, 0.18]) {
    ball(0.25, -0.3, 0.23, z, bronze, [1.15, 1, 0.75]);
    limb(-0.3, 0.07, 0.02, 0.05, z * 1.35, 0.08, 0.07, shine);
  }
  // back, chest and neck in one heavy slope
  limb(-0.3, 0.2, 0.06, 0.78, 0, 0.27, 0.25);
  ball(0.27, 0.09, 0.66, 0, bronze, [1, 1.2, 1]);
  limb(0.06, 0.76, 0.14, 1.1, 0, 0.25, 0.19);
  for (const z of [-0.13, 0.13]) {
    limb(0.24, 0.02, 0.2, 0.62, z, 0.07, 0.1);
    ball(0.08, 0.29, 0.05, z, shine, [1.4, 0.8, 1]);
  }
  // the head level, the muzzle short and blunt
  ball(0.23, 0.18, 1.2, 0, shine, [1.05, 0.95, 1.05]);
  limb(0.3, 1.13, 0.5, 1.12, 0, 0.13, 0.1, shine);
  ball(0.05, 0.51, 1.17, 0, toon(C.ink1));
  for (const z of [-0.12, 0.12]) ball(0.035, 0.34, 1.26, z * 1.3, toon(C.ink1));
  k.cyl(0.0, 0.1 * g, 0.22 * g, 0.08 * g, y + 1.33 * g, -0.13 * g, bronze, 4);
  k.cyl(0.02, 0.1 * g, 0.18 * g, 0.1 * g, y + 1.3 * g, 0.19 * g, shine, 4, { rot: [1.5, 0, 0] });
  // the tail curled up over the rump
  k.add(new THREE.TorusGeometry(0.13 * g, 0.075 * g, 5, 12, Math.PI * 1.7), -0.54 * g, y + 0.42 * g, 0, shine);
  k.collide(0, 0, 2.1, 1.6);
}

/** Stone posts with a chain between them, along x. */
function chainPosts(k: Kit, x0: number, x1: number, z: number) {
  const n = Math.max(1, Math.round((x1 - x0) / 1.5));
  const gap = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) {
    k.cyl(0.17, 0.2, 0.62, x0 + i * gap, 0, z, toon(C.grey3), 8);
    k.sphere(0.17, x0 + i * gap, 0.62, z, toon(C.grey4), { squash: [1, 0.6, 1] });
    if (i < n)
      for (const [f, dy] of [
        [0.25, 0.4],
        [0.5, 0.34],
        [0.75, 0.4],
      ] as const)
        k.box(gap / 4 + 0.05, 0.05, 0.05, x0 + (i + f) * gap, dy, z, toon(C.grey4), { cast: false });
  }
  k.collide((x0 + x1) / 2, z, x1 - x0 + 0.3, 0.3);
}

/** The station's side of the square: the way in, cut open, and the mosaic on its wall. */
function stationExit(k: Kit) {
  k.decal(5.4, 4.6, 19.2, 0.012, 0.7, toon(C.grey3, { emissive: C.grey0 }));
  for (let x = 17; x < 22; x += 0.9) k.decal(0.06, 4.6, x, 0.016, 0.7, toon(C.grey2));
  k.box(5.6, 2.6, 0.3, 19.3, 0, -1.65, toon(C.grey4));
  k.panel(5, 2.4, 19.2, 1.3, -1.48, lit(T.mosaic(), 0.6));
  k.box(5.6, 0.14, 0.5, 19.3, 2.6, -1.6, toon(C.grey5));
  k.box(4.8, 0.08, 0.1, 19.2, 2.45, -1.3, glow(C.light, 2), { cast: false });
  // the ticket gates, their arrows green and one of them a red bar
  for (let i = 0; i < 4; i++) {
    const x = 17.6 + i * 1.15;
    k.box(0.34, 0.95, 1.7, x, 0, 1.6, toon(C.grey5));
    k.box(0.36, 0.05, 1.72, x, 0.95, 1.6, toon(C.blue2));
    k.box(0.2, 0.02, 0.3, x, 1.0, 2.1, glow(i === 2 ? C.red5 : C.neonTeal, 1.5), { cast: false });
  }
  // the sign hangs low over the gates, so that the wall behind it is seen
  for (const x of [16.9, 21.5]) k.box(0.22, 1.5, 0.22, x, 0, 0.35, toon(C.grey4));
  nameboard(k, T.board("ハチ公口", C.grey6, C.green3), 19.2, 1.1, 0.4, 1.36);
}

/** The police box at the corner of the square. */
function koban(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const cx = (x0 + x1) / 2;
  const w = x1 - x0;
  const d = z1 - z0;
  const wall = toon(C.grey4);
  k.box(w, 2.9, d, cx, 0, (z0 + z1) / 2, wall);
  k.box(w + 0.4, 0.18, d + 0.4, cx, 2.9, (z0 + z1) / 2, toon(C.grey2));
  k.box(w - 0.5, 0.14, d - 0.5, cx, 3.08, (z0 + z1) / 2, toon(C.ink4));
  // the open door with the office light in it, and the map on the wall inside
  k.panel(1.15, 2.0, x0 + 0.85, 1.0, z1 + 0.01, shining(T.board(" ", C.grey6, C.skin1, C.grey2, 8), 1.15));
  k.box(0.12, 2.1, 0.12, x0 + 0.22, 0, z1 + 0.04, toon(C.grey2));
  k.box(0.12, 2.1, 0.12, x0 + 1.48, 0, z1 + 0.04, toon(C.grey2));
  k.panel(0.7, 0.55, x0 + 0.8, 1.35, z1 + 0.03, toon(C.green5));
  for (const [dx, dy] of [
    [-0.2, 0.1],
    [0.05, -0.05],
    [0.18, 0.14],
  ])
    k.panel(0.1, 0.06, x0 + 0.8 + dx!, 1.35 + dy!, z1 + 0.04, toon(C.red4));
  // a window and the counter
  k.panel(1.7, 1.0, x1 - 1.25, 1.55, z1 + 0.01, toon(C.blue5, { emissive: C.blue1 }));
  for (const dx of [-0.86, 0, 0.86]) k.box(0.07, 1.1, 0.06, x1 - 1.25 + dx, 1.0, z1 + 0.04, toon(C.grey2));
  nameboard(k, T.board("交番", C.ink1, C.grey6), cx - 0.1, 1.6, z1 + 0.05, 1.2);
  nameboard(k, T.board("KOBAN", C.grey6, C.blue1), cx - 0.1, 3.4, z1 - 0.3, 1.2);
  // the red lamp
  k.cyl(0.12, 0.16, 0.14, x0 + 0.85, 3.08, z1 - 0.2, toon(C.grey1), 8);
  k.sphere(0.2, x0 + 0.85, 3.36, z1 - 0.2, glow(C.red5, 2.4));
  k.collide(cx, (z0 + z1) / 2, w, d);
}

/** A green public telephone in its glass box, lit, the roof glazed too. */
function phoneBooth(k: Kit) {
  const frame = toon(C.grey5);
  const glass = toon(C.blue4, { transparent: true, opacity: 0.16, emissive: C.blue0 });
  k.box(1.3, 0.1, 1.2, 0, 0, 0, toon(C.grey2));
  k.box(1.1, 0.02, 1.0, 0, 0.1, 0, toon(C.blue4, { emissive: C.blue2 }), { cast: false });
  for (const x of [-0.58, 0.58]) for (const z of [-0.52, 0.52]) k.box(0.09, 2.5, 0.09, x, 0.1, z, frame);
  k.box(1.2, 2.2, 0.03, 0, 0.3, -0.52, glass, { cast: false });
  for (const x of [-0.58, 0.58]) k.box(0.03, 2.2, 1.0, x, 0.3, 0, glass, { cast: false });
  // a rim with no lid over it: the camera looks down into the booth, at the phone
  for (const z of [-0.54, 0.54]) k.box(1.3, 0.16, 0.14, 0, 2.6, z, frame, { cast: false });
  for (const x of [-0.6, 0.6]) k.box(0.14, 0.16, 0.96, x, 2.6, 0, frame, { cast: false });
  k.box(1.1, 0.05, 0.08, 0, 2.62, -0.42, glow(C.neonTealLt, 1.6), { cast: false });
  // the shelf, and the big green telephone with its handset and keys
  const green = toon(C.green5, { emissive: C.green2 });
  k.box(0.9, 0.09, 0.56, 0, 1.0, -0.18, toon(C.grey5));
  k.box(0.68, 0.56, 0.42, 0.06, 1.09, -0.22, green);
  k.box(0.2, 0.12, 0.62, -0.32, 1.44, -0.04, toon(C.green3, { emissive: C.green1 }));
  k.box(0.28, 0.06, 0.2, 0.14, 1.65, -0.14, toon(C.ink1), { cast: false });
  k.box(0.2, 0.06, 0.08, 0.14, 1.65, -0.34, glow(C.neonTealLt, 1.2), { cast: false });
  // on the far edge, where it does not cover the phone
  nameboard(k, T.board("電話", C.grey6, C.green3), 0, 2.76, -0.6, 1.0);
  k.collide(0, 0, 1.3, 1.2);
}

// ---------------------------------------------------------------------------
// The set
// ---------------------------------------------------------------------------

export const buildTokyoStreet: SetBuilder = () => {
  const k = new Kit();
  const { floor, frontRail } = shell(k);

  // ------------------------------------------------------------------ ground
  const pavers = toon(WHITE, { map: T.pavers() });
  const asphalt = toon(WHITE, { map: T.asphalt() });
  const cross = T.CROSSING;
  floor(-34, -15.4, -1.8, FRONT, pavers, 4);
  floor(-15.4, -10.8, -1.8, FRONT, asphalt, 4);
  floor(-10.8, 34, -1.8, FRONT, pavers, 4);
  floor(-34, 34, cross.z0, -1.8, asphalt, 4);
  floor(-34, 34, ROW, cross.z0, toon(WHITE, { map: T.kerbstones() }), 4);
  floor(-34, 34, -34, ROW, toon(C.ink2), 4);
  k.decal(
    cross.x1 - cross.x0,
    cross.z1 - cross.z0,
    (cross.x0 + cross.x1) / 2,
    0.006,
    (cross.z0 + cross.z1) / 2,
    lit(T.crossing(), 0.1),
  );
  const kerb = toon(C.grey2);
  for (const [x0, x1, z] of [
    [-34, -15.4, -1.8],
    [-10.8, 34, -1.8],
    [-34, 6.6, cross.z0],
    [9.4, 34, cross.z0],
  ] as const)
    k.box(x1 - x0, 0.05, 0.16, (x0 + x1) / 2, 0, z, kerb, { cast: false });
  for (const x of [-15.4, -10.8]) k.box(0.16, 0.05, 4.8, x, 0, 0.6, kerb, { cast: false });
  for (const x of [6.6, 9.4]) k.box(0.16, 0.05, 18, x, 0, -19, kerb, { cast: false });
  // the road going north, and its own strip of bars
  k.decal(2.8, 20, 8, 0.004, -20, asphalt, { worldUV: [4, 4] });
  k.decal(2.8, 1.9, 8, 0.01, -11.1, lit(T.zebra(2.8, 1.9), 0.1));
  // the side roads: stop lines and a centre line
  const paint = toon(C.grey4);
  k.decal(0.32, 3.8, -18.9, 0.008, -8, paint);
  k.decal(0.32, 3.8, 14.1, 0.008, -3.8, paint);
  for (const s of [-1, 1])
    for (let x = s < 0 ? 19.8 : 14.6; x < 33; x += 2.4) k.decal(1.3, 0.14, s * x, 0.008, -5.9, toon(C.brass2));
  // the raised yellow strip that leads the blind along the kerb, and in from the exit
  const tactile = toon(C.brass2, { emissive: C.brass0, emissiveIntensity: 0.5 });
  for (let x = -10.2; x < 16; x += 0.55) k.decal(0.46, 0.32, x, 0.012, -1.1, tactile);
  for (let x = 7.2; x < 17; x += 0.55) k.decal(0.46, 0.32, x, 0.012, 2.3, tactile);
  for (let z = -0.6; z < 2.2; z += 0.55) k.decal(0.32, 0.46, 7.0, 0.012, z, tactile);
  // water lying on the square, holding the neon
  for (const [x, z, w, d] of [
    [-8.6, 1.9, 1.5, 0.6],
    [0.6, 1.9, 1.9, 0.5],
    [3.9, 0.4, 1.2, 0.7],
    [8.6, 1.6, 1.4, 0.45],
    [-12.6, -0.4, 1.1, 0.5],
    [-2.0, -11.3, 1.4, 0.5],
    [-12.5, -11.4, 1.2, 0.55],
    [14.6, -11.0, 1.3, 0.45],
  ] as const) {
    for (const [dx, dz, sw, sd] of [
      [0, 0, 0.8, 0.6],
      [0.3, 0.14, 0.55, 0.45],
      [-0.32, -0.1, 0.5, 0.45],
      [0.08, -0.26, 0.45, 0.3],
    ] as const)
      k.decal(w * sw, d * sd * 1.4, x + dx * w, 0.016, z + dz * d, toon(C.blue0));
    k.decal(w * 0.3, 0.07, x - w * 0.1, 0.022, z - d * 0.14, toon(C.neonPink, { emissive: C.red2 }));
    k.decal(w * 0.16, 0.07, x + w * 0.2, 0.022, z + d * 0.14, toon(C.neonTeal, { emissive: C.blue1 }));
  }

  // the edge of the square: stone posts and a chain, open where people cross;
  // white railings everywhere else
  chainPosts(k, -5.8, -1.3, -1.5);
  const rail = toon(C.grey4);
  for (const [x0, x1, z] of [
    [13.7, 16.4, -1.65],
    [-34, -18.6, -1.65],
    [13.7, 18, -10.15],
    [-34, -18.4, -10.15],
  ] as const) {
    for (let x = x0; x <= x1 + 0.01; x += 1.1) k.box(0.09, 0.85, 0.09, x, 0, z, rail);
    for (const y of [0.45, 0.82]) k.box(x1 - x0, 0.07, 0.07, (x0 + x1) / 2, y, z, rail, { cast: false });
  }
  frontRail(-19, 16.8, FRONT);
  k.collide(0, ROW - 0.25, 68, 0.5);
  k.collide(-18.9, -5.5, 0.8, 19);
  k.collide(16.4, -5.5, 0.8, 19);
  k.collide(14.9, -5.9, 2.4, 8.2);

  // ----------------------------------------------------------------- traffic
  // the taxi at the square's kerb, its nose to the south
  car(k, -11.85, 0.65, 1, C.green4, C.green4, true, -Math.PI / 2);
  // its rear door has swung open by itself, onto the pavement
  k.box(0.09, 0.75, 1.0, -10.55, 0.4, -0.25, toon(C.green4), { rot: [0, 1.0, 0] });
  k.box(0.1, 0.34, 0.86, -10.55, 0.95, -0.25, toon(C.blue3), { rot: [0, 1.0, 0] });
  k.collide(-11.85, 0.65, 1.9, 4.1);
  car(k, -21.8, -3.6, -1, C.grey5, C.grey5);
  car(k, 21.4, -3.7, -1, C.grey3, C.grey3);
  // a second taxi waits to go north, its lamps lying on the wet road before it
  car(k, -14.15, 1.0, 1, C.red4, C.grey6, true, Math.PI / 2);
  // tail lamps up the road to the north
  for (const z of [-17, -20.5]) {
    k.box(1.6, 0.9, 2.6, 7.3, 0.25, z, toon(C.ink4), { cast: false });
    k.box(1.3, 0.5, 1.4, 7.3, 1.1, z, toon(C.ink3), { cast: false });
    for (const dx of [-0.6, 0.6]) k.box(0.3, 0.2, 0.06, 7.3 + dx, 0.7, z + 1.32, glow(C.red5, 2), { cast: false });
  }
  for (const z of [-18.5, -22]) tree(k, 9.2, z, 97 + z);

  // -------------------------------------------------------------- the square
  k.push(-3.0, 0, 0.5);
  hachiko(k);
  k.pop();
  // people who have agreed to meet at the dog
  const held: Held[] = [];
  waiting(k, held, LOOKS[1]!, -0.6, 0.0, -0.5, 0.3);
  waiting(k, held, LOOKS[5]!, 0.6, 0.7, -0.9);
  waiting(k, held, LOOKS[10]!, -5.2, -0.4, 0.7, -0.4);
  waiting(k, held, LOOKS[7]!, 5.0, 1.0, 0.1, 0.5);
  // a flip phone's little light in one hand
  k.box(0.16, 0.22, 0.05, -4.9, 1.95, 0.05, glow(C.neonTealLt, 1.4), { cast: false });

  k.push(9.3, 0, -0.55);
  phoneBooth(k);
  k.pop();
  // somebody's spent matches by its foot
  for (let i = 0; i < 5; i++)
    k.box(0.2, 0.025, 0.035, 10.15 + (i % 3) * 0.13, 0.02, -0.2 + i * 0.11, toon(C.wood7), { rot: [0, i * 1.3, 0] });

  koban(k, 11.6, 15.6, -1.3, 0.8);
  stationExit(k);

  // an umbrella stand somebody has put out for the ones left behind
  k.cyl(0.42, 0.36, 0.7, -6.9, 0, 2.35, toon(C.grey1), 10);
  for (let i = 0; i < 9; i++) {
    const x = -6.9 + Math.cos(i * 2.4) * 0.22;
    const z = 2.35 + Math.sin(i * 2.4) * 0.22;
    const tilt: [number, number, number] = [Math.sin(i * 2.4) * 0.14, 0, -Math.cos(i * 2.4) * 0.14];
    k.cyl(0.11, 0.04, 1.25, x, 0.45, z, toon(i % 4 ? C.blue5 : C.blue3, { emissive: C.blue0 }), 7, { rot: tilt });
    k.box(0.07, 0.24, 0.07, x, 1.7, z, toon(C.grey6));
  }
  k.collide(-6.9, 2.35, 0.85, 0.85);

  lamp(k, -9.6, -1.4, 1);
  lamp(k, 8.2, -1.4, -1);
  lamp(k, -14.6, -10.4, 1);
  tree(k, -20.4, 0.8, 91);

  // ----------------------------------------------------- across the crossing
  /** A shop: its body, its painted front and a parapet. */
  const house = (x0: number, x1: number, h: number, map: THREE.Texture, side: string, glowing = 0.45, back = -19) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w - 0.02, h, ROW - back, cx, 0, (ROW + back) / 2, toon(side));
    k.panel(w - 0.06, h, cx, h / 2, ROW + 0.012, lit(map, glowing));
    k.box(w, 0.16, 0.45, cx, h, ROW - 0.05, toon(C.ink4));
    for (const x of [x0 + 0.08, x1 - 0.08]) k.box(0.16, h, 0.18, x, 0, ROW + 0.02, toon(C.ink3));
  };
  /** The floors over a shop, and its roof. */
  const upper = (x0: number, x1: number, y0: number, y1: number, map: THREE.Texture, back = -18) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w - 0.04, y1 - y0, ROW - back, cx, y0, (ROW + back) / 2, toon(C.ink4));
    k.panel(w - 0.08, y1 - y0, cx, (y0 + y1) / 2, ROW + 0.014, lit(map, 0.5));
    k.box(w, 0.18, ROW - back + 0.2, cx, y1, (ROW + back) / 2, toon(C.ink3));
  };

  // --- the round tower at the fork of two roads
  {
    const x = -17.4;
    const z = -18.6;
    const r = 2.5;
    const h = 14.4;
    // both roads go on past it, up the hill
    k.decal(3.0, 15, -20.9, 0.006, -20.4, asphalt, { worldUV: [4, 4], rot: [0, 0, 0.12] });
    k.decal(2.2, 15, -14.2, 0.006, -20.4, asphalt, { worldUV: [4, 4], rot: [0, 0, -0.1] });
    const drum = new THREE.CylinderGeometry(r, r, h - 3.2, 28, 1, true);
    k.add(drum, x, 3.2 + (h - 3.2) / 2, z, lit(T.cylinder(2 * Math.PI * r, h - 3.2), 0.6), {
      // turned a little to face the square
      rot: [0, Math.PI + 0.45, 0],
      cast: false,
    });
    k.cyl(r + 0.1, r + 0.1, 0.3, x, h, z, toon(C.grey5), 28, { cast: false });
    k.cyl(r - 0.6, r - 0.6, 0.3, x, h + 0.3, z, toon(C.grey2), 28, { cast: false });
    // its two flanks run back from the drum
    for (const s of [-1, 1]) {
      k.push(x + s * 2.3, 0, z - 3.6, s * 0.42);
      k.box(2.2, 11.2, 7, 0, 0, 0, toon(C.grey4), { cast: false });
      k.pop();
    }
    // glass doors at the foot, steps, and everybody going in
    k.cyl(r - 0.25, r - 0.25, 3.2, x, 0, z, toon(C.skin1, { emissive: C.wood4 }), 28, { cast: false });
    k.cyl(r + 0.35, r + 0.35, 0.26, x, 2.95, z, toon(C.grey6), 28, { cast: false });
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.34;
      k.box(0.12, 3, 0.12, x + Math.sin(a) * (r - 0.1), 0, z + Math.cos(a) * (r - 0.1), toon(C.grey2), { cast: false });
    }
    k.cyl(r + 0.9, r + 1.0, 0.16, x, 0, z, toon(C.grey3), 28);
  }

  // --- the noodle counter, and four floors of other people's business over it
  house(-13.8, -9.6, 4.6, T.ramenFront(), C.wood1, 0.55);
  upper(-13.8, -9.6, 4.76, 11.2, T.block(21, 4.2, 6.4, "dark"));
  nameboard(k, T.board("ラーメン", C.grey6, C.red3), -11.7, 2.85, ROW + 0.1, 1.15);
  for (const x of [-13.4, -10.0]) {
    k.cyl(0.32, 0.32, 0.8, x, 1.55, ROW + 0.45, glow(C.red5, 1.15), 10);
    for (const y of [1.55, 2.3]) k.cyl(0.24, 0.24, 0.08, x, y, ROW + 0.45, toon(C.ink2), 10);
  }
  // the cloth over the door, cut in four
  for (let i = 0; i < 4; i++)
    k.box(0.66, 0.5, 0.05, -12.75 + i * 0.7, 1.75, ROW + 0.3, toon(C.red2, { emissive: C.red1 }), { cast: false });
  wallSign(k, T.board("居酒屋", C.light, C.red3), -11.4, 5.2, ROW + 0.1);
  wallSign(k, T.board("寿司", C.ink1, C.grey6), -11.0, 7.0, ROW + 0.1);
  wallSign(k, T.board("喫茶", C.light, C.green3), -11.2, 8.8, ROW + 0.1);
  blade(k, T.blade("カラオケ", C.light, C.neonPink, C.ink1), -13.5, 5.6, ROW + 0.4);

  // --- the second-hand bookshop, its stock out under an awning
  house(-9.6, -5.0, 4.6, T.bookFront(), C.wood2, 0.35);
  upper(-9.6, -5.0, 4.76, 9.6, T.block(23, 4.6, 4.8, "tile"));
  for (let i = 0; i < 9; i++)
    k.box(0.49, 0.08, 0.9, -9.3 + i * 0.5, 2.55, ROW + 0.42, toon(i % 2 ? C.green2 : C.green3), { rot: [0.3, 0, 0] });
  nameboard(k, T.board("古本", C.grey6, C.green2), -6.9, 2.75, ROW + 0.55, 1.36);
  {
    const x = -8.5;
    const z = ROW + 0.62;
    k.box(1.7, 0.9, 0.75, x, 0, z, toon(C.wood4));
    k.box(1.8, 0.08, 0.85, x, 0.9, z, toon(C.wood5));
    const spines = [C.red3, C.green3, C.blue2, C.brass1, C.grey4, C.wood6, C.grey6];
    const r = rng(61);
    for (let px = x - 0.78; px < x + 0.75;) {
      const w = 0.09 + r() * 0.09;
      k.box(w, 0.32 + r() * 0.14, 0.5, px + w / 2, 0.98, z - 0.05, toon(spines[Math.floor(r() * spines.length)]!));
      px += w + 0.015;
    }
    // a bundle tied with string, and a lamp over the lot
    k.box(0.6, 0.34, 0.4, x + 0.45, 0, z + 0.55, toon(C.grey5));
    k.box(0.05, 0.36, 0.42, x + 0.45, 0, z + 0.55, toon(C.wood3));
    k.box(0.4, 0.08, 0.14, x, 2.3, z + 0.1, glow(C.skin1, 2.2), { cast: false });
    k.collide(x, z, 1.8, 0.85);
  }
  // the smaller, curved screen over it, and a board of adverts on the roof
  k.push(-7.3, 5.3, ROW);
  k.add(bowed(3.9, 0.5, 2.9), 0, 0, 0.05, toon(C.ink2), { cast: false });
  k.add(bowed(3.5, 0.46, 2.4), 0, 0.25, 0.16, shining(T.hoarding("face"), 1.2), { cast: false });
  k.pop();
  for (const [y, h, c] of [
    [10.0, 1.5, C.blue3],
    [11.5, 1.5, C.green4],
  ] as const)
    k.box(3.8, h, 0.3, -7.3, y, ROW - 0.3, glow(c, 0.95), { cast: false });
  wallSign(k, T.board("お茶", C.light, C.green4, C.green4), -7.3, 11.6, ROW - 0.1);
  k.box(3.1, 0.24, 0.05, -7.3, 10.6, ROW - 0.13, glow(C.light, 1.2), { cast: false });

  // --- the mouth of Center Street: an arch, and lights going away up it
  {
    const xa = -5.0;
    const xb = -0.6;
    const cx = (xa + xb) / 2;
    k.decal(xb - xa, 9, cx, 0.01, ROW - 4.5, toon(C.ink4));
    for (const x of [xa + 0.3, xb - 0.3]) {
      k.box(0.24, 3.7, 0.24, x, 0, ROW + 0.3, toon(C.grey3));
      k.sphere(0.2, x, 3.9, ROW + 0.3, glow(C.brass3, 1.8));
    }
    k.box(xb - xa - 0.4, 0.16, 0.16, cx, 3.4, ROW + 0.3, toon(C.grey3));
    nameboard(k, T.board("センター街", C.grey6, C.red3, C.brass2), cx, 3.5, ROW + 0.35, 1.12);
    for (let i = 0; i < 5; i++) {
      const z = ROW - 1.0 - i * 1.6;
      for (const side of [xa + 0.3, xb - 0.3]) {
        const c = [C.neonPink, C.neonTeal, C.brass3, C.blue4, C.red5][(i + (side < cx ? 0 : 2)) % 5]!;
        k.box(0.34, 1.1, 0.7, side, 1.3 + (i % 3) * 0.5, z, glow(c, 1.15), { cast: false });
      }
      k.box(0.14, 0.14, 0.14, cx, 2.9, z, glow(C.skin1, 2.2), { cast: false });
      k.decal(1.6, 0.5, cx, 0.02, z, toon(C.wood3, { emissive: C.wood1 }));
    }
    blade(k, T.blade("占い", C.light, C.dusk0, C.ink1), xa + 0.75, 5.4, ROW - 1.4);
    k.panel(xb - xa, 4.6, cx, 2.3, ROW - 9, shining(T.block(7, 4, 5, "dark"), 1.1));
    // people going away up the street under their umbrellas
    for (const [x, z, c] of [
      [-3.9, ROW - 2.2, C.red4],
      [-2.1, ROW - 3.8, C.ink2],
      [-3.2, ROW - 5.6, "vinyl"],
      [-1.8, ROW - 6.8, C.blue3],
    ] as const) {
      k.box(0.55, 1.5, 0.35, x, 1.1, z, toon(C.ink5));
      k.box(0.34, 1.1, 0.25, x, 0, z, toon(C.ink2));
      umbrella(k, x, 3.0, z, c);
    }
  }

  // --- the bowed glass front with the screen
  {
    const { x, w, h, bow } = GLASS;
    k.box(w, h - 0.3, 5, x, 0, ROW - 2.5, toon(C.blue0));
    k.add(bowed(w, bow, h, 18), x, 0, ROW, lit(T.glassFront(w + 0.5, h), 0.6), { cast: false });
    // the roof of the bow, and the kerb it stands on
    for (const [y, c] of [
      [h - 0.4, C.ink3],
      [2.72, C.grey5],
    ] as const)
      k.add(bowed(w + 0.15, bow + 0.1, 0.24, 18), x, y, ROW, toon(c), { cast: false });
    k.add(bowed(6.7, 0.8, 4.35), x, 2.78, ROW + bow - 0.72, toon(C.ink1, { side: THREE.DoubleSide }), { cast: false });
    // the two bars of white light that lean in to its top corners
    for (const s of [-1, 1])
      k.box(0.2, 2.6, 0.2, x + s * 3.3, h - 2.8, ROW + 0.35, glow(C.light, 1.6), { cast: false, rot: [0, 0, s * 0.4] });
    k.collide(x, ROW + bow / 2, w * 0.72, bow);
  }

  // --- 109-2: the paper shop at its foot, the round corner over that
  house(9.4, 14.2, 4.6, T.paperFront(), C.wood4, 0.45);
  nameboard(k, T.board("和紙", C.ink1, C.grey6, C.wood2), 12.5, 2.95, ROW + 0.1, 1.36);
  for (let i = 0; i < 2; i++)
    k.box(0.52, 0.66, 0.05, 12.65 + i * 0.56, 1.7, ROW + 0.22, toon(C.grey6, { emissive: C.grey1 }), { cast: false });
  // a paper lantern, the shop's own wares
  k.cyl(0.34, 0.34, 0.86, 9.95, 1.55, ROW + 0.5, glow("#e9b46a", 1.2), 12);
  for (const y of [1.55, 2.36]) k.cyl(0.26, 0.26, 0.08, 9.95, y, ROW + 0.5, toon(C.ink2), 12);
  {
    const top = 12.6;
    upper(11.6, 14.2, 4.76, 11.4, T.block(24, 2.6, 6.6, "dark"), -20);
    k.box(2.2, 6.2, 6, 10.6, 4.76, ROW - 3.4, toon(C.grey5), { cast: false });
    k.add(bowed(3.4, 1.5, top - 4.76, 16), 11.0, 4.76, ROW - 0.6, lit(T.roundCorner(4.9, top - 4.76), 0.6), {
      rot: [0, -0.34, 0],
      cast: false,
    });
    k.cyl(1.5, 1.5, 0.14, 11.0, top - 0.1, ROW - 0.7, toon(C.grey4), 18, { cast: false });
    // the wire crown, and the zigzag of light along the roof
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      k.box(0.08, 1.3, 0.08, 11.0 + Math.sin(a) * 1.3, top, ROW - 0.7 + Math.cos(a) * 1.3, toon(C.grey5), {
        cast: false,
      });
    }
    for (const y of [top + 0.6, top + 1.25])
      k.add(new THREE.TorusGeometry(1.3, 0.06, 4, 18), 11.0, y, ROW - 0.7, toon(C.grey6), {
        rot: [Math.PI / 2, 0, 0],
        cast: false,
      });
    for (let i = 0; i < 6; i++)
      k.box(0.09, 0.62, 0.09, 12.0 + i * 0.42, 11.5, ROW + 0.05, glow(C.blue5, 1.6), {
        cast: false,
        rot: [0, 0, i % 2 ? 0.7 : -0.7],
      });
    // the dark screen beside it, and the column of little signs
    k.box(1.7, 1.5, 0.16, 12.9, 7.4, ROW + 0.1, toon(C.ink1), { cast: false });
    k.panel(0.8, 6.0, 13.75, 7.9, ROW + 0.24, shining(T.signColumn(), 1.05));
  }

  // --- the pachinko hall in the arches under the railway
  k.box(5.9, 4.7, 2.4, 17.2, 0, ROW - 1.2, toon(C.grey0));
  k.panel(5.8, 4.7, 17.2, 2.35, ROW + 0.012, lit(T.pachinkoFront(), 0.62));
  k.box(6, 0.16, 0.45, 17.2, 4.7, ROW - 0.05, toon(C.ink4));
  nameboard(k, T.board("パチンコ", C.brass3, C.red3, C.brass2), 16.2, 2.6, ROW + 0.15, 1.02);
  for (let i = 0; i < 7; i++)
    k.box(0.16, 0.16, 0.1, 14.5 + i * 0.92, 2.5, ROW + 0.14, glow(i % 2 ? C.brass3 : C.neonPinkLt, 2), { cast: false });
  // little pines in pots, congratulating the new machines
  for (const x of [14.75, 19.4]) {
    k.cyl(0.24, 0.18, 0.45, x, 0, ROW + 0.45, toon(C.blue2), 8);
    k.sphere(0.34, x, 0.72, ROW + 0.45, toon(C.green3), { squash: [1, 1.2, 1] });
  }

  // people on the far pavement
  waiting(k, held, LOOKS[4]!, -13.4, -11.4, 2.7);
  waiting(k, held, LOOKS[9]!, 5.9, -11.2, 3.0);
  waiting(k, held, LOOKS[2]!, 14.2, -11.6, -2.6);

  // --------------------- the railway, crossing the road on the station's side
  k.push(RAIL.x, 0, RAIL.z, RAIL.turn);
  {
    const [a, b] = [-13, 30];
    const [cx, w] = [(a + b) / 2, b - a];
    const girder = toon(C.green5, { emissive: C.green1 });
    k.box(w, 0.9, 2.2, cx, 5.3, 0, girder, { cast: false });
    k.box(w, 0.12, 2.5, cx, 6.2, 0, toon(C.grey3), { cast: false });
    k.box(w, 0.12, 2.4, cx, 5.2, 0, toon(C.grey2), { cast: false });
    for (let x = a; x < b; x += 1.6) k.box(0.1, 0.9, 0.06, x, 5.3, 1.12, toon(C.green4), { cast: false });
    for (const z of [-0.45, 0.45]) k.box(w, 0.06, 0.1, cx, 6.32, z, toon(C.blue4), { cast: false });
    for (let x = a; x < b; x += 3.4) k.box(0.05, 2.4, 0.05, x, 6.3, -1.1, toon(C.grey1), { cast: false });
    k.box(w, 0.04, 0.04, cx, 8.65, -1.1, toon(C.grey1), { cast: false });
    // on steel legs where it steps over the road
    for (const x of [-9, 8.6])
      for (const z of [-0.8, 0.8]) k.box(0.4, 5.2, 0.4, x, 0, z, toon(C.grey2), { cast: false });
    const name = T.board("ＪＲ 渋谷駅", C.green2, C.grey6, C.grey6);
    const { width, height } = sizeOf(name);
    k.panel((width / 16) * 1.3, (height / 16) * 1.05, 0.3, 5.75, 1.17, shining(name, 1.05));
  }
  k.pop();

  // ------------------------------------------------------ the blocks behind
  for (const [x0, x1, h, tone, seed] of [
    [-34, -27, 12, "dark", 11],
    [-27, -21, 10, "grey", 12],
    [-13, -7.5, 10.5, "tile", 13],
    [-7.5, -1, 9, "dark", 14],
    [-1, 5, 10.5, "grey", 15],
    [5, 12, 11.5, "tile", 16],
    [12, 17, 13.5, "dark", 17],
    [17, 24, 11, "grey", 18],
    [24, 34, 13, "tile", 19],
    [-21, -13, 8.5, "dark", 20],
  ] as const) {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w - 0.1, h, 2.4, cx, 0, -27, toon(C.ink3), { cast: false });
    k.panel(w - 0.2, h, cx, h / 2, -25.78, lit(T.block(seed, w, h, tone), 0.6));
    k.box(w - 0.1, 0.2, 2.5, cx, h, -27, toon(C.ink4), { cast: false });
    // water tank or mast on the roof
    if (seed % 2) k.cyl(0.6, 0.6, 1.0, cx + 1, h + 0.2, -26.8, toon(C.grey1), 10, { cast: false });
    else k.box(0.07, 1.8, 0.07, cx - 1, h, -26.4, toon(C.grey2), { cast: false });
  }
  for (const [kind, x, y] of [
    ["beer", -3.9, 11.6],
    ["drug", 20.2, 11.6],
  ] as const) {
    for (const dx of [-2.4, 2.4]) k.box(0.12, 0.8, 0.12, x + dx, y - 0.4, -25.9, toon(C.grey1), { cast: false });
    k.panel(104 / 17.5, 44 / 17.5, x, y + 1.4, -25.6, shining(T.hoarding(kind), 1.2));
    for (const dx of [-2, 0, 2]) k.box(0.3, 0.1, 0.5, x + dx, y + 2.8, -25.4, glow(C.light, 1.8), { cast: false });
  }

  // the sky
  k.panel(T.SKY.w, T.SKY.h, 0, T.SKY.y0 + T.SKY.h / 2, -34, shining(T.sky(), 1.1));

  // ------------------------------------------------------------------- spots
  k.spot("crossing", 0, 0.3, -5.6, { reach: 3 });
  k.spot("hachiko", -3.0, 3.9, 0.5, { reach: 2.8 });
  k.spot("umbrellas", -6.9, 1.2, 2.35, { reach: 2.2 });
  k.spot("booth", 9.3, 2.0, -0.4, { reach: 2.6 });
  k.spot("koban_officer", 10.9, 0, 1.6, { face: -0.55, reach: 2.8 });
  k.spot("taxi", -11.0, 1.5, 0.6, { reach: 3.2 });
  k.spot("sato", -9.5, 0, -0.7, { face: 0.6 });
  k.spot("ramen", -11.7, 2.2, -12.7, { reach: 2.6 });
  k.spot("bookstall", -8.5, 1.6, -12.2, { reach: 2.6 });
  k.spot("bookseller", -5.9, 0, -12.1, { face: 0.25, reach: 2.8 });
  k.spot("screen", 3, 3.6, -12, { reach: 3 });
  k.spot("arch", -2.8, 2.2, -12.8, { reach: 2.6 });
  k.spot("paperseller", 10.9, 0, -12.0, { face: -0.2, reach: 2.8 });
  k.spot("pachinko", 15.6, 2.4, -12.6, { reach: 2.8 });

  // ------------------------------------------------------------------- light
  // the glow of the whole city off the low cloud, throwing soft-edged shadows toward the signs
  const aim = v(0, 0, -7);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(v(-0.35, 0.74, 0.55).normalize(), 42),
    target: aim,
    color: "#9fb0ee",
    intensity: 1.0,
    distance: 0,
    decay: 0,
    angle: 0.6,
    shadow: true,
  });
  const point = (
    x: number,
    y: number,
    z: number,
    color: string,
    intensity: number,
    distance: number,
    more: { shadow?: boolean; flicker?: "neon" | "bulb"; seed?: number; decay?: number } = {},
  ) => k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.4, ...more });
  point(3, 4.4, -10.2, "#8fe8ff", 18, 13);
  point(16.4, 3.6, -11.4, "#ff6a9a", 15, 10, { flicker: "neon", seed: 10 });
  point(-11.8, 2.6, -11.6, "#ffab5a", 12, 8, { flicker: "bulb", seed: 3 });
  point(-7.4, 2.6, -11.7, "#ffc27a", 9, 7);
  point(11.8, 2.4, -11.7, "#ffd59a", 9, 7, { flicker: "bulb", seed: 7 });
  point(-16.6, 7.5, -14.6, "#ffd9d0", 11, 12);
  point(-2.8, 3.2, -12.4, "#ff9a7a", 7, 6);
  point(-8.6, 4.2, -0.9, "#ffd59a", 11, 9);
  point(5.5, 4.2, -1.0, "#ffd59a", 12, 9);
  point(11.2, 2.7, 2.0, "#ffe2b0", 9, 7, { shadow: true });
  point(18.8, 2.6, 0.9, "#fff1d6", 13, 7);
  point(-7, 3.8, -6.5, "#ff4d7d", 7, 10, { flicker: "neon", seed: 4 });
  point(8.5, 3.8, -7.0, "#39d0c8", 6, 9);
  point(-1.8, 3.6, 2.4, "#c9b0ff", 6, 7);
  // the lamp the square keeps on its dog
  point(-2.4, 4.8, 2.4, "#ffd59a", 12, 6);

  // ----------------------------------------------------------- moving things
  const group = k.build();
  const loose = (mesh: THREE.Object3D) => {
    mesh.layers.set(NO_OUTLINE);
    group.add(mesh);
    return mesh;
  };

  // the screen over the crossing
  const screen = T.screenCanvas();
  const face = new THREE.Mesh(bowed(T.SCREEN.w / 16, 0.75, T.SCREEN.h / 16), shining(screen.tex, 1.35));
  face.position.set(GLASS.x, 2.95, ROW + GLASS.bow - 0.6);
  group.add(face);
  // the same broadcast on the smaller screen over the paper shop
  const small = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), shining(screen.tex, 1.35));
  small.position.set(12.9, 8.15, ROW + 0.2);
  group.add(small);

  // what the screen and the signs leave on the road: the screen's own picture, moving
  loose(reflection(screen.tex, GLASS.x - 0.4, 7.4, 6.6, 1.5, 401));
  for (const [text, fg, bg, x, w, seed] of [
    ["ラーメン", C.grey6, C.red5, -11.7, 4.4, 402],
    ["古本", C.grey6, C.green5, -6.9, 3.0, 403],
    ["センター街", C.grey6, C.red5, -2.8, 4.6, 404],
    ["和紙", C.skin1, C.skin0, 12.3, 3.2, 405],
  ] as const)
    loose(reflection(T.board(text, fg, bg), x, w, 5.2, 0.85, seed));
  for (const [x, z, turn] of [[-14.15, -3.6, Math.PI / 2]] as const) {
    const lamps = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.4), sheen(T.beam(C.skin1), 0.8));
    lamps.rotation.set(-Math.PI / 2, 0, turn);
    lamps.position.set(x, 0.024, z);
    loose(lamps);
  }

  // the first vehicle in each queue: it waits for the walkers, goes when they stand,
  // and another has come up behind it before their lamps turn green again
  const drive = (body: Kit, length: number, z: number, dir: 1 | -1, stop: number, delay: number) => {
    const g = new THREE.Group();
    g.add(body.build());
    const ahead = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.4), sheen(T.beam(C.skin1), 0.85));
    ahead.rotation.x = -Math.PI / 2;
    ahead.position.set(length / 2 + 2.6, 0.026, 0);
    const behind = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), sheen(T.beam(C.red5), 0.8));
    behind.rotation.set(-Math.PI / 2, 0, Math.PI);
    behind.position.set(-length / 2 - 1.3, 0.026, 0);
    for (const m of [ahead, behind]) {
      m.layers.set(NO_OUTLINE);
      g.add(m);
    }
    g.rotation.y = dir === 1 ? 0 : Math.PI;
    g.position.set(stop, 0, z);
    group.add(g);
    k.collide(stop, z, length, 2);
    const box = k.colliders[k.colliders.length - 1]!;
    return { g, box, length, z, dir, stop, delay, speed: 0, going: false };
  };
  const coach = new Kit();
  bus(coach);
  const cab = new Kit();
  car(cab, 0, 0, 1, C.brass2, C.brass2, true);
  const vehicles = [drive(coach, 7.6, -7.6, 1, -23.1, 0.4), drive(cab, 4, -4.6, -1, 16.4, 1.6)];
  const moveTraffic = (at: number, dt: number) => {
    for (const v of vehicles) {
      const p = v.g.position;
      if (!v.going && at > 14.4 + v.delay && at < 17) v.going = true;
      // the distance still to run: across and away, or up to the line
      const run = v.going ? 40 : Math.max(0, (v.stop - p.x) * v.dir);
      // never into the detective, nor past his nose
      const ahead = (rig.target.x - p.x) * v.dir;
      const blocked = Math.abs(rig.target.z - v.z) < 2 && ahead > -v.length / 2 - 0.8 && ahead < v.length / 2 + 3.4;
      const want = blocked ? 0 : Math.min(11, run * 1.6);
      v.speed += (want - v.speed) * (1 - Math.exp(-(blocked ? 14 : 2.2) * dt));
      p.x += v.dir * v.speed * dt;
      if (v.going && p.x * v.dir > 33) {
        p.x = v.stop - v.dir * 17;
        v.going = false;
        v.speed = 9;
      }
      v.box.minX = p.x - v.length / 2;
      v.box.maxX = p.x + v.length / 2;
    }
  };

  // the green train
  const train = (() => {
    const t = new Kit();
    for (let i = 0; i < 4; i++) {
      const x = i * 8.3;
      t.box(8, 1.75, 1.6, x, 0.2, 0, toon(C.grey5, { emissive: C.ink3 }), { cast: false });
      t.box(8.02, 0.26, 1.62, x, 0.55, 0, toon("#79a27a", { emissive: C.green3 }), { cast: false });
      t.box(8.02, 0.1, 1.62, x, 1.72, 0, toon("#79a27a", { emissive: C.green3 }), { cast: false });
      for (let w = 0; w < 7; w++)
        t.box(0.72, 0.6, 0.04, x - 3.2 + w * 1.07, 0.98, 0.81, glow(C.skin1, 1.1), { cast: false });
      t.box(7.4, 0.2, 1.3, x, 1.95, 0, toon(C.grey2), { cast: false });
    }
    return t.build();
  })();
  train.rotation.y = RAIL.turn;
  group.add(train);
  /** Where the head of the train is, along its rails. */
  const roll = (s: number) => train.position.set(RAIL.x + RAIL.ux * s, 6.5, RAIL.z + RAIL.uz * s);
  roll(60);

  // pedestrian lamps at the four corners: green, blinking, red
  const reds: THREE.Object3D[] = [];
  const greens: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-10.5, -1.5],
    [10.9, -1.5],
    [-13.6, -10.3],
    [9.8, -10.3],
  ] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1), toon(C.grey2));
    post.position.set(x, 1.15, z);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.76, 0.2), toon(C.ink1));
    head.position.set(x, 2.55, z);
    group.add(post, head);
    for (const [y, color, list] of [
      [2.74, C.red5, reds],
      [2.38, C.neonTeal, greens],
    ] as const) {
      const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.26), glow(color, 1.8));
      bulb.position.set(x, y, z + 0.11);
      group.add(bulb);
      list.push(bulb);
    }
  }

  // aircraft lamps on the far towers
  const beacons = T.BEACONS.map(([x, y]) => {
    const dot = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), glow(C.red5, 2.2));
    dot.position.set(x, y, -33.9);
    group.add(dot);
    return dot;
  });

  // the crowd: across when the lamps are green, waiting on the far side when not
  const CYCLE = 24;
  const r = rng(808);
  const routes: [number, number, number, number][] = [
    // the diagonal
    [4.4, -2.2, -2.2, -9.7],
    [6.6, -2.3, -0.4, -9.8],
    [-1.4, -9.8, 5.6, -2.2],
    [0.4, -9.7, 7.4, -2.4],
    [3.4, -2.4, -3.2, -9.9],
    [-3.4, -9.6, 3.6, -2.6],
    [7.6, -2.6, 0.8, -9.6],
    // the four sides
    [12.0, -2.2, 12.4, -9.7],
    [12.8, -9.8, 12.6, -2.3],
    [11.6, -9.6, 11.8, -2.6],
    [-16.6, -9.7, -16.8, -2.3],
    [-17.4, -2.3, -17.2, -9.8],
    [-11.0, -2.6, -15.8, -3.2],
    [-15.8, -2.4, -10.8, -2.2],
    // and straight over, which is allowed too
    [-6, -2.6, -5.4, -9.7],
    [-8.4, -9.7, -7.8, -2.5],
    [-3.6, -2.5, -8.6, -9.6],
    [8.6, -9.6, 9.6, -2.6],
  ];
  // a second wave, later off the kerb: most of them cut across the middle
  const late: [number, number, number, number][] = [
    [-9.2, -2.4, 0.6, -9.7],
    [-6.4, -9.8, 2.2, -2.4],
    [-10.0, -9.6, -4.6, -2.3],
    [1.2, -2.4, -5.0, -9.8],
    [-1.8, -2.6, -10.6, -9.4],
    [5.0, -2.5, -1.2, -9.9],
    [-0.8, -9.6, 6.2, -2.7],
    [-4.2, -9.9, -8.8, -2.6],
    [2.6, -9.8, 8.4, -2.3],
    [-7.2, -2.3, -11.4, -9.7],
  ];
  const crowd = [...routes, ...late].map((route, i) => ({
    who: walker(LOOKS[i % LOOKS.length]!),
    route,
    delay: i < routes.length ? r() * 2.6 : 1.6 + r() * 2.6,
    speed: 1.7 + r() * 0.8,
    aside: 0,
    size: 0.92 + r() * 0.1,
  }));
  // and a few who only pass along the far pavement
  const strollers = [
    { who: walker(LOOKS[8]!), z: -10.7, speed: 1.5, start: 0 },
    { who: walker(LOOKS[11]!), z: -10.45, speed: -1.3, start: 14 },
    { who: walker(LOOKS[0]!), z: -10.9, speed: 1.2, start: 27 },
  ];
  for (const c of crowd) c.who.root.scale.setScalar(c.size);
  for (const c of [...crowd, ...strollers]) group.add(c.who.root);
  const standing = held.map((h) => {
    const u = canopy(h.color);
    u.mesh.position.set(h.x, 0, h.z);
    group.add(u.mesh);
    return { ...h, ...u };
  });

  /** An umbrella just in front of a spot, seen from the play camera, covers who stands there. */
  const covers = (x: number, z: number, at: { x: number; z: number }) =>
    Math.abs(x - at.x) < 1.6 && z - at.z > -0.6 && z - at.z < 3.3;
  /** The people who stand about to be talked to. */
  const spoken = ["sato", "koban_officer", "bookseller", "paperseller"].map((n) => k.spots[n]!);

  /** Whether an umbrella over (x, z) is in the way of the detective or of one of them. */
  const hides = (x: number, z: number) => covers(x, z, rig.target) || spoken.some((s) => covers(x, z, s.pos));

  /**
   * Nobody walks through the detective, or stands between him and the camera:
   * they step aside, giving him a long berth on the near side.
   */
  const place = (w: Walker, x: number, z: number, aside: number, dt: number) => {
    const dx = x - rig.target.x;
    const dz = z - rig.target.z;
    const near = dz > 0 ? dz / 2.7 : dz / 1.3;
    const room = Math.abs(near) < 1 ? 1.45 * Math.sqrt(1 - near * near) : 0;
    const push = Math.abs(dx) < room ? (dx < 0 ? -1 : 1) * (room - Math.abs(dx)) : 0;
    const next = aside + (push - aside) * (1 - Math.exp(-8 * dt));
    w.root.position.set(x + next, 0, z);
    w.seeThrough(hides(w.root.position.x, z));
    return next;
  };

  const moveCrowd = (t: number, dt: number) => {
    const cycle = Math.floor(t / CYCLE);
    const at = t - cycle * CYCLE;
    const back = cycle % 2 === 1;
    for (const c of crowd) {
      const [ax, az, bx, bz] = c.route;
      const [fx, fz, tx, tz] = back ? [bx, bz, ax, az] : [ax, az, bx, bz];
      const len = Math.hypot(tx - fx, tz - fz);
      const gone = Math.min(len, Math.max(0, (at - c.delay) * c.speed));
      const u = gone / len;
      c.aside = place(c.who, fx + (tx - fx) * u, fz + (tz - fz) * u, c.aside, dt);
      const moving = gone > 0 && u < 1;
      // standing, they face the way they will go next
      c.who.root.rotation.y = u < 1 ? Math.atan2(tx - fx, tz - fz) : Math.atan2(fx - tx, fz - tz);
      c.who.stride(gone, moving);
    }
    strollers.forEach((s, i) => {
      const run = ((s.start + t * Math.abs(s.speed)) % 44) - 22;
      const x = s.speed > 0 ? run : -run;
      s.who.root.position.set(x, 0, s.z);
      s.who.seeThrough(hides(x, s.z));
      s.who.root.rotation.y = s.speed > 0 ? Math.PI / 2 : -Math.PI / 2;
      s.who.stride(t * Math.abs(s.speed) + i, true);
    });
    moveTraffic(at, dt);
    for (const u of standing) u.seeThrough(hides(u.x, u.z));
    const green = at < 11 || (at < 14 && Math.floor(at * 3) % 2 === 0);
    for (const b of greens) b.visible = green;
    for (const b of reds) b.visible = at >= 14;
  };
  // a first frame for anything that looks before the clock runs
  moveCrowd(7, 1);

  // rain: one-pixel streaks falling through the whole street
  const DROPS = 520;
  const drops = Array.from({ length: DROPS }, () => ({
    x: -26 + r() * 52,
    z: -20 + r() * 23,
    y: r() * 15,
    speed: 12 + r() * 6,
  }));
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(DROPS * 6);
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: C.blue4, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  rain.frustumCulled = false;
  loose(rain);
  const fall = (t: number) => {
    for (let i = 0; i < DROPS; i++) {
      const d = drops[i]!;
      const y = 15 - ((d.y + t * d.speed) % 15);
      rainPos.set([d.x, y, d.z, d.x + 0.07, y + 0.5, d.z], i * 6);
    }
    rainGeo.attributes.position!.needsUpdate = true;
  };
  fall(0);

  let frame = -1;
  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: -6.8, z: 1.0, yaw: Math.PI * 0.8 },
      taxi: { x: -9.1, z: 0.9, yaw: Math.PI / 2 },
      tea: { x: -2.8, z: -11.4, yaw: 0 },
    },
    // far enough up for the screen and the shop floors to be in the picture from the square
    camera: OUTDOORS,
    cameraBounds: { minX: -6.5, maxX: 8.5, minZ: -13.4, maxZ: -6.8 },
    ambience: "tokyo_street",
    fill: { sky: "#6a74bc", ground: "#40305a", intensity: 3.1 },
    // seen once, on arriving: from over the square, across the crossing to the towers
    views: { arrival: { pos: v(0, 11, 20), target: v(0, 5.8, -13.3), fov: 40 } },
    smoke: [v(-10.4, 1.5, ROW + 0.5), v(-12.9, 1.5, ROW + 0.5)],
    animate: (t, dt) => {
      moveCrowd(t, dt);
      fall(t);
      // the screen repaints eight times a second
      const now = Math.floor(t * 8);
      if (now !== frame) {
        frame = now;
        T.paintScreen(screen.ctx, t);
        screen.tex.needsUpdate = true;
      }
      // a train every seventeen seconds
      roll(48 - ((t % 17) / 17) * 100);
      for (const [i, b] of beacons.entries()) b.visible = (t + i * 0.37) % 2 < 1.2;
    },
  };
};
