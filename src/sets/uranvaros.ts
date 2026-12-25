/**
 * Uránváros, Pécs, on a clear February afternoon in 2014, the sun already low.
 * True scale: one metre is 1.77 units, storeys of five, the tower eighty-five
 * high. We look north from the park side of Esztergár Lajos utca over Uránbányász
 * tér. The bearings are the street map's and the houses keep their size; only
 * the distances between them are drawn in, to about six tenths
 * (docs/reference/pecs.md, "Reference pass" and "True scale").
 *
 *            Ybl Miklós utca               path between the blocks
 *   MECSEK        |      khaki block             |     THE TOWER
 *   store         |  grocery, beer hall,         |  playground
 *                 |  tobacconist   transformer   |          house No. 12
 *   plane trees   |                              |  lawn, bench
 *   kiosk     "37 m²"      open paving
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
import * as U from "./uranvaros-parts";
import * as T from "./uranvaros-textures";

const WHITE = "#ffffff";
/** The carriageway's kerbs, and the back of the far pavement. */
const NEAR = 0;
const FAR = -15;
const SQUARE = -23;
/** The zebra crossing, along x. */
const ZEBRA = [1.2, 7.8] as const;
/** The south edge of the parking bays on our side. */
const BAY = 3.7;

const STORE = { x0: -84, x1: -38, z: -40, h: 28 };
const YBL = { x: -29, half: 5 };
const ROW = { x0: -20, x1: 10, z: -44, shops: 7, storey: 5, bays: 6 };
const HOUSE = { x0: 46, x1: 82, z: -33, foot: 6.5, storey: 5, bays: 7 };
const DOOR = 53.7;
/** "A tizenhét emeletes": forty-eight metres. */
const TOWER = { x: 42, z: -56, w: 30, d: 36, floors: 17, storey: 5 };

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
  /** Ground laid over ground, layer by layer. */
  const lay = (x0: number, x1: number, z0: number, z1: number, layer: number, mat: THREE.Material) =>
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, layer * 0.025, (z0 + z1) / 2, mat, { worldUV: [T.TILE, T.TILE] });

  // ======================================================================
  // Ground: grass to the horizon, then the road, the pavements, the square
  // ======================================================================
  const grass = flat(T.grassTexture());
  const paving = flat(T.pavingTexture());
  const tar = flat(T.asphaltTexture());
  k.decal(560, 300, 0, 0, -60, grass, { worldUV: [T.TILE, T.TILE] });
  lay(-280, 280, FAR, NEAR, 1, tar);
  lay(-280, 280, NEAR, 9.4, 1, paving);
  lay(-280, 280, SQUARE, FAR, 1, paving);
  lay(-90, 24, -44, SQUARE, 1, paving);
  lay(24, 28, -56, SQUARE, 1, paving);
  lay(10, 28, -58, -44, 1, paving);
  // Ybl Miklós utca, and its pavements, running off to the north
  lay(-38, -20, -170, -44, 1, paving);
  lay(YBL.x - YBL.half, YBL.x + YBL.half, -170, FAR, 2, tar);
  // the path between the blocks; the paths to the door and across the lawn
  lay(20.4, 24.6, -170, -58, 2, tar);
  lay(DOOR - 1.8, DOOR + 1.8, HOUSE.z, SQUARE, 2, tar);
  lay(28, DOOR, -31.5, -29, 1, tar);
  lay(30, 46, -56, -48, 1, paving);
  // bays for the parked cars, let into our pavement
  for (const [a, b] of [
    [12, 120],
    [-120, -30],
  ] as const)
    lay(a, b, NEAR, BAY, 2, tar);
  k.decal(230, 120, 0, 0.09, -48, toon(WHITE, { map: T.wearTexture(230, 120), transparent: true, opacity: 0.2 }));
  // kerbs
  const kerb = (x0: number, x1: number, z: number) => k.box(x1 - x0, 0.24, 0.3, (x0 + x1) / 2, 0, z, concrete);
  kerb(-280, -30, BAY);
  kerb(-30, 12, NEAR);
  kerb(12, 280, BAY);
  kerb(-280, YBL.x - YBL.half - 2, FAR);
  kerb(YBL.x + YBL.half + 2, 280, FAR);
  for (const s of [-1, 1]) k.box(0.3, 0.24, 110, YBL.x + s * (YBL.half + 0.15), 0, -78, concrete);
  // lane marks, a turning arrow, the worn zebra
  const paint = toon(C.grey5);
  for (let x = -110; x < 110; x += 9)
    if (x < ZEBRA[0] - 12 || x > ZEBRA[1] + 4) k.decal(5.2, 0.26, x, 0.075, FAR / 2, paint);
  for (const s of [-1, 1]) k.decal(0.6, 6.6, s < 0 ? ZEBRA[0] - 3 : ZEBRA[1] + 3, 0.075, s < 0 ? -3.6 : -11.4, paint);
  k.decal(4.4, 0.4, -14, 0.075, -3.4, paint);
  k.add(new THREE.CircleGeometry(0.9, 3), -11.4, 0.075, -3.4, paint, { rot: [-Math.PI / 2, 0, 0], cast: false });
  for (let z = -52; z > -160; z -= 9) k.decal(0.22, 4, YBL.x, 0.075, z, paint);
  k.decal(
    ZEBRA[1] - ZEBRA[0],
    14,
    (ZEBRA[0] + ZEBRA[1]) / 2,
    0.1,
    FAR / 2,
    toon(WHITE, { map: T.zebraTexture(6.6, 14), transparent: true }),
  );
  // tar patches and gratings
  for (const [x, z, w, d] of [
    [22, -5, 7, 3],
    [-38, -10, 9, 2.6],
    [52, -11, 6, 3.4],
  ] as const)
    k.decal(w, d, x, 0.07, z, toon(C.ink3));
  for (const [x, z] of [
    [-18, -0.6],
    [30, -14.4],
    [YBL.x + 4.2, -48],
  ] as const)
    k.decal(1.5, 0.8, x, 0.08, z, iron);
  // meltwater frozen again, and the last of the snow where it was piled
  for (const [x, z, w, d, seed] of [
    [-6, 6.2, 5, 1.7, 1],
    [30, 6.8, 6, 1.6, 2],
    [-44, 6.4, 5, 1.8, 3],
    [-20, -1.6, 7, 1.5, 2],
    [36, -13.4, 6, 1.5, 1],
    [-6, -31, 6, 2.6, 3],
    [15, -27, 5, 2.2, 1],
    [-36, -20.5, 5, 1.8, 2],
    [6, -20.4, 4, 1.4, 1],
    [22.4, -40, 4, 2.4, 3],
    [41, -47, 4.4, 2, 2],
  ] as const)
    U.ice(k, x, z, w, d, seed);
  for (const [x, z, n] of [
    [-57, -22, 3],
    [26.5, -46, 2],
    [44, -52, 3],
    [58, -24.8, 3],
    [-37, -58, 3],
    [-26, 8.6, 2],
  ] as const)
    for (let i = 0; i < n; i++)
      k.sphere(0.8 + r() * 0.8, x + (r() - 0.5) * 3, -0.25, z + (r() - 0.5) * 1.2, toon(C.grey4), {
        squash: [1.7, 0.6, 1.1],
      });

  // ----------------------------------------------------------- the edges
  const road = (NEAR + FAR) / 2;
  for (const [a, b] of [
    [-60, ZEBRA[0] - 0.4],
    [ZEBRA[1] + 0.4, 60],
  ] as const)
    k.collide((a + b) / 2, road, b - a, NEAR - FAR - 0.6);
  U.hedge(k, -58, 58, 10, 1.1, 0.8);
  U.railing(k, -58.4, BAY, -58.4, 9.4);
  U.railing(k, 58.4, BAY, 58.4, 9.4);
  U.railing(k, -58.4, FAR - 0.6, -58.4, -40);
  U.railing(k, 58.4, FAR - 0.6, 58.4, HOUSE.z);
  k.collide(-59.4, -20, 1, 62);
  k.collide(59.4, -12, 1, 46);
  // a chain across the side street's pavement, bollards across the path
  for (let x = -38; x <= -20; x += 3) k.cyl(0.16, 0.2, 1.7, x, 0, -57.5, white, 8);
  for (let x = -38; x < -20; x += 3) k.box(2.9, 0.09, 0.09, x + 1.5, 1.25, -57.5, toon(C.red3), { cast: false });
  k.collide(-29, -57.6, 18.4, 0.6);
  U.railing(k, 10.2, -58, 20.4, -58);
  U.railing(k, 24.6, -58, 27, -58);
  for (const x of [21.4, 23.6]) k.cyl(0.18, 0.22, 1.7, x, 0, -58, white, 8);
  k.collide(22.5, -58, 5, 0.6);

  // ======================================================================
  // Our side: the stop toward town, a steel and glass shelter by the kerb
  // ======================================================================
  {
    const x = -20;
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
    U.stopPost(k, -12, 1.0, 1);
    U.bin(k, -14.4, 1.2);
    // the lit poster that came with the shelter
    k.push(-26.4, 0, 1.6);
    k.box(2.7, 4.4, 0.36, 0, 0.3, 0, toon(C.grey1));
    k.box(1.6, 0.3, 0.7, 0, 0, 0, iron);
    for (const s of [-1, 1])
      k.panel(2.3, 3.8, 0, 2.5, s * 0.2, P.unlit(T.posterTexture(), 1.15), { rot: [0, s > 0 ? 0 : Math.PI, 0] });
    k.collide(0, 0, 2.7, 0.8);
    k.pop();
  }
  // everybody's cars, and his
  const parked: readonly (readonly [number, string, boolean])[] = [
    [27, C.grey4, true],
    [35.4, C.green3, false],
    [44.6, C.red3, true],
    [53, C.blue2, false],
    [62, C.grey5, true],
    [79, C.brass1, false],
    [-34.6, C.brass1, false],
    [-43, C.red3, true],
    [-52.6, C.grey2, false],
    [-61, C.blue2, true],
    [-78, C.grey5, false],
  ];
  for (const [x, ink, hatch] of parked) {
    k.push(x, 0, 1.95, r() < 0.3 ? Math.PI : 0);
    U.car(k, ink, { hatch });
    k.pop();
  }
  k.push(17.6, 0, 1.95);
  U.car(k, C.blue1);
  k.pop();
  k.collide(35.8, 1.95, 44, 3.2);
  k.collide(-44.5, 1.95, 28, 3.2);

  // ======================================================================
  // Across the road: the strip of green, the far pavement, the stop from town
  // ======================================================================
  for (const [a, b] of [
    [-20, -1.5],
    [23, 57],
    [-57, -38],
  ] as const)
    U.hedge(k, a, b, FAR - 1.9, 1.5, 0.95);
  for (const [a, b] of [
    [-90, -37],
    [-21, -0.8],
    [22, 90],
  ] as const)
    lay(a, b, FAR - 3.4, FAR - 0.2, 1, grass);
  for (const [a, b] of [
    [-0.8, 9.8],
    [12, 22],
  ] as const)
    lay(a, b, FAR - 3.4, FAR - 0.1, 2, paving);
  U.stopPost(k, 15.4, -17, 2);
  U.bin(k, 18.6, -17);
  // the boulevard's masts, only where nobody walks between them and us
  for (const x of [-96, -66, 66, 96]) U.mast(k, x, FAR - 1.0, 1);

  // ======================================================================
  // The square: open paving, the glass flat, a few benches kept together
  // ======================================================================
  U.glassFlat(k, -15.6, -27.5);
  for (const [x, z, yaw, wood] of [
    [0, -34, 0.35, C.red3],
    [5.4, -36, -0.25, C.wood5],
    [-3.4, -25.2, Math.PI - 0.2, C.wood5],
  ] as const) {
    k.push(x, 0, z, yaw);
    U.bench(k, wood);
    k.pop();
  }
  U.bin(k, 2.8, -36.4);
  U.lamp(k, 25.4, -25, 10, true);
  U.lamp(k, -18.6, -39, 10, true);
  U.lamp(k, 20.8, -50.4, 10, true);
  U.lamp(k, -44, -36, 10, false);
  U.lamp(k, 57, -24.6, 10, true);
  // the plane trees before the store stand in rows, as they were planted
  for (const [i, x] of [-68, -58.5, -49, -41].entries())
    for (const [j, z] of [-21.5, -30].entries()) {
      if (i >= 2 && j === 1) continue;
      k.push(x, 0, z);
      U.bareTree(k, 17 + ((i * 3 + j * 5) % 4), i * 2 + j + 1, i % 2 ? C.grey1 : C.wood2);
      k.pop();
      k.box(2.6, 0.2, 2.6, x, 0, z, concreteDk, { cast: false });
    }

  // the hot-dough kiosk, lit from noon
  {
    const [x, z] = [-53.4, -36.4];
    k.box(6.4, 4.2, 4.2, x, 0.2, z, toon(C.green3));
    k.box(7.4, 0.3, 5.4, x, 4.4, z + 0.3, toon(C.grey2));
    k.box(4.6, 1.9, 0.1, x, 2.0, z + 2.12, glow(C.brass3, 1.0));
    k.box(5.0, 0.16, 1.1, x, 1.86, z + 2.5, toon(C.grey5));
    k.box(0.12, 1.9, 0.14, x, 2.0, z + 2.18, white);
    k.box(1.1, 1.0, 0.12, x + 1.2, 2.0, z + 2.18, toon(C.wood3));
    extra(k, { who: "caretaker", x: x - 1.1, z: z + 1.4, yaw: 0, pose: "stand" });
    board(x, 5.55, z + 2.7, T.card(["LÁNGOS"], C.red4, C.grey6, 4), -0.1);
    k.collide(x, z + 0.3, 6.8, 5.2);
  }

  // ======================================================================
  // The Mecsek department store
  // ======================================================================
  {
    const { x0, x1, z, h } = STORE;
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

  // ======================================================================
  // The khaki block: the shop row on its ground floor, four storeys over it
  // ======================================================================
  {
    const { x0, x1, z, shops, storey, bays } = ROW;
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
            k.box(0.7, 1.1, 0.08, x - 1.5 + i, y + 0.8, z + 0.42, toon([C.blue4, C.red4, C.grey6, C.blue3][i]!));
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

    // the state tobacconist, new last summer: blind brown film and a number
    const smoke = 7.2;
    k.box(3.0, 4.6, 0.14, smoke, 0, z + 0.12, toon(C.wood2));
    k.box(2.6, 4.2, 0.1, smoke, 0.15, z + 0.2, toon(C.wood1));
    k.cyl(0.62, 0.62, 0.08, smoke, 2.4, z + 0.3, white, 16, { rot: [Math.PI / 2, 0, 0] });
    k.cyl(0.5, 0.5, 0.08, smoke, 2.4, z + 0.33, toon(C.wood3), 16, { rot: [Math.PI / 2, 0, 0] });
    board(smoke - 0.6, 8.1, z + 1.5, T.card(["DOHÁNYBOLT"], C.grey6, C.wood2, 2.9));

    k.collide(cx, z - 1.6, w, 4.4);
    k.collide(x1 - 1, z - 10, 2, 20);
    k.collide(x0 + 1, z - 10, 2, 20);
    // what the lit windows lay on the damp paving
    k.decal(9, 5, shop, 0.1, z + 3.6, P.unlit(T.gleamTexture(9, 5, C.wood6, 3), 0.9));
    k.decal(3.4, 6, pub, 0.1, z + 4.4, P.unlit(T.gleamTexture(3.4, 6, C.brass2, 5), 0.9));
    for (const x of [pub - 4.1, pub + 3.7])
      k.decal(3.4, 4, x, 0.1, z + 3.2, P.unlit(T.gleamTexture(3.4, 4, C.brass1, 6), 0.9));
  }

  // ======================================================================
  // The transformer house with the painted bus
  // ======================================================================
  {
    const [x, z, w, h] = [15.1, -53.4, 9.2, 5.2];
    k.box(w, h, 4, x, 0, z - 2.02, concrete);
    k.box(w + 0.5, 0.35, 4.6, x, h, z - 2, concreteDk);
    k.panel(w - 0.2, h, x, h / 2, z + 0.02, flat(T.stencilTexture(w - 0.2, h)));
    k.collide(x, z - 2, w, 4.4);
    // the bins, in front of the pen they belong in
    for (const [i, ink] of [C.green3, C.blue1, C.green3].entries()) {
      k.box(1.3, 1.9, 1.3, 11.4 + i * 1.6, 0, z - 6.2, toon(ink));
      k.box(1.4, 0.2, 1.4, 11.4 + i * 1.6, 1.9, z - 6.2, toon(C.ink4));
    }
  }

  // ======================================================================
  // House No. 12: ground floor and four, a white grid, tiles and chimneys
  // ======================================================================
  {
    const { x0, x1, z, foot, storey, bays } = HOUSE;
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
            k.box(0.8, 1.2, 0.1, bx - 1.4 + i * 0.95, y + 0.65, z + 1.85, toon([C.blue4, C.red4, C.grey6][i % 3]!));
      }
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
  // a bench across from the door, red slats on white concrete ends
  k.push(48.6, 0, -27.4, Math.PI / 2 - 0.3);
  U.bench(k, C.red3);
  k.pop();
  U.bin(k, 50.4, -30.8);

  // ======================================================================
  // The playground at the tower's foot
  // ======================================================================
  {
    const [x, z] = [36, -40];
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
    const [sx, sz] = [40.6, -35.4];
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
      k.add(new THREE.TorusGeometry(1.8, 0.07, 4, 12, Math.PI), 30.6, 0, -45.6, toon(C.brass2), {
        rot: [0, (i / 5) * Math.PI, 0],
      });
    k.add(new THREE.TorusGeometry(1.5, 0.07, 4, 14), 30.6, 0.95, -45.6, toon(C.brass2), { rot: [Math.PI / 2, 0, 0] });
    k.collide(30.6, -45.6, 3.7, 3.7);
    k.push(35, 0, -34.6, Math.PI);
    U.bench(k, C.red3);
    k.pop();
    k.push(28.8, 0, -28);
    U.bareTree(k, 15, 21);
    k.pop();
    k.push(43.6, 0, -44.6);
    U.bareTree(k, 14, 23);
    k.pop();
  }

  // ======================================================================
  // The tower: white slabs, the blind shaft, the red band round the top
  // ======================================================================
  {
    const { x, z, w, d, floors, storey } = TOWER;
    const base = 5;
    const h = floors * storey;
    k.box(w, h, d, x, 0, z - d / 2 - 0.02, toon(C.grey1));
    k.panel(w, h, x, h / 2, z, flat(T.towerTexture(w, floors, storey)));
    k.panel(d, h, x - w / 2 - 0.02, h / 2, z - d / 2, flat(T.farBlockTexture(d, h, C.grey2, C.grey3, 31)), {
      rot: [0, -Math.PI / 2, 0],
    });
    // the balconies' edges, one white, one bare
    for (const s of [-1, 1])
      for (let f = 1; f < floors; f++)
        k.box(w * 0.39, 1.7, 1.1, x + s * w * 0.3, f * storey - 0.1, z + 0.55, (f + s) % 3 ? white : toon(C.wood3));
    // the shaft stands forward of the flats and climbs above them
    k.box(w * 0.18, h + 6, 1.7, x, 0, z - 0.1, concrete);
    for (let f = 1; f < floors + 1; f++) {
      k.box(1.7, 1.6, 0.1, x, f * storey + 1.4, z + 0.76, white);
      k.box(1.4, 1.3, 0.1, x, f * storey + 1.55, z + 0.8, toon(C.blue1));
    }
    k.box(w + 0.8, 2.6, d + 0.8, x, h, z - d / 2, toon(C.red4));
    k.box(w * 0.34, 5, 9, x, h + 2.6, z - 9, concreteDk);
    k.box(0.3, 8, 0.3, x - 2.5, h + 7.6, z - 9, iron);
    // the ground floor: glazed, let to a chemist and a hairdresser; the way in
    k.box(w + 0.2, base - 0.4, 0.2, x, 0, z + 0.1, toon(C.ink3));
    k.panel(w - 1, base - 1.2, x, base / 2 - 0.2, z + 0.24, P.unlit(T.displayTexture(w - 1, base - 1.2, 9), 0.9));
    k.box(7, 0.4, 3.4, x, base - 0.7, z + 2.2, concrete);
    for (const s of [-1, 1]) k.box(0.4, base - 0.7, 0.4, x + s * 3, 0, z + 3.5, concreteDk);
    k.box(3.4, 3.9, 0.2, x, 0, z + 0.86, toon(C.wood2));
    k.box(2.8, 3.4, 0.14, x, 0.2, z + 0.94, glow(C.brass1, 0.9));
    k.box(0.14, 3.4, 0.18, x, 0.2, z + 1.0, toon(C.wood2));
    k.collide(x, z - 1, w, 3.2);
    for (const s of [-1, 1]) k.collide(x + s * 3, z + 3.5, 0.6, 0.6);
  }

  // ======================================================================
  // The estate further off: along the side street, down the path, all round
  // ======================================================================
  {
    const pastel = [C.green5, C.wood7, C.dusk1, C.grey4, C.skin0];
    /** A house seen from the front and one or both ends. */
    const block = (
      x0: number,
      x1: number,
      z: number,
      d: number,
      h: number,
      wall: string,
      seed: number,
      tiled: boolean,
    ) => {
      const w = x1 - x0;
      const x = (x0 + x1) / 2;
      const trim = wall === C.grey4 ? C.grey3 : C.grey6;
      k.box(w, h, d, x, 0, z - d / 2 - 0.05, toon(wall));
      k.panel(w, h, x, h / 2, z, flat(T.farBlockTexture(w, h, wall, trim, seed)));
      if (Math.abs(x) < 70)
        for (const s of [-1, 1])
          k.panel(
            d,
            h,
            x + (s * w) / 2 + s * 0.03,
            h / 2,
            z - d / 2,
            flat(T.farBlockTexture(d, h, wall, trim, seed + 1)),
            {
              rot: [0, (s * Math.PI) / 2, 0],
            },
          );
      if (tiled) {
        const deep = d > w;
        k.taper(
          w + 1.4,
          5,
          d + 1.4,
          deep ? [0.6, d + 1.4] : [w + 1.4, 0.6],
          x,
          h,
          z - d / 2,
          flat(T.tileRoofTexture()),
          {
            worldUV: [4, 4],
          },
        );
      } else k.box(w + 0.8, 0.7, d + 0.8, x, h, z - d / 2, toon(C.grey2));
    };
    // Ybl Miklós utca, west side: end on to the street, green between them
    block(-58, -39, -84, 22, 22, pastel[2]!, 41, true);
    block(-62, -39, -122, 22, 22, pastel[4]!, 42, true);
    // behind the row, down the path
    block(4, 18, -84, 34, 22, pastel[4]!, 43, true);
    block(2, 18, -132, 26, 22, pastel[2]!, 44, true);
    block(27, 52, -118, 16, 22, pastel[0]!, 45, true);
    // either way along the boulevard
    block(-140, -94, -42, 20, 27, C.grey4, 46, false);
    block(-196, -150, -48, 20, 27, C.grey5, 47, false);
    block(92, 134, -36, 20, 22, pastel[1]!, 48, true);
    block(144, 190, -42, 20, 27, C.grey4, 49, false);
    block(96, 118, -90, 24, 27, C.grey4, 50, false);
    // the far rows
    for (const [x0, x1, z, h, ink] of [
      [-190, -140, -120, 27, C.grey4],
      [-128, -84, -128, 22, pastel[1]!],
      [-36, -22, -168, 22, pastel[4]!],
      [64, 90, -126, 27, C.grey4],
      [102, 150, -140, 22, pastel[3]!],
      [160, 200, -118, 27, C.grey4],
    ] as const)
      block(x0, x1, z, 14, h, ink, Math.abs(Math.round(x0)) + 3, h < 25);
    // trees along the side street and the path, smaller with every step
    for (const [x, z, h] of [
      [-36, -66, 15],
      [-36, -108, 17],
      [-22.4, -78, 14],
      [-36, -146, 16],
      [-22.4, -118, 15],
      [19, -74, 14],
      [26.4, -100, 16],
      [19, -124, 15],
      [-90, -30, 18],
      [88, -26, 17],
      [72, -24, 15],
      [104, -24, 18],
    ] as const) {
      k.push(x, 0, z);
      U.bareTree(k, h, Math.abs(Math.round(x * 3 + z)));
      k.pop();
    }
    for (const [x, z, ink] of [
      [YBL.x - 3.4, -66, C.grey4],
      [YBL.x - 3.4, -76, C.red3],
      [YBL.x - 3.4, -95, C.blue2],
      [YBL.x - 3.4, -118, C.grey2],
      [YBL.x + 3.4, -88, C.green3],
      [YBL.x + 3.4, -106, C.grey5],
      [YBL.x + 3.4, -134, C.red3],
    ] as const) {
      k.push(x, 0, z, Math.PI / 2);
      U.car(k, ink, { hatch: z % 4 === 0 });
      k.pop();
    }
    for (const z of [-72, -104, -140]) U.lamp(k, YBL.x + 6.6, z, 11, true);
    for (const z of [-86, -116]) U.lamp(k, 25.6, z, 9, true);
    // people so far off that they are only people
    extra(k, { who: "townman", x: -21.6, z: -70, yaw: 0.2, pose: "stand" });
    extra(k, { who: "townwoman", x: 22, z: -78, yaw: 2.9, pose: "stand" });
    extra(k, { who: "youth", x: -35.4, z: -100, yaw: 1, pose: "stand" });
  }
  // the park at our back, which only the arrival sees
  for (const [x, z, h, seed] of [
    [-44, 40, 19, 61],
    [-31, 47, 20, 62],
    [34, 42, 19, 63],
    [47, 48, 21, 64],
  ] as const) {
    k.push(x, 0, z);
    U.bareTree(k, h, seed);
    k.pop();
  }
  lay(-3, 1.4, 10.6, 80, 1, tar);
  // its near edge, low enough to look over: benches, a gravel way, old snow
  lay(-60, 60, 15.4, 17.6, 1, paving);
  for (const [x, yaw, wood] of [
    [-9.5, 0.12, C.red3],
    [15.6, -0.1, C.wood5],
    [-37, 0.05, C.wood5],
    [41, 0.1, C.red3],
  ] as const) {
    k.push(x, 0, 14.2, yaw);
    U.bench(k, wood);
    k.pop();
  }
  for (const [x, z, a] of [
    [5.4, 13.4, 0.8],
    [6.6, 12.7, 0.5],
    [9.0, 13.0, 0.35],
    [-19, 13.4, 0.8],
    [-17.6, 12.8, 0.45],
    [24, 12.8, 0.9],
    [25.8, 13.3, 0.4],
    [-30, 12.6, 0.7],
    [33, 13.4, 0.8],
    [-48, 13.4, 0.9],
    [51, 13, 0.7],
  ] as const)
    k.sphere(a, x, -a * 0.2, z, white, { squash: [1.9, 0.5, 1] });
  U.ice(k, -4.4, 16.6, 4.6, 1.5, 2);
  U.ice(k, 20, 16.4, 5, 1.6, 1);

  // people who only sit and wait
  extra(k, { who: "oldman", x: 48.7, z: -27.4, yaw: Math.PI / 2 - 0.3, y: -0.22, head: -0.3, pose: "sit" });
  extra(k, { who: "townwoman", x: -14.9, z: 4.2, yaw: 0.5, pose: "stand" });
  k.collide(-14.9, 4.2, 0.8, 0.8);
  extra(k, { who: "cabbie", x: -4.6, z: -41.6, yaw: 0.6, pose: "stand" });
  k.collide(-4.6, -41.6, 0.8, 0.8);
  extra(k, { who: "townman", x: -50.6, z: -32.4, yaw: Math.PI - 0.5, pose: "stand" });
  k.collide(-50.6, -32.4, 0.8, 0.8);

  k.panel(T.SKY.w, T.SKY.h, 0, T.SKY.base + T.SKY.h / 2, -185, P.unlit(T.skyTexture(), 1.12));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("pub", -1.0, 3.0, ROW.z + 0.5, { reach: 3.6 });
  k.spot("shop", -11.6, 3.0, ROW.z + 0.6, { reach: 3.6 });
  k.spot("stop", -12, 3.4, 1.1, { reach: 3.4 });
  k.spot("woman", -14.9, 0, 4.2, { face: 0.5, reach: 2.8 });
  k.spot("poststop", 15.4, 3.4, -17, { reach: 3.4 });
  k.spot("oldman", 48.8, 2.4, -27.4, { reach: 3.4 });
  k.spot("bus_art", 15.1, 3.2, -53, { reach: 3.8 });
  k.spot("playground", 36, 3.2, -39.6, { reach: 4 });
  k.spot("bells", DOOR + 3.0, 3.0, HOUSE.z + 0.3, { reach: 3 });
  k.spot("tower", TOWER.x, 4.4, TOWER.z + 1, { reach: 5.4 });
  k.spot("car", 16.4, 2.4, 2.4, { reach: 4 });

  // ======================================================================
  // Light: a low February sun from the south-west over the seven-storey houses
  // behind us, and the lamps that are on already
  // ======================================================================
  {
    const aim = v(0, 6, -34);
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(SUN, 190),
      target: aim,
      color: "#ffd2a0",
      intensity: 3.8,
      distance: 0,
      decay: 0,
      angle: 0.56,
      shadow: true,
      shadowMap: 2048,
      shadowFar: 380,
    });
    const lamplight = (x: number, y: number, z: number, intensity: number, distance: number, color = "#ffb765") =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.4 });
    lamplight(-1.0, 4.4, ROW.z + 2.4, 24, 15);
    lamplight(-13, 3.4, ROW.z + 2.6, 20, 13);
    lamplight(DOOR, 4.2, HOUSE.z + 2, 14, 11);
    lamplight(-53.4, 3.4, -32, 18, 12);
    lamplight(-24, 3.6, 4.4, 14, 13, "#c4dcff");
    lamplight(TOWER.x, 3.6, TOWER.z + 4, 14, 12);
    lamplight(18.6, 7, -49.4, 16, 12);
  }

  const group = k.build();

  // ----------------------------------------------------------------------
  // Alive: the bus that stops across the road, cars, walkers, pigeons
  // ----------------------------------------------------------------------
  const ikarus = U.bus();
  ikarus.rotation.y = Math.PI;
  group.add(ikarus);
  const traffic = [
    { car: U.movingCar(C.brass2, { hatch: true }), x: -50, line: ZEBRA[0] - 6 },
    { car: U.movingCar(C.grey5), x: -120, line: ZEBRA[0] - 15 },
  ];
  // one that only ever goes up and down the side street
  const far = U.movingCar(C.red3, { hatch: true });
  far.rotation.y = Math.PI / 2;
  group.add(far, ...traffic.map((t) => t.car));
  // the five long houses on the south side: they shade the road and half the
  // square, and let the sun through between them
  group.add(
    P.unseen((u) => {
      const m = toon(C.ink1);
      for (const [a, b] of [
        [-190, -146],
        [-118, -92],
        [-66, -44],
        [-18, 10],
        [40, 66],
        [96, 124],
      ] as const)
        u.box(b - a, 36, 30, (a + b) / 2, 0, 62, m);
    }),
  );

  /** The detective is on the crossing, or about to be. */
  const onFoot = () => {
    const { x, z } = rig.target;
    return x > ZEBRA[0] - 1.2 && x < ZEBRA[1] + 1.2 && z < NEAR + 0.9 && z > FAR - 0.9;
  };
  // the bus: comes from town, stands at its stop beyond the crossing, leaves west
  const BUS = { from: 150, stop: 31.5, gone: -150, z: FAR + 3.1 };
  let bx = 90;
  let wait = 0;
  let stopped = false;
  /** A bus at its stop would stand between us and whoever is behind it: then it drives on. */
  const inBusShadow = () => {
    const { x, z } = rig.target;
    return z < FAR && x > 0 && x < 60;
  };

  const atKerbside = () => rig.target.z < FAR && rig.target.z > SQUARE - 9;

  /**
   * A woman with nowhere to hurry to, over the crossing and back. She keeps her
   * own clock, which stops at the kerb while anything is coming.
   */
  const ped = P.walker("cleaner", [6.2, 7.6], [6.2, -21.6], { speed: 1.9, rest: 6, recolor: [[C.blue2, C.wood4]] });
  let pedClock = 1;
  const pedAcross = () => ped.object.position.z < NEAR + 0.2 && ped.object.position.z > FAR - 0.2;
  const crossing = () => onFoot() || pedAcross();
  const comeOn = (dt: number) => {
    const clear = (bx > 60 || bx < -26) && traffic.every((t) => t.x > 14 || t.x < -48);
    const z = ped.object.position.z;
    const atKerb = (z >= NEAR + 0.2 && z < NEAR + 1.2) || (z <= FAR - 0.2 && z > FAR - 1.2);
    if (clear || !atKerb) pedClock += dt;
    ped.update(pedClock);
  };

  const movers: P.Mover[] = [
    // across the square on the long diagonal, and along the shops
    P.walker("townwoman", [-34, -22], [8, -40], { speed: 2.0, rest: 5, recolor: [[C.red2, C.blue3]] }),
    P.walker("youth", [56, -21], [-18, -20.6], { speed: 3.0, offset: 8 }),
    P.walker("townman", [22.4, -56], [21.6, -20], { speed: 1.7, offset: 12, rest: 6 }),
    P.walker("youth", [22.6, -150], [22.2, -64], { speed: 2.4, offset: 20, recolor: [[C.green3, C.red3]] }),
    P.walker("townman", [-36, -140], [-36, -60], { speed: 1.9, offset: 4 }),
    P.walker("townwoman", [-54, 7.4], [50, 7.8], { speed: 2.1, offset: 30, rest: 8 }),
  ];
  for (const [px, pz, seed] of [
    [3, -30, 11],
    [4.4, -29, 12],
    [1.6, -28.4, 13],
    [5.6, -31, 14],
    [-46, -33, 15],
    [-47.4, -32, 16],
  ] as const)
    movers.push(P.pigeonMover(px, pz, seed));
  // stoves, and the breath of those who stand about
  movers.push(
    P.plume(57, 36, -41.5, { height: 14, lean: 0.9, seed: 3, ink: C.grey5 }),
    P.plume(71, 36, -41.5, { height: 16, lean: 0.9, seed: 8, ink: C.grey5 }),
    P.plume(-50, 27, -94, { height: 12, lean: 0.9, seed: 9, ink: C.grey5 }),
    P.plume(-14.8, 2.75, 4.5, { height: 0.9, lean: 0.5, count: 5, seed: 5, ink: C.blue5, size: 2, opacity: 0.35 }),
    P.plume(-4.4, 2.9, -41.3, { height: 1.1, lean: 0.5, count: 7, seed: 6, ink: C.blue5, size: 2, opacity: 0.4 }),
    P.plume(-52, 5, -36, { height: 5, lean: 0.7, count: 14, seed: 7, ink: C.blue5, size: 2, opacity: 0.35 }),
  );
  movers.push(U.litter(-60, 60, -42, -18, 46), U.litter(-60, 60, -14, 9, 24));
  group.add(ped.object, ...movers.map((m) => m.object));

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 10.4, z: 5.6, yaw: -Math.PI * 0.8 },
      car: { x: 10.4, z: 5.0, yaw: -Math.PI * 0.8 },
      pub: { x: -1.0, z: -41.2, yaw: 0 },
      stop: { x: -10, z: 4.6, yaw: Math.PI },
    },
    camera: OUTDOORS,
    cameraBounds: { minX: -44, maxX: 44, minZ: -64, maxZ: -8 },
    views: { arrival: { pos: v(-2, 30, 64), target: v(1, 32.5, -60), fov: 56 } },
    ambience: "uranvaros",
    fill: { sky: "#8f97bc", ground: "#5c4852", intensity: 2.5 },
    dust: [],
    animate: (t, dt) => {
      for (const m of movers) m.update(t);
      comeOn(dt);
      const shy = inBusShadow();
      if (shy && stopped) wait = 0;
      if (wait > 0) wait -= dt;
      else {
        // ease down into the stop, and hold short of anyone on the crossing
        const nose = bx - U.BUS_HALF;
        const held = crossing() && nose > ZEBRA[1] + 0.8 && nose < ZEBRA[1] + 7;
        const toStop = !stopped && !shy && bx >= BUS.stop ? bx - BUS.stop : Number.POSITIVE_INFINITY;
        const speed = Math.min(15, 1 + toStop * 0.8);
        // nor does it come at all while he stands at the kerb it would hide
        const later = atKerbside() && bx > 78;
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
      for (const c of traffic) {
        const atLine = c.x > c.line - 4 && c.x < c.line;
        if (!(atLine && crossing())) c.x += 17 * dt;
        if (c.x > 130) c.x = -130;
        c.car.position.set(c.x, 0, NEAR - 3.4);
      }
      // the far one, up the street and back again
      const s = (t * 9) % 230;
      far.position.set(YBL.x + 1.2, 0, -66 - (s < 115 ? s : 230 - s) * 0.85);
    },
  };
};
