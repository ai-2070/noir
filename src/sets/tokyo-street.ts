/**
 * Shibuya, an evening of August 2006, at true scale: the scramble crossing in warm
 * rain, seen from Hachiko square toward the north-west. In front the square: the
 * taxis, the dog, the telephone, the police box, the station exit at the right.
 * Across thirty-three units of road, from the left: the round 109 tower at its
 * fork, a noodle counter, a bookshop, the mouth of Center-gai, the bowed glass
 * front with the screen, a road going north, 109-2 with its round corner, and the
 * railway on its bridge. The order is the real one; the shops are invented. See
 * docs/reference/tokyo.md. OWNER: the Tokyo lane.
 */
import * as THREE from "three";
import type { DryBox, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";
import { OUTDOORS } from "./outdoors";
import * as A from "./tokyo-street-air";
import { makeCrowd, umbrellaGeometry } from "./tokyo-street-crowd";
import * as P from "./tokyo-street-parts";
import * as T from "./tokyo-street-textures";

const { lit, shining, v } = P;

/** Where the shopfronts stand across the junction, and the kerb before them. */
const ROW = -47;
const FAR_KERB = T.CROSSING.z0;
/** The kerb of the square. */
const KERB = T.CROSSING.z1;
/** The ground goes on this far in front of the square, under the foot of the frame. */
const FOOT = 27;
/** The middle of the drum the sky is painted on. */
const SKY_Z = 6;
const WHITER = new THREE.Color("#ffffff");
const WHITE = "#ffffff";

/** The road that leaves at the front left, the lane of signs, the road going north. */
const SOUTH = { x0: -40, x1: -24 } as const;
const LANE = { x0: -11, x1: -1 } as const;
const NORTH = { x0: 20, x1: 31 } as const;
/** The bowed glass building between the two. */
const GLASS = { x: 9.5, w: 21, h: 49, bow: 3.6 } as const;
/** The round tower at its fork. */
const TOWER = { x: -49, z: -68, r: 8.5, h: 38 } as const;
/** The railway: a point on it, and the way it runs, from behind the station to the back. */
const RAIL = { x: 65, z: -8, ux: -0.127, uz: -0.992 } as const;

/** One turn of the lamps, in seconds: everybody walks, then the wide road, then the two narrow ones. */
const CYCLE = 48;
const WALK_END = 23;

// ---------------------------------------------------------------------------
// Traffic
// ---------------------------------------------------------------------------

interface Vehicle {
  g: THREE.Group;
  box: { minX: number; maxX: number; minZ: number; maxZ: number };
  length: number;
  route: Route;
  /** How far along its way it is, and how fast. */
  s: number;
  speed: number;
  /** Water still to be thrown up. */
  splash: number;
}

/** A way through the junction: corners, where to wait, and when it is let go. */
class Route {
  readonly length: number;
  private readonly legs: { x: number; z: number; ux: number; uz: number; from: number; len: number }[] = [];
  constructor(
    points: readonly (readonly [number, number])[],
    /** Distance along at which the bumper stops. */
    readonly stop: number,
    readonly green: readonly [number, number],
  ) {
    let from = 0;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1]!;
      const [bx, bz] = points[i]!;
      const len = Math.hypot(bx - ax, bz - az);
      this.legs.push({ x: ax, z: az, ux: (bx - ax) / len, uz: (bz - az) / len, from, len });
      from += len;
    }
    this.length = from;
  }
  at(s: number) {
    const l = this.legs.findLast((leg) => s >= leg.from) ?? this.legs[0]!;
    const d = s - l.from;
    return { x: l.x + l.ux * d, z: l.z + l.uz * d, ux: l.ux, uz: l.uz };
  }
}

// ---------------------------------------------------------------------------
// The set
// ---------------------------------------------------------------------------

