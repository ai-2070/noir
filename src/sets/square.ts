/**
 * ch09 / ch10 — Jókai tér in February 2014 and the yard behind the shop. A
 * small, closed square: on the map some 25 metres from the bookshop's front to
 * the Elephant House, 32 along the shop's side. Its houses stand round the
 * player on three sides:
 *
 *            Ferencesek utcája 1, the shop | mouth of   \  No. 2, white, with
 *   the yard behind its wall and gate      | Ferencesek  \  the coffered gate
 *   Jókai utca                             | utcája        way to Széchenyi tér
 *   cars, chain       bench, terrace, fountain, linden   /  the Elephant House
 *                                channel, basin, steps  /   and its terrace
 *
 * The camera looks west-north-west; the Elephant House, which in truth faces
 * the shop, is swung a quarter turn so that it closes the square at the right.
 * The yard, gate, pension and café are invented; the rest follows
 * docs/reference/pecs.md, "Jókai tér: the small square".
 *
 * Variant: any name containing "night" is the night dressing for ch10.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { OUTDOORS } from "./outdoors";
import { pigeonMover, plume, unseen, walker, type Mover } from "./pecs-centre-parts";
import * as P from "./props";
import { flankTexture, frontTexture, house, tilesTexture, type Front } from "./square-fronts";
import * as S from "./square-parts";
import * as T from "./square-textures";

const WHITE = "#ffffff";

/** The line of the house fronts at the back, and the shop's house along it. */
const LINE = -13;
const SHOP = { x0: -13.5, x1: 13, h: 10.1, depth: 12 } as const;
const DOOR_X = 7.9;
const WINDOW_X = 10.75;
/** The yard behind the wall: its back line. */
const YARD = { x0: -23.5, x1: -13.5, back: -24 } as const;
const GATE_X = -18.6;
const BACK_DOOR_X = -15.7;
const PENSION_X = -21.4;
/** Ferencesek utcája between its two rows. */
const STREET = { x0: 13, x1: 18.6 } as const;
/** No. 2: its corner on the street, how it slants, its length. */
const NO2 = { x: 18.6, z: -13.6, yaw: -0.5, w: 11.6, h: 9.2, depth: 9 } as const;
/** The Elephant House: its corner on the passage, and which way its front looks. */
const ELEPHANT = { x: 29.9, z: -4.2, yaw: -1.12, w: 25, h: 10 } as const;
/** Up to here one can walk; the basin, steps, chains and parked cars close the rest. */
const NEAR = 7.6;
/** The chain before Jókai utca and the parked cars runs in a little toward us. */
const chainX = (z: number) => -23.8 + (z - LINE) * 0.15;

const SUN = new THREE.Vector3(-0.55, 0.55, 0.62).normalize();

/** A point in front of a slanting house: `along` its front from the corner, `out` from the wall. */
function before(h: { x: number; z: number; yaw: number }, along: number, out: number) {
  const [c, s] = [Math.cos(h.yaw), Math.sin(h.yaw)];
  return { x: h.x + along * c + out * s, z: h.z - along * s + out * c };
}

const NO1: Front = {
  w: SHOP.x1 - SHOP.x0,
  h: SHOP.h,
  // room for the name between the shutters and the string course
  ground: 5.5,
  tone: "cream",
  bays: 8,
  dress: "hood",
  aprons: true,
  rustic: true,
  joinery: C.grey5,
  dark: true,
  seed: 5,
  openings: [
    { x: 14, w: 1.8, h: 3.5, kind: "roller" },
    { x: 17.4, w: 1.5, h: 3.8, kind: "window" },
  ],
};

const shops = (w: number, a: string, b: string): Front["openings"] => [
  { x: w * 0.2, w: 2.6, kind: "shop", frame: a },
  { x: w * 0.5, w: 1.6, kind: "door", frame: C.wood3 },
  { x: w * 0.8, w: 2.6, kind: "shop", frame: b },
];

