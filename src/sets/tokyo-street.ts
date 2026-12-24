/**
 * Shibuya, an evening of August 2006: the scramble crossing in warm rain, seen
 * from Hachiko square toward the north-west. The square with the dog and the
 * police box in front, the crossing in the middle, the shops across it, the
 * round 109 tower on the left, the screen on the glass corner, the green
 * trains on their bridge behind. The shops are invented; see
 * docs/reference/tokyo.md, "Outdoor place". OWNER: lane C4.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon, toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/PixelRenderer";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { shell } from "./shell";
import { BOTH_VIEWS, signPlate } from "./signs";
import { canopy, LOOKS, walker, type Walker } from "./tokyo-street-crowd";
import * as T from "./tokyo-street-textures";
import { vending } from "./tokyo-textures";

const FRONT = 3;
/** Where the shopfronts stand. */
const ROW = -14.5;
const WHITE = "#ffffff";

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

/**
 * A vertical sign standing out from a wall, lettered large: at their own size
 * the characters lose strokes from across the crossing.
 */
function blade(k: Kit, map: THREE.Texture, x: number, y: number, z: number) {
  const { width, height } = sizeOf(map);
  const w = (width / 16) * 1.75;
  const h = (height / 16) * 1.75;
  k.box(w + 0.12, h + 0.12, 0.24, x, y - 0.06, z, toon(C.ink2), { cast: false });
  k.panel(w, h, x, y + h / 2, z + 0.13, shining(map, 1.2));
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
function car(k: Kit, x: number, z: number, dir: 1 | -1, body: string, roof: string, taxi = false) {
  k.push(x, 0, z, dir === 1 ? 0 : Math.PI);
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
 * The bronze Akita on its granite block, sitting in profile to the camera:
 * haunch on the stone, back climbing to the chest, forelegs straight and
 * planted. From above it is the long muzzle, the pointed ears (one of them
 * flopped, as his was) and the curled tail that say dog.
 */
function hachiko(k: Kit) {
  const stone = toon(C.grey3);
  // warm bronze, so that he does not melt into the blue of the wet paving
  const bronze = toon(C.brass0, { emissive: C.wood1 });
  const shine = toon(C.brass2, { emissive: C.wood1 });
  k.box(1.9, 0.18, 1.5, 0, 0, 0, toon(C.grey2));
  k.box(1.4, 1.05, 1.05, 0, 0.18, 0, stone);
  k.box(1.55, 0.14, 1.2, 0, 1.23, 0, toon(C.grey4));
  k.panel(0.8, 0.42, 0, 0.78, 0.54, toon(C.brass0));
  // the dog is what everyone looks for, so he is cast a good deal larger than life
  const y = 1.37;
  const g = 1.55;
  const ball = (r: number, x: number, dy: number, z: number, m: THREE.Material, squash?: [number, number, number]) =>
    k.sphere(r * g, x * g, y + dy * g, z * g, m, { squash });
  /** A round limb from one point to another, in side view. */
  const limb = (x0: number, y0: number, x1: number, y1: number, z: number, r0: number, r1: number, m = bronze) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    k.add(
      new THREE.CylinderGeometry(r1 * g, r0 * g, len * g, 7),
      ((x0 + x1) / 2) * g,
      y + ((y0 + y1) / 2) * g,
      z * g,
      m,
      {
        rot: [0, 0, Math.atan2(x0 - x1, y1 - y0)],
      },
    );
  };
  // the haunches sit on the stone, the thighs folded and the hind paws forward
  for (const z of [-0.17, 0.17]) {
    ball(0.23, -0.34, 0.23, z, bronze, [1.15, 1, 0.7]);
    limb(-0.34, 0.1, -0.02, 0.05, z * 1.35, 0.08, 0.06, shine);
  }
  // the back climbs steeply from the rump to a deep chest
  limb(-0.3, 0.24, 0.1, 0.8, 0, 0.23, 0.2);
  ball(0.21, 0.13, 0.74, 0, bronze, [1, 1.15, 1.05]);
  for (const z of [-0.12, 0.12]) {
    limb(0.27, 0.02, 0.2, 0.7, z, 0.055, 0.085);
    ball(0.07, 0.31, 0.05, z, shine, [1.4, 0.8, 1]);
  }
  // the neck straight up, the head level, a long muzzle
  limb(0.12, 0.8, 0.22, 1.16, 0, 0.17, 0.13);
  ball(0.19, 0.27, 1.22, 0, shine, [1.05, 0.95, 1]);
  limb(0.36, 1.18, 0.66, 1.15, 0, 0.1, 0.065, shine);
  ball(0.055, 0.68, 1.17, 0, toon(C.ink1));
  for (const z of [-0.09, 0.09]) ball(0.035, 0.42, 1.27, z * 1.5, toon(C.ink1));
  k.cyl(0.0, 0.09 * g, 0.3 * g, 0.19 * g, y + 1.33 * g, -0.12 * g, shine, 4);
  k.cyl(0.02, 0.09 * g, 0.24 * g, 0.17 * g, y + 1.28 * g, 0.19 * g, bronze, 4, { rot: [1.1, 0, 0] });
  // the tail curled up over the rump
  k.add(new THREE.TorusGeometry(0.14 * g, 0.065 * g, 5, 12, Math.PI * 1.7), -0.57 * g, y + 0.42 * g, 0, shine);
  k.collide(0, 0, 1.9, 1.5);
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
  nameboard(k, T.board("交番", C.ink1, C.grey6), cx - 0.1, 1.95, z1 + 0.05, 1.3);
  nameboard(k, T.board("KOBAN", C.grey6, C.blue1), cx - 0.3, 3.22, z1 - 0.2, 1.3);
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

function vendingMachine(k: Kit, x: number, z: number, body: string) {
  k.box(1.25, 2.3, 0.7, x, 0, z - 0.06, toon(body));
  // the lit front leans back to meet the lens, with a hood over it
  const lean: [number, number, number] = [-0.32, 0, 0];
  k.box(1.2, 1.9, 0.08, x, 0.34, z + 0.34, toon(C.grey5), { rot: lean });
  k.panel(1.08, 1.76, x, 1.29, z + 0.4, shining(vending(), 1.1), { rot: lean });
  k.box(1.33, 0.14, 0.62, x, 2.3, z - 0.12, toon(C.grey3));
  k.box(1.1, 0.16, 0.08, x, 2.24, z + 0.2, glow(C.neonTealLt, 1.1), { cast: false });
  for (const dx of [-0.32, 0.12]) k.box(0.3, 0.07, 0.36, x + dx, 2.44, z - 0.12, toon(C.grey1), { cast: false });
  k.collide(x, z, 1.25, 0.8);
}

// ---------------------------------------------------------------------------
// The set
// ---------------------------------------------------------------------------

export const buildTokyoStreet: SetBuilder = () => {
  const k = new Kit();
  const { floor, frontRail } = shell(k);

  // ------------------------------------------------------------------ ground
  floor(-34, 34, -1.8, FRONT, toon(WHITE, { map: T.pavers() }), 4);
  floor(-34, 34, T.CROSSING.z0, -1.8, toon(WHITE, { map: T.asphalt() }), 4);
  floor(-34, 34, ROW, T.CROSSING.z0, toon(WHITE, { map: T.kerbstones() }), 4);
  floor(-34, 34, -34, ROW, toon(C.ink2), 4);
  const cross = T.CROSSING;
  k.decal(
    cross.x1 - cross.x0,
    cross.z1 - cross.z0,
    (cross.x0 + cross.x1) / 2,
    0.006,
    (cross.z0 + cross.z1) / 2,
    lit(T.crossing(), 0.1),
  );
  for (const z of [-1.8, T.CROSSING.z0]) k.box(68, 0.05, 0.16, 0, 0, z, toon(C.grey2), { cast: false });
  // the side roads: stop lines and a centre line
  const paint = toon(C.grey4);
  for (const s of [-1, 1]) {
    k.decal(0.32, 9.0, s * 12.1, 0.008, -6.4, paint);
    for (let x = 13; x < 33; x += 2.4) k.decal(1.3, 0.14, s * x, 0.008, -6.4, toon(C.brass2));
  }
  // the raised yellow strip that leads the blind to the kerb
  const tactile = toon(C.brass2, { emissive: C.brass0, emissiveIntensity: 0.5 });
  for (let x = -15.4; x < 15.5; x += 0.55) k.decal(0.46, 0.32, x, 0.012, -1.3, tactile);
  for (let z = -0.8; z < 2.9; z += 0.55) k.decal(0.32, 0.46, -7.6, 0.012, z, tactile);
  // water lying on the square, holding the neon
  for (const [x, z, w, d] of [
    [-8.8, 1.2, 1.5, 0.6],
    [-2.0, 1.9, 1.9, 0.5],
    [3.4, 0.4, 1.2, 0.7],
    [6.6, 1.8, 1.6, 0.45],
    [-12.0, 0.2, 1.1, 0.5],
    [1.0, -12.2, 1.4, 0.5],
    [-9.5, -12.6, 1.2, 0.55],
    [9.8, -12.0, 1.3, 0.45],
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

  // white railings where the square meets the road, and across from it
  const rail = toon(C.grey4);
  for (const [x0, x1, z] of [
    [-16, -11.6, -1.65],
    [11.6, 16, -1.65],
    [-16, -11.6, -11.15],
    [11.6, 16, -11.15],
  ] as const) {
    for (let x = x0; x <= x1 + 0.01; x += 1.1) k.box(0.09, 0.85, 0.09, x, 0, z, rail);
    for (const y of [0.45, 0.82]) k.box(x1 - x0, 0.07, 0.07, (x0 + x1) / 2, y, z, rail, { cast: false });
  }
  frontRail(-16, 16, FRONT);
  k.collide(0, ROW - 0.25, 68, 0.5);
  k.collide(-16.4, -5.5, 0.8, 19);
  k.collide(16.4, -5.5, 0.8, 19);
  for (const s of [-1, 1]) k.collide(s * 13.8, -6.4, 4.4, 9.4);

  // ----------------------------------------------------------------- traffic
  car(k, -13.9, -3.0, -1, C.green3, C.brass2, true);
  // its rear door has swung open by itself, onto the kerb
  k.box(1.0, 0.8, 0.09, -12.95, 0.5, -1.75, toon(C.green3), { rot: [0, 0.7, 0] });
  k.box(0.86, 0.34, 0.1, -12.96, 1.02, -1.74, toon(C.blue2), { rot: [0, 0.7, 0] });
  car(k, -18.8, -3.1, -1, C.grey5, C.grey5, true);
  car(k, -14.2, -8.6, 1, C.ink4, C.ink4);
  car(k, 14.0, -3.6, -1, C.brass1, C.grey6, true);
  car(k, 18.8, -3.6, -1, C.grey3, C.grey3);
  car(k, 15.2, -8.7, 1, C.red3, C.grey6, true);
  // a city bus waiting at the far stop line
  k.box(7.2, 2.3, 2.2, -21, 0.4, -8.6, toon(C.grey5));
  k.box(7.24, 0.4, 2.24, -21, 0.6, -8.6, toon(C.green4));
  for (let i = 0; i < 6; i++) k.box(0.9, 0.8, 0.05, -23.8 + i * 1.12, 1.5, -7.48, glow(C.skin0, 0.9), { cast: false });
  k.box(1.6, 0.26, 0.05, -18.4, 2.4, -7.48, glow(C.brass3, 1.5), { cast: false });
  for (const x of [-23.4, -18.6])
    k.cyl(0.46, 0.46, 2.3, x, 0, -8.6 - 1.15 + 1.15, toon(C.ink1), 10, { rot: [Math.PI / 2, 0, 0] });

  // -------------------------------------------------------------- the square
  k.push(-4.5, 0, 0.4);
  hachiko(k);
  k.pop();
  // people who have agreed to meet at the dog
  const held: Held[] = [];
  waiting(k, held, LOOKS[1]!, -2.3, -0.3, -0.5, 0.3);
  waiting(k, held, LOOKS[5]!, -1.2, 0.5, -0.9);
  waiting(k, held, LOOKS[10]!, -6.6, -0.5, 0.7, -0.4);
  waiting(k, held, LOOKS[7]!, 3.0, -0.6, 0.1, 0.5);
  waiting(k, held, LOOKS[3]!, 4.2, 1.6, -2.2);
  // a flip phone's little light in one hand
  k.box(0.16, 0.22, 0.05, -6.3, 1.95, -0.05, glow(C.neonTealLt, 1.4), { cast: false });

  k.push(8.6, 0, -0.75);
  phoneBooth(k);
  k.pop();
  // somebody's spent matches by its foot
  for (let i = 0; i < 5; i++)
    k.box(0.2, 0.025, 0.035, 9.45 + (i % 3) * 0.13, 0.02, -0.4 + i * 0.11, toon(C.wood7), { rot: [0, i * 1.3, 0] });

  koban(k, 11.6, 15.6, -1.3, 0.8);

  // the exit sign for the dog's side of the station, on two stout posts that
  // show under it, at the head of the guiding strip
  for (const x of [-9.3, -7.4]) {
    k.box(0.2, 2.1, 0.2, x, 0, -0.5, toon(C.grey5));
    k.box(0.36, 0.1, 0.36, x, 0, -0.5, toon(C.grey2));
    k.collide(x, -0.5, 0.3, 0.3);
  }
  nameboard(k, T.board("ハチ公口", C.grey6, C.green3), -8.35, 2.05, -0.5, 1.05);
  vendingMachine(k, -14.6, 1.6, C.red3);
  vendingMachine(k, -13.2, 1.6, C.blue2);
  // the umbrella stand of a shop that has run out of places to put them
  k.cyl(0.42, 0.36, 0.7, -10.8, 0, 2.1, toon(C.grey1), 10);
  for (let i = 0; i < 9; i++) {
    const x = -10.8 + Math.cos(i * 2.4) * 0.22;
    const z = 2.1 + Math.sin(i * 2.4) * 0.22;
    const tilt: [number, number, number] = [Math.sin(i * 2.4) * 0.14, 0, -Math.cos(i * 2.4) * 0.14];
    k.cyl(0.11, 0.04, 1.25, x, 0.45, z, toon(i % 4 ? C.blue5 : C.blue3, { emissive: C.blue0 }), 7, { rot: tilt });
    k.box(0.07, 0.24, 0.07, x, 1.7, z, toon(C.grey6));
  }
  k.collide(-10.8, 2.1, 0.85, 0.85);

  lamp(k, -10.2, -1.45, 1);
  lamp(k, 6.4, -1.45, -1);
  lamp(k, -12.2, -11.5, 1);
  lamp(k, 13.2, -11.5, -1);
  tree(k, -18.2, 0.6, 91);
  tree(k, 18.6, 0.2, 92);
  tree(k, -18.5, -12.6, 93);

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

  // the noodle counter
  house(-13.5, -8.5, 4.6, T.ramenFront(), C.wood1, 0.55);
  nameboard(k, T.board("ラーメン", C.grey6, C.red3), -11.15, 3.15, ROW + 0.1, 1.75);
  for (const x of [-13.0, -9.0]) {
    k.cyl(0.32, 0.32, 0.8, x, 1.55, ROW + 0.45, glow(C.red5, 1.15), 10);
    for (const y of [1.55, 2.3]) k.cyl(0.24, 0.24, 0.08, x, y, ROW + 0.45, toon(C.ink2), 10);
  }
  // the cloth over the door, cut in four
  for (let i = 0; i < 4; i++)
    k.box(0.9, 0.55, 0.05, -12.4 + i * 0.95, 1.8, ROW + 0.3, toon(C.red2, { emissive: C.red1 }), { cast: false });

  // the second-hand bookshop, its stock out under an awning
  house(-8.5, -3, 4.6, T.bookFront(), C.wood2, 0.35);
  for (let i = 0; i < 11; i++)
    k.box(0.49, 0.08, 0.9, -8.25 + i * 0.5, 2.55, ROW + 0.42, toon(i % 2 ? C.green2 : C.green3), { rot: [0.3, 0, 0] });
  nameboard(k, T.board("古本", C.grey6, C.green2), -5.6, 2.75, ROW + 0.55, 2);
  {
    const x = -7.35;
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

  // the paper shop
  house(6.5, 11, 4.6, T.paperFront(), C.wood4, 0.45);
  nameboard(k, T.board("和紙", C.ink1, C.grey6, C.wood2), 9.5, 2.95, ROW + 0.1, 2);
  for (let i = 0; i < 2; i++)
    k.box(0.52, 0.66, 0.05, 9.65 + i * 0.56, 1.7, ROW + 0.22, toon(C.grey6, { emissive: C.grey1 }), { cast: false });
  // a paper lantern, the shop's own wares
  k.cyl(0.34, 0.34, 0.86, 7.0, 1.55, ROW + 0.5, glow("#e9b46a", 1.2), 12);
  for (const y of [1.55, 2.36]) k.cyl(0.26, 0.26, 0.08, 7.0, y, ROW + 0.5, toon(C.ink2), 12);

  // the pachinko hall
  house(11, 22, 5.2, T.pachinkoFront(), C.grey0, 0.62);
  // hung clear of the signal and the lamp post: without its first kana it says something else
  nameboard(k, T.board("パチンコ", C.brass3, C.red3, C.brass2), 17.4, 2.7, ROW + 0.15, 2);
  for (let i = 0; i < 12; i++)
    k.box(0.16, 0.16, 0.1, 11.4 + i * 0.92, 2.56, ROW + 0.14, glow(i % 2 ? C.brass3 : C.neonPinkLt, 2), {
      cast: false,
    });
  // little pines in pots, congratulating the new machines
  for (const x of [13.1, 19.4]) {
    k.cyl(0.24, 0.18, 0.45, x, 0, ROW + 0.45, toon(C.blue2), 8);
    k.sphere(0.34, x, 0.72, ROW + 0.45, toon(C.green3), { squash: [1, 1.2, 1] });
  }

  // the tower's podium and the round tower itself
  house(-24, -13.5, 4.6, T.podiumFront(), C.grey2, 0.5, -20.5);
  {
    const x = -17.6;
    const z = -17.2;
    const r = 3.2;
    const shell109 = new THREE.CylinderGeometry(r, r, 9.5, 28, 1, true);
    k.add(shell109, x, 4.6 + 4.75, z, lit(T.cylinder(), 0.55), { rot: [0, Math.PI, 0], cast: false });
    k.cyl(r + 0.12, r + 0.12, 0.3, x, 14.1, z, toon(C.grey5), 28, { cast: false });
    k.cyl(r - 0.6, r - 0.6, 0.3, x, 14.4, z, toon(C.grey2), 28, { cast: false });
    k.box(1.8, 6.4, 1.8, x - 3.6, 4.6, z + 0.4, toon(C.grey3), { cast: false });
  }

  // the glass corner with the screen
  house(-3, 3.5, 12, T.glassFront(), C.blue0, 0.55);
  k.box(5.55, 3.4, 0.16, 0.25, 2.48, ROW + 0.05, toon(C.ink1), { cast: false });
  for (const x of [-2.9, 3.4]) k.box(0.12, 9, 0.12, x, 2.6, ROW + 0.12, glow(C.neonTealLt, 1.1), { cast: false });

  // the mouth of Center Street: an arch, and lights going away up it
  {
    const xa = 3.5;
    const xb = 6.5;
    const cx = (xa + xb) / 2;
    k.decal(xb - xa, 9, cx, 0.01, ROW - 4.5, toon(C.ink4));
    for (const x of [xa + 0.12, xb - 0.12]) {
      k.box(0.2, 3.7, 0.2, x, 0, ROW + 0.15, toon(C.grey3));
      k.sphere(0.18, x, 3.85, ROW + 0.15, glow(C.brass3, 1.8));
    }
    k.box(xb - xa, 0.14, 0.14, cx, 3.4, ROW + 0.15, toon(C.grey3));
    nameboard(k, T.board("センター街", C.grey6, C.red3, C.brass2, 1), cx + 0.1, 3.45, ROW + 0.2, 1.8);
    for (let i = 0; i < 4; i++) {
      const z = ROW - 1.0 - i * 1.7;
      const side = i % 2 ? xb - 0.25 : xa + 0.25;
      k.box(0.3, 1.1, 0.7, side, 1.4 + (i % 3) * 0.3, z, glow([C.neonPink, C.neonTeal, C.brass3, C.blue4][i]!, 1.2), {
        cast: false,
      });
      k.box(0.14, 0.14, 0.14, cx, 2.9, z, glow(C.skin1, 2.2), { cast: false });
    }
    k.panel(xb - xa, 3, cx, 1.5, ROW - 8, shining(T.block(7, 3, 3, "dark"), 1.1));
    // people going away up the street under their umbrellas
    for (const [x, z, c] of [
      [4.3, ROW - 2.2, C.red4],
      [5.5, ROW - 3.8, C.ink2],
      [4.6, ROW - 5.6, "vinyl"],
    ] as const) {
      k.box(0.55, 1.5, 0.35, x, 1.1, z, toon(C.ink5));
      k.box(0.34, 1.1, 0.25, x, 0, z, toon(C.ink2));
      umbrella(k, x, 3.0, z, c);
    }
  }

  // further along both ways
  house(-34, -24, 8, T.block(3, 10, 8, "tile"), C.wood2, 0.5);
  house(22, 34, 9, T.block(4, 12, 9, "grey"), C.grey0, 0.5);

  // signs up the faces of the buildings
  blade(k, T.blade("カラオケ", C.light, C.neonPink, C.ink1), -8.15, 3.0, ROW + 0.35);
  blade(k, T.blade("酒", C.ink1, C.brass3, C.ink1), -14.45, 3.1, ROW + 0.35);
  blade(k, T.blade("ビール", C.ink1, C.brass3, C.ink1), 11.75, 3.2, ROW + 0.35);
  blade(k, T.blade("カメラ", C.light, C.blue2, C.ink1), 21.6, 3.1, ROW + 0.35);
  blade(k, T.blade("薬", C.light, C.green4, C.ink1), -22.4, 2.9, ROW + 0.35);

  // people on the far pavement
  waiting(k, held, LOOKS[4]!, -12.0, -12.6, 2.7);
  waiting(k, held, LOOKS[9]!, 2.2, -13.3, 3.0);
  waiting(k, held, LOOKS[2]!, 12.8, -13.2, -2.6);

  // ------------------------------------------------- the railway on its bridge
  {
    const z = -21.6;
    k.box(68, 0.9, 2.0, 0, 5.5, z, toon(C.green5));
    k.box(68, 0.14, 2.2, 0, 6.4, z, toon(C.grey3));
    k.box(68, 0.14, 2.1, 0, 5.4, z, toon(C.grey2));
    for (let x = -32; x < 33; x += 2) k.box(0.08, 0.9, 0.05, x, 5.5, z + 1.03, toon(C.green3), { cast: false });
    for (let x = -30; x < 33; x += 10) k.box(0.7, 5.4, 1.2, x, 0, z, toon(C.grey2));
    const station = T.board("JR 渋谷駅", C.green1, C.grey6);
    // one name board, where the signs in front leave all of it in sight
    k.panel(sizeOf(station).width / 8, 13 / 8, 10, 5.95, z + 1.08, shining(station, 1.1));
    for (let x = -34; x < 35; x += 3.2) k.box(0.05, 2.4, 0.05, x, 6.5, z - 0.9, toon(C.grey1), { cast: false });
    k.box(68, 0.04, 0.04, 0, 8.85, z - 0.9, toon(C.grey1), { cast: false });
  }

  // ------------------------------------------------------ the blocks behind
  for (const [x0, x1, h, tone, seed] of [
    [-34, -27, 12, "dark", 11],
    [-27, -21, 10, "grey", 12],
    [-13, -7.5, 11.5, "tile", 13],
    [-7.5, -1, 9, "dark", 14],
    [-1, 5, 10.5, "grey", 15],
    [5, 12, 9.5, "tile", 16],
    [12, 17, 12.5, "dark", 17],
    [17, 24, 10, "grey", 18],
    [24, 34, 13, "tile", 19],
    [-21, -13, 8.5, "dark", 20],
  ] as const) {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w - 0.1, h, 2.4, cx, 0, -26, toon(C.ink3), { cast: false });
    k.panel(w - 0.2, h, cx, h / 2, -24.78, lit(T.block(seed, w, h, tone), 0.6));
    k.box(w - 0.1, 0.2, 2.5, cx, h, -26, toon(C.ink4), { cast: false });
    // water tank or mast on the roof
    if (seed % 2) k.cyl(0.6, 0.6, 1.0, cx + 1, h + 0.2, -25.8, toon(C.grey1), 10, { cast: false });
    else k.box(0.07, 1.8, 0.07, cx - 1, h, -25.4, toon(C.grey2), { cast: false });
  }
  for (const [kind, x, y] of [
    ["beer", -10.2, 11.5],
    ["face", 8.6, 9.5],
    ["drug", 20.4, 10.2],
  ] as const) {
    for (const dx of [-1.8, 1.8]) k.box(0.12, 0.6, 0.12, x + dx, y - 0.2, -24.9, toon(C.grey1), { cast: false });
    k.panel(72 / 16, 40 / 16, x, y + 1.55, -24.6, shining(T.hoarding(kind), 1.2));
    for (const dx of [-1.6, 0, 1.6]) k.box(0.3, 0.1, 0.5, x + dx, y + 2.95, -24.4, glow(C.light, 1.8), { cast: false });
  }

  // the sky
  k.panel(T.SKY.w, T.SKY.h, 0, T.SKY.y0 + T.SKY.h / 2, -34, shining(T.sky(), 1.1));

  // ------------------------------------------------------------------- spots
  k.spot("crossing", 0, 0.3, -6.4, { reach: 3 });
  k.spot("hachiko", -4.5, 3.9, 0.4, { reach: 2.8 });
  k.spot("umbrellas", -10.8, 1.2, 2.1, { reach: 2.4 });
  k.spot("booth", 8.6, 2.0, -0.6, { reach: 2.6 });
  k.spot("koban_officer", 10.8, 0, 1.6, { face: -0.55, reach: 2.8 });
  k.spot("taxi", -13.0, 1.5, -3.0, { reach: 3.4 });
  k.spot("sato", -11.3, 0, -2.3, { face: 0.6 });
  k.spot("ramen", -11, 2.2, -13.9, { reach: 2.6 });
  k.spot("bookstall", -7.4, 1.6, -13.4, { reach: 2.6 });
  k.spot("bookseller", -4.1, 0, -13.2, { face: 0.25, reach: 2.8 });
  k.spot("screen", 0.25, 3.6, -14.2, { reach: 3 });
  k.spot("arch", 5.0, 2.2, -14.0, { reach: 2.6 });
  k.spot("paperseller", 7.7, 0, -13.1, { face: -0.2, reach: 2.8 });
  k.spot("pachinko", 15.2, 2.4, -13.8, { reach: 2.8 });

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
  point(0.3, 4.2, -11.8, "#8fe8ff", 16, 12);
  point(15.5, 3.8, -12.2, "#ff6a9a", 17, 11, { flicker: "neon", seed: 10 });
  point(-11, 2.6, -12.8, "#ffab5a", 12, 8, { flicker: "bulb", seed: 3 });
  point(-5.4, 2.6, -12.9, "#ffc27a", 9, 7);
  point(8.6, 2.4, -12.9, "#ffd59a", 9, 7, { flicker: "bulb", seed: 7 });
  point(-18, 6.5, -11, "#ff9ac0", 18, 13);
  point(5, 3.2, -13.6, "#ffd59a", 6, 6);
  point(-9.3, 4.2, -1.2, "#ffd59a", 12, 9);
  point(5.5, 4.2, -1.2, "#ffd59a", 12, 9);
  point(11.2, 2.7, 2.0, "#ffe2b0", 9, 7, { shadow: true });
  point(-13.6, 1.8, 2.8, "#a3fff0", 6, 6, { flicker: "neon", seed: 13 });
  point(-6, 3.8, -6.5, "#ff4d7d", 7, 10, { flicker: "neon", seed: 4 });
  point(6, 3.8, -7.5, "#39d0c8", 7, 10);
  point(-4.0, 3.6, 2.4, "#c9b0ff", 6, 7);
  // the lamp the square keeps on its dog
  point(-3.9, 4.6, 2.2, "#ffd59a", 9, 5);

  // ----------------------------------------------------------- moving things
  const group = k.build();
  const loose = (mesh: THREE.Object3D) => {
    mesh.layers.set(NO_OUTLINE);
    group.add(mesh);
    return mesh;
  };

  // the screen over the crossing
  const screen = T.screenCanvas();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(T.SCREEN.w / 16, T.SCREEN.h / 16), shining(screen.tex, 1.35));
  face.position.set(0.25, 4.18, ROW + 0.14);
  group.add(face);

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
  train.position.set(60, 6.5, -21.6);
  group.add(train);

  // pedestrian lamps at the four corners: green, blinking, red
  const reds: THREE.Object3D[] = [];
  const greens: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-11.3, -1.55],
    [11.3, -1.55],
    [-11.3, -11.25],
    [11.3, -11.25],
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
    [-9, -2.4, -9, -10.6],
    [-7.6, -10.6, -7.8, -2.5],
    [-5, -2.6, 7.5, -10.4],
    [8.2, -2.4, -6.5, -10.5],
    [-2.5, -10.6, -3, -2.4],
    [1.5, -2.5, 1.2, -10.6],
    [4.2, -10.6, 4.6, -2.6],
    [9, -10.5, 8.6, -2.5],
    [-10.4, -4, -10.2, -9],
    [10.3, -9.2, 10.4, -3.8],
    [-8, -2.3, 8, -2.9],
    [7, -10.3, -8, -10],
    [-4, -10.2, 9.5, -3.2],
    [3, -2.3, -9.8, -9.4],
    [6, -2.5, 5.6, -10.5],
    [-6, -10.4, -5.4, -2.5],
    [-1, -2.4, 2.6, -10.5],
    [2.4, -10.5, -1.4, -2.6],
  ];
  const crowd = routes.map((route, i) => ({
    who: walker(LOOKS[i % LOOKS.length]!),
    route,
    delay: r() * 2.6,
    speed: 1.7 + r() * 0.8,
    aside: 0,
    size: 0.92 + r() * 0.1,
  }));
  // and a few who only pass along the far pavement
  const strollers = [
    { who: walker(LOOKS[8]!), z: -11.6, speed: 1.5, start: 0 },
    { who: walker(LOOKS[11]!), z: -11.35, speed: -1.3, start: 14 },
    { who: walker(LOOKS[0]!), z: -11.7, speed: 1.2, start: 27 },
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
      default: { x: -7.6, z: 1.0, yaw: Math.PI * 0.8 },
      taxi: { x: -10.3, z: -3.6, yaw: Math.PI / 2 },
      tea: { x: 4.8, z: -12.4, yaw: 0 },
    },
    cameraBounds: { minX: -6.5, maxX: 6.5, minZ: -10.4, maxZ: -4.6 },
    ambience: "tokyo_street",
    fill: { sky: "#6a74bc", ground: "#40305a", intensity: 3.1 },
    // seen once, on arriving: from over the square, across the crossing to the towers
    views: { arrival: { pos: v(0, 12.5, 23), target: v(0, 6.2, -14), fov: 40 } },
    smoke: [v(-9.6, 1.5, ROW + 0.5), v(-12.1, 1.5, ROW + 0.5)],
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
      train.position.x = 50 - ((t % 17) / 17) * 130;
      for (const [i, b] of beacons.entries()) b.visible = (t + i * 0.37) % 2 < 1.2;
    },
  };
};