export const buildTokyoStreet: SetBuilder = () => {
  const k = new Kit();

  // ------------------------------------------------------------------ ground
  const pavers = toon(WHITE, { map: T.pavers() });
  const slabs = toon(WHITE, { map: T.kerbstones() });
  const asphalt = toon(WHITE, { map: T.asphalt() });
  const ground = (x0: number, x1: number, z0: number, z1: number, m: THREE.Material, y = 0) =>
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, m, { worldUV: [4, 4] });
  const cross = T.CROSSING;
  k.decal(620, 300, 0, -0.06, -110, toon(C.ink2));
  ground(-150, SOUTH.x0, KERB, FOOT, pavers);
  ground(SOUTH.x0, SOUTH.x1, KERB, FOOT, asphalt);
  ground(SOUTH.x1, 58, KERB, FOOT, pavers);
  ground(-150, cross.x0, FAR_KERB, KERB, asphalt);
  ground(cross.x1, 150, FAR_KERB, KERB, asphalt);
  k.decal(
    cross.x1 - cross.x0,
    KERB - FAR_KERB,
    (cross.x0 + cross.x1) / 2,
    0,
    (FAR_KERB + KERB) / 2,
    lit(T.crossing(), 0.1),
  );
  ground(-150, NORTH.x0, ROW, FAR_KERB, slabs);
  ground(NORTH.x1, 150, ROW, FAR_KERB, slabs);
  ground(NORTH.x0, NORTH.x1, -200, FAR_KERB, asphalt);
  ground(LANE.x0, LANE.x1, -150, ROW, slabs);
  ground(-68, -33, -160, ROW, asphalt);
  // the bars over the two narrow roads
  k.decal(SOUTH.x1 - SOUTH.x0, 5.8, (SOUTH.x0 + SOUTH.x1) / 2, 0.012, -4, lit(T.zebra(16, 5.8), 0.1));
  k.decal(NORTH.x1 - NORTH.x0, 5.6, (NORTH.x0 + NORTH.x1) / 2, 0.012, -43, lit(T.zebra(11, 5.6), 0.1));
  const kerb = toon(C.grey2);
  for (const [x0, x1, z] of [
    [-150, SOUTH.x0, KERB],
    [SOUTH.x1, 150, KERB],
    [-150, NORTH.x0, FAR_KERB],
    [NORTH.x1, 150, FAR_KERB],
  ] as const)
    k.box(x1 - x0, 0.12, 0.32, (x0 + x1) / 2, 0, z, kerb, { cast: false });
  for (const x of [SOUTH.x0, SOUTH.x1]) k.box(0.32, 0.12, FOOT - KERB, x, 0, (FOOT + KERB) / 2, kerb, { cast: false });
  for (const x of [NORTH.x0, NORTH.x1]) k.box(0.32, 0.12, 150, x, 0, FAR_KERB - 75, kerb, { cast: false });
  // lines on the roads: where to stop, and the middle
  const paint = toon(C.grey4);
  const yellow = toon(C.brass2);
  k.decal(0.8, 15, -54.6, 0.014, -31.5, paint);
  k.decal(0.8, 15, 43.6, 0.014, -15.5, paint);
  k.decal(7, 0.8, SOUTH.x0 + 4, 0.014, -0.4, paint);
  k.decal(5, 0.8, NORTH.x1 - 3, 0.014, -47, paint);
  for (const s of [-1, 1])
    for (let x = 57; x < 145; x += 7) {
      k.decal(4, 0.32, s * x, 0.014, -23.5, yellow);
      for (const z of [-31.5, -15.5]) k.decal(3, 0.22, s * x, 0.014, z, paint);
    }
  for (let z = 4; z < FOOT; z += 6) k.decal(0.28, 3.4, (SOUTH.x0 + SOUTH.x1) / 2, 0.014, z, yellow);
  for (let z = -52; z > -170; z -= 7) k.decal(0.28, 4, (NORTH.x0 + NORTH.x1) / 2, 0.014, z, yellow);
  // the raised yellow strip that leads the blind along the kerb, and in from the station
  const tactile = toon(C.brass2, { emissive: C.brass0, emissiveIntensity: 0.5 });
  for (let x = SOUTH.x1 + 0.6; x < 54; x += 0.62) k.decal(0.54, 0.54, x, 0.016, -6.1, tactile);
  for (let z = -5.4; z < 5.6; z += 0.62) k.decal(0.54, 0.54, 26, 0.016, z, tactile);
  for (let x = 26; x < 56; x += 0.62) k.decal(0.54, 0.54, x, 0.016, 5.4, tactile);
  for (let x = -52; x < NORTH.x0; x += 0.62) k.decal(0.54, 0.54, x, 0.016, -41, tactile);
  for (let x = NORTH.x1 + 0.6; x < 53; x += 0.62) k.decal(0.54, 0.54, x, 0.016, -41, tactile);
  // water lying about, holding the neon
  const pool = rng(71);
  /** Where rings spread, and where steam comes up. */
  const pools: { x: number; z: number; rx: number; rz: number }[] = [];
  const drains: THREE.Vector3[] = [];
  for (let i = 0; i < 34; i++) {
    const near = i < 16;
    const x = near ? -20 + pool() * 72 : -52 + pool() * 104;
    const z = near ? -3 + pool() * 25 : [-41.8, -44.5, -20, -30][i % 4]! + pool() * 2;
    if (!near && x > NORTH.x0 - 2 && x < NORTH.x1 + 2) continue;
    const w = 1.6 + pool() * 3;
    const d = 0.6 + pool() * 0.8;
    pools.push({ x, z, rx: w * 0.42, rz: d * 0.4 });
    for (const [dx, dz, sw, sd] of [
      [0, 0, 0.8, 0.6],
      [0.3, 0.14, 0.55, 0.45],
      [-0.32, -0.1, 0.5, 0.45],
      [0.08, -0.26, 0.45, 0.3],
    ] as const)
      k.decal(w * sw, d * sd * 1.4, x + dx * w, 0.02, z + dz * d, toon(C.blue0));
    k.decal(w * 0.26, 0.1, x - w * 0.1, 0.024, z - d * 0.14, toon(C.neonPink, { emissive: C.red2 }));
    k.decal(w * 0.16, 0.1, x + w * 0.2, 0.024, z + d * 0.14, toon(C.neonTeal, { emissive: C.blue1 }));
  }

  // the ground nearest the eye: bands of paler stone, drain covers, sheets of water
  // that hold what stands over them, the guiding strip going on to the station's side
  const band = toon(C.grey1);
  for (const z of [3.2, 13.6, 19.6]) k.decal(80, 0.7, 16, 0.01, z, band);
  for (const x of [-14.5, 0.5, 15.5, 30.5, 45.5]) k.decal(0.7, FOOT - KERB - 1.4, x, 0.009, (FOOT + KERB) / 2, band);
  for (let x = SOUTH.x1 + 1; x < 54; x += 0.62) k.decal(0.54, 0.54, x, 0.016, 15.6, tactile);
  for (const [x, z] of [
    [-9, 1.4],
    [12, 5.6],
    [-3, 17.4],
    [22, 14.6],
    [38, 7.8],
  ] as const) {
    drains.push(v(x, 0.05, z));
    k.decal(1.5, 1.5, x, 0.014, z, toon(C.grey0));
    for (let i = 0; i < 5; i++) k.decal(1.2, 0.12, x, 0.018, z - 0.5 + i * 0.25, toon(C.ink2));
  }
  const sheet = rng(73);
  for (const [x, z, w, d] of [
    [-16, 13.4, 9, 2.2],
    [-3.6, 7.4, 6, 1.3],
    [4, 14.4, 11, 2.4],
    [18, 12.9, 7, 1.7],
    [28, 16.8, 10, 2.4],
    [44, 13.8, 9, 2],
    [13, 19.4, 10, 2.2],
    [-19, 1.8, 5, 1.2],
    [14, 6.6, 5, 1.1],
  ] as const) {
    pools.push({ x, z, rx: w * 0.4, rz: d * 0.4 });
    for (let i = 0; i < 6; i++) {
      const round = new THREE.CircleGeometry(0.5, 11);
      round.scale(w * (0.4 + sheet() * 0.32), d * (0.5 + sheet() * 0.35), 1);
      k.add(round, x + (sheet() - 0.5) * w * 0.55, 0.02 + i * 0.0004, z + (sheet() - 0.5) * d * 0.5, toon(C.blue0), {
        rot: [-Math.PI / 2, 0, 0],
        cast: false,
      });
    }
  }
  // two covers in the roadway, where the warm air of the drains comes up through the rain
  for (const [x, z] of [
    [-16, -25],
    [25, -21],
  ] as const) {
    k.cyl(0.95, 0.95, 0.05, x, 0, z, toon(C.grey1), 16, { cast: false });
    k.cyl(0.7, 0.7, 0.06, x, 0, z, toon(C.ink2), 14, { cast: false });
    drains.push(v(x, 0.1, z));
  }

  // -------------------------------------------------------- the edges he can reach
  // the front of the square: beds of azalea, low enough to look over
  P.hedge(k, SOUTH.x1, 4, 10.5, 5);
  P.hedge(k, 9, 34, 10.5, 6);
  P.hedge(k, 39, 56, 10.5, 7);
  for (const x of [6.5, 36.5]) P.chainPosts(k, x - 2.4, x + 2.4, 9.65);
  P.railing(k, -53.8, 9.4, SOUTH.x0, 9.4);
  P.railing(k, SOUTH.x0 - 0.3, 0.2, SOUTH.x0 - 0.3, 9.4);
  P.railing(k, -53.8, KERB, -53.8, 9.4);
  P.railing(k, -53.8, ROW, -53.8, FAR_KERB);
  P.railing(k, 53.8, ROW, 53.8, FAR_KERB);
  P.railing(k, 40.6, KERB + 0.3, 53.8, KERB + 0.3);
  P.chainPosts(k, -18, -3, KERB + 0.4);
  // roads are closed by what drives on them
  k.collide(-54.6, (KERB + FAR_KERB) / 2, 1, KERB - FAR_KERB);
  k.collide(47.6, (KERB + FAR_KERB) / 2, 14, KERB - FAR_KERB - 0.6);
  k.collide((SOUTH.x0 + SOUTH.x1) / 2, 5, SOUTH.x1 - SOUTH.x0, 10);
  k.collide((NORTH.x0 + NORTH.x1) / 2, -47, NORTH.x1 - NORTH.x0, 1);
  k.collide(-43.4, -51, 21.2, 1);
  k.collide(-54, -50, 1, 6);

  // -------------------------------------------------------------- the square
  k.push(7, 0, -0.6);
  P.hachiko(k);
  k.pop();
  k.push(29, 0, -4);
  P.phoneBooth(k);
  k.pop();
  // somebody's spent matches by its foot
  for (let i = 0; i < 6; i++)
    k.box(0.22, 0.03, 0.04, 30.3 + (i % 3) * 0.17, 0.02, -2.9 + i * 0.13, toon(C.wood7), { rot: [0, i * 1.3, 0] });
  P.koban(k, 41, 50, -5.5, 1.5);
  P.stationExit(k, 56, -7.5, 24);
  k.collide(56, 2, 2, 24);
  // the umbrella stand somebody has put out for the ones left behind
  k.cyl(0.62, 0.52, 1.1, -14, 0, 6.4, toon(C.grey1), 12);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const x = -14 + Math.cos(a) * 0.36;
    const z = 6.4 + Math.sin(a) * 0.36;
    k.cyl(0.13, 0.05, 1.5, x, 0.4, z, toon(i % 4 ? C.blue5 : C.blue3, { emissive: C.blue0 }), 7, {
      rot: [Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14],
    });
    k.box(0.08, 0.3, 0.08, x + Math.cos(a) * 0.1, 1.86, z + Math.sin(a) * 0.1, toon(C.grey6));
  }
  k.collide(-14, 6.4, 1.2, 1.2);
  // round benches with an evergreen in the middle, bicycles left against the rail
  for (const x of [-7.5, 19]) {
    k.cyl(1.3, 1.3, 0.2, x, 0.75, 7.6, toon(C.wood5), 16);
    k.cyl(0.9, 1.1, 0.75, x, 0, 7.6, toon(C.grey2), 12);
    k.cyl(0.75, 0.75, 0.35, x, 0.9, 7.6, toon(C.grey3), 14);
    k.sphere(0.85, x, 1.5, 7.6, toon(WHITE, { map: T.leaves(), emissive: C.green1 }), {
      worldUV: [3, 3],
      squash: [1, 0.8, 1],
    });
    k.collide(x, 7.6, 2.7, 2.7);
  }
  for (let i = 0; i < 6; i++) {
    const x = -52 + i * 1.3;
    for (const dz of [-0.95, 0.95])
      k.add(new THREE.TorusGeometry(0.58, 0.05, 4, 14), x, 0.62, 7.4 + dz, toon(C.grey1), { rot: [0, Math.PI / 2, 0] });
    k.box(0.08, 0.08, 1.7, x, 0.95, 7.4, toon([C.red3, C.blue2, C.grey4][i % 3]!), { rot: [0.12, 0, 0] });
    k.box(0.7, 0.07, 0.08, x, 1.75, 6.7, toon(C.grey3));
    k.box(0.55, 0.42, 0.5, x, 1.3, 6.3, toon(C.grey2));
  }
  k.collide(-48.7, 7.4, 8.4, 2.8);

  P.lamp(k, -18.6, -6.2, 1);
  P.lamp(k, 24.4, -6.2, -1);
  P.lamp(k, -36.4, -40.8, 1);
  P.lamp(k, 18.8, -40.8, 1);
  P.lamp(k, 41.4, -40.8, 1);
  P.lamp(k, -44, 8.6, 1);
  for (const [z, seed] of [
    [-58, 61],
    [-76, 62],
    [-96, 63],
    [-120, 64],
  ] as const) {
    P.tree(k, NORTH.x1 - 1.2, z, seed, 14);
    if (seed % 2) P.tree(k, NORTH.x0 + 1.0, z - 9, seed + 9, 13);
  }

  // ----------------------------------------------------- across the crossing
  // --- the tower at the fork, white tile and one tall hoarding
  {
    const { x, z, r, h } = TOWER;
    const foot = 7.4;
    const drum = new THREE.CylinderGeometry(r, r, h - foot, 36, 1, true);
    k.add(drum, x, foot + (h - foot) / 2, z, lit(T.cylinder(2 * Math.PI * r, h - foot), 0.6), {
      // turned a little to face the square
      rot: [0, Math.PI + 0.4, 0],
      cast: false,
    });
    k.cyl(r + 0.3, r + 0.3, 0.9, x, h, z, toon(C.grey5), 36, { cast: false });
    k.cyl(r - 2, r - 2, 1.2, x, h + 0.9, z, toon(C.grey2), 30, { cast: false });
    // its two flanks run back from the drum between the roads
    for (const s of [-1, 1]) {
      k.push(x + s * 6.2, 0, z - 14, s * -0.16);
      k.box(9, h - 6, 26, 0, 0, 0, lit(T.storeys("pale", 9), 0.4), { worldUV: [T.TILE.w, T.TILE.h], cast: false });
      k.pop();
    }
    // the doors: a ring of light under a white band, and the name again where one walks in
    k.cyl(r - 0.9, r - 0.9, foot, x, 0, z, toon(C.skin1, { emissive: C.wood5 }), 36, { cast: false });
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.24;
      k.box(0.35, foot, 0.35, x + Math.sin(a) * (r - 0.6), 0, z + Math.cos(a) * (r - 0.6), toon(C.grey3), {
        cast: false,
      });
    }
    k.cyl(r + 0.8, r + 0.8, 0.8, x, foot - 0.7, z, toon(C.grey6), 36, { cast: false });
    k.cyl(r + 2.6, r + 2.8, 0.3, x, 0, z, toon(C.grey3), 36);
    k.cyl(r + 1.6, r + 1.8, 0.6, x, 0, z, toon(C.grey4), 36);
    P.sign(k, T.numberBoard(false), x + 1.2, foot + 0.4, z + r + 0.9, 0.17, 0.05);
    P.house(k, [-90, -68, -76, ROW], 7, 42, "tile", 21);
    P.shops(k, -90, -68, ROW + 0.1, 3);
    P.shopsAside(k, -67.9, -76, ROW, 1, 4);
    P.house(k, [-96, -69, -112, -80], 0, 34, "grey", 22);
    P.house(k, [-94, -66, -158, -116], 0, 30, "flats", 23);
    P.house(k, [-62, -40, -160, -112], 0, 32, "dark", 24);
    P.blade(k, T.blade("カラオケ", C.light, C.blue2, C.ink1), -66.4, 9, -55, 0.2);
    P.blade(k, T.blade("くすり", C.light, C.green4, C.ink1), -66.4, 8, -72, 0.2);
    P.blade(k, T.blade("喫茶", C.ink1, C.brass3, C.ink1), -34.6, 8, -64, 0.2);
  }
  // further along to the left
  P.house(k, [-116, -90, -76, ROW], 7, 46, "dark", 25);
  P.house(k, [-152, -116, -76, ROW], 7, 38, "pale", 26);
  P.shops(k, -152, -90, ROW + 0.1, 5);
  P.sign(k, T.board("寿司", C.ink1, C.grey6), -78, 7.6, ROW + 0.4);
  P.sign(k, T.board("居酒屋", C.light, C.red3), -98, 7.6, ROW + 0.4);
  P.blade(k, T.blade("ビール", C.ink1, C.brass3, C.ink1), -88.6, 9, ROW + 1.4);

  /** An open shop: floor, back and sides, and a deep board over the front to carry the name. */
  const openShop = (x0: number, x1: number, back: THREE.Texture, depth: number, floorInk: string, side: string) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const h = 6;
    k.box(w, 0.12, depth, cx, 0, ROW - depth / 2, toon(floorInk), { cast: false });
    k.panel(w, h, cx, h / 2, ROW - depth, lit(back, 0.62));
    for (const x of [x0 + 0.25, x1 - 0.25])
      k.box(0.5, h, depth, x, 0, ROW - depth / 2, toon(side, { emissive: C.ink2 }), { cast: false });
    k.box(w, 1.6, 0.9, cx, h - 0.2, ROW - 0.35, toon(C.ink3), { cast: false });
    k.box(w - 1.4, 0.14, 0.5, cx, h - 0.4, ROW - 1.4, glow(C.skin1, 1.9), { cast: false });
    k.collide(cx, ROW - 3, w, 6);
  };
  /** Somebody's back on a stool. */
  const sitter = (x: number, z: number, coat: string) => {
    k.cyl(0.42, 0.42, 0.14, x, 1.15, z, toon(C.red3), 10);
    k.cyl(0.09, 0.09, 1.15, x, 0, z, toon(C.grey3), 6);
    if (!coat) return;
    k.box(0.72, 0.5, 0.75, x, 1.28, z - 0.1, toon(C.ink4));
    k.box(0.76, 1.15, 0.45, x, 1.65, z, toon(coat));
    for (const s of [-1, 1]) k.box(0.2, 0.25, 0.85, x + s * 0.4, 2.15, z - 0.35, toon(coat));
    k.sphere(0.27, x, 3.08, z - 0.05, toon(C.ink2), { squash: [0.9, 1.1, 1] });
  };

  // --- the noodle counter, and seven floors of other people's business over it
  openShop(-33, -22, T.kitchenWall(11, 6), 5, C.grey1, C.wood3);
  k.box(9, 1.75, 1.1, -26.8, 0, ROW - 2.3, toon(C.wood4));
  k.box(9.2, 0.14, 1.5, -26.8, 1.75, ROW - 2.2, toon(C.wood6));
  for (const [i, coat] of [C.grey6, "", C.ink5, C.grey5, "", C.blue4].entries())
    sitter(-30.4 + i * 1.45, ROW - 1.1, coat);
  for (let i = 0; i < 6; i++)
    k.cyl(0.3, 0.2, 0.26, -30.4 + i * 1.45, 1.9, ROW - 2.2, toon(i % 2 ? C.red3 : C.grey6), 10);
  // the ticket machine by the door: one pays before one sits
  k.box(1.1, 3.1, 0.8, -32, 0, ROW + 0.3, toon(C.red4));
  k.box(0.9, 1.4, 0.06, -32, 1.4, ROW + 0.72, glow(C.skin1, 1.1), { cast: false });
  for (let i = 0; i < 12; i++)
    k.box(
      0.2,
      0.2,
      0.05,
      -32.3 + (i % 3) * 0.3,
      1.55 + Math.floor(i / 3) * 0.3,
      ROW + 0.77,
      toon([C.red4, C.blue2, C.green4][i % 3]!),
      {
        cast: false,
      },
    );
  k.collide(-32, ROW + 0.4, 1.1, 0.9);
  // the cloth over the door, cut in five, and two paper lanterns as big as a child
  /** Things on a string, moved by the wind: hung from the top, `heavy` ones less. */
  const hung: { g: THREE.Group; heavy: number }[] = [];
  const hang = (x: number, y: number, z: number, heavy: number, make: (one: Kit) => void) => {
    const one = new Kit();
    make(one);
    const g = one.build();
    g.position.set(x, y, z);
    // the kit freezes its meshes; the group that carries them may still turn
    hung.push({ g, heavy });
  };
  for (let i = 0; i < 5; i++)
    hang(-30 + i * 1.6, 5.86, ROW + 0.25, 1, (one) =>
      one.box(1.5, 1.35, 0.07, 0, -1.36, 0, toon(C.red3, { emissive: C.red1 }), { cast: false }),
    );
  k.box(8.6, 0.1, 0.1, -26.8, 5.86, ROW + 0.25, toon(C.wood6), { cast: false });
  for (const x of [-32, -22.9]) {
    hang(x, 5.9, ROW + 0.95, 2.4, (one) => {
      one.cyl(0.7, 0.7, 1.7, 0, -2, 0, glow(C.red5, 1.15), 12);
      for (const y of [-2.1, -0.4]) one.cyl(0.5, 0.5, 0.2, 0, y, 0, toon(C.ink2), 12);
    });
  }
  P.house(k, [-33, -22, -76, ROW], 7.4, 44, "dark", 27);
  P.sign(k, T.board("ラーメン", C.grey6, C.red3), -27.5, 7.0, ROW + 0.5, 0.19);
  P.sign(k, T.board("居酒屋", C.light, C.red3), -26, 11.6, ROW + 0.3);
  P.sign(k, T.board("寿司", C.ink1, C.grey6), -25.4, 16.4, ROW + 0.3, 0.24);
  P.sign(k, T.board("喫茶", C.light, C.green3), -26, 21.6, ROW + 0.3, 0.26);
  P.sign(k, T.board("占い", C.light, C.dusk0), -26, 27, ROW + 0.3, 0.26);
  P.blade(k, T.blade("カラオケ", C.light, C.neonPink, C.ink1), -32, 10.6, ROW + 1.4, 0.24);
  k.panel(9.4, 4, -27.5, 47.2, ROW - 1, shining(T.hoarding("drug"), 1.2));

  // --- the second-hand bookshop, its stock out under an awning
  openShop(-22, -11, T.shelfWall(11, 6), 6, C.wood2, C.wood3);
  for (let i = 0; i < 11; i++)
    k.box(0.98, 0.14, 2.6, -21.5 + i, 5.4, ROW + 1.1, toon(i % 2 ? C.green2 : C.green3), {
      rot: [0.32, 0, 0],
      cast: false,
    });
  P.sign(k, T.board("古本", C.grey6, C.green2), -16.5, 6.9, ROW + 0.5, 0.26);
  {
    const spines = [C.red3, C.green3, C.blue2, C.brass1, C.grey4, C.wood6, C.grey6];
    const r = rng(61);
    // three barrows of cheap ones, spines up
    for (const [x, w] of [
      [-19.4, 3.4],
      [-15.9, 2.6],
    ] as const) {
      const z = ROW + 1.5;
      k.box(w, 1.5, 1.3, x, 0, z, toon(C.wood4));
      k.box(w + 0.15, 0.12, 1.45, x, 1.5, z, toon(C.wood5));
      for (const dz of [-0.32, 0.34])
        for (let px = x - w / 2 + 0.1; px < x + w / 2 - 0.16;) {
          const t = 0.12 + r() * 0.14;
          k.box(t, 0.5 + r() * 0.22, 0.42, px + t / 2, 1.62, z + dz, toon(spines[Math.floor(r() * spines.length)]!));
          px += t + 0.02;
        }
      k.collide(x, z, w, 1.4);
    }
    // bundles tied with string, and bare bulbs over the lot
    for (const [x, z] of [
      [-21.2, ROW + 2.6],
      [-17.2, ROW + 2.7],
    ] as const) {
      k.box(0.95, 0.6, 0.7, x, 0, z, toon(C.grey5));
      k.box(0.08, 0.63, 0.73, x, 0, z, toon(C.wood3));
    }
    for (const x of [-20, -16.5, -13]) k.sphere(0.2, x, 4.6, ROW + 1.6, glow(C.skin1, 2.4), { cast: false });
    k.box(1.3, 0.16, 1.0, -13.4, 0.9, ROW + 1.1, toon(C.wood5));
    for (const dx of [-0.5, 0.5]) k.box(0.12, 0.9, 0.8, -13.4 + dx, 0, ROW + 1.1, toon(C.wood3));
  }
  P.house(k, [-22, -11, -76, ROW], 7.4, 38, "tile", 28);
  // the smaller, curved screen over it, and adverts on the roof
  k.push(-16.5, 12.6, ROW);
  k.add(P.bowed(10.4, 1.1, 7.6), 0, 0, 0.1, toon(C.ink2), { cast: false });
  k.add(P.bowed(9.6, 1.0, 6.4), 0, 0.6, 0.45, shining(T.hoarding("face"), 1.2), { cast: false });
  k.pop();
  P.blade(k, T.blade("くすり", C.light, C.green4, C.ink1), -21, 23, ROW + 1.2, 0.26);
  P.sign(k, T.board("お茶", C.light, C.green4), -16.5, 39.6, ROW + 0.2, 0.34);
  k.box(9.8, 1.9, 0.4, -16.5, 45.4, ROW + 0.1, glow(C.blue3, 0.95), { cast: false });

  // --- Center-gai: a canyon of signs going back a hundred units
  {
    const { x0, x1 } = LANE;
    const cx = (x0 + x1) / 2;
    for (const x of [x0 + 0.5, x1 - 0.5]) {
      k.box(0.5, 11.6, 0.5, x, 0, ROW + 1.6, toon(C.grey3));
      k.collide(x, ROW + 1.6, 0.6, 0.6);
    }
    P.sign(k, T.board("センター街", C.grey6, C.red3, C.brass2), cx, 10.1, ROW + 1.7, 0.166);
    // its houses, block after block, shops along their feet
    const blocks: [number, number, T.Tone, number][] = [
      [-104, -78, "grey", 31],
      [-132, -106, "flats", 32],
      [-160, -134, "dark", 33],
    ];
    for (const [z0, z1, tone, seed] of blocks) {
      P.house(k, [-30, x0, z0, z1], 0, 26 + (seed % 3) * 5, tone, seed);
      P.house(k, [x1, NORTH.x0, z0, z1], 0, 30 - (seed % 3) * 4, tone === "grey" ? "tile" : "grey", seed + 5);
    }
    P.shopsAside(k, x0 + 0.1, -160, ROW - 0.4, 1, 6);
    P.shopsAside(k, x1 - 0.1, -160, ROW - 0.4, -1, 7);
    // signs hung out over the lane from both sides, over and over
    const words = [
      ["カラオケ", C.light, C.neonPink],
      ["居酒屋", C.light, C.red3],
      ["ラーメン", C.ink1, C.brass3],
      ["占い", C.light, C.dusk0],
      ["くすり", C.light, C.green4],
      ["寿司", C.ink1, C.grey6],
      ["喫茶", C.light, C.blue2],
      ["ビール", C.ink1, C.skin1],
    ] as const;
    for (let i = 0; i < 22; i++) {
      const [text, fg, bg] = words[(i * 3) % words.length]!;
      const left = i % 2 === 0;
      const z = ROW - 3.4 - i * 4.4 - (left ? 0 : 1.2);
      const dot = 0.155;
      const x = left ? x0 + 1.45 : x1 - 1.45;
      P.blade(k, T.blade(text, fg, bg, C.ink1), x, 6.6 + ((i * 7) % 5) * 0.9, z, dot);
      if (i % 3 === 0) k.panel(2.2, 13, left ? x0 + 1.3 : x1 - 1.3, 22, z - 0.6, shining(T.signColumn(), 1));
      // light spilling out of a door, and what the wet stones make of it
      if (i < 14)
        k.decal(
          3,
          2.4,
          left ? x0 + 2 : x1 - 2,
          0.03,
          z,
          toon([C.wood5, C.dusk0, C.blue1, C.red2][i % 4]!, { emissive: C.wood1 }),
        );
      if (i % 2 === 0) k.box(x1 - x0, 0.06, 0.06, cx, 13 + (i % 4), z, toon(C.ink2), { cast: false });
    }
    // a lit house across the far end
    k.panel(30, 26, cx, 13, -162, lit(T.storeys("tile", 44), 0.7));
    P.shops(k, cx - 14, cx + 14, -161.8, 9);
    P.sign(k, T.board("カラオケ", C.light, C.neonPink), cx, 9, -161, 0.26);
    // posts across the lane where the deliveries stop
    P.chainPosts(k, x0 + 0.6, x1 - 0.6, -60.6);
    for (const x of [x0 - 0.3, x1 + 0.3]) k.collide(x, -54.5, 1, 15);
  }

  // --- the bowed glass front with the screen
  {
    const { x, w, h, bow } = GLASS;
    k.box(w, h - 1, 28, x, 0, ROW - 14.2, lit(T.storeys("glass", 12), 0.45), {
      worldUV: [T.TILE.w, T.TILE.h],
      cast: false,
    });
    k.add(P.bowed(w, bow, h, 24), x, 0, ROW, lit(T.glassFront(w + 1.6, h), 0.62), { cast: false });
    for (const [y, high, c] of [
      [6.4, 0.7, C.grey5],
      [h - 3.4, 0.5, C.blue4],
      [h - 0.2, 0.5, C.ink3],
    ] as const)
      k.add(P.bowed(w + 0.4, bow + 0.25, high, 24), x, y, ROW, toon(c), { cast: false });
    // the frame of the screen, and the bars of white light that lean in to its top corners
    k.add(P.bowed(18.6, 2.7, 12.4, 18), x, 7.1, ROW + 1.05, toon(C.ink1, { side: THREE.DoubleSide }), { cast: false });
    for (const s of [-1, 1])
      k.box(0.6, 9, 0.6, x + s * 9.4, h - 10, ROW + 1.4, glow(C.light, 1.6), { cast: false, rot: [0, 0, s * 0.36] });
    P.sign(k, T.board("夏祭り", C.light, C.ink1), x, 24, ROW + bow + 0.4, 0.38, 0);
    // glass doors under the cafe, always somebody in them
    k.box(5, 3.6, 0.3, x, 0, ROW + bow - 0.05, glow(C.skin1, 1.2), { cast: false });
    for (const dx of [-2.5, 0, 2.5]) k.box(0.16, 3.7, 0.4, x + dx, 0, ROW + bow, toon(C.ink3), { cast: false });
    for (const [dx, depth] of [
      [0, bow],
      [-6, bow * 0.62],
      [6, bow * 0.62],
    ] as const)
      k.collide(x + dx, ROW + depth / 2, 7, depth);
    k.collide(x, ROW - 3, w, 6);
  }

  // --- the road north: houses both sides, and an end one can see
  P.house(k, [33, 56, -104, -76], 0, 34, "pale", 41);
  P.house(k, [33, 58, -146, -108], 0, 28, "flats", 42);
  P.shopsAside(k, 32.9, -146, -76, -1, 8);
  P.shopsAside(k, NORTH.x0 + 0.1, -160, ROW - 26, 1, 11);
  P.house(k, [8, 48, -226, -204], 0, 21, "dark", 43);
  for (const [text, z, c] of [
    ["喫茶", -80, C.green4],
    ["寿司", -94, C.red3],
    ["カラオケ", -112, C.neonPink],
  ] as const) {
    P.blade(k, T.blade(text, C.light, c, C.ink1), 31.6, 8, z, 0.2);
    k.panel(2.4, 16, 21.4, 14, z + 6, shining(T.signColumn(), 1));
  }

  // --- 109-2: the paper shop at its foot, the round corner over that
  openShop(31.6, 42.4, T.paperWall(10.8, 6), 5, C.wood4, C.wood5);
  k.box(6.4, 1.7, 1.2, 35.6, 0, ROW - 2.2, toon(C.wood3));
  k.box(6.6, 0.14, 1.5, 35.6, 1.7, ROW - 2.2, toon(C.wood6));
  // the order book, open, and sheets hung up to show the fibre
  k.box(1.1, 0.08, 0.7, 36.4, 1.84, ROW - 2.1, toon(C.grey6));
  for (let i = 0; i < 4; i++)
    k.box(
      1.15,
      1.7,
      0.05,
      32.9 + i * 1.35,
      3.7,
      ROW - 0.9,
      toon([C.grey6, C.skin1, C.grey5, C.blue5][i]!, { emissive: C.grey1 }),
      {
        cast: false,
      },
    );
  // a paper lantern, the shop's own wares
  hang(41.4, 5.9, ROW + 0.9, 2.2, (one) => {
    one.cyl(0.75, 0.75, 1.9, 0, -2.3, 0, glow("#e9b46a", 1.2), 14);
    for (const y of [-2.4, -0.5]) one.cyl(0.55, 0.55, 0.2, 0, y, 0, toon(C.ink2), 14);
  });
  P.sign(k, T.board("和紙", C.ink1, C.grey6, C.wood2), 37.2, 6.9, ROW + 0.5, 0.25);
  {
    const top = 42;
    P.house(k, [31, 42.4, -75, ROW - 2], 7.2, top - 3, "pale", 45);
    P.house(k, [42.4, 55, -75, ROW], 7.4, top - 5, "glass", 46);
    k.add(P.bowed(10.4, 4.4, top - 11.2, 22), 36.2, 11.2, ROW - 2.4, lit(T.roundCorner(14.6, top - 11.2), 0.62), {
      rot: [0, -0.24, 0],
      cast: false,
    });
    k.cyl(4.7, 4.7, 0.5, 36.2, top - 0.2, ROW - 2.8, toon(C.grey4), 26, { cast: false });
    // the wire crown, and the zigzag of light along the roof
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      k.box(0.22, 4.4, 0.22, 36.2 + Math.sin(a) * 4, top, ROW - 2.8 + Math.cos(a) * 4, toon(C.grey5), { cast: false });
    }
    for (const y of [top + 2, top + 4.3])
      k.add(new THREE.TorusGeometry(4, 0.16, 4, 24), 36.2, y, ROW - 2.8, toon(C.grey6), {
        rot: [Math.PI / 2, 0, 0],
        cast: false,
      });
    for (let i = 0; i < 8; i++)
      k.box(0.3, 2.1, 0.3, 42.6 + i * 1.5, top - 4.6, ROW + 0.2, glow(C.blue5, 1.6), {
        cast: false,
        rot: [0, 0, i % 2 ? 0.7 : -0.7],
      });
    // its number where the walking eye finds it, a dark screen, the column of little signs
    P.sign(k, T.numberBoard(true), 36.6, 11.6, ROW + 2.2, 0.17, 0.04);
    k.box(9, 6.6, 0.5, 47.6, 12.6, ROW + 0.2, toon(C.ink1), { cast: false });
    k.panel(2.6, 26, 53.4, 21, ROW + 0.4, shining(T.signColumn(), 1.05));
  }

  // --- the pachinko hall beside it
  openShop(42.4, 53.4, T.pachinkoWall(11, 6), 2.2, C.grey3, C.red2);
  for (let i = 0; i < 5; i++) {
    k.box(0.14, 5.2, 0.2, 43 + i * 2.45, 0, ROW + 0.1, toon(C.grey5), { cast: false });
    k.box(
      2.3,
      4.9,
      0.05,
      44.2 + Math.min(i, 3) * 2.45,
      0.1,
      ROW + 0.1,
      toon(C.blue4, { transparent: true, opacity: 0.09 }),
      {
        cast: false,
      },
    );
  }
  P.sign(k, T.board("パチンコ", C.brass3, C.red3, C.brass2), 47.9, 7.0, ROW + 0.5, 0.185);
  for (let i = 0; i < 14; i++)
    k.box(0.34, 0.34, 0.2, 43 + i * 0.78, 6.3, ROW + 0.5, glow(i % 2 ? C.brass3 : C.neonPinkLt, 2), { cast: false });
  // little pines in pots, congratulating the new machines
  for (const x of [43.4, 52.4]) {
    k.cyl(0.5, 0.38, 0.9, x, 0, ROW + 1.1, toon(C.blue2), 9);
    k.cyl(0.08, 0.1, 0.7, x, 0.9, ROW + 1.1, toon(C.wood3), 6);
    for (const [dy, w] of [
      [1.6, 0.8],
      [2.15, 0.6],
      [2.65, 0.4],
    ] as const)
      k.sphere(w, x, dy, ROW + 1.1, toon(C.green3), { squash: [1, 0.5, 1] });
    k.collide(x, ROW + 1.1, 1.0, 1.0);
  }

  // --------------------- the railway, crossing the road on the station's side
  const turn = Math.atan2(-RAIL.uz, RAIL.ux);
  k.push(RAIL.x, 0, RAIL.z, turn);
  {
    // x runs away from the camera; -z is the side toward the junction
    const [a, b] = [-2, 150];
    const [cx, w] = [(a + b) / 2, b - a];
    const girder = toon(C.green5, { emissive: C.green1 });
    k.box(w, 2.9, 0.4, cx, 9.2, -5, girder, { cast: false });
    k.box(w, 1.2, 10, cx, 9.2, 0, toon(C.grey1), { cast: false });
    k.box(w, 0.3, 0.9, cx, 12.1, -5, toon(C.grey3), { cast: false });
    k.box(w, 0.3, 0.9, cx, 9.0, -5, toon(C.grey2), { cast: false });
    for (let x = a; x < b; x += 3.2) k.box(0.3, 2.9, 0.3, x, 9.2, -5.3, toon(C.green4), { cast: false });
    for (let x = a; x < b; x += 13) {
      k.box(0.3, 9, 0.3, x, 12, 4.4, toon(C.grey1), { cast: false });
      k.box(0.2, 0.2, 7, x, 20.4, 1, toon(C.grey1), { cast: false });
    }
    k.box(w, 0.08, 0.08, cx, 20, 0, toon(C.grey1), { cast: false });
    // on concrete either side of the road
    for (const x of [1.5, 32]) {
      k.box(2.4, 9.2, 9.4, x, 0, 0, toon(C.grey2), { cast: false });
      k.box(2.6, 0.6, 9.8, x, 8.6, 0, toon(C.grey3), { cast: false });
    }
    k.box(110, 9, 9, 90, 0, 0.4, toon(C.grey1), { cast: false });
    // the bays under the arch are shops too
    k.push(16.5, 9.35, -5.35, Math.PI);
    P.sign(k, T.board("ＪＲ 渋谷駅", C.green2, C.grey6, C.grey6), 0, 0, 0, 0.17, 0, 1.05);
    k.pop();
    for (let x = 4; x < 31; x += 6.5) k.box(2.6, 0.12, 0.5, x, 9.0, 0, glow(C.light, 1.6), { cast: false });
  }
  k.pop();
  // beyond it, up the hill to the east
  P.house(k, [70, 96, -78, ROW], 7, 44, "tile", 51);
  P.house(k, [96, 152, -78, ROW], 7, 39, "grey", 52);
  P.shops(k, 68, 152, ROW + 0.1, 12);
  P.sign(k, T.board("居酒屋", C.light, C.red3), 82, 7.6, ROW + 0.4);
  P.sign(k, T.board("くすり", C.light, C.green4), 104, 7.6, ROW + 0.4);
  // the near corners: the block left of the south road, the store over the station
  P.house(k, [-150, -57.5, -8, 34], 7, 36, "dark", 53);
  P.shopsAside(k, -57.4, -8, 34, 1, 13);
  k.push(-57.2, 0, 8, Math.PI / 2);
  P.sign(k, T.board("カラオケ", C.light, C.neonPink), 4, 7.6, 0.4);
  P.sign(k, T.board("喫茶", C.ink1, C.brass3), -9, 7.6, 0.4);
  P.sign(k, T.board("居酒屋", C.light, C.red3), 6, 12.4, 0.4);
  k.panel(12, 5, -8, 15.4, 0.4, shining(T.hoarding("beer"), 1.2));
  k.pop();
  P.house(k, [66, 150, -8, 34], 0, 34, "pale", 54);

  // ------------------------------------------------------ the roofs behind
  const back = rng(97);
  for (let x = -125; x < 125;) {
    const w = 16 + back() * 22;
    const h = 20 + back() * 22;
    if (x + w < NORTH.x0 - 6 || x > NORTH.x1 + 8) {
      const tone = (["dark", "grey", "tile", "flats", "pale"] as const)[Math.floor(back() * 5)]!;
      k.panel(w, h, x + w / 2, h / 2, -196 - back() * 12, lit(T.storeys(tone, Math.floor(back() * 3)), 0.5), {
        worldUV: [T.TILE.w, T.TILE.h],
      });
    }
    x += w + 0.4;
  }
  for (const [kind, x, y] of [
    ["beer", -8, 40],
    ["drug", 62, 46],
    ["face", -104, 50],
  ] as const)
    k.panel(16, 6.8, x, y, -76, shining(T.hoarding(kind), 1.2));
  {
    // the sky stands round the place on a drum, so that no way he looks runs past it
    const a = T.SKY.w / T.SKY.r;
    const drum = new THREE.CylinderGeometry(T.SKY.r, T.SKY.r, T.SKY.h, 40, 1, true, Math.PI - a / 2, a);
    // turned inside out, so that its faces look inward
    drum.scale(-1, 1, 1);
    const sky = shining(T.sky(), 1.1);
    k.add(drum, 0, T.SKY.y0 + T.SKY.h / 2, SKY_Z, sky, { cast: false });
  }

  // ------------------------------------------------------------------- spots
  k.spot("crossing", 9, 0.3, -13, { reach: 4 });
  k.spot("hachiko", 7, 3.6, 0.2, { reach: 4.2 });
  k.spot("umbrellas", -14, 1.4, 6.4, { reach: 2.8 });
  k.spot("booth", 29, 2.4, -3.4, { reach: 3 });
  k.spot("koban_officer", 39.6, 0, 3.0, { face: -0.5, reach: 3 });
  k.spot("taxi", -24.3, 1.6, 3.4, { reach: 3.4 });
  k.spot("sato", -20.6, 0, 0.6, { face: 0.5, reach: 3 });
  k.spot("ramen", -27, 2.6, ROW + 0.9, { reach: 3.2 });
  k.spot("bookstall", -18, 2.0, ROW + 1.7, { reach: 3 });
  k.spot("bookseller", -12.8, 0, ROW + 2.4, { face: 0.2, reach: 3 });
  k.spot("screen", GLASS.x, 5, ROW + GLASS.bow + 0.4, { reach: 3.6 });
  k.spot("arch", (LANE.x0 + LANE.x1) / 2, 2.4, ROW - 0.6, { reach: 3.4 });
  k.spot("paperseller", 38.6, 0, ROW + 1.8, { face: -0.2, reach: 3 });
  k.spot("pachinko", 48, 2.6, ROW + 0.9, { reach: 3.2 });

  // ------------------------------------------------------------------- light
  const point = (
    x: number,
    y: number,
    z: number,
    color: string,
    intensity: number,
    distance: number,
    flicker?: "neon" | "bulb",
    seed?: number,
  ) => k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.15, flicker, seed });
  point(-27.5, 5, -42.5, "#ffab5a", 20, 20, "bulb", 3);
  point(-16, 4.6, -43.5, "#ffd59a", 15, 17);
  point(-6, 5.5, -51, "#ff8a8a", 18, 22, "neon", 4);
  point(37, 5, -43, "#ffd59a", 16, 18, "bulb", 7);
  point(48, 5, -42.5, "#ff6a9a", 22, 20, "neon", 10);
  point(-47, 8, -54, "#fff1d6", 32, 30);
  point(-15.6, 9.4, -5.5, "#ffd59a", 20, 22);
  point(21.4, 9.4, -5.5, "#ffd59a", 20, 22);
  point(-41, 8, 4, "#ffd59a", 16, 20);
  point(39.5, 5, 5, "#ffe2b0", 17, 16);
  point(53, 5.5, 4, "#fff1d6", 18, 18);
  point(-14, 8, -24, "#ff4d7d", 14, 30, "neon", 5);
  point(24, 8, -26, "#39d0c8", 14, 28);
  point(-6, 6, -84, "#ffb070", 22, 34);
  // the lamp the square keeps on its dog
  point(8.4, 8.4, 5, "#ffe2b0", 17, 14);
  // and what falls on the ground at one's back
  point(-8, 8, 17, "#8f9be0", 18, 26);
  point(34, 8, 17, "#ffcf9a", 16, 24);

  // ----------------------------------------------------------- moving things
  const group = k.build();

  for (const { g } of hung) group.add(g);

  // the screen over the crossing, and the same broadcast on the smaller one over the paper shop
  const screen = T.screenCanvas();
  const picture = shining(screen.tex, 1.35);
  const face = new THREE.Mesh(P.bowed(17.4, 2.35, 11.2, 18), picture);
  face.position.set(GLASS.x, 7.7, ROW + 1.6);
  const small = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5.6), picture);
  small.position.set(47.6, 15.9, ROW + 0.55);
  group.add(face, small);
  // its light on the crowd and in the wet air changes with the picture
  const glare = new THREE.PointLight("#ffffff", 46, 36, 1.15);
  glare.position.set(GLASS.x, 9, -35);
  const aura = A.screenAir(GLASS.x, 13.3, ROW + GLASS.bow + 0.6, 18.6, 12.4);
  const auraSmall = A.screenAir(47.6, 15.9, ROW + 1, 9, 6.6);
  group.add(glare, aura, auraSmall);
  const tint = new THREE.Color();
  // what the screen and the signs leave on the road: the screen's own picture, moving
  const mirrors = [P.reflection(screen.tex, GLASS.x, FAR_KERB + 0.3, 20, 25, 1.6, 401)];
  for (const [text, fg, bg, x, w, d, seed] of [
    ["ラーメン", C.grey6, C.red5, -27.5, 11, 20, 402],
    ["古本", C.grey6, C.green5, -16.5, 8, 17, 403],
    ["センター街", C.grey6, C.red5, -6, 10, 20, 404],
    ["和紙", C.skin1, C.skin0, 37, 9, 17, 405],
    ["パチンコ", C.brass3, C.neonPink, 48, 11, 17, 406],
    ["夏", C.light, C.grey5, -46, 12, 18, 407],
  ] as const)
    mirrors.push(P.reflection(T.board(text, fg, bg), x, FAR_KERB + 0.3, w, d, 1, seed));
  // and fainter on the square itself, down to the foot of the frame
  mirrors.push(P.reflection(screen.tex, 8, KERB + 0.4, 17, 15.5, 0.7, 411));
  for (const [text, fg, bg, x, z, w, d, seed] of [
    ["ラーメン", C.grey6, C.red5, -17, KERB + 0.4, 10, 14, 412],
    ["和紙", C.skin1, C.skin0, 32, KERB + 0.4, 9, 14, 413],
    ["センター街", C.grey6, C.neonPink, -9, 11.8, 13, 13, 414],
    ["お茶", C.light, C.neonTeal, 8, 11.8, 12, 13, 415],
    ["パチンコ", C.brass3, C.red5, 25, 11.8, 13, 13, 416],
    ["交番", C.light, C.blue4, 45, 2, 9, 13, 417],
  ] as const)
    mirrors.push(P.reflection(T.board(text, fg, bg), x, z, w, d, 0.55, seed));
  for (const m of mirrors) group.add(m.mesh);

  // the green train
  const cars = new Kit();
  for (let i = 0; i < 6; i++) {
    const x = i * 35.6;
    cars.box(34.6, 5.4, 5, x, 0.8, 0, toon(C.grey5));
    cars.box(34.7, 0.9, 5.06, x, 2.2, 0, toon(C.green5));
    cars.box(34.7, 0.35, 5.06, x, 5.4, 0, toon(C.green5));
    cars.box(33, 0.5, 4.2, x, 6.2, 0, toon(C.grey3));
    cars.box(33, 0.8, 4.2, x, 0, 0, toon(C.ink3));
    for (const s of [-1, 1])
      for (let w = 0; w < 9; w++) cars.box(2.4, 1.9, 0.08, x - 15 + w * 3.75, 3.3, s * 2.54, glow(C.skin1, 1.1));
  }
  const train = P.baked(cars);
  train.rotation.y = turn;
  // its windows run over the road below, and its light comes and goes on the faces there
  const patches = A.windowsOnRoad(208, 8, 36);
  patches.position.x = 89;
  patches.position.y = -12.2;
  train.add(patches);
  const passing = new THREE.PointLight(C.skin1, 0, 30, 1.15);
  passing.position.set(53, 11, -24);
  group.add(passing);
  group.add(train);
  const roll = (s: number) => train.position.set(RAIL.x + RAIL.ux * s, 12.3, RAIL.z + RAIL.uz * s);
  roll(400);

  // walking lamps at the corners: green, blinking, red
  const reds: THREE.Object3D[] = [];
  const greens: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-22.6, -6.4],
    [18.4, -6.4],
    [31.8, -6.4],
    [-41.4, -40.6],
    [-21.6, -40.5],
    [30.6, -40.5],
    [40.6, -40.5],
  ] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 0.2), toon(C.grey2));
    post.position.set(x, 2.5, z);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.4, 0.4), toon(C.ink1));
    head.position.set(x, 5, z);
    group.add(post, head);
    for (const [y, color, list] of [
      [5.34, C.red5, reds],
      [4.68, C.neonTeal, greens],
    ] as const) {
      const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), glow(color, 1.8));
      bulb.position.set(x, y, z + 0.22);
      const ring = A.bloom(x, y, z + 0.3, 1.15, color, 0.24);
      group.add(bulb, ring);
      list.push(bulb, ring);
    }
    k.collide(x, z, 0.4, 0.4);
  }

  // aircraft lamps on the far towers
  const beacons = T.BEACONS.map(([x, y]) => {
    const dot = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), glow(C.red5, 2.2));
    const a = x / T.SKY.r;
    dot.position.set(Math.sin(a) * (T.SKY.r - 1), y, SKY_Z - Math.cos(a) * (T.SKY.r - 1));
    dot.rotation.y = -a;
    group.add(dot);
    return dot;
  });

  // --- traffic: left-hand, in four queues
  const wide = [25, 37] as const;
  const narrow = [38.5, 46] as const;
  const routes = {
    east: new Route(
      [
        [-150, -34.5],
        [150, -34.5],
      ],
      95,
      wide,
    ),
    east2: new Route(
      [
        [-150, -28],
        [150, -28],
      ],
      95,
      wide,
    ),
    west: new Route(
      [
        [150, -12],
        [-150, -12],
      ],
      106,
      wide,
    ),
    west2: new Route(
      [
        [150, -19],
        [-150, -19],
      ],
      106,
      wide,
    ),
    south: new Route(
      [
        [-36, 60],
        [-36, -8],
        [-41, -13],
        [-150, -13],
      ],
      58.5,
      narrow,
    ),
    north: new Route(
      [
        [28, -175],
        [28, -37],
        [34, -31],
        [150, -31],
      ],
      127,
      narrow,
    ),
  };
  const lamps = A.litRain();
  const vehicle = (route: Route, s: number, length: number, build: (kit: Kit) => void): Vehicle => {
    const kit = new Kit();
    build(kit);
    const g = P.baked(kit);
    const front = P.beamAt(C.skin1, 13, 4.6, 0.8);
    front.position.set(length / 2, 0.03, 0);
    const rear = P.beamAt(C.red5, 6, 4.2, 0.8);
    rear.position.set(-length / 2, 0.03, 0);
    rear.rotation.y = Math.PI;
    g.add(front, rear, lamps.at(length / 2));
    group.add(g);
    k.collide(0, 80, 1, 1);
    return { g, box: k.colliders[k.colliders.length - 1]!, length, route, s, speed: 0, splash: 0 };
  };
  const taxi =
    (body: string, roof = body) =>
    (kit: Kit) =>
      P.car(kit, body, roof, true);
  const saloon = (body: string) => (kit: Kit) => P.car(kit, body, body);
  const vehicles: Vehicle[] = [
    vehicle(routes.east, 91, 7.4, taxi(C.grey6)),
    vehicle(routes.east, 80, 7.4, taxi(C.green4)),
    vehicle(routes.east, 40, 7.4, saloon(C.grey5)),
    vehicle(routes.east2, 91, 7.4, taxi(C.red4, C.grey6)),
    vehicle(routes.east2, 80, 7.4, saloon(C.ink4)),
    vehicle(routes.east2, 30, 7.4, taxi(C.brass2)),
    // the bus keeps to the lane nearest the square: over there it would pass in front of him
    vehicle(routes.west, 96, 19, P.bus),
    vehicle(routes.west, 77, 7.4, saloon(C.grey4)),
    vehicle(routes.west, 40, 7.4, taxi(C.grey6)),
    vehicle(routes.west2, 102, 7.4, saloon(C.blue2)),
    vehicle(routes.west2, 91, 7.4, taxi(C.red4, C.grey6)),
    vehicle(routes.south, 54, 7.4, taxi(C.red4, C.grey6)),
    vehicle(routes.south, 44, 7.4, saloon(C.grey5)),
    vehicle(routes.north, 123, 7.4, taxi(C.green4)),
    vehicle(routes.north, 112, 7.4, saloon(C.ink4)),
    vehicle(routes.north, 60, 7.4, taxi(C.brass2)),
  ];
  // the one that waits at the square's kerb for the detective, its near door open
  {
    const kit = new Kit();
    P.car(kit, C.green4, C.green4, true);
    kit.box(1.9, 1.5, 0.14, -1.6, 0.7, -2.3, toon(C.green4), { rot: [0, 1.0, 0] });
    kit.box(1.7, 0.6, 0.16, -1.6, 1.7, -2.3, toon(C.blue3), { rot: [0, 1.0, 0] });
    const g = P.baked(kit);
    g.rotation.y = -Math.PI / 2;
    g.position.set(SOUTH.x1 - 2.2, 0, 5);
    const front = P.beamAt(C.skin1, 13, 4.6, 0.7);
    front.position.set(3.7, 0.03, 0);
    g.add(front);
    group.add(g);
  }
  const drive = (at: number, dt: number) => {
    for (const a of vehicles) {
      const { route } = a;
      const p = route.at(a.s);
      const nose = a.s + a.length / 2;
      // room to the one in front, to the line if it is not our turn, to the detective
      let room = 60;
      for (const b of vehicles) {
        if (b === a || b.route !== route) continue;
        const gap = ((((b.s - b.length / 2 - nose) % route.length) + route.length) % route.length) - 2.6;
        if (gap < route.length - 30) room = Math.min(room, gap);
      }
      const ours = at > route.green[0] && at < route.green[1];
      if (!ours && nose <= route.stop + 0.6) room = Math.min(room, route.stop - nose);
      const dx = rig.target.x - p.x;
      const dz = rig.target.z - p.z;
      const ahead = dx * p.ux + dz * p.uz;
      const beside = Math.abs(dx * p.uz - dz * p.ux);
      if (beside < 3 && ahead > -a.length / 2 - 1 && ahead < a.length / 2 + 14)
        room = Math.min(room, ahead - a.length / 2 - 3.5);
      const want = Math.max(0, Math.min(19, room * 1.1));
      a.speed += (want - a.speed) * (1 - Math.exp(-(want < a.speed ? 7 : 1.1) * dt));
      if (room < 0.15) a.speed = 0;
      a.s += a.speed * dt;
      if (a.s > route.length) a.s -= route.length;
      const q = route.at(a.s);
      a.g.position.set(q.x, 0, q.z);
      if (a.speed > 6 && Math.abs(dx) < 38 && Math.abs(dz) < 34) {
        a.splash += a.speed * 0.7 * dt;
        while (a.splash > 1) {
          a.splash--;
          A.spray(q.x, q.z, q.ux, q.uz, a.length / 2 - 1.2);
        }
      }
      const yaw = Math.atan2(-q.uz, q.ux);
      const off = Math.atan2(Math.sin(yaw - a.g.rotation.y), Math.cos(yaw - a.g.rotation.y));
      a.g.rotation.y += Math.abs(off) > 2 ? off : off * (1 - Math.exp(-6 * dt));
      const hx = Math.abs(q.ux) * (a.length / 2) + Math.abs(q.uz) * 1.6;
      const hz = Math.abs(q.uz) * (a.length / 2) + Math.abs(q.ux) * 1.6;
      a.box.minX = q.x - hx;
      a.box.maxX = q.x + hx;
      a.box.minZ = q.z - hz;
      a.box.maxZ = q.z + hz;
    }
  };

  // --- the crowd
  const spoken = ["sato", "koban_officer", "bookseller", "paperseller"].map((n) => k.spots[n]!.pos);
  const crowd = makeCrowd({
    lights: { cycle: CYCLE, leave: 7 },
    waves: [
      // the diagonal, the four sides, and straight over, which is allowed too
      { a: [11, 24, -6.4, -3.2], b: [-9, 3, -42.6, -40.4], n: 96 },
      { a: [32.6, 39.4, -6.4, -2], b: [32.6, 39.6, -42.4, -40.4], n: 30 },
      { a: [-50, -42.4, -6.4, -1], b: [-50, -42.4, -45, -40.6], n: 32 },
      { a: [-46, -41, -6, -1.4], b: [-23, -18, -6, -1.8], n: 20 },
      { a: [15.5, 19.4, -42.8, -40.6], b: [31.6, 35, -42.8, -40.6], n: 14 },
      { a: [-19, -4, -5.6, -2.6], b: [-32, -21, -42.8, -40.5], n: 34 },
      { a: [-16, 2, -5.6, -3], b: [6, 19, -42.6, -40.4], n: 26 },
      { a: [-47, -41, -6, -2], b: [-20, -10, -42.6, -40.4], n: 24 },
      { a: [28, 39, -6, -3], b: [-2, 14, -42.4, -40.4], n: 18 },
    ],
    streams: [
      { from: [-125, -42.2], to: [19, -42.2], spread: 1.1, n: 36 },
      { from: [32, -42.2], to: [125, -42.2], spread: 1.1, n: 22 },
      { from: [-6, -43.5], to: [-6, -140], spread: 3.4, n: 52 },
      { from: [21.2, -48], to: [21.2, -160], spread: 0.6, n: 10 },
      { from: [-62, -44], to: [-62, -150], spread: 2.6, n: 16 },
      { from: [-37, -44], to: [-37, -120], spread: 1.6, n: 12 },
      { from: [55, 7.6], to: [-21, 7.9], spread: 0.7, n: 12 },
    ],
    // people who have agreed to meet at the dog
    still: [
      [2.6, -2.2, 0.7],
      [3.2, 1.8, 0.9],
      [11.4, 0.6, -1.0],
      [12.0, -2.4, -0.8],
      [10.6, 3.4, -2.4],
      [15.6, 2.0, 0.4],
      [-6.4, -1.4, 0.2],
      [-7.6, -0.6, 1.4],
      [21.4, -0.4, -0.3],
      [33.4, 4.6, -1.2],
      [-29.8, -44.4, 3.0],
      [-24.0, -44.8, 2.7],
      [1.6, -43.4, 0.2],
      [45.6, -44.2, 2.9],
    ],
    spoken,
  });
  group.add(crowd.group);

  // an umbrella that a gust takes from somebody
  const stray = A.strayUmbrella(umbrellaGeometry());
  group.add(stray.mesh);

  // where it does not rain: under the bridge, the canopies, the roofs
  const dry: DryBox[] = [
    { minX: 54, maxX: 71, minZ: -46, maxZ: -6, top: 9.4 },
    { minX: 55, maxX: 67, minZ: -8, maxZ: 24, top: 14 },
    { minX: 40.4, maxX: 50.6, minZ: -6, maxZ: 2.6, top: 10.4 },
    { minX: -33, maxX: -22, minZ: -76, maxZ: ROW + 0.2, top: 46 },
    { minX: -22, maxX: -11, minZ: -76, maxZ: ROW + 2.2, top: 5.6 },
    { minX: -22, maxX: -11, minZ: -76, maxZ: ROW + 0.2, top: 40 },
    { minX: -1, maxX: NORTH.x0, minZ: -76, maxZ: ROW + 1.6, top: 49 },
    { minX: NORTH.x1, maxX: 56, minZ: -76, maxZ: ROW + 0.4, top: 42 },
  ];

  let frame = -1;
  const animate = (t: number, dt: number) => {
    const at = (t + 100) % CYCLE;
    crowd.update(t, dt);
    drive(at, dt);
    stray.update(dt);
    lamps.update(t);
    for (const [i, { g, heavy }] of hung.entries()) {
      const push = (0.05 + 0.75 * wind.gust) / heavy;
      g.rotation.x = -push * (0.7 + 0.3 * Math.sin(t * (4.2 / heavy) + i * 0.8));
      g.rotation.z = push * 0.35 * Math.sin(t * (3.1 / heavy) + i * 1.7);
    }
    // the screen's colour in the air and on everybody under it
    T.screenTint(t, tint);
    glare.color.copy(tint).lerp(WHITER, 0.45);
    aura.material.color.copy(tint).multiplyScalar(0.42);
    auraSmall.material.color.copy(tint).multiplyScalar(0.34);
    for (const m of mirrors) m.lean(rig.camera.position);
    const green = at < WALK_END - 5 || (at < WALK_END && Math.floor(at * 3) % 2 === 0);
    for (const b of greens) b.visible = green;
    for (const b of reds) b.visible = at >= WALK_END;
    // the screen repaints eight times a second
    const now = Math.floor(t * 8);
    if (now !== frame) {
      frame = now;
      T.paintScreen(screen.ctx, t);
      screen.tex.needsUpdate = true;
    }
    // a train every twenty-six seconds
    const head = 230 - ((t % 26) / 26) * 560;
    roll(head);
    // the bridge stands between 16 units before the point the rails are measured from and
    // 32 beyond: while cars are over it, each window sends its flash down
    const over = head < 32 && head > -200;
    passing.intensity = over ? 15 * (Math.sin(head * 1.675) > -0.2 ? 1 : 0.45) : 0;
    for (const [i, b] of beacons.entries()) b.visible = (t + i * 0.37) % 2 < 1.2;
  };
  // a first frame for anything that looks before the clock runs
  drive(0, 0.05);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: -2, z: 4, yaw: Math.PI * 0.9 },
      taxi: { x: -20.8, z: 4.6, yaw: Math.PI / 2 },
      tea: { x: -6, z: -50.5, yaw: 0 },
    },
    camera: OUTDOORS,
    // the ends of the streets stay out of the frame
    cameraBounds: { minX: -43, maxX: 43, minZ: -74, maxZ: -8.5 },
    ambience: "tokyo_street",
    fill: { sky: "#6a74bc", ground: "#40305a", intensity: 3.1 },
    // seen once, on arriving: from an upper floor of the station, over the square to the towers
    views: { arrival: { pos: v(16, 24, 31), target: v(-2.5, 9.4, -42), fov: 50 } },
    wind: { x: 2.1, z: 0.5, gusty: 1 },
    // the wet air of an August evening, taking the colour of the signs
    haze: { color: "#6a3f86", near: 40, far: 140, amount: 0.42 },
    tread: (x) => (x > 55 ? null : "wet"),
    fx: [
      // near him the drops are streaks; over the far side they are a veil
      { kind: "rain", count: 640, height: 20, length: 1.35, fall: 27, opacity: 0.42, boost: 0.8, dry },
      {
        kind: "rain",
        box: { min: v(-75, 0, -78), max: v(75, 34, -26) },
        count: 900,
        length: 0.9,
        fall: 24,
        color: C.blue4,
        boost: 0.75,
        opacity: 0.24,
        dry,
      },
      { kind: "spatter", count: 620, opacity: 0.6, dry },
      { kind: "ripples", on: pools, count: 110, rate: 1.1, size: 0.75, opacity: 0.55 },
      {
        kind: "plume",
        at: drains,
        count: 16,
        height: 4.2,
        width: 1.1,
        size: 0.75,
        pace: 0.13,
        lean: 0.55,
        opacity: 0.27,
      },
      // the noodle kitchen breathing out under its curtain
      {
        kind: "plume",
        at: [v(-29.4, 3.7, ROW + 0.5), v(-24.2, 3.7, ROW + 0.5)],
        count: 20,
        height: 2.9,
        width: 1.6,
        size: 0.8,
        pace: 0.17,
        lean: 0.8,
        color: C.skin1,
        opacity: 0.36,
      },
      {
        kind: "halo",
        at: [-15.6, 21.4]
          .map((x) => v(x, 10.2, -5.9))
          .concat([v(-41, 10.2, 8.9), v(-33.4, 10.2, -40.5), v(21.8, 10.2, -40.5), v(44.4, 10.2, -40.5)]),
        radius: 1.7,
        color: C.brass3,
        strength: 0.08,
      },
      {
        kind: "halo",
        at: [v(-32, 4.8, ROW + 1.8), v(-22.9, 4.8, ROW + 1.8)],
        radius: 2.1,
        color: C.red5,
        strength: 0.2,
      },
      { kind: "halo", at: [v(45.5, 6.6, 2.8)], radius: 2.2, color: C.red5, strength: 0.2 },
      { kind: "halo", at: [v(41.4, 4.5, ROW + 1.8)], radius: 2.1, color: C.skin0, strength: 0.18 },
      {
        kind: "halo",
        at: [v(-32, 16.5, ROW + 2.2), v(-9.4, 12, ROW - 2.6)],
        radius: 6.5,
        color: C.neonPink,
        strength: 0.1,
      },
      {
        kind: "halo",
        at: [v(-6, 11.4, ROW + 2.6), v(47.9, 8.4, ROW + 1.4)],
        radius: 5.5,
        color: C.red5,
        strength: 0.09,
      },
    ],
    animate,
  };
};
