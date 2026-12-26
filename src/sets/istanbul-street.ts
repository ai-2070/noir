/**
 * ch03 — the Eminönü waterfront, a May morning in 2006. We stand on the
 * quay and look north-west: on the left the New Mosque on its stairs and the
 * climb to the bazaar beside it; ahead the landing of the Galata Bridge, which runs
 * off to the right across the Golden Horn; right of it the open water, the ferry
 * pier and a ferry lying at it; and beyond, Süleymaniye on its hill and Beyoğlu
 * rising to the Galata Tower. The tram's track and the road pass at our back.
 * Sources: docs/reference/istanbul.md.
 */
import * as THREE from "three";
import type { CharacterId, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";
import { passer, type Look } from "./bazaar-parts";
import { flagTexture } from "./bazaar-textures";
import { extra } from "./court-people";
import * as S from "./istanbul-street-parts";
import * as T from "./istanbul-street-textures";
import { OUTDOORS } from "./outdoors";
import { shell } from "./shell";
import { signPlate } from "./signs";
import { pigeon } from "./square-parts";

const WHITE = "#ffffff";
/** The quay's edge, and the water below it. */
const EDGE = -25;
const WATER = -1.4;
/** The pavement ends here; the tram and the road have the rest. */
const KERB = 4.2;
/** The middle of the tram's track; the taxi rank lies between it and the kerb. */
const TRACK = 11.4;
/** As far toward the kerb as one can walk. */
const NEAR = 2.8;
/** Where the painted shores stand, and the sky, far enough behind them for the haze to tell the two apart. */
const FAR_Z = -147;
const SKY_Z = -235;
const LEAN = 0.2;
const ONE_TO_ONE = 1 / 1.04;
/** How much larger than their drawings the movable things stand. */
const SIZE = {
  taxi: 1.7,
  car: 2.75,
  cart: 1.3,
  grill: 1.4,
  table: 1.35,
  lamp: 1.5,
  rail: 1.45,
  boat: 3,
  bird: 1.25,
  gull: 1.5,
};
const HOLE = { x0: 34.6, x1: 44, z0: -2.4, z1: 1.8 };

type Swap = [string, string][];
type Who = CharacterId;

/** Clothes to share out: five bodies have to make a crowd. */
const DRESS: Partial<Record<Who, Swap[]>> = {
  townman: [
    [],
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
    [
      [C.blue1, C.green3],
      [C.blue0, C.green2],
    ],
  ],
  townwoman: [
    [],
    [
      [C.red2, C.blue3],
      [C.red1, C.blue2],
    ],
    [
      [C.red2, C.brass2],
      [C.red1, C.brass1],
    ],
    [
      [C.red2, C.grey4],
      [C.red1, C.grey3],
    ],
    [
      [C.red2, C.dusk1],
      [C.red1, C.dusk0],
    ],
  ],
  youth: [
    [],
    [
      [C.green3, C.red4],
      [C.green2, C.red3],
    ],
    [
      [C.green3, C.grey6],
      [C.green2, C.grey5],
    ],
    [
      [C.green3, C.blue3],
      [C.green2, C.blue2],
    ],
  ],
  oldman: [[], [[C.wood3, C.green2]], [[C.wood3, C.blue2]], [[C.wood3, C.grey2]]],
  cabbie: [[], [[C.wood3, C.grey3]], [[C.wood3, C.blue2]], [[C.wood3, C.wood6]]],
  florist: [[], [[C.green3, C.grey4]], [[C.green3, C.dusk0]], [[C.green3, C.blue2]]],
};
const dress = (who: Who, n: number): Swap => {
  const all = DRESS[who] ?? [[]];
  return all[n % all.length]!;
};

/** The sun, as a cloud now and then draws over it: 1 clear, never below 0.6, some half a minute at a time. */
const cloud = (t: number) =>
  1 - 0.4 * THREE.MathUtils.smoothstep(Math.sin(t * 0.052 - 0.6) + 0.6 * Math.sin(t * 0.023 + 2.4), 0.45, 1.15);
/** What a cloud leaves of the sparkle on the water: less than of the light. */
const sparkle = (t: number) => 0.12 + 0.88 * ((cloud(t) - 0.6) / 0.4);

/** The ferry's round in seconds: in toward the pier, about before the bridge, and out again. */
const TRIP = 136;
const wrap = (n: number, m: number) => ((n % m) + m) % m;
/** Making way, with a wake behind her. */
const under = (t: number) => {
  const trip = wrap(t + 20, TRIP);
  return (trip > 3 && trip < 47) || (trip > 86 && trip < 128);
};

export const buildIstanbulStreet: SetBuilder = () => {
  const k = new Kit();
  /** Fishing lines: too thin for an outline. */
  const lines = new Kit();
  const { floor } = shell(k);
  const flat = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });
  const stone = flat(T.ashlarTexture());
  /** Things authored smaller than life go in at `s`. */
  const at = (x: number, z: number, s: number, draw: () => void, turn = 0, y = 0) => {
    k.push(x, y, z, turn, s);
    draw();
    k.pop();
  };
  const sign = (text: string, x: number, y: number, z: number, fg: string, bg: string, size = 2, arrow = false) => {
    k.push(x, y, z);
    signPlate(k, T.turkishSign(text, fg, bg, arrow), { lit: true, scale: size * ONE_TO_ONE, tilt: LEAN });
    k.pop();
  };

  // ======================================================================
  // Ground
  // ======================================================================
  const quay = flat(T.quayTexture());
  floor(-120, HOLE.x0, EDGE, KERB, quay, 8);
  floor(HOLE.x1, 130, EDGE, KERB, quay, 8);
  floor(HOLE.x0, HOLE.x1, EDGE, HOLE.z0, quay, 8);
  floor(HOLE.x0, HOLE.x1, HOLE.z1, KERB, quay, 8);
  floor(-120, -9, -84, EDGE, quay, 8);
  // the road at our back, its tram rails set in stone, the lanes beyond
  const road = flat(T.asphaltTexture());
  k.decal(260, 40, 0, -0.16, KERB + 20, road, { worldUV: [16, 16] });
  k.decal(260, 4.6, 0, -0.14, TRACK, toon(C.grey1));
  for (let x = -120; x < 120; x += 1.5) k.decal(0.1, 4.6, x, -0.13, TRACK, toon(C.grey0));
  for (const z of [TRACK - 1.2, TRACK + 1.2]) k.box(260, 0.05, 0.14, 0, -0.16, z, toon(C.grey5), { cast: false });
  // a crossing over tracks and road, worn by the crowd
  for (let x = -6; x < 9; x += 1.9) k.decal(1, 24, x, -0.12, KERB + 12.4, toon(C.grey4));
  for (let x = -110; x < 110; x += 7) k.decal(3.2, 0.24, x, -0.13, 18.4, toon(C.grey5));
  for (let x = -120, i = 0; x < 120; x += 1.8, i++)
    k.box(1.8, 0.4, 0.5, x + 0.9, -0.2, KERB, toon(i % 2 ? C.brass3 : C.ink3));
  // along the kerb: bollards, and beds of the tulips the city was full of that spring
  const tulips = rng(406);
  const blooms = new Kit();
  for (const [x0, x1] of [
    [-41, -31],
    [-10, -5],
    [11, 20],
    [23, 32],
  ] as const) {
    k.box(x1 - x0, 0.5, 1.1, (x0 + x1) / 2, 0, KERB - 0.9, toon(C.grey4));
    k.box(x1 - x0 - 0.3, 0.06, 0.8, (x0 + x1) / 2, 0.48, KERB - 0.9, toon(C.wood1));
    const hue = [C.red4, C.brass3, C.red5, C.dusk1][Math.floor(tulips() * 4)]!;
    for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.34)
      for (const dz of [-0.24, 0.12]) {
        const h = 0.4 + tulips() * 0.22;
        const px = x + tulips() * 0.2;
        blooms.box(0.06, h, 0.06, px, 0.5, KERB - 0.9 + dz, toon(C.green4), { cast: false });
        blooms.box(0.2, 0.24, 0.2, px, 0.5 + h, KERB - 0.9 + dz, toon(tulips() < 0.8 ? hue : C.grey6), { cast: false });
      }
  }
  for (let x = -45; x < 45; x += 3.2) {
    if ((x > -42 && x < -30) || (x > -11 && x < -4) || (x > 10 && x < 33)) continue;
    k.cyl(0.16, 0.22, 1.1, x, 0, KERB - 0.7, toon(C.ink3), 7);
    k.sphere(0.21, x, 1.2, KERB - 0.7, toon(C.ink4));
  }
  k.collide(0, NEAR + 1, 140, 2);

  // the Golden Horn in three widths of ripple, wider as it goes off
  for (const [z0, z1, tile, calm] of [
    [EDGE, EDGE - 32, 10, 0],
    [EDGE - 32, EDGE - 72, 24, 1],
    [EDGE - 72, SKY_Z, 60, 2],
  ] as const)
    k.decal(620, z0 - z1, 30, WATER, (z0 + z1) / 2, T.farMaterial(T.waterTexture(calm), false), {
      worldUV: [tile, tile],
    });
  k.box(120, 1.7, 0.7, 75, WATER, EDGE + 0.2, toon(C.grey4));
  k.box(120, 0.3, 1, 75, 0, EDGE + 0.4, toon(C.grey5));
  // the railing of 2006 along the open water, chains before the pier
  at(0, EDGE + 1, SIZE.rail, () => S.quayRailing(k, 24.4 / SIZE.rail, 37 / SIZE.rail, 0));
  k.collide(78, EDGE + 0.8, 126, 1.2);
  k.collide(20, EDGE + 0.8, 10, 1.2);

  // ======================================================================
  // Left: the street climbing to the bazaar, between the shop houses and the mosque
  // ======================================================================
  {
    // drawn for a wider quay; it stands in from there by this much
    k.push(13.6, 0, 1.8);
    const rise = 0.105;
    const g = new THREE.PlaneGeometry(11, 78);
    k.add(g, -56, (78 * rise) / 2 - 0.02, -9 - 39, flat(T.quayTexture(), C.ink3), {
      worldUV: [8, 8],
      rot: [-Math.PI / 2 + Math.atan(rise), 0, 0],
      cast: false,
    });
    // the houses on its far side, seen along their fronts
    const row: [number, number, T.Facade][] = [
      [16, 22, { wall: C.wood6, shops: [C.red3, C.green3, C.blue2] }],
      [13, 27, { wall: C.grey4, shops: [C.blue2, C.red4], balconies: true }],
      [17, 19.5, { wall: C.skin0, shops: [C.green3, C.brass1] }],
      [14, 25, { wall: C.grey3, shops: [C.red4, C.blue1], balconies: true }],
      [18, 22.5, { wall: C.wood7, shops: [C.blue2, C.red3] }],
    ];
    let z = -9;
    for (const [i, [w, h, f]] of row.entries()) {
      const y = (-9 - z) * rise;
      k.push(-61.5, y, z - w / 2, Math.PI / 2);
      S.house(k, 0, 0, w, h, 12, 40 + i, f, i < 2 ? 16 : 8);
      k.pop();
      z -= w;
    }
    // the corner house, turned to the square
    S.house(k, -76, -8.6, 29, 23, 12, 71, {
      wall: C.wood6,
      shops: [C.red4, C.green3, C.blue2, C.brass1],
      balconies: true,
    });
    S.house(k, -103, -8.6, 24, 27, 12, 72, { wall: C.grey4, shops: [C.blue2, C.red3] }, 8);
    // real awnings over the corner's wares
    for (let i = 0; i < 4; i++) {
      const x = -87 + i * 7.3;
      for (let j = 0; j < 7; j++)
        k.box(0.98, 0.12, 3, x + j, 4.5, -7.2, toon(j % 2 ? [C.red4, C.green3, C.blue2, C.red3][i]! : C.grey6), {
          rot: [0.35, 0, 0],
        });
    }
    // what closes the street, up the hill
    S.house(k, -56, -86, 26, 21, 8, 73, { wall: C.grey5, trim: C.grey4, pane: C.blue1, shops: [C.red3, C.blue2] }, 8);
    k.push(0, 8, 0);
    S.house(k, -66, -96, 34, 30, 8, 74, { wall: C.grey4, trim: C.grey5, pane: C.blue2 }, 8);
    k.pop();
    // clothes rails and bales outside the first shops, then the people going up
    for (const [x, zz, seed] of [
      [-60, -13, 1],
      [-60, -19, 2],
      [-60, -27, 3],
    ] as const) {
      const y = (-9 - zz) * rise;
      const r = rng(seed);
      k.box(0.12, 3, 0.12, x, y, zz - 2, toon(C.grey3));
      k.box(0.12, 3, 0.12, x, y, zz + 2, toon(C.grey3));
      k.box(0.1, 0.1, 4, x, y + 3, zz, toon(C.grey4));
      for (let i = 0; i < 9; i++)
        k.box(
          0.9,
          1.7,
          0.3,
          x,
          y + 1.2,
          zz - 1.8 + i * 0.44,
          toon([C.red4, C.blue2, C.grey5, C.dusk1, C.green3, C.brass2][Math.floor(r() * 6)]!),
        );
    }
    for (const [who, x, zz, yaw, n] of [
      ["townman", -57.5, -15, 3.1, 2],
      ["townwoman", -55.2, -19, 0.2, 1],
      ["cabbie", -58.2, -25, 3.0, 1],
      ["youth", -54.4, -29, 3.2, 2],
      ["oldman", -57.0, -37, 0.1, 1],
      ["townwoman", -55.0, -44, 3.1, 3],
      ["townman", -58.0, -52, 3.1, 1],
      ["youth", -55.6, -61, 0, 3],
    ] as const)
      S.figure(k, who, x, (-9 - zz) * rise, zz, yaw, 1, 0, dress(who, n));
    // the finger post
    k.cyl(0.16, 0.2, 6.6, -51.6, 0, -7.4, toon(C.ink3), 7);
    sign("KAPALI ÇARŞI", -50.6, 4.6, -7.1, C.grey6, C.green2, 2, true);
    k.collide(-51.6, -7.4, 0.5, 0.5);
    // nobody goes up it on foot, nor round behind the tree beside it
    k.collide(-52.5, -9.8, 19.4, 1);
    k.collide(-60.4, 0, 1.6, 40);
    k.pop();
  }

  // ======================================================================
  // The New Mosque
  // ======================================================================
  S.newMosque(k);

  // ======================================================================
  // The bridge
  // ======================================================================
  S.landing(k);
  S.galataBridge(k);
  {
    // on the landing's top: the city's poster of that spring, clear of the hills
    for (const x of [-7.4, -2.2]) k.box(0.26, 6, 0.26, x, S.DECK_Y, -26.4, toon(C.grey3));
    k.box(6.6, 4.8, 0.3, -4.8, S.DECK_Y + 1.8, -26.4, toon(C.grey2));
    k.panel(6.2, 4.4, -4.8, S.DECK_Y + 4.2, -26.2, flat(T.tulipTexture(), C.ink3));
    // anglers shoulder to shoulder along the near rail, the crowd behind them
    const r = rng(503);
    const cast: Who[] = ["oldman", "townman", "cabbie", "youth"];
    const side = { x: Math.cos((36 * Math.PI) / 180), z: Math.sin((36 * Math.PI) / 180) };
    for (let u = 1.6; u < 13; u += 0.34 + r() * 0.42) {
      const p = S.onBridge(u);
      const who = cast[Math.floor(r() * cast.length)]!;
      const out = 9.7 * p.q;
      const y = -1.2 * (1 - p.q) + S.DECK_Y * p.q;
      const x = p.x + side.x * out;
      const z = p.z + side.z * out;
      S.figure(k, who, x, y, z, S.BRIDGE_TURN + (r() - 0.5) * 0.6, p.q, 0.9, dress(who, Math.floor(r() * 5)));
      if (u > 8 || r() < 0.4) continue;
      // rod and line, long enough to clear the lower deck
      k.push(x, y, z, S.BRIDGE_TURN, p.q);
      k.box(0.12, 6.4, 0.12, 0.3, -0.2, 3, toon(C.wood5), { rot: [1.12, 0, 0], cast: false });
      k.pop();
      lines.push(x, y, z, S.BRIDGE_TURN, p.q);
      lines.box(0.07, 11.6, 0.07, 0.3, -7.2, 5.8, toon(C.grey4), { cast: false });
      lines.pop();
    }
    for (let u = 1.2; u < 12; u += 0.8 + r() * 0.8) {
      const p = S.onBridge(u);
      const who = (["townwoman", "youth", "townman", "florist"] as const)[Math.floor(r() * 4)]!;
      const out = 7.6 * p.q;
      S.figure(
        k,
        who,
        p.x + side.x * out,
        -1.2 * (1 - p.q) + S.DECK_Y * p.q,
        p.z + side.z * out,
        r() < 0.5 ? 2.5 : -0.6,
        p.q,
        0,
        dress(who, Math.floor(r() * 5)),
      );
    }
  }

  // ======================================================================
  // Right: the ferry pier, the bus stands and the houses that close the quay
  // ======================================================================
  S.pier(k, 38.6, 94, -23.6, -13);
  sign("EMİNÖNÜ", 47, S.PIER + 0.4, -10.8, C.grey6, C.blue1, 2);
  sign("ÜSKÜDAR", 70, S.PIER + 0.4, -10.8, C.grey6, C.blue1, 2);
  // the board of sailings
  for (const x of [32.9, 36.7]) k.box(0.2, 5.2, 0.2, x, 0, -12.6, toon(C.ink3));
  k.panel(4.6, 3.6, 34.8, 3.5, -12.4, flat(T.timetableTexture(), C.ink4), { rot: [-LEAN, 0, 0] });
  k.box(4.8, 0.2, 0.3, 34.8, 5.3, -12.7, toon(C.red3));
  k.collide(34.8, -12.6, 4.4, 0.5);
  // jeton window with a queue
  at(43, -9.4, 1.4, () => {
    k.box(1.7, 2.3, 1.3, 0, 0, 0, toon(C.blue2));
    k.box(1.1, 0.8, 0.05, 0, 0.9, 0.67, glow(C.skin0, 0.75));
    k.box(1.9, 0.14, 1.6, 0, 2.3, 0.05, toon(C.red3));
    k.collide(0, 0, 1.7, 1.3);
  });
  sign("JETON", 43, 3.5, -8.3, C.ink1, C.brass3, 1.5);
  /** Canopies the wind tips; they are hung when the set is built. */
  const shades: { g: THREE.Group; x: number; y: number; z: number; s: number }[] = [
    {
      g: S.canopy(C.red4, C.grey5, 0.8),
      x: 28.6 + 1.05 * SIZE.grill,
      y: 3.1 * SIZE.grill,
      z: -16.4 - 0.45 * SIZE.grill,
      s: SIZE.grill,
    },
  ];
  // the kiosks' parasols, red and orange and green, as they stood there
  for (const [x, z, a, b] of [
    [47.6, -8.8, C.wood7, C.red5],
    [52.6, -9.4, C.red4, C.grey6],
    [58, -9, C.green4, C.grey6],
  ] as const) {
    at(x, z, 1.45, () => S.parasolPole(k, 0, 0));
    shades.push({ g: S.canopy(a, b), x, y: 2.85 * 1.45, z, s: 1.45 });
    k.box(2.6, 1.5, 1.4, x, 0, z - 0.6, toon(C.grey4));
    k.box(2.8, 0.14, 1.6, x, 1.5, z - 0.6, toon(C.wood5));
    k.collide(x, z - 0.4, 2.8, 2);
  }
  // buses drawn up, and the trees and fronts behind them
  for (const [x, z] of [
    [62, -4.4],
    [65, 1.2],
  ] as const)
    at(x, z, 0.85, () => S.bus(k), Math.PI);
  for (const [x, z, h, seed] of [
    [53, -5.4, 14, 3],
    [82, -7, 17, 4],
    [96, -7, 16, 5],
  ] as const) {
    S.plane(k, x, z, h, seed);
    k.collide(x, z, 1.4, 1.4);
  }
  S.house(k, 112, -10, 30, 32, 14, 90, { wall: C.blue2, trim: C.blue3, pane: C.blue1 }, 8);
  S.house(k, 141, -11, 26, 24, 14, 91, { wall: C.grey4, shops: [C.red3, C.blue2] }, 8);
  for (let z = -8; z < NEAR; z += 2.4) {
    k.cyl(0.16, 0.22, 1.1, 46, 0, z, toon(C.ink3), 7);
    k.sphere(0.21, 46, 1.2, z, toon(C.ink4));
  }
  k.collide(46, -4, 1, 40);

  // ======================================================================
  // The quay's sellers, in knots with open paving between them
  // ======================================================================
  at(3.4, -9.6, SIZE.cart, () => S.simitCart(k, T.turkishSign("SİMİT", C.grey6, C.red3)));
  at(28.6, -16.4, SIZE.grill, () => S.grillCart(k, T.turkishSign("BALIK EKMEK", C.ink1, C.brass3)));
  for (const [x, z, seed] of [
    [25.2, -12.6, 4],
    [31, -12.2, 9],
  ] as const)
    at(x, z, SIZE.table, () => S.lowTable(k, seed));
  at(-25.6, -2.6, SIZE.table, () => S.seedTable(k));
  at(15, -7.4, SIZE.table, () => S.rabbitTable(k));
  k.box(0.14, 2.3, 0.14, 16.7, 0, -8.4, toon(C.wood3));
  sign("NİYET", 16.7, 2.2, -8.3, C.grey6, C.dusk0, 1.1);
  k.collide(16.7, -8.4, 0.4, 0.4);
  // the old angler's crate and bucket
  const RAIL = EDGE + 1.9;
  k.box(1.3, 1.0, 1.0, 20, 0, RAIL, toon(C.blue2));
  for (let i = 0; i < 3; i++) k.box(1.36, 0.1, 1.06, 20, 0.12 + i * 0.32, RAIL, toon(C.blue1));
  k.cyl(0.42, 0.32, 0.7, 21.7, 0, RAIL + 0.2, toon(C.grey4), 10);
  for (let i = 0; i < 3; i++)
    k.sphere(0.12, 21.56 + i * 0.14, 0.76, RAIL + 0.2, toon(C.blue4), {
      squash: [0.7, 1.8, 0.6],
      rot: [0, 0, 0.4 - i * 0.4],
    });
  k.box(0.12, 7, 0.12, 20.9, 1.2, RAIL - 2.5, toon(C.wood5), { rot: [-0.9, 0, -0.12], cast: false });
  k.collide(21.7, RAIL + 0.2, 0.8, 0.8);
  // cloths on the paving, a shoeshine box by the mosque's corner
  at(2.2, 1.4, 1.35, () => S.mat(k, 0, 0, 5, C.red2));
  at(7.2, 1.6, 1.35, () => S.mat(k, 0, 0, 9, C.blue1));
  at(-11.4, -9.4, 1.3, () => {
    S.shoeshine(k);
    k.box(0.7, 0.6, 0.6, 0, 0, -1.0, toon(C.wood4));
  });
  // the taxi rank, on the road side of the kerb
  for (const x of [-15, -23, -31]) at(x, KERB + 2.3, SIZE.taxi, () => S.taxi(k), 0, -0.16);
  S.underpass(k, HOLE.x0, HOLE.x1, HOLE.z0, HOLE.z1, T.turkishSign("ALT GEÇİT", C.grey6, C.blue1));
  k.collide((HOLE.x0 + HOLE.x1) / 2, (HOLE.z0 + HOLE.z1) / 2, HOLE.x1 - HOLE.x0 + 1, HOLE.z1 - HOLE.z0 + 1);

  // disc-headed lamps in a line down the quay, bins at their feet
  for (const [x, z] of [
    [-44, -2.2],
    [-6.6, -16],
    [17.6, -19.4],
    [33.6, -20.6],
    [-12.6, -4.4],
  ] as const)
    at(x, z, SIZE.lamp, () => S.discLamp(k, 0, 0));
  for (const [x, z] of [
    [-5, -16.4],
    [19, -19.6],
    [40, -6],
  ] as const) {
    k.cyl(0.46, 0.38, 1.4, x, 0, z, toon(C.green2), 10);
    k.cyl(0.52, 0.52, 0.14, x, 1.4, z, toon(C.ink4), 10);
    k.collide(x, z, 1, 1);
  }

  // judas trees in bloom, in stone beds
  const crowns: THREE.Object3D[] = [];
  const judasTree = (x: number, z: number, seed: number, s: number) => {
    const rt = rng(seed);
    k.push(x, 0, z, 0, s);
    k.box(4, 0.9, 4, 0, 0, 0, stone, { worldUV: [4, 4] });
    k.box(4.2, 0.2, 4.2, 0, 0.9, 0, toon(C.grey5));
    k.box(3.4, 0.05, 3.4, 0, 1.1, 0, toon(C.wood1));
    k.cyl(0.2, 0.36, 3.4, 0, 1, 0, toon(C.wood2), 7, { rot: [0, 0, 0.1] });
    for (const [dx, dz] of [
      [-1, 0],
      [1.1, 0.3],
      [0.1, -0.9],
      [0.2, 0.9],
    ] as const)
      k.cyl(0.08, 0.18, 2.6, dx * 0.7, 3.8, dz * 0.7, toon(C.wood2), 5, { rot: [dz * 0.6, 0, -dx * 0.6] });
    const crown = new Kit();
    crown.push(x, 0, z, 0, s);
    for (let i = 0; i < 130; i++) {
      const a = rt() * 6.28;
      const d = Math.sqrt(rt()) * 3.1;
      crown.sphere(
        0.22 + rt() * 0.3,
        Math.cos(a) * d,
        5 + rt() * 3.2 - d * 0.35,
        Math.sin(a) * d * 0.9,
        toon([C.dusk1, C.dusk1, C.dusk0, C.neonPinkLt, C.green3][Math.floor(rt() * 5)]!),
        { squash: [1, 0.75, 1] },
      );
    }
    k.collide(0, 0, 4.2, 4.2);
    k.pop();
    crowns.push(crown.build());
  };
  judasTree(-36.4, -8.6, 33, 0.85);
  judasTree(-5.6, -20.8, 31, 0.9);

  // ======================================================================
  // People standing and sitting about
  // ======================================================================
  const stroll = (who: Who, x: number, z: number, yaw: number, n = 0, look: Look = {}, head = 0) => {
    passer(
      k,
      { who, x, z, yaw, head, scale: who === "florist" || who === "townwoman" ? 0.95 : 1 },
      { recolor: dress(who, n), ...look },
    );
    k.collide(x, z, 0.8, 0.8);
  };
  // by the seed seller
  stroll("townman", -29.4, -1.4, 1.9, 2);
  stroll("townwoman", -30.6, -2.4, 1.5, 1, { scarf: C.grey6, bag: C.wood5 });
  // at the simit cart
  stroll("youth", 6.8, -10.8, -1.5, 1, { pack: C.ink4 });
  stroll("townman", 7.6, -9.4, -1.8, 1, {}, 0.3);
  // at the railing, looking out over the water
  stroll("oldman", 24, RAIL + 0.2, 3.0, 0, { cap: C.ink4 });
  stroll("townman", 30.2, RAIL + 0.3, 2.9, 3);
  stroll("townwoman", 31.4, RAIL + 0.3, -2.4, 2);
  stroll("youth", 35, RAIL + 0.2, 3.3, 2);
  // round the grill
  stroll("townman", 28, -18.4, 0.2, 0, { cap: C.grey5 });
  stroll("cabbie", 32.6, -16, -1.7, 1);
  stroll("youth", 33.8, -17, -1.4, 3);
  // the queue for jetons
  for (const [i, who] of (["townwoman", "oldman", "youth"] as const).entries())
    stroll(who, 40.4 - i * 1.4, -8.2 + (i % 2) * 0.4, 1.4, i + 1, i ? {} : { bag: C.grey6 });
  // drivers talking by the rank, somebody asking the way under the bridge
  stroll("cabbie", -20.8, 2.2, 1.2, 0);
  stroll("cabbie", -19.4, 1.9, -1.4, 2);
  stroll("townman", 0.4, -22, 2.4, 4, { bag: C.blue4 });
  stroll("florist", 1.8, -22.4, -2.0, 2, { scarf: C.dusk1 });
  // knots of people out on the open paving, and at the arches of the landing
  stroll("townman", 12.8, -19.4, 0.5, 3);
  stroll("townwoman", 14.2, -19.8, -0.9, 4);
  stroll("youth", 13.8, -18.2, 2.9, 2, { pack: C.blue1 });
  stroll("oldman", 9.4, -22.6, 3.0, 3);
  stroll("townwoman", -3.4, -12.6, -0.4, 3, { bag: C.red4 });
  stroll("townman", -4.6, -11.8, 0.9, 1);
  stroll("youth", 20.4, -11.4, 1.8, 1, { pack: C.ink4 });
  stroll("townwoman", 21.8, -11.6, -1.6, 1);
  // the shoeshine man, the sellers behind their cloths, eaters on low stools
  // knees up, on seats as low as these
  const bend = { thighL: -1.75, thighR: -1.75, shinL: 1.85, shinR: 1.85, upperArmL: -0.5, upperArmR: -0.5 };
  const sit = (who: Who, x: number, z: number, yaw: number, y: number, n = 0) =>
    extra(k, { who, x, z, yaw, pose: "sit", y, bend, recolor: dress(who, n) });
  sit("oldman", -11.4, -10.9, 0.1, -0.3, 1);
  stroll("townman", -10.7, -7.8, 3.0, 1);
  sit("cabbie", 2.2, 2.7, 3.1, -0.4, 1);
  sit("oldman", 7.2, 2.9, 3.1, -0.4, 2);
  sit("youth", 26.4, -12.6, -1.4, -0.3, 0);
  sit("townman", 24, -12.6, 1.4, -0.3, 2);
  sit("oldman", 29.8, -12.2, 1.3, -0.3);
  sit("townman", 32.2, -12.2, -1.5, -0.3, 1);
  k.collide(25.2, -12.6, 3.4, 1.2);
  k.collide(31, -12.2, 3.4, 1.2);
  // on the mosque's stairs, the pigeons at their feet
  for (const [x, step, who, yaw, n] of [
    [-31.8, 2, "townwoman", 0.6, 2],
    [-30.6, 2, "youth", -0.5, 1],
    [-28.6, 4, "oldman", 0.4, 1],
    [-19.6, 3, "townman", 0.7, 3],
    [-18.3, 3, "townwoman", -0.6, 4],
    [-16.6, 5, "youth", 0.2, 3],
  ] as const) {
    const z = S.STAIRS.foot - (step + 0.5) * S.STAIRS.tread;
    const y = (step + 1) * S.STAIRS.riser;
    extra(k, { who, x, z, yaw, pose: "sit", y: y - 0.62, bend, recolor: dress(who, n) });
    k.collide(x, z + 0.3, 1.1, 1.3);
  }

  // ======================================================================
  // The grain that keeps the pigeons there, and those on the stairs (the rest: `fx`)
  // ======================================================================
  const birds = rng(71);
  const bird = (x: number, z: number, y = 0) => at(x, z, SIZE.bird, () => pigeon(k, birds() * 6.28), 0, y);
  for (let i = 0; i < 9; i++) {
    const x = S.STAIRS.x0 + 1 + birds() * (S.STAIRS.x1 - S.STAIRS.x0 - 2);
    const z = S.STAIRS.foot - birds() * 3;
    bird(x, z, S.onSteps(x, z));
  }
  for (let i = 0; i < 140; i++) k.decal(0.12, 0.12, -25 + birds() * 8.4, 0.012, -4.6 + birds() * 3.8, toon(C.brass2));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("bazaar_way", -41, 2.4, -6.4, { reach: 4 });
  k.spot("mosque", S.STAIRS.door.x, S.STAIRS.top + 2, S.STAIRS.door.z, { reach: 4 });
  k.spot("seed", -25.6, 0, -4, { face: 0.15, reach: 4 });
  k.spot("simit", 3.4, 0, -11.1, { face: 0.1, reach: 4 });
  k.spot("bridge", 8, 2.6, -24.2, { reach: 4 });
  k.spot("fisher", 20, 0, RAIL, { face: 0.75, reach: 3.4 });
  k.spot("grill", 28.6, 2.2, -15.8, { reach: 3.4 });
  k.spot("tower", 27.2, 2.4, EDGE + 1.2, { reach: 3 });
  k.spot("rabbit", 15, 1.9, -7.4, { reach: 3.2 });
  k.spot("iskele", 34.8, 2.6, -12.3, { reach: 3.6 });
  k.spot("taxi", -15, 2.2, KERB + 1.4, { reach: 4.2 });

  // ======================================================================
  // Light: morning sun over the right shoulder
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(20, 0, -28);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(v(0.48, 0.74, 0.64).normalize(), 260),
    target: aim,
    color: "#ffd9a4",
    intensity: 2.6,
    distance: 0,
    decay: 0,
    angle: 0.4,
    shadow: true,
    level: cloud,
    shadowMap: 2048,
    shadowFar: 420,
  });
  for (const [x, y, z, color, intensity, distance] of [
    [28.2, 3.4, -14.8, "#ff8a5a", 7, 7],
    [3, 3, -22.4, "#ffc27a", 16, 13],
    [48, 4.2, -9, "#ffd59a", 12, 14],
  ] as const)
    k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.4 });

  // ======================================================================
  // Build; then the painted distance, which draws no outlines of its own
  // ======================================================================
  const group = k.build();
  const quiet = (o: THREE.Object3D) => o.traverse((c) => c.layers.set(NO_OUTLINE));
  const lineGroup = lines.build();
  quiet(lineGroup);
  group.add(lineGroup);

  const paper = new Kit();
  paper.panel(780, 225, 20, 104.6, SKY_Z, T.farMaterial(T.skyTexture(520, 150), false));
  group.add(paper.build());
  const shores = new Kit();
  shores.panel(260, 40, 5, 20 + WATER, FAR_Z - 1.5, T.farMaterial(T.oldCityTexture(260, 40, 147)));
  shores.panel(280, 48, 178, 24 + WATER, FAR_Z, T.farMaterial(T.beyogluTexture(280, 48, 36)));
  const shoreGroup = shores.build();
  quiet(shoreGroup);
  group.add(shoreGroup);

  // ======================================================================
  // Things that move
  // ======================================================================
  const tram = S.tram();
  group.add(tram);

  const moored = S.ferry();
  moored.position.set(91.5, WATER, -38);
  group.add(moored);
  // the same boat again, out on the water
  const crossing = moored.clone();
  crossing.scale.setScalar(0.8);
  group.add(crossing);

  const boats = [
    { g: S.kayik(C.blue2), x: 24, z: -32, turn: 0.12 },
    { g: S.kayik(C.red3), x: 31, z: -41, turn: -0.3 },
    { g: S.kayik(C.green3), x: 35, z: -31, turn: 0.4 },
    { g: S.kayik(C.blue2), x: 45, z: -59, turn: 0.9 },
  ];
  for (const b of boats) {
    b.g.scale.setScalar(SIZE.boat);
    group.add(b.g);
  }

  const gulls = Array.from({ length: 8 }, (_, i) => {
    const b = S.gull();
    b.root.scale.setScalar(SIZE.gull);
    group.add(b.root);
    return {
      ...b,
      cx: [6, 22, 30, 44, 14, -18, 38, 26][i]!,
      cz: [-29, -33, -28, -35, -47, -21, -26, -55][i]!,
      cy: [8, 10, 6.5, 11, 13, 16, 9, 14][i]!,
      radius: 4 + (i % 4) * 2.2,
      speed: (0.3 + (i % 4) * 0.08) * (i % 2 ? 1 : -1),
      phase: i * 1.9,
    };
  });

  for (const g of crowns) group.add(g);
  const bloomGroup = blooms.build();
  group.add(bloomGroup);
  for (const c of shades) {
    c.g.position.set(c.x, c.y, c.z);
    c.g.scale.setScalar(c.s);
    group.add(c.g);
  }
  const doves = S.flockBefore(-19.8, -2.1, 6.4, 3.4, 96, 71, "seed");
  group.add(doves.group);
  // two banks of mist on the water before the far shores
  const mists = [FAR_Z + 9, FAR_Z + 2].map((z, i) => {
    const g = S.mist(420, i ? 6.5 : 4.5, 3 + i * 4);
    g.position.set(30, WATER, z);
    quiet(g);
    group.add(g);
    return g;
  });
  // the ferry's wake goes with it
  const foam = S.wake(74, 88);
  for (const f of foam) {
    quiet(f);
    f.position.set(50, 0.1, 0);
    crossing.add(f);
  }

  // two streams and a few stragglers. The ends lie out of sight: the pier's doors,
  // the arches of the landing, the stairs down, the street, the edge of the frame
  const arches: [number, number][] = [
    [1, -16],
    [2.6, -24.6],
  ];
  const beats: [who: Who, dress: number, speed: number, path: [x: number, z: number, y?: number][]][] = [
    ["townman", 3, 2.7, [[52, -13], [46, -5.4], [11, -5], ...arches]],
    ["townwoman", 1, 2.3, [[60, -13], [47, -4.6], [12, -3.8], ...arches]],
    [
      "youth",
      2,
      3,
      [
        [52, -13],
        [45, -6.4],
        [-4, -1.6],
        [-14, 0.6],
        [-50, 0.4],
      ],
    ],
    [
      "cabbie",
      3,
      2.5,
      [
        [60, -13],
        [42, -4.2],
        [0, -0.6],
        [-14, 1.2],
        [-50, 1.2],
      ],
    ],
    [
      "townwoman",
      4,
      2.4,
      [
        [52, -13],
        [38, -5.4],
        [-8, -4],
        [-14, 0],
        [-50, -0.4],
      ],
    ],
    [
      "townman",
      1,
      2.6,
      [
        [44, -0.4, -5.4],
        [45, -0.8, 0],
        [45, -4.6],
        [19, -9.6],
        [10.8, -24.6],
      ],
    ],
    ["florist", 1, 2.1, [[-50, 0.8], [-15, 0.2], ...arches]],
    [
      "youth",
      3,
      2.9,
      [
        [-50, 0],
        [-13, -0.4],
        [33, -8.8],
        [38.4, -14],
      ],
    ],
    [
      "oldman",
      2,
      1.7,
      [
        [2.6, -24.6],
        [11, -17.4],
        [23, -19.6],
        [35.4, -18],
        [38.6, -16],
      ],
    ],
    [
      "townman",
      2,
      2.8,
      [
        [10.8, -24.6],
        [12.6, -14.4],
        [34, -7],
        [52, -8],
      ],
    ],
    [
      "townman",
      4,
      2.5,
      [
        [-13.4, -36],
        [-7.4, -22],
        [-2, -10.6],
        [6, -1],
        [10, 4.4],
        [16, 24],
      ],
    ],
    [
      "townwoman",
      2,
      2.4,
      [
        [-13.4, -36],
        [-7, -21],
        [-6, -6.6],
        [-4.6, 4.4],
        [-3, 24],
      ],
    ],
  ];
  const crowd = beats.map(([who, n, speed, path], i) =>
    S.walker(who, path, { speed, offset: (i * 37) % 90, recolor: dress(who, n) }),
  );
  for (const w of crowd) group.add(w.object);

  // taxis and vans on the road behind us, and over the bridge
  const vehicle = (hue: string | null) => {
    const vk = new Kit();
    if (hue) S.car(vk, 0, 0, 0, hue);
    else S.taxi(vk);
    const g = vk.build();
    group.add(g);
    return g;
  };
  const traffic = [
    { g: vehicle(null), z: 16.4, dir: 1, speed: 17, phase: 0, s: SIZE.taxi },
    { g: vehicle(C.grey6), z: 16.2, dir: 1, speed: 16, phase: 90, s: SIZE.car },
    { g: vehicle(null), z: 21, dir: -1, speed: 19, phase: 40, s: SIZE.taxi },
    { g: vehicle(C.red3), z: 21.2, dir: -1, speed: 18, phase: 170, s: SIZE.car },
  ];
  const onDeck = [
    { g: vehicle(C.brass3), lane: 3.6, dir: 1, phase: 0 },
    { g: vehicle(C.grey6), lane: 3.6, dir: 1, phase: 9 },
    { g: vehicle(C.brass3), lane: -3.6, dir: -1, phase: 4 },
    { g: vehicle(C.blue2), lane: -3.6, dir: -1, phase: 13 },
    { g: vehicle(C.red4), lane: 6.2, dir: 1, phase: 16 },
  ];
  const cross = { x: Math.sin(S.BRIDGE_TURN), z: Math.cos(S.BRIDGE_TURN) };
  /** Sets a thing on the bridge `u` bays out, `lane` across, as large as things are there. */
  const place = (g: THREE.Object3D, u: number, lane: number, dir: number, size: number) => {
    const p = S.onBridge(u);
    g.position.set(p.x + cross.x * lane * p.q, -1.2 * (1 - p.q) + (S.DECK_Y + 0.05) * p.q, p.z + cross.z * lane * p.q);
    g.rotation.y = S.BRIDGE_TURN + (dir > 0 ? 0 : Math.PI);
    g.scale.setScalar(size * p.q);
  };

  // the wind comes in from the Bosphorus, from the right, and the flags fly left
  const flags = (
    [
      [39.2, 12, -13, 3],
      [23.9, 10, -24.2, 2.4],
    ] as const
  ).map(([x, y, z, w]) => {
    const pole = new Kit();
    pole.cyl(0.09, 0.12, y + 1.2, x, 0, z, toon(C.grey5), 6);
    group.add(pole.build());
    const f = S.flag(w, flagTexture());
    f.mesh.position.set(x, y, z);
    f.mesh.rotation.y = Math.PI;
    group.add(f.mesh);
    return f;
  });
  // the water has no light of its own to lose, so a cloud's shadow is laid on it here
  const waters = ([0, 1, 2] as const).map((c) => T.farMaterial(T.waterTexture(c), false));

  const animate = (t: number, dt = 0) => {
    // the tram comes over from Karaköy, stands at the landing, and goes back
    const p = wrap(t, 64) / 64;
    const out = p < 0.36 ? 1 - THREE.MathUtils.smoothstep(p, 0, 0.36) : THREE.MathUtils.smoothstep(p, 0.6, 1);
    place(tram, 3.4 + out * 14.6, 0, 1, 1);
    for (const c of onDeck) {
      const u = wrap(t * 0.55 + c.phase, 19);
      place(c.g, c.dir > 0 ? 0.4 + u : 19.4 - u, c.lane, c.dir, 2.7);
    }
    for (const c of traffic) {
      const x = wrap(t * c.speed + c.phase, 260) - 130;
      c.g.position.set(x * c.dir, -0.16, c.z);
      c.g.rotation.y = c.dir > 0 ? 0 : Math.PI;
      c.g.scale.setScalar(c.s);
    }
    moored.position.y = WATER + Math.sin(t * 0.8) * 0.12;
    moored.rotation.x = Math.sin(t * 0.6) * 0.006;
    const trip = wrap(t + 20, TRIP);
    const inward = THREE.MathUtils.smoothstep(trip, 0, 52);
    const outward = THREE.MathUtils.smoothstep(trip, 78, 130);
    crossing.position.set(238 - 140 * inward + 140 * outward, WATER + Math.sin(t * 0.7) * 0.1, -98);
    crossing.rotation.y = Math.PI * THREE.MathUtils.smootherstep(trip, 50, 82);
    boats.forEach((b, i) => {
      b.g.position.set(b.x + Math.sin(t * 0.2 + i) * 0.8, WATER + 0.2 + Math.sin(t * 1.3 + i * 2) * 0.12, b.z);
      b.g.rotation.set(Math.sin(t * 1.1 + i) * 0.05, b.turn + Math.sin(t * 0.17 + i * 3) * 0.1, 0);
    });
    // three sheets of foam taking turns, so that the wake boils and never blinks
    foam.forEach((f, i) => {
      const u = wrap(t * 0.5 + i / 3, 1);
      f.visible = u < 0.7 && under(t);
      f.position.x = 50 + u * 5;
    });
    for (const m of waters) m.color.setScalar(T.BOOST * (0.45 + 0.55 * cloud(t)));
    for (const g of gulls) {
      const a = t * g.speed + g.phase;
      g.root.position.set(
        g.cx + Math.cos(a) * g.radius * 1.6,
        g.cy + Math.sin(t * 0.8 + g.phase) * 0.7,
        g.cz + Math.sin(a) * g.radius * 0.6,
      );
      const vx = -Math.sin(a) * g.radius * 1.6 * g.speed;
      const vz = Math.cos(a) * g.radius * 0.6 * g.speed;
      g.root.rotation.y = Math.atan2(-vz, vx);
      // a few beats, then a long glide
      const beat = Math.max(0, Math.sin(t * 0.7 + g.phase * 2));
      g.flap(0.12 + Math.sin(t * 9 + g.phase) * 0.55 * beat);
    }
    for (const w of crowd) w.update(t);
    doves.update(t, dt, rig.target);
    mists.forEach((g, i) => (g.position.x = 30 + Math.sin(t * 0.016 + i * 2) * 22));
    const gust = wind.gust;
    for (const [i, f] of flags.entries()) f.wave(t + i * 1.7, gust);
    const shiver = Math.sin(t * 2.3) * (0.3 + 0.7 * gust);
    S.bend(bloomGroup, 0.5, -0.05 - 0.34 * gust + shiver * 0.07, shiver * 0.04);
    crowns.forEach((c, i) => S.bend(c, 3, -0.03 * gust + Math.sin(t * 1.1 + i * 2) * 0.012 * (1 + 2 * gust), 0));
    for (const [i, c] of shades.entries())
      c.g.rotation.set(Math.sin(t * 1.3 + i * 2) * (0.012 + 0.03 * gust), 0, 0.02 + 0.09 * gust + shiver * 0.02);
  };
  animate(0);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    // flatter and wider than the other cities, and looking further past him: less of
    // the paving at his feet, more of the domes and the far hills
    camera: { ...OUTDOORS, pitch: 14, fov: 50, ahead: 17 },
    cameraBounds: { minX: -27, maxX: 27, minZ: -34, maxZ: -14 },
    heightAt: S.onSteps,
    spawns: {
      default: { x: -5.4, z: -2.6, yaw: Math.PI },
      bazaar_way: { x: -37, z: -2.4, yaw: Math.PI / 2 },
    },
    views: {
      arrival: { pos: v(7, 18, 42), target: v(7, 12.6, -36), fov: 51 },
      // over the railing to the far bank, for whoever stops to look at the tower
      tower: { pos: v(33, 6, -21), target: v(62, 13, FAR_Z), fov: 19 },
    },
    ambience: "istanbul_street",
    fill: { sky: "#9aabd8", ground: "#66504e", intensity: 2.5 },
    wind: { x: -1.1, z: 0.22, gusty: 1 },
    // sea air: mosque, landing, bridge and water step back one behind the other; the
    // painted shores and the sky lie beyond it and keep every colour
    haze: { color: C.blue5, near: 62, far: 185, amount: 0.17, until: 205 },
    fx: [
      // light on the Golden Horn, thick where the open water lies, thinner far out
      {
        kind: "glints",
        box: { min: v(8, WATER + 0.07, -60), max: v(48, WATER + 0.07, -27) },
        count: 230,
        pace: 1.3,
        level: sparkle,
      },
      {
        kind: "glints",
        box: { min: v(-40, WATER + 0.07, -142), max: v(130, WATER + 0.07, -60) },
        count: 420,
        seed: 5,
        level: sparkle,
      },
      // what jumps for the anglers' bread
      {
        kind: "ripples",
        on: [
          { x: 27, z: -29.5, rx: 4, rz: 1.8, y: WATER + 0.08 },
          { x: 19, z: -36, rx: 4, rz: 3, y: WATER + 0.08 },
        ],
        count: 9,
        rate: 0.32,
        size: 1.7,
        opacity: 0.5,
      },
      // the great flock is the set's own (S.flockBefore); these few among it bring the sound
      { kind: "pigeons", at: v(-19.6, 0, -2), radius: 2.4, count: 8, seed: 3, cue: "seed" },
      { kind: "pigeons", at: v(11, 0, -13.2), radius: 1.6, count: 5, seed: 13 },
      { kind: "pigeons", at: v(24.6, 0, -7.4), radius: 2.4, count: 7, seed: 21 },
      // gulls round the minarets and out over the bridge
      { kind: "flock", at: v(-22, 31, -32), reach: 13, count: 8, size: 1, color: C.grey6, pace: 0.3 },
      { kind: "flock", at: v(46, 17, -92), reach: 16, count: 12, size: 0.95, color: C.grey6, pace: 0.24, seed: 7 },
      // the ferry out on the water: gulls about her, and her smoke
      {
        kind: "flock",
        at: v(0, 21, 0),
        follow: crossing,
        reach: 24,
        count: 9,
        size: 1.5,
        color: C.grey6,
        pace: 0.4,
        seed: 17,
      },
      {
        kind: "plume",
        at: [v(0, 23, 0)],
        follow: crossing,
        count: 24,
        height: 7,
        width: 3,
        size: 2.6,
        pace: 0.1,
        lean: 4,
        color: C.grey3,
        opacity: 0.4,
      },
      // mackerel on charcoal: the smoke goes off along the quay with the wind
      {
        kind: "plume",
        at: [v(26.9, 1.9, -16.2), v(27.4, 1.9, -16.2)],
        count: 34,
        height: 3.8,
        width: 1.7,
        size: 0.8,
        pace: 0.11,
        lean: 5.5,
        opacity: 0.38,
        color: C.grey6,
        boost: 1,
      },
      // the moored ferry with steam up; a taxi with its engine running
      {
        kind: "plume",
        at: [v(95.5, 27, -38)],
        count: 22,
        height: 9,
        width: 3,
        size: 2.4,
        pace: 0.09,
        lean: 7,
        color: C.grey3,
      },
      {
        kind: "plume",
        at: [v(-18.8, 0.35, KERB + 3)],
        count: 9,
        height: 0.9,
        width: 0.5,
        size: 0.26,
        pace: 0.5,
        pulse: true,
        opacity: 0.22,
      },
      // blossom coming off the judas trees, and lying about until a gust takes it
      {
        kind: "drift",
        box: { min: v(-15, 0, -24), max: v(-2, 7, -13) },
        colors: [C.neonPinkLt, C.dusk1, C.neonPinkLt, C.dusk0],
        count: 20,
        size: 0.13,
        fall: 0.6,
        carry: 0.7,
        tumble: true,
      },
      {
        kind: "drift",
        box: { min: v(-45, 0, -11), max: v(-32, 6.4, -1) },
        colors: [C.neonPinkLt, C.dusk1, C.dusk1, C.neonPinkLt],
        count: 20,
        size: 0.13,
        fall: 0.6,
        carry: 0.7,
        tumble: true,
        seed: 4,
      },
      {
        kind: "litter",
        box: { min: v(-14, 0, -19), max: v(6, 0, -9) },
        colors: [C.neonPinkLt, C.dusk1, C.dusk1, C.grey5],
        count: 34,
        size: 0.13,
      },
      {
        kind: "litter",
        box: { min: v(-44, 0, -5), max: v(44, 0, 2.4) },
        colors: [C.grey6, C.dusk1, C.brass2, C.grey5],
        count: 20,
        size: 0.15,
        seed: 9,
      },
    ],
    animate,
  };
};
