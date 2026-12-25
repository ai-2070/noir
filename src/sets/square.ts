/**
 * ch09 / ch10 — Jókai tér in February 2014 and the yard behind the shop, at
 * true scale (1 m = 1.77 units). The three fronts of the square are opened out
 * like the pages of a book so that all of them can be seen from one side, in
 * their real order from the south-west round to the east:
 *
 *   Jókai utca | the yard behind its wall | Ferencesek utcája 1 with the shop |
 *   the mouth of Ferencesek utcája | No. 2 with the coffered gate | the way to
 *   Széchenyi tér, the town hall's tower over it | the Elephant House, turned
 *   half toward us, its terrace, the broad steps and the basin at their foot.
 *
 * The fountain lies before No. 2, its channel running to the basin. The yard,
 * gate, pension and café are invented; the rest follows docs/reference/pecs.md,
 * "Reference pass: the squares" and "Jókai tér at true scale".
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

/** The line of the house fronts on the shop's side, and the shop's house along it. */
const LINE = -22;
const SHOP = { x0: -32, x1: 14, h: 14.6, depth: 22 } as const;
const DOOR_X = 7.5;
const WINDOW_X = 10.5;
/** The yard behind the wall: its back line. */
const YARD = { x0: -56, x1: -32, back: -40 } as const;
const GATE_X = -40;
const BACK_DOOR_X = -37;
const PENSION_X = -45;
/** Ferencesek utcája between its two rows. */
const STREET = { x0: 14, x1: 26 } as const;
/** The Elephant House: its near-street corner, and which way its front looks. */
const ELEPHANT = { x: 62, z: -16, yaw: -0.877, w: 42, h: 14.8 } as const;
/** Up to here one can walk; steps, chains and parked cars close the rest. */
const NEAR = 9.5;
const WEST = -58;

const SUN = new THREE.Vector3(-0.55, 0.55, 0.62).normalize();

