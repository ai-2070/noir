/**
 * ch03 — the Eminönü waterfront, a May morning in 2006. We look west across the
 * mouth of the Golden Horn: the New Mosque and the climb to the bazaar on the
 * left (south), the Galata Bridge running across to the right (north), a city
 * ferry at its pier, and beyond the water, on arrival, Süleymaniye and the
 * Galata Tower. Sources: docs/reference/istanbul.md.
 */
import { OUTDOORS } from "./outdoors";
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/layers";
import { rng } from "../engine/textures";
import { flagTexture } from "./bazaar-textures";
import { extra } from "./court-people";
import { passer, type Look } from "./bazaar-parts";
import * as S from "./istanbul-street-parts";
import * as T from "./istanbul-street-textures";
import { shell } from "./shell";
import { BOTH_VIEWS, signPlate } from "./signs";
import { pigeon } from "./square-parts";

const FRONT = 3;
/** Where the bridge lands on the north bank. */
const KARAKOY = 6.8;
/** The quay's edge: water beyond it. */
const EDGE = -5.7;
const WATER = -0.35;
/** The tram's track runs along the front of the set from here. */
const TRACK = 1.55;
/** The stairs to the underpass, a hole in the paving. */
const HOLE = { x0: 2.0, x1: 6.9, z0: -0.55, z1: 1.2 };
const WHITE = "#ffffff";
/** signPlate draws 4% large; this puts its letters back on whole art pixels. */
const ONE_TO_ONE = 1 / 1.04;

/** Anglers' shirts and jackets, so that five bodies make a dozen men. */
const ANGLERS: [string, string][][] = [
  [],
  [
    [C.blue1, C.grey5],
    [C.green3, C.grey4],
    [C.wood3, C.blue2],
  ],
  [
    [C.blue1, C.wood5],
    [C.green3, C.red3],
    [C.wood3, C.grey2],
  ],
  [
    [C.blue1, C.green3],
    [C.green3, C.blue3],
    [C.wood3, C.green2],
  ],
];

