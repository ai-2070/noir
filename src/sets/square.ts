/**
 * ch09 / ch10 — Jókai tér in February 2014 and the yard behind the shop. The
 * plan is the real one, traced on a satellite picture, at 80 per cent: a funnel
 * between two houses. The play camera looks west (set -z = west, +x = north):
 *
 *        Jókai utca   the yard   Ferencesek utcája 1        Ferencesek
 *        going south  and gate   café · shop, slanting back  utcája, west
 *                                       trees                  \
 *                               fountain, channel               No. 2 and
 *        road arm,   basin                                      its neighbours,
 *        going east     terrace of the Elephant House           to Széchenyi tér
 *
 * The Elephant House faces the shop, so it stands behind the camera and is not
 * drawn while one walks; nor is the row south of the road arm, which would hide
 * Jókai utca. Both still throw their shadows, and both are there in the two
 * views that turn round: `arrival`, east from beside the shop, and `elephant`,
 * close to the corner.
 *
 * The yard, gate, pension and café are invented; the rest follows
 * docs/reference/pecs.md, "Jókai tér on its own plan".
 *
 * Variant: any name containing "night" is the night dressing for ch10.
 */
import * as THREE from "three";
import type { FxDef, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { OUTDOORS } from "./outdoors";
import { car, unseen, walker, type Mover } from "./pecs-centre-parts";
import * as P from "./props";
import { breaths, hanging, meltwater, runningLeaves, valance } from "./square-air";
import { bentHouse, between, flankTexture, house, strip, tilesTexture, type Front, type Ground } from "./square-fronts";
import * as S from "./square-parts";
import * as T from "./square-textures";

const WHITE = "#ffffff";

/** Units to a metre on this square: four fifths of life size. */
const M = 1.416;
/** A point of the plan, in metres east and south of the north corner of the shop's house. */
export const plan = (east: number, south: number): Ground => ({ x: 10.5 - south * M, z: -40.6 + east * M });

/** The house fronts, traced; each runs left to right for whoever looks at it from the street. */
export const OUTLINE = {
  /** No. 1 along the square, from Jókai utca to the corner, then along Ferencesek utcája. */
  shop: [plan(12.5, 29.4), plan(8.4, 19.2), plan(5.6, 12.5), plan(2.8, 4.4), plan(0, 0)],
  /** The south side of Ferencesek utcája, going west. */
  streetSouth: [plan(0, 0), plan(-29, 0.8)],
  /** Its north side, from the west round to Széchenyi tér. */
  streetNorth: [
    plan(-26, -7),
    plan(-7, -10.5),
    plan(3, -11),
    plan(11, -14),
    plan(22.5, -15),
    plan(32, -19),
    plan(41.5, -23),
  ],
  elephantNorth: [plan(51, -23), plan(44, -19.5), plan(32, -9.6)],
  elephantWest: [plan(32, -9.6), plan(37, 9.2)],
  elephantSouth: [plan(37, 9.2), plan(74, 10.5)],
  /** The south row on the road arm, and round the corner on Jókai utca. */
  rowNorth: [plan(75, 22), plan(20.5, 22.7)],
  rowWest: [plan(20.5, 22.7), plan(16.4, 47.4)],
  /** The west side of Jókai utca. */
  lane: [plan(10.2, 47.4), plan(10.8, 37.6), plan(12.5, 29.4)],
} satisfies Record<string, Ground[]>;

/** What the thaw has left standing: place, width, seed, turn. */
const PUDDLES = [
  [-7, -20, 4.4, 1, 0.2],
  [8.6, -11.6, 5, 2, -0.5],
  [-13, -9, 4.6, 3, 0.3],
  [27, -12.6, 4, 1, 0.8],
  [22, -34, 4, 3, 0.4],
  [-26, -20.6, 4, 2, 0.1],
] as const;

const LINDEN = { x: 6, z: -5.6 };

/** The lantern that burns at night, at the corner of the ochre house in Ferencesek utcája. */
const LAMP = before(between(OUTLINE.streetNorth[1]!, OUTLINE.streetNorth[2]!), 13.35, 0.06);

/** The last stretch of No. 1's front, by Jókai utca, is the yard's wall with the gate. */
const YARD_W = 11;
/** The yard itself runs straight back from its slanting wall: its left back corner. */
const YARD = { x: -32, z: -35 };

const SUN = new THREE.Vector3(-0.55, 0.55, 0.62).normalize();

/** A point before a front: `along` it from its left end, `out` from the wall. */
function before(f: { x: number; z: number; yaw: number; w: number }, along: number, out: number): Ground {
  const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)];
  const l = along - f.w / 2;
  return { x: f.x + l * c + out * s, z: f.z - l * s + out * c };
}

const shops = (w: number, a: string, b: string): Front["openings"] => [
  { x: w * 0.2, w: 2.8, kind: "shop", frame: a },
  { x: w * 0.5, w: 1.7, kind: "door", frame: C.wood3 },
  { x: w * 0.8, w: 2.8, kind: "shop", frame: b },
];