export const buildSquare: SetBuilder = (variant) => {
  const night = variant.includes("night");
  const k = new Kit();
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  const cutout = (map: THREE.Texture) => {
    const m = flat(map);
    m.alphaTest = 0.5;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -8;
    return m;
  };
  /** A lettered board flat on a wall; `s` scales its texels, so that it reads from across the square. */
  const board = (map: THREE.Texture, x: number, y: number, z: number, s = 1, lit = true) => {
    const img = map.image as HTMLCanvasElement;
    k.panel((img.width / 16) * s, (img.height / 16) * s, x, y, z, flat(map, lit));
  };
  const pot = (x: number, z: number, seed: number, scale = 1.2, y = 0) => {
    k.push(x, y, z);
    S.pot(k, seed, scale, true);
    k.pop();
    if (y === 0) k.collide(x, z, scale * 0.7, scale * 0.7);
  };
  const stone = toon(C.grey5);
  const pale = toon(C.grey6);
  const iron = toon(C.ink3);
  const post = (x: number, z: number) => k.cyl(0.13, 0.17, 0.95, x, 0, z, iron, 8);

  // ======================================================================
  // Ground: it runs on to the skyline on every side, in pieces that meet
  // ======================================================================
  {
    const street = flat(T.streetTexture());
    const [x0, x1, z0, z1] = [-32, 60, LINE - 1.5, 30];
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, flat(T.limestoneTexture()), { worldUV: [20, 20] });
    k.decal(290, 130, 0, 0, z0 - 65, street, { worldUV: [16, 16] });
    k.decal(290, 115, 0, 0, z1 + 57.5, street, { worldUV: [16, 16] });
    k.decal(113, z1 - z0, x0 - 56.5, 0, (z0 + z1) / 2, street, { worldUV: [16, 16] });
    k.decal(85, z1 - z0, x1 + 42.5, 0, (z0 + z1) / 2, street, { worldUV: [16, 16] });
    k.decal(
      YARD.x1 - YARD.x0,
      LINE - YARD.back,
      (YARD.x0 + YARD.x1) / 2,
      0.02,
      (LINE + YARD.back) / 2,
      flat(T.yardTexture()),
      {
        worldUV: [4, 4],
      },
    );
  }
  // pale pavements either side of the streets, a drain down the middle
  for (const [a, b, z0, z1] of [
    [STREET.x0, STREET.x1, LINE - 1.5, -58],
    [-31, YARD.x0, LINE, -56],
  ] as const) {
    for (const x of [a + 0.5, b - 0.5]) {
      k.decal(1, z0 - z1, x, 0.012, (z0 + z1) / 2, S.laid(C.grey4, 1));
      k.box(0.16, 0.07, z0 - z1, x + (x < (a + b) / 2 ? 0.55 : -0.55), 0, (z0 + z1) / 2, stone);
    }
    k.decal(0.4, z0 - z1, (a + b) / 2, 0.012, (z0 + z1) / 2, S.laid(C.grey4, 1));
    k.decal(0.12, z0 - z1, (a + b) / 2, 0.02, (z0 + z1) / 2, S.laid(C.grey1, 2));
  }
  // the ten metres of tram rail left lying at the street's mouth
  for (const x of [15, 16.4])
    for (const [w, dx, c] of [
      [0.13, 0, C.blue3],
      [0.07, 0.11, C.ink4],
    ] as const)
      k.decal(w, 9, x + dx, 0.03, -14, S.laid(c, 3));
  // manholes, dark in the paving, as in every photograph
  for (const [x, z] of [
    [-9.4, -3],
    [6.4, 1.6],
    [13, -8.6],
    [-20.8, -9.4],
  ] as const) {
    k.add(new THREE.CircleGeometry(0.5, 12), x, 0.02, z, S.laid(C.ink5, 2), { rot: [-Math.PI / 2, 0, 0], cast: false });
    for (let i = 0; i < 3; i++) k.decal(0.6, 0.08, x, 0.03, z - 0.2 + i * 0.2, S.laid(C.grey2, 3));
  }

  // ======================================================================
  // Ferencesek utcája 1: the shop at the corner, the café, two shut fronts
  // ======================================================================
  house(
    k,
    NO1,
    {
      x: (SHOP.x0 + SHOP.x1) / 2,
      z: LINE,
      depth: SHOP.depth,
      hip: 4.4,
      chimneys: 3,
      relief: true,
      flank: "chalk",
    },
    night,
  );
  {
    // its other front, on the street
    k.push(SHOP.x1, 0, LINE - SHOP.depth / 2, Math.PI / 2);
    const side: Front = {
      ...NO1,
      w: SHOP.depth,
      bays: 4,
      seed: 6,
      openings: [
        { x: 1.9, w: 1.5, kind: "window" },
        { x: 5.4, w: 2.5, kind: "shop", frame: C.green2 },
        { x: 9.4, w: 2.5, kind: "shop", frame: C.red2 },
      ],
    };
    k.panel(SHOP.depth, SHOP.h, 0, SHOP.h / 2, 0.04, flat(frontTexture(side, night)));
    k.pop();
    const z = LINE + 0.04;
    const wood = toon(C.wood2);
    // the shop's door and window are the ones of the room inside, shutters run up into their boxes
    k.box(2.65, 4.05, 0.08, DOOR_X, 0, z, toon(C.grey4));
    k.box(3, 3.2, 0.08, WINDOW_X, 0.8, z, toon(C.grey4));
    k.panel(2.15, 3.5, DOOR_X, 1.83, z + 0.09, flat(T.shopDoorTexture(), true));
    k.panel(2.55, 2.65, WINDOW_X, 2.3, z + 0.09, flat(T.shopWindowTexture(night), true));
    for (const s of [-1, 1]) {
      k.box(0.18, 3.6, 0.22, DOOR_X + s * 1.15, 0, z + 0.07, wood);
      k.box(0.14, 2.75, 0.22, WINDOW_X + s * 1.34, 0.92, z + 0.07, wood);
    }
    for (const [x, w] of [
      [DOOR_X, 2.65],
      [WINDOW_X, 2.95],
    ] as const)
      k.box(w, 0.34, 0.3, x, 3.6, z + 0.1, toon(C.grey1));
    k.box(2.9, 0.13, 0.4, WINDOW_X, 0.82, z + 0.12, stone);
    k.box(2.5, 0.13, 0.65, DOOR_X, 0, z + 0.3, stone);
    // the name in dark letters straight on the wall
    board(T.fasciaTexture("ANTIKVÁRIUM", C.wood1, C.grey6, C.grey6), 8.5, 4.68, z + 0.03, 2, false);
    pot(5.9, LINE + 0.75, 31, 1.1);

    // the café: a door, two wide windows, a green board over them
    const green = toon(C.green2);
    k.box(9.2, 3.9, 0.1, -8.4, 0, z, toon(C.green1));
    k.box(1.6, 3.4, 0.08, -12, 0.08, z + 0.06, green);
    k.box(1.1, 2, 0.04, -12, 1.15, z + 0.11, toon(night ? C.ink2 : C.wood4));
    k.box(0.08, 0.36, 0.08, -11.45, 1.35, z + 0.15, toon(C.brass3));
    for (const x of [-9.3, -5.7]) {
      k.panel(3.2, 2.7, x, 2.15, z + 0.09, flat(T.cafeWindowTexture(night), !night));
      k.box(3.4, 0.1, 0.22, x, 0.75, z + 0.1, green);
    }
    k.box(9.4, 0.36, 0.45, -8.4, 3.75, z + 0.2, toon(C.green3));
    board(T.fasciaTexture("KÁVÉZÓ", C.grey6, C.green2), -7.6, 4.72, z + 0.1, 1.4);
    for (const x of [2.2, -13]) {
      k.push(x, 3.5, z, 0, 1.4);
      S.wallLantern(k, false);
      k.pop();
    }
    for (const x of [SHOP.x0 + 0.3, SHOP.x1 - 0.25]) k.box(0.15, SHOP.h - 0.6, 0.15, x, 0, z + 0.06, toon(C.grey2));
  }

  // ======================================================================
  // Ferencesek utcája 2, white, slanting across the corner of the square
  // ======================================================================
  {
    const at = before(NO2, NO2.w / 2, 0);
    house(
      k,
      {
        w: NO2.w,
        h: NO2.h,
        tone: "chalk",
        bays: 4,
        dress: "plain",
        joinery: C.wood3,
        pane: [1.4, 2.2],
        dark: true,
        seed: 9,
        openings: [
          { x: 1.7, w: 2.2, kind: "shop", frame: C.wood2 },
          { x: 4.6, w: 1.9, kind: "shop", frame: C.wood3 },
          { x: 8.2, w: 3.4, h: 4.3, kind: "gate" },
        ],
      },
      { ...at, yaw: NO2.yaw, depth: NO2.depth, roof: "old", chimneys: 2, relief: true },
      night,
      () => {
        const x0 = -NO2.w / 2;
        // canvas over the two western shops: striped, and plum
        for (const [x, w, a, b] of [
          [1.7, 2.5, C.grey6, C.red3],
          [4.6, 2.1, C.dusk0, C.dusk0],
        ] as const) {
          const n = Math.round(w / 0.32);
          for (let i = 0; i < n; i++)
            k.box(0.33, 0.07, 1.2, x0 + x - w / 2 + (i + 0.5) * (w / n), 4, 0.58, toon(i % 2 ? a : b), {
              rot: [0.42, 0, 0],
            });
          k.box(w, 0.26, 0.05, x0 + x, 3.53, 1.12, toon(b));
        }
        // lanterns on scrolled brackets
        for (const x of [3.2, 10.4]) {
          k.push(x0 + x, 4.15, 0.06, 0, 1.4);
          // at night a single one burns on the whole square
          S.wallLantern(k, night && x < 5);
          k.pop();
        }
        // the red hydrant everybody's photograph has in it
        k.cyl(0.19, 0.22, 0.85, x0 + 10.4, 0, 0.7, toon(C.red4), 8);
        k.sphere(0.2, x0 + 10.4, 0.93, 0.7, toon(C.red4));
        k.box(0.56, 0.15, 0.15, x0 + 10.4, 0.55, 0.7, toon(C.red3));
        k.collide(x0 + 10.4, 0.7, 0.5, 0.5);
      },
    );
    // its body, behind the thin chain of blockers along the front
    const body = before(NO2, 6, -5);
    k.collide(body.x, body.z, 11, 7);
    // the white house after it, along the passage
    const next = before(NO2, NO2.w, -NO2.depth - 6);
    house(
      k,
      { w: 12, h: 9, tone: "chalk", bays: 4, dress: "hood", seed: 12, openings: shops(12, C.red2, C.wood2) },
      { ...next, yaw: NO2.yaw + Math.PI / 2, depth: 8, chimneys: 1, open: true },
      night,
    );
  }

  // ======================================================================
  // Ferencesek utcája running off, the Franciscans' tower over the bend
  // ======================================================================
  {
    const row = (f: Front, side: -1 | 1, z0: number, rise: number, roof: "red" | "brown" | "old", depth = 9) =>
      house(
        k,
        f,
        {
          x: side < 0 ? STREET.x0 : STREET.x1,
          z: z0 - f.w / 2,
          yaw: (-side * Math.PI) / 2,
          depth,
          rise,
          roof,
          chimneys: 1,
          per: z0 < -34 ? 8 : 16,
        },
        night,
      );
    // No. 3, a single storey, as it was in 1968 and is still
    row(
      { w: 9, h: 5.5, ground: 4.7, floors: 0, tone: "ochre", bays: 1, seed: 21, openings: shops(9, C.green2, C.wood2) },
      -1,
      LINE - SHOP.depth,
      3.8,
      "brown",
    );
    row(
      { w: 13, h: 9.6, tone: "yellow", bays: 4, dress: "hood", seed: 22, openings: shops(13, C.wood2, C.red2) },
      -1,
      -34,
      4.4,
      "red",
    );
    // the low mint-green house, then rose
    row(
      {
        w: 10.5,
        h: 8,
        ground: 4.5,
        tone: "mint",
        bays: 4,
        dress: "hood",
        pane: [1.2, 1.8],
        seed: 14,
        openings: shops(10.5, C.grey4, C.red3),
      },
      1,
      -14.4,
      2.8,
      "red",
      // no deeper, or its roof comes out through No. 2
      4.5,
    );
    row(
      { w: 22, h: 9.6, tone: "rose", bays: 7, dress: "hood", seed: 25, openings: shops(22, C.wood2, C.green2) },
      1,
      -24.9,
      4.4,
      "brown",
    );
    // where the street bends a house stands across it
    house(
      k,
      { w: 18, h: 9.2, tone: "chalk", bays: 6, dress: "hood", seed: 27, openings: shops(18, C.wood2, C.wood3) },
      { x: 18.5, z: -54, yaw: -0.4, depth: 9, chimneys: 1, per: 8, open: true },
      night,
    );
    // the Franciscan church: one tower, its baroque cap of 1807 in green copper
    const [x, z] = [13.6, -68];
    k.box(4.6, 18, 4.6, x, 0, z, flat(flankTexture(night ? "ochre" : "yellow", 3)), { worldUV: [8, 8] });
    for (const y of [12, 17.8]) k.box(5.1, 0.4, 5.1, x, y, z, pale);
    k.box(1.4, 3, 0.15, x, 13.6, z + 2.3, toon(C.ink4));
    k.cyl(1.8, 3.2, 1.5, x, 18.2, z, toon(C.green4), 8);
    k.sphere(1.7, x, 20.4, z, toon(C.green4), { squash: [1, 0.9, 1] });
    k.cyl(0.65, 0.75, 1.3, x, 21.6, z, toon(C.green3), 8);
    k.cyl(0.04, 0.8, 2.2, x, 22.9, z, toon(C.green4), 8);

    // hanging signs and planters, smaller and smaller down the street
    for (const [px, pz, c] of [
      [STREET.x0 + 0.8, -29, C.red3],
      [STREET.x1 - 0.8, -22.4, C.blue1],
      [STREET.x1 - 0.8, -33, C.green2],
      [STREET.x0 + 0.8, -39, C.brass1],
    ] as const) {
      k.box(1.3, 0.07, 0.07, px, 4.7, pz, iron, { cast: false });
      k.box(0.85, 1, 0.1, px, 3.65, pz, toon(c));
      k.box(0.6, 0.16, 0.02, px, 4.15, pz + 0.07, pale, { cast: false });
    }
    for (const [px, pz, s] of [
      [STREET.x1 - 1.1, -18.6, 61],
      [STREET.x0 + 1.1, -26.4, 63],
      [STREET.x1 - 1.1, -31, 64],
    ] as const)
      pot(px, pz, s, 1.2);
    // posts with a chain: further than this one need not go
    for (let i = 0; i < 5; i++) post(STREET.x0 + 0.6 + i * 1.1, -24);
    k.box(STREET.x1 - STREET.x0, 0.06, 0.06, (STREET.x0 + STREET.x1) / 2, 0.68, -24, iron);
    k.collide((STREET.x0 + STREET.x1) / 2, -24, STREET.x1 - STREET.x0, 0.6);
  }

  // ======================================================================
  // The way to Széchenyi tér: a yellow palace across it, the town hall's clock
  // ======================================================================
  {
    house(
      k,
      {
        w: 22,
        h: 13.4,
        tone: "yellow",
        ground: 5.2,
        floors: 2,
        bays: 8,
        dress: "hood",
        pane: [1.2, 1.9],
        seed: 31,
        openings: [2.4, 6, 9.6, 13.2, 16.8, 20].map((x) => ({ x, w: 1.8, h: 4, kind: "arch" as const })),
      },
      { x: 53, z: -41, yaw: -0.45, depth: 9, rise: 3.4, chimneys: 3, per: 8, open: true },
      night,
    );
    const [x, z] = [48.5, -53];
    const gold = toon(C.brass3);
    k.box(4.2, 22, 4.2, x, 0, z, flat(flankTexture(night ? "ochre" : "yellow", 4)), { worldUV: [8, 8] });
    for (const y of [16.4, 21.7]) k.box(4.8, 0.45, 4.8, x, y, z, pale);
    for (const s of [-1, 1]) k.box(0.5, 5.4, 0.25, x + s * 1.85, 16.4, z + 2.1, pale);
    k.cyl(1.35, 1.35, 0.2, x, 19, z + 2.15, gold, 16, { rot: [Math.PI / 2, 0, 0] });
    k.cyl(1.1, 1.1, 0.22, x, 19, z + 2.22, night ? glow(C.skin1, 1.2) : pale, 16, { rot: [Math.PI / 2, 0, 0] });
    k.box(0.18, 0.85, 0.06, x, 19.05, z + 2.4, toon(C.ink1));
    k.box(0.65, 0.18, 0.06, x + 0.25, 19, z + 2.4, toon(C.ink1));
    k.cyl(1.5, 2.6, 1, x, 22.1, z, toon(C.ink5), 8);
    k.sphere(1.8, x, 24, z, toon(C.ink4), { squash: [1, 0.85, 1] });
    k.cyl(0.62, 0.7, 1.4, x, 25.1, z, pale, 8);
    k.cyl(0.03, 0.82, 2.4, x, 26.5, z, toon(C.ink4), 8);
    // posts and a chain a few steps in; the memorial column beyond them
    const from = before(NO2, NO2.w, -4.4);
    for (let i = 0; i < 6; i++) post(from.x + 0.5 + i * 1.3, from.z);
    k.box(8, 0.06, 0.06, from.x + 4, 0.68, from.z, iron);
    k.collide(from.x + 4.6, from.z - 0.4, 9.6, 1.4);
    const column = before(NO2, NO2.w + 3.4, -9);
    k.box(1.2, 0.7, 1.2, column.x, 0, column.z, stone);
    k.cyl(0.35, 0.42, 3.4, column.x, 0.7, column.z, pale, 10);
    k.box(0.95, 0.32, 0.95, column.x, 4.1, column.z, pale);
  }

  // ======================================================================
  // The Elephant House
  // ======================================================================
  {
    const e = ELEPHANT;
    house(
      k,
      {
        w: e.w,
        h: e.h,
        tone: "yellow",
        bays: 6,
        dress: "shutters",
        pane: [1.7, 2.7],
        seed: 62,
        openings: [
          { x: 3, w: 1.7, h: 3.8, kind: "door", frame: C.wood1 },
          { x: 7.2, w: 1.7, h: 3.8, kind: "door", frame: C.wood1 },
          { x: 11.8, w: 3.3, h: 4.2, kind: "arch" },
          { x: 16.4, w: 1.7, h: 3.8, kind: "door", frame: C.wood1 },
          { x: 20.6, w: 1.7, h: 3.8, kind: "door", frame: C.wood1 },
        ],
      },
      { ...before(e, e.w / 2, 0), yaw: e.yaw, depth: 15, rise: 5.2, hip: 7, chimneys: 2, relief: true },
      night,
      () => {
        const c = -e.w / 2;
        // the elephant on its console, at the string course of the corner
        k.box(1.1, 0.5, 1, c + 0.3, 4.75, 0.3, stone);
        k.box(1.5, 0.4, 2.2, c + 0.2, 5.2, 0.95, pale);
        k.push(c + 0.2, 5.6, 1.15, -e.yaw - 0.1);
        S.tinElephant(k, 1.6);
        k.pop();
        // a hanging board on the wall, long and black, as every tenant has had
        k.box(1, 3.1, 0.25, c + 13.5, 5.7, 0.28, toon(C.ink2));
        for (let i = 0; i < 4; i++) k.box(0.45, 0.4, 0.04, c + 13.5, 8.05 - i * 0.66, 0.42, pale);
        // the terrace: a stone floor a step up, everything on it put away for the winter
        k.box(e.w - 3, 0.24, 3.4, c + 14, 0, 1.75, stone);
        k.box(e.w - 3.3, 0.02, 3.2, c + 14, 0.24, 1.75, toon(C.grey4), { cast: false });
        for (const x of [5, 9.6, 15]) {
          k.push(c + x, 0.24, 2.5, 0, 1.15);
          S.furledUmbrella(k, C.green2);
          k.pop();
        }
        for (const [x, m] of [
          [4, 5],
          [8.2, 4],
          [14, 5],
        ] as const)
          for (let i = 0; i < m; i++) {
            k.box(0.75, 0.07, 0.75, c + x + i * 0.04, 0.95 + i * 0.22, 1.2, toon(i % 2 ? C.wood4 : C.wood5));
            k.box(0.75, 0.62, 0.07, c + x + i * 0.04, 1 + i * 0.22, 0.85, toon(i % 2 ? C.wood4 : C.wood5));
            if (i === 0)
              for (const dx of [-0.32, 0.32])
                for (const dz of [-0.32, 0.32]) k.box(0.06, 0.72, 0.06, c + x + dx, 0.24, 1.2 + dz, iron);
          }
        for (let i = 0; i < 4; i++) {
          k.push(c + 3.6 + i * 2.6, 0, 3.95);
          S.pot(k, 80 + i, 1.15, true);
          k.pop();
        }
        // it blocks the way in small pieces, being aslant
        for (let x = c + 2.6; x < c + 24; x += 1) for (let z = 0.8; z < 4.2; z += 1.1) k.collide(x, z, 1, 1.1);
        // the broad steps down to the basin
        for (let i = 0; i < 4; i++)
          k.box(9 - i * 0.3, 0.24 - i * 0.06, 0.6, c + 18, 0, 3.7 + i * 0.6, i % 2 ? toon(C.grey4) : stone);
      },
    );
    // its body, behind the thin chain of blockers along the front
    k.collide(e.x + 4.4, e.z + 2.2, 2.6, 6.8);
    k.collide(e.x + 15.4, e.z - 2.4, 20, 24);
    // lower houses after it, along the south side: for the view across the square
    for (const [x, z, yaw, w, tone, seed] of [
      [48, 27, -1.3, 17, "ochre", 71],
      [50, 46, -1.6, 21, "rose", 72],
      [40, 64, -2.2, 21, "chalk", 73],
    ] as const)
      house(
        k,
        { w, h: 9.2, tone, bays: Math.round(w / 3.2), dress: "hood", seed, openings: shops(w, C.wood2, C.green2) },
        { x, z, yaw, depth: 9, roof: seed % 2 ? "red" : "brown", chimneys: 2, per: 8, open: true },
        night,
      );
  }

  // ======================================================================
  // The yard: wall and gate on the line of the street, the shop's rear wing
  // with the back door, the pension
  // ======================================================================
  {
    const plaster = flat(flankTexture("chalk", 51));
    const tiles = flat(tilesTexture("old"));
    const wall = (xa: number, xb: number, za: number, zb: number, h = 2.8) => {
      const [w, d, x, z] = [xb - xa, zb - za, (xa + xb) / 2, (za + zb) / 2];
      k.box(w, h, d, x, 0, z, plaster, { worldUV: [8, 8] });
      k.box(w + 0.03, 0.5, d + 0.03, x, 0, z, toon(C.grey3));
      k.box(w + 0.2, 0.2, d + 0.26, x, h, z, tiles, { worldUV: [4, 4] });
      k.collide(x, z, w, d);
    };
    const HALF = 1.9;
    wall(YARD.x0, GATE_X - HALF, LINE - 0.5, LINE);
    wall(GATE_X + HALF, YARD.x1, LINE - 0.5, LINE);
    wall(YARD.x0, YARD.x0 + 0.5, YARD.back, LINE - 0.5, 3.4);
    // stone posts with balls, the iron arch and its lamp
    for (const s of [-1, 1]) {
      const x = GATE_X + s * HALF;
      k.box(0.7, 3.7, 0.8, x, 0, LINE - 0.25, stone);
      k.box(0.9, 0.17, 1, x, 3.7, LINE - 0.25, pale);
      k.sphere(0.29, x, 4.13, LINE - 0.25, toon(C.grey4));
      k.collide(x, LINE - 0.25, 0.7, 0.8);
    }
    for (let i = 0; i <= 14; i++) {
      const a = (Math.PI * i) / 14;
      k.box(0.42, 0.09, 0.09, GATE_X - Math.cos(a) * 1.6, 3.8 + Math.sin(a) * 0.9, LINE - 0.25, iron, {
        rot: [0, 0, Math.atan2(Math.cos(a) * 0.9, Math.sin(a) * 1.6)],
      });
    }
    k.cyl(0.22, 0.14, 0.42, GATE_X, 4.1, LINE - 0.25, night ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
    k.cyl(0.04, 0.29, 0.2, GATE_X, 4.52, LINE - 0.25, iron, 4);
    // the leaves: open into the yard by day; at night one is thrown wide and one stands to
    k.push(GATE_X - 1.55, 0, LINE - 0.3, night ? 1.5 : 1.72, 1.06);
    S.gateLeaf(k, 1.42);
    k.pop();
    k.push(GATE_X + 1.55, 0, LINE - 0.3, night ? Math.PI - 0.12 : Math.PI - 1.72, 1.06);
    S.gateLeaf(k, 1.42);
    k.pop();
    if (night) k.collide(GATE_X + 0.8, LINE - 0.3, 1.5, 0.2);
    // the house rules in their frame, the post boxes and bells, the street's name
    board(T.houseRulesTexture(), GATE_X + 3.65, 1.6, LINE + 0.06, 0.5);
    k.box(1.4, 1, 0.2, GATE_X - 3.2, 0.8, LINE + 0.08, toon(C.wood2));
    for (let i = 0; i < 6; i++)
      k.box(
        0.36,
        0.38,
        0.05,
        GATE_X - 3.62 + (i % 3) * 0.43,
        0.88 + Math.floor(i / 3) * 0.44,
        LINE + 0.2,
        toon(C.brass2),
      );
    board(T.plateTexture("JÓKAI U."), GATE_X - 3.15, 2.25, LINE + 0.05, 1);

    // the wing: two storeys, a gallery with a thin black rail, the green door
    const z = YARD.back;
    const wing = { x0: -18.1, x1: -13.5 };
    const mid = (wing.x0 + wing.x1) / 2;
    house(
      k,
      {
        w: wing.x1 - wing.x0,
        h: 8.8,
        ground: 4.6,
        tone: "grey",
        bays: 2,
        dress: "plain",
        joinery: C.wood4,
        pane: [1.3, 2.6],
        dark: true,
        seed: 23,
      },
      { x: mid, z, depth: 6, rise: 3.2, roof: "brown", chimneys: 1 },
      night,
    );
    k.box(4.6, 0.18, 1.1, mid, 4.4, z + 0.55, toon(C.grey3));
    k.box(4.6, 0.08, 0.08, mid, 5.7, z + 1.05, iron, { cast: false });
    for (let x = wing.x0 + 0.1; x < wing.x1; x += 0.36)
      k.box(0.05, 1.15, 0.05, x, 4.58, z + 1.05, iron, { cast: false });
    for (const x of [wing.x0 + 0.2, wing.x1 - 0.2]) k.box(0.14, 0.14, 1, x, 4.2, z + 0.5, iron, { rot: [0.3, 0, 0] });
    k.box(1, 0.9, 0.06, -16.9, 4.8, z + 1.12, toon(C.red3));
    pot(-14.2, z + 0.6, 5, 0.65, 4.58);
    k.box(2.2, 3.7, 0.1, BACK_DOOR_X, 0, z + 0.04, stone);
    k.panel(1.85, 3.25, BACK_DOOR_X, 1.75, z + 0.12, flat(T.yardDoorTexture(night), true));
    k.box(2.3, 0.13, 0.7, BACK_DOOR_X, 0, z + 0.35, toon(C.grey3));
    k.push(BACK_DOOR_X - 1.5, 2.6, z + 0.06, 0, 1.3);
    S.wallLantern(k, night);
    k.pop();

    // the pension: shutters, three white pigeons over the door
    house(
      k,
      {
        w: 5.4,
        h: 9.4,
        ground: 5.4,
        tone: "white",
        bays: 2,
        dress: "shutters",
        pane: [1.2, 2],
        seed: 41,
        openings: [
          { x: 2.1, w: 1.7, h: 3.4, kind: "door", frame: C.wood4 },
          { x: 4.4, w: 1.1, h: 3.4, kind: "window" },
        ],
      },
      { x: -20.8, z, depth: 6, rise: 3.8, chimneys: 1 },
      night,
    );
    k.box(5.1, 2.16, 0.1, -20.7, 3.8, z + 0.3, toon(C.wood1));
    board(T.pigeonSignTexture(), -20.7, 4.88, z + 0.37, 1);
    k.box(2, 0.14, 0.7, PENSION_X, 0, z + 0.35, toon(C.grey3));
    k.decal(1.5, 0.75, PENSION_X, 0.16, z + 0.4, toon(C.red2));

    // inside: the walnut, washing, bins, the pump
    k.push(-22, 0, -16.6, 0, 1.15);
    S.yardTree(k, 17);
    k.pop();
    k.prop("woodChair", -22, 0, -20.8);
    k.cyl(0.42, 0.36, 0.08, -20.8, 0.72, -20.4, toon(C.wood4), 10);
    k.cyl(0.08, 0.14, 0.72, -20.8, 0, -20.4, toon(C.wood2), 6);
    k.cyl(0.3, 0.2, 0.16, -20.8, 0.8, -20.4, toon(C.blue3), 10);
    for (const [dx, dz, c] of [
      [-0.1, -0.04, C.red4],
      [0.12, 0.04, C.brass2],
      [0, 0.12, C.red3],
    ] as const)
      k.sphere(0.1, -20.8 + dx, 1, -20.4 + dz, toon(c));
    k.collide(-20.8, -20.4, 0.7, 0.7);
    k.cyl(0.18, 0.24, 1.4, -14.2, 0, -18.4, toon(C.green1), 8);
    k.sphere(0.2, -14.2, 1.52, -18.4, toon(C.green1));
    k.box(0.5, 0.1, 0.1, -14.55, 1.1, -18.4, toon(C.green2));
    k.box(0.08, 0.65, 0.08, -13.9, 1.2, -18.4, toon(C.ink4), { rot: [0, 0, -0.6] });
    k.box(1, 0.25, 0.7, -14.7, 0, -18.4, toon(C.grey3));
    k.collide(-14.4, -18.4, 1.3, 0.7);
    for (const [bz, hue] of [
      [-15, C.green2],
      [-16.1, C.blue1],
    ] as const) {
      k.box(0.9, 1.25, 0.9, -14.1, 0, bz, toon(hue));
      k.box(1, 0.15, 1, -14.1, 1.25, bz, toon(C.ink4));
      k.collide(-14.1, bz, 0.9, 0.9);
    }
    for (const [x, pz, s] of [
      [-18.4, z + 0.7, 1],
      [-14, z + 0.7, 4],
    ] as const)
      pot(x, pz, s, 1);
    // a washing line from the walnut to a post
    k.box(4.2, 0.02, 0.02, -20, 3, -18.4, toon(C.grey3), { cast: false });
    for (const [x, w, hue, h] of [
      [-21.1, 0.95, C.grey6, 1.1],
      [-20, 0.65, C.blue4, 0.85],
      [-19, 0.9, C.grey5, 1.25],
    ] as const)
      k.box(w, h, 0.05, x, 3 - h, -18.4, toon(hue));
    k.box(0.12, 3.1, 0.12, -17.9, 0, -18.4, toon(C.wood2));
    k.collide(-17.9, -18.4, 0.3, 0.3);
    // the yard's cat, on the step
    const fur = toon(C.ink4);
    k.sphere(0.22, BACK_DOOR_X + 0.75, 0.32, z + 0.75, fur, { squash: [1.3, 0.9, 1] });
    k.sphere(0.14, BACK_DOOR_X + 1.05, 0.53, z + 0.8, fur);
    for (const dx of [-0.07, 0.07]) k.cyl(0, 0.05, 0.13, BACK_DOOR_X + 1.05 + dx, 0.63, z + 0.8, fur, 3);
    // ivy over the corner of the wall
    const r = rng(9);
    for (let i = 0; i < 70; i++) {
      const hang = r() * r() * 2;
      k.sphere(
        0.11 + r() * 0.13,
        YARD.x0 + 0.05 + r() * r() * 0.9,
        3 - hang,
        LINE + 0.07 - r() * 1.6 * (hang < 0.3 ? 1 : 0),
        toon([C.green2, C.green3, C.green4][Math.floor(r() * 3)]!),
        { squash: [1, 0.8, 0.5] },
      );
    }
  }

  // ======================================================================
  // Jókai utca, going down to the south, and the row that closes the square there
  // ======================================================================
  {
    for (const [w, z0, tone, h, seed, roof] of [
      [15, -10.5, "ochre", 9.6, 81, "red"],
      [14, -25.5, "chalk", 8.8, 82, "brown"],
      [16, -39.5, "rose", 9.6, 83, "red"],
    ] as const)
      house(
        k,
        { w, h, tone, bays: Math.round(w / 3.2), dress: "hood", seed, openings: shops(w, C.wood2, C.green2) },
        { x: -31, z: z0 - w / 2, yaw: Math.PI / 2, depth: 9, roof, chimneys: 2, per: seed > 82 ? 8 : 16 },
        night,
      );
    for (const [w, z0, tone, h, seed, roof] of [
      [13, -30, "yellow", 9.2, 85, "old"],
      [14, -43, "grey", 9.6, 86, "red"],
    ] as const)
      house(
        k,
        { w, h, tone, bays: Math.round(w / 3.2), dress: "plain", seed, openings: shops(w, C.red2, C.wood2) },
        { x: YARD.x0, z: z0 - w / 2, yaw: -Math.PI / 2, depth: 9, roof, chimneys: 1, per: 8 },
        night,
      );
    house(
      k,
      { w: 18, h: 9, tone: "cream", bays: 6, dress: "hood", seed: 87, openings: shops(18, C.wood2, C.blue1) },
      { x: -29, z: -61, yaw: 0.25, depth: 9, roof: "brown", chimneys: 1, per: 8, open: true },
      night,
    );
    house(
      k,
      { w: 26, h: 9.8, tone: "rose", bays: 8, dress: "hood", seed: 88, openings: shops(26, C.wood2, C.red2) },
      { x: -38.6, z: 0.6, yaw: 1.02, depth: 9, chimneys: 3, open: true },
      night,
    );
    // cars along the end of the square, a chain between iron posts
    for (const [z, turn] of [
      [-6.6, 1.42],
      [-0.6, 1.55],
      [5.6, 1.44],
    ] as const)
      k.prop("car", chainX(z) - 2.4, 0, z, turn, { scale: 1.12 });
    for (let z = LINE + 0.6; z < NEAR + 8; z += 2.3) post(chainX(z), z);
    {
      const [za, zb] = [LINE + 0.6, NEAR + 8];
      const run = zb - za;
      k.box(0.06, 0.06, run * 1.012, chainX((za + zb) / 2), 0.68, (za + zb) / 2, iron, {
        rot: [0, Math.atan(0.15), 0],
      });
      for (let z = LINE; z < zb; z += 1) k.collide(chainX(z) - 0.9, z, 2, 1.1);
    }
  }

  // ======================================================================
  // The town over the roofs
  // ======================================================================
  for (const [x, z, w, h, tone, seed, roof, yaw] of [
    [-4, -36, 20, 12, "chalk", 91, "old", 0.06],
    [-8, -45, 11, 13.4, "ochre", 92, "red", -0.05],
    [2, -50, 14, 15, "grey", 93, "brown", 0.1],
    [-12, -55, 18, 16, "rose", 94, "red", -0.08],
    [32, -36, 12, 13, "ochre", 95, "brown", -0.2],
    [28, -52, 14, 15, "chalk", 96, "red", 0.05],
    [-46, -36, 18, 12, "chalk", 97, "red", 0.4],
  ] as const)
    house(
      k,
      { w, h, ground: h - 8, floors: 2, tone, bays: Math.round(w / 2.6), dress: "plain", seed },
      { x, z, yaw, depth: 8, rise: 3.8, roof, chimneys: 2, per: 8, open: true },
      night,
    );

  // ======================================================================
  // On the square
  // ======================================================================
  {
    // the rock fountain: two sheets of stone curling out of a field of broken flags
    const at = { x: 17, z: -5 };
    const s = 1.3;
    k.decal(6 * s, 3.4 * s, at.x, 0.04, at.z, cutout(T.crustTexture(s)));
    k.push(at.x, 0, at.z, 0, s);
    S.rockFountain(k, cutout(T.crustTexture(1)), false);
    k.pop();
    // its channel comes forward to the basin at the foot of the steps, not quite square to anything
    const w = 1.15;
    k.push(0, 0, 0, 0, w);
    S.channel(k, (at.x - 0.1) / w, (at.z + 1.4) / w, 15.9 / w, 4.7 / w);
    k.pop();
    k.push(15.8, 0, 6.5, Math.PI / 2 + 0.12, 1.1);
    S.basin(k, 3.2, 5.6);
    k.pop();

    // the linden, a tall narrow cone, between fountain and terrace
    k.push(22.3, 0, -2.4, 0, 1.45);
    S.linden(k, 88, cutout(T.treeRingTexture(2.6)));
    k.pop();
    k.decal(3.8, 3.8, 22.3, 0.045, -2.4, cutout(T.treeRingTexture(3.8)));
    // clipped globe trees in their rings of white rays
    for (const [x, z, seed] of [
      [-0.4, -9.4, 5],
      [12, -9.4, 6],
    ] as const) {
      k.decal(2.8, 2.8, x, 0.035, z, cutout(T.treeRingTexture(2.8)));
      k.push(x, 0, z, 0, 1.2);
      S.globeTree(k, seed, cutout(T.treeRingTexture(2.6)));
      k.pop();
    }
    // the pierced wedge of stone by the corner
    k.push(15.2, 0, -10.2, 0.12, 1.05);
    S.wedgeStone(k);
    k.pop();

    // the bench everybody knows beside the channel, with the big clay pots
    k.push(6.2, 0, -5, 0);
    P.bench(k, 2.6);
    k.pop();
    for (const [x, z, seed, scale] of [
      [8.6, -4.6, 71, 1.5],
      [9.9, -3.7, 72, 1.2],
      [3.9, -5.2, 73, 1.2],
      [21.8, -6.5, 74, 1.1],
    ] as const)
      pot(x, z, seed, scale);

    // café terrace: four tables, two of them braving it
    for (const [x, z, turn] of [
      [-9.4, -10, 0.3],
      [-6.2, -10.3, -0.4],
      [-8.2, -7.6, 0.1],
      [-4.8, -7.8, -0.2],
    ] as const) {
      k.prop("cafeTable", x, 0, z, 0, { scale: 0.9, collide: true });
      for (const sx of [-1, 1]) k.prop("cafeChair", x + sx * 0.95, 0, z, -sx * (Math.PI / 2) + turn, { scale: 0.92 });
      k.cyl(0.08, 0.06, 0.15, x + 0.16, 1.26, z + 0.1, toon(C.grey6), 7);
      k.cyl(0.13, 0.13, 0.03, x + 0.16, 1.26, z + 0.1, stone, 9);
    }
    for (const dx of [-0.6, 0.6]) k.box(0.08, 1.7, 0.08, -2.2 + dx, 0, -10.6, toon(C.wood5), { rot: [-0.18, 0, 0] });
    k.panel(1.6, 1.9, -2.2, 1.25, -10.4, flat(T.chalkboardTexture(), true), { rot: [-0.18, 0, 0] });
    k.collide(-2.2, -10.6, 1.6, 0.6);

    // stone balls that keep the carts out of the street
    for (const x of [13.9, 17.8]) {
      k.cyl(0.32, 0.36, 0.34, x, 0, LINE - 0.9, toon(C.grey4), 10);
      k.sphere(0.36, x, 0.48, LINE - 0.9, stone);
      k.collide(x, LINE - 0.9, 0.7, 0.7);
    }
    k.prop("bicycle", GATE_X + 3.6, 0, LINE + 0.9, 0, { scale: 1.05, collide: true });
    // his car, let in as far as the wall
    k.prop("car", -17.4, 0, 1.8, 0, { scale: 1.12, collide: true });

    // a drain of setts and iron along the near side, and what the thaw has left standing
    k.decal(37, 0.75, -3.1, 0.02, 3.2, S.laid(C.grey4, 1));
    k.decal(37, 0.24, -3.1, 0.024, 3.2, S.laid(C.grey1, 2));
    for (let x = -20; x < 15; x += 3) {
      k.decal(1.1, 0.34, x, 0.028, 3.2, S.laid(C.ink4, 3));
      for (let i = 0; i < 4; i++) k.decal(0.08, 0.28, x - 0.36 + i * 0.24, 0.032, 3.2, S.laid(C.grey2, 4));
    }
    for (const [x, z, pw, seed, turn] of [
      [0.6, 0.4, 4, 1, 0.2],
      [8.6, 5.4, 4.6, 2, -0.3],
      [-7, 5.6, 4, 3, -0.2],
      [25.4, 8.8, 4, 1, 0.3],
      [2, 10.4, 5, 3, 0.1],
      [-16.6, 9.4, 4.4, 2, 0.2],
    ] as const)
      k.decal(pw, pw * 0.45, x, 0.036, z, cutout(T.puddleTexture(pw, seed, night)), { rot: [0, 0, turn] });
    // the near edge: a kerb of pale stone, low slabs to sit on and pots past it
    k.box(34, 0.14, 0.5, -4.4, 0, NEAR + 0.35, pale);
    k.collide(0, NEAR + 1.1, 130, 2);
    for (const x of [-9, 5.6]) {
      k.box(4, 0.75, 1, x, 0, NEAR + 2.2, stone);
      k.box(4.1, 0.05, 1.1, x, 0.75, NEAR + 2.2, pale, { cast: false });
    }
    for (const [x, seed] of [
      [-5.6, 75],
      [9, 76],
      [-19.6, 77],
    ] as const)
      pot(x, NEAR + 2.2, seed, 1.3);

    for (const [x, z, turn] of [
      [11.6, -0.8, 0.6],
      [12.5, -0.3, 2.6],
      [10.8, 0.8, 4.1],
      [3, -8.6, 1.2],
      [-2.6, -2, 5.3],
    ] as const) {
      k.push(x, 0, z);
      S.pigeon(k, turn);
      k.pop();
    }
    S.leaves(k, 3, LINE + 0.6, 5, 0.5, 26, 401);
    S.leaves(k, 22.3, -2, 4.4, 3, 44, 403);
    S.leaves(k, -4, NEAR + 1.4, 12, 1, 50, 404);
  }

  // ======================================================================
  // People: the square is never empty by day
  // ======================================================================
  const movers: Mover[] = [];
  if (!night) {
    const stand = (who: Parameters<typeof extra>[1]["who"], x: number, z: number, yaw: number) => {
      extra(k, { who, x, z, yaw, pose: "stand" });
      k.collide(x, z, 0.8, 0.8);
    };
    stand("juror", 19.8, -9.8, 1.4);
    stand("coroner", 21.2, -9.3, -1.5);
    stand("juror", 14.2, -21.8, 0.3);
    stand("coroner", 16.8, -29, 3);
    stand("cleaner", 15, -36, 0.2);
    stand("cleaner", 36.6, -16.4, 0.4);
    stand("juror", -27.4, -22, 0.2);
    stand("cleaner", -28.6, -34, 3);
    // two over a coffee, in their coats
    extra(k, { who: "pensioner", x: -7.15, z: -10.3, yaw: Math.PI / 2 - 0.4, pose: "sit" });
    extra(k, { who: "youth", x: -3.85, z: -7.8, yaw: -Math.PI / 2 + 0.3, pose: "sit" });
    movers.push(
      walker("juror", [-11.4, 1.2], [12.6, 1.8], { speed: 1.9, offset: 4, rest: 5 }),
      walker("coroner", [15.6, -23], [15.6, -14.8], { speed: 1.8, offset: 11, rest: 5 }),
      walker("cleaner", [26.4, -6.8], [22.6, -8], { speed: 1.8, offset: 20, rest: 7 }),
      pigeonMover(12.6, 1.2, 5),
      pigeonMover(1.6, -2.2, 11),
      plume(-4, 16.4, -19, { height: 5, lean: 1.4, seed: 2, ink: C.grey6 }),
      plume(26, 15.4, -15.6, { height: 5, lean: 1.4, seed: 7, ink: C.grey6 }),
    );
  }

  // ======================================================================
  // Spots and spawns
  // ======================================================================
  const trunk = before(ELEPHANT, 0.2, 1.6);
  k.spot("shop_door", DOOR_X, 2.2, LINE + 0.5, { reach: 3 });
  k.spot("shop_window", WINDOW_X + 0.4, 2.2, LINE + 0.5, { reach: 2.8 });
  k.spot("cafe", -7.4, 1.8, -9, { reach: 3.2 });
  k.spot("barista", -11.3, 0, -11.2, { face: 0.5 });
  k.spot("caretaker", GATE_X - 2.6, 0, LINE + 1.7, { face: 0.45, reach: 3 });
  k.spot("gate", GATE_X + 0.9, 2.2, LINE - 0.1, { reach: 3 });
  k.spot("courtyard_door", BACK_DOOR_X, 2.2, YARD.back + 0.5, { reach: 3 });
  k.spot("pension_door", PENSION_X, 2.2, YARD.back + 0.5, { reach: 3 });
  k.spot("pensioner", -22, 0, -20.7, { face: 0.25, reach: 3 });
  k.spot("bench", 6.2, 1.7, -4.7, { reach: 2.8 });
  k.spot("fountain", 16.4, 1.2, -4.4, { reach: 4.2 });
  k.spot("car", -16.4, 2.2, 1.9, { reach: 3.6 });
  k.spot("elephant", trunk.x, 6.2, trunk.z, { reach: 5 });
  k.spot("exit", 29.4, 1.4, -8, { reach: 3.4 });

  // ======================================================================
  // Light
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(4, 0, -9);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(SUN, 130),
    target: aim,
    color: night ? "#7f9fe0" : "#ffd6a0",
    intensity: night ? 0.95 : 4.8,
    distance: 0,
    decay: 0,
    angle: 0.38,
    shadow: true,
    shadowMap: 2048,
    shadowFar: 210,
  });
  const lamp = (x: number, y: number, z: number, intensity: number, distance: number, seed: number, shadow = false) =>
    k.lights.push({
      kind: "point",
      pos: v(x, y, z),
      color: "#ffc27a",
      intensity,
      distance,
      decay: 1.4,
      flicker: "bulb",
      seed,
      shadow,
    });
  if (night) {
    // the one lamp on the square, on the wall of No. 2; over the gate; over the back door
    const on = before(NO2, 3.2, 1.6);
    lamp(on.x, 4.5, on.z, 34, 24, 1);
    lamp(GATE_X, 3.8, LINE + 0.9, 12, 12, 4);
    lamp(BACK_DOOR_X - 1.4, 2.8, YARD.back + 1.4, 12, 11, 7, true);
  } else {
    // warmth out of the café
    k.lights.push({ kind: "point", pos: v(-7.6, 2.2, -11.6), color: "#ffb765", intensity: 9, distance: 8, decay: 1.4 });
  }

  // ======================================================================
  // The houses at our back, never seen: their roofs lay part of the square in
  // shade, and let the sun through where a street comes in
  // ======================================================================
  const behind = unseen((u) => {
    // height decides how far the shade reaches: 20 to about two units behind the bench
    let x = -90;
    for (const [w, h, chimney] of [
      [44, 21, 6],
      [9, 6, 0],
      [13, 21, -3],
      [9, 6, 0],
      [12, 20, 3],
      [8, 5, 0],
      [16, 21, 4],
      [34, 18, -5],
    ] as const) {
      u.box(w, h, 1, x + w / 2, 0, 19, toon(C.ink1));
      if (chimney) u.box(1.1, h + 2.2, 1.1, x + w / 2 + chimney, 0, 19, toon(C.ink1));
      x += w;
    }
    // bare trees in the gaps, for their shadows on the paving
    for (const [tx, seed] of [
      [-36, 21],
      [-14, 22],
      [6.5, 23],
    ] as const) {
      u.push(tx, 0, 13, 0, 2.7);
      S.yardTree(u, seed);
      u.pop();
    }
  });

  // turned inside out, so that the depth pass sees it too: what has no depth the composite takes for the void
  const dome = new THREE.CylinderGeometry(T.SKY.r, T.SKY.r, T.SKY.h, 64, 1, true).scale(-1, 1, 1);
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ map: T.skyTexture(night) }));
  sky.position.set(0, T.SKY.h / 2 - T.SKY.foot, -5);
  sky.matrixAutoUpdate = false;
  sky.updateMatrix();

  const group = k.build();
  group.add(sky, behind, ...movers.map((m) => m.object));

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 3, z: -1.6, yaw: Math.PI },
      courtyard: { x: BACK_DOOR_X, z: YARD.back + 1.9, yaw: 0 },
      gate: { x: GATE_X, z: LINE + 2.6, yaw: Math.PI },
      car: { x: -15, z: -1, yaw: Math.PI / 2 },
    },
    camera: { ...OUTDOORS, pitch: 16, fov: 46, ahead: 14 },
    cameraBounds: { minX: -16, maxX: 14, minZ: -32, maxZ: -12 },
    views: { arrival: { pos: v(-3, 8.6, 9), target: v(26, 4.6, -7), fov: 50 } },
    ambience: night ? "night" : "square",
    fill: night
      ? { sky: "#3a4c8c", ground: "#1e1630", intensity: 2.0 }
      : { sky: "#a0abd0", ground: "#66565e", intensity: 3.0 },
    smoke: night ? [] : [v(-6.04, 1.5, -10.2)],
    animate: (t) => {
      for (const m of movers) m.update(t);
    },
  };
};
