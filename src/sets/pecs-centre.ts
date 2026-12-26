/**
 * Széchenyi tér, Pécs, at the size it is to someone standing in it: a hundred
 * units across, sixty deep, houses twenty to thirty high, streets running on
 * past the mosque to the foot of the Mecsek. We look north, up the slope.
 *
 * From the front: at the left the House of Arts and the lane to Jókai tér, at
 * the right the Zsolnay fountain in its round bed; the county hall and the town
 * hall facing one another; the garden with the Trinity column and Hunyadi; the
 * wide stair; the mosque of pasha Qasim standing corner-on above it; the mouth
 * of Király utca, the pink house and the Nádor. Plan: pecs-centre-plan.ts.
 * Sources: docs/reference/pecs.md, "Reference pass: the squares".
 *
 * Two states. The default is April 2006, before the square was rebuilt: garden,
 * roadway, parked cars, traffic. "advent" is December 2014: paved from wall to
 * wall, snow, the tree and the wreath.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/layers";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { OUTDOORS } from "./outdoors";
import * as A from "./pecs-centre-air";
import * as B from "./pecs-centre-buildings";
import * as F from "./pecs-centre-fronts";
import * as G from "./pecs-centre-grounds";
import * as L from "./pecs-centre-landmarks";
import * as P from "./pecs-centre-parts";
import {
  ARTS,
  COLUMN,
  CORNER,
  FOUNTAIN,
  frame,
  ground,
  lay,
  MID,
  MOSQUE,
  PINK,
  ribbon,
  SCHOOL,
  STAIR,
  STATUE,
  type Front,
} from "./pecs-centre-plan";
import { lawnTexture, lettering, slateTexture } from "./pecs-centre-textures";
import * as X from "./pecs-centre-things";

type Who = Parameters<typeof extra>[1]["who"];

/** Toward the April sun. */
const SUN = new THREE.Vector3(-0.5, 0.54, 0.7);
/** Where that light hangs. */
const SKY = SUN.clone()
  .normalize()
  .multiplyScalar(130)
  .add(new THREE.Vector3(0, 0, -30));
/** From his side of the square up to the town hall's clock. */
const LOOK_UP = { pos: new THREE.Vector3(-13, 7, -16), target: new THREE.Vector3(49.6, 38.4, -27.6), fov: 24 };
/** Where the pavement ends in front, and the street the traffic uses begins. */
const EDGE = 7.6;
/** The row of cars at the mosque's foot. */
const ROW = -50.6;