export const buildSquare: SetBuilder = (variant) => {
  const night = variant.includes("night");
  const k = new Kit();
  const movers: Mover[] = [];
  /** Tops of the chimneys that have a fire under them. */
  const fires: THREE.Vector3[] = [];
  /** What is there only when the eye has turned round. */
  const far = new Kit();
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  const cutout = (map: THREE.Texture) => {
    const m = flat(map);
    m.alphaTest = 0.5;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -8;
    return m;
  };
  /** A lettered board flat on a wall, in the frame of that wall; `s` scales its texels. */
  const board = (map: THREE.Texture, x: number, y: number, z: number, s = 1, lit = true) => {
    const img = map.image as HTMLCanvasElement;
    k.panel((img.width / 16) * s, (img.height / 16) * s, x, y, z, flat(map, lit));
  };
  const pot = (at: Ground, seed: number, scale = 1.2, y = 0) => {
    k.push(at.x, y, at.z);
    S.pot(k, seed, scale, true);
    k.pop();
    if (y === 0) k.collide(at.x, at.z, scale * 0.7, scale * 0.7);
  };
  const stone = toon(C.grey5);
  const pale = toon(C.grey6);
  const iron = toon(C.ink3);
  /** Iron posts with a chain between two points, and the end of the walk. */
  const chain = (a: Ground, b: Ground) => {
    const f = between(a, b);
    k.push(f.x, 0, f.z, f.yaw);
    const n = Math.max(2, Math.round(f.w / 2));
    for (let i = 0; i <= n; i++) k.cyl(0.13, 0.17, 0.95, -f.w / 2 + (i * f.w) / n, 0, 0, iron, 8);
    k.box(f.w, 0.06, 0.06, 0, 0.68, 0, iron);
    k.pop();
    strip(k, before(f, 0, 0.3), before(f, f.w, 0.3), 0.6);
  };

  const O = OUTLINE;
  const [p5, p4, p3, p2, p1] = O.shop as [Ground, Ground, Ground, Ground, Ground];
  const wallLine = between(p5, p4);
  /** Where the yard's wall ends and the house begins. */
  const q = before(wallLine, YARD_W, 0);
  const yardFront = between(p5, q);
  const west = [between(q, p3), between(p3, p2), between(p2, p1)] as const;
  void p4;

  // ======================================================================
  // Ground: it runs on to the skyline on every side, in pieces that meet
  // ======================================================================
  {
    const street = flat(T.streetTexture());
    const [x0, x1, z0, z1] = [-23, 46, -44, 18];
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, flat(T.limestoneTexture()), { worldUV: [20, 20] });
    k.decal(300, 110, 0, 0, z0 - 55, street, { worldUV: [16, 16] });
    k.decal(300, 120, 0, 0, z1 + 60, street, { worldUV: [16, 16] });
    k.decal(127, z1 - z0, x0 - 63.5, 0, (z0 + z1) / 2, street, { worldUV: [16, 16] });
    k.decal(104, z1 - z0, x1 + 52, 0, (z0 + z1) / 2, street, { worldUV: [16, 16] });
  }
  /** A strip of flat stone or paint along a line of the plan, `off` to the right of it. */
  const band = (a: Ground, b: Ground, off: number, w: number, ink: string, layer: number, kerb = false) => {
    const f = between(a, b);
    k.push(f.x, 0, f.z, f.yaw);
    k.decal(f.w, w, 0, 0.008 * layer, off, S.laid(ink, layer));
    if (kerb) k.box(f.w, 0.08, 0.18, 0, 0, off + w / 2, stone);
    k.pop();
  };
  // pavements along Ferencesek utcája and Jókai utca, the drain down the middle of the street
  band(O.streetSouth[0]!, O.streetSouth[1]!, 0.7, 1.4, C.grey4, 1, true);
  band({ x: 9.4, z: -82 }, { x: 5, z: -120 }, 0.7, 1.4, C.grey4, 1);
  band(O.streetNorth[0]!, O.streetNorth[1]!, 0.7, 1.4, C.grey4, 1, true);
  band({ x: 15.5, z: -78 }, { x: 17.6, z: -44 }, 0, 0.5, C.grey4, 1);
  band({ x: 15.5, z: -78 }, { x: 17.6, z: -44 }, 0, 0.14, C.grey1, 2);
  band(O.lane[0]!, O.lane[1]!, 0.8, 1.6, C.grey4, 1, true);
  band(O.lane[1]!, O.lane[2]!, 0.8, 1.6, C.grey4, 1, true);
  band({ x: -120, z: -27.6 }, O.lane[0]!, 0.8, 1.6, C.grey4, 1);
  {
    // the pavement before the south row, and the asphalt of the road arm
    const f = between(O.rowWest[1]!, O.rowWest[0]!);
    k.push(f.x, 0, f.z, f.yaw);
    k.decal(f.w, 1.6, 0, 0.008, -0.8, S.laid(C.grey4, 1));
    k.box(f.w, 0.08, 0.18, 0, 0, -1.6, stone);
    k.pop();
    k.decal(9, 32, -16.6, 0.01, 4, S.laid(C.grey2, 1));
    k.box(0.2, 0.08, 28, -12, 0, 2, stone);
    // a crossing where the road arm meets Jókai utca
    for (let i = 0; i < 6; i++) k.decal(0.75, 3.2, -20.2 + i * 1.45, 0.022, -9.6, S.laid(C.grey5, 3));
    k.decal(9, 0.2, -16.6, 0.02, -12, S.laid(C.grey5, 2));
  }
  // the ten metres of tram rail left lying at the street's mouth
  {
    const f = between({ x: 16.4, z: -52 }, { x: 18.6, z: -38 });
    k.push(f.x, 0, f.z, f.yaw);
    for (const off of [-1, 1]) {
      k.decal(f.w, 0.15, 0, 0.03, off, S.laid(C.blue3, 3));
      k.decal(f.w, 0.08, 0, 0.034, off + 0.12, S.laid(C.ink4, 4));
    }
    k.pop();
  }
  // manholes, dark in the paving, as in every photograph
  for (const [x, z] of [
    [-13, -22],
    [2, -15.6],
    [23.4, -30],
    [14, -33],
  ] as const) {
    k.add(new THREE.CircleGeometry(0.55, 12), x, 0.02, z, S.laid(C.ink5, 2), {
      rot: [-Math.PI / 2, 0, 0],
      cast: false,
    });
    for (let i = 0; i < 3; i++) k.decal(0.66, 0.09, x, 0.03, z - 0.22 + i * 0.22, S.laid(C.grey2, 3));
  }

  // ======================================================================
  // Ferencesek utcája 1: the café, the shop near the corner, and round it
  // ======================================================================
  /** Along the front of the middle length, from its left end. */
  const door = 6.7;
  const window = 9.55;
  {
    const no1: Omit<Front, "w"> = {
      h: 11,
      // room for the name between the shutters and the string course
      ground: 5.9,
      tone: "cream",
      bays: 4,
      dress: "hood",
      aprons: true,
      rustic: true,
      joinery: C.grey5,
      dark: true,
      seed: 5,
    };
    const pots = bentHouse(
      k,
      [q, p3, p2, p1, before(between(p1, O.streetSouth[1]!), 14, 0)],
      [
        { ...no1, bays: 5, openings: [{ x: 13.2, w: 1.9, h: 3.8, kind: "roller" }] },
        { ...no1, seed: 6, openings: [{ x: 2.6, w: 1.6, h: 4.2, kind: "window" }] },
        {
          ...no1,
          bays: 2,
          seed: 7,
          openings: [
            { x: 1.9, w: 1.6, h: 4.2, kind: "window" },
            { x: 5.4, w: 1.6, h: 4.2, kind: "window" },
          ],
        },
        { ...no1, seed: 8, openings: shops(14, C.green2, C.red2) },
      ],
      { depth: 10, rise: 4.2, hip: [4.5, 0], straight: [true, false], chimneys: 6, relief: true },
      night,
      (i, w) => {
        const x0 = -w / 2;
        const z = 0.04;
        if (i === 0) {
          // the café: a door, two wide windows, a green board over them
          const green = toon(C.green2);
          k.box(9.6, 4.1, 0.1, x0 + 5.3, 0, z, toon(C.green1));
          k.box(1.7, 3.6, 0.08, x0 + 1.5, 0.08, z + 0.06, green);
          k.box(1.2, 2.1, 0.04, x0 + 1.5, 1.2, z + 0.11, toon(night ? C.ink2 : C.wood4));
          k.box(0.08, 0.36, 0.08, x0 + 2.1, 1.35, z + 0.15, toon(C.brass3));
          for (const x of [4.5, 8.2]) {
            k.panel(3.3, 2.85, x0 + x, 2.25, z + 0.09, flat(T.cafeWindowTexture(night), !night));
            k.box(3.5, 0.1, 0.22, x0 + x, 0.76, z + 0.1, green);
          }
          k.box(9.8, 0.38, 0.45, x0 + 5.3, 3.95, z + 0.2, toon(C.green3));
          board(T.fasciaTexture("KÁVÉZÓ", C.grey6, C.green2), x0 + 5.6, 5.05, z + 0.1, 1.5);
          k.push(x0 + 11.4, 3.7, z, 0, 1.45);
          S.wallLantern(k, false);
          k.pop();
          k.box(0.16, 10.2, 0.16, x0 + 0.25, 0, z + 0.06, toon(C.grey2));
        } else if (i === 1) {
          // the shop's door and window are the ones of the room inside, shutters run up into their boxes
          const wood = toon(C.wood2);
          const [dx, wx] = [x0 + door, x0 + window];
          k.box(2.7, 4.2, 0.08, dx, 0, z, toon(C.grey4));
          k.box(3, 3.4, 0.08, wx, 0.8, z, toon(C.grey4));
          k.panel(2.2, 3.6, dx, 1.88, z + 0.09, flat(T.shopDoorTexture(), true));
          k.panel(2.55, 2.7, wx, 2.35, z + 0.09, flat(T.shopWindowTexture(night), true));
          for (const s of [-1, 1]) {
            k.box(0.18, 3.7, 0.22, dx + s * 1.18, 0, z + 0.07, wood);
            k.box(0.14, 2.8, 0.22, wx + s * 1.34, 0.95, z + 0.07, wood);
          }
          for (const [x, n] of [
            [dx, 2.7],
            [wx, 2.95],
          ] as const)
            k.box(n, 0.36, 0.3, x, 3.7, z + 0.1, toon(C.grey1));
          k.box(2.9, 0.13, 0.4, wx, 0.84, z + 0.12, stone);
          k.box(2.5, 0.13, 0.65, dx, 0, z + 0.3, stone);
          // the name in dark letters straight on the wall
          board(T.fasciaTexture("ANTIKVÁRIUM", C.wood1, C.grey6, C.grey6), x0 + 7.5, 4.95, z + 0.03, 2, false);
          k.push(x0 + 1, 3.7, z, 0, 1.45);
          S.wallLantern(k, false);
          k.pop();
        } else if (i === 2) k.box(0.16, 10.2, 0.16, x0 + w - 0.2, 0, z + 0.06, toon(C.grey2));
      },
    );
    fires.push(pots[1]!, pots[3]!);
    pot(before(west[1], door - 2, 0.8), 31, 1.1);
    // the café's valance under its green ledge, and its sign on a bracket
    {
      const at = before(west[0], 5.3, 0.5);
      movers.push(valance(new THREE.Vector3(at.x, 3.97, at.z), west[0].yaw, 9.7, 0.62, [C.grey6, C.green3]));
      const arm = before(west[0], 10.75, 0.75);
      k.push(before(west[0], 10.75, 0).x, 0, before(west[0], 10.75, 0).z, west[0].yaw);
      k.box(0.08, 0.08, 1.4, 0, 5.5, 0.7, iron, { cast: false });
      k.box(0.06, 0.06, 0.9, 0, 5.25, 0.4, iron, { rot: [0.7, 0, 0], cast: false });
      k.pop();
      movers.push(
        hanging(new THREE.Vector3(arm.x, 5.46, arm.z), west[0].yaw + 0.5, "z", 0.3, 3, (h) => {
          for (const x of [-0.4, 0.4]) h.box(0.04, 0.22, 0.04, x, -0.22, 0, iron, { cast: false });
          h.box(1.4, 1.4, 0.08, 0, -1.6, 0, toon(C.green1));
          const face = flat(T.cupSignTexture(), !night);
          h.panel(1.4, 1.4, 0, -0.9, 0.05, face);
          h.panel(1.4, 1.4, 0, -0.9, -0.05, face, { rot: [0, Math.PI, 0] });
        }),
      );
    }
    if (!night) {
      // the thaw runs off the tiles the whole length of the front
      const drips: Ground[] = [];
      for (const [i, seg] of west.entries())
        for (let a = 0.9 + i * 0.3; a < seg.w - 0.4; a += 1.55) drips.push(before(seg, a, 0.72));
      movers.push(meltwater(drips, 11, 12));
    }
  }

  // ======================================================================
  // The yard: wall and gate on the line of the front, the shop's rear wing
  // with the back door, the pension
  // ======================================================================
  const Y = (x: number, z: number) => before(yardFront, x, z);
  /** Inside, from the left back corner. */
  const I = (x: number, z: number): Ground => ({ x: YARD.x + x, z: YARD.z + z });
  const GATE = 5.4;
  const HALF = 2.3;
  const BACK_DOOR = 8.8;
  const PENSION = 2.9;
  {
    const plaster = flat(flankTexture("chalk", 51));
    const tiles = flat(tilesTexture("old"));
    k.push(yardFront.x, 0, yardFront.z, yardFront.yaw);
    const x0 = -YARD_W / 2;
    k.decal(YARD_W, 4, 0, 0.015, -2, flat(T.yardTexture()), { worldUV: [4, 4] });
    const wall = (xa: number, xb: number, za: number, zb: number, h = 2.9) => {
      const [w, d, x, z] = [xb - xa, zb - za, x0 + (xa + xb) / 2, (za + zb) / 2];
      k.box(w, h, d, x, 0, z, plaster, { worldUV: [8, 8] });
      k.box(w + 0.03, 0.5, d + 0.03, x, 0, z, toon(C.grey3));
      k.box(w + 0.2, 0.2, d + 0.26, x, h, z, tiles, { worldUV: [4, 4] });
    };
    wall(0, GATE - HALF, -0.5, 0);
    wall(GATE + HALF, YARD_W, -0.5, 0);
    // stone posts with balls, the iron arch and its lamp
    for (const s of [-1, 1]) {
      const x = x0 + GATE + s * HALF;
      k.box(0.7, 3.8, 0.8, x, 0, -0.25, stone);
      k.box(0.9, 0.17, 1, x, 3.8, -0.25, pale);
      k.sphere(0.29, x, 4.23, -0.25, toon(C.grey4));
      k.collide(x, -0.25, 0.7, 0.8);
    }
    for (let i = 0; i <= 14; i++) {
      const a = (Math.PI * i) / 14;
      k.box(0.5, 0.09, 0.09, x0 + GATE - Math.cos(a) * 2, 3.9 + Math.sin(a) * 0.9, -0.25, iron, {
        rot: [0, 0, Math.atan2(Math.cos(a) * 0.9, Math.sin(a) * 2)],
      });
    }
    k.cyl(0.22, 0.14, 0.42, x0 + GATE, 4.2, -0.25, night ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
    k.cyl(0.04, 0.29, 0.2, x0 + GATE, 4.62, -0.25, iron, 4);
    // the leaves: open into the yard by day; at night one is thrown wide and one stands to
    k.push(x0 + GATE - 1.92, 0, -0.3, night ? 1.5 : 1.72, 1.3);
    S.gateLeaf(k, 1.42);
    k.pop();
    k.push(x0 + GATE + 1.92, 0, -0.3, night ? Math.PI - 0.12 : Math.PI - 1.72, 1.3);
    S.gateLeaf(k, 1.42);
    k.pop();
    if (night) for (const dx of [0.6, 1.1, 1.6]) k.collide(x0 + GATE + dx, -0.3, 0.5, 0.2);
    // the house rules in their frame, the post boxes and bells
    board(T.houseRulesTexture(), x0 + GATE + 4.1, 1.65, 0.06, 0.5);
    k.box(1.4, 1, 0.2, x0 + 1.9, 1.2, 0.08, toon(C.wood2));
    for (let i = 0; i < 6; i++)
      k.box(0.36, 0.38, 0.05, x0 + 1.48 + (i % 3) * 0.43, 1.28 + Math.floor(i / 3) * 0.44, 0.2, toon(C.brass2));
    k.pop();
    strip(k, Y(0, 0), Y(GATE - HALF, 0), 0.5);
    strip(k, Y(GATE + HALF, 0), Y(YARD_W, 0), 0.5);
    k.decal(YARD_W, 9, YARD.x + YARD_W / 2, 0.03, YARD.z + 4.5, flat(T.yardTexture()), { worldUV: [4, 4] });
    for (let i = 0; i < 12; i++) {
      k.collide(YARD.x + 0.1, YARD.z + i + 0.5, 1, 1);
      if (i < 8) k.collide(YARD.x + YARD_W + 0.4, YARD.z + i + 0.5, 1, 1);
    }

    // the wing: two storeys, a gallery with a thin black rail, the green door
    const split = 6.1;
    const back = {
      pension: between(I(0, 0), I(split, 0)),
      wing: between(I(split, 0), I(YARD_W, 0)),
    };
    house(
      k,
      {
        w: back.wing.w,
        h: 9.2,
        ground: 4.8,
        tone: "grey",
        bays: 2,
        dress: "plain",
        joinery: C.wood4,
        pane: [1.3, 2.8],
        dark: true,
        seed: 23,
      },
      { ...back.wing, depth: 6, rise: 3.2, roof: "brown", chimneys: 1 },
      night,
      () => {
        const l = -back.wing.w / 2;
        k.box(4.9, 0.18, 1.1, 0, 4.55, 0.55, toon(C.grey3));
        k.box(4.9, 0.08, 0.08, 0, 5.85, 1.05, iron, { cast: false });
        for (let x = l + 0.1; x < -l; x += 0.36) k.box(0.05, 1.15, 0.05, x, 4.73, 1.05, iron, { cast: false });
        for (const x of [l + 0.2, -l - 0.2]) k.box(0.14, 0.14, 1, x, 4.35, 0.5, iron, { rot: [0.3, 0, 0] });
        k.box(1, 0.9, 0.06, -1.4, 4.95, 1.12, toon(C.red3));
        const d = BACK_DOOR - split + l;
        k.box(2.2, 3.7, 0.1, d, 0, 0.04, stone);
        k.panel(1.85, 3.3, d, 1.78, 0.12, flat(T.yardDoorTexture(night), true));
        k.box(2.3, 0.13, 0.7, d, 0, 0.35, toon(C.grey3));
        k.push(d - 1.6, 2.7, 0.06, 0, 1.3);
        S.wallLantern(k, night);
        k.pop();
        // the yard's cat, on the step
        const fur = toon(C.ink4);
        k.sphere(0.22, d + 0.7, 0.32, 0.75, fur, { squash: [1.3, 0.9, 1] });
        k.sphere(0.14, d + 1, 0.53, 0.8, fur);
        for (const dx of [-0.07, 0.07]) k.cyl(0, 0.05, 0.13, d + 1 + dx, 0.63, 0.8, fur, 3);
      },
    );
    // the pension: shutters, three white pigeons over the door
    house(
      k,
      {
        w: back.pension.w,
        h: 10,
        ground: 5.8,
        tone: "white",
        bays: 2,
        dress: "shutters",
        pane: [1.3, 2.1],
        dark: true,
        seed: 41,
        openings: [
          { x: PENSION, w: 1.8, h: 3.6, kind: "door", frame: C.wood4 },
          { x: 5.2, w: 1.1, h: 3.6, kind: "window" },
        ],
      },
      { ...back.pension, depth: 6, rise: 3.8, chimneys: 1 },
      night,
      () => {
        const l = -back.pension.w / 2;
        k.box(5.7, 2.36, 0.1, 0, 3.95, 0.3, toon(C.wood1));
        board(T.pigeonSignTexture(), 0, 5.13, 0.37, 1.12);
        k.box(2, 0.14, 0.7, l + PENSION, 0, 0.35, toon(C.grey3));
        k.decal(1.5, 0.75, l + PENSION, 0.16, 0.4, toon(C.red2));
      },
    );
    k.collide(YARD.x + YARD_W / 2, YARD.z - 1, YARD_W, 2);

    // inside: the walnut, washing, bins, the pump
    k.push(YARD.x + YARD_W / 2, 0, YARD.z + 11);
    k.push(x0 + 2.2, 0, -3.4, 0, 1.15);
    S.yardTree(k, 17);
    k.pop();
    k.prop("woodChair", x0 + 1.5, 0, -7.9);
    k.cyl(0.42, 0.36, 0.08, x0 + 2.7, 0.72, -7.5, toon(C.wood4), 10);
    k.cyl(0.08, 0.14, 0.72, x0 + 2.7, 0, -7.5, toon(C.wood2), 6);
    k.cyl(0.3, 0.2, 0.16, x0 + 2.7, 0.8, -7.5, toon(C.blue3), 10);
    for (const [dx, dz, c] of [
      [-0.1, -0.04, C.red4],
      [0.12, 0.04, C.brass2],
      [0, 0.12, C.red3],
    ] as const)
      k.sphere(0.1, x0 + 2.7 + dx, 1, -7.5 + dz, toon(c));
    k.collide(x0 + 2.7, -7.5, 0.6, 0.6);
    k.cyl(0.18, 0.24, 1.4, x0 + 10.3, 0, -7.6, toon(C.green1), 8);
    k.sphere(0.2, x0 + 10.3, 1.52, -7.6, toon(C.green1));
    k.box(0.5, 0.1, 0.1, x0 + 9.95, 1.1, -7.6, toon(C.green2));
    k.box(1, 0.25, 0.7, x0 + 9.8, 0, -7.6, toon(C.grey3));
    k.collide(x0 + 10, -7.6, 1.1, 0.6);
    for (const [bz, hue] of [
      [-4.6, C.green2],
      [-5.8, C.blue1],
    ] as const) {
      k.box(0.9, 1.25, 0.9, x0 + 10.3, 0, bz, toon(hue));
      k.box(1, 0.15, 1, x0 + 10.3, 1.25, bz, toon(C.ink4));
      k.collide(x0 + 10.3, bz, 0.8, 0.8);
    }
    for (const [x, s] of [
      [6, 1],
      [10.4, 4],
    ] as const) {
      k.push(x0 + x, 0, -11 + 0.7);
      S.pot(k, s, 1, true);
      k.collide(0, 0, 0.6, 0.6);
      k.pop();
    }
    // a washing line from the walnut to a post
    k.box(4.2, 0.02, 0.02, x0 + 3.6, 3, -5.6, toon(C.grey3), { cast: false });
    for (const [x, w, hue, h] of [
      [2.4, 0.95, C.grey6, 1.1],
      [3.5, 0.65, C.blue4, 0.85],
      [4.5, 0.9, C.grey5, 1.25],
    ] as const)
      movers.push(hanging(k.here(x0 + x, 3, -5.6), 0, "x", 0.5, x, (c) => c.box(w, h, 0.05, 0, -h, 0, toon(hue))));
    k.box(0.12, 3.1, 0.12, x0 + 5.7, 0, -5.6, toon(C.wood2));
    k.collide(x0 + 5.7, -5.6, 0.25, 0.25);
    k.pop();
    // ivy over the corner of the wall
    k.push(yardFront.x, 0, yardFront.z, yardFront.yaw);
    const r = rng(9);
    for (let i = 0; i < 70; i++) {
      const hang = r() * r() * 2;
      k.sphere(
        0.11 + r() * 0.13,
        x0 + 0.05 + r() * r() * 1,
        3.1 - hang,
        0.07 - r() * 0.5,
        toon([C.green2, C.green3, C.green4][Math.floor(r() * 3)]!),
        { squash: [1, 0.8, 0.5] },
      );
    }
    k.pop();
  }

  // ======================================================================
  // Jókai utca: its west side runs on to the left, down to the south
  // ======================================================================
  {
    const row: [Ground, Ground, Front["tone"], number, "red" | "brown" | "old", number][] = [
      [O.lane[0]!, O.lane[1]!, "rose", 9.6, "brown", 82],
      [{ x: -74, z: -27 }, O.lane[0]!, "chalk", 10.4, "red", 83],
      [{ x: -92, z: -27.6 }, { x: -74, z: -27 }, "yellow", 9.4, "old", 84],
      [{ x: -116, z: -28 }, { x: -92, z: -27.6 }, "cream", 10.4, "red", 85],
    ];
    for (const [a, b, tone, h, roof, seed] of row) {
      const f = between(a, b);
      house(
        k,
        {
          w: f.w,
          h,
          tone,
          bays: Math.round(f.w / 3.4),
          dress: seed % 2 ? "hood" : "plain",
          seed,
          openings: shops(f.w, C.wood2, C.green2),
        },
        { ...f, depth: 10, roof, chimneys: 2, per: seed > 83 ? 8 : 16 },
        night,
      );
    }
    {
      const w = between(O.lane[1]!, O.lane[2]!).w;
      bentHouse(
        k,
        [O.lane[1]!, O.lane[2]!],
        [{ h: 10.2, tone: "ochre", bays: 4, dress: "hood", seed: 81, openings: shops(w, C.wood2, C.green2) }],
        { depth: 10, hip: [0, 3.5], straight: [false, true], chimneys: 2 },
        night,
        () => board(T.plateTexture("JÓKAI U."), w / 2 - 2.6, 4.75, 0.1, 1.5),
      );
    }
    chain({ x: -46, z: -25.2 }, { x: -46, z: -15.7 });
  }

  // ======================================================================
  // Ferencesek utcája running off to the west, the Franciscans' tower at its end
  // ======================================================================
  {
    const put = (
      a: Ground,
      b: Ground,
      f: Omit<Front, "w">,
      roof: "red" | "brown" | "old",
      rise = 4.4,
      per = 16,
      depth = 10,
    ) => {
      const at = between(a, b);
      const pots = house(k, { ...f, w: at.w }, { ...at, depth, rise, roof, chimneys: 1, per, open: at.z < -62 }, night);
      if (f.seed % 3 === 1) fires.push(...pots);
      return at;
    };
    const south = between(O.streetSouth[0]!, O.streetSouth[1]!);
    // No. 3, a single storey, as it was in 1968 and is still
    put(
      before(south, 14, 0),
      before(south, 25, 0),
      { h: 6, ground: 5, floors: 0, tone: "ochre", bays: 1, seed: 21, openings: shops(11, C.green2, C.wood2) },
      "brown",
      3.8,
    );
    put(
      before(south, 25, 0),
      before(south, south.w, 0),
      { h: 10.6, tone: "yellow", bays: 5, dress: "hood", seed: 22, openings: shops(16, C.wood2, C.red2) },
      "red",
    );
    put(
      { x: 9.4, z: -82 },
      { x: 4.6, z: -112 },
      { h: 10, tone: "chalk", bays: 9, dress: "plain", seed: 23, openings: shops(30, C.blue1, C.wood2) },
      "old",
      4.4,
      8,
    );
    // the north side, from far to near: rose, grey, ochre
    const n = O.streetNorth;
    const farLeg = between(n[0]!, n[1]!);
    put(
      { x: 14.6, z: -112 },
      n[0]!,
      { h: 10.4, tone: "cream", bays: 10, dress: "hood", seed: 24, openings: shops(34, C.red2, C.wood2) },
      "red",
      4.4,
      8,
    );
    put(
      n[0]!,
      before(farLeg, 14, 0),
      { h: 10.6, tone: "rose", bays: 4, dress: "hood", seed: 25, openings: shops(14, C.wood2, C.green2) },
      "brown",
    );
    put(
      before(farLeg, 14, 0),
      n[1]!,
      {
        h: 9.8,
        tone: "chalk",
        bays: 4,
        dress: "plain",
        joinery: C.wood3,
        seed: 26,
        openings: [
          { x: 3, w: 2.8, kind: "shop", frame: C.red2 },
          { x: 7.6, w: 3.4, h: 4.6, kind: "gate" },
          { x: 11.4, w: 1.6, kind: "door", frame: C.wood3 },
        ],
      },
      "red",
    );
    put(
      n[1]!,
      n[2]!,
      { h: 10.6, tone: "ochre", bays: 4, dress: "hood", seed: 28, openings: shops(14, C.green2, C.wood2) },
      "old",
    );
    // at its near corner the lantern that burns at night, the only one on the square: there
    // its light lies on the stones before the shop and at the mouth of the street
    k.push(LAMP.x, 4.4, LAMP.z, between(n[1]!, n[2]!).yaw, 1.5);
    S.wallLantern(k, night);
    k.pop();
    if (night) {
      // somebody on the first floor is still up, but not for long
      const front = between(n[1]!, n[2]!);
      const bay = before(front, (front.w * 2.5) / 4, 0.05);
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 2.6),
        new THREE.MeshBasicMaterial({
          map: T.lateWindowTexture(),
          toneMapped: false,
          // before the painted front, which itself is pulled forward
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -16,
        }),
      );
      pane.position.set(bay.x, 7.9, bay.z);
      pane.rotation.y = front.yaw;
      movers.push({ object: pane, update: (t) => (pane.visible = (t + 40) % 95 < 62) });
    }
    // across the bend, and the Franciscan church: one tower, its baroque cap of 1807 in green copper
    house(
      k,
      { w: 24, h: 10, tone: "yellow", bays: 7, dress: "hood", seed: 27, openings: shops(24, C.wood2, C.wood3) },
      { x: 9, z: -116, yaw: 0.25, depth: 10, chimneys: 1, per: 8, open: true },
      night,
    );
    const [x, z] = [13, -128];
    k.box(6, 25, 6, x, 0, z, flat(flankTexture(night ? "ochre" : "yellow", 3)), { worldUV: [8, 8] });
    for (const y of [16.5, 24.7]) k.box(6.6, 0.5, 6.6, x, y, z, pale);
    k.box(1.8, 4, 0.2, x, 18.8, z + 3, toon(C.ink4));
    k.cyl(2.3, 4.2, 2, x, 25.2, z, toon(C.green4), 8);
    k.sphere(2.2, x, 28, z, toon(C.green4), { squash: [1, 0.9, 1] });
    k.cyl(0.85, 1, 1.7, x, 29.5, z, toon(C.green3), 8);
    k.cyl(0.05, 1, 3, x, 31.2, z, toon(C.green4), 8);

    // hanging signs and planters, smaller and smaller down the street
    for (const [f, at, c] of [
      [south, 20, C.red3],
      [south, 33, C.brass1],
      [farLeg, 24, C.blue1],
      [farLeg, 15, C.green2],
      [farLeg, 6, C.red3],
    ] as const) {
      const g = before(f, at, 0.8);
      k.box(1.3, 0.07, 0.07, g.x, 5, g.z, iron, { cast: false });
      movers.push(
        hanging(new THREE.Vector3(g.x, 4.98, g.z), 0, "z", 0.22, at, (h) => {
          h.box(0.95, 1.1, 0.1, 0, -1.13, 0, toon(c));
          h.box(0.65, 0.18, 0.02, 0, -0.58, 0.07, pale, { cast: false });
        }),
      );
    }
    for (const [f, at, s] of [
      [farLeg, 26, 61],
      [south, 17, 63],
      [farLeg, 12, 64],
      [south, 30, 65],
    ] as const)
      pot(before(f, at, 1.9), s, 1.3);
    chain({ x: 10, z: -57 }, { x: 24.4, z: -57 });
  }

  // ======================================================================
  // Its north side along the square: the low mint-green house, No. 2, white
  // and bent, with the coffered gate, and the white house after it
  // ======================================================================
  {
    const n = O.streetNorth;
    const mint = between(n[2]!, n[3]!);
    house(
      k,
      {
        w: mint.w,
        h: 8.8,
        ground: 4.9,
        tone: "mint",
        bays: 4,
        dress: "hood",
        pane: [1.3, 1.9],
        seed: 14,
        openings: shops(mint.w, C.grey4, C.red3),
      },
      { ...mint, depth: 9, rise: 4.6, chimneys: 1, relief: true },
      night,
    );
    const white: Omit<Front, "w"> = {
      h: 10.4,
      tone: "white",
      bays: 5,
      dress: "plain",
      joinery: C.wood3,
      pane: [1.5, 2.4],
      dark: true,
      seed: 9,
    };
    bentHouse(
      k,
      [n[3]!, n[4]!, n[5]!],
      [
        {
          ...white,
          openings: [
            { x: 2.2, w: 2.6, kind: "shop", frame: C.wood2 },
            { x: 8, w: 2.2, kind: "shop", frame: C.wood3 },
            { x: 12.6, w: 3.8, h: 4.8, kind: "gate" },
          ],
        },
        { ...white, bays: 4, seed: 10, openings: shops(14.6, C.ink4, C.wood2) },
      ],
      { depth: 9.5, roof: "old", chimneys: 4, relief: true },
      night,
      (i, w) => {
        const x0 = -w / 2;
        if (i > 0) return;
        // canvas over the two western shops: striped, and plum
        for (const [x, n2, a, b] of [
          [2.2, 2.9, C.grey6, C.red3],
          [8, 2.5, C.dusk0, C.dusk0],
        ] as const) {
          const n3 = Math.round(n2 / 0.34);
          for (let j = 0; j < n3; j++)
            k.box(0.35, 0.07, 1.3, x0 + x - n2 / 2 + (j + 0.5) * (n2 / n3), 4.2, 0.62, toon(j % 2 ? a : b), {
              rot: [0.42, 0, 0],
            });
          k.box(n2, 0.26, 0.05, x0 + x, 3.7, 1.2, toon(b));
        }
        // lanterns on scrolled brackets, dark at night
        for (const x of [5.6, 15.4]) {
          k.push(x0 + x, 4.4, 0.06, 0, 1.5);
          S.wallLantern(k, false);
          k.pop();
        }
        // the red hydrant everybody's photograph has in it
        k.cyl(0.2, 0.23, 0.95, x0 + 15.4, 0, 0.9, toon(C.red4), 8);
        k.sphere(0.22, x0 + 15.4, 1.02, 0.9, toon(C.red4));
        k.box(0.6, 0.16, 0.16, x0 + 15.4, 0.62, 0.9, toon(C.red3));
        k.collide(x0 + 15.4, 0.9, 0.5, 0.5);
      },
    );
    const next = between(n[5]!, n[6]!);
    house(
      k,
      { w: next.w, h: 10, tone: "chalk", bays: 4, dress: "hood", seed: 12, openings: shops(next.w, C.red2, C.wood2) },
      { ...next, depth: 9, chimneys: 2 },
      night,
    );
  }

  // ======================================================================
  // The town over the roofs
  // ======================================================================
  for (const [x, z, w, h, tone, seed, roof, yaw] of [
    [-12, -58, 20, 13, "chalk", 91, "old", 0.3],
    [-32, -48, 16, 13, "ochre", 92, "red", 0.1],
    [-4, -74, 18, 16, "grey", 93, "brown", 0.2],
    [-26, -68, 22, 16, "rose", 94, "red", -0.05],
    [44, -58, 18, 14, "ochre", 95, "brown", -0.5],
    [36, -78, 16, 15, "chalk", 96, "red", -0.3],
    [-58, -50, 24, 14, "chalk", 97, "red", 0.1],
    [58, -34, 20, 13, "rose", 98, "old", -0.8],
  ] as const)
    house(
      k,
      { w, h, ground: h - 8.4, floors: 2, tone, bays: Math.round(w / 2.8), dress: "plain", seed },
      { x, z, yaw, depth: 9, rise: 4, hip: 5, roof, chimneys: 2, per: 8, open: true },
      night,
    );

  // ======================================================================
  // The Elephant House and all that lies east of it: for the two views
  // ======================================================================
  const eastFront = between(O.elephantWest[0]!, O.elephantWest[1]!);
  {
    const yellow: Omit<Front, "w"> = { h: 11, tone: "yellow", bays: 5, dress: "shutters", pane: [1.8, 3], seed: 62 };
    const northWing = between(O.elephantNorth[1]!, O.elephantNorth[2]!);
    const upper = between(O.elephantNorth[0]!, O.elephantNorth[1]!);
    const southWing = between(O.elephantSouth[0]!, before(between(O.elephantSouth[0]!, O.elephantSouth[1]!), 26, 0));
    house(
      far,
      {
        ...yellow,
        w: eastFront.w,
        openings: [
          { x: 3.4, w: 1.9, h: 4.2, kind: "door", frame: C.wood1 },
          { x: 8.4, w: 1.9, h: 4.2, kind: "door", frame: C.wood1 },
          { x: 13.8, w: 3.8, h: 4.7, kind: "arch" },
          { x: 19.4, w: 1.9, h: 4.2, kind: "door", frame: C.wood1 },
          { x: 24.2, w: 1.9, h: 4.2, kind: "door", frame: C.wood1 },
        ],
      },
      { ...eastFront, depth: 14, rise: 5.6, hip: 7, chimneys: 2, relief: true, open: true },
      night,
      () => {
        const c = -eastFront.w / 2;
        // the elephant on its console, at the string course of the corner
        far.box(1.2, 0.5, 1.1, c + 0.1, 4.9, 0.05, stone);
        far.box(2.6, 0.42, 1.2, c - 0.75, 5.4, 0.3, pale);
        far.push(c - 0.85, 5.82, 0.3, 0.12);
        S.tinElephant(far, 1.75);
        far.pop();
        // a hanging board on the wall, long and black, as every tenant has had
        far.box(1.2, 3.8, 0.28, c + 16.4, 6, 0.3, toon(C.ink2));
        for (let i = 0; i < 4; i++) far.box(0.55, 0.48, 0.04, c + 16.4, 8.9 - i * 0.8, 0.46, pale);
        // everything on the terrace put away for the winter
        for (const x of [5.8, 11, 16.6, 21.8]) {
          far.push(c + x, 0.24, 3, 0, 1.35);
          S.furledUmbrella(far, C.green2);
          far.pop();
        }
        for (const [x, m] of [
          [5.8, 5],
          [10.8, 4],
          [17, 6],
          [21.8, 5],
        ] as const)
          for (let i = 0; i < m; i++) {
            far.box(0.8, 0.07, 0.8, c + x + i * 0.04, 1 + i * 0.23, 1.2, toon(i % 2 ? C.wood4 : C.wood5));
            far.box(0.8, 0.66, 0.07, c + x + i * 0.04, 1.05 + i * 0.23, 0.82, toon(i % 2 ? C.wood4 : C.wood5));
            if (i === 0)
              for (const dx of [-0.34, 0.34])
                for (const dz of [-0.34, 0.34]) far.box(0.06, 0.78, 0.06, c + x + dx, 0.24, 1.2 + dz, iron);
          }
      },
    );
    house(
      far,
      { ...yellow, w: northWing.w, seed: 63, openings: shops(northWing.w, C.wood1, C.wood1) },
      { ...northWing, depth: 14, rise: 5.6, hip: 7, chimneys: 1, open: true },
      night,
    );
    house(
      far,
      { ...yellow, w: southWing.w, seed: 64, openings: shops(southWing.w, C.wood1, C.green2) },
      { ...southWing, depth: 14, rise: 5.6, hip: 7, chimneys: 1, open: true },
      night,
    );
    const more: [Ground, Ground, Omit<Front, "w">, "red" | "brown" | "old"][] = [
      [
        O.elephantNorth[0]!,
        O.elephantNorth[1]!,
        { h: 10.4, tone: "rose", bays: 3, dress: "hood", seed: 65, openings: shops(upper.w, C.wood2, C.red2) },
        "brown",
      ],
      [
        before(southWing, 26, 0),
        { x: -4.4, z: 64 },
        { h: 10, tone: "rose", bays: 7, dress: "hood", seed: 66 },
        "brown",
      ],
      // the south row on the road arm, three houses, and its turn into Jókai utca
      [{ x: -21, z: 14 }, O.rowNorth[1]!, { h: 10.6, tone: "chalk", bays: 7, dress: "hood", seed: 71 }, "red"],
      [{ x: -20.8, z: 38 }, { x: -21, z: 14 }, { h: 10, tone: "ochre", bays: 7, dress: "plain", seed: 72 }, "brown"],
      [O.rowNorth[0]!, { x: -20.8, z: 38 }, { h: 10.8, tone: "rose", bays: 8, dress: "hood", seed: 73 }, "red"],
      [O.rowWest[0]!, O.rowWest[1]!, { h: 10.6, tone: "chalk", bays: 10, dress: "hood", seed: 74 }, "red"],
      // up toward Széchenyi tér
      [O.streetNorth[6]!, { x: 53, z: 38 }, { h: 11, tone: "ochre", bays: 6, dress: "hood", seed: 75 }, "red"],
      [{ x: 53, z: 38 }, { x: 60, z: 56 }, { h: 10.4, tone: "white", bays: 5, dress: "plain", seed: 76 }, "old"],
      [{ x: 50, z: 48 }, O.elephantNorth[0]!, { h: 10.6, tone: "chalk", bays: 5, dress: "hood", seed: 77 }, "red"],
      // across the end of the road arm
      [{ x: 4, z: 92 }, { x: -28, z: 88 }, { h: 12, tone: "chalk", bays: 9, dress: "hood", seed: 78 }, "red"],
    ];
    for (const [a, b, f, roof] of more) {
      const at = between(a, b);
      house(
        far,
        { ...f, w: at.w, openings: f.openings ?? shops(at.w, C.wood2, C.green2) },
        { ...at, depth: 11, roof, chimneys: 2, per: 8, open: true },
        night,
      );
    }
    // the yellow palace on Széchenyi tér, the town hall's clock tower over it
    house(
      far,
      {
        w: 26,
        h: 16,
        tone: "yellow",
        ground: 5.8,
        floors: 2,
        bays: 8,
        dress: "hood",
        seed: 31,
        openings: [3, 7, 11, 15, 19, 23].map((x) => ({ x, w: 2.1, h: 4.4, kind: "arch" as const })),
      },
      { x: 80, z: 40, yaw: Math.PI + 0.8, depth: 11, rise: 4, chimneys: 3, per: 8, open: true },
      night,
    );
    const [x, z] = [90, 50];
    far.push(x, 0, z, Math.PI + 0.8);
    const gold = toon(C.brass3);
    far.box(5, 28, 5, 0, 0, 0, flat(flankTexture(night ? "ochre" : "yellow", 4)), { worldUV: [8, 8] });
    for (const y of [21, 27.6]) far.box(5.7, 0.5, 5.7, 0, y, 0, pale);
    for (const s of [-1, 1]) far.box(0.6, 6.8, 0.3, s * 2.2, 21, 2.5, pale);
    far.cyl(1.6, 1.6, 0.24, 0, 24.2, 2.55, gold, 16, { rot: [Math.PI / 2, 0, 0] });
    far.cyl(1.3, 1.3, 0.26, 0, 24.2, 2.63, night ? glow(C.skin1, 1.2) : pale, 16, { rot: [Math.PI / 2, 0, 0] });
    far.box(0.22, 1, 0.08, 0, 24.3, 2.85, toon(C.ink1));
    far.box(0.8, 0.22, 0.08, 0.3, 24.2, 2.85, toon(C.ink1));
    far.cyl(1.8, 3.1, 1.2, 0, 28.1, 0, toon(C.ink5), 8);
    far.sphere(2.2, 0, 30.4, 0, toon(C.ink4), { squash: [1, 0.85, 1] });
    far.cyl(0.75, 0.85, 1.7, 0, 31.7, 0, pale, 8);
    far.cyl(0.04, 1, 3, 0, 33.4, 0, toon(C.ink4), 8);
    far.pop();
    // cars on the road arm, along the kerb of the south row
    for (const [cz, paint, hatch] of [
      [6, C.red3, true],
      [13.4, C.grey5, false],
      [20.8, C.green2, true],
      [35, C.blue2, false],
    ] as const) {
      far.push(-19.2, 0, cz, Math.PI / 2, 1.42);
      car(far, paint, { hatch });
      far.pop();
    }
  }

  // ======================================================================
  // The terrace of the Elephant House, seen from both sides
  // ======================================================================
  /** Its edge toward the square, right to left as the player sees it. */
  const terrace = between(plan(32.3, 9.5), plan(27.6, -12));
  {
    k.push(terrace.x, 0, terrace.z, terrace.yaw);
    const w = terrace.w;
    // stone floor a step up, the broad steps to the basin at its south end
    k.box(w, 0.24, 6.4, 0, 0, 3.2, stone);
    k.box(w - 0.3, 0.02, 6.1, 0, 0.24, 3.2, toon(C.grey4), { cast: false });
    for (let x = -w / 2 + 1.6; x < w / 2; x += 1.6) k.box(0.05, 0.015, 6, x, 0.26, 3.2, toon(C.grey3), { cast: false });
    for (let i = 0; i < 3; i++)
      k.box(11 - i * 0.4, 0.18 - i * 0.06, 0.6, -w / 2 + 6, 0, -0.3 - i * 0.6, i % 2 ? stone : toon(C.grey4));
    for (let i = 0; i < 6; i++) {
      k.push(-w / 2 + 13.6 + i * 3, 0.24, 0.7);
      S.pot(k, 80 + i, 1.05, true);
      k.pop();
    }
    // a board stands at the end by the street: the house's own animal, white on black
    const map = T.elephantBoardTexture();
    for (const s of [-1, 1]) {
      k.panel(1.7, 2.1, w / 2 - 1.4, 1.28, 1.6 + s * 0.24, flat(map, true), {
        rot: [s * -0.14, s < 0 ? Math.PI : 0, 0],
      });
      for (const dx of [-0.8, 0.8])
        k.box(0.09, 2.2, 0.09, w / 2 - 1.4 + dx, 0.24, 1.6 + s * 0.24, toon(C.wood4), { rot: [s * -0.14, 0, 0] });
    }
    k.pop();
    // nobody goes up; seen from the square the strip lies beyond its edge
    const a = before(terrace, 0, 1.6);
    strip(k, a, before(terrace, 11.4, 1.6), 1.6);
    strip(k, before(terrace, 11, 0.4), before(terrace, w, 0.4), 0.8);
    // to its right the street goes up to Széchenyi tér, to its left the road arm
    chain({ x: 27.6, z: -1.2 }, { x: 34.6, z: -1.6 });
    chain({ x: -22, z: 2 }, { x: -2.6, z: 5 });
  }
  {
    // where the road arm begins: posts, and what the plough heaped up along the kerb
    for (let i = 0; i < 5; i++) {
      const z = -13 + i * 2.6;
      k.cyl(0.14, 0.18, 1, -11.4, 0, z, iron, 8);
      k.sphere(0.17, -11.4, 1.08, z, iron);
      k.collide(-11.4, z, 0.4, 0.4);
    }
    const r = rng(77);
    for (const [x, z, n] of [
      [-13.4, -5.4, 9],
      [-20, -14, 7],
      [-28.6, -13.6, 8],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const size = 0.35 + r() * 0.5;
        k.sphere(size, x + (r() - 0.5) * 2.6, 0.02, z + (r() - 0.5) * 1.1, toon([C.grey5, C.grey6, C.grey4][i % 3]!), {
          squash: [1.5, 0.55, 1],
        });
      }
      k.collide(x, z, 2.8, 1.3);
    }
  }
  // the south row, not drawn while one walks: one goes along it as if it stood there
  strip(k, O.rowNorth[1]!, O.rowWest[1]!, 1.4);
  strip(k, { x: -21.5, z: 6 }, O.rowNorth[1]!, 1.4);

  // ======================================================================
  // On the square
  // ======================================================================
  {
    // the rock fountain: two sheets of stone curling out of a field of broken flags
    const at = plan(13.2, -6);
    const foot = plan(23.6, 9.5);
    const s = 1.5;
    const w = 1.3;
    const line = between(foot, at);
    k.decal(6 * s, 3.4 * s, at.x, 0.04, at.z, cutout(T.crustTexture(s)), { rot: [0, 0, line.yaw * 0.6] });
    k.push(at.x, 0, at.z, line.yaw * 0.6, s);
    S.rockFountain(k, cutout(T.crustTexture(1)), false);
    k.pop();
    // its channel, aslant to the paving, down to the basin at the foot of the steps
    const head = before(line, line.w - 0.9, 0);
    const mouth = before(line, 3.4, 0);
    k.push(0, 0, 0, 0, w);
    S.channel(k, head.x / w, head.z / w, mouth.x / w, mouth.z / w);
    k.pop();
    movers.push(runningLeaves(head, mouth, night ? 7 : 16, 7));
    k.push(foot.x, 0, foot.z, line.yaw - 0.25, 1.25);
    S.basin(k, 5.4, 4.8);
    k.pop();

    // the linden, a tall narrow cone, between channel and terrace: it would stand
    // between him and the eye, so it too is drawn only in the two views
    far.push(LINDEN.x, 0, LINDEN.z, 0, 1.6);
    S.linden(far, 88, cutout(T.treeRingTexture(2.6)));
    far.pop();
    far.decal(4.2, 4.2, LINDEN.x, 0.045, LINDEN.z, cutout(T.treeRingTexture(4.2)));
    k.collide(LINDEN.x, LINDEN.z, 0.8, 0.8);
    // clipped globe trees along the shop's front, in their rings of white rays
    for (const [t, seed] of [
      [before(west[2], 3.6, 2.7), 6],
      [before(west[1], 1.6, 2.9), 5],
      [before(west[0], 12.6, 3), 8],
    ] as const) {
      k.decal(2.8, 2.8, t.x, 0.035, t.z, cutout(T.treeRingTexture(2.8)));
      k.push(t.x, 0, t.z, 0, 1.2);
      S.globeTree(k, seed, cutout(T.treeRingTexture(2.6)));
      k.pop();
    }
    // the pierced wedge of stone by the corner
    k.push(14.4, 0, -37.4, 0.5, 1.15);
    S.wedgeStone(k);
    k.pop();

    // the bench everybody knows, with the big clay pots
    k.push(4.6, 0, -25.6, 0.2);
    P.bench(k, 2.6);
    k.pop();
    for (const [x, z, seed, scale] of [
      [7.4, -25.6, 71, 1.5],
      [8.8, -24.6, 72, 1.2],
      [2.2, -25.4, 73, 1.2],
      [24.6, -26.6, 74, 1.2],
    ] as const)
      pot({ x, z }, seed, scale);

    // café terrace: four tables, two of them braving it
    for (const [along, out, turn] of [
      [2.6, 3.6, 0.3],
      [6.2, 3.3, -0.4],
      [4.2, 6.2, 0.1],
      [8, 6, -0.2],
    ] as const) {
      const { x, z } = before(west[0], along, out);
      k.prop("cafeTable", x, 0, z, 0, { scale: 0.92, collide: true });
      for (const sx of [-1, 1]) k.prop("cafeChair", x + sx, 0, z, -sx * (Math.PI / 2) + turn, { scale: 0.94 });
      k.cyl(0.08, 0.06, 0.15, x + 0.16, 1.29, z + 0.1, toon(C.grey6), 7);
      k.cyl(0.13, 0.13, 0.03, x + 0.16, 1.29, z + 0.1, stone, 9);
    }
    {
      const b = before(west[0], 10.6, 2.6);
      k.push(b.x, 0, b.z, west[0].yaw);
      for (const dx of [-0.6, 0.6]) k.box(0.08, 1.7, 0.08, dx, 0, 0, toon(C.wood5), { rot: [-0.18, 0, 0] });
      k.panel(1.6, 1.9, 0, 1.25, 0.2, flat(T.chalkboardTexture(), true), { rot: [-0.18, 0, 0] });
      k.collide(0, 0, 1.3, 0.4);
      k.pop();
    }

    // stone balls that keep the carts out of the street
    for (const [x, z] of [
      [12.2, -43],
      [17.4, -43.6],
      [23, -44],
    ] as const) {
      k.cyl(0.34, 0.38, 0.36, x, 0, z, toon(C.grey4), 10);
      k.sphere(0.38, x, 0.5, z, stone);
      k.collide(x, z, 0.7, 0.7);
    }
    const bike = before(between(O.lane[1]!, O.lane[2]!), 8.4, 0.9);
    k.prop("bicycle", bike.x, 0, bike.z, 0.1, { scale: 1.1, collide: true });

    // cars, only where the traffic is: in Jókai utca, his own nearest
    k.prop("car", -33.6, 0, -16.8, 0.16, { scale: 1.2 });
    strip(k, { x: -36.6, z: -15.4 }, { x: -30.6, z: -16.2 }, 2.4);
    for (const [x, z, turn, paint, hatch] of [
      [-41.2, -17.4, 0.16, C.red3, true],
      [-50, -18.8, 0.14, C.grey4, false],
      [-58, -19.6, 0.1, C.green2, true],
    ] as const) {
      k.push(x, 0, z, turn, 1.42);
      car(k, paint, { hatch });
      k.pop();
      if (x > -46) strip(k, { x: x - 3, z: z + 1.6 }, { x: x + 3, z: z + 0.8 }, 2.6);
    }

    // what the thaw has left standing
    for (const [x, z, pw, seed, turn] of PUDDLES)
      k.decal(pw, pw * 0.45, x, 0.036, z, cutout(T.puddleTexture(pw, seed, night)), { rot: [0, 0, turn] });

    const gutter = before(west[1], 3.4, 0.7);
    S.leaves(k, gutter.x, gutter.z, 4, 1.4, 26, 401);
    S.leaves(k, LINDEN.x, LINDEN.z, 6, 4, 50, 403);
  }

  // ======================================================================
  // People: the square is never empty by day
  // ======================================================================
  if (!night) {
    const faces: { face: THREE.Vector3; yaw: number }[] = [];
    const stand = (who: Parameters<typeof extra>[1]["who"], x: number, z: number, yaw: number) => {
      extra(k, { who, x, z, yaw, pose: "stand" });
      if (z > -57) faces.push({ face: new THREE.Vector3(x, 2.75, z), yaw });
      if (z > -57) k.collide(x, z, 0.8, 0.8);
    };
    stand("juror", 26.4, -21, 1.4);
    stand("coroner", 27.9, -20.6, -1.5);
    stand("juror", 14, -51, 0.3);
    stand("coroner", 19.6, -62, 3);
    stand("cleaner", 15.4, -70, 0.2);
    stand("juror", 17, -80, 3.1);
    stand("cleaner", -52, -23.4, 1.4);
    // two over a coffee, in their coats
    const cup = before(west[0], 6.2, 3.3);
    const cup2 = before(west[0], 8, 6);
    extra(k, { who: "pensioner", x: cup.x - 1, z: cup.z, yaw: Math.PI / 2 - 0.4, pose: "sit" });
    extra(k, { who: "youth", x: cup2.x + 1, z: cup2.z, yaw: -Math.PI / 2 + 0.3, pose: "sit" });
    movers.push(
      walker("juror", [-12.6, -15.6], [14, -23], { speed: 1.9, offset: 4, rest: 5 }),
      walker("coroner", [17.6, -55], [21.4, -31.6], { speed: 2, offset: 11, rest: 5 }),
      walker("cleaner", [29.4, -4], [24.4, -15.4], { speed: 1.8, offset: 20, rest: 7 }),
      walker("youth", [-44, -21.4], [-24.4, -19.4], { speed: 2.1, offset: 2, rest: 8 }),
    );
    const walking = movers.slice(-4);
    faces.push(
      { face: new THREE.Vector3(cup.x - 0.9, 2.05, cup.z), yaw: Math.PI / 2 - 0.4 },
      { face: new THREE.Vector3(cup2.x + 0.9, 2.05, cup2.z), yaw: -Math.PI / 2 + 0.3 },
    );
    movers.push(
      breaths(() => [
        ...faces,
        ...walking.map(({ object }) => ({
          face: object.position.clone().setY(2.75),
          yaw: object.rotation.y,
        })),
      ]),
    );
  }

  // ======================================================================
  // Spots and spawns
  // ======================================================================
  const spot = (name: string, at: Ground, y: number, opts: Parameters<Kit["spot"]>[4] = {}) =>
    k.spot(name, at.x, y, at.z, opts);
  spot("shop_door", before(west[1], door, 0.5), 2.2, { reach: 3 });
  spot("shop_window", before(west[1], window + 0.4, 0.5), 2.2, { reach: 2.8 });
  spot("cafe", before(west[0], 5.4, 4.6), 1.8, { reach: 3.4 });
  spot("barista", before(west[0], 1.6, 1.5), 0, { face: 0.6 });
  spot("caretaker", Y(GATE - 3, 1.7), 0, { face: 0.6, reach: 3 });
  spot("gate", Y(GATE + 0.9, -0.1), 2.2, { reach: 3 });
  spot("courtyard_door", I(BACK_DOOR, 0.5), 2.2, { reach: 3 });
  spot("pension_door", I(PENSION, 0.5), 2.2, { reach: 3 });
  spot("pensioner", I(1.5, 3.2), 0, { face: 0.5, reach: 3 });
  spot("bench", { x: 4.6, z: -25.3 }, 1.7, { reach: 2.8 });
  spot("fountain", plan(13.6, -5.2), 1.2, { reach: 4.4 });
  spot("car", { x: -32.2, z: -17 }, 2.2, { reach: 3.8 });
  spot("elephant", before(terrace, terrace.w - 1.4, 1), 1.8, { reach: 4 });
  spot("exit", { x: 31, z: -3 }, 1.4, { reach: 3.4 });

  // ======================================================================
  // Light
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(0, 0, -20);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(SUN, 140),
    target: aim,
    color: night ? "#7f9fe0" : "#ffd6a0",
    intensity: night ? 0.95 : 4.8,
    distance: 0,
    decay: 0,
    angle: 0.42,
    shadow: true,
    shadowMap: 2048,
    shadowFar: 240,
  });
  const lamp = (at: Ground, y: number, intensity: number, distance: number, seed: number, shadow = false) =>
    k.lights.push({
      kind: "point",
      pos: v(at.x, y, at.z),
      color: "#ffc27a",
      intensity,
      distance,
      decay: 1.4,
      flicker: "bulb",
      seed,
      shadow,
    });
  const lantern = before(between(O.streetNorth[1]!, O.streetNorth[2]!), 13.1, 3);
  // what the bright walls opposite throw back at the Elephant House: from below the
  // paving, so that it catches the fronts turned west and nothing the player sees
  k.lights.push({
    kind: "spot",
    pos: v(2, -9, -60),
    target: v(11, 5, 8),
    color: night ? "#7f9fe0" : "#ffe2b4",
    intensity: night ? 0.5 : 2.2,
    distance: 0,
    decay: 0,
    angle: 0.5,
  });
  if (night) {
    // the one lamp on the square; over the gate; over the back door
    lamp(lantern, 4.7, 40, 32, 1);
    lamp(Y(GATE, 0.9), 3.9, 12, 12, 4);
    lamp(I(BACK_DOOR - 1.5, 1.4), 2.9, 12, 11, 7, true);
  } else {
    // warmth out of the café
    const at = before(west[0], 6, 1.4);
    k.lights.push({ kind: "point", pos: v(at.x, 2.3, at.z), color: "#ffb765", intensity: 9, distance: 8, decay: 1.4 });
  }

  // ======================================================================
  // The Elephant House and the south row while one walks: only their shadows.
  // The road arm between them lets the sun in across the square
  // ======================================================================
  const shades = unseen((u) => {
    const mass = (a: Ground, b: Ground, h: number, depth: number, rise: number) => {
      const f = between(a, b);
      u.push(f.x, 0, f.z, f.yaw);
      u.box(f.w, h, depth, 0, 0, -depth / 2, toon(C.ink1));
      u.box(f.w - 6, rise, depth * 0.5, 0, h, -depth / 2, toon(C.ink1));
      for (const t of [-0.25, 0.2]) u.box(1.1, rise + 2.4, 1, f.w * t, h, -depth / 2, toon(C.ink1));
      u.pop();
    };
    mass(O.elephantWest[0]!, O.elephantWest[1]!, 11, 14, 3.6);
    mass(O.elephantNorth[1]!, O.elephantNorth[2]!, 11, 14, 3.6);
    mass(O.elephantSouth[0]!, O.elephantSouth[1]!, 11, 14, 3.6);
    mass(O.rowNorth[0]!, O.rowNorth[1]!, 10.6, 11, 3);
    mass(O.rowWest[0]!, O.rowWest[1]!, 10.6, 11, 3);
    // the linden, and the trees on the pavement of the road arm
    u.push(LINDEN.x, 0, LINDEN.z, 0, 1.6);
    S.linden(u, 88, cutout(T.treeRingTexture(2.6)));
    u.pop();
    for (const [x, z, seed] of [
      [-8, 14, 22],
      [-9.4, 26, 23],
    ] as const) {
      u.push(x, 0, z, 0, 2.6);
      S.yardTree(u, seed);
      u.pop();
    }
  });

  // turned inside out, so that the depth pass sees it too: what has no depth the composite takes for the void
  const dome = new THREE.CylinderGeometry(T.SKY.r, T.SKY.r, T.SKY.h, 64, 1, true)
    // its seam to the south, where no view looks
    .rotateY(Math.PI / 2)
    .scale(-1, 1, 1);
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ map: T.skyTexture(night) }));
  sky.position.set(0, T.SKY.h / 2 - T.SKY.foot, -15);
  sky.matrixAutoUpdate = false;
  sky.updateMatrix();
  // and closed at the top, for the views that look up
  const lid = new THREE.Mesh(
    new THREE.CircleGeometry(T.SKY.r, 48).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: night ? C.ink1 : C.blue2 }),
  );
  lid.position.set(0, T.SKY.h - T.SKY.foot - 0.6, -15);

  // ======================================================================
  // Air: a cold clear day of thaw, a windless night
  // ======================================================================
  const steam = [before(west[0], 6.2, 3.3), before(west[0], 8, 6)].map((c) => v(c.x + 0.16, 1.5, c.z + 0.1));
  const LEAVES = [C.wood5, C.wood4, C.brass1, C.wood6];
  const fx: FxDef[] = night
    ? [
        {
          kind: "halo",
          at: [v(LAMP.x - 0.9, 4.7, LAMP.z + 0.3)],
          radius: 2.4,
          color: C.brass3,
          strength: 0.13,
          waver: 0.12,
        },
        {
          kind: "halo",
          at: [v(Y(GATE, 0).x, 4.4, Y(GATE, 0).z)],
          radius: 1.3,
          color: C.brass3,
          strength: 0.1,
          waver: 0.12,
        },
        // damp lying in the mouth of the street and along the row, below the knee
        {
          kind: "plume",
          at: [v(14, 0.1, -47), v(19, 0.1, -42), v(17, 0.1, -55), v(22.4, 0.1, -38), v(-36, 0.1, -21), v(24, 0.1, -30)],
          count: 7,
          height: 0.7,
          width: 6,
          size: 2.4,
          pace: 0.025,
          lean: 0,
          color: C.blue3,
          boost: 0.5,
          opacity: 0.16,
        },
      ]
    : [
        {
          kind: "plume",
          at: fires,
          count: 24,
          height: 4.5,
          width: 1.8,
          size: 1.4,
          pace: 0.05,
          lean: 5,
          color: C.grey6,
          boost: 1.1,
          opacity: 0.75,
        },
        {
          kind: "plume",
          at: steam,
          count: 12,
          height: 1.1,
          width: 0.24,
          size: 0.2,
          pace: 0.2,
          color: C.grey6,
          boost: 1.1,
          opacity: 0.8,
          lean: 0.25,
        },
        {
          kind: "litter",
          colors: LEAVES,
          box: { min: v(-13, 0, -33), max: v(19, 0, -5) },
          count: 46,
          size: 0.13,
          seed: 5,
        },
        {
          kind: "litter",
          colors: LEAVES,
          box: { min: v(11, 0, -58), max: v(22, 0, -38) },
          count: 14,
          size: 0.13,
          seed: 8,
        },
        { kind: "pigeons", at: v(17.4, 0, -20.4), radius: 2.6, count: 9, seed: 4 },
        { kind: "pigeons", at: v(9.4, 0, -18.4), radius: 1.8, count: 6, seed: 9 },
        // jackdaws about the Franciscans' tower
        { kind: "flock", at: v(13, 27, -118), reach: 9, count: 7, size: 1, pace: 0.3, color: C.ink4 },
      ];

  const group = k.build();
  const behind = far.build();
  behind.visible = false;
  group.add(sky, lid, shades, behind, ...movers.map((m) => m.object));

  const corner = O.elephantWest[0]!;
  const outOf = I(BACK_DOOR, 1.9);
  const atGate = Y(GATE, 2.6);
  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 1.4, z: -21.4, yaw: Math.PI },
      courtyard: { ...outOf, yaw: 0 },
      gate: { ...atGate, yaw: Math.PI + yardFront.yaw },
      car: { x: -28.6, z: -20.4, yaw: Math.PI / 2 },
    },
    camera: { ...OUTDOORS, pitch: 15, fov: 46, ahead: 14 },
    cameraBounds: { minX: -30, maxX: 17, minZ: -60, maxZ: -18 },
    views: {
      arrival: { pos: v(3.4, 5.2, -33.6), target: v(13, 5.4, 6), fov: 60 },
      elephant: { pos: v(corner.x + 5.6, 3.4, corner.z - 9.6), target: v(corner.x - 1.6, 6, corner.z), fov: 46 },
    },
    ambience: night ? "night" : "square",
    fill: night
      ? { sky: "#3a4c8c", ground: "#1e1630", intensity: 2.0 }
      : { sky: "#a0abd0", ground: "#66565e", intensity: 3.0 },
    fx,
    // down the channel, as the leaves go
    wind: night ? { x: -0.06, z: 0.05, gusty: 0.15 } : { x: -0.55, z: 0.4 },
    haze: night
      ? { color: "#1d2344", near: 46, far: 150, amount: 0.4 }
      : { color: "#aebfd6", near: 50, far: 150, amount: 0.42 },
    cold: true,
    tread: (x, z) =>
      PUDDLES.some(([px, pz, w]) => ((x - px) / (w * 0.5)) ** 2 + ((z - pz) / (w * 0.24)) ** 2 < 1) ? "wet" : null,
    animate: (t) => {
      const turned = rig.view !== null;
      behind.visible = turned;
      shades.visible = !turned;
      for (const m of movers) m.update(t);
    },
  };
};