export const buildIstanbulStreet: SetBuilder = () => {
  const k = new Kit();
  const { cap, floor, frontRail } = shell(k);
  const flat = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });
  const quay = flat(T.quayTexture());
  const water = flat(T.waterTexture(), C.ink3);
  const stone = flat(T.ashlarTexture());

  // ======================================================================
  // Ground and water
  // ======================================================================
  // paving, left open where the stairs go down to the underpass
  floor(-28, HOLE.x0, EDGE, TRACK, quay, 8);
  floor(HOLE.x1, 26, EDGE, TRACK, quay, 8);
  floor(HOLE.x0, HOLE.x1, EDGE, HOLE.z0, quay, 8);
  floor(HOLE.x0, HOLE.x1, HOLE.z1, TRACK, quay, 8);
  S.underpass(k, HOLE.x0, HOLE.x1, HOLE.z0, HOLE.z1, T.turkishSign("ALT GEÇİT", C.grey6, C.blue1));
  S.figure(k, "youth", 4.9, -1.2, 0.55, 1.4, 1);
  S.figure(k, "townwoman", 3.1, -2.1, 0.35, -1.7, 1);
  S.tramBed(k, -28, 26, TRACK, FRONT);
  floor(-28, -10.4, -30.4, EDGE, quay, 8);
  k.decal(46, EDGE + 31, 12.6, WATER, (EDGE - 31) / 2, water, { worldUV: [8, 8] });
  // granite coping down to the water
  k.box(32, 0.44, 0.34, 5.6, WATER, EDGE + 0.1, toon(C.grey4));
  k.box(0.34, 0.44, 20.7, -10.5, WATER, -16.05, toon(C.grey4));
  S.quayRailing(k, -10.2, 9.0, EDGE + 0.12);
  S.chainFence(k, 9.6, 14.4, EDGE + 0.12);
  for (const x of [-7.3, 9.6]) S.discLamp(k, x, -4.95);
  frontRail(-28, 26, FRONT);
  k.collide(6.3, EDGE - 0.5, 33.4, 0.9);
  k.collide(-10.1, -7.6, 0.6, 3.4);
  k.collide(21.4, -3.5, 0.8, 14);
  // the west side, behind the shop house and the mosque: nothing to walk to
  k.collide(-24.2, -9, 0.8, 26);
  k.collide(-22.2, -8.2, 3.4, 1.2);

  // ======================================================================
  // The New Mosque and the foot of the Mahmutpaşa climb
  // ======================================================================
  S.newMosque(k, -20.8, -10.5);
  // tiled roofs seen from above: rows of pantiles down to the eaves
  const tiled = (x: number, y: number, z: number, w: number, d: number) => {
    for (let i = 0; i < Math.round(d / 0.34); i++)
      k.box(w, 0.1, 0.36, x, y + 0.34 - i * 0.025, z - d / 2 + 0.17 + i * 0.34, toon(i % 2 ? C.red3 : C.wood4), {
        rot: [0.2, 0, 0],
      });
  };
  {
    // the old shop house behind the street's mouth
    const x0 = -23.6;
    const x1 = -19.6;
    k.box(x1 - x0, 3.9, 4.0, (x0 + x1) / 2, 0, -5.7, toon(C.wood6));
    tiled((x0 + x1) / 2, 3.9, -5.7, x1 - x0 + 0.3, 4.4);
    k.panel(x1 - x0, 3.9, (x0 + x1) / 2, 1.95, -3.69, flat(T.hanTexture(), C.ink3));
    k.collide((x0 + x1) / 2, -5.7, x1 - x0, 4.1);
    // the houses up the hill behind it
    for (const [x, z, w, tall, hue] of [
      [-25.6, -9.6, 3.6, 3.2, C.grey4],
      [-22.3, -10.2, 2.8, 4.1, C.skin0],
      [-25.2, -14.2, 4.2, 4.4, C.wood7],
      [-22.0, -15.0, 2.6, 2.9, C.grey5],
      [-26.0, -4.5, 3.8, 2.6, C.grey3],
    ] as const) {
      k.box(w, tall, 3.2, x, 0, z, toon(hue));
      tiled(x, tall, z, w + 0.2, 3.6);
      for (let i = -w / 2 + 0.5; i < w / 2 - 0.3; i += 0.85)
        for (let y = 0.8; y < tall - 0.6; y += 1.1) k.box(0.4, 0.62, 0.04, x + i, y, z + 1.61, toon(C.blue0));
    }
    // a striped awning over its wares
    for (let i = 0; i < 9; i++)
      k.box(0.4, 0.07, 1.0, x0 + 0.5 + i * 0.4, 2.0, -3.3, toon(i % 2 ? C.green3 : C.grey5), { rot: [0.4, 0, 0] });
    // the near corner, cut low so the street stays in sight
    k.box(3.9, 1.25, 3.3, -21.55, 0, 1.35, stone, { worldUV: [4, 4] });
    cap(-23.5, -19.6, -0.3, FRONT, 1.25);
    k.collide(-21.55, 1.35, 3.9, 3.3);
    // steps climbing away between the two
    for (let i = 0; i < 6; i++)
      k.box(0.36, 0.14 * (i + 1), 3.3, -20.6 - i * 0.36, 0, -2.0, toon(i % 2 ? C.grey3 : C.grey2));
    k.collide(-21.2, -2.0, 0.8, 3.6);
    // the finger post
    k.box(0.12, 2.7, 0.12, -19.5, 0, -3.15, toon(C.ink3));
    k.push(-18.9, 2.5, -3.05);
    signPlate(k, T.turkishSign("KAPALI ÇARŞI", C.grey6, C.green2, true), { lit: true, scale: ONE_TO_ONE });
    k.pop();
    k.collide(-19.5, -3.15, 0.3, 0.3);
    // wares set out on the pavement
    for (const [x, z, hue] of [
      [-19.0, -4.0, C.red4],
      [-18.2, -4.15, C.blue3],
    ] as const) {
      k.box(0.7, 0.45, 0.55, x, 0, z, toon(C.wood4));
      for (let i = 0; i < 5; i++) k.sphere(0.13, x - 0.22 + i * 0.11, 0.54 + (i % 2) * 0.1, z, toon(hue));
    }
    k.collide(-18.6, -4.1, 1.6, 0.7);
  }

  // ======================================================================
  // The Galata Bridge, across to Karaköy and the tower above it
  // ======================================================================
  k.box(1.0, S.DECK_Y + 0.45, 3.4, -10.2, WATER, -13.05, stone, { worldUV: [4, 4] });
  S.galataBridge(k, -9.8, KARAKOY);
  S.karakoy(k, KARAKOY, 34);
  // small, high and pale: it stands on the crown of the hill, not on the landing
  k.push(S.TOWER.x, S.TOWER_FOOT, S.TOWER.z, 0, S.TOWER.scale);
  S.galataTower(k, 0, 0, 0);
  k.pop();
  S.bridgeTowers(k, -3.0);
  S.bridgeTowers(k, 3.4);
  // taxis caught in the morning on the roadway
  for (const [x, hue] of [
    [-7.0, C.brass3],
    [0.6, C.grey5],
    [15.6, C.brass3],
    [21.0, C.blue3],
  ] as const)
    S.car(k, x, S.DECK_Y, -12.4, hue);

  // the anglers, shoulder to shoulder along the rail
  const lines = new Kit();
  const anglers: [number, "oldman" | "townman" | "cabbie" | "youth", string][] = [
    [-8.6, "oldman", C.wood6],
    [-6.3, "townman", C.grey6],
    [-4.9, "cabbie", C.wood6],
    [5.2, "cabbie", C.grey6],
    [6.6, "townman", C.wood6],
    [8.0, "oldman", C.grey5],
    [12.4, "youth", C.wood6],
    [14.2, "cabbie", C.grey6],
    [16.3, "townman", C.wood7],
  ];
  const r = rng(503);
  for (const [x, who, hue] of anglers) {
    const turn = (r() - 0.5) * 0.7;
    S.figure(k, who, x, S.DECK_Y, -12.05, turn, 0.78 + r() * 0.05, 0.9, ANGLERS[Math.floor(r() * ANGLERS.length)]);
    S.rod(k, lines, x + 0.25, hue);
    // a bucket and a carrier bag at his feet
    k.cyl(0.16, 0.12, 0.26, x - 0.5, S.DECK_Y, -11.9, toon(r() < 0.5 ? C.grey5 : C.blue3), 8);
    if (r() < 0.5) k.sphere(0.14, x + 0.6, S.DECK_Y + 0.13, -11.9, toon(C.grey6), { squash: [1, 1.2, 0.8] });
  }
  // and the crowd walking over behind them
  for (const [x, who, yaw] of [
    [-5.6, "townman", 1.57],
    [-1.8, "townwoman", -1.57],
    [1.8, "youth", 1.57],
    [5.6, "florist", -1.57],
    [13.0, "townwoman", -1.57],
    [15.4, "oldman", 1.57],
  ] as const)
    S.figure(k, who, x, S.DECK_Y, -14.0, yaw, 0.74);

  // ======================================================================
  // The ferry pier and its ticket window
  // ======================================================================
  {
    const cream = toon(C.grey5);
    k.box(6.6, 2.5, 2.1, 17.9, 0, -4.6, cream);
    for (let i = 0; i < 4; i++) {
      k.box(0.95, 1.1, 0.06, 15.7 + i * 1.5, 0.8, -3.53, toon(C.blue0));
      k.box(0.06, 1.1, 0.08, 15.7 + i * 1.5, 0.8, -3.51, cream);
      k.box(1.1, 0.1, 0.16, 15.7 + i * 1.5, 0.7, -3.5, toon(C.grey3));
    }
    k.box(7.2, 0.18, 2.9, 17.9, 2.5, -4.4, toon(C.red4));
    k.box(7.0, 0.3, 2.3, 17.9, 2.68, -4.6, toon(C.red3));
    for (let x = 14.7; x < 21.3; x += 0.5) k.box(0.07, 0.05, 2.34, x, 2.98, -4.6, toon(C.red4), { cast: false });
    k.box(7.1, 0.08, 0.3, 17.9, 2.98, -4.6, toon(C.wood4));
    for (let x = 14.4; x < 21.5; x += 0.45) k.box(0.22, 0.14, 0.05, x, 2.38, -2.96, toon(C.grey6), { cast: false });
    k.collide(17.9, -4.6, 6.6, 2.1);
    k.push(17.7, 2.98, -3.6);
    signPlate(k, T.turkishSign("EMİNÖNÜ", C.grey6, C.blue1), { lit: true, scale: ONE_TO_ONE });
    k.pop();
    // the timetable on its post
    k.box(0.1, 1.2, 0.1, 13.3, 0, -3.3, toon(C.ink3));
    k.panel(40 / 16, (30 / 16) * 1.1, 13.3, 1.9, -3.0, flat(T.timetableTexture(), C.ink4), { rot: [-0.85, 0, 0] });
    k.collide(13.3, -3.3, 0.4, 0.4);
    // the jeton booth
    k.box(1.7, 2.1, 1.3, 19.4, 0, -1.0, toon(C.blue2));
    k.box(1.1, 0.8, 0.05, 19.4, 0.9, -0.33, glow(C.skin0, 0.75));
    k.box(0.06, 0.8, 0.06, 19.4, 0.9, -0.3, toon(C.ink3));
    k.box(1.9, 0.14, 1.6, 19.4, 2.1, -0.95, toon(C.red3));
    k.box(1.5, 0.14, 1.2, 19.4, 2.24, -0.95, toon(C.red4));
    k.push(19.4, 2.24, -0.4);
    signPlate(k, T.turkishSign("JETON", C.ink1, C.brass3), { scale: ONE_TO_ONE });
    k.pop();
    k.collide(19.4, -1.0, 1.7, 1.3);
    // turnstile rail
    for (const x of [14.9, 16.3, 17.7]) {
      k.box(0.08, 0.85, 0.9, x, 0, -2.4, toon(C.grey3));
      k.box(0.6, 0.05, 0.05, x + 0.3, 0.75, -2.1, toon(C.grey5));
      k.collide(x, -2.4, 0.2, 0.9);
    }
    k.box(0.09, 5.2, 0.09, 21.0, 0, -3.1, toon(C.grey5));
    // the next pier's shed, past the end of the walk
    k.box(3.6, 2.2, 6.0, 24.0, 0, -2.6, toon(C.grey4));
    tiled(24.0, 2.2, -2.6, 3.8, 6.4);
    for (let z = -4.8; z < 0.2; z += 1.2) k.box(0.04, 0.9, 0.6, 22.19, 0.6, z, toon(C.blue0));
  }

  // ======================================================================
  // The street sellers
  // ======================================================================
  k.push(-3.6, 0, -2.5);
  S.simitCart(k, T.turkishSign("SİMİT", C.grey6, C.red3));
  k.pop();
  k.push(4.6, 0, -2.9);
  S.grillCart(k, T.turkishSign("BALIK EKMEK", C.ink1, C.brass3));
  k.pop();
  for (const [x, z, seed] of [
    [8.1, -3.2, 4],
    [8.6, 0.5, 9],
  ]) {
    k.push(x!, 0, z!);
    S.lowTable(k, seed!);
    k.pop();
  }

  // a second table for people eating on their feet and off them
  k.push(-8.2, 0, -0.7);
  S.lowTable(k, 17);
  k.pop();
  // the bird-seed seller and her table
  k.push(-12.3, 0, -5.9);
  S.seedTable(k);
  k.pop();
  // the old angler's upturned fish crate
  k.box(0.8, 1.0, 0.75, 1.2, 0, -5.0, toon(C.blue2));
  for (let i = 0; i < 3; i++) k.box(0.84, 0.08, 0.79, 1.2, 0.15 + i * 0.33, -5.0, toon(C.blue1));
  k.cyl(0.26, 0.2, 0.42, 2.25, 0, -4.9, toon(C.grey4), 9);
  for (let i = 0; i < 3; i++)
    k.sphere(0.08, 2.17 + i * 0.09, 0.45, -4.9, toon(C.blue4), { squash: [0.7, 1.8, 0.6], rot: [0, 0, 0.4 - i * 0.4] });
  k.box(0.05, 2.2, 0.05, 1.75, 0.55, -5.5, toon(C.wood5), { rot: [-0.8, 0, -0.15], cast: false });
  k.collide(2.25, -4.9, 0.5, 0.5);
  // the fortune rabbit
  k.push(10.9, 0, -1.1);
  S.rabbitTable(k);
  k.pop();
  k.box(0.08, 1.3, 0.08, 11.8, 0, -1.85, toon(C.wood3));
  k.push(11.8, 1.25, -1.8);
  signPlate(k, T.turkishSign("NİYET", C.grey6, C.dusk0), { scale: ONE_TO_ONE, tilt: BOTH_VIEWS });
  k.pop();
  k.collide(11.8, -1.85, 0.3, 0.3);
  // the taxi rank
  k.push(-13.9, 0, 0.35);
  S.taxi(k);
  k.pop();
  k.push(15.9, 0, 0.45, Math.PI);
  S.taxi(k);
  k.pop();

  // ======================================================================
  // Judas trees in bloom, planters, litter bins
  // ======================================================================
  const judasTree = (x: number, z: number, seed: number) => {
    const rt = rng(seed);
    k.box(1.3, 0.5, 1.3, x, 0, z, toon(C.grey3));
    k.box(1.14, 0.04, 1.14, x, 0.5, z, toon(C.wood1));
    k.cyl(0.09, 0.15, 1.5, x, 0.5, z, toon(C.wood2), 6, { rot: [0, 0, 0.1] });
    for (const [dx, dz] of [
      [-0.45, 0],
      [0.5, 0.15],
      [0.05, -0.4],
    ])
      k.cyl(0.04, 0.07, 0.9, x + dx! * 0.5, 1.7, z + dz! * 0.5, toon(C.wood2), 5, { rot: [dz!, 0, -dx!] });
    for (let i = 0; i < 90; i++) {
      const a = rt() * 6.28;
      const d = Math.sqrt(rt()) * 1.15;
      k.sphere(
        0.09 + rt() * 0.13,
        x + Math.cos(a) * d,
        2.1 + rt() * 1.15 - d * 0.3,
        z + Math.sin(a) * d * 0.8,
        toon([C.dusk1, C.dusk1, C.dusk0, C.neonPinkLt, C.green3][Math.floor(rt() * 5)]!),
        { squash: [1, 0.75, 1] },
      );
    }
    k.collide(x, z, 1.3, 1.3);
  };
  judasTree(-9.3, -4.3, 31);
  judasTree(12.4, 0.7, 32);
  judasTree(-18.3, -7.2, 33);
  for (const [x, z] of [
    [-1.6, -4.9],
    [13.0, -4.8],
  ]) {
    k.cyl(0.32, 0.26, 0.85, x!, 0, z!, toon(C.green2), 9);
    k.cyl(0.36, 0.36, 0.08, x!, 0.85, z!, toon(C.ink4), 9);
    k.collide(x!, z!, 0.65, 0.65);
  }
  // the flagstaff at the bridge head
  k.box(0.09, 5.4 - S.DECK_Y, 0.09, -10.15, S.DECK_Y, -14.3, toon(C.grey5));
  // what the pavement sellers have spread out, and the shoeshine man
  S.mat(k, -0.6, 0.6, 5, C.red2);
  S.mat(k, -9.6, 0.75, 9, C.blue1, 0.08);
  S.parasol(k, 13.9, -0.9, C.wood7, C.red5);
  k.collide(13.9, -0.9, 0.3, 0.3);
  k.push(-5.6, 0, 0.2);
  S.shoeshine(k);
  k.pop();
  k.box(0.6, 0.5, 0.6, -5.6, 0, 1.0, toon(C.wood4));
  // the poster of that spring between the towers of the bridge
  k.box(2.7, 0.1, 0.16, 0.2, S.DECK_Y + 1.0, -11.86, toon(C.grey3));
  k.panel(2.5, 1.9, 0.2, S.DECK_Y + 2.0, -11.8, flat(T.tulipTexture(), C.ink3));

  // pigeons in front of the mosque, and a few that stray
  const birds = rng(71);
  for (let i = 0; i < 78; i++) {
    const x = -17.8 + birds() * 7.2;
    const z = -8.0 + birds() * 3.6;
    if (Math.hypot(x + 12.3, z + 6.2) < 1.3) continue;
    k.push(x, 0, z);
    pigeon(k, birds() * 6.28);
    k.pop();
  }
  for (const [x, z, turn] of [
    [-5.2, -3.9, 1.0],
    [-2.0, -0.9, 4.2],
    [-2.9, -0.5, 2.5],
    [8.4, -3.8, 0.4],
    [-15.6, -2.4, 5.0],
    [0.2, 2.2, 3.3],
  ]) {
    k.push(x!, 0, z!);
    pigeon(k, turn!);
    k.pop();
  }
  // seed scattered for them
  for (let i = 0; i < 90; i++) k.decal(0.07, 0.07, -15.4 + birds() * 4.2, 0.012, -7.6 + birds() * 2.6, toon(C.brass2));

  // ======================================================================
  // People about
  // ======================================================================
  type Who = Parameters<typeof extra>[1]["who"];
  const stroll = (who: Who, x: number, z: number, yaw: number, look: Look = {}, head = 0, scale = 1) => {
    passer(k, { who, x, z, yaw, head, scale }, look);
    k.collide(x, z, 0.7, 0.7);
  };
  const [shirt, sand, slate]: [string, string][][] = [
    [
      [C.blue1, C.grey6],
      [C.blue0, C.grey5],
    ],
    [
      [C.blue1, C.wood6],
      [C.blue0, C.wood4],
    ],
    [
      [C.blue1, C.grey3],
      [C.blue0, C.grey2],
    ],
  ];
  stroll("townman", -15.2, -4.6, 2.6, { recolor: sand });
  stroll("youth", -10.6, -0.3, -0.5, {}, 0.4);
  stroll(
    "townwoman",
    -0.6,
    -3.7,
    -2.7,
    {
      recolor: [
        [C.red2, C.blue3],
        [C.red1, C.blue2],
      ],
      scarf: C.grey6,
      bag: C.wood5,
    },
    0,
    0.95,
  );
  stroll("oldman", 6.1, -3.4, -0.9, { cap: C.ink4 });
  stroll("townman", 7.9, 0.6, 1.3, { recolor: shirt }, 0.3);
  stroll("florist", 16.7, -1.5, 2.9, { recolor: [[C.green3, C.grey4]], scarf: C.red4 }, 0, 0.94);
  stroll("townwoman", -7.4, -3.4, 1.4, { bag: C.blue4 });
  stroll("oldman", -6.4, -4.3, 3.0, {}, 0.5, 0.97);
  stroll("youth", -11.9, -2.6, 0.9, {
    recolor: [
      [C.green3, C.red4],
      [C.green2, C.red3],
    ],
    pack: C.ink4,
  });
  // two at the railing, looking out; one has turned to the other
  stroll("townman", 10.6, -4.2, 2.9, { recolor: slate });
  stroll("townwoman", 11.6, -4.1, -2.0, {
    recolor: [
      [C.red2, C.brass2],
      [C.red1, C.brass1],
    ],
  });
  stroll("florist", -6.7, -1.5, 1.2, { recolor: [[C.green3, C.dusk0]], scarf: C.dusk1, bag: C.grey6 }, 0, 0.94);
  // sellers sitting behind their cloths, the shoeshine man at his box
  for (const [who, x, z, yaw] of [
    ["cabbie", -0.6, 1.2, 3.14],
    ["townman", -5.6, 1.0, 3.14],
  ] as const)
    extra(k, { who, x, z, yaw, pose: "sit", y: -0.6 });
  k.collide(-5.6, 0.8, 0.9, 0.9);
  extra(k, { who: "oldman", x: -10.2, z: 0.0, yaw: 0.2, pose: "sit", y: -0.6 });
  k.collide(-10.2, 0.0, 0.8, 0.8);
  stroll("townman", 4.1, -4.2, 0.2, { cap: C.grey5 });
  // somebody eating a fish sandwich at the low table
  extra(k, { who: "youth", x: 8.95, z: -3.25, yaw: -Math.PI / 2 + 0.2, pose: "sit", y: -0.55 });
  extra(k, { who: "oldman", x: -9.0, z: -0.7, yaw: Math.PI / 2 - 0.2, pose: "sit", y: -0.55 });
  // people sitting on the mosque steps, the pigeons at their feet. Turned well
  // aside: head-on, a seated figure reads as a short standing one
  for (const [x, who, yaw] of [
    [-17.4, "townwoman", 0.95],
    [-16.6, "youth", -0.8],
    [-14.3, "oldman", 1.1],
    [-13.5, "florist", -0.85],
    [-11.9, "townman", 0.9],
  ] as const) {
    // on a step this low the knees come up and the feet rest flat on the one below
    const bend = { thighL: -1.95, thighR: -1.95, shinL: 2.0, shinR: 2.0, upperArmL: -0.55, upperArmR: -0.55 };
    extra(k, { who, x, z: -9.3, yaw, pose: "sit", y: -0.5, bend });
  }

  // ======================================================================
  // The far shore
  // ======================================================================
  {
    const h = rng(1348);
    const tones = [C.grey4, C.grey5, C.wood6, C.skin0, C.grey3, C.wood7];
    const roofs = [C.red3, C.red3, C.wood4, C.grey2];
    // our own shore runs on westward, climbing toward Süleymaniye, and its
    // foot reaches out along the inlet under the bridge's end
    for (const [x0, x1, z] of [
      [-35, -11, -19],
      [-35, -9, -23],
      [-35, -7, -27],
    ]) {
      const lift = (-z! - 17) * 0.14;
      k.box(x1! - x0!, lift, 4, (x0! + x1!) / 2, 0, z!, toon(C.grey2), { cast: false });
      for (let x = x0!; x < x1! - 1;) {
        const w = 1.6 + h() * 1.8;
        const tall = 1.1 + h() * 1.9;
        k.box(w, tall, 1.6, x + w / 2, lift, z!, toon(tones[Math.floor(h() * tones.length)]!), { cast: false });
        k.box(w + 0.15, 0.2, 1.8, x + w / 2, lift + tall, z!, toon(roofs[Math.floor(h() * roofs.length)]!), {
          cast: false,
        });
        for (let i = 0.35; i < w - 0.25; i += 0.5)
          for (let y = 0.45; y < tall - 0.35; y += 0.7)
            k.box(0.18, 0.28, 0.04, x + i, lift + y, z! + 0.81, toon(C.blue1), { cast: false });
        x += w + 0.1;
      }
    }
    k.panel(96, 26, 0, 10.6, -30.6, T.skylineMaterial());
  }

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("bazaar_way", -19.2, 2.4, -2.0, { reach: 3 });
  k.spot("mosque", -16.6, 1.9, -8.6, { reach: 3 });
  k.spot("seed", -12.3, 0, -6.75, { face: 0.15, reach: 3.2 });
  k.spot("simit", -3.6, 0, -3.5, { face: 0.1, reach: 3.2 });
  k.spot("bridge", -5.6, 2.2, -5.5, { reach: 2.8 });
  k.spot("fisher", 1.2, 0, -5.0, { face: 0.75, reach: 3 });
  k.spot("grill", 4.6, 1.9, -2.6, { reach: 2.8 });
  k.spot("tower", 9.2, 2.2, -5.5, { reach: 2.8 });
  k.spot("rabbit", 10.9, 1.7, -1.1, { reach: 2.7 });
  k.spot("iskele", 14.3, 2.0, -3.1, { reach: 2.9 });
  k.spot("taxi", -13.9, 1.9, 0.35, { reach: 3.4 });

  // ======================================================================
  // Light
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(0, 0, -7);
  // morning sun from the south-east: behind the viewer's left shoulder
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(v(-0.52, 0.6, 0.6).normalize(), 40),
    target: aim,
    color: "#ffd59a",
    intensity: 2.7,
    distance: 0,
    decay: 0,
    angle: 0.66,
    shadow: true,
  });
  for (const [x, y, z, color, intensity, distance] of [
    [4.2, 2.1, -2.4, "#ff8a5a", 5, 5],
    [-3.5, 1.3, -11.0, "#ffc27a", 5, 6],
    [6.0, 1.3, -11.0, "#ffc27a", 5, 6],
    [-20.4, 2.6, -2.0, "#ffc27a", 5, 6],
    [17.6, 2.0, -2.8, "#ffd59a", 4, 6],
  ] as const)
    k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.5 });

  // ======================================================================
  // Things that move
  // ======================================================================
  const group = k.build();

  const fishing = lines.build();
  fishing.traverse((o) => o.layers.set(NO_OUTLINE));
  group.add(fishing);

  const tram = S.tram();
  tram.position.set(20, S.DECK_Y, -13.35);
  // no lower than the people walking beside it
  tram.scale.set(1.15, 1.55, 1.05);
  group.add(tram);

  // and one at the end of the front track. It stops where only the pier's far
  // corner is behind it: a tram at its true height would hide half the quay
  const waiting = S.tramCar(9);
  group.add(waiting);
  k.collide(20.2, 0.6, 2.6, 2.6);

  const ferry = S.ferry();
  ferry.position.set(16.2, 0, -8.3);
  group.add(ferry);

  const boats = [
    { g: S.kayik(C.blue2), x: -5.4, z: -7.7, turn: 0.12 },
    { g: S.kayik(C.red3), x: -1.3, z: -9.2, turn: -0.2 },
    { g: S.kayik(C.green3), x: 4.7, z: -8.0, turn: 0.3 },
  ];
  for (const b of boats) group.add(b.g);

  // sun on the ripples: three sheets of glints taking turns
  const sparkle = rng(1923);
  const glints = [0, 1, 2].map(() => {
    const gk = new Kit();
    for (let i = 0; i < 46; i++)
      gk.decal(
        0.14 + sparkle() * 0.3,
        0.07,
        -10 + sparkle() * 34,
        WATER + 0.02,
        EDGE - 0.5 - sparkle() * 15,
        glow(sparkle() < 0.2 ? C.skin1 : C.blue4, 0.85),
      );
    const g = gk.build();
    g.traverse((o) => o.layers.set(NO_OUTLINE));
    group.add(g);
    return g;
  });

  const gulls = Array.from({ length: 7 }, (_, i) => {
    const bird = S.gull();
    group.add(bird.root);
    return {
      ...bird,
      cx: [-6, 2, 9, -2, 12, -14, 5][i]!,
      cz: [-9, -8, -10, -10.5, -7.5, -8, -7.2][i]!,
      cy: [4.2, 5.0, 4.6, 3.6, 5.4, 6.4, 3.3][i]!,
      radius: 2 + (i % 3) * 1.2,
      speed: (0.35 + (i % 4) * 0.09) * (i % 2 ? 1 : -1),
      phase: i * 1.9,
    };
  });

  // a few pigeons that will not stand still
  const walkers = [
    [-14.2, -5.4],
    [-11.0, -5.0],
    [-16.1, -6.3],
    [-9.6, -2.2],
    [-4.6, -1.4],
  ].map(([x, z], i) => {
    const pk = new Kit();
    pigeon(pk, 0);
    const g = pk.build();
    group.add(g);
    return { g, x: x!, z: z!, phase: i * 2.3 };
  });

  const flags = [
    { x: 21.55, y: 4.75, z: -3.1 },
    { x: -9.65, y: 5.0, z: -14.3 },
  ].map(({ x, y, z }) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.7).translate(0.52, 0, 0),
      toon(WHITE, { map: flagTexture(), emissive: C.red1, side: THREE.DoubleSide }),
    );
    m.position.set(x - 0.5, y, z);
    group.add(m);
    return m;
  });

  const animate = (t: number) => {
    // the tram comes over from Karaköy, stands at the bridge head, and goes back
    const p = (t / 13) % 2;
    const run = THREE.MathUtils.smoothstep((p % 1) * 2 - 1, 0, 1);
    tram.position.x = p < 1 ? -4.6 + 22 * run : 17.4 - 22 * run;
    // it runs in from the right, stands a while, and goes back the way it came
    const q = (t % 34) / 34;
    const away = q < 0.2 ? 1 - THREE.MathUtils.smoothstep(q, 0, 0.2) : THREE.MathUtils.smoothstep(q, 0.75, 0.95);
    waiting.position.set(18.9 + away * 12, 0, 2.42);
    ferry.position.y = Math.sin(t * 0.9) * 0.05;
    ferry.rotation.x = Math.sin(t * 0.7) * 0.012;
    boats.forEach((b, i) => {
      b.g.position.set(b.x + Math.sin(t * 0.23 + i) * 0.35, Math.sin(t * 1.4 + i * 2) * 0.06, b.z);
      b.g.rotation.set(Math.sin(t * 1.1 + i) * 0.06, b.turn + Math.sin(t * 0.17 + i * 3) * 0.1, 0);
    });
    glints.forEach((g, i) => {
      const u = (t * 0.55 + i / 3) % 1;
      g.visible = u < 0.66;
      g.position.x = u * 0.5 - 0.25;
    });
    for (const g of gulls) {
      const a = t * g.speed + g.phase;
      g.root.position.set(
        g.cx + Math.cos(a) * g.radius * 1.6,
        g.cy + Math.sin(t * 0.8 + g.phase) * 0.35,
        g.cz + Math.sin(a) * g.radius * 0.6,
      );
      const vx = -Math.sin(a) * g.radius * 1.6 * g.speed;
      const vz = Math.cos(a) * g.radius * 0.6 * g.speed;
      g.root.rotation.y = Math.atan2(-vz, vx);
      // a few beats, then a long glide
      const beat = Math.max(0, Math.sin(t * 0.7 + g.phase * 2));
      g.flap(0.12 + Math.sin(t * 9 + g.phase) * 0.55 * beat);
    }
    for (const w of walkers) {
      const s = t * 0.45 + w.phase;
      const hop = Math.max(0, Math.sin(s * 0.7) - 0.93) * 7;
      w.g.position.set(w.x + Math.sin(s) * 0.45, hop, w.z + Math.cos(s * 1.7) * 0.25);
      w.g.rotation.set(0, Math.cos(s) > 0 ? 0 : Math.PI, Math.sin(t * 7 + w.phase) > 0.6 ? -0.35 : 0);
    }
    flags.forEach((f, i) => {
      f.rotation.y = Math.sin(t * 3.1 + i) * 0.35 + 0.15;
    });
  };
  animate(0);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    camera: OUTDOORS,
    cameraBounds: { minX: -9.5, maxX: 8.5, minZ: -10.5, maxZ: -3.8 },
    spawns: {
      default: { x: -0.8, z: -1.2, yaw: Math.PI },
      bazaar_way: { x: -17.6, z: -1.7, yaw: Math.PI / 2 },
    },
    views: {
      arrival: { pos: v(-1.5, 9, 19), target: v(-1.5, 3.4, -16), fov: 41 },
      // from the railing across to the hill, for whoever stops to look at it
      tower: { pos: v(11.4, 7.4, -3.5), target: v(13.0, 7.5, -27), fov: 27 },
    },
    ambience: "istanbul_street",
    fill: { sky: "#8c9ccc", ground: "#5c4450", intensity: 2.5 },
    smoke: [v(3.7, 1.45, -2.9), v(4.3, 1.45, -2.8), v(16.9, 4.45, -8.3), v(2.0, 2.0, -11.7)],
    animate,
  };
};
