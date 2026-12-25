/**
 * Uránváros, Pécs, on a clear February afternoon in 2014, the sun already low.
 * Four fifths of life size, so that one can still get lost in it: storeys of
 * four, and a tower of seventeen beside the shops, too tall for the frame.
 * We look north from the park side of Esztergár Lajos utca over Uránbányász
 * tér. The bearings are the street map's (docs/reference/pecs.md, "Reference
 * pass" and "Scale").
 *
 *            Ybl Miklós utca                 path to THE TOWER
 *   MECSEK        |      khaki block             |
 *   store         |  grocery, beer hall,         |  playground
 *                 |  tobacconist   transformer   |          house No. 12
 *   plane trees   |                              |  lawn, bench
 *   kiosk     "37 m²"      open paving        two bollards
 *   ---- far pavement -------- crossing --- stop from town -------------
 *                       Esztergár Lajos utca
 *   parked cars    shelter, stop to town   his car, parked cars
 *
 * The beer hall, the grocery, the kiosk and the transformer house are invented.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { OUTDOORS } from "./outdoors";
import * as P from "./pecs-centre-parts";
import * as A from "./uranvaros-air";
import * as U from "./uranvaros-parts";
import * as T from "./uranvaros-textures";

const WHITE = "#ffffff";
/** The carriageway's kerbs, and the back of the far pavement. */
const NEAR = 0;
const FAR = -10;
const SQUARE = -15.5;
/** The zebra crossing, along x. */
const ZEBRA = [1, 6.2] as const;
/** The south edge of the parking bays on our side. */
const BAY = 3.3;
/** How far one can walk to either side. */
const EDGE = 45.5;

/**
 * Houses are drawn at life size, their fronts on z = 0 (a storey 5, the shops 7),
 * and set down at this scale: a storey 3.85, the shops 5.4.
 */
const HOUSES = 0.77;
/** Parked and moving cars, and the bus. */
const CARS = 0.9;
const BUSES = 0.85;
/** Where the fronts stand. */
const FRONTS = { store: -43.5, row: -43, house: -39, transformer: -45 };
const STORE = { x0: -84, x1: -38, h: 20 };
const YBL = { x: -23, half: 4.2 };
const ROW = { x0: -20, x1: 10, shops: 7, storey: 5, bays: 6 };
const HOUSE = { x0: 0, x1: 36, foot: 6.5, storey: 5, bays: 7 };
/** House No. 12's west corner, and the middle of its stairwell door. */
const HOUSE_X = 30;
const DOOR = 7.7;
const DOOR_X = HOUSE_X + DOOR * HOUSES;
/**
 * "A tizenhét emeletes", 3.4 to a storey, sixty to its red crown. It stands where
 * it does in life, behind the end of the shop row, and is too tall for the frame
 * from anywhere one walks; the views `arrival` and `tower` show it whole.
 */
const TOWER = { x: 0, z: 0, w: 36, d: 30, base: 6, floors: 17, storey: 5 };
const TOWER_AT = { x: 23, z: -70, s: 0.68 };

/** Toward the sun: south-west, a hand above the horizon. */
const SUN = new THREE.Vector3(-0.62, 0.38, 0.69).normalize();

