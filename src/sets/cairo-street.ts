/**
 * ch04 out of doors — Alfi Bey Street, downtown Cairo, late on a June afternoon
 * in 2006, looking south. The Hotel Windsor stands where it really does: a
 * free-standing block of six storeys on the corner of a cross street, which is
 * on the right (west); a low coffee house is its neighbour to the left (east),
 * across an alley. The street runs off both ways between houses of six floors.
 * The north side is there too, but its fronts are one-sided: the play camera
 * stands behind them and looks through. The sun comes down the street from the
 * west; the Citadel is small and far off to the left. Closing this stretch to
 * cars is the story's licence. See docs/reference/cairo.md.
 *
 * Everything below is laid out at life size (1 m = 1.77 units) in one frame that
 * is scaled by SCALE; `human` undoes the scale for people and for what they sit
 * on or touch. x grows to the west, z toward the north side. Accent: dusty gold,
 * green iron.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { puff } from "../engine/effects";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";
import { teaGlass } from "./bazaar-parts";
import * as L from "./cairo-street-life";
import * as S from "./cairo-street-parts";
import * as T from "./cairo-street-textures";
import { extra, type Extra } from "./court-people";
import { OUTDOORS } from "./outdoors";
import * as P from "./props";

const WHITE = "#ffffff";
const HALF = Math.PI / 2;
const K = T.SCALE;

// ------------------------------------------------- the plan, at life size
/** House fronts of the south side and of the north side. */
const FACE = -24;
const NORTH = 16;
/** Kerbs of the walking street. */
const KERB = -14;
const FAR_KERB = 8.6;
/** The hotel on the corner, its door in the middle of the front. */
const HOTEL = { x0: -4, x1: 38, z1: -54, door: 17 };
/** The alley beside it, then the coffee house, then the tall houses. */
const ALLEY = { x0: -11, x1: -4, end: -36 };
const CAFE = { x0: -37, x1: -11 };
const TALL = { x0: -70, x1: -37 };
/** The cross street with the traffic, and the smaller one at the east end. */
const CROSS = { x0: 42, x1: 62, wall: 66 };
const SIDE = { x0: -84, x1: -70 };
/** Street trees: x, seed, height. None before the door or the kiosk, whose boards a crown would hide. */
const TREES = [
  [7.4, 8, 9.8],
  [-3.0, 21, 10.2],
  [-41, 33, 9.6],
  [-53, 41, 10.4],
] as const;
/** Lamp posts along the kerb, from the hotel eastward: they come on in this order. */
const LAMPS = [1.6, 37.6, -31.4, -46, -63.4];
/** The corn roaster. */
const CORN = { x: -5.8, z: -12.1 };
/** How far one can walk. */
const REACH = { east: -65.2, west: 41.4, north: 9.4 };

/** The hotel's canopy: hub height, rim, and the panes of its fan. */
const MARQUISE = { y: 10.7, w: 5.4, out: 3.3, panes: 12 };
const rim = (i: number): [number, number, number] => {
  const a = (i / MARQUISE.panes - 0.5) * Math.PI * 0.97;
  return [MARQUISE.w * Math.sin(a), MARQUISE.y - 0.62, FACE + 0.3 + MARQUISE.out * Math.cos(a)];
};

const VIEW = { x: 10, y: 19, z: 14 };

/** How much further off than it was painted the panorama hangs, so that the last
 * houses stand before it. Much more, and the camera at the corner no longer reaches its far side. */
const FURTHER = 1.07;
const BACKDROP = T.PANORAMA.radius * FURTHER - 1;

/** The sun's lamp and what it is aimed at, in the world's own measure. */
const AIM = new THREE.Vector3(-6, 4, -14).multiplyScalar(K);
const SUN = AIM.clone().addScaledVector(new THREE.Vector3(0.71, 0.66, 0.25).normalize(), 150);
/**
 * The edge of the shade that the houses behind the camera lay over the street:
 * stretches of x and how far (z) their roofs reach. The steps are stair heads and
 * tanks, the shallow ones lower houses and a gap.
 */
const SHADE: [x0: number, x1: number, reach: number][] = [
  [-84, -58, 1.8],
  [-58, -50, -0.4],
  [-50, -45, -1.8],
  [-45, -27, 1.2],
  [-27, -20, 5.6],
  [-20, -3, 0.2],
  [-3, 2, -1.8],
  [2, 15, 1.4],
  [15, 20, 5.2],
  [20, 37, 0.2],
];