export const buildPecsCentre: SetBuilder = (variant) => {
  const advent = variant.includes("advent");
  const k = new Kit();
  const { flat, cut } = X;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const snow = toon(C.grey6);
  const iron = toon(C.ink3);
  const stone = toon(C.grey5);
  const pale = toon(C.grey6);
  const stoneDk = toon(C.grey3);
  const red = flat(F.tileField("red", advent));
  const brown = flat(F.tileField("brown", advent));
  const slates = flat(slateTexture(advent));

  /** Cloth, flowers and flames that move are gathered here and built apart. */
  const loose: A.Cloth[] = [];
  const airy: P.Mover[] = [];
  /** Advent: whose breath shows, and the stalls, with what steams on the first one's counter. */
  const mouths: (() => { at: THREE.Vector3; yaw: number })[] = [];
  let market: Parameters<typeof A.weather>[0] = null;

  /** Build something in a frame on the ground, scaled up from the old, small models. */
  const at = (x: number, z: number, scale: number, build: () => void, turn = 0, y = ground(x, z)) => {
    k.push(x, y, z, turn, scale);
    build();
    k.pop();
  };
  /**
   * Something tall enough to stand in the camera's way. The eye follows about 23
   * units behind the player and 8 up, so it passes through trees, lamps and the
   * column; whatever it comes within `reach` of steps out of the picture and
   * leaves only its shadow.
   */
  const tall: { x: number; z: number; reach: number; solid: THREE.Group; shade: THREE.Group }[] = [];
  const nothing = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const standing = (x: number, z: number, reach: number, build: (q: Kit) => void) => {
    const q = new Kit();
    build(q);
    k.colliders.push(...q.colliders);
    const solid = q.build();
    const shade = new THREE.Group();
    for (const o of solid.children as THREE.Mesh[]) {
      if (!o.castShadow) continue;
      const m = new THREE.Mesh(o.geometry, nothing);
      m.castShadow = true;
      m.matrixAutoUpdate = false;
      m.layers.set(NO_OUTLINE);
      shade.add(m);
    }
    shade.visible = false;
    tall.push({ x, z, reach, solid, shade });
    return { solid, shade };
  };
  const person = (who: Who, x: number, z: number, yaw: number, more: Partial<Parameters<typeof extra>[1]> = {}) => {
    extra(k, { who, x, z, yaw, pose: "stand", ...more, y: ground(x, z) + (more.y ?? 0) });
    if (more.pose !== "sit") k.collide(x, z, 0.8, 0.8);
  };
  /** Lettering facing the camera, on a post or two. */
  const board = (text: string, fg: string, bg: string, x: number, y: number, z: number, legs: number, dot = 2) => {
    const b = lettering(text, fg, bg, dot);
    const g = ground(x, z);
    k.panel(b.w, b.h, x, g + y, z, P.unlit(b.map, advent ? 0.72 : 1), { rot: [-0.18, 0, 0] });
    k.box(b.w + 0.24, b.h + 0.24, 0.12, x, g + y - b.h / 2 - 0.12, z - 0.12, iron, { rot: [-0.18, 0, 0] });
    for (let i = 0; i < legs; i++) {
      const px = legs === 1 ? x : x + (i ? 1 : -1) * (b.w / 2 - 0.4);
      k.box(0.16, y, 0.16, px, g, z - 0.2, iron);
      k.collide(px, z - 0.2, 0.4, 0.4);
    }
  };
  const park = (x: number, z: number, yaw: number, paint: string, opts: Parameters<typeof X.motor>[2] = {}) => {
    k.push(x, ground(x, z) - 0.04, z, yaw);
    X.motor(k, paint, opts);
    const along = [-2.3, 0, 2.3].map((d) => k.here(d, 0, 0));
    k.pop();
    for (const p of along) k.collide(p.x, p.z, 2.7, 2.7);
  };

  // ======================================================================
  // Ground
  // ======================================================================
  const wide = [-150, 150, -210, 40] as const;
  if (advent) {
    lay(k, ...wide, flat(G.snowField()), { tile: 24 });
    // the ways people have taken, from every mouth of the square to every other
    const way = cut(G.trodden());
    for (const [i, [w, ...points]] of (
      [
        [6, [-60, -13], [-40, -11], [-14, -5], [16, -4], [44, 1]],
        [5, [-14, -5], [-19, -28], [-34, -40], [-32, -62]],
        [5, [16, -4], [31, -22], [33, -46], [36, -90]],
        [6, [-8, 30], [-8, -4]],
        [5, [4, -14], [12, -34], [31, -42]],
        [4, [-44, 30], [-40, 8], [-38, -11]],
        [5, [-32, -46], [-8, -48], [33, -48]],
        [4, [31, -34], [60, -38]],
      ] as [number, ...[number, number][]][]
    ).entries())
      ribbon(k, points, w, way, { per: 16, lift: 0.05 + i * 0.006 });
    // swept clean round the column and up the stair
    lay(k, -17, 1, -34, -14, flat(G.newPaving()), { tile: 12, lift: 0.04 });
  } else {
    lay(k, ...wide, flat(G.asphalt()), { tile: 24 });
    lay(k, MID.x0, MID.x1, STAIR.foot - 1.2, MID.south, flat(G.flags()), { tile: 12, lift: 0.03 });
    const pave = flat(G.slabs());
    for (const [x0, x1, z0, z1] of [
      [-47, -37, -62, -18],
      [39, 50, -60, 5],
      [-31, MID.x0, -47, -11],
      [MID.x1, 28.5, -47, -11],
      [-31, 28.5, -11, MID.south],
      [28.5, 50, -6, EDGE],
      [-44, 28.5, 3.4, EDGE],
    ] as const)
      lay(k, x0, x1, z0, z1, pave, { tile: 12, lift: 0.04 });
    lay(k, -75, -36, -18, 3.4, flat(G.limestone()), { tile: 10, lift: 0.05 });
    // kerbs, a hand high
    for (const [x, z, w, d] of [
      [-8, 3.4, 73, 0.4],
      [-1.2, -11, 60, 0.4],
      [28.5, -1.4, 0.4, 9.4],
    ] as const) {
      k.box(w, 0.2, d, x, ground(x, z), z, toon(C.grey4));
    }
    // the crossing to the garden's steps, and another by the fountain
    const paint = cut(G.roadPaint());
    for (let i = 0; i < 7; i++) {
      lay(k, -12.4, -3.6, 1.6 - i * 1.7 - 0.85, 1.6 - i * 1.7, paint, { tile: 8, lift: 0.05 });
      lay(k, 24.6 - 0.0, 28, 1.6 - i * 1.7 - 0.85, 1.6 - i * 1.7, paint, { tile: 8, lift: 0.05 });
    }
    // bays of the car park, and the broken line of the street in front
    for (let x = -30; x <= 20; x += 4.4)
      if (Math.abs(x + 8) > 3) lay(k, x - 0.12, x + 0.12, ROW - 4, ROW + 4, paint, { tile: 8, lift: 0.05 });
  }
  // iron covers
  for (const [x, z] of [
    [4, -1],
    [-30, -5.6],
    [31, -26],
    [-33, -20],
  ] as const)
    lay(k, x - 0.7, x + 0.7, z - 0.6, z + 0.6, toon(C.ink3), { lift: 0.06 });

  // ======================================================================
  // The houses: west, east, north, and those down the streets
  // ======================================================================
  const plain = (o: Partial<F.Plain> & { w: number; h: number; seed: number }) =>
    F.plainFront(
      { floors: 2, inks: [C.grey4, C.grey5, C.grey5, C.grey6], trim: C.grey6, shade: C.grey3, ...o },
      advent,
    );
  L.countyHall(k, advent, plain({ w: 17, h: F.HEIGHTS.county, floors: 3, seed: 31, foot: 8.4 }), loose);
  L.townHall(
    k,
    advent,
    plain({
      w: 18,
      h: F.HEIGHTS.town,
      floors: 3,
      seed: 32,
      foot: 8,
      inks: [C.brass1, C.brass2, C.brass2],
      shade: C.brass1,
      shops: true,
    }),
    loose,
  );
  L.nadorHotel(k, advent);
  L.mosque(k, advent);
  {
    const yellow = [C.wood7, C.skin0, C.skin0, C.skin1];
    const a = frame(ARTS);
    X.stand(k, ARTS, {
      h: F.HEIGHTS.arts,
      depth: 26,
      face: plain({ w: a.w, h: F.HEIGHTS.arts, floors: 1, inks: yellow, shade: C.wood6, seed: 1845 }),
      wall: C.skin0,
      roof: red,
      rise: 6,
      hip: 8,
      snowy: advent,
    });
    X.stand(k, SCHOOL, {
      h: F.HEIGHTS.school,
      y: 3.2,
      depth: 14,
      face: plain({ w: frame(SCHOOL).w, h: F.HEIGHTS.school, seed: 12, bay: 4.4, foot: 7, floors: 2 }),
      wall: C.grey5,
      roof: brown,
      rise: 7,
      snowy: advent,
      solid: false,
      ends: [plain({ w: 14, h: F.HEIGHTS.school, seed: 13 }), null],
    });
    const p = frame(PINK);
    X.stand(k, PINK, {
      h: F.HEIGHTS.pink,
      depth: 26,
      y: 2.6,
      face: plain({
        w: p.w,
        h: F.HEIGHTS.pink,
        seed: 18,
        inks: [C.dusk0, C.dusk1, C.dusk1, C.dusk1],
        shops: true,
        shade: C.dusk0,
      }),
      wall: C.dusk1,
      roof: red,
      rise: 5,
      snowy: advent,
      ends: [
        null,
        plain({
          w: 26,
          h: F.HEIGHTS.pink,
          seed: 19,
          inks: [C.dusk0, C.dusk1, C.dusk1, C.dusk1],
          shops: true,
          shade: C.dusk0,
        }),
      ],
    });
    X.stand(k, CORNER, {
      h: F.HEIGHTS.corner,
      depth: 20,
      face: plain({
        w: 26,
        h: F.HEIGHTS.corner,
        seed: 21,
        floors: 3,
        inks: [C.grey2, C.grey3, C.grey3, C.grey4],
        trim: C.grey4,
        shade: C.grey1,
        shops: true,
      }),
      wall: C.grey3,
      roof: slates,
      rise: 6,
      hip: 6,
      snowy: advent,
      ends: [
        plain({
          w: 20,
          h: F.HEIGHTS.corner,
          seed: 22,
          floors: 3,
          inks: [C.grey2, C.grey3, C.grey3, C.grey4],
          trim: C.grey4,
          shade: C.grey1,
          shops: true,
        }),
        null,
      ],
    });

    // the streets that run on: six pictures dealt round, a roof on each
    const faces = [1, 2, 3, 4, 5, 6, 7].map((s) => F.farFront(advent, s));
    const roofs = [red, brown, red];
    const run = (line: Front, seed: number, low = false) => {
      const len = Math.hypot(line[2] - line[0], line[3] - line[1]);
      const r = rng(seed);
      const widths: number[] = [];
      for (let sum = 0; sum < len;) {
        const w = Math.min(12 + r() * 8, len - sum);
        if (w > 3) widths.push(w);
        sum += Math.max(w, 1);
      }
      X.row(k, line, widths, faces, roofs, seed, advent, low);
    };
    // Hunyadi utca past the Nádor, both sides, bending off at the top
    run([34, -148, 40, -88], 1);
    run([17, -101, 17, -152], 2);
    // Janus Pannonius utca between the school and the back of the mosque
    run([-33.6, -119, -27, -160], 3);
    run([-16, -160, -20, -104], 4);
    // across the ends, on the first of the slope
    run([-46, -162, 60, -162], 5, true);
    run([-120, -170, -44, -164], 6, true);
    run([58, -166, 130, -172], 7, true);
    // Király utca going off to the east behind the pink house, and the lane west by the county hall
    run([71, -43, 130, -46], 8);
    run([-120, -22, -63, -21], 9);
    // Perczel utca, and the way to Jókai tér
    run([68, 3, 126, 1], 10);
    // behind the first rows, so that no gap shows bare ground
    run([-110, -70, -58, -72], 11);
    run([62, -92, 120, -88], 12);
  }

  // ======================================================================
  // Fountain, column, statue
  // ======================================================================
  standing(FOUNTAIN.x, FOUNTAIN.z, 7, (q) => {
    q.push(FOUNTAIN.x, ground(FOUNTAIN.x, FOUNTAIN.z), FOUNTAIN.z, 0, FOUNTAIN.s);
    P.oxFountain(q, 0, 0, advent);
    q.collide(0, 0, 4.1, 4.1);
    q.pop();
  });
  standing(COLUMN.x, COLUMN.z, 14, (q) => L.column(q, COLUMN.x, COLUMN.z, advent));
  standing(STATUE.x, STATUE.z, 12, (q) => {
    q.push(STATUE.x, ground(STATUE.x, STATUE.z), STATUE.z, 0, STATUE.s);
    B.hunyadi(q, 0, 0, advent);
    q.pop();
  });

  // ======================================================================
  // The stair, the walls that hold the upper level, the terrace
  // ======================================================================
  {
    const n = 13;
    const { x0, x1, foot, head, low, high } = STAIR;
    const deep = (foot - head) / n;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    for (let i = 0; i < n; i++) {
      const y = low + ((i + 1) / n) * (high - low);
      const z = foot - i * deep;
      k.box(w, y, deep, cx, 0, z - deep / 2, i % 2 ? toon(C.grey4) : stone);
      k.box(w, 0.04, 0.12, cx, y, z - 0.06, pale, { cast: false });
      if (advent && i % 2) k.box(w * 0.98, 0.05, 0.22, cx, y, z - deep + 0.13, snow, { cast: false });
    }
    const face = flat(F.ashlarFace(6, 6, 1910));
    const hold = (a: number, b: number, z0: number, z1: number, top: number) => {
      k.box(b - a, top + 1, z1 - z0, (a + b) / 2, -1, (z0 + z1) / 2, face, { worldUV: [6, 6] });
      k.box(b - a + 0.4, 0.3, z1 - z0 + 0.4, (a + b) / 2, top, (z0 + z1) / 2, advent ? snow : pale);
      k.collide((a + b) / 2, (z0 + z1) / 2, b - a, z1 - z0);
    };
    // either side of the flight, with the regiments' reliefs in bronze let into them
    for (const [a, b] of [
      [MID.x0, x0],
      [x1, MID.x1],
    ] as const) {
      hold(a, b, foot - 2.4, foot - 1.2, high + 0.9);
      k.box(
        b - a,
        high + 0.2,
        foot - 2.4 - head + 0.6,
        (a + b) / 2,
        0,
        (foot - 2.4 + head - 0.6) / 2,
        flat(lawnTexture(advent)),
        { worldUV: [8, 8] },
      );
      k.collide((a + b) / 2, (foot + head) / 2 - 1.5, b - a, foot - head - 1.4);
      for (let x = a + 1.2, i = 0; x < b - 0.8; x += 1.7, i++)
        X.shrub(k, x, high, head + 0.5, 0.95, 60 + i, "bush", advent);
      const c = (a + b) / 2;
      const span = Math.min(5.4, b - a - 1.4);
      k.box(span + 0.5, 1.9, 0.16, c, low + 0.35, foot - 1.12, toon(C.grey3));
      k.box(span, 1.5, 0.16, c, low + 0.55, foot - 1.04, toon(C.green1));
      // men of the regiment in file, a rider among them
      for (let i = 0; i < 9; i++) {
        const px = c - span / 2 + 0.45 + (i * (span - 0.9)) / 8;
        const tall = 0.86 + (i % 3) * 0.12;
        const ink = toon(i % 2 ? C.green3 : C.green4);
        k.taper(0.4, tall, 0.14, [0.26, 0.1], px, low + 0.6, foot - 0.94, ink, { cast: false });
        k.sphere(0.12, px, low + 0.72 + tall, foot - 0.92, ink, { cast: false });
        k.box(0.04, 1.25, 0.05, px + 0.2, low + 0.66, foot - 0.88, toon(C.green2), { rot: [0, 0, -0.14], cast: false });
      }
    }
    // and along the streets, which climb faster than the garden does
    for (const x of [MID.x0, MID.x1]) {
      const g = (z: number) => Math.max(ground(x, z, true), ground(x, z, false));
      for (let z = -24; z > -47; z -= 4.6) hold(x - 0.4, x + 0.4, z - 4.6, z, g(z - 4.6) + 0.75);
    }
  }
  {
    const Y = MOSQUE.y;
    const front = -56.2;
    k.box(38, Y, 44, -7, 0, front - 22, toon(C.grey3));
    k.box(38, Y - 3.4, 0.5, -7, 3.4, front + 0.1, flat(F.ashlarFace(6, 6, 1910)), { worldUV: [6, 6] });
    k.box(38.4, 0.24, 1, -7, Y, front, advent ? snow : pale);
    // the railing, scroll on scroll
    for (let x = -25.6; x <= 11.6; x += 0.62) {
      k.box(0.1, 1.5, 0.1, x, Y + 0.2, front, iron, { cast: false });
      if (Math.round(x / 0.62) % 3 === 0)
        k.add(new THREE.TorusGeometry(0.36, 0.05, 3, 8), x + 0.3, Y + 0.95, front, iron, { cast: false });
    }
    for (const y of [Y + 0.35, Y + 1.7]) k.box(37.6, 0.12, 0.12, -7, y, front, iron);
    k.collide(-7, front, 38, 1);
    for (const [x, z, h] of [
      [-20.5, -62, 13],
      [-23, -63.5, 10.5],
      [-18.6, -64.5, 11.5],
    ] as const) {
      k.push(x, Y, z, 0, h / 4.4);
      P.cypress(k, 4.4, advent);
      k.pop();
    }
    X.shrub(k, 8.6, Y, -62, 3.6, 3, "bush", advent);
    if (!advent) {
      // what had run wild along the terrace
      for (const [x, z, r, kind] of [
        [-14, -58, 1.7, "bush"],
        [-24, -58.6, 2.2, "bush"],
        [1.6, -58, 1.6, "spring"],
        [5, -58.8, 2.1, "bush"],
        [-10.4, -57.8, 1.2, "spring"],
      ] as const)
        X.shrub(k, x, Y, z, r, Math.round(r * 40), kind);
      for (let i = 0; i < 46; i++)
        k.sphere(
          0.16,
          0.4 + ((i * 53) % 47) / 7,
          Y + 0.8 + ((i * 31) % 17) / 9,
          -57.0 - ((i * 7) % 5) / 6,
          toon(i % 2 ? C.dusk1 : C.red5),
          { cast: false },
        );
    } else {
      // since 2010: the pylon with the eternal flame, a slab of names to each side
      k.box(1.7, 3.4, 1.4, -9, 3.4, front + 1.6, stone);
      k.cyl(0.7, 0.42, 0.9, -9, 6.8, front + 1.6, pale, 10);
      k.cyl(0.04, 0.24, 0.7, -9, 7.6, front + 1.6, glow(C.brass3, 2.4), 6);
      k.collide(-9, front + 1.6, 1.8, 1.6);
      for (const x of [-16, -2]) {
        k.box(6, 1.9, 1.2, x, 3.4, front + 1.5, stone);
        k.box(4.8, 1.2, 0.1, x, 3.75, front + 2.14, toon(C.ink4));
        k.box(6.1, 0.14, 1.3, x, 5.3, front + 1.5, snow);
        k.collide(x, front + 1.5, 6, 1.4);
      }
    }
  }

  // ======================================================================
  // Nearest the eye: a planted strip just past the chain, open at the
  // crossing; tubs, a cycle rack and a gutter, all low enough to look over
  // ======================================================================
  {
    const r = rng(404);
    const bed = 9.9;
    const soil = flat(lawnTexture(advent));
    const edge = advent ? snow : toon(C.grey5);
    const fir = toon(C.green3);
    const tulips = [new Kit(), new Kit(), new Kit()];
    for (const [a, b] of [
      [-78, -13],
      [-3, 78],
    ] as const) {
      const w = b - a;
      const x = (a + b) / 2;
      k.box(w, 0.4, 2.6, x, 0, bed, toon(C.grey4));
      for (const z of [bed - 1.2, bed + 1.2]) k.box(w, 0.12, 0.34, x, 0.4, z, edge);
      k.box(w - 0.5, 0.1, 2.1, x, 0.36, bed, advent ? snow : soil, { worldUV: [8, 8] });
      if (advent) {
        // little firs set out for the season, more snow than fir, with their lights on
        for (let px = a + 1.6; px < b - 1; px += 3.1) {
          const h = 1.5 + r() * 0.5;
          const z = bed + (r() - 0.5) * 0.5;
          for (let t = 0; t < 3; t++) {
            const y = 0.42 + (t * h) / 3.4;
            const rad = 0.72 - t * 0.19;
            k.cyl(rad * 0.4, rad, h * 0.42, px, y, z, fir, 9);
            k.cyl(rad * 0.3, rad * 0.86, h * 0.3, px, y + h * 0.15, z, snow, 9);
          }
          for (let n = 0; n < 7; n++) {
            const v1 = n / 7;
            const out = 0.74 - v1 * 0.5;
            const turn = n * 2.4;
            k.sphere(
              0.07,
              px + Math.cos(turn) * out,
              0.6 + v1 * h * 0.8,
              z + Math.sin(turn) * out,
              glow(n % 2 ? C.brass3 : C.skin1, 2),
              { cast: false },
            );
          }
        }
        continue;
      }
      for (let px = a + 1; px < b - 1; px += 5.6) X.shrub(k, px, 0.34, bed, 0.6, Math.round(px * 7) + 900);
      for (let n = 0; n < w * 11; n++) {
        const q = tulips[n % 3]!;
        const px = a + 0.6 + r() * (w - 1.2);
        // in blocks of one colour, as the town's gardeners set them
        const hue = [C.brass3, C.red4, C.dusk1, C.grey6][Math.floor((px + 200) / 5.6) % 4]!;
        const pz = bed - 0.9 + r() * 1.8;
        const h = 0.26 + r() * 0.16;
        q.box(0.05, h, 0.05, px, 0.44, pz, toon(C.green4), { cast: false });
        q.box(0.12, 0.17, 0.12, px, 0.44 + h, pz, toon(hue), { cast: false });
      }
    }
    if (!advent)
      airy.push(
        A.nodding(
          tulips.map((q) => q.build()),
          0.44,
          0.5,
        ),
      );
    if (advent) {
      // people have come in across the front as well
      ribbon(
        k,
        [
          [-70, 12.6],
          [-8, 13],
          [70, 12.4],
        ],
        3.4,
        cut(G.trodden()),
        { per: 16, lift: 0.09 },
      );
    } else {
      // concrete tubs of pansies along the kerb
      for (const x of [-37, -17.6, 1.8, 27.4, 34.6] as const) {
        k.cyl(1.05, 0.8, 0.85, x, 0, 6.2, toon(C.grey4), 12);
        k.cyl(1.12, 1.12, 0.14, x, 0.82, 6.2, toon(C.grey5), 12);
        k.cyl(0.95, 0.95, 0.04, x, 0.94, 6.2, toon(C.wood1), 12);
        for (let n = 0; n < 46; n++) {
          const a = n * 2.4;
          const d = 0.9 * Math.sqrt(n / 46);
          k.box(
            0.14,
            0.2 + r() * 0.2,
            0.14,
            x + Math.cos(a) * d,
            0.95,
            6.2 + Math.sin(a) * d,
            toon([C.green3, C.dusk1, C.brass3, C.green4, C.grey6][n % 5]!),
            {
              cast: false,
            },
          );
        }
        k.collide(x, 6.2, 2, 1.4);
      }
      // a rack with three bicycles in it
      for (let n = 0; n < 3; n++) k.prop("bicycle", 17.4 + n * 1.5, 0, 6, Math.PI / 2 + 0.12);
      k.box(5.4, 0.1, 0.1, 18.9, 0.55, 6.9, iron);
      for (const x of [16.3, 21.5]) k.box(0.1, 0.6, 0.1, x, 0, 6.9, iron);
      k.collide(18.9, 6.1, 5, 1.8);
      // the gutter past the strip, its gratings, and water standing in it
      lay(k, -110, 110, 11.6, 12.2, flat(G.slabs()), { tile: 12, lift: 0.04 });
      for (let x = -52; x <= 52; x += 9.75) {
        lay(k, x - 0.8, x + 0.8, 11.65, 12.15, toon(C.ink1), { lift: 0.06 });
        for (let n = 0; n < 6; n++)
          lay(k, x - 0.7 + n * 0.26, x - 0.6 + n * 0.26, 11.65, 12.15, toon(C.grey2), { lift: 0.07 });
      }
      for (const [x, w] of A.PUDDLES)
        lay(k, x - w / 2, x + w / 2, 13.4 - w * 0.13, 13.4 + w * 0.13, P.unlit(G.puddle(w % 3), 0.95), { lift: 0.07 });
    }
  }

  // ======================================================================
  // April 2006
  // ======================================================================
  if (!advent) {
    const r = rng(58);
    // the garden's wall, open on the axis of the column and at both corners
    const block = flat(F.blockWall());
    const wall = (xa: number, za: number, xb: number, zb: number) => {
      const len = Math.hypot(xb - xa, zb - za);
      const yaw = Math.atan2(-(zb - za), xb - xa);
      const [x, z] = [(xa + xb) / 2, (za + zb) / 2];
      const y = Math.min(ground(xa, za), ground(xb, zb)) - 0.05;
      k.box(len, 1.25, 0.8, x, y, z, block, { rot: [0, yaw, 0], worldUV: [8, 1.25] });
      k.box(len + 0.2, 0.2, 1.05, x, y + 1.25, z, stoneDk, { rot: [0, yaw, 0] });
      const n = Math.ceil(len / 0.9);
      for (let i = 0; i <= n; i++) k.collide(xa + ((xb - xa) * i) / n, za + ((zb - za) * i) / n, 1, 1);
    };
    wall(-24, MID.south, -11, MID.south);
    wall(-5, MID.south, 21, MID.south);
    wall(-24, MID.south, MID.x0, -12.5);
    wall(MID.x0, -12.5, MID.x0, -19);
    wall(21, MID.south, MID.x1, -12.5);
    wall(MID.x1, -12.5, MID.x1, -19);
    // grass with its kerb, and the beds put out for spring along the way in
    const grass = flat(lawnTexture());
    for (const [x0, x1, z0, z1, bed] of [
      [-23, -12.4, -17, -10.6, 1],
      [-3.6, 11, -14.6, -10.6, 1],
      [-26.6, -19.5, -32, -20.5, 0],
      [8, 25, -33, -23.6, 0],
    ] as const) {
      lay(k, x0, x1, z0, z1, grass, { tile: 8, lift: 0.08 });
      const y = ground((x0 + x1) / 2, (z0 + z1) / 2);
      for (const z of [z0, z1]) k.box(x1 - x0 + 0.3, 0.3, 0.25, (x0 + x1) / 2, y - 0.1, z, stoneDk);
      for (const x of [x0, x1]) k.box(0.25, 0.3, z1 - z0, x, y - 0.1, (z0 + z1) / 2, stoneDk);
      if (!bed) continue;
      k.collide((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0);
      const inner = x0 < -8 ? x1 : x0;
      const away = x0 < -8 ? -1 : 1;
      for (let i = 0; i < 210; i++) {
        const px = inner + away * (0.4 + r() * r() * (x1 - x0 - 1));
        const pz = z0 + 0.5 + r() * (z1 - z0 - 1);
        const hue = i % 7 < 3 ? C.red4 : i % 7 < 5 ? C.brass3 : C.dusk1;
        const py = ground(px, pz) + 0.05;
        k.box(0.07, 0.42, 0.07, px, py, pz, toon(C.green4), { cast: false });
        k.box(0.24, 0.26, 0.24, px, py + 0.4, pz, toon(hue), { cast: false });
      }
    }
    // the yellow-flowering bush at the west end, others gone wild behind it
    for (const [x, z, s] of [
      [-23.4, -25, 2.6],
      [22, -29, 2.2],
      [12, -31, 1.7],
    ] as const) {
      X.shrub(k, x, ground(x, z), z, s, Math.round(s * 30));
      k.collide(x, z, s * 1.5, s * 1.4);
    }
    for (let i = 0; i < 80; i++) {
      const a = i * 2.4;
      k.sphere(
        0.17,
        -23.4 + Math.cos(a) * (0.9 + (i % 5) * 0.36),
        2.4 + (i % 6) * 0.4,
        -24.2 + Math.sin(a) * 1.7,
        toon(C.brass3),
        { cast: false },
      );
    }
    // white benches along the ways
    for (const [x, z] of [
      [-17.4, -19.6],
      [-17.4, -32],
      [2.6, -32],
      [4.4, -18.6],
    ] as const)
      at(x, z, 1.15, () => P.parkBench(k, C.grey6, C.grey3, 3.2));
    person("oldman", 3.2, -31.8, 0.2, { pose: "sit", y: -0.2, head: -0.3 });
    person("youth", -10.6, -19.4, 0.3, { pose: "sit", y: -0.3, head: 0.5 });
    person("townwoman", -9.0, -19.3, -0.2, { pose: "sit", y: -0.3, head: -0.4 });
    person("townman", 11.6, -20.2, 2.4);
    person("florist", 12.8, -19.4, -2.2);

    // cars: nose to the mosque in a row with a gap to walk through, and along both halls
    for (const [x, paint, hatch] of [
      [-27.8, C.grey5, false],
      [-23.4, C.red4, true],
      [-19, C.wood6, false],
      [-14.6, C.blue1, false],
      [-1.4, C.red3, true],
      [3, C.grey5, false],
      [7.4, C.blue2, true],
      [11.8, C.green3, false],
      [16.2, C.ink5, true],
    ] as const)
      park(x, ROW + Math.sin(x * 3) * 0.25, Math.PI / 2, paint, { hatch });
    const town = (z: number) => 45.5 + ((z + 34) / 37) * 3.5 - 7.4;
    for (const [z, paint, hatch] of [
      [-7.5, C.grey6, true],
      [-15.5, C.green3, false],
      [-30, C.blue3, true],
    ] as const)
      park(town(z), z, Math.PI / 2 - 0.09, paint, { hatch });
    const county = (z: number) => -46 + ((-18 - z) / 42) * 5.5 + 8.6;
    for (const [z, paint, hatch] of [
      [-42, C.ink5, false],
      [-50.5, C.brass1, true],
    ] as const)
      park(county(z), z, Math.PI / 2 - 0.13, paint, { hatch });

    // buckets of tulips and daffodils on a trestle, more on the ground
    at(-18, -3.6, 1.65, () => {
      const f = rng(16);
      k.box(2.3, 0.08, 0.8, 0, 0.86, 0, toon(C.wood5));
      for (const x of [-1, 1]) k.box(0.1, 0.86, 0.7, x, 0, 0, toon(C.wood3));
      // the bunches stand apart from their buckets, on the table and on the ground
      const bunches = { table: new Kit(), left: new Kit(), right: new Kit() };
      for (const q of Object.values(bunches)) q.push(-18, 0, -3.6, 0, 1.65);
      const bucket = (x: number, y: number, z: number, hue: string) => {
        const q = y ? bunches.table : x < 0 ? bunches.left : bunches.right;
        k.cyl(0.17, 0.13, 0.34, x, y, z, toon(C.blue3), 9);
        for (let i = 0; i < 11; i++) {
          const [dx, dz] = [(f() - 0.5) * 0.36, (f() - 0.5) * 0.36];
          q.box(0.03, 0.28, 0.03, x + dx, y + 0.3, z + dz, toon(C.green4), { cast: false });
          q.box(0.08, 0.11, 0.08, x + dx, y + 0.5 + f() * 0.12, z + dz, toon(hue));
        }
      };
      for (const [i, hue] of [C.red4, C.brass3, C.grey6, C.dusk1, C.red5].entries())
        bucket(-0.92 + i * 0.46, 0.94, 0.05, hue);
      for (const [x, z, hue] of [
        [-1.5, 0.3, C.brass3],
        [-1.75, -0.3, C.red4],
        [1.45, 0.4, C.red5],
        [1.8, -0.1, C.grey6],
        [-0.5, 0.75, C.brass3],
        [0.2, 0.8, C.dusk1],
      ] as const)
        bucket(x, 0, z, hue);
      airy.push(
        A.nodding([bunches.table.build()], 1.28 * 1.65, 0.34, 1),
        A.nodding([bunches.left.build(), bunches.right.build()], 0.34 * 1.65, 0.3, 2),
      );
      k.collide(0, 0.1, 3.4, 1.1);
    });

    // the newspaper kiosk, dark red with a peaked roof, its shutter up
    at(27.5, -13.4, 1.7, () => {
      const wood = toon(C.red2);
      const trim = toon(C.wood4);
      k.box(2.2, 2.4, 0.12, 0, 0, -0.8, wood);
      for (const s of [-1, 1]) {
        k.box(0.12, 2.4, 1.6, s * 1.05, 0, 0, wood);
        k.box(0.03, 1.1, 1.0, s * 1.12, 0.9, 0, toon(C.grey5));
        for (let i = 0; i < 3; i++)
          k.box(
            0.03,
            0.34,
            0.28,
            s * 1.14,
            1.0 + (i % 2) * 0.42,
            -0.3 + i * 0.3,
            toon([C.red4, C.blue3, C.brass3][i]!),
          );
        k.box(0.1, 2.4, 0.1, s * 1.05, 0, 0.8, trim);
      }
      k.box(2.2, 0.95, 0.3, 0, 0, 0.7, wood);
      k.box(2.3, 0.07, 0.5, 0, 0.95, 0.75, trim);
      for (let i = 0; i < 9; i++) {
        const px = -0.9 + (i % 9) * 0.22;
        k.box(0.18, 0.25, 0.03, px, 1.75 + (i % 2) * 0.1, -0.7, toon([C.red4, C.grey6, C.blue3, C.brass3][i % 4]!));
        k.box(0.18, 0.04, 0.26, px, 1.02, 0.78, toon(i % 2 ? C.grey6 : C.grey5));
        k.box(0.18, 0.3, 0.03, px, 0.5, 0.87, toon(i % 2 ? C.grey6 : C.grey5));
        k.box(0.14, 0.05, 0.02, px, 0.7, 0.89, toon(i % 3 ? C.ink3 : C.red4));
      }
      k.box(2.5, 0.1, 2.0, 0, 2.4, 0, trim);
      k.cyl(0.1, 1.6, 0.9, 0, 2.5, 0, toon(C.ink4), 4, { rot: [0, Math.PI / 4, 0] });
      k.cyl(0.02, 0.08, 0.4, 0, 3.4, 0, toon(C.brass1), 6);
      k.collide(0, 0, 2.4, 2);
    });
    extra(k, {
      who: "oldman",
      x: 27.5,
      z: -13.3,
      yaw: 0,
      y: ground(27.5, -13.4),
      pose: "stand",
      bend: { upperArmR: -0.5, foreArmR: -0.9 },
    });
    board("HÍRLAP", C.grey6, C.red2, 27.5, 5.0, -11.5, 0, 2);

    // the taxi rank under the garden wall
    park(5.5, -6.2, 0, C.grey6, { taxi: true });
    park(14.2, -6.2, 0, C.brass2, { taxi: true });
    park(22.6, -6.2, 0, C.grey6, { taxi: true });
    // a whip aerial on each, with the firm's pennant
    for (const x of [5.5, 14.2, 22.6]) {
      k.box(0.05, 1.5, 0.05, x - 2.7, 1.6, -7.2, iron, { cast: false });
      loose.push({ at: v(x - 2.7, 3.1, -7.2), yaw: 0, w: 0.95, h: 0.5, hues: [C.brass3], held: "pole", point: true });
    }
    board("TAXI", C.grey6, C.blue1, 1.2, 4.4, -7.6, 1, 2);
    // no entry, at the corner of the garden; a bin; the stop for the town's buses
    const disc = (x: number, z: number, hue: string) => {
      const y = ground(x, z);
      k.box(0.14, 4.4, 0.14, x, y, z, toon(C.grey4));
      k.cyl(0.62, 0.62, 0.1, x, y + 4.4, z + 0.12, toon(hue), 16, { rot: [Math.PI / 2, 0, 0] });
      k.collide(x, z, 0.4, 0.4);
    };
    disc(-28.8, -10.2, C.red4);
    k.box(0.8, 0.2, 0.1, -28.8, ground(-28.8, -10.2) + 4.35, -10.0, pale);
    disc(36.4, -20.5, C.blue2);
    k.box(0.9, 1.3, 0.12, 36.4, ground(36.4, -20.5) + 1.9, -20.4, pale);
    person("townwoman", 38.2, -20.8, -0.5);
    person("cleaner", 39.8, -19.8, -0.9);
    for (const [x, z] of [
      [-12.6, -8],
      [29.8, -8.6],
      [-37, -20],
    ] as const) {
      k.cyl(0.42, 0.34, 1.5, x, ground(x, z) + 0.2, z, toon(C.green1), 9);
      k.cyl(0.46, 0.46, 0.14, x, ground(x, z) + 1.66, z, toon(C.ink3), 9);
    }

    // the coffee house's terrace under its awning
    for (const [x, z] of [
      [-41.4, -21.6],
      [-41, -25.4],
      [-40.6, -29.2],
      [-38.4, -23.4],
      [-38, -27.6],
    ] as const) {
      const y = ground(x, z);
      k.cyl(0.8, 0.8, 0.1, x, y + 1.35, z, pale, 14);
      k.cyl(0.07, 0.4, 1.35, x, y, z, iron, 7);
      for (const s of [-1, 1]) k.prop("cafeChair", x + s * 1.5, y, z, (-s * Math.PI) / 2);
      k.collide(x, z, 3.4, 1.4);
    }
    extra(k, { who: "coroner", x: -40, z: -21.6, yaw: -1.4, y: ground(-40, -21.6) - 0.1 });
    extra(k, { who: "townwoman", x: -42.8, z: -21.6, yaw: 1.4, y: ground(-42.8, -21.6) - 0.1 });

    // under the House of Arts: clipped trees in their white rings, a bench between them
    for (const [z, seed] of [
      [5, 5],
      [-3.4, 6],
    ] as const)
      standing(-43.2, z, 6, (q) => X.globeTree(q, -43.2, z, seed));
    at(-44, -0.6, 1.2, () => P.parkBench(k, C.wood4, C.ink3, 2.8), Math.PI / 2);
    // the detective's car, left at the kerb
    park(14.6, 1.2, 0, C.blue1, { hatch: false });

    // posts and a chain where the pavement ends, and the street beyond them
    for (let x = -46; x <= 47; x += 4.4) {
      k.cyl(0.16, 0.2, 1.5, x, 0, EDGE, iron, 7);
      k.sphere(0.2, x, 1.55, EDGE, iron);
      k.box(4.4, 0.07, 0.07, x + 2.2, 1.15, EDGE, iron, { cast: false });
    }
    // chain across the street by the Nádor: it is the exit of a one-way system
    for (let x = 14.4; x <= 41; x += 4.4) {
      k.cyl(0.16, 0.2, 1.5, x, 3.4, -56, iron, 7);
      k.box(4.4, 0.07, 0.07, x + 2.2, 4.5, -56, iron, { cast: false });
    }
  }

  // ======================================================================
  // Advent 2014
  // ======================================================================
  if (advent) {
    const r = rng(1224);
    // the tree, as tall as the houses' second storey
    const [tx, tz] = [-23, -17.5];
    const fir = flat(G.leafage("fir"));
    standing(tx, tz, 15, (q) => {
      q.push(tx, ground(tx, tz), tz, 0, 3);
      q.cyl(0.2, 0.26, 0.7, 0, 0, 0, toon(C.wood2), 9);
      for (let i = 0; i < 9; i++) {
        const rad = 1.85 - i * 0.19;
        const y = 0.55 + i * 0.62;
        q.cyl(rad * 0.32, rad, 0.95, 0, y, 0, fir, 14, { worldUV: [4, 4] });
        if (i % 2) q.cyl(rad * 0.42, rad * 0.62, 0.07, 0, y + 0.55, 0, snow, 14);
        for (let j = 0; j < 14; j++) {
          const a = (j / 14) * Math.PI * 2 + i * 0.4;
          const hue = [C.brass3, C.red5, C.skin1, C.neonTealLt][Math.floor(r() * 4)]!;
          q.sphere(0.05, Math.cos(a) * rad * 0.9, y + 0.12, Math.sin(a) * rad * 0.9, glow(hue, 1.8));
        }
      }
      // snow lying on the boughs in cushions, no two alike
      for (let i = 0; i < 46; i++) {
        const tier = i % 8;
        const a = i * 2.4 + r() * 0.5;
        const rad = (1.85 - tier * 0.19) * (0.8 + r() * 0.12);
        const size = 0.1 + r() * 0.1;
        for (const [turn, s] of [
          [0, 1],
          [size / rad, 0.72],
          [-size / rad, 0.6],
        ] as const)
          q.sphere(size * s, Math.cos(a + turn) * rad, 0.55 + tier * 0.62 + 0.2, Math.sin(a + turn) * rad, snow, {
            squash: [1.2, 0.5, 1.2],
          });
      }
      for (let i = 0; i < 3; i++)
        q.box(0.62, 0.11, 0.08, 0, 6.5, 0, glow(C.brass3, 2), { rot: [0, 0, (i * Math.PI) / 3], cast: false });
      q.collide(0, 0, 3.2, 3.2);
      q.pop();
    });
    // a low fence of boards round its foot
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      k.box(0.9, 1.1, 0.12, tx + Math.cos(a) * 6, ground(tx, tz), tz + Math.sin(a) * 6, toon(C.wood4), {
        rot: [0, Math.PI / 2 - a, 0],
      });
    }
    k.collide(tx, tz, 9.6, 9.6);

    // the wreath: fir round a stone table, four candles, all lit
    const [wx, wz] = [-8, -9.5];
    const wicks: THREE.Vector3[] = [];
    at(wx, wz, 1.9, () => {
      k.cyl(0.9, 1.0, 0.45, 0, 0, 0, stoneDk, 14);
      k.add(new THREE.TorusGeometry(1.05, 0.26, 8, 26), 0, 0.68, 0, toon(C.green2), { rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        k.sphere(
          0.08,
          Math.cos(a) * (0.95 + (i % 3) * 0.1),
          0.92 - (i % 3) * 0.05,
          Math.sin(a) * (0.95 + (i % 3) * 0.1),
          toon(i % 4 ? C.green3 : C.red4),
        );
      }
      for (const [i, a] of [0.8, 2.35, 3.9, 5.5].entries()) {
        const [cx, cz] = [Math.cos(a) * 0.62, Math.sin(a) * 0.62];
        k.cyl(0.11, 0.11, 0.7, cx, 0.45, cz, toon(i === 2 ? C.dusk1 : C.dusk0), 9);
        wicks.push(k.here(cx, 1.15, cz));
      }
      k.collide(0, 0, 2.3, 2.3);
    });
    airy.push(A.flames(wicks), A.snowslide(tx, tz));

    /** A wooden stall, its seller standing in it. */
    const stall = (x: number, z: number, seed: number, goods: string[], who: Who | null, turn = 0) => {
      at(
        x,
        z,
        1.7,
        () => {
          const q = rng(seed);
          const wood = toon(C.wood4);
          k.box(3.0, 0.92, 0.5, 0, 0, 0.6, wood);
          for (let i = 0; i < 6; i++) k.box(0.03, 0.88, 0.52, -1.25 + i * 0.5, 0.02, 0.61, toon(C.wood3));
          k.box(3.1, 0.08, 0.7, 0, 0.92, 0.62, toon(C.wood5));
          for (const dx of [-1.5, 1.5]) {
            k.box(0.1, 2.3, 1.8, dx, 0, -0.1, toon(C.wood3));
            k.box(0.12, 2.3, 0.12, dx, 0, 0.8, toon(C.wood2));
          }
          k.box(3.0, 2.3, 0.1, 0, 0, -1, toon(C.wood2));
          for (const y of [1.2, 1.65]) {
            k.box(2.8, 0.06, 0.3, 0, y, -0.8, toon(C.wood5));
            for (let i = 0; i < 12; i++)
              k.box(0.14, 0.16 + q() * 0.18, 0.14, -1.25 + i * 0.22, y + 0.06, -0.8, toon(goods[i % goods.length]!));
          }
          for (const s of [-1, 1]) {
            k.box(3.6, 0.1, 1.35, 0, 2.55, s * 0.55, toon(C.wood3), { rot: [s * 0.5, 0, 0] });
            k.box(3.7, 0.14, 1.3, 0, 2.64, s * 0.55, snow, { rot: [s * 0.5, 0, 0] });
          }
          for (let i = 0; i < 16; i++) {
            const gx = -1.35 + q() * 2.7;
            // the left of the chestnut seller's counter is her pan
            if (who && gx < 0.1) continue;
            k.box(0.14, 0.12 + q() * 0.18, 0.14, gx, 1.0, 0.45 + q() * 0.35, toon(goods[i % goods.length]!));
          }
          for (let i = 0; i < 7; i++) k.sphere(0.07, -1.5 + i * 0.5, 2.28, 0.95, glow(i % 2 ? C.skin1 : C.brass3, 2.2));
          k.collide(0, 0, 3.2, 2.2);
        },
        turn,
      );
      const s = Math.sin(turn);
      const c = Math.cos(turn);
      if (who)
        extra(k, {
          who,
          x: x - s * 0.5,
          z: z - c * 0.5,
          y: ground(x, z),
          yaw: turn,
          pose: "stand",
          bend: { upperArmR: -0.75, foreArmR: -0.85, upperArmL: -0.6, foreArmL: -0.9 },
        });
    };
    const [sx, sz] = [9, -8.5];
    market = {
      stalls: [
        [sx, sz],
        [17.6, -9],
        [26.4, -11],
        [-33.4, -12.4],
        [-37.6, -21],
        [31.6, -20],
      ],
      pan: v(sx - 1.3, ground(sx, sz) + 2.3, sz + 1.05),
      pot: v(sx + 1.75, ground(sx, sz) + 2.6, sz + 1.05),
    };
    stall(sx, sz, 4, [C.green4, C.wood6, C.red3], "townwoman");
    stall(17.6, -9, 5, [C.brass3, C.wood7, C.red2], null);
    stall(26.4, -11, 7, [C.blue3, C.grey6, C.red4], null, -0.35);
    stall(-33.4, -12.4, 3, [C.red4, C.brass2, C.grey6], null, 0.5);
    stall(-37.6, -21, 6, [C.blue3, C.red4, C.brass3], null, 1.0);
    stall(31.6, -20, 8, [C.brass3, C.green4, C.skin0], null, -1.0);
    // roast chestnuts, weighed into a paper bag
    k.box(0.42, 0.62, 0.32, sx + 0.35, ground(sx, sz) + 1.95, sz + 0.55, toon(C.wood7), { rot: [0, 0.3, 0.1] });
    k.cyl(0.8, 0.66, 0.45, sx - 1.3, ground(sx, sz) + 1.7, sz + 1.05, toon(C.ink2), 14);
    k.cyl(0.7, 0.7, 0.06, sx - 1.3, ground(sx, sz) + 2.12, sz + 1.05, glow(C.red5, 1.6), 14);
    for (let i = 0; i < 26; i++) {
      const d = 0.6 * Math.sqrt(i / 26);
      k.sphere(
        0.12,
        sx - 1.3 + Math.cos(i * 2.4) * d,
        ground(sx, sz) + 2.24,
        sz + 1.05 + Math.sin(i * 2.4) * d,
        toon(i % 4 ? C.wood3 : C.wood5),
      );
    }
    // and the wine beside them in its copper, a ladle over the rim
    k.cyl(0.62, 0.52, 0.8, sx + 1.75, ground(sx, sz) + 1.7, sz + 1.05, toon(C.wood6), 14);
    k.cyl(0.66, 0.66, 0.1, sx + 1.75, ground(sx, sz) + 2.46, sz + 1.05, toon(C.brass2), 14);
    k.cyl(0.54, 0.54, 0.03, sx + 1.75, ground(sx, sz) + 2.55, sz + 1.05, toon(C.red1), 12);
    k.box(0.07, 0.9, 0.07, sx + 1.95, ground(sx, sz) + 2.3, sz + 0.95, iron, { rot: [0, 0, -0.45], cast: false });
    // people at the stalls, by the wreath, on their way
    for (const [who, x, z, yaw] of [
      ["townman", -34, -8.6, 2.8],
      ["townwoman", -31.6, -9.2, -2.7],
      ["youth", 18.8, -5.8, -2.7],
      ["florist", 16.4, -5.9, 3.0],
      ["oldman", 27.6, -7.8, 3.0],
      ["pensioner", -13.4, -8.4, 1.6],
      ["coroner", -13.6, -10.4, 1.3],
      ["cleaner", 0.2, -30.6, -2.2],
      ["townman", 1.6, -31.4, -2.6],
      ["juror", 30, -38, 0.4],
    ] as const) {
      person(who, x, z, yaw);
      mouths.push(() => ({ at: v(x, ground(x, z) + 2.75, z), yaw }));
    }
    mouths.push(() => ({ at: v(sx, ground(sx, sz) + 2.65, sz - 0.4), yaw: 0 }));
    mouths.push(() => ({ at: v(-15.8, ground(-15.8, -15.6) + 1.75, -15.6), yaw: -1.9 }));
    // the little boy under the tree, counting the bulbs with a finger
    person("child", -15.8, -15.6, -1.9, { bend: { upperArmR: -2.3 } });

    // the water before the town hall, drained: dark granite, a lip, blown snow
    k.push(38.4, ground(38.4, -19) + 0.03, -19, -1.47);
    k.decal(15, 5, 0, 0.03, 0, toon(C.ink5));
    k.decal(11, 1.6, 1.4, 0.05, 1.0, snow);
    for (const s of [-1, 1]) k.box(15.4, 0.22, 0.5, 0, 0, s * 2.7, stoneDk);
    k.pop();
    // clay pots a yard across, clipped firs in them for the season
    for (const [x, z] of [
      [-19, -34.4],
      [3, -34.4],
      [-35, -28],
      [32.6, -31],
      [30.5, -3],
    ] as const) {
      const y = ground(x, z);
      k.cyl(1.15, 0.85, 1.5, x, y, z, toon(C.wood5), 14);
      k.cyl(1.25, 1.25, 0.2, x, y + 1.4, z, toon(C.wood6), 14);
      k.cyl(0.05, 1.05, 3.4, x, y + 1.6, z, toon(C.green2), 11);
      k.cyl(0.05, 0.5, 1.3, x, y + 3.9, z, snow, 11);
      k.collide(x, z, 2, 2);
    }
    // benches of dark slats, snow on them
    for (const [x, z] of [
      [-16.6, -33.4],
      [9, -33.4],
      [16, -33.4],
      [-20, 3.8],
      [12, 3.8],
    ] as const)
      at(x, z, 1.15, () => {
        P.parkBench(k, C.wood4, C.ink3, 3.4);
        k.box(3.2, 0.06, 0.4, 0, 0.7, 0.04, snow);
      });
    // a long stone kerb to sit on, where the street used to be
    for (const [a, b] of [
      [-46, -13],
      [-3, 47],
    ] as const) {
      k.box(b - a, 0.9, 1.2, (a + b) / 2, 0, EDGE + 0.4, stoneDk);
      k.box(b - a, 0.14, 1.2, (a + b) / 2, 0.9, EDGE + 0.4, snow);
    }
    for (let x = -11.5; x < -3; x += 2.2) k.cyl(0.2, 0.24, 1.7, x, 0, EDGE + 0.4, iron, 7);
    for (let x = 14.4; x <= 41; x += 2.9) k.cyl(0.2, 0.24, 1.7, x, 3.4, -56, iron, 7);

    // bulbs strung from lamp to lamp
    const string = (a: readonly [number, number], b: readonly [number, number]) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.1);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[1] + (b[1] - a[1]) * t;
        const y = ground(...a) * (1 - t) + ground(...b) * t + 9.4 - Math.sin(t * Math.PI) * 2.2;
        k.sphere(0.13, x, y, z, glow(C.brass3, 1.9), { cast: false });
      }
    };
    string([-31, -9], [-31, -33]);
    string([-31, -33], [28.6, -34]);
    string([31.4, -17], [28.6, -34]);
    string([-31, -9], [31.4, -17]);
  }

  // ======================================================================
  // Lamps, trees, and the plate at the corner
  // ======================================================================
  for (const [x, z] of [
    [-31, -9],
    [31.4, -17],
    [-31, -33],
    [28.6, -34],
    [-32, -54],
    [30, -54],
    [-32, 5.6],
    [43, 5.4],
  ] as const) {
    const { solid } = standing(x, z, 7, (q) => {
      q.push(x, ground(x, z), z, 0, 2.1);
      B.lamp(q, 0, 0, 0, advent);
      q.pop();
    });
    if (advent) solid.add(A.bloom([v(x, ground(x, z) + 9, z)], 3.6, 0.22));
  }
  const sway: ((t: number) => void)[] = [];
  for (const [x, z, h, seed] of [
    [-34.6, -36, 13, 3],
    [-33.8, -57.5, 15, 4],
    [-31.8, -70, 16, 5],
    [38.4, -38, 13, 6],
    [37.4, -50, 14, 7],
    [36, -62, 15, 8],
    [35, -76, 15, 9],
    [15.6, -64, 12, 10],
    [-28.6, -84, 16, 11],
  ] as const) {
    const { solid, shade } = standing(x, z, h * 0.75, (q) => X.tree(q, x, z, h, seed, !advent, advent));
    // crown and shadow bend alike
    for (const o of [solid, shade]) sway.push(A.bending(o, ground(x, z), advent ? 0.014 : 0.034, seed));
  }
  // the way home: down the lane into Jókai tér, and on by Ferencesek utcája
  board("JÓKAI TÉR", C.ink2, C.grey6, -44, 5, -9.2, 2, 2);

  // the edges nobody walks over: the chain in front, the mouths of the streets, the north
  k.collide(0, EDGE + 0.2, 110, 0.9);
  k.collide(-49.6, -13, 1.2, 12);
  k.collide(51.4, 8.5, 1.2, 14);
  k.collide(47.6, -39, 1.2, 12);
  k.collide(28, -56, 34, 1);
  k.collide(-34, -56, 18, 1);

  // ======================================================================
  // Behind it all, the Mecsek
  // ======================================================================
  k.panel(G.BACK.w, G.BACK.h, 0, G.BACK.y + G.BACK.h / 2, G.BACK.z, P.unlit(G.panorama(advent), advent ? 1.1 : 1.15));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("car", 14.6, 3.4, 1.2, { reach: 4.4 });
  k.spot("fountain", FOUNTAIN.x, 4.4, FOUNTAIN.z, { reach: 5.6 });
  k.spot("county", -40.6, 4.6, -34, { reach: 4.4 });
  k.spot("townhall", 43.6, 5.4, -25, { reach: 5.4 });
  k.spot("column", COLUMN.x, 4.6, COLUMN.z + 3, { reach: 5 });
  k.spot("statue", STATUE.x, 6.4, STATUE.z, { reach: 5.2 });
  k.spot("mosque", -8, 7.4, -57, { reach: 3.4 });
  k.spot("florist", -18, 0, -5.6, { face: 0.25, reach: 4.6 });
  k.spot("news", 27.5, 3, -11.6, { reach: 3.6 });
  k.spot("taxi", 9.8, 0, -3.2, { face: -0.4, reach: 3.2 });
  k.spot("bench", -17.4, 2.2, -19.4, { reach: 3 });
  k.spot("tree", -19, 4.6, -13.6, { reach: 4.4 });
  k.spot("wreath", -8, 2.8, -9.5, { reach: 4 });
  k.spot("home", -43.5, 2.4, -12, { reach: 4 });
  k.spot("stall", 9, 3, -7.4, { reach: 3.6 });

  // ======================================================================
  // Light
  // ======================================================================
  {
    const aim = v(0, 0, -30);
    // April: the sun out under the last of the cloud, low in the south-west; December: a high cold moon
    const from = (advent ? v(-0.45, 0.72, 0.52) : SUN.clone()).normalize();
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(from, 130),
      target: aim,
      color: advent ? "#7f9fe0" : "#ffd29c",
      intensity: advent ? 0.9 : 3.8,
      distance: 0,
      decay: 0,
      angle: 0.56,
      shadow: true,
      shadowMap: 2048,
      shadowFar: 260,
    });
  }
  const warm = (x: number, y: number, z: number, intensity: number, distance: number, color = "#ffc27a") =>
    k.lights.push({ kind: "point", pos: v(x, ground(x, z) + y, z), color, intensity, distance, decay: 1.5 });
  if (advent) {
    warm(-17, 6, -11, 60, 22);
    warm(12.5, 4.4, -4.6, 60, 20);
    warm(-34, 4.6, -8.6, 44, 17);
    warm(30, 5, -12, 44, 17);
    // floodlights on the mosque's two walls, the town hall and the coffee house
    warm(-22, 3, -60, 110, 32);
    warm(8, 3, -60.5, 130, 34);
    warm(37, 3.4, -14, 110, 30);
    warm(-36.5, 3.4, -30, 90, 26);
  } else {
    // the coffee house, the newspaper kiosk, the shops under the town hall
    warm(-42, 3.6, -24, 40, 16, "#ffb765");
    warm(27.5, 4, -11.4, 22, 9, "#ffb765");
    warm(44, 4, -20, 34, 15, "#ffb765");
  }

  const group = k.build();
  const movers: P.Mover[] = [...airy, A.cloths(loose)];
  const stroll = (
    who: Parameters<typeof P.walker>[0],
    a: [number, number],
    b: [number, number],
    speed: number,
    offset = 0,
  ) => {
    const w = P.walker(who, a, b, { speed, offset, ground: (x, z) => ground(x, z) });
    movers.push(w);
    const { position, rotation } = w.object;
    mouths.push(() => ({ at: position.clone().add(v(0, 2.75, 0)), yaw: rotation.y }));
  };
  /** Cars that come and go along a line, spaced out, never where anyone can walk. */
  const traffic = (
    body: THREE.Object3D,
    a: readonly [number, number],
    b: readonly [number, number],
    speed: number,
    every: number,
    offset: number,
    splashes = false,
  ) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    body.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    movers.push({
      object: body,
      update: (t) => {
        const s = ((t + offset) % every) * speed;
        body.visible = s < len;
        const x = a[0] + ((b[0] - a[0]) * s) / len;
        const z = a[1] + ((b[1] - a[1]) * s) / len;
        const was = body.position.x;
        body.position.set(x, ground(x, z), z);
        // through the standing water in front
        if (splashes && body.visible && Math.abs(x - was) < 3)
          for (const [p] of A.PUDDLES) if (was < p !== x < p) A.splash(v(p, 0, z), Math.sign(x - was));
      },
    });
  };
  const auto = (paint: string, opts: Parameters<typeof X.motor>[2] = {}) => {
    const q = new Kit();
    X.motor(q, paint, { ...opts, snow: advent });
    return q.build();
  };
  if (!advent) {
    stroll("townman", [-35, -46], [-35, -8], 2.3);
    stroll("youth", [-40, 5.6], [40, 5.6], 2.7, 6);
    stroll("townwoman", [31.5, -46], [31.5, -9], 2.1, 11);
    stroll("juror", [-2, -46], [-30, -46], 1.9, 3);
    stroll("cleaner", [36, -4.4], [-34, -1], 2.2, 20);
    // the street in front, both ways
    traffic(auto(C.grey4, { hatch: true }), [100, 15.4], [-100, 15.4], 15, 19, 4, true);
    traffic(auto(C.red3), [100, 15.4], [-100, 15.4], 13, 26, 17, true);
    traffic(auto(C.green4, { hatch: true }), [-100, 21], [100, 21], 14, 23, 9);
    // Hunyadi utca, going up past the Nádor and coming down
    traffic(auto(C.brass2, { taxi: true }), [24, -60], [27, -150], 9, 21, 2);
    traffic(auto(C.blue2, { hatch: true }), [31, -150], [30, -60], 9, 27, 12);
    const q = new Kit();
    X.bus(q);
    traffic(q.build(), [31, -152], [30.5, -70], 7, 48, 20);
    traffic(auto(C.grey5), [-25, -150], [-27.5, -62], 8, 31, 8);
    movers.push(A.petals(), A.pigeons(), A.wetLeaves(), A.newspaper(), A.clouds(SKY));
  } else {
    stroll("oldman", [-37, -6], [-12, -3], 1.7);
    stroll("townwoman", [-1.5, 2.4], [28, 1.6], 2, 7);
    stroll("townman", [32, -44], [33.5, -25], 1.8, 3);
    stroll("youth", [-32.4, -48], [-32.4, -26], 2.2, 15);
    movers.push(A.snow(market!.stalls));
    stroll("cleaner", [0, -47.4], [26, -48.6], 1.9, 9);
  }
  // the sky over the roofs to the east, there only while he looks up at the clock
  const above = new THREE.Mesh(new THREE.PlaneGeometry(150, 88), P.unlit(G.overhead(advent), advent ? 1.1 : 1.15));
  above.position.copy(LOOK_UP.target).sub(LOOK_UP.pos).setLength(190).add(LOOK_UP.pos);
  above.lookAt(LOOK_UP.pos);
  above.visible = false;
  group.add(above);
  // people a street away
  {
    const q = new Kit();
    const coats = [C.ink4, C.wood4, C.blue1, C.red2, C.grey2, C.green2];
    const r = rng(33);
    for (let i = 0; i < 26; i++) {
      const east = i % 3 !== 0;
      const z = -62 - r() * 80;
      const x = east ? (r() < 0.5 ? 20 + r() * 2 : 36 - r() * 2) : -29 + r() * 7;
      X.faraway(q, x, z, coats[i % 6]!);
    }
    for (let i = 0; i < 7; i++) X.faraway(q, 50 + r() * 40, -39 + r() * 3, coats[i % 6]!);
    group.add(q.build());
  }
  group.add(...movers.map((m) => m.object), ...tall.flatMap((o) => [o.solid, o.shade]));

  // The south side of the square, behind the camera: roofs with streets between
  // them that let the sun in on the flower seller, the taxis and the fountain.
  // Further up the square it is out in the open.
  if (!advent)
    group.add(
      P.unseen((u) => {
        const m = toon(C.ink1);
        const Z = 40;
        const block = (a: number, b: number, h: number, gable = 0) => {
          u.box(b - a, h, 4, (a + b) / 2, 0, Z, m);
          if (gable) u.cyl(0.2, (b - a) * 0.7, gable, (a + b) / 2, h, Z, m, 4, { rot: [0, Math.PI / 4, 0] });
        };
        block(-140, -58, 27);
        block(-44, -27, 29, 5);
        block(-16, 4, 26, 6);
        block(18, 140, 27);
      }),
    );

  const breathing = advent ? A.breaths(mouths) : null;

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 5.4, z: 3, yaw: Math.PI },
      car: { x: 5.4, z: 3, yaw: Math.PI },
      home: { x: 4.6, z: 3, yaw: Math.PI },
    },
    heightAt: (x, z) => ground(x, z),
    // lower than the other squares, so that the dome is whole from where he sets out
    camera: { ...OUTDOORS, pitch: 12, fov: 50 },
    cameraBounds: { minX: -32, maxX: 32, minZ: -67, maxZ: -4 },
    views: {
      arrival: { pos: v(-9, 14.5, 41), target: v(2, 18.5, -40), fov: 50 },
      // from his side of the square up to the town hall's tower
      clock: LOOK_UP,
    },
    ambience: advent ? "pecs_advent" : "pecs_centre",
    fill: advent
      ? { sky: "#4a5a98", ground: "#453868", intensity: 2.6 }
      : { sky: "#8c96c0", ground: "#5a4658", intensity: 2.7 },
    dust: [],
    ...A.weather(market),
    animate: (t) => {
      for (const m of movers) m.update(t);
      for (const bend of sway) bend(t);
      breathing?.(t);
      above.visible = rig.view?.fov === LOOK_UP.fov;
      const eye = rig.camera.position;
      for (const o of tall) {
        const near = !rig.view && Math.hypot(eye.x - o.x, eye.z - o.z) < o.reach;
        o.solid.visible = !near;
        o.shade.visible = near;
      }
    },
  };
};