const NO1: Front = {
  w: SHOP.x1 - SHOP.x0,
  h: SHOP.h,
  tone: "cream",
  bays: 9,
  dress: "hood",
  aprons: true,
  rustic: true,
  joinery: C.grey5,
  dark: true,
  seed: 5,
  openings: [
    { x: 4.4, w: 3, h: 4.6, kind: "roller" },
    { x: 8.9, w: 2.3, h: 4.8, kind: "door", frame: C.wood3 },
    { x: 31.2, w: 2.4, h: 4.6, kind: "roller" },
    { x: 35.2, w: 2.2, h: 5, kind: "window" },
  ],
};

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
  const pot = (x: number, z: number, seed: number, scale = 1.6, y = 0) => {
    k.push(x, y, z);
    S.pot(k, seed, scale, true);
    k.pop();
    if (y === 0) k.collide(x, z, scale * 0.7, scale * 0.7);
  };
  const stone = toon(C.grey5);
  const pale = toon(C.grey6);
  const iron = toon(C.ink3);

  // ======================================================================
  // Ground: it runs on to the skyline on every side
  // ======================================================================
  const street = flat(T.streetTexture());
  const limestone = flat(T.limestoneTexture());
  // pieces that meet, never two sheets one over the other: from the arrival view they would flicker
  const [x0, x1, z0, z1] = [-68, 96, LINE - 3, 45];
  k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, limestone, { worldUV: [20, 20] });
  k.decal(400, 175, 0, 0, z0 - 87.5, street, { worldUV: [16, 16] });
  k.decal(400, 155, 0, 0, z1 + 77.5, street, { worldUV: [16, 16] });
  k.decal(132, z1 - z0, x0 - 66, 0, (z0 + z1) / 2, street, { worldUV: [16, 16] });
  k.decal(104, z1 - z0, x1 + 52, 0, (z0 + z1) / 2, street, { worldUV: [16, 16] });
  k.decal(
    YARD.x1 - YARD.x0,
    LINE - YARD.back,
    (YARD.x0 + YARD.x1) / 2,
    0.01,
    (LINE + YARD.back) / 2,
    flat(T.yardTexture()),
    {
      worldUV: [4, 4],
    },
  );
  // pale pavements either side of the streets, a drain down the middle
  for (const [a, b, z0, z1] of [
    [STREET.x0, STREET.x1, LINE - 3, -112],
    [-68, YARD.x0, LINE, -104],
    [55.5, 68, LINE, -64],
  ] as const) {
    for (const x of [a + 0.9, b - 0.9]) {
      k.decal(1.8, z0 - z1, x, 0.012, (z0 + z1) / 2, S.laid(C.grey4, 1));
      k.box(0.25, 0.1, z0 - z1, x + (x < (a + b) / 2 ? 0.95 : -0.95), 0, (z0 + z1) / 2, stone);
    }
    k.decal(0.6, z0 - z1, (a + b) / 2, 0.012, (z0 + z1) / 2, S.laid(C.grey4, 1));
    k.decal(0.16, z0 - z1, (a + b) / 2, 0.02, (z0 + z1) / 2, S.laid(C.grey1, 2));
  }
  // the ten metres of tram rail left lying at the street's mouth
  for (const x of [18.4, 21])
    for (const [w, dx, c] of [
      [0.2, 0, C.blue3],
      [0.1, 0.16, C.ink4],
    ] as const)
      k.decal(w, 17, x + dx, 0.03, -24, S.laid(c, 3));
  // manholes, dark in the paving, as in every photograph
  for (const [x, z] of [
    [-24, -6],
    [12, 2],
    [27, -15],
    [46, -13],
    [-48, -14],
  ]) {
    k.add(new THREE.CircleGeometry(0.75, 12), x!, 0.02, z!, S.laid(C.ink5, 2), {
      rot: [-Math.PI / 2, 0, 0],
      cast: false,
    });
    for (let i = 0; i < 3; i++) k.decal(0.9, 0.12, x!, 0.03, z! - 0.3 + i * 0.3, S.laid(C.grey2, 3));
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
      rise: 7,
      hip: 7,
      chimneys: 4,
      relief: true,
      flank: "chalk",
    },
    night,
  );
  {
    // its other front, on the street
    k.push(SHOP.x1, 0, LINE - SHOP.depth / 2, Math.PI / 2);
    k.panel(
      SHOP.depth,
      SHOP.h,
      0,
      SHOP.h / 2,
      0.04,
      flat(
        frontTexture(
          {
            ...NO1,
            w: SHOP.depth,
            bays: 4,
            seed: 6,
            openings: [
              { x: 4, w: 2, h: 5, kind: "window" },
              { x: 9.6, w: 3.4, h: 5, kind: "shop", frame: C.green2 },
              { x: 15.6, w: 3.4, h: 5, kind: "shop", frame: C.red2 },
            ],
          },
          night,
        ),
      ),
    );
    k.pop();
    const z = LINE + 0.05;
    const wood = toon(C.wood2);
    // the shop's door and window are the ones of the room inside, shutters run up into their boxes
    k.box(3, 4.6, 0.12, DOOR_X, 0, z, toon(C.grey4));
    k.box(3.3, 3.5, 0.12, WINDOW_X, 0.9, z, toon(C.grey4));
    k.panel(2.3, 3.7, DOOR_X, 1.95, z + 0.12, flat(T.shopDoorTexture(), true));
    k.panel(2.6, 2.7, WINDOW_X, 2.35, z + 0.12, flat(T.shopWindowTexture(night), true));
    for (const s of [-1, 1]) {
      k.box(0.24, 3.85, 0.3, DOOR_X + s * 1.27, 0, z + 0.1, wood);
      k.box(0.2, 2.9, 0.3, WINDOW_X + s * 1.4, 0.95, z + 0.1, wood);
    }
    k.box(3, 0.42, 0.4, DOOR_X, 3.82, z + 0.12, toon(C.grey1));
    k.box(3.2, 0.42, 0.4, WINDOW_X, 3.7, z + 0.12, toon(C.grey1));
    k.box(3.2, 0.18, 0.55, WINDOW_X, 0.84, z + 0.15, stone);
    k.box(3, 0.16, 0.9, DOOR_X, 0, z + 0.4, stone);
    // the name in dark letters straight on the wall
    board(T.fasciaTexture("ANTIKVÁRIUM", C.wood1, C.grey6, C.grey6), 7.6, 5, z + 0.03, 1.8, false);
    board(T.plateTexture("FERENCESEK U."), 10.9, 6.4, z + 0.1, 1.55, !night);
    pot(5.3, LINE + 1, 31, 1.5);

    // the café: a door, two wide windows, a green board, the awning rolled in for the winter
    const green = toon(C.green2);
    k.box(15.4, 5.3, 0.14, -12.5, 0, z, toon(C.green1));
    k.box(2.1, 4.3, 0.1, -18.6, 0.1, z + 0.08, green);
    k.box(1.5, 2.6, 0.05, -18.6, 1.4, z + 0.15, toon(night ? C.ink2 : C.wood4));
    k.box(0.1, 0.5, 0.1, -17.85, 1.7, z + 0.2, toon(C.brass3));
    for (const x of [-14.2, -8.4]) {
      k.panel(4.4, 3.6, x, 2.9, z + 0.12, flat(T.cafeWindowTexture(night), !night));
      k.box(4.8, 0.14, 0.3, x, 1.0, z + 0.15, green);
    }
    k.box(15.6, 0.5, 0.7, -12.5, 5.1, z + 0.3, toon(C.green3));
    board(T.fasciaTexture("KÁVÉZÓ", C.grey6, C.green2), -12.5, 6.35, z + 0.1, 1.5);
    for (const x of [-21.4, 2.4]) {
      k.push(x, 5.2, z, 0, 2.2);
      S.wallLantern(k, false);
      k.pop();
    }
    // a downpipe at each end
    for (const x of [SHOP.x0 + 0.5, SHOP.x1 - 0.4]) k.box(0.22, SHOP.h - 1, 0.22, x, 0, z + 0.1, toon(C.grey2));
  }

  // ======================================================================
  // Ferencesek utcája 2, white, slanting across the head of the square, and the
  // white house after it
  // ======================================================================
  house(
    k,
    {
      w: 27,
      h: 13.6,
      tone: "white",
      bays: 5,
      dress: "plain",
      joinery: C.wood3,
      pane: [2, 3],
      dark: true,
      seed: 9,
      openings: [
        { x: 3.4, w: 3.6, kind: "shop", frame: C.wood2 },
        { x: 8.8, w: 3, kind: "shop", frame: C.wood3 },
        { x: 15.4, w: 5.6, h: 6.2, kind: "gate" },
        { x: 20.2, w: 2, kind: "door", frame: C.wood2 },
        { x: 24.2, w: 4, kind: "shop", frame: C.ink4 },
      ],
    },
    { x: 39.4, z: -23.1, yaw: -0.14, depth: 14, rise: 7.5, roof: "old", chimneys: 2, relief: true },
    night,
    () => {
      // canvas over the two western shops: striped, and plum
      for (const [x, w, a, b] of [
        [-10.1, 4.2, C.grey6, C.red3],
        [-4.7, 3.4, C.dusk0, C.dusk0],
      ] as const) {
        const n = Math.round(w / 0.5);
        for (let i = 0; i < n; i++)
          k.box(0.5, 0.1, 2, x - w / 2 + (i + 0.5) * (w / n), 5.3, 0.95, toon(i % 2 ? a : b), { rot: [0.42, 0, 0] });
        k.box(w, 0.4, 0.06, x, 4.55, 1.85, toon(b));
      }
      // lanterns on scrolled brackets
      for (const x of [-7.4, 5.2]) {
        k.push(x, 5.9, 0.1, 0, 2.2);
        // at night a single one burns on the whole square
        S.wallLantern(k, night && x < 0);
        k.pop();
      }
      // the red hydrant everybody's photograph has in it
      k.cyl(0.28, 0.32, 1.35, 4.9, 0, 1.2, toon(C.red4), 8);
      k.sphere(0.3, 4.9, 1.45, 1.2, toon(C.red4));
      k.box(0.85, 0.22, 0.22, 4.9, 0.9, 1.2, toon(C.red3));
      k.collide(4.9, 1.2, 0.7, 0.7);
      // a blackboard propped by the last shop
      k.box(1.3, 2, 0.1, 8.6, 0, 1.4, toon(C.wood5), { rot: [-0.2, 0, 0] });
      k.box(1.05, 1.6, 0.1, 8.6, 0.2, 1.42, toon(C.ink2), { rot: [-0.2, 0, 0] });
      k.collide(8.6, 1.3, 1.3, 0.6);
    },
  );
  house(
    k,
    {
      w: 24,
      h: 13,
      tone: "chalk",
      bays: 4,
      dress: "hood",
      seed: 12,
      openings: [
        { x: 5, w: 4, kind: "shop", frame: C.red2 },
        { x: 13, w: 4.6, h: 6, kind: "arch" },
        { x: 20, w: 3.6, kind: "shop", frame: C.wood2 },
      ],
    },
    { x: 54.8, z: -48.4, yaw: Math.PI / 2, depth: 14, rise: 7, roof: "red", chimneys: 2 },
    night,
  );
  k.collide(40.5, -31.5, 27.5, 13);

  // ======================================================================
  // Ferencesek utcája running off, the Franciscans' tower over the bend
  // ======================================================================
  {
    const left = Math.PI / 2;
    const right = -Math.PI / 2;
    const row = (
      f: Front,
      x: number,
      z0: number,
      yaw: number,
      rise: number,
      roof: "red" | "brown" | "old",
      far = false,
    ) =>
      house(k, f, { x, z: z0 - f.w / 2, yaw, depth: 14, rise, roof, chimneys: far ? 1 : 2, per: far ? 8 : 16 }, night);
    const shops = (w: number, a: string, b: string): Front["openings"] => [
      { x: w * 0.2, w: 3.6, kind: "shop", frame: a },
      { x: w * 0.5, w: 2.2, kind: "door", frame: C.wood3 },
      { x: w * 0.8, w: 3.6, kind: "shop", frame: b },
    ];
    // No. 3, a single storey, as it was in 1968 and is still
    row(
      {
        w: 16,
        h: 7.8,
        tone: "ochre",
        ground: 6.6,
        floors: 0,
        bays: 1,
        seed: 21,
        openings: shops(16, C.green2, C.wood2),
      },
      STREET.x0,
      -44,
      left,
      6,
      "brown",
    );
    row(
      { w: 20, h: 14, tone: "yellow", bays: 4, dress: "hood", seed: 22, openings: shops(20, C.wood2, C.red2) },
      STREET.x0,
      -60,
      left,
      6.5,
      "red",
      true,
    );
    row(
      { w: 30, h: 13, tone: "cream", bays: 6, dress: "plain", seed: 23, openings: shops(30, C.blue1, C.wood2) },
      STREET.x0,
      -80,
      left,
      6,
      "old",
      true,
    );
    // the low mint-green house, then rose, then white
    row(
      {
        w: 17,
        h: 11.6,
        ground: 6,
        tone: "mint",
        bays: 4,
        dress: "hood",
        pane: [1.8, 2.8],
        seed: 14,
        openings: shops(17, C.grey4, C.red3),
      },
      STREET.x1,
      -39.5,
      right,
      7,
      "red",
    );
    row(
      { w: 22, h: 14, tone: "rose", bays: 5, dress: "hood", seed: 25, openings: shops(22, C.wood2, C.green2) },
      STREET.x1,
      -56.5,
      right,
      6.5,
      "brown",
      true,
    );
    row(
      {
        w: 32,
        h: 13.4,
        tone: "white",
        bays: 6,
        dress: "plain",
        joinery: C.wood3,
        seed: 26,
        openings: shops(32, C.red2, C.wood2),
      },
      STREET.x1,
      -78.5,
      right,
      6,
      "red",
      true,
    );
    // where the street bends a house stands across it
    house(
      k,
      { w: 26, h: 13, tone: "ochre", bays: 5, dress: "hood", seed: 27, openings: shops(26, C.wood2, C.wood3) },
      { x: 25, z: -116, yaw: -0.4, depth: 12, rise: 6, roof: "red", chimneys: 1, per: 8, open: true },
      night,
    );
    // the Franciscan church: one tower, its baroque cap of 1807 in green copper
    const [x, z] = [16.5, -134];
    k.box(7, 27, 7, x, 0, z, flat(flankTexture("yellow", 3)), { worldUV: [8, 8] });
    for (const y of [17, 26.6]) k.box(7.8, 0.6, 7.8, x, y, z, pale);
    k.box(2, 4.6, 0.2, x, 19.6, z + 3.5, toon(C.ink4));
    k.cyl(2.6, 4.9, 2.4, x, 27.2, z, toon(C.green4), 8);
    k.sphere(2.5, x, 30.4, z, toon(C.green4), { squash: [1, 0.9, 1] });
    k.cyl(1, 1.2, 2, x, 32, z, toon(C.green3), 8);
    k.cyl(0.05, 1.2, 3.4, x, 34, z, toon(C.green4), 8);

    // hanging signs and planters, smaller and smaller down the street
    for (const [px, pz, c] of [
      [STREET.x0 + 1.2, -52, C.red3],
      [STREET.x1 - 1.2, -47, C.blue1],
      [STREET.x1 - 1.2, -66, C.green2],
      [STREET.x0 + 1.2, -72, C.brass1],
      [STREET.x1 - 1.2, -88, C.red3],
    ] as const) {
      k.box(2, 0.1, 0.1, px, 7, pz, iron, { cast: false });
      k.box(1.3, 1.5, 0.16, px, 5.4, pz, toon(c));
      k.box(0.9, 0.24, 0.02, px, 6.1, pz + 0.1, pale, { cast: false });
    }
    for (const [px, pz, s] of [
      [STREET.x1 - 2.6, -29, 61],
      [STREET.x1 - 2.4, -44, 62],
      [STREET.x0 + 2.4, -50, 63],
      [STREET.x1 - 2.4, -60, 64],
      [STREET.x1 - 2.4, -76, 65],
    ] as const)
      pot(px, pz, s, 2);
    // posts with a chain: further than this one need not go
    for (let i = 0; i < 5; i++) k.cyl(0.22, 0.28, 1.5, STREET.x0 + 1.4 + i * 2.3, 0, -57, iron, 8);
    k.box(STREET.x1 - STREET.x0, 0.09, 0.09, (STREET.x0 + STREET.x1) / 2, 1.05, -57, iron);
    k.collide((STREET.x0 + STREET.x1) / 2, -57, STREET.x1 - STREET.x0, 0.8);
  }

  // ======================================================================
  // The way to Széchenyi tér: a yellow palace across it, the town hall's clock
  // ======================================================================
  {
    house(
      k,
      {
        w: 34,
        h: 22,
        tone: "yellow",
        ground: 8,
        floors: 2,
        bays: 8,
        dress: "hood",
        seed: 31,
        openings: [3, 9, 15, 21, 27, 31.5].map((x) => ({ x, w: 3, h: 6, kind: "arch" as const })),
      },
      { x: 60, z: -76, yaw: -0.12, depth: 14, rise: 5, roof: "red", chimneys: 3, per: 8, open: true },
      night,
    );
    house(
      k,
      { w: 30, h: 15, tone: "chalk", bays: 6, dress: "hood", seed: 33 },
      { x: 96, z: -62, yaw: -0.5, depth: 14, rise: 6, roof: "brown", chimneys: 2, per: 8, open: true },
      night,
    );
    const [x, z] = [53, -98];
    const gold = toon(C.brass3);
    k.box(6.4, 34, 6.4, x, 0, z, flat(flankTexture("yellow", 4)), { worldUV: [8, 8] });
    for (const y of [25, 33.4]) k.box(7.4, 0.7, 7.4, x, y, z, pale);
    for (const s of [-1, 1]) k.box(0.8, 9, 0.4, x + s * 2.8, 25, z + 3.2, pale);
    k.cyl(2, 2, 0.3, x, 29.4, z + 3.3, gold, 16, { rot: [Math.PI / 2, 0, 0] });
    k.cyl(1.65, 1.65, 0.34, x, 29.4, z + 3.4, night ? glow(C.skin1, 1.2) : pale, 16, { rot: [Math.PI / 2, 0, 0] });
    k.box(0.28, 1.3, 0.1, x, 29.5, z + 3.7, toon(C.ink1));
    k.box(1, 0.28, 0.1, x + 0.4, 29.4, z + 3.7, toon(C.ink1));
    k.cyl(2.2, 3.9, 1.6, x, 34.1, z, toon(C.ink5), 8);
    k.sphere(2.7, x, 37, z, toon(C.ink4), { squash: [1, 0.85, 1] });
    k.cyl(1, 1.1, 2.2, x, 38.6, z, pale, 8);
    k.cyl(0.05, 1.3, 3.8, x, 40.8, z, toon(C.ink4), 8);
    // the memorial column stands in this passage
    k.box(1.8, 1.1, 1.8, 63.5, 0, -40, stone);
    k.cyl(0.55, 0.65, 5.4, 63.5, 1.1, -40, pale, 10);
    k.box(1.5, 0.5, 1.5, 63.5, 6.5, -40, pale);

    for (let i = 0; i < 6; i++) k.cyl(0.22, 0.28, 1.5, 56.6 + i * 2.4, 0, -50, iron, 8);
    k.box(16, 0.09, 0.09, 63, 1.05, -50, iron);
    k.collide(64, -50, 20, 0.8);
    k.collide(61.4, -21, 2, 62);
  }

  // ======================================================================
  // The Elephant House
  // ======================================================================
  {
    const e = ELEPHANT;
    const along = new THREE.Vector3(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
    const mid = new THREE.Vector3(e.x, 0, e.z).addScaledVector(along, e.w / 2);
    house(
      k,
      {
        w: e.w,
        h: e.h,
        tone: "yellow",
        bays: 6,
        dress: "shutters",
        pane: [2.3, 3.9],
        seed: 62,
        openings: [
          { x: 5, w: 2.4, h: 5.2, kind: "door", frame: C.wood1 },
          { x: 12, w: 2.4, h: 5.2, kind: "door", frame: C.wood1 },
          { x: 19.5, w: 5, h: 5.8, kind: "arch" },
          { x: 27, w: 2.4, h: 5.2, kind: "door", frame: C.wood1 },
          { x: 33, w: 2.4, h: 5.2, kind: "door", frame: C.wood1 },
        ],
      },
      { x: mid.x, z: mid.z, yaw: e.yaw, depth: 24, rise: 8, hip: 11, chimneys: 2, relief: true },
      night,
      () => {
        const c = -e.w / 2;
        // the elephant on its console, at the string course of the corner
        k.box(1.5, 0.7, 1.5, c - 0.2, 6.6, 0.1, stone);
        k.box(3, 0.6, 1.5, c - 0.9, 7.2, 0.4, pale);
        k.push(c - 1, 7.8, 0.4, 0.2);
        S.tinElephant(k, 1.9);
        k.pop();
        // a hanging board on the wall, long and black, as every tenant has had
        k.box(1.5, 5, 0.4, 1.6, 8.2, 0.4, toon(C.ink2));
        for (let i = 0; i < 4; i++) k.box(0.7, 0.6, 0.06, 1.6, 12 - i * 1.05, 0.62, pale);
        // the terrace: a stone floor two steps up, everything on it put away for the winter
        k.box(e.w - 6, 0.36, 9, 3, 0, 4.7, stone);
        k.box(e.w - 6.6, 0.02, 8.6, 3, 0.36, 4.7, toon(C.grey4), { cast: false });
        for (let x = -e.w / 2 + 7; x < e.w / 2; x += 1.8)
          k.box(0.07, 0.02, 8.6, x, 0.37, 4.7, toon(C.grey3), { cast: false });
        for (const x of [-12, -5.5, 6, 13]) {
          k.push(x, 0.36, 5.4, 0, 1.6);
          S.furledUmbrella(k, C.green2);
          k.pop();
        }
        for (const [x, m] of [
          [-14.5, 5],
          [-9, 4],
          [-2.5, 6],
          [9.5, 5],
        ] as const)
          for (let i = 0; i < m; i++) {
            k.box(1, 0.09, 1, x + i * 0.05, 1.3 + i * 0.3, 3, toon(i % 2 ? C.wood4 : C.wood5));
            k.box(1, 0.85, 0.09, x + i * 0.05, 1.35 + i * 0.3, 2.5, toon(i % 2 ? C.wood4 : C.wood5));
            if (i === 0)
              for (const dx of [-0.42, 0.42])
                for (const dz of [-0.42, 0.42]) k.box(0.08, 1, 0.08, x + dx, 0.36, 3 + dz, iron);
          }
        for (let i = 0; i < 7; i++) {
          k.push(-15 + i * 3.6, 0, 9.9);
          S.pot(k, 80 + i, 1.8, true);
          k.pop();
        }
        // it blocks the way in small pieces, being aslant
        for (let x = -e.w / 2 + 6; x < e.w / 2; x += 1.4) for (let z = 1; z < 11; z += 1.6) k.collide(x, z, 1.4, 1.6);
        // the broad steps down to the basin
        for (let i = 0; i < 4; i++)
          k.box(20 - i * 0.6, 0.36 - i * 0.09, 1.1, 8.4, 0, 9.7 + i * 1.1, i % 2 ? toon(C.grey4) : stone);
      },
    );
    // lower yellow and rose houses after it, along the south side: for the view across the square
    for (const [x, z, yaw, w, tone, seed] of [
      [96, 40, -1.35, 30, "ochre", 71],
      [98, 72, -1.6, 34, "rose", 72],
      [84, 100, -2.2, 34, "chalk", 73],
    ] as const)
      house(
        k,
        { w, h: 13.5, tone, bays: Math.round(w / 5), dress: "hood", seed },
        { x, z, yaw, depth: 14, rise: 6.5, roof: seed % 2 ? "red" : "brown", chimneys: 2, per: 8, open: true },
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
    const wall = (xa: number, xb: number, za: number, zb: number, h = 4) => {
      const [w, d, x, z] = [xb - xa, zb - za, (xa + xb) / 2, (za + zb) / 2];
      k.box(w, h, d, x, 0, z, plaster, { worldUV: [8, 8] });
      k.box(w + 0.03, 0.8, d + 0.03, x, 0, z, toon(C.grey3));
      k.box(w + 0.3, 0.3, d + 0.4, x, h, z, tiles, { worldUV: [4, 4] });
      k.collide(x, z, w, d);
    };
    wall(YARD.x0, GATE_X - 3.2, LINE - 0.8, LINE);
    wall(GATE_X + 3.2, YARD.x1, LINE - 0.8, LINE);
    wall(YARD.x0, YARD.x0 + 0.8, YARD.back, LINE - 0.8, 5);
    // stone posts with balls, the iron arch and its lamp
    for (const s of [-1, 1]) {
      const x = GATE_X + s * 3.2;
      k.box(1.1, 5.4, 1.2, x, 0, LINE - 0.4, stone);
      k.box(1.4, 0.26, 1.5, x, 5.4, LINE - 0.4, pale);
      k.sphere(0.46, x, 6.1, LINE - 0.4, toon(C.grey4));
      k.collide(x, LINE - 0.4, 1.1, 1.2);
    }
    for (let i = 0; i <= 16; i++) {
      const a = (Math.PI * i) / 16;
      k.box(0.62, 0.13, 0.13, GATE_X - Math.cos(a) * 2.7, 5.5 + Math.sin(a) * 1.4, LINE - 0.4, iron, {
        rot: [0, 0, Math.atan2(Math.cos(a) * 1.4, Math.sin(a) * 2.7)],
      });
    }
    k.cyl(0.34, 0.22, 0.65, GATE_X, 6, LINE - 0.4, night ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
    k.cyl(0.06, 0.45, 0.3, GATE_X, 6.65, LINE - 0.4, iron, 4);
    // the leaves: open into the yard by day; at night one is thrown wide, one stands to
    k.push(GATE_X - 2.6, 0, LINE - 0.5, night ? 1.5 : 1.72, 1.75);
    S.gateLeaf(k, 1.45);
    k.pop();
    k.push(GATE_X + 2.6, 0, LINE - 0.5, night ? Math.PI - 0.12 : Math.PI - 1.72, 1.75);
    S.gateLeaf(k, 1.45);
    k.pop();
    if (night) k.collide(GATE_X + 1.35, LINE - 0.5, 2.5, 0.3);
    // the house rules in their frame, the post boxes, the bell board, the street's name
    board(T.houseRulesTexture(), GATE_X + 5.95, 2.2, LINE + 0.08, 0.72);
    k.box(2.2, 1.5, 0.3, GATE_X - 5.6, 1.5, LINE + 0.12, toon(C.wood2));
    for (let i = 0; i < 6; i++)
      k.box(
        0.58,
        0.58,
        0.06,
        GATE_X - 6.3 + (i % 3) * 0.7,
        1.63 + Math.floor(i / 3) * 0.68,
        LINE + 0.3,
        toon(C.brass2),
      );
    board(T.plateTexture("JÓKAI U."), GATE_X - 9.4, 2.9, LINE + 0.05, 1.3);

    // the wing: two storeys, a gallery with a thin black rail, the green door
    house(
      k,
      {
        w: 9.5,
        h: 12.6,
        ground: 6.4,
        tone: "grey",
        bays: 2,
        dress: "plain",
        joinery: C.wood4,
        pane: [2, 4],
        seed: 23,
        dark: true,
        openings: [{ x: 8, w: 1.8, h: 4.8, kind: "window" }],
      },
      { x: -36.75, z: YARD.back, depth: 9, rise: 4, roof: "brown", chimneys: 1 },
      night,
    );
    const z = YARD.back;
    k.box(9.5, 0.28, 1.7, -36.75, 6.1, z + 0.85, toon(C.grey3));
    k.box(9.5, 0.12, 0.12, -36.75, 8.1, z + 1.6, iron, { cast: false });
    for (let x = -41.3; x < -32; x += 0.55) k.box(0.08, 1.8, 0.08, x, 6.38, z + 1.6, iron, { cast: false });
    for (const x of [-41, -36.75, -32.6]) k.box(0.2, 0.2, 1.6, x, 5.8, z + 0.8, iron, { rot: [0.3, 0, 0] });
    k.box(1.5, 1.4, 0.1, -39.6, 6.7, z + 1.7, toon(C.red3));
    pot(-34, z + 0.9, 5, 1, 6.38);
    k.box(2.8, 4.4, 0.14, BACK_DOOR_X, 0, z + 0.06, stone);
    k.panel(2.2, 3.8, BACK_DOOR_X, 2.05, z + 0.16, flat(T.yardDoorTexture(night), true));
    k.box(3, 0.18, 1, BACK_DOOR_X, 0, z + 0.5, toon(C.grey3));
    k.push(BACK_DOOR_X, 3.9, z + 0.1, 0, 1.9);
    S.wallLantern(k, night);
    k.pop();

    // the pension: shutters, window boxes, three white pigeons over the door
    house(
      k,
      {
        w: 14.5,
        h: 13.4,
        ground: 6.8,
        tone: "white",
        bays: 3,
        dress: "shutters",
        pane: [2, 3.3],
        seed: 41,
        openings: [
          { x: 2.6, w: 2, h: 4.8, kind: "window" },
          { x: 11, w: 2.3, h: 4.7, kind: "door", frame: C.wood4 },
          { x: 6.6, w: 2, h: 4.8, kind: "window" },
        ],
      },
      { x: -48.75, z, depth: 9, rise: 5, chimneys: 2, relief: true },
      night,
    );
    k.box(9.95, 4.2, 0.16, PENSION_X - 2.9, 4.95, z + 0.7, toon(C.wood1));
    board(T.pigeonSignTexture(), PENSION_X - 2.9, 7.05, z + 0.8, 2);
    k.box(2.8, 0.2, 1, PENSION_X, 0, z + 0.5, toon(C.grey3));
    k.decal(2.2, 1.1, PENSION_X, 0.22, z + 0.6, toon(C.red2));

    // inside: the walnut, washing, bins, the pump, a bicycle
    k.push(-52, 0, -30, 0, 2.1);
    S.yardTree(k, 17);
    k.pop();
    k.prop("woodChair", -49, 0, -36.6);
    k.cyl(0.62, 0.54, 0.12, -47.4, 1.0, -36, toon(C.wood4), 10);
    k.cyl(0.12, 0.2, 1, -47.4, 0, -36, toon(C.wood2), 6);
    k.cyl(0.42, 0.28, 0.24, -47.4, 1.12, -36, toon(C.blue3), 10);
    for (const [dx, dz, c] of [
      [-0.14, -0.05, C.red4],
      [0.16, 0.05, C.brass2],
      [0, 0.16, C.red3],
    ] as const)
      k.sphere(0.14, -47.4 + dx, 1.4, -36 + dz, toon(c));
    k.collide(-47.4, -36, 1.1, 1.1);
    for (const [bz, hue] of [
      [-37.6, C.green2],
      [-35.8, C.blue1],
    ] as const) {
      k.box(1.3, 1.8, 1.3, -54.4, 0, bz, toon(hue));
      k.box(1.45, 0.2, 1.45, -54.4, 1.8, bz, toon(C.ink4));
      k.collide(-54.4, bz, 1.3, 1.3);
    }
    k.cyl(0.28, 0.36, 2.2, -34, 0, -30, toon(C.green1), 8);
    k.sphere(0.32, -34, 2.4, -30, toon(C.green1));
    k.box(0.8, 0.16, 0.16, -34.5, 1.7, -30, toon(C.green2));
    k.box(0.12, 1, 0.12, -33.5, 1.9, -30, toon(C.ink4), { rot: [0, 0, -0.6] });
    k.box(1.6, 0.4, 1.1, -34.9, 0, -30, toon(C.grey3));
    k.collide(-34.4, -30, 1.7, 1.1);
    k.push(-33.1, 0, -26.4, Math.PI / 2);
    k.prop("bicycle", 0, 0, 0, 0, { scale: 1.35, collide: true });
    k.pop();
    for (const [x, pz, s] of [
      [-41.6, z + 1, 1],
      [-33, z + 1, 4],
      [-51.6, z + 1, 7],
      [-45, -24.2, 8],
      [-54.6, -24.4, 9],
    ] as const)
      pot(x, pz, s, 1.5);
    // a washing line from the walnut to a post
    k.box(8.4, 0.03, 0.03, -48, 4.4, -32.6, toon(C.grey3), { cast: false });
    for (const [x, w, hue, h] of [
      [-50.2, 1.6, C.grey6, 1.8],
      [-48.4, 1.1, C.blue4, 1.3],
      [-46.6, 1.7, C.grey5, 2],
    ] as const)
      k.box(w, h, 0.06, x, 4.4 - h, -32.6, toon(hue));
    k.box(0.18, 4.6, 0.18, -43.8, 0, -32.6, toon(C.wood2));
    k.collide(-43.8, -32.6, 0.4, 0.4);
    // the yard's cat, on the step
    const fur = toon(C.ink4);
    k.sphere(0.32, BACK_DOOR_X - 1.6, 0.36, z + 1, fur, { squash: [1.3, 0.9, 1] });
    k.sphere(0.2, BACK_DOOR_X - 1.2, 0.66, z + 1.1, fur);
    for (const dx of [-0.1, 0.1]) k.cyl(0, 0.07, 0.18, BACK_DOOR_X - 1.2 + dx, 0.8, z + 1.1, fur, 3);
    // ivy over the wall
    const r = rng(9);
    for (let i = 0; i < 170; i++) {
      const x = YARD.x0 + 0.4 + r() * r() * 4.4;
      k.sphere(
        0.16 + r() * 0.2,
        x,
        4.2 - r() * r() * 3.2,
        LINE + 0.1,
        toon([C.green2, C.green3, C.green4][Math.floor(r() * 3)]!),
        {
          squash: [1, 0.8, 0.5],
        },
      );
    }
  }

  // ======================================================================
  // Jókai utca, going down to the south, and the houses that face the yard's wall
  // ======================================================================
  {
    const openings: Front["openings"] = [
      { x: 4, w: 3.4, kind: "shop", frame: C.wood2 },
      { x: 10, w: 2.2, kind: "door" },
      { x: 17, w: 3.4, kind: "shop", frame: C.green2 },
    ];
    for (const [w, z0, tone, h, seed, roof] of [
      [24, -20, "ochre", 14, 81, "red"],
      [22, -44, "chalk", 12.6, 82, "brown"],
      [26, -66, "rose", 14, 83, "red"],
    ] as const)
      house(
        k,
        { w, h, tone, bays: Math.round(w / 5), dress: "hood", seed, openings },
        { x: -68, z: z0 - w / 2, yaw: Math.PI / 2, depth: 14, rise: 6.5, roof, chimneys: 2, per: seed > 81 ? 8 : 16 },
        night,
      );
    for (const [w, z0, tone, h, seed, roof] of [
      [22, -49.5, "yellow", 13.4, 85, "old"],
      [28, -71.5, "grey", 14, 86, "red"],
    ] as const)
      house(
        k,
        { w, h, tone, bays: Math.round(w / 5), dress: "plain", seed, openings },
        { x: YARD.x0, z: z0 - w / 2, yaw: -Math.PI / 2, depth: 13, rise: 6, roof, chimneys: 1, per: 8 },
        night,
      );
    house(
      k,
      { w: 28, h: 13, tone: "cream", bays: 5, dress: "hood", seed: 87, openings },
      { x: -64, z: -112, yaw: 0.25, depth: 12, rise: 6, roof: "brown", chimneys: 1, per: 8, open: true },
      night,
    );
    // the row that closes the south-west
    house(
      k,
      { w: 36, h: 14.2, tone: "rose", bays: 7, dress: "hood", seed: 88, openings },
      { x: -81, z: -6, yaw: 0.8, depth: 14, rise: 7, roof: "red", chimneys: 3, open: true },
      night,
    );
    // cars along the end of the square, a chain between iron posts
    for (const [x, z, turn] of [
      [-63.5, -13, 1.5],
      [-63.8, -4.2, 1.64],
      [-63.4, 4.6, 1.55],
    ]) {
      k.push(x!, 0, z!, turn);
      k.prop("car", 0, 0, 0, 0, { scale: 1.55 });
      k.pop();
    }
    for (let z = LINE + 1; z < NEAR + 12; z += 3.6) k.cyl(0.2, 0.26, 1.5, WEST - 0.6, 0, z, iron, 8);
    k.box(0.09, 0.09, NEAR + 12 - LINE, WEST - 0.6, 1.05, (LINE + NEAR + 12) / 2, iron);
    k.collide(WEST - 1.4, -7, 2, 36);
    k.collide(WEST - 2, LINE - 0.5, 8, 1.4);
  }

  // ======================================================================
  // On the square
  // ======================================================================
  const ring = cutout(T.treeRingTexture(6));
  {
    // the rock fountain: at its real size a man could lie down along either sheet
    const at = { x: 37, z: -8.5 };
    const s = 2.2;
    k.decal(6 * s, 3.4 * s, at.x, 0.04, at.z, cutout(T.crustTexture(s)));
    k.push(at.x, 0, at.z, 0, s);
    S.rockFountain(k, cutout(T.crustTexture(1)), false);
    k.pop();
    // its channel, aslant to the paving, down to the basin at the foot of the steps
    k.push(0, 0, 0, 0, 1.6);
    S.channel(k, (at.x + 1.5) / 1.6, (at.z + 1) / 1.6, 52.4 / 1.6, 2.2 / 1.6);
    k.pop();
    k.push(55, 0, 3.4, Math.PI, 1.6);
    S.basin(k, 4.8, 4);
    k.pop();
    k.collide(62, 2, 5, 16);

    // the linden, a tall narrow cone, between fountain and terrace
    k.push(49, 0, -7, 0, 2.5);
    S.linden(k, 88, cutout(T.treeRingTexture(2.6)));
    k.pop();
    k.decal(6, 6, 49, 0.045, -7, ring);
    // clipped globe trees in their rings of white rays
    for (const [x, z, seed] of [
      [-27.5, -11, 5],
      [16.5, -14.5, 6],
      [-50, -15.5, 7],
      [-29.5, 2, 8],
    ] as const) {
      k.decal(4.4, 4.4, x, 0.035, z, cutout(T.treeRingTexture(4.4)));
      k.push(x, 0, z, 0, 1.8);
      S.globeTree(k, seed, cutout(T.treeRingTexture(2.6)));
      k.pop();
    }
    // the pierced wedge of stone by the corner
    k.push(13, 0, -17.2, 0.12, 1.9);
    S.wedgeStone(k);
    k.pop();

    // the bench everybody knows, and two more, with the big clay pots
    for (const [x, z, turn] of [
      [-1, -10, 0],
      [27.5, -17.5, 0.1],
      [-22, -11.4, 0],
    ] as const) {
      k.push(x, 0, z, turn);
      P.bench(k, 3.4);
      k.pop();
    }
    for (const [x, z, seed, scale] of [
      [2.2, -10.2, 71, 2.2],
      [3.9, -9.2, 72, 1.7],
      [-4.3, -10.4, 73, 1.9],
      [44.4, -11.5, 74, 2],
      [30.6, -17.4, 75, 2],
    ] as const)
      pot(x, z, seed, scale);

    // café terrace: five tables, two of them braving it
    for (const [x, z, turn] of [
      [-15, -17, 0.3],
      [-10.6, -17.6, -0.4],
      [-6.2, -16.8, 0.2],
      [-12.6, -13.6, 0.1],
      [-8, -13.4, -0.2],
    ] as const) {
      k.prop("cafeTable", x, 0, z, 0, { collide: true });
      for (const sx of [-1, 1]) k.prop("cafeChair", x + sx * 1.15, 0, z, -sx * (Math.PI / 2) + turn);
      k.cyl(0.09, 0.07, 0.17, x + 0.2, 1.4, z + 0.1, toon(C.grey6), 7);
      k.cyl(0.16, 0.16, 0.03, x + 0.2, 1.4, z + 0.1, stone, 9);
    }
    k.box(0.1, 2.6, 0.1, -20.4, 0, -15.5, toon(C.wood5), { rot: [-0.18, 0, 0] });
    k.box(0.1, 2.6, 0.1, -18.6, 0, -15.5, toon(C.wood5), { rot: [-0.18, 0, 0] });
    k.push(-19.5, 1.75, -15.2);
    k.panel(2.2, 2.6, 0, 0, 0, flat(T.chalkboardTexture(), true), { rot: [-0.18, 0, 0] });
    k.pop();
    k.collide(-19.5, -15.5, 2.2, 0.8);

    // stone balls that keep the carts out of the street
    for (const x of [15.4, 19.8, 24.4]) {
      k.cyl(0.5, 0.56, 0.5, x, 0, LINE - 1, toon(C.grey4), 10);
      k.sphere(0.58, x, 0.75, LINE - 1, stone);
      k.collide(x, LINE - 1, 1.1, 1.1);
    }
    k.prop("bicycle", 23.4, 0, -19.4, 0.3, { scale: 1.35, collide: true });
    k.prop("bicycle", GATE_X - 10.6, 0, LINE + 0.8, 0, { scale: 1.35, collide: true });
    // his car, let in as far as the wall
    k.prop("car", -48.5, 0, -8, 0, { scale: 1.55, collide: true });

    // a drain of setts and iron all along the square, and what the thaw has left standing
    k.decal(118, 1.1, 1, 0.02, 2.6, S.laid(C.grey4, 1));
    k.decal(118, 0.34, 1, 0.024, 2.6, S.laid(C.grey1, 2));
    for (let x = -57; x < 59; x += 4) {
      k.decal(1.6, 0.5, x, 0.028, 2.6, S.laid(C.ink4, 3));
      for (let i = 0; i < 5; i++) k.decal(0.1, 0.42, x - 0.6 + i * 0.3, 0.032, 2.6, S.laid(C.grey2, 4));
    }
    for (const [x, z, w, seed, turn] of [
      [-2.5, 0.4, 6, 1, 0.2],
      [13, 5.6, 7, 2, -0.3],
      [29, 0.6, 5, 3, 0.4],
      [44, 7, 7, 1, 0],
      [-18, 5, 7, 3, -0.2],
      [-34, 0.2, 6, 2, 0.3],
      [-46, 7.4, 6, 1, -0.4],
      [2, 10.4, 6, 3, 0.1],
      [-29, 11.6, 7, 2, 0.2],
      [30, 11.4, 6, 1, 0.5],
    ] as const)
      k.decal(w, w * 0.45, x, 0.036, z, cutout(T.puddleTexture(w, seed, night)), { rot: [0, 0, turn] });
    // low slabs to sit on, and pots, past the line where one turns back
    for (const [x, z] of [
      [-40, 13],
      [-8, 13.4],
      [21, 13],
      [50, 13.4],
    ] as const) {
      k.box(4.6, 0.8, 1.2, x, 0, z, stone);
      k.box(4.7, 0.05, 1.3, x, 0.8, z, pale, { cast: false });
      pot(x + 3.6, z, Math.round(x) + 200, 1.5);
    }
    S.leaves(k, -6, 12.4, 9, 1.4, 50, 404);
    S.leaves(k, 23, 11.8, 8, 1.4, 44, 405);

    // the near side: two shallow steps down, and the posts and chain along them
    k.box(150, 0.03, 0.6, 0, 0, NEAR + 0.5, pale, { cast: false });
    k.box(150, 0.02, 0.5, 0, 0, NEAR + 1.4, stone, { cast: false });
    k.collide(0, NEAR + 0.6, 160, 2);

    for (const [x, z, turn] of [
      [30, -3.2, 0.6],
      [31.4, -2.4, 2.6],
      [29, -1.4, 4.1],
      [6, -14.2, 1.2],
      [-3.4, -4, 5.3],
      [41, 1, 3.3],
    ] as const) {
      k.push(x, 0, z, 0, 1.15);
      S.pigeon(k, turn);
      k.pop();
    }
    S.leaves(k, 10, LINE + 0.8, 8, 0.8, 40, 401);
    S.leaves(k, -30, LINE + 0.7, 6, 0.8, 34, 402);
    S.leaves(k, 49, -6.4, 7, 5, 60, 403);
  }

  // ======================================================================
  // People: the square is never empty by day
  // ======================================================================
  const movers: Mover[] = [];
  if (!night) {
    const stand = (
      who: Parameters<typeof extra>[1]["who"],
      x: number,
      z: number,
      yaw: number,
      recolor?: [string, string][],
    ) => {
      extra(k, { who, x, z, yaw, pose: "stand", recolor });
      if (z > -52) k.collide(x, z, 0.8, 0.8);
    };
    stand("juror", 29.6, -12.6, 1.4);
    stand("coroner", 31.2, -12.4, -1.5);
    stand("cleaner", 45.5, -17.8, -2.4);
    stand("juror", 17.2, -39, 0.3);
    stand("coroner", 22.8, -49, 3);
    stand("cleaner", 18.8, -62, 0.2);
    stand("juror", 21.6, -74, 3.1);
    stand("coroner", 19, -86, 0);
    stand("cleaner", 60, -34, 0.4);
    stand("juror", 61.6, -35, -1);
    stand("coroner", 58.4, -56, 0);
    stand("juror", -61, -40, 0.2);
    stand("cleaner", -63.4, -58, 3);
    // somebody over a coffee
    extra(k, { who: "pensioner", x: -11.75, z: -17.6, yaw: Math.PI / 2 - 0.4, pose: "sit" });
    extra(k, { who: "youth", x: -5.05, z: -16.8, yaw: -Math.PI / 2 + 0.3, pose: "sit" });
    movers.push(
      walker("juror", [-26, -15.5], [20.5, -18.6], { speed: 2.4, offset: 4, rest: 4 }),
      walker("cleaner", [52, -18], [8, -4.5], { speed: 2.1, offset: 30, rest: 3 }),
      walker("coroner", [19.2, -54], [19.2, -26], { speed: 2.3, offset: 11, rest: 5 }),
      walker("youth", [58, -44], [40, -15.5], { speed: 2.7, offset: 2, rest: 6 }),
      walker("juror", [-52, -17.6], [-26, -18.4], { speed: 2.2, offset: 17, rest: 7 }),
      pigeonMover(33, -1, 5),
      pigeonMover(28, -5, 8),
      pigeonMover(4, -6, 11),
      plume(-6, 26, -31, { height: 9, lean: 2, seed: 2, ink: C.grey6, size: 3 }),
      plume(36, 24, -28, { height: 9, lean: 2, seed: 7, ink: C.grey6, size: 3 }),
    );
  }

  // ======================================================================
  // Spots and spawns
  // ======================================================================
  k.spot("shop_door", DOOR_X, 2.4, LINE + 0.8, { reach: 4 });
  k.spot("shop_window", WINDOW_X + 0.4, 2.4, LINE + 0.8, { reach: 3.6 });
  k.spot("cafe", -12.4, 2, -15.4, { reach: 4 });
  k.spot("barista", -17.2, 0, -19.6, { face: 0.5 });
  k.spot("caretaker", GATE_X - 4, 0, LINE + 2.6, { face: 0.45, reach: 3.6 });
  k.spot("gate", GATE_X + 1.6, 2.4, LINE - 0.2, { reach: 4 });
  k.spot("courtyard_door", BACK_DOOR_X, 2.4, YARD.back + 0.8, { reach: 3.6 });
  k.spot("pension_door", PENSION_X, 2.4, YARD.back + 0.8, { reach: 3.6 });
  k.spot("pensioner", -49, 0, -36.5, { face: 0.25, reach: 3.4 });
  k.spot("bench", -1, 1.7, -9.7, { reach: 3 });
  k.spot("fountain", 36, 1.2, -7.5, { reach: 6 });
  k.spot("car", -47, 2.2, -7.4, { reach: 4.6 });
  k.spot("elephant", 60.6, 8.6, -15.6, { reach: 6.5 });
  k.spot("exit", 61, 1.4, -44, { reach: 5 });

  // ======================================================================
  // Light
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(-2, 0, -16);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(SUN, 190),
    target: aim,
    color: night ? "#7f9fe0" : "#ffd9a6",
    intensity: night ? 0.95 : 5,
    distance: 0,
    decay: 0,
    angle: 0.42,
    shadow: true,
    shadowMap: 2048,
    shadowFar: 300,
  });
  const lamp = (x: number, y: number, z: number, intensity: number, distance: number, seed: number, shadow = false) =>
    k.lights.push({
      kind: "point",
      pos: v(x, y, z),
      color: "#ffc27a",
      intensity,
      distance,
      decay: 1.3,
      flicker: "bulb",
      seed,
      shadow,
    });
  if (night) {
    // the one lamp on the square, on the wall of No. 2; over the gate; over the back door
    lamp(31.6, 6.4, -20.6, 60, 42, 1);
    lamp(GATE_X, 5.4, LINE + 1.4, 22, 22, 4);
    lamp(BACK_DOOR_X, 4, YARD.back + 2.2, 22, 20, 7, true);
  } else {
    // warmth out of the café
    k.lights.push({
      kind: "point",
      pos: v(-11.5, 3.2, -19.6),
      color: "#ffb765",
      intensity: 14,
      distance: 12,
      decay: 1.4,
    });
  }

  // ======================================================================
  // The houses at our back, never seen: their roofs lay the near half of the
  // square in shade, and let the sun through where a street comes in
  // ======================================================================
  const behind = unseen((u) => {
    // height decides how far the shade reaches: 36 to about ten units short of the shop
    let x = -170;
    for (const [w, h, chimney] of [
      [44, 38, 6],
      [26, 41, -7],
      [31, 36, 5],
      [14, 8, 0],
      [21, 39, -5],
      [14, 9, 0],
      [21, 37, 4],
      [14, 8, 0],
      [22, 39, 6],
      [11, 9, 0],
      [40, 38, 9],
    ] as const) {
      u.box(w, h, 1.5, x + w / 2, 0, 33, toon(C.ink1));
      if (chimney) u.box(1.8, h + 4, 1.8, x + w / 2 + chimney, 0, 33, toon(C.ink1));
      x += w;
    }
    // bare trees in the gaps, for their shadows on the paving
    for (const [tx, seed] of [
      [-52, 21],
      [-17.5, 22],
      [17.5, 23],
      [51, 24],
    ] as const) {
      u.push(tx, 0, 17, 0, 4.6);
      S.yardTree(u, seed);
      u.pop();
    }
  });

  // turned inside out, so that the depth pass sees it too: what has no depth the composite takes for the void
  const dome = new THREE.CylinderGeometry(T.SKY.r, T.SKY.r, T.SKY.h, 64, 1, true).scale(-1, 1, 1);
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ map: T.skyTexture(night) }));
  sky.position.set(0, T.SKY.h / 2 - T.SKY.foot, -10);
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
      default: { x: 6, z: -8.5, yaw: Math.PI },
      courtyard: { x: BACK_DOOR_X, z: YARD.back + 2.6, yaw: 0 },
      gate: { x: GATE_X, z: LINE + 4, yaw: Math.PI },
      car: { x: -44, z: -12, yaw: Math.PI / 2 },
    },
    camera: OUTDOORS,
    cameraBounds: { minX: -45, maxX: 46, minZ: -53, maxZ: -2 },
    views: { arrival: { pos: v(12, 17, 11), target: v(61, 4.5, -11), fov: 47 } },
    ambience: night ? "night" : "square",
    fill: night
      ? { sky: "#3a4c8c", ground: "#1e1630", intensity: 2.0 }
      : { sky: "#a9b4d8", ground: "#6b5a60", intensity: 3.0 },
    smoke: night ? [] : [v(-10.4, 1.7, -17.5)],
    animate: (t) => {
      for (const m of movers) m.update(t);
    },
  };
};