export const buildCairoStreet: SetBuilder = () => {
  const k = new Kit();
  k.push(0, 0, 0, 0, K);
  /** Seconds spent in the street; the lamps at the doors grow brighter as they go by. */
  let evening = 0;
  const dusk = () => 0.75 + 0.6 * Math.min(1, evening / 60);
  /** A point of the plan, in the world. */
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).multiplyScalar(K);
  /** Something at human size, standing at a place of the plan. */
  const human = (x: number, z: number, build: () => void, turn = 0, y = 0) => {
    k.push(x, y, z, turn, 1 / K);
    build();
    k.pop();
  };
  const painted = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });
  /** Far fronts keep their own light: they stand in dust, beyond the sun's lamp. */
  const hazed = (map: THREE.Texture, tint = 0.82) =>
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color(tint, tint, tint) });

  /** A lettered board, leant back a little toward the camera. */
  const board = (
    map: THREE.Texture,
    x: number,
    y: number,
    z: number,
    scale = 1,
    tilt = 0.2,
    lift: string = C.wood2,
  ) => {
    const img = map.image as { width: number; height: number };
    const w = (img.width / 16) * scale;
    const h = (img.height / 16) * scale;
    k.box(w + 0.16, h + 0.16, 0.12, x, y - h / 2 - 0.08, z - 0.08, toon(C.ink4), { rot: [-tilt, 0, 0] });
    k.panel(w, h, x, y, z, painted(map, lift), { rot: [-tilt, 0, 0] });
  };
  const still = (who: Extra["who"], x: number, z: number, yaw: number, opts: Partial<Extra> = {}) =>
    human(x, z, () => {
      extra(k, { who, x: 0, z: 0, yaw, pose: "stand", ...opts });
      k.collide(0, 0, 0.75, 0.75);
    });
  /** A flat front, by the side it looks to. Fronts that look away from the camera are not drawn. */
  const front = (
    mat: THREE.Material,
    w: number,
    h: number,
    x: number,
    z: number,
    looks: "n" | "s" | "e" | "w",
    y = 0,
  ) =>
    k.panel(w, h, x, y + h / 2, z, mat, {
      rot: [0, { n: 0, s: Math.PI, w: HALF, e: -HALF }[looks], 0],
    });

  const r = rng(404);

  // ======================================================================
  // Ground
  // ======================================================================
  {
    const paver = painted(T.paverTexture());
    const old = painted(T.oldRoadTexture());
    const road = painted(T.asphaltTexture());
    const lay = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material, tile: number, y = 0) =>
      k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, mat, { worldUV: [tile, tile] });
    // under everything, so that no gap between houses is a hole
    k.cyl(BACKDROP / K, BACKDROP / K, 0.1, 0, -0.18, 0, toon(C.grey3), 64, { cast: false });
    lay(-250, CROSS.x0, FACE, KERB, paver, 4);
    lay(-250, CROSS.x0, KERB, FAR_KERB, old, 8);
    lay(-250, CROSS.x0, FAR_KERB, 34, paver, 4);
    lay(CROSS.x1, 240, FACE, KERB, paver, 4);
    lay(CROSS.x1, 240, KERB, FAR_KERB, old, 8);
    lay(CROSS.x1, 240, FAR_KERB, 34, paver, 4);
    lay(CROSS.x0, CROSS.x1, -200, 44, road, 4);
    lay(HOTEL.x1, CROSS.x0, -200, FACE, paver, 4);
    lay(CROSS.x1, CROSS.wall, -200, FACE, paver, 4);
    lay(SIDE.x0, SIDE.x1, -200, FACE, road, 4);
    lay(ALLEY.x0, ALLEY.x1, -90, FACE, old, 8);
    // the little square behind the hotel
    lay(ALLEY.x1, HOTEL.x1, -170, HOTEL.z1, old, 8);
    // kerbstones, black and white where a car could stop
    const stone = (x: number, z: number, along: "x" | "z", i: number, striped = false) =>
      k.box(
        along === "x" ? 1.94 : 0.42,
        0.26,
        along === "x" ? 0.42 : 1.94,
        x,
        0,
        z,
        toon(striped ? (i % 2 ? C.ink5 : C.grey6) : i % 5 ? C.grey4 : C.grey5),
      );
    for (let i = 0, x = -100; x < CROSS.x0; x += 2, i++) {
      stone(x, KERB, "x", i);
      stone(x, FAR_KERB, "x", i);
    }
    for (let i = 0, z = -100; z < 34; z += 2, i++) {
      if (z < KERB || z > FAR_KERB) {
        stone(CROSS.x0, z, "z", i, true);
        stone(CROSS.x1, z, "z", i, true);
      }
    }
    // lane marks nobody has kept to, and what is left of a zebra
    for (let z = -120; z < 30; z += 6)
      if (z < -12 || z > 0) for (const x of [51.2, 56.4]) k.decal(0.24, 2.6, x, 0.02, z, toon(C.grey4));
    for (let x = CROSS.x0 + 1; x < CROSS.x1; x += 1.9)
      for (let i = 0; i < 3; i++)
        if (r() < 0.8) k.decal(0.95, 1.2 + r() * 0.5, x, 0.02, -8.2 + i * 1.9, toon(i % 2 ? C.grey4 : C.grey5));
    for (const [x, z] of [
      [6, -3],
      [-24, -5],
      [-49, 1],
      [52, -30],
    ]) {
      k.cyl(0.9, 0.9, 0.03, x!, 0, z!, toon(C.grey1), 16, { cast: false });
      k.cyl(0.72, 0.72, 0.04, x!, 0, z!, toon(C.grey2), 16, { cast: false });
    }
    // the wet the juice man and the waiter leave, litter, drifted sand
    for (const [x, z, w, d] of [
      [-32, -13, 3.2, 1.2],
      [-30.5, -11.8, 2.4, 1.3],
      [-29, -10.6, 1.4, 0.9],
      [-20, -12.6, 2.2, 0.8],
    ])
      k.decal(w!, d!, x!, 0.015, z!, toon(C.grey1));
    for (let i = 0; i < 250; i++) {
      const x = -66 + r() * 107;
      const z = -23 + r() * 32;
      const ink = r() < 0.55 ? C.skin0 : r() < 0.5 ? C.grey6 : r() < 0.5 ? C.grey1 : C.blue3;
      k.decal(0.1 + r() * 0.3, 0.08 + r() * 0.12, x, 0.03, z, toon(ink), { rot: [0, 0, r() * 3] });
    }
    for (let i = 0; i < 38; i++)
      k.decal(
        1.4 + r() * 3,
        0.3 + r() * 0.4,
        -65 + r() * 105,
        0.02,
        KERB + 0.5 + r() * 0.5,
        toon(r() < 0.5 ? C.wood7 : C.grey4),
      );
  }

  // ======================================================================
  // The edges of where one can walk: things that would stop anybody
  // ======================================================================
  {
    const iron = toon(C.ink4);
    const bollards = (x: number, z0: number, z1: number) => {
      for (let z = z0; z <= z1 + 0.01; z += 2) {
        k.cyl(0.2, 0.24, 1.5, x, 0, z, iron, 8);
        k.sphere(0.25, x, 1.6, z, toon(C.ink5));
        k.cyl(0.25, 0.25, 0.16, x, 1.1, z, toon(C.grey6), 8);
        if (z + 2 <= z1 + 0.01)
          for (const [dz, y] of [
            [0.35, 1.05],
            [1, 0.88],
            [1.65, 1.05],
          ])
            k.box(0.09, 0.09, 0.72, x, y!, z + dz!, toon(C.ink3), { cast: false });
      }
    };
    bollards(REACH.west, -39, 8);
    bollards(REACH.east, -23, 9);
    k.collide(REACH.west + 0.25, -15, 0.6, 50);
    k.collide(REACH.east - 0.25, -7.6, 0.6, 35);
    // the north kerb: a low iron rail with oil tins of basil and geranium
    for (let x = REACH.east; x < REACH.west; x += 2.2) {
      k.box(0.12, 1.25, 0.12, x, 0, REACH.north, iron);
      for (const y of [0.4, 1.15]) k.box(2.2, 0.09, 0.09, x + 1.1, y, REACH.north, iron, { cast: false });
      if (r() < 0.62) {
        k.box(
          1.5,
          0.5,
          0.6,
          x + 1.1,
          1.05,
          REACH.north + 0.1,
          toon([C.red2, C.blue2, C.brass1, C.wood4][Math.floor(r() * 4)]!),
        );
        for (let i = 0; i < 5; i++)
          k.sphere(
            0.3,
            x + 0.55 + i * 0.28,
            1.7 + r() * 0.2,
            REACH.north + 0.1,
            toon(r() < 0.25 ? C.red4 : r() < 0.5 ? C.green4 : C.green3),
            {
              squash: [1, 0.8, 0.9],
            },
          );
      }
    }
    k.collide(-12, REACH.north + 0.2, 109, 0.7);
    // house walls, the alley between them
    k.collide(-40.5, FACE - 2, 59, 4.6);
    k.collide((HOTEL.x0 + HOTEL.x1) / 2, FACE - 8, HOTEL.x1 - HOTEL.x0, 16.6);
    k.collide(ALLEY.x0 - 0.5, -30, 1, 13);
    k.collide((ALLEY.x0 + ALLEY.x1) / 2, ALLEY.end, 8, 1);
    k.collide(40, -39.6, 5, 1);
  }

  // ======================================================================
  // Houses
  // ======================================================================
  const { GROUND, STOREY } = T;
  const top = (floors: number) => GROUND + floors * STOREY + 1.6;
  /** Mouldings, balconies and coolers on a front of the south side, where a man can see them. */
  const dress = (
    x0: number,
    x1: number,
    bays: number,
    floors: number,
    seed: number,
    stone: string,
    skip: number[] = [],
  ) => {
    const q = rng(seed);
    const w = x1 - x0;
    const mid = (x0 + x1) / 2;
    k.box(w + 0.5, 0.7, 1.1, mid, top(floors) - 1.1, FACE + 0.35, toon(stone));
    k.box(w + 0.1, 0.4, 0.6, mid, GROUND - 0.1, FACE + 0.2, toon(stone));
    for (let b = 0; b < bays; b++) {
      const cx = x0 + (w * (b + 0.5)) / bays;
      for (let f = 0; f < floors; f++) {
        const y = GROUND + f * STOREY + 0.45;
        if (!skip.includes(b) && (f % 2 === b % 2 || f === 0)) {
          k.push(cx, y, FACE);
          S.balcony(k, 3.6, stone);
          if (q() < 0.55) {
            k.push(0, 1.7, 1.62);
            S.washing(k, 3.2, seed + b * 7 + f);
            k.pop();
          }
          if (q() < 0.4) {
            k.push(1.1, 0, 0.7, -0.4 + q(), 2);
            S.dish(k, 0);
            k.pop();
          }
          k.pop();
        }
        if (q() < 0.5) {
          k.push(cx + 2.35, y + 2.2 + q() * 1.2, FACE, 0, 1.9);
          S.airConditioner(k);
          k.pop();
        }
      }
    }
    // rain pipes and a tangle of cables
    for (const x of [x0 + 0.4, x1 - 0.4]) k.box(0.2, top(floors) - 2, 0.2, x, 0.4, FACE + 0.12, toon(C.grey2));
    k.box(w, 0.07, 0.07, mid, GROUND - 0.55, FACE + 0.42, toon(C.ink3), { cast: false });
    k.box(w * 0.7, 0.06, 0.06, mid - 2, GROUND - 0.85, FACE + 0.42, toon(C.ink3), { cast: false, rot: [0, 0, 0.012] });
  };
  const solid = (x0: number, x1: number, z0: number, z1: number, h: number) => {
    k.box(x1 - x0 - 0.04, h, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2 - 0.02, toon(C.grey3));
    k.box(x1 - x0, 0.1, z1 - z0, (x0 + x1) / 2, h, (z0 + z1) / 2, painted(T.roofTexture()), { worldUV: [8, 8] });
  };
  {
    const tall = T.houseTexture("ochre", ["cloth", "door", "goods", "shutter"], 5, 6.25, 71);
    const cream = T.houseTexture("cream", ["shutter", "goods", "door", "cloth"], 5, 6.5, 72);
    const stone = T.houseTexture("stone", ["goods", "shutter", "cloth", "door"], 5, 6.5, 73);
    const long = T.houseTexture("ochre", ["cloth", "door", "goods", "goods", "shutter"], 5, 6.6, 70);
    const H = top(5);

    // the tall house at the east end, and what stands on across the side street
    solid(TALL.x0, TALL.x1, -52, FACE, H);
    front(painted(long), 33, H, -53.5, FACE, "n");
    front(painted(T.partyWallTexture()), 28, H, TALL.x1, FACE - 14, "w");
    dress(TALL.x0, TALL.x1, 5, 5, 31, C.skin0);
    solid(-110, SIDE.x0, -76, FACE, H);
    front(painted(cream), 26, H, -97, FACE, "n");
    dress(-110, -84, 4, 2, 32, C.grey6);
    front(painted(stone), 26, H, SIDE.x0, -37, "w");
    front(painted(tall), 26, H, SIDE.x0, -63, "w");
    for (const [i, z] of [-90, -118, -146].entries())
      front(hazed(T.farHouseTexture(i % 2 ? "sand" : "cream", 80 + i)), 28, 11 - i, SIDE.x0, z, "w");
    for (const [i, x] of [-124, -152, -180, -208].entries())
      front(
        hazed(T.farHouseTexture((["sand", "stone", "ochre"] as const)[i % 3]!, 90 + (i % 3))),
        28,
        38,
        x,
        FACE,
        "n",
      );

    // west of the cross street: the corner house, its long side in the shade
    solid(CROSS.wall, 118, -110, FACE, H);
    front(painted(stone), 26, H, 79, FACE, "n");
    dress(66, 92, 4, 5, 33, C.grey5);
    front(painted(tall), 26, H, 105, FACE, "n");
    dress(92, 118, 4, 3, 34, C.skin0);
    front(painted(cream), 26, H, CROSS.wall, -37, "e");
    front(painted(stone), 26, H, CROSS.wall, -63, "e");
    front(painted(tall), 26, H, CROSS.wall, -89, "e");
    for (const [i, z] of [-116, -144].entries())
      front(hazed(T.farHouseTexture(i ? "cream" : "ochre", 60 + i)), 28, 38, CROSS.wall, z, "e");
    // balconies down that side, seen end on
    for (let z = -28; z > -100; z -= 6.5)
      for (const f of [0, 1, 2, 3]) {
        if ((Math.round(z) + f) % 3 === 0) continue;
        k.push(CROSS.wall, GROUND + f * STOREY + 0.45, z, -HALF);
        S.balcony(k, 3.6, C.grey5);
        if ((Math.round(z) + f) % 2) {
          k.push(0, 1.7, 1.62);
          S.washing(k, 3.2, 50 + f - Math.round(z));
          k.pop();
        }
        k.pop();
      }
    // the other side of the cross street, past the little square behind the hotel
    for (const [i, z] of [-77, -103].entries()) front(painted(i ? stone : cream), 26, H, HOTEL.x1, z, "w");
    front(hazed(T.farHouseTexture("sand", 66)), 28, 38, HOTEL.x1, -130, "w");
    front(hazed(T.farHouseTexture("ochre", 65)), 28, 30, 14, -68, "w");
    // what closes the two long vistas
    front(hazed(T.farHouseTexture("ochre", 67)), 40, 17, 52, -160, "n");
    front(hazed(T.farHouseTexture("ochre", 68)), 28, 9, -77, -160, "n");

    // the north side: one-sided fronts, for the views that stand in the street
    for (const [i, x] of [-103, -77, -51, -25, 1, 25].entries())
      front(painted([cream, stone, tall, cream, stone, tall][i]!), 26, H, x, NORTH, "s");
    for (const x of [79, 105]) front(painted(x < 90 ? tall : cream), 26, H, x, NORTH, "s");
    for (const [i, x] of [-130, -158, -186, -214].entries())
      front(hazed(T.farHouseTexture(i % 2 ? "stone" : "sand", 97 + (i % 2))), 28, 38, x, NORTH, "s");
  }

  // ======================================================================
  // Hotel Windsor
  // ======================================================================
  {
    const cx = HOTEL.door;
    const mid = (HOTEL.x0 + HOTEL.x1) / 2;
    const { w, h, bay, base, slits, upper, floor } = T.HOTEL;
    const deep = FACE - HOTEL.z1;
    solid(HOTEL.x0, HOTEL.x1, HOTEL.z1, FACE, h);
    front(painted(T.hotelFacadeTexture("front")), w, h, mid, FACE, "n");
    front(painted(T.hotelFacadeTexture("side")), deep, h, HOTEL.x1, FACE - deep / 2, "w");
    front(painted(T.alleyTexture()), 16, 32, HOTEL.x0, FACE - 8, "e");
    front(painted(T.alleyTexture()), 14, 32, HOTEL.x0, FACE - 23, "e");
    k.box(w + 0.8, 0.8, deep + 0.8, mid, h - 0.5, FACE - deep / 2, toon(C.grey5));
    k.box(w - 1, 0.2, deep - 1, mid, h + 0.24, FACE - deep / 2, painted(T.roofTexture()), { worldUV: [8, 8] });
    // mouldings that catch the low sun
    for (const [y, out] of [
      [base - 0.2, 0.5],
      [slits - 0.1, 0.4],
      [upper - 0.2, 0.5],
    ]) {
      k.box(w + 0.1, 0.34, out!, mid, y!, FACE + out! / 2 - 0.05, toon(C.grey5));
      k.box(out!, 0.34, deep, HOTEL.x1 + out! / 2 - 0.05, y!, FACE - deep / 2, toon(C.grey5));
    }

    /** Three floors of rooms standing forward on dark timber corbels. */
    const oriel = (x: number, z: number, yaw: number) => {
      k.push(x, 0, z, yaw);
      const D = 1.7;
      const bw = 5.4;
      const y0 = upper + 0.4;
      k.box(bw, 16.2, D - 0.03, 0, y0, D / 2 - 0.02, toon(C.grey3));
      k.panel(bw, 16.2, 0, y0 + 8.1, D, painted(T.orielTexture()));
      k.box(bw + 0.4, 0.5, D + 0.3, 0, y0 + 16.2, D / 2, toon(C.grey5));
      k.box(bw + 0.24, 0.36, D + 0.2, 0, y0 - 0.36, D / 2, toon(C.wood1));
      for (let i = 0; i < 6; i++) {
        const bx = (i - 2.5) * 0.98;
        k.box(0.4, 0.7, D, bx, y0 - 1.0, D / 2, toon(C.wood2));
        k.box(0.4, 0.8, D * 0.5, bx, y0 - 1.75, D / 4, toon(C.wood1));
      }
      for (let f = 0; f < 3; f++) {
        const y = y0 + f * floor + 0.9;
        for (const dy of [0, 1.4]) k.box(4.4, 0.1, 0.1, 0, y + dy, D + 0.2, toon(C.ink3), { cast: false });
        for (let i = 0; i <= 12; i++)
          k.box(0.07, 1.4, 0.07, -2.2 + i * 0.366, y, D + 0.2, toon(C.ink3), { cast: false });
      }
      k.pop();
    };
    for (const b of [1, 5]) oriel(HOTEL.x0 + bay * (b + 0.5), FACE, 0);
    for (const b of [1, 3]) oriel(HOTEL.x1, FACE - bay * (b + 0.5), HALF);
    for (let f = 0; f < 3; f++)
      for (const b of [3]) {
        k.push(HOTEL.x0 + bay * (b + 0.5), upper + f * floor + 0.8, FACE);
        S.balcony(k, 5);
        if (f === 1) {
          k.push(0.4, 1.7, 1.62);
          S.washing(k, 3.4, 77);
          k.pop();
        }
        k.pop();
      }
    // what forty summers have hung on the wall
    for (const [x, y] of [
      [-1.6, 10.2],
      [22.2, 10.6],
      [11.6, 15.0],
      [34.4, 10.4],
      [28.4, 15.2],
      [0.4, 20.6],
      [22.4, 26.0],
      [35.4, 31.0],
    ]) {
      k.push(x!, y!, FACE, 0, 1.9);
      S.airConditioner(k);
      k.pop();
    }
    for (const x of [2.1, 37.6]) k.box(0.22, h - 2, 0.22, x, 0.5, FACE + 0.14, toon(C.grey2));
    k.box(29, 0.08, 0.08, 17, base - 0.7, FACE + 0.3, toon(C.ink3), { cast: false });

    // the door, its boards, its bronze plates
    k.panel(4.8, 5.7, cx, 3.05, FACE + 0.12, painted(T.hotelDoorTexture(), C.ink3));
    for (const s of [-1, 1]) {
      k.box(0.3, 5.9, 0.34, cx + s * 2.52, 0, FACE + 0.16, toon(C.green2));
      k.box(1.7, 0.34, 0.5, cx + s * 3.25, 7.95, FACE + 0.2, toon(C.grey5));
      k.box(1.24, 1.9, 0.14, cx + s * 3.25, 2.3, FACE + 0.08, toon(C.brass0));
      for (let i = 0; i < 9; i++)
        k.box(0.96 - (i % 2) * 0.2, 0.08, 0.05, cx + s * 3.25, 2.5 + i * 0.18, FACE + 0.18, toon(C.brass2), {
          cast: false,
        });
      for (let i = 0; i < 3; i++)
        k.box(0.07, 1.6, 0.05, cx + s * 3.25 - 0.3 + i * 0.3, 2.45, FACE + 0.18, toon(C.brass1), { cast: false });
    }
    k.box(6.2, 0.16, 1.7, cx, 0, FACE + 0.85, toon(C.grey4));
    k.box(5.2, 0.16, 0.9, cx, 0.16, FACE + 0.45, toon(C.grey5));
    board(T.latinSign("WINDSOR HOTEL", C.brass3, C.green2, C.green1), cx, 6.55, FACE + 0.8, 1.95);
    board(T.arabicSign("فندق وندسور", 82, 18, C.ink3, C.grey6, C.grey3), cx, 8.3, FACE + 1.0, 1.95);
    // the lantern on its bracket
    k.box(0.1, 0.1, 0.9, cx + 4.35, 5.4, FACE + 0.45, toon(C.ink2));
    k.cyl(0.32, 0.2, 0.8, cx + 4.35, 4.4, FACE + 0.85, toon(C.brass3, { emissive: C.brass0 }), 6);
    k.cyl(0.05, 0.42, 0.3, cx + 4.35, 5.2, FACE + 0.85, toon(C.ink2), 6);
    k.cyl(0.16, 0.04, 0.24, cx + 4.35, 4.16, FACE + 0.85, toon(C.ink2), 6);

    // the canopy: iron ribs fanning from one hub, finials along the rim
    const iron = toon(C.ink3);
    k.box(MARQUISE.w * 2 + 0.2, 0.24, 0.24, cx, MARQUISE.y - 0.1, FACE + 0.16, iron);
    for (let i = 0; i <= MARQUISE.panes; i++) {
      const [x, y, z] = rim(i);
      const run = Math.hypot(x, z - FACE);
      const fall = MARQUISE.y - y;
      k.push(cx, 0, FACE, Math.atan2(x, z - FACE));
      k.box(0.11, 0.13, Math.hypot(run, fall), 0, (MARQUISE.y + y) / 2, run / 2, iron, {
        rot: [Math.atan2(fall, run), 0, 0],
        cast: false,
      });
      k.pop();
      k.cyl(0, 0.1, 0.5, cx + x, y + 0.05, z, toon(C.ink2), 5);
      k.sphere(0.09, cx + x, y + 0.34, z, toon(C.ink2));
      if (i === MARQUISE.panes) continue;
      const [nx, ny, nz] = rim(i + 1);
      k.push(cx + (x + nx) / 2, (y + ny) / 2 - 0.14, (z + nz) / 2, Math.atan2(z - nz, nx - x));
      k.box(Math.hypot(nx - x, nz - z) + 0.05, 0.24, 0.08, 0, 0, 0, iron);
      k.pop();
    }
    for (const s of [-1, 1]) {
      k.box(0.13, 0.13, 3.3, cx + s * 5.25, MARQUISE.y - 1.9, FACE + 1.3, iron, { rot: [-0.86, 0, 0], cast: false });
      k.box(0.13, 3.0, 0.13, cx + s * 5.25, MARQUISE.y - 3.1, FACE + 0.14, iron);
      for (let i = 0; i < 3; i++)
        k.cyl(
          0.3 - i * 0.07,
          0.3 - i * 0.07,
          0.07,
          cx + s * 5.25,
          MARQUISE.y - 2.2 + i * 0.55,
          FACE + 0.5 + i * 0.5,
          iron,
          10,
          {
            rot: [0, 0, HALF],
            cast: false, // a streak of shade over the board would swallow the letters' dots
          },
        );
    }
    k.spot("hotel_door", cx, 1.6, FACE + 0.9, { reach: 2.9 });
    k.spot("plate", cx + 3.3, 3.2, FACE + 0.8, { reach: 2.3 });

    // faded letters by the corner, the street's blue plate
    k.panel(8.8, 1.42, 32.6, 7.0, FACE + 0.06, painted(T.latinSign("HOTEL WINDSOR", C.wood2, C.grey3, C.grey3)));
    board(T.arabicSign("شارع\nالألفي", 42, 40, C.grey6, C.blue2, C.grey5), 35.5, 5.2, FACE + 0.5, 1.7, 0.1, C.blue0);

    // the electrical cabinet and the street's cat; the tourist policeman on his plastic chair
    k.box(2.2, 2.5, 0.8, 6.4, 0, FACE + 0.55, toon(C.grey4));
    k.box(2.3, 0.14, 0.9, 6.4, 2.5, FACE + 0.55, toon(C.grey5));
    k.box(0.06, 2.3, 0.03, 6.4, 0.12, FACE + 0.96, toon(C.grey2), { cast: false });
    k.box(0.6, 0.16, 0.03, 6.95, 1.9, FACE + 0.96, toon(C.red4), { cast: false });
    S.cat(k, 5.9, 2.64, FACE + 0.6, C.wood5);
    k.collide(6.4, FACE + 0.6, 2.2, 1);
    human(23.6, -22.2, () => S.plasticChair(k, 0, 0, -0.25, C.wood3));
    still("officer", 23.6, -22.1, -0.25, {
      pose: "sit",
      head: 0.35,
      recolor: [
        [C.blue4, C.grey6],
        [C.blue3, C.grey5],
        [C.blue0, C.grey6],
        [C.blue2, C.grey5],
      ],
    });

    // the shoe shiner by the door: stool, box with brass studs, footrest, brushes, tins
    k.push(10.8, 0, -21.8, 0, 1 / K);
    k.box(0.7, 0.98, 0.6, 0, 0, 0, toon(C.wood2));
    k.box(0.9, 0.5, 0.56, 0, 0, 0.9, toon(C.wood4));
    k.box(0.96, 0.07, 0.62, 0, 0.5, 0.9, toon(C.brass1));
    for (let i = 0; i < 5; i++) k.sphere(0.05, -0.36 + i * 0.18, 0.3, 1.19, toon(C.brass3));
    k.box(0.2, 0.22, 0.4, 0, 0.57, 0.93, toon(C.brass2), { rot: [-0.25, 0, 0] });
    for (const [x, c] of [
      [-0.35, C.ink2],
      [0.35, C.wood3],
    ] as const) {
      k.box(0.26, 0.12, 0.12, x, 0.57, 0.85, toon(c));
      k.cyl(0.09, 0.09, 0.07, x, 0.57, 1.1, toon(C.grey5), 8);
    }
    // the chair his customers get
    S.plasticChair(k, 1.5, 0.9, -1.2, C.grey6);
    k.collide(0, 0.9, 0.95, 0.6);
    k.spot("shine", 0, 0, 0.1, { face: 0.2, reach: 2.8 });
    k.pop();
  }

  // ======================================================================
  // The alley
  // ======================================================================
  {
    const mid = (ALLEY.x0 + ALLEY.x1) / 2;
    front(painted(T.alleyTexture()), 16, 32, ALLEY.x0, FACE - 8, "w", -16);
    // past the two houses the alley runs on between lower walls
    for (const [x, looks] of [
      [ALLEY.x0, "w"],
      [ALLEY.x1, "e"],
    ] as const)
      for (const z of [-48, -64]) front(painted(T.alleyTexture()), 16, 32, x, z, looks, -19);
    k.box(26, 15.1, 0.1, CAFE.x0 + 13, 0, -70, toon(C.grey3));
    for (const [z, y, seed] of [
      [-28, 8.6, 1],
      [-34, 11.2, 2],
      [-41, 9.0, 3],
      [-49, 12.4, 4],
      [-57, 10.0, 5],
    ]) {
      k.push(mid, y!, z!);
      S.washing(k, 6.9, seed! * 13);
      k.pop();
    }
    // a hand cart and crates bar the way; past them the alley goes on without him
    for (const [x, z, n] of [
      [-9.8, -36, 3],
      [-8.4, -36.3, 2],
      [-5.0, -36.1, 3],
      [-10, -30, 1],
    ])
      for (let i = 0; i < n!; i++) {
        k.box(1.3, 0.8, 0.9, x!, i * 0.84, z!, toon(i % 2 ? C.wood5 : C.wood4), { rot: [0, i * 0.12, 0] });
        k.box(1.2, 0.06, 0.8, x!, i * 0.84 + 0.8, z!, toon(C.wood2));
      }
    k.box(2.2, 0.14, 1.3, -6.8, 1.1, -36, toon(C.blue2));
    for (const s of [-1, 1])
      k.cyl(0.55, 0.55, 0.12, -6.8 + s * 1.15, 0.49, -36, toon(C.ink2), 12, { rot: [0, 0, HALF] });
    for (const [z, x] of [
      [-32, ALLEY.x1 - 0.1],
      [-46, ALLEY.x0 + 0.1],
      [-55, ALLEY.x1 - 0.1],
    ])
      k.box(0.3, 0.7, 0.4, x!, 6.2, z!, toon(C.brass3, { emissive: C.brass1 }));
    front(painted(T.houseTexture("stone", ["shutter", "door", "goods"], 1, 6.5, 75)), 19.5, top(1), mid + 1, -72, "n");
    k.collide(-10, -30, 1.3, 1);
  }

  // ======================================================================
  // The coffee house, and the juice shop at its end
  // ======================================================================
  {
    const H = top(1);
    const mid = (CAFE.x0 + CAFE.x1) / 2;
    solid(CAFE.x0, CAFE.x1, -40, FACE, H);
    front(painted(T.houseTexture("sand", ["juice", "cafe", "cafe", "cafe"], 1, 6.5, 74)), 26, H, mid, FACE, "n");
    dress(CAFE.x0, CAFE.x1, 4, 1, 35, C.skin1);
    board(
      T.arabicSign("قهوة", 48, 22, C.grey6, C.green2, C.brass2, 18, "normal"),
      -19.8,
      6.9,
      FACE + 1.5,
      2.0,
      0.2,
      C.green1,
    );
    board(T.arabicSign("عصير قصب", 72, 18, C.grey6, C.red3, C.brass2), -32.4, 6.9, FACE + 1.5, 1.95, 0.2);
    board(T.arabicSign("خياط", 36, 18, C.grey6, C.red3, C.grey4), -13.6, 9.8, FACE + 1.7, 2.0, 0.15);
    board(T.latinSign("CAFE", C.brass3, C.green2, C.green1), -25.0, 6.9, FACE + 1.5, 2.2);
    // roofs: tanks, dishes, a pigeon loft, somebody's washing
    k.push(-30, H + 0.1, -31);
    for (const [x, z] of [
      [0, 0],
      [1.6, 0.6],
      [13, -3],
    ])
      k.cyl(0.9, 0.9, 1.7, x!, 0.5, z!, toon(C.grey5), 10);
    k.box(3, 4.2, 2.6, 6, 0, -4, toon(C.wood5));
    k.box(3.6, 0.3, 3.2, 6, 4.2, -4, toon(C.blue2));
    for (let i = 0; i < 6; i++)
      k.box(0.4, 0.4, 0.05, 4.9 + (i % 3) * 1.1, 1.6 + Math.floor(i / 3) * 1.2, -2.68, toon(C.ink3), { cast: false });
    for (const [x, z, turn] of [
      [3, 4, 0.5],
      [10, 5, 0.7],
      [16, 3, 0.4],
    ]) {
      k.push(x!, 0, z!, turn!, 2.4);
      S.dish(k, 0);
      k.pop();
    }
    k.push(12, 3.4, 1);
    S.washing(k, 7, 91);
    k.pop();
    // the owner of the pigeons, who calls them in with a flag
    k.push(8.6, 0, 1.4, 0.5, 1 / K);
    extra(k, {
      who: "townman",
      x: 0,
      z: 0,
      yaw: 0,
      pose: "stand",
      bend: { upperArmR: -2.5, foreArmR: -0.3 },
      recolor: [[C.blue1, C.grey6]],
    });
    k.pop();
    k.pop();

    // the terrace
    const greens = [C.green4, C.blue3, C.green4, C.grey6, C.blue3, C.red4];
    type Sitter = [Extra["who"], dx: number, dz: number, yaw: number, recolor: [string, string][]];
    const tables: { at: [number, number]; top: string; third?: boolean; pipe?: boolean; who?: Sitter[] }[] = [
      { at: [-13.8, -15.2], top: C.grey5 },
      {
        at: [-17.6, -19.6],
        top: C.brass3,
        who: [
          ["oldman", -1.15, 0, HALF, []],
          ["cabbie", 1.15, 0, -HALF, [[C.wood3, C.blue2]]],
        ],
      },
      {
        at: [-19.6, -14.4],
        top: C.brass3,
        third: true,
        pipe: true,
        who: [
          ["townman", -1.15, 0, HALF, [[C.blue1, C.grey3]]],
          ["oldclerk", 1.15, 0, -HALF, []],
        ],
      },
      { at: [-23.4, -18.6], top: C.grey5 },
      {
        at: [-25.6, -12.6],
        top: C.brass3,
        third: true,
        pipe: true,
        who: [
          [
            "townman",
            -1.15,
            0,
            HALF,
            [
              [C.blue1, C.wood4],
              [C.blue0, C.wood3],
            ],
          ],
          ["oldman", 0.1, -1.2, 0, [[C.grey5, C.blue4]]],
        ],
      },
      { at: [-29.4, -17.2], top: C.brass3, pipe: true, who: [["youth", 1.15, 0, -HALF, []]] },
      { at: [-17.4, -10.6], top: C.grey5 },
    ];
    for (const [i, t] of tables.entries())
      human(...t.at, () => {
        const seat = (x: number, z: number, turn: number, n: number) =>
          S.plasticChair(k, x, z, turn, greens[(i + n) % 6]!);
        S.tinTable(k, 0, 0, t.top);
        seat(-1.15, 0, HALF, 0);
        seat(1.15, 0, -HALF, 2);
        if (t.third) seat(0.1, -1.2, 0, 1);
        teaGlass(k, -0.25, 1.18, 0.1);
        if (i % 2) teaGlass(k, 0.28, 1.18, -0.12);
        if (t.pipe) S.waterPipe(k, -1.5, 0.95);
        if (i === 0) {
          S.backgammon(k, 0, 1.18, 0);
          k.spot("cafe", 0, 1.5, 0.3, { reach: 2.7 });
        }
        for (const [who, x, z, yaw, recolor] of t.who ?? []) {
          extra(k, { who, x, z, yaw, pose: "sit", recolor });
          k.collide(x, z, 0.75, 0.75);
        }
      });
    still("teaboy", -21.4, -21.8, 0.35);
    for (const [x, body] of [
      [-30.0, C.red4],
      [-11.9, C.blue2],
    ] as const) {
      k.push(x, 0, FACE + 0.9, 0, 1.3);
      S.fridge(k, 0, 0, body, C.grey6);
      k.pop();
      k.collide(x, FACE + 0.9, 1.4, 1.2);
    }

    // juice: counter, press, glasses, fruit in nets, cane at the corner
    k.push(-39.5, 0, -16.4);
    k.box(4.6, 1.7, 0.8, 5.8, 0, -6.4, toon(C.blue2));
    for (let x = 3.7; x < 8.1; x += 0.42) k.box(0.28, 0.28, 0.03, x, 0.9, -5.98, toon(C.grey6), { cast: false });
    k.box(4.9, 0.12, 1.0, 5.8, 1.7, -6.4, toon(C.grey5));
    k.box(1.0, 1.1, 0.6, 4.2, 1.82, -6.4, toon(C.grey3));
    k.cyl(0.42, 0.42, 0.14, 4.2, 2.3, -6.05, toon(C.grey5), 12, { rot: [HALF, 0, 0] });
    for (let i = 0; i < 6; i++) teaGlass(k, 5.4 + i * 0.3, 1.82, -6.2);
    k.cyl(0.24, 0.2, 0.6, 7.6, 1.82, -6.4, toon(C.green5, { emissive: C.green1 }), 10);
    k.push(0, 1.7, 0.9);
    // oranges and mangoes in nets, cane leaning at the corner
    for (const [x, n, c] of [
      [2.7, 9, C.wood7],
      [3.4, 6, C.brass2],
      [7.9, 8, C.red5],
      [8.6, 7, C.wood7],
      [9.3, 6, C.green4],
    ] as const) {
      k.box(0.03, 0.6, 0.03, x, 2.75, -7.5 + 0.55, toon(C.ink4), { cast: false });
      for (let i = 0; i < n; i++)
        k.sphere(
          0.15,
          x + ((i % 3) - 1) * 0.17 * (i > 5 ? 0.5 : 1),
          2.72 - Math.floor(i / 3) * 0.24,
          -7.5 + 0.55 + (i % 2) * 0.1,
          toon(c),
        );
    }
    for (let i = 0; i < 11; i++)
      k.cyl(
        0.05,
        0.06,
        3.1 + r() * 0.5,
        9.9 + r() * 0.6,
        0,
        -7.5 + 0.4 + r() * 0.3,
        toon(i % 3 ? C.green5 : C.brass1),
        5,
        {
          rot: [-0.08, 0, (r() - 0.5) * 0.18],
        },
      );
    k.pop();
    k.collide(5.8, -6.4, 4.9, 1.1);
    k.collide(10.2, -6.9, 1.0, 0.9);
    k.spot("juice", 5.8, 2.2, -5.7, { reach: 2.6 });
    k.pop();
    still("townwoman", -32.4, -20.4, Math.PI - 0.3, {
      recolor: [
        [C.red2, C.ink3],
        [C.red1, C.ink2],
        [C.grey5, C.ink3],
      ],
    });
    still("townman", -34.6, -23.6, 0.1, { recolor: [[C.blue1, C.grey6]] });

    // the flat roofs behind it, low enough to let the sky and the far city through
    const blocks: [number, number, number, number, number][] = [
      [-36, -24, -56, -43, 10.5],
      [-23, -12, -62, -44, 12.0],
      [-58, -38, -84, -60, 11.0],
      [-36, -20, -86, -66, 13.4],
      [-58, -30, -118, -92, 14.6],
      [-28, -8, -120, -92, 12.8],
    ];
    const wall = hazed(T.farHouseTexture("sand", 55), 0.78);
    for (const [i, [x0, x1, z0, z1, h]] of blocks.entries()) {
      solid(x0, x1, z0, z1, h);
      front(i % 2 ? hazed(T.farHouseTexture("cream", 56), 0.78) : wall, x1 - x0, h, (x0 + x1) / 2, z1 + 0.05, "n");
      const q = rng(i + 5);
      for (let j = 0; j < 7; j++) {
        const x = x0 + 1.5 + q() * (x1 - x0 - 3);
        const z = z0 + 1.5 + q() * (z1 - z0 - 3);
        if (q() < 0.5) {
          k.push(x, h + 0.1, z, 0.3 + q() * 0.6, 2.2);
          S.dish(k, 0);
          k.pop();
        } else if (q() < 0.6) k.cyl(0.9, 0.9, 1.8, x, h + 0.5, z, toon(q() < 0.5 ? C.grey5 : C.grey4), 9);
        else k.box(3 + q() * 2, 2.4, 2.6, x, h, z, toon(q() < 0.5 ? C.wood6 : C.grey4));
      }
      if (i % 2) {
        k.push((x0 + x1) / 2, h + 2.6, z1 - 3);
        S.washing(k, 8, i * 17);
        k.pop();
      }
    }
  }

  // ======================================================================
  // Boards up the tall fronts, awnings over the shops
  // ======================================================================
  {
    const photo = T.arabicSign("تصوير", 42, 18, C.brass3, C.blue1, C.grey4);
    const tailor = T.arabicSign("خياط", 36, 18, C.grey6, C.red3, C.grey4);
    const smoke = T.arabicSign("سجائر", 46, 18, C.grey6, C.red3, C.grey4);
    board(tailor, -66.7, 6.9, FACE + 1.5, 2);
    board(photo, -53.5, 6.9, FACE + 1.5, 2, 0.2, C.blue0);
    board(smoke, -46.9, 6.9, FACE + 1.5, 2);
    board(photo, -40.3, 12.6, FACE + 1.8, 2, 0.1, C.blue0);
    board(T.latinSign("TAILOR", C.grey6, C.red3, C.red2), -60.1, 9.2, FACE + 2.9, 2.1, 0.1);
    board(smoke, 70, 6.9, FACE + 1.5, 2);
    board(photo, 83, 6.9, FACE + 1.5, 2, 0.2, C.blue0);
    board(tailor, 76, 12.6, FACE + 1.8, 2);
    board(photo, -91, 6.9, FACE + 1.5, 2, 0.2, C.blue0);
    // boards end on, stacked down the shaded side of the cross street
    for (const [i, [z, y, map]] of (
      [
        [-31, 9.5, tailor],
        [-37, 14, photo],
        [-44, 9.2, smoke],
        [-52, 12.5, tailor],
        [-60, 9.0, photo],
        [-72, 11, smoke],
      ] as const
    ).entries()) {
      const img = map.image as { width: number; height: number };
      const w = (img.width / 16) * 1.9;
      const h = (img.height / 16) * 1.9;
      k.box(w + 0.2, h + 0.2, 0.2, CROSS.wall - w / 2 - 0.5, y - h / 2 - 0.1, z - 0.12, toon(i % 2 ? C.grey4 : C.ink4));
      k.panel(w, h, CROSS.wall - w / 2 - 0.5, y, z, painted(map, C.wood5));
    }
  }

  // ======================================================================
  // The kiosk with the telephone, against the hotel's blind wall
  // ======================================================================
  {
    k.push(29.4, 0, -21.3, 0, 1 / K);
    const green = toon(C.green3);
    const dark = toon(C.green2);
    k.box(2.8, 3.4, 0.16, 0, 0, -0.72, dark);
    for (const s of [-1.42, 1.42]) {
      k.box(0.14, 1.35, 1.8, s, 0, 0.18, green);
      k.box(0.14, 3.6, 0.14, s, 0, -0.66, green);
    }
    k.box(3.1, 0.14, 0.7, 0, 3.5, -0.55, green);
    // shelves of cigarette packets and match boxes
    for (let row = 0; row < 3; row++) {
      k.box(2.6, 0.07, 0.3, 0, 1.55 + row * 0.6, -0.5, toon(C.wood4));
      for (let i = 0; i < 11; i++)
        k.box(
          0.18,
          0.28 + (row % 2) * 0.06,
          0.16,
          -1.2 + i * 0.24,
          1.62 + row * 0.6,
          -0.5,
          toon([C.red4, C.grey6, C.blue2, C.brass2, C.green5, C.wood6][(i * 5 + row * 3) % 6]!),
        );
    }
    // counter
    k.box(2.9, 1.3, 0.34, 0, 0, 1.0, green);
    k.box(3.0, 0.1, 0.56, 0, 1.3, 0.98, toon(C.wood5));
    for (let i = 0; i < 6; i++) k.box(0.34, 0.9, 0.03, -1.18 + i * 0.47, 0.2, 1.18, dark, { cast: false });
    // the grey telephone, its coiled lead, the tin of coins
    k.box(0.46, 0.16, 0.36, -0.75, 1.4, 1.0, toon(C.grey4));
    k.box(0.56, 0.1, 0.12, -0.75, 1.58, 0.93, toon(C.grey5));
    for (const s of [-0.24, 0.24]) k.box(0.14, 0.14, 0.14, -0.75 + s, 1.52, 0.93, toon(C.grey5));
    k.sphere(0.08, -0.75, 1.59, 1.08, toon(C.ink4), { squash: [1, 0.3, 1] });
    k.cyl(0.13, 0.13, 0.2, -0.15, 1.4, 1.02, toon(C.brass1), 9);
    // paper cones of sunflower seed, boxes of matches
    for (let i = 0; i < 4; i++) {
      k.cyl(0.13, 0.02, 0.36, 0.3 + i * 0.24, 1.38, 1.0, toon(C.grey6), 6, { rot: [0.1, 0, 0] });
      k.cyl(0.11, 0.11, 0.04, 0.3 + i * 0.24, 1.72, 1.03, toon(C.wood2), 6);
    }
    for (let i = 0; i < 3; i++) k.box(0.2, 0.08, 0.14, 1.28, 1.4 + i * 0.085, 0.98, toon(i % 2 ? C.blue3 : C.brass3));
    // newspapers pegged up either side
    for (const s of [-1, 1])
      for (let row = 0; row < 3; row++) {
        const px = s * 1.82;
        k.box(0.62, 0.42, 0.05, px, 0.3 + row * 0.56, 1.0 - row * 0.05, toon(row % 2 ? C.grey5 : C.grey6), {
          rot: [-0.3, 0, 0],
        });
        k.box(0.5, 0.07, 0.02, px, 0.6 + row * 0.56, 1.0 - row * 0.05, toon(C.ink4), {
          rot: [-0.3, 0, 0],
          cast: false,
        });
        k.box(0.24, 0.16, 0.02, px - 0.1, 0.38 + row * 0.56, 1.09 - row * 0.05, toon(C.grey2), {
          rot: [-0.3, 0, 0],
          cast: false,
        });
      }
    board(T.arabicSign("سجائر", 46, 18, C.grey6, C.red3, C.grey4), 0, 4.75, -0.4, 1.55);
    board(T.arabicSign("تليفون", 42, 18, C.ink3, C.grey6, C.brass2), 0, 0.84, 1.34, 1.25, 0.12);
    k.collide(0, 0.15, 3.1, 2.0);
    for (const s of [-1.82, 1.82]) k.collide(s, 0.95, 0.66, 0.4);
    // crates of empties beside it
    for (const [x, z, n] of [
      [2.7, 0.1, 4],
      [3.6, 0.3, 2],
      [2.8, 0.95, 2],
    ])
      for (let i = 0; i < n!; i++) {
        k.box(0.86, 0.4, 0.74, x!, i * 0.43, z!, toon(i % 2 ? C.red3 : C.blue2), { rot: [0, i * 0.08, 0] });
        for (let b = 0; b < 6; b++)
          k.cyl(
            0.07,
            0.07,
            0.1,
            x! - 0.22 + (b % 3) * 0.22,
            i * 0.43 + 0.38,
            z! - 0.14 + (b > 2 ? 0.28 : 0),
            toon(C.green4),
            6,
          );
      }
    k.collide(3.1, 0.4, 1.9, 1.5);
    k.collide(0, -1.4, 3.4, 1.4);
    k.spot("kiosk", 0, 0, 0.05, { reach: 3.3 });
    k.pop();
  }

  // ======================================================================
  // The bookseller's trestle
  // ======================================================================
  {
    const wood = toon(C.wood4);
    k.push(0.4, 0, -20.5, 0, 1 / K);
    k.box(3.3, 0.1, 1.4, 0, 1.05, 0, wood);
    for (const s of [-1.45, 1.45])
      for (const lean of [-0.3, 0.3]) k.box(0.09, 1.12, 0.09, s, 0, lean * 1.4, toon(C.wood2), { rot: [lean, 0, 0] });
    const covers = [C.red3, C.blue2, C.green3, C.wood7, C.grey6, C.brass2, C.dusk0, C.red5, C.blue4, C.grey4];
    const books = rng(88);
    for (let col = 0; col < 7; col++)
      for (let row = 0; row < 3; row++) {
        const bx = -1.38 + col * 0.46;
        const bz = -0.34 + row * 0.38;
        const n = 1 + Math.floor(books() * 3);
        const turn = (books() - 0.5) * 0.3;
        const c = covers[Math.floor(books() * covers.length)]!;
        k.box(0.38, 0.05 * n, 0.3, bx, 1.15, bz, toon(C.grey5), { rot: [0, turn, 0] });
        k.box(0.39, 0.03, 0.31, bx, 1.15 + 0.05 * n, bz, toon(c), { rot: [0, turn, 0] });
        k.box(0.26, 0.012, 0.05, bx, 1.18 + 0.05 * n, bz - 0.07, toon(c === C.grey6 ? C.ink4 : C.grey6), {
          rot: [0, turn, 0],
          cast: false,
        });
        // the yellow frames of old magazines
        if (row === 2 && col % 3 === 0) {
          k.box(0.34, 0.012, 0.26, bx, 1.182 + 0.05 * n, bz, toon(C.brass3), { cast: false });
          k.box(0.24, 0.014, 0.17, bx, 1.184 + 0.05 * n, bz + 0.02, toon(C.wood4), { cast: false });
        }
      }
    // the display board with its string
    k.box(3.3, 0.86, 0.08, 0, 1.15, -0.72, wood, { rot: [-0.25, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const bx = -1.42 + i * 0.405;
      const c = covers[(i * 3 + 1) % covers.length]!;
      k.box(0.34, 0.54 + (i % 3) * 0.06, 0.05, bx, 1.33, -0.71, toon(c), { rot: [-0.25, 0, 0] });
      k.box(0.22, 0.07, 0.02, bx, 1.73, -0.77, toon(c === C.grey6 ? C.ink4 : C.grey6), {
        rot: [-0.25, 0, 0],
        cast: false,
      });
    }
    k.box(3.3, 0.025, 0.025, 0, 1.55, -0.66, toon(C.grey6), { cast: false });
    for (const [bx, n, seed] of [
      [-2.05, 5, 3],
      [2.05, 4, 4],
      [1.5, 2, 5],
    ]) {
      const pile = rng(seed!);
      for (let i = 0; i < n!; i++)
        k.box(
          0.55 - pile() * 0.1,
          0.12,
          0.42,
          bx!,
          i * 0.125,
          0.45 + (pile() - 0.5) * 0.1,
          toon(covers[(i + seed!) % 10]!),
          {
            rot: [0, (pile() - 0.5) * 0.4, 0],
          },
        );
    }
    k.collide(0, 0, 3.4, 1.5);
    k.collide(-2.05, 0.45, 0.6, 0.5);
    k.collide(2.05, 0.45, 0.6, 0.5);
    k.spot("books", -0.9, 0, -1.35, { face: 0.2, reach: 3 });
    k.spot("pile", 1.2, 1.5, 0.5, { reach: 2.3 });
    k.pop();
  }

  // ======================================================================
  // The open street
  // ======================================================================
  {
    // the melon cart, stopped at the kerb near the corner
    k.push(33.2, 0, -11.4, 0, 1.15);
    S.donkeyCart(k, true);
    k.collide(1.05, 0, 5.6, 1.8);
    k.spot("cart", 0.6, 1.7, -0.3, { reach: 2.9 });
    k.pop();
    still("townman", 30.4, -11.2, 0.6, {
      recolor: [
        [C.blue1, C.green2],
        [C.blue0, C.green1],
      ],
    });

    for (const x of LAMPS) {
      k.push(x, 0, KERB + 0.9);
      S.lampPost(k);
      k.pop();
    }
    for (const [x] of TREES) k.collide(x, -16.2, 1.3, 1.3);
    for (const [x, seed] of [
      [70, 51],
      [84, 53],
      [-90, 55],
      [-102, 57],
    ]) {
      k.push(x!, 0, -16.2);
      S.streetTree(k, seed!, 10);
      k.pop();
    }
    for (const x of [-51, -31, -15, 3, 21]) human(x, 7.6, () => P.bench(k, 2.8), Math.PI);

    // traders with their stock on a sheet
    for (const [x, z, seed, cloth] of [
      [12.6, 4.4, 3, C.blue1],
      [24.4, 2.4, 7, C.red2],
      [-8.4, 4.8, 5, C.red2],
      [-40.4, 4.2, 9, C.green2],
      [-47.5, -10.6, 11, C.wood4],
    ] as const) {
      const q = rng(seed);
      k.decal(4.4, 2.4, x, 0.04, z, toon(cloth), { rot: [0, 0, (q() - 0.5) * 0.16] });
      for (let i = 0; i < 16; i++) {
        const bx = x - 1.8 + (i % 8) * 0.51;
        const bz = z - 0.55 + Math.floor(i / 8) * 1.05;
        const c = [C.grey6, C.red4, C.blue4, C.brass2, C.green5, C.wood6, C.blue2][Math.floor(q() * 7)]!;
        if (seed % 2 === 1 && seed < 6)
          k.box(0.4, 0.14 + q() * 0.3, 0.7, bx, 0.05, bz, toon(c), { rot: [0, (q() - 0.5) * 0.3, 0] });
        else k.sphere(0.24, bx, 0.24, bz, toon([C.wood7, C.red5, C.brass3][i % 3]!));
      }
      k.collide(x, z, 4.2, 2.2);
      still(q() < 0.5 ? "youth" : "townwoman", x + 3.2, z + 0.3, -1.1, {
        recolor: [
          [C.red2, C.blue1],
          [C.red1, C.blue0],
        ],
      });
    }
    // a barrow of oranges, and people who have stopped
    k.push(-45.6, 0, -4.6, 0.2);
    k.box(3.4, 0.2, 1.9, 0, 1.3, 0, toon(C.wood5));
    for (const s of [-1, 1]) {
      k.box(3.4, 0.5, 0.12, 0, 1.4, s * 0.95, toon(C.green3));
      k.cyl(0.65, 0.65, 0.14, -0.8, 0.58, s * 1.02, toon(C.ink2), 14, { rot: [HALF, 0, 0] });
      k.box(1.2, 0.12, 0.12, 2.1, 1.3, s * 0.7, toon(C.wood3));
      k.box(0.14, 1.3, 0.14, 1.4, 0, s * 0.8, toon(C.wood3));
    }
    for (let i = 0; i < 46; i++)
      k.sphere(
        0.2,
        -1.5 + (i % 12) * 0.27,
        1.62 + Math.floor(i / 24) * 0.24,
        -0.6 + (Math.floor(i / 12) % 2) * 0.55 + (i % 3) * 0.14,
        toon(i % 4 ? C.wood7 : C.red5),
      );
    k.collide(0.3, 0, 4.4, 2.2);
    k.pop();
    const idle: [Extra["who"], number, number, number, [string, string][]][] = [
      [
        "townman",
        21.6,
        -1.8,
        0.9,
        [
          [C.blue1, C.wood5],
          [C.blue0, C.wood4],
        ],
      ],
      ["oldclerk", 23.1, -1.2, -1.5, []],
      ["oldman", -47.9, -6.6, 0.9, [[C.grey5, C.blue3]]],
      [
        "townwoman",
        -43.2,
        -7.4,
        -0.4,
        [
          [C.red2, C.dusk0],
          [C.red1, C.ink5],
        ],
      ],
      [
        "youth",
        -26.6,
        -3.4,
        1.4,
        [
          [C.green3, C.red3],
          [C.green2, C.red2],
        ],
      ],
      [
        "youth",
        -25.0,
        -3.1,
        -1.7,
        [
          [C.green3, C.grey6],
          [C.green2, C.grey5],
        ],
      ],
      ["cabbie", 38.8, -19.6, 1.2, [[C.wood3, C.grey5]]],
      [
        "townwoman",
        8.6,
        1.2,
        2.2,
        [
          [C.red2, C.blue2],
          [C.red1, C.blue1],
        ],
      ],
      ["child", 9.9, 1.6, 2.0, []],
      ["oldclerk", -58.6, -3.2, 1.1, []],
      ["cabbie", -56.9, -2.6, -1.6, [[C.wood3, C.wood5]]],
      [
        "townwoman",
        -7.6,
        -20.4,
        0.5,
        [
          [C.red2, C.ink3],
          [C.red1, C.ink2],
        ],
      ],
      ["oldman", 14.6, 0.8, -0.7, [[C.wood3, C.green2]]],
    ];
    for (const [who, x, z, yaw, recolor] of idle) still(who, x, z, yaw, { recolor });
    // corn roasted over coals at the mouth of the alley; its smoke stands against the dark
    human(CORN.x, CORN.z, () => {
      S.cornBarrow(k);
      extra(k, {
        who: "cabbie",
        x: 0.95,
        z: -1.1,
        yaw: -0.3,
        pose: "stand",
        bend: { upperArmR: -0.7, foreArmR: -0.8 },
        recolor: [[C.wood3, C.grey5]],
      });
      k.collide(0, 0, 2.4, 1.3);
      k.collide(0.95, -1.1, 0.75, 0.75);
    });
  }

  // ======================================================================
  // The near pavement: only low things, so that nobody is hidden
  // ======================================================================
  {
    for (const [x, turn, hue] of [
      [-49, 0.3, C.blue3],
      [-46.6, 0.2, C.red3],
      [-22, -0.25, C.grey5],
      [-3.4, 0.35, C.green3],
      [24.6, -0.3, C.brass2],
      [27, -0.2, C.blue2],
    ] as const) {
      k.push(x, 0, 11.2, turn, 1.15);
      S.scooter(k, hue);
      k.pop();
    }
    for (const [x, n] of [
      [-34, 2],
      [-32.8, 1],
      [9.6, 2],
      [11, 1],
      [36.4, 2],
    ])
      for (let i = 0; i < n!; i++) {
        k.box(1.1, 0.5, 0.9, x!, i * 0.54, 10.7, toon(i ? C.red3 : C.blue2), { rot: [0, i * 0.2 + x! * 0.1, 0] });
      }
    // a yellow dog asleep in the last of the sun
    k.sphere(0.42, -12.2, 0.3, 11.4, toon(C.wood7), { squash: [1.7, 0.7, 0.9] });
    k.sphere(0.22, -12.95, 0.26, 11.7, toon(C.wood7));
    k.box(0.7, 0.08, 0.1, -11.3, 0.05, 11.7, toon(C.wood6), { rot: [0, 0.5, 0] });
    for (let i = 0; i < 120; i++)
      k.decal(
        0.12 + r() * 0.34,
        0.1 + r() * 0.14,
        -78 + r() * 120,
        0.03,
        9.6 + r() * 10,
        toon(r() < 0.5 ? C.skin0 : r() < 0.5 ? C.grey6 : C.grey1),
        { rot: [0, 0, r() * 3] },
      );
    for (const x of [-28, 14]) {
      k.cyl(0.8, 0.8, 0.03, x, 0, 13.6, toon(C.grey1), 16, { cast: false });
      k.cyl(0.64, 0.64, 0.04, x, 0, 13.6, toon(C.grey3), 16, { cast: false });
    }
  }

  // ======================================================================
  // The taxi rank
  // ======================================================================
  {
    for (const [z, load] of [
      [-3.6, 2],
      [-16.5, 0],
      [-25, 1],
    ]) {
      k.push(44.3, 0, z!, -HALF, 1.62);
      S.taxi(k);
      S.roofLoad(k, load!);
      k.pop();
    }
    // the first driver: his door wide open, he dozes on a stool beside it
    k.box(1.4, 1.5, 0.14, 42.5, 0.8, -4.2, toon(C.ink4), { rot: [0, 0.35, 0] });
    k.box(1.3, 0.6, 0.16, 42.5, 1.7, -4.2, toon(C.blue4), { rot: [0, 0.35, 0] });
    human(42.7, -1.5, () => {
      k.box(0.6, 0.62, 0.6, 0, 0, 0, toon(C.wood3));
      extra(k, {
        who: "cabbie",
        x: 0,
        z: 0,
        yaw: -HALF + 0.5,
        pose: "sit",
        y: -0.38,
        head: 0.3,
        recolor: [
          [C.wood3, C.blue2],
          [C.wood2, C.blue1],
        ],
      });
    });
    k.spot("taxi", 42.5, 1.6, -3.0, { reach: 3.2 });
    // cars left on the other kerb, down the street
    for (const [i, z] of [-28, -36.5, -45, -58, -67, -80, -92].entries()) {
      k.push(63.4, 0, z, HALF);
      S.saloon(k, [C.grey5, C.red2, C.blue1, C.grey3, C.wood5, C.grey6, C.green2][i]!, C.ink4);
      k.pop();
    }
  }

  // ======================================================================
  // Light: a low western sun, raking down the street from the right
  // ======================================================================
  {
    k.lights.push({
      kind: "spot",
      // high enough that the whole street stays on one step of the toon light, low enough for long shadows
      pos: SUN,
      target: AIM,
      color: "#ffdaa8",
      intensity: 2.8,
      distance: 0,
      decay: 0,
      angle: 0.44,
      shadow: true,
      shadowMap: 2048,
      shadowFar: 270,
    });
    k.lights.push({
      kind: "point",
      pos: v(HOTEL.door, 4, FACE + 2.4),
      color: "#ffc27a",
      intensity: 7,
      distance: 9 * K,
      decay: 1.5,
      flicker: "bulb",
      level: dusk,
    });
    k.lights.push({
      kind: "point",
      pos: v(-21, 4.6, FACE + 2.2),
      color: "#ffcf8a",
      intensity: 9,
      distance: 12 * K,
      decay: 1.5,
      flicker: "bulb",
      level: dusk,
    });
    k.lights.push({
      kind: "point",
      pos: v(-33.6, 4.4, FACE + 2),
      color: "#ffd59a",
      intensity: 6,
      distance: 8 * K,
      decay: 1.5,
      flicker: "bulb",
      level: dusk,
    });
  }

  // pennants over the little street at the east end, left from somebody's wedding
  for (const [z, y] of [
    [-27, 12],
    [-36, 13.5],
  ]) {
    k.push((SIDE.x0 + SIDE.x1) / 2, y!, z!);
    S.pennants(k, SIDE.x1 - SIDE.x0, -z!);
    k.pop();
  }

  const built = k.build();
  const washing = L.loosen(built);
  const group = S.bake(built);
  group.add(washing.object);
  /** Whatever is not in the kit but belongs to the plan. */
  const town = new THREE.Group();
  town.scale.setScalar(K);
  group.add(town);
  // ======================================================================
  // The city all round
  // ======================================================================
  {
    const { radius, from, to, low, high } = T.PANORAMA;
    const deg = Math.PI / 180;
    const arc = (a0: number, a1: number, mat: THREE.Material) => {
      const g = new THREE.CylinderGeometry(
        radius,
        radius,
        high - low,
        Math.ceil(((a1 - a0) / 360) * 128),
        1,
        true,
        Math.PI - a1 * deg,
        (a1 - a0) * deg,
      );
      // turned inside out: the depth pass draws front faces only
      g.scale(-1, 1, 1);
      const mesh = new THREE.Mesh(g, mat);
      // the painting was made for an eye at VIEW.y of life size: its horizon goes down with the street
      mesh.scale.setScalar(FURTHER);
      mesh.position.y = ((high + low) / 2) * FURTHER - VIEW.y * (1 - K) - VIEW.y * K * (FURTHER - 1);
      group.add(mesh);
    };
    const painting = new THREE.MeshBasicMaterial({ map: T.panoramaTexture(VIEW) });
    arc(from, to, painting);
    // behind everybody's back the same city again
    arc(to, to + 104, painting);
    arc(to + 104, from + 360, painting);
  }

  // the canopy's dirty glass, paler and yellower pane by pane
  {
    const panes = [C.blue4, C.grey6].map(
      (color) =>
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
    );
    for (let i = 0; i < MARQUISE.panes; i++) {
      const [ax, ay, az] = rim(i);
      const [bx, by, bz] = rim(i + 1);
      const shape = new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.Float32BufferAttribute([0, MARQUISE.y, FACE + 0.15, ax, ay, az, bx, by, bz], 3),
      );
      const pane = new THREE.Mesh(shape, panes[i % 2]!);
      pane.position.x = HOTEL.door;
      pane.layers.set(NO_OUTLINE);
      town.add(pane);
    }
  }

  // ======================================================================
  // What is not nailed down
  // ======================================================================
  /** A part with its own pivot, so it can sway. */
  const hung = (x: number, y: number, z: number, build: (kit: Kit) => void) => {
    const own = new Kit();
    build(own);
    const part = S.bake(own.build());
    part.position.set(x, y, z);
    town.add(part);
    return part;
  };
  const awnings = [
    hung(-20.8, 6.0, FACE, (a) => S.awning(a, 18.6, 3.4, C.green3, C.grey5)),
    hung(-33.7, 6.0, FACE, (a) => S.awning(a, 6, 2.4, C.red3, C.grey6)),
    hung(-66.7, 6.0, FACE, (a) => S.awning(a, 5.6, 2.4, C.blue2, C.grey5)),
    hung(-53.5, 6.0, FACE, (a) => S.awning(a, 5.6, 2.4, C.green3, C.grey6)),
    hung(-46.9, 6.0, FACE, (a) => S.awning(a, 5.6, 2.4, C.wood5, C.grey5)),
    hung(69.4, 6.0, FACE, (a) => S.awning(a, 5.6, 2.4, C.red3, C.grey5)),
    hung(82.2, 6.0, FACE, (a) => S.awning(a, 5.6, 2.4, C.green3, C.grey5)),
  ];

  const trees = TREES.map(([x, seed, h]) => hung(x, 0, -16.2, (a) => S.streetTree(a, seed, h)));

  // --- the pigeon loft on the coffee house: every so often its birds are let out
  const ROOF = T.GROUND + T.STOREY + 1.7;
  const loft = v(-24, ROOF + 3.4, -33);
  const flock = L.flock(loft, new THREE.Vector3(1, 14.9, -11), new THREE.Vector2(31, 6.5));
  group.add(flock.object);
  const flag = hung(-21.0, ROOF + 4.1, -29.2, (a) => {
    a.box(0.12, 6.4, 0.12, 0, 0, 0, toon(C.wood4));
    a.box(2.2, 1.3, 0.06, 1.15, 5.0, 0, toon(C.red4));
  });

  // --- the evening: what comes on when
  const lights = [
    L.lamps(
      Array.from({ length: 13 }, (_, i) => ({
        at: v(-29.4 + i * 1.43, 4.05, FACE + 3.9),
        color: [C.brass3, C.red5, C.brass3, C.green5][i % 4]!,
        r: 0.17,
      })),
      26,
      { halo: 0.75, strength: 0.1 },
    ),
    L.lamps([{ at: v(29.4, 3.7, -20.4), r: 0.13 }], 38, { halo: 0.9 }),
    ...LAMPS.map((x, i) =>
      L.lamps([{ at: v(x, 11.45, KERB + 3.4), color: C.brass3, r: 0.3 }], 47 + i * 4.5, { halo: 2.1, moths: 5 }),
    ),
  ];
  for (const l of lights) group.add(l.object);

  // --- traffic: three lanes that run and stop together, as if by one light
  const make = {
    taxi: [0, 1, 2].map((load) =>
      S.stamp((a) => {
        a.push(0, 0, 0, 0, 1.62);
        S.taxi(a);
        S.roofLoad(a, load);
        a.pop();
      }),
    ),
    saloon: [
      [C.grey6, C.grey2],
      [C.red3, C.red1],
      [C.blue2, C.blue0],
      [C.wood6, C.wood3],
    ].map(([a, b]) => S.stamp((kit) => S.saloon(kit, a!, b!))),
    microbus: S.stamp(S.microbus),
    bus: S.stamp(S.bus),
  };
  const [SLOT, LANE, ADVANCE] = [14, 168, 84];
  const [CYCLE, GREEN] = [24, 14];
  /** `tail` is half its length; `sun` flashes when the low light catches its glass. */
  type Car = { object: THREE.Object3D; at: number; dir: 1 | -1; tail: number; sun: THREE.Object3D };
  const traffic: Car[] = [];
  // t taxi, s saloon, m microbus, B bus (two slots, the second one a dot), - a gap
  for (const [x, dir, row] of [
    [48.7, 1, "tst-tmtts-tt"],
    [53.8, -1, "tt-stB.ttmst"],
    [59.2, -1, "mt-ts-ttsB.t"],
  ] as const) {
    let n = 0;
    for (const [i, c] of [...row].entries()) {
      if (c === "-" || c === ".") continue;
      const maker =
        c === "t" ? make.taxi[n % 3]! : c === "s" ? make.saloon[(n + i) % 4]! : c === "m" ? make.microbus : make.bus;
      n++;
      const object = maker();
      object.position.x = x;
      object.rotation.y = -dir * HALF;
      town.add(object);
      const tail = c === "B" ? 10.4 : c === "m" ? 4.2 : 3.5;
      const sun = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.26), glow(C.light, 2.4));
      sun.position.set(c === "B" ? 9.4 : c === "m" ? 3.6 : 1.2, c === "B" ? 4.6 : c === "m" ? 3.2 : 2.5, 0.9 * -dir);
      sun.layers.set(NO_OUTLINE);
      sun.visible = false;
      object.add(sun);
      traffic.push({ object, dir, tail, sun, at: 1 - i * SLOT + (c === "B" ? -SLOT / 2 : 0) });
    }
  }
  const FUMES = new THREE.Color(C.grey6).multiplyScalar(1.25);
  const DUST = new THREE.Color(C.skin0).multiplyScalar(0.65);
  const [from, vel] = [new THREE.Vector3(), new THREE.Vector3()];
  let next = 0;
  let change = 0;
  let smoky: Car[] = [];
  /** Exhaust behind the cars that wait or pull off, dust behind those that roll, dust off the road in a gust. */
  const stir = (t: number, rolling: boolean) => {
    if (t < next) return;
    next = t + 0.12;
    // a few cars at a time, for a second or two each: a lone puff looks like a coin.
    // Mostly those that show their tails to the eye
    if (t > change) {
      change = t + 1.6;
      const near = traffic.filter(
        (c) => c.object.position.z > -40 && c.object.position.z < 4 && (c.dir < 0 || Math.random() < 0.25),
      );
      smoky = [0, 1, 2, 3].map(() => near[Math.floor(Math.random() * near.length)]).filter((c) => c !== undefined);
    }
    for (const c of smoky) {
      const { x, z } = c.object.position;
      const wheels = rolling && Math.random() < 0.6;
      const side = wheels ? Math.random() * 2.4 - 1.2 : 0.8;
      from.set((x + side) * K, wheels ? 0.2 : 0.5, (z - c.dir * (c.tail + 0.5)) * K);
      vel.set(Math.random() * 0.5 - 0.25, 0.4 + Math.random() * 0.8, -c.dir * (0.6 + Math.random() * 0.6));
      puff(from, vel, wheels ? DUST : FUMES, 0.7 + Math.random() * 0.6, wheels ? 1.2 : 1.6);
    }
    if (wind.gust > 0.5 && Math.random() < 0.6) {
      from.set(rig.target.x + Math.random() * 30 - 15, 0.12, rig.target.z + Math.random() * 14 - 9);
      from.z = Math.max((KERB + 1) * K, from.z);
      vel.copy(wind.now).multiplyScalar(1.6).setY(0.35);
      puff(from, vel, DUST, 0.38, 1.3);
    }
  };
  /** Ground covered by the traffic at time t, and how far into its stop it is. */
  const flow = (t: number) => {
    const n = Math.floor(t / CYCLE);
    const f = t - n * CYCLE;
    const u = Math.min(1, f / GREEN);
    return { gone: (n + u * u * (3 - 2 * u)) * ADVANCE, n, stopped: f - GREEN };
  };

  // --- people
  const looks: S.Look[] = [
    { who: "townman" },
    {
      who: "townman",
      recolor: [
        [C.blue1, C.grey5],
        [C.blue0, C.grey4],
      ],
    },
    {
      who: "townwoman",
      recolor: [
        [C.red2, C.ink3],
        [C.red1, C.ink2],
        [C.grey5, C.ink3],
      ],
    },
    {
      who: "townwoman",
      recolor: [
        [C.red2, C.blue2],
        [C.red1, C.blue1],
      ],
    },
    { who: "youth" },
    {
      who: "youth",
      recolor: [
        [C.green3, C.blue4],
        [C.green2, C.blue3],
      ],
    },
    { who: "oldman", recolor: [[C.grey5, C.grey6]] },
    {
      who: "cabbie",
      recolor: [
        [C.wood3, C.blue2],
        [C.wood2, C.blue1],
      ],
    },
    {
      who: "teaboy",
      recolor: [
        [C.grey6, C.blue3],
        [C.grey5, C.blue2],
        [C.red2, C.blue3],
      ],
      load: S.breadTray,
    },
  ];
  const casts = looks.map((look) => S.figure(look, K));
  const movers: S.Mover[] = [];
  const add = (look: number, from: [number, number], to: [number, number], speed: number, offset: number) => {
    // speeds are given as people walk; in the plan's measure that is more
    const m = S.stroll(casts[look]!(), from, to, speed / K, offset);
    town.add(m.object);
    movers.push(m);
  };
  // along the street, in the lanes the stalls leave open
  add(0, [-88, -8.6], [40, -8.8], 2.6, 14);
  add(2, [40, -7.4], [-90, -6.4], 2.3, 30);
  add(3, [39, -6.2], [-90, -5.2], 2.3, 30.4);
  add(1, [-90, -1.2], [40, -2.0], 2.7, 22);
  add(5, [40, 0.4], [-88, 0.2], 3.0, 60);
  add(8, [-90, -3.4], [39, -4.0], 2.9, 34);
  add(6, [40, 2.4], [-86, 2.2], 1.7, 95);
  add(4, [-88, 1.6], [38, 1.5], 3.1, 70);
  add(7, [39.6, -17.6], [-1.6, -18.0], 2.2, 7);
  add(2, [-1, -18.8], [39.4, -18.6], 2.1, 30);
  add(0, [-68, -18.6], [-39, -19.0], 2.2, 4);
  add(1, [-20, -9.8], [40, -9.6], 2.8, 3);
  add(2, [-88, 4.0], [12, 3.0], 2.2, 52);
  add(3, [38.6, 6.0], [-62, 6.2], 2.4, 12);
  add(5, [40, -10.2], [-86, -9.6], 3.2, 44);
  add(7, [-90, 0.8], [40, -0.6], 2.5, 77);
  add(0, [39, -3.0], [-88, -2.4], 2.8, 88);
  add(4, [-56, -7.4], [39, -5.0], 3.3, 8);
  add(6, [36, -20.2], [22, -18.9], 1.4, 2);
  // the north pavement, just at one's back
  add(3, [-68, 12.6], [41, 12.8], 2.3, 18);
  add(1, [41, 14.4], [-68, 14.2], 2.7, 40);
  // the alley, and the far pavements
  add(6, [-8.8, -62], [-8.6, -40], 1.7, 5);
  add(3, [-6.2, -42], [-6.6, -66], 2.0, 12);
  add(1, [64.4, -100], [64.6, -20], 2.4, 11);
  add(2, [65, -24], [64.8, -90], 2.0, 25);
  add(5, [40, -96], [40, -46], 2.6, 3);
  add(4, [64.8, -60], [64.4, -14], 2.6, 9);
  add(0, [-71.6, -90], [-71.6, -20], 2.4, 20);
  add(3, [66, -10], [120, -8], 2.2, 8);
  add(1, [118, -4], [64, -3], 2.5, 18);
  // and the crowd that crosses when the horns stop
  const crossing = [0, 2, 4, 1, 3, 5, 7, 6, 0, 2].map((look, i) => {
    const f = casts[look]!();
    town.add(f.object);
    return {
      f,
      z: -8.4 + ((i * 7) % 11) * 0.5,
      lag: (i * 0.37) % 1.6,
      side: i % 3 === 0 ? 1 : 0,
      wait: (i * 0.83) % 2.2,
    };
  });
  const LEFT = CROSS.x0 + 0.6;
  const SPAN = CROSS.x1 - CROSS.x0 - 0.4;

  // a donkey with clover, and a car now and then, on the little street at the east end
  const clover = hung(-74, 0, -60, (a) => {
    a.push(0, 0, 0, -HALF, 1.15);
    S.donkeyCart(a, false);
    extra(a, { who: "oldman", x: 0.45, z: 0.2, y: 0.02, yaw: HALF, pose: "sit", scale: 1.05 });
    for (const [x, z, y] of [
      [-1.15, -0.35, 1.06],
      [-1.1, 0.35, 1.06],
      [-0.4, -0.05, 1.06],
      [-0.85, 0, 1.4],
    ])
      a.sphere(0.45, x!, y! + 0.16, z!, toon(y! > 1.2 ? C.green4 : C.green3), { squash: [1.1, 0.6, 0.9] });
    a.pop();
  });
  const passing = [make.taxi[1]!(), make.saloon[0]!(), make.microbus()];
  for (const car of passing) {
    car.rotation.y = HALF;
    town.add(car);
  }

  const kites = [
    [-30, 24, -80, 9, 0.3, 0],
    [-46, 29, -96, 12, -0.22, 2],
    [54, 27, -88, 7, 0.34, 4],
    [-12, 34, -70, 10, 0.26, 5],
  ].map(([x, y, z, radius, speed, phase]) => {
    const bird = S.kite();
    bird.scale.setScalar(1.8);
    town.add(bird);
    return { bird, x: x!, y: y!, z: z!, radius: radius!, speed: speed!, phase: phase! };
  });

  const haze = { color: "#e6b58a", near: 54, far: 190, amount: 0.46, until: 200 };
  /**
   * The panorama has its own air painted in. The haze ends just before the nearest
   * part of it in the picture, which is another distance from every standpoint.
   */
  const spare = () => {
    const { position: eye, fov, aspect } = rig.camera;
    const look = rig.camera.getWorldDirection(from);
    const middle = Math.atan2(look.x, look.z);
    const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect) + 0.02;
    let least = Infinity;
    for (let i = -2; i <= 2; i++) {
      const a = middle + (half * i) / 2;
      const b = eye.x * Math.sin(a) + eye.z * Math.cos(a);
      least = Math.min(least, -b + Math.sqrt(b * b + BACKDROP ** 2 - eye.x ** 2 - eye.z ** 2));
    }
    haze.until = least - 2;
  };

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    occluders: SHADE.map(([x0, x1, reach]) => {
      // where the ray from the sun to that edge passes the plane of the north fronts
      const wall = NORTH * K + 0.6;
      const t = (SUN.z - wall) / (SUN.z - reach * K);
      const at = (x: number) => SUN.x + (x * K - SUN.x) * t;
      const h = SUN.y * (1 - t);
      return {
        pos: new THREE.Vector3((at(x0) + at(x1)) / 2, h / 2, wall),
        size: new THREE.Vector3(at(x1) - at(x0) + 0.4, h, 0.3),
      };
    }),
    spawns: {
      default: { x: 34.5 * K, z: -5.4 * K, yaw: -HALF },
      door: { x: HOTEL.door * K, z: (FACE + 3.6) * K, yaw: 0 },
    },
    // lower and wider than the common one, and looking further on: more of the fronts, less of the road
    camera: { ...OUTDOORS, pitch: 14, fov: 50, ahead: 25 },
    cameraBounds: { minX: -40, maxX: 26, minZ: -54, maxZ: -20.5 },
    ambience: "cairo_street",
    fill: { sky: "#948cb4", ground: "#80583e", intensity: 2.7 },
    views: {
      // from a second-floor window across the street: the roofs, the far city, the hotel
      arrival: { pos: v(VIEW.x, VIEW.y, VIEW.z), target: v(-3.5, 12.7, -23.1), fov: 48 },
      // from the pavement across the crossing: the corner, and the street between its houses
      corner: { pos: v(65, 14, 11.6), target: v(32.2, 16.6, -11.3), fov: 50 },
    },
    // a hot breath from the south-west, off the desert
    wind: { x: -0.32, z: 0.2, gusty: 1.1 },
    haze,
    tread: "dust",
    fx: [
      // the dust that never settles in this town, gold where the sun is in it
      {
        kind: "drift",
        colors: [C.brass3, C.skin1, C.skin0, C.brass3],
        box: { min: v(-64, 1.5, -20), max: v(41, 13, 8) },
        count: 120,
        size: 0.05,
        boost: 0.75,
        fall: 0.07,
        sway: 0.9,
        carry: 0.7,
      },
      {
        kind: "litter",
        colors: [C.grey4, C.wood7, C.grey5, C.wood6],
        box: { min: v(-64, 0, KERB + 0.6), max: v(41, 0, 7) },
        count: 30,
        size: 0.12,
        boost: 0.7,
      },
      // the water pipes on the terrace
      {
        kind: "plume",
        at: [
          new THREE.Vector3(-19.6 * K - 1.5, 1.6, -14.4 * K + 0.95),
          new THREE.Vector3(-25.6 * K - 1.5, 1.6, -12.6 * K + 0.95),
          new THREE.Vector3(-29.4 * K - 1.5, 1.6, -17.2 * K + 0.95),
        ],
        count: 9,
        height: 2.1,
        width: 0.5,
        size: 0.36,
        opacity: 0.42,
        color: C.grey6,
        pulse: true,
      },
      // the corn
      {
        kind: "plume",
        at: [new THREE.Vector3(CORN.x * K - 0.4, 1.5, CORN.z * K)],
        count: 26,
        height: 5.2,
        width: 1.5,
        size: 0.8,
        pace: 0.12,
        lean: 1.6,
        color: C.grey6,
        boost: 0.95,
        opacity: 0.4,
      },
      {
        kind: "swarm",
        at: [new THREE.Vector3(CORN.x * K - 0.4, 1.75, CORN.z * K)],
        count: 4,
        radius: 0.42,
        color: C.brass3,
        boost: 1.4,
      },
      { kind: "pigeons", at: v(16.4, 0, -7), radius: 2.4, count: 10 },
      { kind: "pigeons", at: v(-4.4, 0, -2.4), radius: 1.6, count: 5, seed: 7 },
    ],
    animate: (t, dt) => {
      evening += dt;
      for (const l of lights) l.burn(evening);
      washing.sway(t);
      const g = wind.gust;
      awnings.forEach(
        (a, i) =>
          (a.rotation.x =
            Math.sin(t * 1.3 + i * 2) * 0.012 -
            g * (0.05 + 0.025 * Math.sin(t * 4.3 + i)) +
            Math.sin(t * 3.1 + i) * 0.004),
      );
      trees.forEach((a, i) => {
        a.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.004 + g * (0.012 + 0.006 * Math.sin(t * 2.6 + i));
        a.rotation.x = Math.sin(t * 0.6 + i) * 0.003 + g * 0.006;
      });
      // the first flight soon after he has come, then about every minute and a half
      const out = ((evening - 7) % 88) * (evening > 7 ? 1 : 0);
      flock.fly(out);
      flag.rotation.z = out > 0 && out < L.AIR ? Math.sin(t * 2.6) * 0.42 : -0.5;
      const { gone, n, stopped } = flow(t + 8);
      stir(t, stopped < 0);
      spare();
      for (const c of traffic) {
        const z = c.at + c.dir * gone;
        c.object.position.z = 29 - ((((29 - z) % LANE) + LANE) % LANE);
        c.sun.visible = Math.sin(t * 0.8 + c.at * 1.7) > 0.992;
      }
      for (const p of crossing) {
        const went = THREE.MathUtils.clamp((stopped - 0.3 - p.lag) * 3.3, 0, SPAN);
        const over = went >= SPAN;
        const goingWest = (n + p.side) % 2 === 0;
        p.f.show(went, went === 0 || over);
        const along = goingWest ? went : SPAN - went;
        // while they wait they stand back from the kerb, not in one line
        const back = went === 0 || over ? p.wait : 0;
        p.f.object.position.x = LEFT + along + ((goingWest ? went === 0 : over) ? -back * 0.3 : back * 0.6);
        p.f.object.position.z = p.z;
        p.f.object.rotation.y = goingWest ? HALF : -HALF;
      }
      movers.forEach((m) => m.update(t + 40));
      // the donkey plods down the side street toward us; the cars hurry away
      clover.position.z = -112 + ((t * 1.3 + 60) % 146);
      clover.position.y = Math.abs(Math.sin(t * 4.2)) * 0.03;
      passing.forEach((car, i) => car.position.set(-79.6, 0, 34 - ((t * 9 + i * 95) % 285)));
      for (const q of kites) {
        const a = t * q.speed + q.phase;
        q.bird.position.set(q.x + Math.cos(a) * q.radius, q.y + Math.sin(a * 0.7) * 0.8, q.z + Math.sin(a) * q.radius);
        q.bird.rotation.set(0, -a + (q.speed > 0 ? 0 : Math.PI), q.speed > 0 ? 0.22 : -0.22);
      }
    },
  };
};