export const buildUranvaros: SetBuilder = () => {
  const k = new Kit();
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const flat = (map: THREE.Texture) => toon(WHITE, { map });
  const concrete = toon(C.grey4);
  const concreteDk = toon(C.grey3);
  const iron = toon(C.ink3);
  const white = toon(C.grey6);
  const r = rng(1956);

  const board = (x: number, y: number, z: number, b: { map: THREE.Texture; w: number; h: number }, tilt = -0.25) => {
    k.panel(b.w, b.h, x, y, z, flat(b.map), { rot: [tilt, 0, 0] });
    k.box(b.w + 0.2, b.h + 0.2, 0.1, x, y - b.h / 2 - 0.1, z - 0.12, iron, { rot: [tilt, 0, 0], cast: false });
  };
  /** Something drawn about its own origin, set down at (x, z), turned and scaled. */
  const put = (x: number, z: number, yaw: number, s: number, draw: () => void) => {
    k.push(x, 0, z, yaw, s);
    draw();
    k.pop();
  };
  const tree = (x: number, z: number, h: number, seed: number, bark?: string) =>
    put(x, z, 0, 1, () => U.bareTree(k, h, seed, bark));
  const lamp = (x: number, z: number, lit: boolean, h = 10) => put(x, z, 0, 0.85, () => U.lamp(k, 0, 0, h, lit));
  /** What moves of itself. The near trees sway; those further off stand in the houses' lee. */
  const movers: P.Mover[] = [];
  const swaying = (x: number, z: number, h: number, seed: number, bark?: string) =>
    put(x, z, 0, 1, () => void movers.push(A.swayingTree(k, h, seed, bark)));
  /** Ground laid over ground, layer by layer. */
  const lay = (x0: number, x1: number, z0: number, z1: number, layer: number, mat: THREE.Material) =>
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, layer * 0.025, (z0 + z1) / 2, mat, { worldUV: [T.TILE, T.TILE] });

  // ======================================================================
  // Ground: grass to the horizon, then the road, the pavements, the square
  // ======================================================================
  const grass = flat(T.grassTexture());
  const paving = flat(T.pavingTexture());
  const tar = flat(T.asphaltTexture());
  k.decal(700, 390, 0, 0, -75, grass, { worldUV: [T.TILE, T.TILE] });
  lay(-300, 300, FAR, NEAR, 1, tar);
  lay(-300, 300, NEAR, 7.2, 1, paving);
  lay(-300, 300, SQUARE, FAR, 1, paving);
  lay(-75, 19.5, FRONTS.row, SQUARE, 1, paving);
  lay(7.8, 22, -49, FRONTS.row, 1, paving);
  // Ybl Miklós utca, and its pavements, running off to the north
  lay(-29.6, -15.6, -230, FRONTS.row, 1, paving);
  lay(YBL.x - YBL.half, YBL.x + YBL.half, -230, FAR, 2, tar);
  // the path to the tower; the paths to the door and across the lawn
  lay(16, 19.2, -66, -49, 2, tar);
  lay(8, 44, TOWER_AT.z, -65, 1, paving);
  lay(44, 120, -68, -65.5, 2, tar);
  lay(DOOR_X - 1.5, DOOR_X + 1.5, FRONTS.house, SQUARE, 2, tar);
  lay(19.5, DOOR_X, -36, -34, 1, tar);
  // bays for the parked cars, let into our pavement
  for (const [a, b] of [
    [9.6, 160],
    [-160, -23.5],
  ] as const)
    lay(a, b, NEAR, BAY, 2, tar);
  k.decal(180, 94, 0, 0.09, -38, toon(WHITE, { map: T.wearTexture(180, 94), transparent: true, opacity: 0.2 }));
  // kerbs
  const kerb = (x0: number, x1: number, z: number) => k.box(x1 - x0, 0.22, 0.28, (x0 + x1) / 2, 0, z, concrete);
  kerb(-300, -23.5, BAY);
  kerb(-23.5, 9.6, NEAR);
  kerb(9.6, 300, BAY);
  kerb(-300, YBL.x - YBL.half - 1.6, FAR);
  kerb(YBL.x + YBL.half + 1.6, 300, FAR);
  for (const s of [-1, 1]) k.box(0.26, 0.22, 170, YBL.x + s * (YBL.half + 0.13), 0, -127, concrete);
  // lane marks, a turning arrow, the worn zebra
  const paint = toon(C.grey5);
  for (let x = -120; x < 120; x += 7.4)
    if (x < ZEBRA[0] - 9 || x > ZEBRA[1] + 4) k.decal(4.2, 0.24, x, 0.075, FAR / 2, paint);
  for (const s of [-1, 1])
    k.decal(0.5, 4.4, s < 0 ? ZEBRA[0] - 2.4 : ZEBRA[1] + 2.4, 0.075, s < 0 ? -2.5 : -7.5, paint);
  k.decal(3.6, 0.34, -11, 0.075, -2.6, paint);
  k.add(new THREE.CircleGeometry(0.75, 3), -8.9, 0.075, -2.6, paint, { rot: [-Math.PI / 2, 0, 0], cast: false });
  for (let z = -46; z > -200; z -= 7.4) k.decal(0.2, 3.4, YBL.x, 0.075, z, paint);
  k.decal(
    ZEBRA[1] - ZEBRA[0],
    -FAR - 0.7,
    (ZEBRA[0] + ZEBRA[1]) / 2,
    0.1,
    FAR / 2,
    toon(WHITE, { map: T.zebraTexture(5.2, 9.4), transparent: true }),
  );
  // tar patches and gratings
  for (const [x, z, w, d] of [
    [17, -3.4, 5.6, 2.2],
    [-30, -6.8, 7, 2],
    [40, -7.4, 5, 2.4],
  ] as const)
    k.decal(w, d, x, 0.07, z, toon(C.ink3));
  for (const [x, z] of [
    [-14, -0.6],
    [24, -9.5],
    [YBL.x + 3.4, -40],
  ] as const)
    k.decal(1.3, 0.7, x, 0.08, z, iron);
  // meltwater frozen again, and the last of the snow where it was piled
  for (const [x, z, w, d, seed] of [
    [-5, 5.6, 4.2, 1.3, 1],
    [24, 5.6, 5, 1.3, 2],
    [-34, 5.4, 4.2, 1.4, 3],
    [-15, -1.4, 5.8, 1.2, 2],
    [28, -9, 5, 1.1, 1],
    [-6.6, -29.4, 5.2, 2.2, 3],
    [8.6, -21, 4.6, 2, 1],
    [-28, -13.6, 4, 1.4, 2],
    [4.6, -13.4, 3.4, 1.2, 1],
    [17.6, -36, 3.4, 2, 3],
    [-1, -39.4, 4.4, 1.6, 2],
  ] as const)
    U.ice(k, x, z, w, d, seed);
  for (const [x, z, n] of [
    [-44, -15, 3],
    [20.8, -31, 2],
    [29, -47, 3],
    [43.6, -17, 3],
    [-28.6, -51, 3],
    [-20.4, 6.6, 2],
  ] as const)
    for (let i = 0; i < n; i++)
      k.sphere(0.7 + r() * 0.6, x + (r() - 0.5) * 2.6, -0.22, z + (r() - 0.5) * 1, toon(C.grey4), {
        squash: [1.7, 0.6, 1.1],
      });

  // ----------------------------------------------------------- the edges
  const road = (NEAR + FAR) / 2;
  for (const [a, b] of [
    [-EDGE - 2, ZEBRA[0] - 0.35],
    [ZEBRA[1] + 0.35, EDGE + 2],
  ] as const)
    k.collide((a + b) / 2, road, b - a, NEAR - FAR - 0.6);
  U.hedge(k, -EDGE, EDGE, 7.8, 1.1, 0.8);
  for (const s of [-1, 1]) {
    U.railing(k, s * (EDGE + 0.4), BAY, s * (EDGE + 0.4), 7.2);
    U.railing(k, s * (EDGE + 0.4), FAR - 0.6, s * (EDGE + 0.4), s < 0 ? FRONTS.store : FRONTS.house);
    k.collide(s * (EDGE + 1.3), -18, 1, 56);
  }
  // a chain across the side street's pavement, bollards across the path
  for (let x = -29.6; x <= -15.6; x += 2.8) k.cyl(0.15, 0.19, 1.6, x, 0, -50, white, 8);
  for (let x = -29.6; x < -16; x += 2.8) k.box(2.7, 0.09, 0.09, x + 1.4, 1.2, -50, toon(C.red3), { cast: false });
  k.collide(-22.6, -50.1, 14.6, 0.6);
  U.railing(k, 7.8, -49, 15.8, -49);
  U.railing(k, 19.4, -49, 31, -49);
  // and two more where it leaves the square, so that nobody drives to the shops
  for (const z of [-49, -21])
    for (const x of [16.4, 18.8]) {
      k.cyl(0.17, 0.21, 1.6, x, 0, z, white, 8);
      k.cyl(0.18, 0.18, 0.2, x, 1.2, z, toon(C.red3), 8, { cast: false });
      k.collide(x, z, 0.5, 0.5);
    }
  k.collide(17.6, -49, 4, 0.6);

  // ======================================================================
  // Our side: the stop toward town, a steel and glass shelter by the kerb
  // ======================================================================
  {
    const x = -15.6;
    const frame = toon(C.red2);
    const pane = toon(C.blue4, { transparent: true, opacity: 0.13 });
    for (const dx of [-3.8, 0, 3.8]) k.box(0.2, 4.4, 0.2, x + dx, 0, 0.9, frame);
    for (const dx of [-3.8, 3.8]) {
      k.box(0.2, 4.4, 0.2, x + dx, 0, 3.2, frame);
      k.box(0.06, 3.0, 2.1, x + dx, 0.8, 2.05, pane, { cast: false });
    }
    // the back is to the road; whoever waits looks out on the park
    k.box(7.6, 3.0, 0.06, x, 0.8, 0.9, pane, { cast: false });
    k.box(8.4, 0.16, 3.4, x, 4.4, 2.1, toon(C.grey2));
    k.box(8.5, 0.3, 0.14, x, 4.34, 3.8, frame);
    k.box(6.4, 0.14, 0.8, x - 0.3, 0.82, 1.6, toon(C.wood5));
    for (const dx of [-3, 2.4]) k.box(0.2, 0.8, 0.6, x + dx, 0, 1.6, iron);
    k.collide(x, 1.5, 8.0, 1.6);
    k.collide(x - 3.8, 2.2, 0.4, 2.2);
    k.collide(x + 3.8, 2.2, 0.4, 2.2);
    extra(k, { who: "cleaner", x: x - 1.4, z: 1.75, yaw: 0.15, y: -0.2, head: 0.4, pose: "sit" });
    U.stopPost(k, -8.4, 1.0, 1);
    U.bin(k, -10.6, 1.2);
    // the lit poster that came with the shelter
    k.push(-21.4, 0, 1.6);
    k.box(2.7, 4.4, 0.36, 0, 0.3, 0, toon(C.grey1));
    k.box(1.6, 0.3, 0.7, 0, 0, 0, iron);
    for (const s of [-1, 1])
      k.panel(2.3, 3.8, 0, 2.5, s * 0.2, P.unlit(T.posterTexture(), 1.15), { rot: [0, s > 0 ? 0 : Math.PI, 0] });
    k.collide(0, 0, 2.7, 0.8);
    k.pop();
  }
  // everybody's cars, and his
  for (const [x, ink, hatch] of [
    [21.2, C.grey4, true],
    [28, C.green3, false],
    [35, C.red3, true],
    [42, C.blue2, false],
    [49.4, C.grey5, true],
    [63, C.brass1, false],
    [-27.6, C.brass1, false],
    [-34.6, C.red3, true],
    [-42, C.grey2, false],
    [-49, C.blue2, true],
    [-63, C.grey5, false],
  ] as const)
    put(x, 1.75, r() < 0.3 ? Math.PI : 0, CARS, () => U.car(k, ink, { hatch }));
  put(13.8, 1.75, 0, CARS, () => U.car(k, C.blue1));
  k.collide(28.4, 1.75, 36, 2.9);
  k.collide(-35.2, 1.75, 22.4, 2.9);

  // ======================================================================
  // Across the road: the strip of green, the far pavement, the stop from town
  // ======================================================================
  for (const [a, b] of [
    [-15.6, -1.4],
    [17.8, 44.4],
    [-44.4, -30],
  ] as const)
    U.hedge(k, a, b, FAR - 1.6, 1.3, 0.9);
  for (const [a, b] of [
    [-75, -29.4],
    [-16.4, -0.7],
    [17.2, 75],
  ] as const)
    lay(a, b, FAR - 2.9, FAR - 0.2, 1, grass);
  U.stopPost(k, 12, -11.8, 2);
  U.bin(k, 14.6, -11.8);
  // the boulevard's masts, only where nobody walks between them and us
  for (const x of [-80, -55, 55, 80]) put(x, FAR - 0.9, 0, 0.85, () => U.mast(k, 0, 0, 1));

  // ======================================================================
  // The square: open paving, the glass flat, low beds, a few benches
  // ======================================================================
  put(-11.6, -20.8, 0, 0.88, () => U.glassFlat(k, 0, 0));
  // low beds of clipped shrubs in rough concrete
  for (const [x, z, w] of [
    [-3.4, -23.6, 5.4],
    [11.6, -27.6, 5.8],
    [-42.4, -28.4, 5],
  ] as const) {
    k.box(w, 0.5, 2.3, x, 0, z, concrete);
    U.hedge(k, x - w / 2 + 0.3, x + w / 2 - 0.3, z, 1.7, 1.1);
    k.collide(x, z, w, 2.3);
  }
  for (const [x, z, yaw, wood] of [
    [0, -32.4, 0.35, C.red3],
    [5.4, -34.4, -0.25, C.wood5],
    [-2.6, -17.6, Math.PI - 0.2, C.wood5],
  ] as const)
    put(x, z, yaw, 1, () => U.bench(k, wood));
  U.bin(k, 2.6, -34.6);
  {
    const lit = new Kit();
    U.lamp(lit, 0, 0, 10, true);
    const posts = [
      [21.8, -16.2],
      [-14.6, -38.4],
      [41, -35.4],
      [-30.6, -23],
      [44, -17.8],
    ] as const;
    for (const [x, z] of posts) k.collide(x, z, 0.45, 0.45);
    movers.push(A.rocking(lit.build(), posts, 0.85));
  }
  // plane trees before the store, none where they would stand between him and us
  for (const [i, [x, z]] of (
    [
      [-53, -17],
      [-45.4, -17],
      [-53, -38.4],
      [-31.4, -38.4],
    ] as const
  ).entries()) {
    swaying(x, z, 13.4 + ((i * 3) % 4) * 0.8, i + 1, i % 2 ? C.grey1 : C.wood2);
    k.box(2.2, 0.2, 2.2, x, 0, z, concreteDk, { cast: false });
  }

  // the hot-dough kiosk, lit from noon
  put(-36, -36.6, 0, 0.92, () => {
    const [x, z] = [0, 0];
    k.box(6.4, 4.2, 4.2, x, 0.2, z, toon(C.green3));
    k.box(7.4, 0.3, 5.4, x, 4.4, z + 0.3, toon(C.grey2));
    k.box(4.6, 1.9, 0.1, x, 2.0, z + 2.12, glow(C.brass3, 1.0));
    k.box(5.0, 0.16, 1.1, x, 1.86, z + 2.5, toon(C.grey5));
    k.box(0.12, 1.9, 0.14, x, 2.0, z + 2.18, white);
    k.box(1.1, 1.0, 0.12, x + 1.2, 2.0, z + 2.18, toon(C.wood3));
    board(x, 5.55, z + 2.7, T.card(["LÁNGOS"], C.red4, C.grey6, 4), -0.1);
    k.collide(x, z + 0.3, 6.8, 5.2);
  });
  extra(k, { who: "caretaker", x: -37, z: -35.3, yaw: 0, pose: "stand" });

  /** Washing, a cloth valance and lit windows, noted in the frame of the house they belong to. */
  const washing: A.Cloth[] = [];
  const valance: A.Cloth[] = [];
  const evening: A.Pane[] = [];
  const cloth = (list: A.Cloth[], x: number, y: number, z: number, w: number, h: number, ink: string) =>
    list.push({ at: k.here(x, y, z), w: w * HOUSES, h: h * HOUSES, ink });
  const wash = (x: number, y: number, z: number, w: number, h: number, ink: string) =>
    cloth(washing, x, y, z, w, h, ink);
  const lights = (x: number, y: number, z: number, w: number, h: number, scale: number) =>
    evening.push({ at: k.here(x, y, z), w: w * scale, h: h * scale });

  // ======================================================================
  // The Mecsek department store
  // ======================================================================
  k.push(0, 0, FRONTS.store, 0, HOUSES);
  {
    const { x0, x1, h } = STORE;
    const z = 0;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w, h, 34, cx, 0, z - 17.05, toon(C.grey5));
    k.panel(w, h, cx, h / 2, z + 0.01, flat(T.storeTexture(w, h, [9, 39])));
    k.panel(34, h, x1 + 0.02, h / 2, z - 17, flat(T.farBlockTexture(34, h, C.grey5, C.grey4, 12)), {
      rot: [0, Math.PI / 2, 0],
    });
    k.box(w + 0.8, 0.8, 35, cx, h, z - 17, concreteDk);
    // the canopy, the windows under it, the light they throw
    k.box(w - 4, 0.7, 5, cx, 6.4, z + 2.5, concrete);
    k.box(w - 3.8, 0.9, 0.16, cx, 6.3, z + 5.05, toon(C.grey2));
    k.panel(w - 6, 4.6, cx, 2.9, z + 0.06, P.unlit(T.displayTexture(w - 6, 4.6, 5), 0.95));
    for (let x = x0 + 4; x < x1; x += 8.6) k.box(0.7, 6.4, 0.7, x, 0, z + 0.5, concreteDk);
    board(cx + 3.6, 8.7, z + 4.6, T.card(["MECSEK ÁRUHÁZ"], C.grey6, C.blue1, 4.6), -0.1);
    // the letters stand free on the roof
    U.roofSign(k, "MECSEK", cx + 3, h + 1.4, z - 1.5, 0.72, C.blue2);
    k.collide(x1 - 1, z - 12, 2, 24);
    k.collide(cx, z - 1, w, 2);
  }
  k.pop();

  // ======================================================================
  // The khaki block: the shop row on its ground floor, four storeys over it
  // ======================================================================
  k.push(0, 0, FRONTS.row, 0, HOUSES);
  {
    const { x0, x1, shops, storey, bays } = ROW;
    const z = 0;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const top = shops + 4 * storey;
    k.box(w, top, 20, cx, 0, z - 10.02, concrete);
    k.panel(w, 4 * storey, cx, shops + 2 * storey, z + 0.01, flat(T.khakiTexture(w, 4, storey, bays)));
    k.box(w + 0.8, 0.6, 21, cx, top, z - 10, toon(C.grey2));
    // its wing goes on up Ybl Miklós utca; its short end looks down the path
    k.box(15, top, 74, x0 + 7.5, 0, z - 57, concrete);
    k.panel(94, top, x0 - 0.02, top / 2, z - 47, flat(T.farBlockTexture(94, top, C.grey4, C.grey3, 21)), {
      rot: [0, -Math.PI / 2, 0],
    });
    k.panel(20, top, x1 + 0.02, top / 2, z - 10, flat(T.farBlockTexture(20, top, C.grey4, C.grey3, 22)), {
      rot: [0, Math.PI / 2, 0],
    });
    for (let x = x0 + 3; x < x1 - 1; x += 5.2) {
      k.box(1.3, 2.2 + (Math.round(x) % 3) * 0.3, 1.3, x, top + 0.6, z - 5 - (Math.round(x) % 2) * 3, concreteDk);
      k.box(1.6, 0.2, 1.6, x, top + 3.0, z - 5 - (Math.round(x) % 2) * 3, toon(C.grey1));
    }
    // the first floor's loggia panels stand proud: they are at the walker's eye
    const bay = w / bays;
    for (let b = 1; b < bays; b += 2)
      for (let f = 0; f < 2; f++) {
        const x = x0 + (b + 0.5) * bay;
        const y = shops + f * storey + 0.25;
        k.box(bay - 0.6, 1.8, 0.24, x, y, z + 0.2, toon([C.wood5, C.wood3, "#a8603a"][(b + f) % 3]!));
        k.box(bay - 0.4, 0.16, 0.36, x, y + 1.8, z + 0.2, white);
        if (b === 3 && f === 0)
          for (let i = 0; i < 4; i++)
            wash(x - 1.5 + i, y + 1.9, z + 0.42, 0.7, 1.1, [C.blue4, C.red4, C.grey6, C.blue3][i]!);
        if (b === 1 && f === 1) k.sphere(0.75, x + 1, y + 2.5, z + 0.6, white, { squash: [1, 1, 0.35] });
      }

    // ---- the ground floor: a canopy the length of the house, glass under it
    k.box(w + 0.3, 0.3, 1.8, cx, 5.9, z + 0.9, concrete);
    k.box(w + 0.3, 0.7, 0.14, cx, 5.7, z + 1.8, toon(C.grey2));
    k.box(w, 5.9, 0.1, cx, 0, z + 0.03, toon(C.wood3));
    for (let i = 0; i <= 5; i++) k.box(0.6, 5.9, 0.4, x0 + 0.3 + (i * (w - 0.6)) / 5, 0, z + 0.2, concreteDk);

    // the beer hall: brown door, yellow curtained windows, a mug on a bracket
    const pub = -1.0;
    k.box(2.6, 4.4, 0.2, pub, 0, z + 0.14, toon(C.wood1));
    k.box(2.1, 3.9, 0.16, pub, 0.12, z + 0.24, toon(C.wood4));
    k.box(1.0, 1.3, 0.1, pub, 2.3, z + 0.34, glow(C.brass3, 1.2));
    k.box(0.14, 0.4, 0.14, pub + 0.8, 1.8, z + 0.38, toon(C.brass2));
    for (const x of [pub - 4.1, pub + 3.7]) {
      k.box(3.4, 2.7, 0.16, x, 1.5, z + 0.12, toon(C.wood1));
      k.box(3.0, 2.3, 0.12, x, 1.7, z + 0.2, glow(C.brass2, 0.95));
      k.box(3.0, 0.8, 0.08, x, 3.2, z + 0.28, glow(C.wood5, 0.9));
      for (const dx of [-0.75, 0, 0.75]) k.box(0.12, 2.3, 0.08, x + dx, 1.7, z + 0.32, toon(C.wood2));
    }
    k.box(0.1, 0.1, 1.1, pub, 5.2, z + 1.4, iron, { cast: false });
    k.cyl(0.42, 0.16, 0.3, pub, 4.95, z + 1.9, iron, 10);
    k.sphere(0.2, pub, 4.86, z + 1.9, glow(C.skin1, 2.4));
    k.box(0.12, 0.12, 1.4, pub + 1.9, 6.1, z + 2.4, iron);
    k.box(1.25, 1.4, 0.3, pub + 1.9, 4.4, z + 2.9, toon(C.brass3));
    k.box(1.3, 0.42, 0.34, pub + 1.9, 5.7, z + 2.9, white);
    k.box(0.34, 0.8, 0.2, pub + 2.7, 4.7, z + 2.9, toon(C.brass1));
    k.box(3.0, 0.2, 1.2, pub, 0, z + 0.8, concrete);

    // the grocery: a lit window of tins and bottles, the card in the glass
    const shop = -13.4;
    k.box(9.8, 3.7, 0.16, shop, 1.1, z + 0.12, white);
    k.box(9.4, 3.3, 0.12, shop, 1.3, z + 0.2, glow(C.wood7, 0.8));
    for (const y of [1.45, 2.5, 3.55]) {
      k.box(9.2, 0.1, 0.2, shop, y, z + 0.32, toon(C.wood5));
      for (let i = 0; i < 24; i++)
        k.box(
          0.26,
          0.4 + r() * 0.4,
          0.16,
          shop - 4.4 + i * 0.38,
          y + 0.1,
          z + 0.36,
          toon([C.red4, C.green4, C.brass3, C.grey5][(i * 7) % 4]!),
        );
    }
    board(shop - 1.2, 8.2, z + 1.5, T.card(["ABC"], C.grey6, C.green3, 5.5));
    board(shop + 2.7, 2.7, z + 0.75, T.card(["NINCS", "HITEL"], C.ink2, C.grey6, 2.2), -0.12);
    for (const [dx, hue] of [
      [-4.2, C.red3],
      [-3.1, C.green3],
      [-2.0, C.wood5],
    ] as const) {
      k.box(0.95, 0.9, 0.8, shop + dx, 0, z + 1.0, toon(hue));
      k.sphere(0.4, shop + dx, 0.95, z + 1.0, toon(hue === C.green3 ? C.wood6 : C.green4), { squash: [1, 0.5, 0.9] });
    }

    // its valance, striped cloth along the canopy's edge
    for (let i = 0; i < 14; i++)
      cloth(valance, shop - 4.9 + i * 0.75, 5.75, z + 1.95, 0.72, 0.85, i % 2 ? C.grey6 : C.green3);
    for (const [b, f] of [
      [2, 2],
      [4, 0],
      [0, 1],
      [2, 3],
    ] as const)
      lights(x0 + (b + 0.5) * bay, shops + 4 * storey - (f * 40 + 20) / 8, z + 0.05, 2.2, 1.9, HOUSES);

    // the state tobacconist, new last summer: blind brown film and a number
    const smoke = 7.2;
    k.box(3.0, 4.6, 0.14, smoke, 0, z + 0.12, toon(C.wood2));
    k.box(2.6, 4.2, 0.1, smoke, 0.15, z + 0.2, toon(C.wood1));
    k.cyl(0.62, 0.62, 0.08, smoke, 2.4, z + 0.3, white, 16, { rot: [Math.PI / 2, 0, 0] });
    k.cyl(0.5, 0.5, 0.08, smoke, 2.4, z + 0.33, toon(C.wood3), 16, { rot: [Math.PI / 2, 0, 0] });
    board(smoke - 0.6, 8.1, z + 1.5, T.card(["DOHÁNYBOLT"], C.grey6, C.wood2, 3.6));

    k.collide(cx, z - 1.6, w, 4.4);
    k.collide(x1 - 1, z - 10, 2, 20);
    k.collide(x0 + 1, z - 10, 2, 20);
    // what the lit windows lay on the damp paving
    k.decal(9, 5, shop, 0.1, z + 3.6, P.unlit(T.gleamTexture(9, 5, C.wood6, 3), 0.9));
    k.decal(3.4, 6, pub, 0.1, z + 4.4, P.unlit(T.gleamTexture(3.4, 6, C.brass2, 5), 0.9));
    for (const x of [pub - 4.1, pub + 3.7])
      k.decal(3.4, 4, x, 0.1, z + 3.2, P.unlit(T.gleamTexture(3.4, 4, C.brass1, 6), 0.9));
  }
  k.pop();

  // ======================================================================
  // The transformer house with the painted bus
  // ======================================================================
  k.push(11.7, 0, FRONTS.transformer, 0, HOUSES);
  {
    const [x, z, w, h] = [0, 0, 9.2, 5.2];
    k.box(w, h, 4, x, 0, z - 2.02, concrete);
    k.box(w + 0.5, 0.35, 4.6, x, h, z - 2, concreteDk);
    k.panel(w - 0.2, h, x, h / 2, z + 0.02, flat(T.stencilTexture(w - 0.2, h)));
    k.collide(x, z - 2, w, 4.4);
    // the bins, in front of the pen they belong in
    for (const [i, ink] of [C.green3, C.blue1, C.green3].entries()) {
      k.box(1.3, 1.9, 1.3, -3.7 + i * 1.6, 0, z - 6.2, toon(ink));
      k.box(1.4, 0.2, 1.4, -3.7 + i * 1.6, 1.9, z - 6.2, toon(C.ink4));
    }
  }
  k.pop();

  // ======================================================================
  // House No. 12: ground floor and four, a white grid, tiles and chimneys
  // ======================================================================
  k.push(HOUSE_X, 0, FRONTS.house, 0, HOUSES);
  {
    const { x0, x1, foot, storey, bays } = HOUSE;
    const z = 0;
    const w = x1 - x0;
    const x = (x0 + x1) / 2;
    const top = foot + 4 * storey;
    const bay = w / bays;
    k.box(w, top, 21, x, 0, z - 10.52, toon(C.green5));
    k.panel(w, foot, x, foot / 2, z + 0.01, flat(T.plinthTexture(w, foot, bays, C.green5)));
    k.panel(w, 4 * storey, x, foot + 2 * storey, z + 0.01, flat(T.gridTexture(w, 4, storey, bays, C.green5, 57)));
    k.panel(
      21,
      4 * storey,
      x0 - 0.02,
      foot + 2 * storey,
      z - 10.5,
      flat(T.gridTexture(21, 4, storey, 4, C.green5, 58)),
      {
        rot: [0, -Math.PI / 2, 0],
      },
    );
    k.panel(21, foot, x0 - 0.02, foot / 2, z - 10.5, flat(T.plinthTexture(21, foot, 4, C.green5)), {
      rot: [0, -Math.PI / 2, 0],
    });
    k.box(w + 0.2, 0.22, 0.24, x, foot - 0.1, z + 0.12, white);
    k.box(w + 1.2, 0.5, 23, x, top, z - 10.5, white);
    k.taper(w + 1.4, 6.5, 23.4, [w + 1.4, 0.5], x, top + 0.5, z - 10.5, flat(T.tileRoofTexture()), { worldUV: [4, 4] });
    for (let cx = x0 + 4; cx < x1; cx += 7) {
      k.box(1.8, 4.4, 1.4, cx, top + 4.4, z - 8.5, toon(C.wood6));
      k.box(2.1, 0.3, 1.7, cx, top + 8.8, z - 8.5, concreteDk);
    }
    // small balconies on white rails, a column at every second bay
    for (const b of [2, 4, 6])
      for (let f = 0; f < 4; f++) {
        const bx = x0 + (b + 0.5) * bay;
        const y = foot + f * storey + 0.1;
        k.box(4.0, 0.2, 1.7, bx, y, z + 0.9, white);
        k.box(4.0, 0.12, 0.12, bx, y + 1.8, z + 1.7, white);
        for (let i = 0; i < 9; i++) k.box(0.08, 1.7, 0.08, bx - 1.95 + i * 0.487, y + 0.2, z + 1.7, white);
        for (const s of [-1.95, 1.95]) k.box(0.1, 0.1, 1.6, bx + s, y + 1.82, z + 0.9, white, { cast: false });
        if ((f + b) % 4 === 1) k.box(1.0, 0.9, 0.7, bx - 1.1, y + 0.2, z + 1.0, toon(C.green3));
        if ((f + b) % 3 === 0)
          for (let i = 0; i < 4; i++)
            wash(bx - 1.4 + i * 0.95, y + 1.85, z + 1.85, 0.8, 1.2, [C.blue4, C.red4, C.grey6][i % 3]!);
      }
    for (const [b, f] of [
      [1, 1],
      [5, 2],
      [0, 3],
      [3, 0],
      [6, 3],
      [1, 2],
    ] as const)
      lights(x0 + ((b + 0.5) * w) / bays, top - (f * 40 + 21) / 8, z + 0.05, 2.0, 2.0, HOUSES);
    // the stairwell: canopy, glazed door, a carved panel, the bells and names
    k.box(5.0, 0.34, 2.4, DOOR, 5.0, z + 1.2, white);
    k.box(3.4, 4.7, 0.2, DOOR, 0, z + 0.12, toon(C.wood2));
    for (const dx of [-0.8, 0.8]) {
      k.box(1.35, 3.7, 0.14, DOOR + dx, 0.6, z + 0.22, toon(C.blue1));
      for (const y of [1.6, 2.7]) k.box(1.35, 0.13, 0.16, DOOR + dx, y, z + 0.26, toon(C.wood5));
      k.box(0.1, 0.9, 0.16, DOOR + dx * 0.24, 1.8, z + 0.36, toon(C.brass2));
    }
    k.panel(3.5, 2.0, DOOR, 6.7, z + 0.7, flat(T.reliefTexture()), { rot: [-0.1, 0, 0] });
    k.box(1.9, 2.5, 0.16, DOOR + 3.0, 1.6, z + 0.1, toon(C.grey2));
    k.panel(1.7, 2.3, DOOR + 3.0, 2.85, z + 0.2, flat(T.nameplatesTexture()));
    k.box(5.0, 0.24, 1.8, DOOR, 0, z + 0.9, concrete);
    board(DOOR - 3.7, 6.7, z + 0.7, T.card(["12"], C.blue1, C.grey6, 4.6), -0.1);
    k.collide(x, z - 1, w, 2);
    k.collide(x0 + 1, z - 14, 2, 28);
  }
  k.pop();

  // a bench across from the door, red slats on white concrete ends
  put(31.4, -31.6, Math.PI / 2 - 0.3, 1, () => U.bench(k, C.red3));
  U.bin(k, 33, -36.6);

  // ======================================================================
  // The playground
  // ======================================================================
  put(25.6, -43.6, 0, 0.82, () => {
    const [x, z] = [0, 0];
    const pipe = toon(C.blue3);
    for (const dx of [-3.4, 0, 3.4])
      for (const s of [-1, 1]) k.box(0.18, 4.7, 0.18, x + dx, 0, z + s * 0.75, pipe, { rot: [s * 0.3, 0, 0] });
    k.box(7.0, 0.2, 0.2, x, 4.5, z, pipe);
    for (const dx of [-1.7, 1.7]) {
      for (const s of [-0.42, 0.42]) k.box(0.06, 3.4, 0.06, x + dx + s, 1.1, z, iron, { cast: false });
      k.box(1.1, 0.12, 0.5, x + dx, 1.05, z, toon(C.red4));
    }
    k.collide(x, z, 7.4, 1.8);
    // what is left of the sandpit, in its ring of rough stone
    const [sx, sz] = [2.6, 7];
    k.cyl(2.3, 2.3, 0.12, sx, 0, sz, toon(C.wood7), 18);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      k.box(0.95, 0.5 + (i % 3) * 0.08, 0.6, sx + Math.cos(a) * 2.5, 0, sz + Math.sin(a) * 2.5, concrete, {
        rot: [0, Math.PI / 2 - a, 0],
      });
    }
    k.collide(sx, sz, 5.2, 5);
    // a climbing frame like half a globe
    for (let i = 0; i < 5; i++)
      k.add(new THREE.TorusGeometry(1.8, 0.07, 4, 12, Math.PI), -3.4, 0, 6.6, toon(C.brass2), {
        rot: [0, (i / 5) * Math.PI, 0],
      });
    k.add(new THREE.TorusGeometry(1.5, 0.07, 4, 14), -3.4, 0.95, 6.6, toon(C.brass2), { rot: [Math.PI / 2, 0, 0] });
    k.collide(-3.4, 6.6, 3.7, 3.7);
  });
  put(26.4, -32.4, Math.PI, 1, () => U.bench(k, C.red3));
  swaying(28.8, -47.4, 12, 21);
  swaying(43, -30, 12.6, 23);

  // ======================================================================
  // The tower: white slabs, the blind shaft, the red band round the top
  // ======================================================================
  k.push(TOWER_AT.x, 0, TOWER_AT.z, 0, TOWER_AT.s);
  {
    const { x, z, w, d, base, floors, storey } = TOWER;
    const rise = (floors - 1) * storey;
    const h = base + rise;
    k.box(w, h, d, x, 0, z - d / 2 - 0.02, toon(C.grey1));
    k.panel(w, rise, x, base + rise / 2, z, flat(T.towerTexture(w, floors - 1, storey)));
    k.panel(d, h, x - w / 2 - 0.02, h / 2, z - d / 2, flat(T.farBlockTexture(d, h, C.grey2, C.grey3, 31)), {
      rot: [0, -Math.PI / 2, 0],
    });
    // the balconies' edges, one white, one bare
    for (const s of [-1, 1])
      for (let f = 0; f < floors - 1; f++)
        k.box(
          w * 0.39,
          1.7,
          1.1,
          x + s * w * 0.3,
          base + f * storey - 0.1,
          z + 0.55,
          (f + s) % 3 ? white : toon(C.wood3),
        );
    for (const [side, i, f] of [
      [0, 3, 12],
      [1, 5, 14],
      [0, 6, 9],
      [1, 1, 10],
      [1, 6, 4],
      [0, 1, 6],
      [0, 5, 2],
      [1, 3, 7],
    ] as const) {
      const left = x - w / 2 + (side ? 0.5 * (w + w * 0.18) + 0.1 : 0.25);
      lights(left + i * 1.75 + 1, base + rise - (f * 40 + 14) / 8, z + 0.05, 1.5, 2.1, TOWER_AT.s);
    }
    // the shaft stands forward of the flats and climbs above them
    k.box(w * 0.18, h + 6, 1.7, x, 0, z - 0.1, concrete);
    for (let f = 0; f < floors; f++) {
      k.box(2.2, 1.9, 0.1, x, base + f * storey + 1.3, z + 0.76, white);
      k.box(1.8, 1.5, 0.1, x, base + f * storey + 1.5, z + 0.8, toon(C.blue1));
    }
    k.box(w + 0.8, 2.9, d + 0.8, x, h, z - d / 2, toon(C.red4));
    k.box(w * 0.34, 5, 12, x, h + 2.9, z - 12, concreteDk);
    k.box(0.3, 5, 0.3, x - 3, h + 7.9, z - 12, iron);
    // the ground floor: glazed, let to a chemist and a hairdresser; the way in
    k.box(w + 0.2, base - 0.6, 0.2, x, 0, z + 0.1, toon(C.ink3));
    k.panel(w - 1, base - 2, x, base / 2 - 0.3, z + 0.24, P.unlit(T.displayTexture(w - 1, base - 2, 9), 0.9));
    k.box(10, 0.6, 5, x, base - 0.8, z + 3, concrete);
    for (const s of [-1, 1]) k.box(0.6, base - 0.8, 0.6, x + s * 4.4, 0, z + 5, concreteDk);
    k.box(6, 6, 0.3, x, 0, z + 0.9, toon(C.wood2));
    k.box(5, 5.4, 0.2, x, 0.3, z + 1.0, glow(C.brass1, 0.9));
    k.box(0.3, 5.4, 0.24, x, 0.3, z + 1.1, toon(C.wood2));
  }
  k.pop();

  // ======================================================================
  // The estate further off: along the side street, down the path, all round
  // ======================================================================
  {
    const pastel = [C.green5, C.wood7, C.dusk1, C.grey4, C.skin0];
    /** A house seen from the front and both ends, `floors` high; places in the set's units. */
    const block = (
      wx0: number,
      wx1: number,
      wz: number,
      wd: number,
      floors: number,
      wall: string,
      seed: number,
      tiled: boolean,
      s = HOUSES,
    ) => {
      k.push(0, 0, 0, 0, s);
      const [x0, x1, z, d, h] = [wx0 / s, wx1 / s, wz / s, wd / s, floors * 5];
      const w = Math.round(x1 - x0);
      const x = (x0 + x1) / 2;
      const dd = Math.round(d);
      const trim = wall === C.grey4 ? C.grey3 : C.grey6;
      k.box(w, h, dd, x, 0, z - dd / 2 - 0.05, toon(wall));
      k.panel(w, h, x, h / 2, z, flat(T.farBlockTexture(w, h, wall, trim, seed)));
      if (Math.abs(wx0 + wx1) < 80)
        for (const e of [-1, 1])
          k.panel(
            dd,
            h,
            x + (e * w) / 2 + e * 0.03,
            h / 2,
            z - dd / 2,
            flat(T.farBlockTexture(dd, h, wall, trim, seed + 1)),
            {
              rot: [0, (e * Math.PI) / 2, 0],
            },
          );
      if (tiled) {
        const deep = dd > w;
        k.taper(
          w + 1.4,
          5,
          dd + 1.4,
          deep ? [0.6, dd + 1.4] : [w + 1.4, 0.6],
          x,
          h,
          z - dd / 2,
          flat(T.tileRoofTexture()),
          {
            worldUV: [2.7, 2.7],
          },
        );
      } else k.box(w + 0.8, 0.7, dd + 0.8, x, h, z - dd / 2, toon(C.grey2));
      k.pop();
    };
    // Ybl Miklós utca, west side: end on to the street, green between them
    block(-47, -30.6, -66, 16, 4, pastel[2]!, 41, true);
    block(-48, -30.6, -98, 16, 4, pastel[4]!, 42, true);
    block(-48, -30.6, -138, 18, 4, pastel[1]!, 51, true);
    // behind the row, and the far side of the green the tower stands on
    block(-10, 1, -68, 22, 4, pastel[4]!, 43, true);
    block(-5, 10.6, -112, 20, 4, pastel[2]!, 44, true);
    block(45, 67, -94, 14, 4, pastel[0]!, 45, true);
    block(58, 82, -146, 14, 5, C.grey4, 52, false);
    // either way along the boulevard
    block(-112, -75, -40, 16, 5, C.grey4, 46, false);
    block(-158, -120, -43, 16, 5, C.grey5, 47, false);
    block(-206, -168, -40, 16, 4, pastel[1]!, 54, true);
    block(74, 108, -36, 16, 4, pastel[1]!, 48, true);
    block(116, 152, -40, 16, 5, C.grey4, 49, false);
    block(162, 200, -37, 16, 4, pastel[3]!, 53, true);
    // the far rows
    for (const [x0, x1, z, floors, ink] of [
      [-160, -116, -98, 5, C.grey4],
      [-106, -66, -112, 4, pastel[1]!],
      [-84, -52, -176, 5, C.grey4],
      [-29, -15, -196, 4, pastel[4]!],
      [92, 124, -112, 5, C.grey4],
      [134, 172, -126, 4, pastel[3]!],
      [100, 142, -178, 5, C.grey4],
      [180, 220, -106, 5, C.grey4],
      [-150, -104, -170, 5, C.grey4],
      [-212, -172, -120, 5, C.grey4],
    ] as const)
      block(x0, x1, z, 11, floors, ink, Math.abs(Math.round(x0)) + 3, floors === 4);
    // trees along the side street, the path and round the green, smaller with every step
    for (const [x, z, h] of [
      [-28.4, -56, 12],
      [-28.4, -88, 13],
      [-28.4, -122, 12.6],
      [-17, -62, 11.4],
      [-17, -96, 12],
      [-17, -130, 12],
      [10.8, -57, 10.6],
      [37.6, -62, 11.6],
      [7, -104, 12],
      [40, -78, 13.4],
      [56, -120, 13],
      [30, -150, 13],
      [-70, -15, 14.4],
      [70, -15, 14],
      [56, -14.4, 12],
      [84, -15, 14.6],
    ] as const)
      tree(x, z, h, Math.abs(Math.round(x * 3 + z)));
    for (const [x, z, ink] of [
      [YBL.x - 2.8, -57, C.grey4],
      [YBL.x - 2.8, -65, C.red3],
      [YBL.x - 2.8, -81, C.blue2],
      [YBL.x - 2.8, -106, C.grey2],
      [YBL.x + 2.8, -74, C.green3],
      [YBL.x + 2.8, -92, C.grey5],
      [YBL.x + 2.8, -120, C.red3],
    ] as const)
      put(x, z, Math.PI / 2, CARS, () => U.car(k, ink, { hatch: ink !== C.grey5 }));
    for (const z of [-60, -90, -124]) lamp(YBL.x + 5.4, z, true);
    lamp(14.4, -58, true, 9);
    lamp(39.6, -67, true, 9);
    // people so far off that they are only people
    extra(k, { who: "townman", x: -17.4, z: -60, yaw: 0.2, pose: "stand" });
    extra(k, { who: "townwoman", x: 17.2, z: -66, yaw: 2.9, pose: "stand" });
    extra(k, { who: "youth", x: -28, z: -84, yaw: 1, pose: "stand" });
  }
  // the park at our back: a path, and its near edge, low enough to look over
  lay(-2.4, 1.1, 8.4, 110, 1, tar);
  lay(-90, 90, 10.6, 12.6, 1, paving);
  for (const [x, yaw, wood] of [
    [-7.4, 0.12, C.red3],
    [13.6, -0.1, C.wood5],
    [-29, 0.05, C.wood5],
    [33, 0.1, C.red3],
  ] as const)
    put(x, 9.9, yaw, 1, () => U.bench(k, wood));
  for (const [x, z, a] of [
    [4.4, 9.4, 0.7],
    [5.6, 9.0, 0.45],
    [-15, 9.4, 0.7],
    [-13.8, 9.0, 0.4],
    [20.4, 9.2, 0.8],
    [-24, 9.2, 0.6],
    [27, 9.4, 0.7],
    [-38, 9.4, 0.8],
    [41, 9.2, 0.6],
  ] as const)
    k.sphere(a, x, -a * 0.2, z, white, { squash: [1.9, 0.5, 1] });
  U.ice(k, -3.4, 11.6, 4, 1.2, 2);
  U.ice(k, 17, 11.4, 4.4, 1.3, 1);

  // people who only sit and wait
  extra(k, { who: "oldman", x: 31.5, z: -31.6, yaw: Math.PI / 2 - 0.3, y: -0.22, head: -0.3, pose: "sit" });
  extra(k, { who: "townwoman", x: -11.2, z: 4.2, yaw: 0.5, pose: "stand" });
  k.collide(-11.2, 4.2, 0.8, 0.8);
  extra(k, { who: "cabbie", x: -3.7, z: -39.7, yaw: 0.6, pose: "stand" });
  k.collide(-3.7, -39.7, 0.8, 0.8);
  extra(k, { who: "townman", x: -33.8, z: -32.6, yaw: Math.PI - 0.5, pose: "stand" });
  k.collide(-33.8, -32.6, 0.8, 0.8);

  // as wide as it is painted, but a little lower, so that sky shows over the ridge
  const top = (T.SKY.base + T.SKY.h) * 0.85;
  k.panel(600, T.SKY.h * 0.85, 0, top - (T.SKY.h * 0.85) / 2, -246, P.unlit(T.skyTexture(), 1.12));
  // from there it bends over towards us, for whoever looks up at the tower
  {
    const [bend, turn] = [150, 1.4];
    const vault = new THREE.PlaneGeometry(800, 1, 1, 20);
    const at = vault.getAttribute("position");
    for (let i = 0; i < at.count; i++) {
      const a = (at.getY(i) + 0.5) * turn;
      at.setY(i, Math.sin(a) * bend);
      at.setZ(i, (1 - Math.cos(a)) * bend);
    }
    vault.computeVertexNormals();
    k.add(vault, 0, top, -246, P.unlit(T.vaultTexture(800, bend * turn), 1.12), { cast: false });
  }

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("pub", -0.8, 2.6, FRONTS.row + 0.4, { reach: 3.4 });
  k.spot("shop", -9.2, 2.6, FRONTS.row + 0.5, { reach: 3.4 });
  k.spot("stop", -8.4, 3.3, 1.1, { reach: 3.4 });
  k.spot("woman", -11.2, 0, 4.2, { face: 0.5, reach: 2.8 });
  k.spot("poststop", 12, 3.3, -11.8, { reach: 3.4 });
  k.spot("oldman", 31.6, 2.4, -31.6, { reach: 3.4 });
  k.spot("bus_art", 11.7, 2.7, FRONTS.transformer + 0.3, { reach: 3.6 });
  k.spot("playground", 25.6, 2.9, -43.2, { reach: 3.8 });
  k.spot("bells", DOOR_X + 2.3, 2.5, FRONTS.house + 0.25, { reach: 3 });
  // one looks at the tower from the bollards, where the path to it begins
  k.spot("tower", 17.6, 3, -21, { reach: 4 });
  k.spot("car", 12.6, 2.2, 2.1, { reach: 4 });

  // ======================================================================
  // Light: a low February sun from the south-west over the seven-storey houses
  // behind us, and the lamps that are on already
  // ======================================================================
  {
    const aim = v(0, 6, -40);
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(SUN, 230),
      target: aim,
      color: "#ffd2a0",
      intensity: 3.8,
      distance: 0,
      decay: 0,
      angle: 0.62,
      shadow: true,
      shadowMap: 2048,
      shadowFar: 460,
    });
    const lamplight = (x: number, y: number, z: number, intensity: number, distance: number, color = "#ffb765") =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.4 });
    lamplight(-0.8, 3.6, FRONTS.row + 2, 18, 12);
    lamplight(-10.2, 2.8, FRONTS.row + 2.2, 16, 11);
    lamplight(DOOR_X, 3.5, FRONTS.house + 1.8, 11, 9);
    lamplight(-36, 3.1, -32.8, 14, 10);
    lamplight(-19.4, 3.4, 4.2, 12, 11, "#c4dcff");
    lamplight(40.4, 6, -34.8, 14, 11);
  }

  const group = k.build();

  // ----------------------------------------------------------------------
  // Alive: the bus that stops across the road, cars, walkers, pigeons
  // ----------------------------------------------------------------------
  const ikarus = U.bus();
  ikarus.rotation.y = Math.PI;
  ikarus.scale.setScalar(BUSES);
  group.add(ikarus);
  const traffic = [
    { car: U.movingCar(C.brass2, { hatch: true }), x: -40, line: ZEBRA[0] - 5 },
    { car: U.movingCar(C.grey5), x: -95, line: ZEBRA[0] - 12.6 },
  ];
  // one that only ever goes up and down the side street
  const visitor = U.movingCar(C.red3, { hatch: true });
  visitor.rotation.y = Math.PI / 2;
  group.add(visitor, ...traffic.map((t) => t.car));
  for (const c of [visitor, ...traffic.map((t) => t.car)]) c.scale.setScalar(CARS);
  // the five long houses on the south side: they shade the road and half the
  // square, and let the sun through between them
  group.add(
    P.unseen((u) => {
      const m = toon(C.ink1);
      for (const [a, b] of [
        [-150, -116],
        [-94, -72],
        [-52, -34],
        [-14, 7],
        [30, 52],
        [76, 98],
      ] as const)
        u.box(b - a, 28, 24, (a + b) / 2, 0, 56, m);
    }),
  );

  /** The detective is on the crossing, or about to be. */
  const onFoot = () => {
    const { x, z } = rig.target;
    return x > ZEBRA[0] - 1.2 && x < ZEBRA[1] + 1.2 && z < NEAR + 0.9 && z > FAR - 0.9;
  };
  // the bus: comes from town, stands at its stop beyond the crossing, leaves west
  const BUS = { from: 120, stop: 25, gone: -120, z: FAR + 2.5 };
  let bx = 72;
  let wait = 0;
  /** What it can do after pulling off: it gathers way. */
  let pace = 15;
  let stopped = false;
  /** A bus at its stop would stand between us and whoever is behind it: then it drives on. */
  const inBusShadow = () => {
    const { x, z } = rig.target;
    return z < FAR && x > 0 && x < 48;
  };

  const atKerbside = () => rig.target.z < FAR && rig.target.z > SQUARE - 7;

  /**
   * A woman with nowhere to hurry to, over the crossing and back. She keeps her
   * own clock, which stops at the kerb while anything is coming.
   */
  const ped = P.walker("cleaner", [5, 6.3], [5, -14.6], { speed: 1.9, rest: 6, recolor: [[C.blue2, C.wood4]] });
  let pedClock = 1;
  const pedAcross = () => ped.object.position.z < NEAR + 0.2 && ped.object.position.z > FAR - 0.2;
  const crossing = () => onFoot() || pedAcross();
  const comeOn = (dt: number) => {
    const clear = (bx > 48 || bx < -20) && traffic.every((t) => t.x > 11 || t.x < -40);
    const z = ped.object.position.z;
    const atKerb = (z >= NEAR + 0.2 && z < NEAR + 1.2) || (z <= FAR - 0.2 && z > FAR - 1.2);
    if (clear || !atKerb) pedClock += dt;
    ped.update(pedClock);
  };

  const strollers = [
    // across the square on the long diagonal, and along the shops
    P.walker("townwoman", [-26.5, -18.6], [7, -39.8], { speed: 2.0, rest: 5, recolor: [[C.red2, C.blue3]] }),
    P.walker("youth", [44, -14.3], [-14, -14], { speed: 3.0, offset: 8 }),
    P.walker("townman", [17.6, -47.6], [17.6, -15], { speed: 1.7, offset: 12, rest: 6 }),
    P.walker("townwoman", [-43, 5.8], [40, 6], { speed: 2.1, offset: 30, rest: 8 }),
  ];
  movers.push(
    ...strollers,
    P.walker("youth", [21, -67.6], [17.6, -53], { speed: 2.4, offset: 20, recolor: [[C.green3, C.red3]] }),
    P.walker("townman", [-28.8, -130], [-28.8, -53], { speed: 1.9, offset: 4 }),
  );
  // the wind's work: washing, the valance, leaves, a carrier bag
  const autumn = [C.wood4, C.wood5, C.wood3, C.wood6];
  movers.push(
    A.hanging(washing, 0.9),
    A.hanging(valance, 0.7),
    A.leaves({
      kind: "litter",
      colors: autumn,
      box: { min: v(-46, 0, -40), max: v(46, 0, -16) },
      count: 80,
      size: 0.17,
    }),
    A.leaves({
      kind: "litter",
      colors: autumn,
      box: { min: v(-46, 0, -13), max: v(46, 0, 7) },
      count: 46,
      size: 0.17,
      seed: 32,
    }),
    A.leaves({
      kind: "litter",
      colors: [C.grey6, C.grey5],
      box: { min: v(-46, 0, -36), max: v(46, 0, -14) },
      count: 6,
      size: 0.22,
      seed: 33,
    }),
    A.carrierBag(-47, 47, -30.2, (x) => (x > -30 && x < -5) || (x > 6 && x < 23)),
    A.eveningWindows(evening, 9),
  );
  // the set's own people breathe like everybody else
  const breath = A.breathing([
    () => ({ x: 31.5, y: 2.3, z: -31.6, yaw: Math.PI / 2 - 0.3 }),
    () => ({ x: -11.2, y: 2.75, z: 4.2, yaw: 0.5 }),
    () => ({ x: -3.7, y: 2.75, z: -39.7, yaw: 0.6 }),
    () => ({ x: -33.8, y: 2.75, z: -32.6, yaw: Math.PI - 0.5 }),
    ...[ped, ...strollers].map((w) => () => {
      const { x, y, z } = w.object.position;
      return { x, y: y + 2.75, z, yaw: w.object.rotation.y };
    }),
  ]);
  group.add(ped.object, ...movers.map((m) => m.object));
  /** Seconds of black smoke left after the bus has pulled off, and until its next puff. */
  let fumes = 0;
  let nextPuff = 0;

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 8.2, z: 5.2, yaw: -Math.PI * 0.8 },
      car: { x: 8.2, z: 4.6, yaw: -Math.PI * 0.8 },
      pub: { x: -0.8, z: -39.6, yaw: 0 },
      stop: { x: -7, z: 4.4, yaw: Math.PI },
    },
    // as low and as wide as it may be, for the sake of the roofs and the tower
    camera: { ...OUTDOORS, pitch: 14, fov: 50 },
    cameraBounds: { minX: -33, maxX: 33, minZ: -54, maxZ: -11.5 },
    views: {
      arrival: { pos: v(3, 14, 36), target: v(3, 15, -45), fov: 52 },
      // up along the tower from the square; the text box covers no more than its foot
      tower: { pos: v(19.5, 2.2, -24), target: v(22, 21.7, -70), fov: 64 },
    },
    ambience: "uranvaros",
    fill: { sky: "#8f97bc", ground: "#5c4852", intensity: 2.5 },
    // a wide, empty wind out of the south-west: calm for a while, then a long gust
    wind: { x: 1.3, z: -0.35 },
    cold: true,
    haze: { color: "#7d7c9a", near: 58, far: 240, amount: 0.3, until: 222 },
    fx: [
      // stoves in the early houses, the vents on the tower's roof
      {
        kind: "plume",
        at: [v(38.5, 26.4, -45.5), v(49.3, 26.4, -45.5), v(-39, 19.5, -74)],
        height: 10,
        width: 2.2,
        size: 1.1,
        pace: 0.07,
        lean: 2.2,
        count: 30,
        color: C.grey3,
        opacity: 0.6,
      },
      {
        kind: "plume",
        at: [v(17, 60.5, -76), v(28.5, 60.5, -76)],
        height: 7,
        width: 2.4,
        size: 1.3,
        pace: 0.09,
        lean: 2.4,
        count: 18,
        color: C.grey6,
        boost: 1.2,
        opacity: 0.7,
      },
      // hot fat at the kiosk
      { kind: "plume", at: [v(-34.8, 4.6, -36.2)], height: 3.4, width: 1, size: 0.5, lean: 0.8, color: C.grey6 },
      // crows round the tower, and a few over the roofs of the side street
      { kind: "flock", at: v(23, 46, -78), reach: 19, count: 11, size: 1.3, pace: 0.22, color: C.ink3 },
      { kind: "flock", at: v(-23, 25.5, -80), reach: 8, count: 5, size: 1.0, pace: 0.3, color: C.ink3, seed: 102 },
      { kind: "pigeons", at: v(3.4, 0, -24.6), radius: 2.4, count: 11 },
      { kind: "pigeons", at: v(-39.6, 0, -32.6), radius: 1.6, count: 5, seed: 112 },
    ],
    animate: (t, dt) => {
      for (const m of movers) m.update(t);
      comeOn(dt);
      breath(t);
      const shy = inBusShadow();
      const standing = wait > 0;
      if (shy && stopped) wait = 0;
      if (wait > 0) wait -= dt;
      else {
        // ease down into the stop, and hold short of anyone on the crossing
        const nose = bx - U.BUS_HALF * BUSES;
        const held = crossing() && nose > ZEBRA[1] + 0.8 && nose < ZEBRA[1] + 6;
        const toStop = !stopped && !shy && bx >= BUS.stop ? bx - BUS.stop : Number.POSITIVE_INFINITY;
        const speed = Math.min(15, 1 + toStop * 0.8, pace);
        pace += dt * 4;
        // nor does it come at all while he stands at the kerb it would hide
        const later = atKerbside() && bx > 62;
        if (!held && !later) bx -= speed * dt;
        if (!stopped && bx <= BUS.stop + 0.1) {
          stopped = true;
          if (!shy) wait = 5;
        }
        if (bx < BUS.gone) {
          bx = BUS.from;
          stopped = false;
          wait = 6;
        }
      }
      ikarus.position.set(bx, 0, BUS.z);
      // a cold diesel pulls off
      if (standing && wait <= 0 && bx < BUS.stop + 1 && bx > 0) {
        fumes = 2.8;
        pace = 0.6;
      }
      if (fumes > 0) {
        fumes -= dt;
        nextPuff -= dt;
        if (nextPuff <= 0) {
          nextPuff = 0.03 + 0.05 * Math.random();
          A.exhaust(bx + U.BUS_HALF * BUSES + 0.2, 0.6, BUS.z + 1);
        }
      }
      for (const c of traffic) {
        const atLine = c.x > c.line - 3.4 && c.x < c.line;
        if (!(atLine && crossing())) c.x += 14 * dt;
        if (c.x > 115) c.x = -115;
        c.car.position.set(c.x, 0, NEAR - 2.6);
      }
      // the far one, up the street and back again
      const s = (t * 9) % 230;
      visitor.position.set(YBL.x + 1, 0, -56 - (s < 115 ? s : 230 - s));
    },
  };
};
