/**
 * Széchenyi tér, Pécs, seen from its foot and looking north up the slope. From
 * the front: the way to Jókai tér at the left past the House of Arts, the
 * Zsolnay fountain in its round bed at the right; the county hall and the town
 * hall facing one another; the walled garden with the Trinity column and
 * Hunyadi; the wide stair to the car park; the mosque of pasha Qasim standing
 * corner-on above it, and the Nádor beyond the mouth of Király utca. The order
 * and the bearings are the street map's, the distances about a third of it.
 * See docs/reference/pecs.md, "Reference pass: the squares".
 *
 * Two states. The default is April 2006, before the square was rebuilt: garden,
 * roadway, parked cars. "advent" is December 2014: paved from wall to wall,
 * snow, the tree and the wreath.
 */
import { OUTDOORS } from "./outdoors";
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import * as B from "./pecs-centre-buildings";
import * as P from "./pecs-centre-parts";
import * as T from "./pecs-centre-textures";
import { shell } from "./shell";

const FRONT = 3;
const WHITE = "#ffffff";
/** Toward the April sun. */
const SUN = new THREE.Vector3(-0.5, 0.54, 0.7);
/** The upper level, where the cars stand and the mosque's terrace begins. */
const UP = T.RISE.h;
const COLUMN = { x: 0.5, z: -8.2 };
const STATUE = { x: 4.9, z: -6.6 };
const FOUNTAIN = { x: 11.4, z: 0.55 };

/** The ground in one sheet with the slope in it, its texture laid from above. */
function sheet(lift: number) {
  const { x0, x1, z0, z1 } = T.GROUND;
  const rows = [z1, T.RISE.foot, T.RISE.head, z0];
  const pos: number[] = [];
  const uv: number[] = [];
  const at = (x: number, z: number) => {
    pos.push(x, T.climb(z) + lift, z);
    uv.push((x - x0) / (x1 - x0), (z1 - z) / (z1 - z0));
  };
  for (let i = 0; i < rows.length - 1; i++) {
    const [a, b] = [rows[i]!, rows[i + 1]!];
    for (const [x, z] of [
      [x0, a],
      [x1, a],
      [x1, b],
      [x0, a],
      [x1, b],
      [x0, b],
    ] as const)
      at(x, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  return g;
}

export const buildPecsCentre: SetBuilder = (variant) => {
  const advent = variant.includes("advent");
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const snow = toon(C.grey6);
  const iron = toon(C.ink3);
  const stone = toon(C.grey5);
  const stoneDk = toon(C.grey3);
  const tiles = flat(T.tilesTexture(advent));
  const slates = flat(T.slateTexture(advent));

  /** Lettering facing the camera, `s` times its size, on two thin legs if `y0` is given. */
  const board = (
    b: { map: THREE.Texture; w: number; h: number },
    s: number,
    x: number,
    y: number,
    z: number,
    y0?: number,
  ) => {
    const [w, h] = [b.w * s, b.h * s];
    k.panel(w, h, x, y, z, P.unlit(b.map, advent ? 0.72 : 1), { rot: [-0.55, 0, 0] });
    k.box(w + 0.14, h + 0.14, 0.06, x, y - h / 2 - 0.07, z - 0.08, iron, { rot: [-0.55, 0, 0] });
    if (y0 !== undefined)
      for (const dx of [-w / 2 + 0.3, w / 2 - 0.3]) k.box(0.09, y - y0, 0.09, x + dx, y0, z - 0.14, iron);
  };
  /** A parked car with a footprint that follows its turn. */
  const park = (x: number, z: number, yaw: number, paint: string, opts: Parameters<typeof P.car>[2] = {}, y = 0) => {
    k.push(x, y, z, yaw);
    P.car(k, paint, opts);
    const at = [-1.3, 0, 1.3].map((d) => k.here(d, 0, 0));
    k.pop();
    for (const p of at) k.collide(p.x, p.z, 1.75, 1.75);
  };

  // ======================================================================
  // Ground, and the edges nobody walks over
  // ======================================================================
  floor(-24, 24, -38, FRONT, toon(C.ink4), 4);
  frontRail(-24, 24, FRONT);
  k.add(sheet(0.006), 0, 0, 0, flat(advent ? T.snowSquareTexture() : T.wetSquareTexture()), { cast: false });
  // the standing water keeps its own light
  if (!advent) k.add(sheet(0.02), 0, 0, 0, P.unlit(T.mirrorTexture(), 0.95), { cast: false });
  k.collide(-17.2, 0.5, 0.8, 6);
  k.collide(-17.2, -6.6, 6, 3.4);
  k.collide(-13.4, -15.6, 1.6, 5);
  k.collide(0, -17.85, 30, 0.8);
  k.collide(15.8, 0.4, 0.8, 7);
  k.collide(18.6, -2.7, 5, 1.2);
  k.collide(15.2, -13.6, 0.8, 5);

  // ======================================================================
  // Round the square: west side, then east, then what closes the north
  // ======================================================================
  // the House of Arts, on the corner of Jókai tér
  B.house(
    k,
    { x: -14.5, z: -1.95, yaw: 0, w: 9.8, h: 4.6, depth: 3, rise: 1.3, hip: 1.5 },
    C.skin0,
    T.artsTexture(advent, 9.8),
    tiles,
    advent,
    undefined,
    T.artsTexture(advent, 3),
  );
  k.collide(-14.5, -3.5, 9.8, 3.1);
  B.countyHall(k, advent, (x, y, z) => {
    const p = k.here(x, y, z);
    const b = T.lettering("KÁVÉHÁZ", C.grey6, C.wood2, 2);
    k.pop();
    board(b, 0.75, p.x, p.y, p.z);
    k.push(T.COUNTY.x, 0, T.COUNTY.z, T.COUNTY.yaw);
  });
  // the long front of the Cistercians' school
  B.house(
    k,
    { x: -13.6, z: -21.6, yaw: 1.05, w: 10, h: 6.4, y: UP, depth: 5, rise: 2 },
    C.grey5,
    T.houseTexture(C.grey5, advent, 12),
    advent ? tiles : toon(WHITE, { map: T.darkTilesTexture() }),
    advent,
  );
  B.townHall(k, advent);
  B.house(
    k,
    { x: 13.7, z: -16.1, yaw: -1.0, w: 4.4, h: 5.2, y: UP, depth: 4, rise: 1.4 },
    C.dusk1,
    T.pinkHouseTexture(advent),
    tiles,
    advent,
  );
  B.nador(k, 10.9, -21.7, -0.8, advent);
  B.house(
    k,
    { x: 19.6, z: -18.2, yaw: -0.5, w: 8, h: 5, y: UP },
    C.skin0,
    T.houseTexture(C.skin0, advent, 17),
    tiles,
    advent,
  );
  B.house(
    k,
    { x: 6.2, z: -31.6, yaw: -0.35, w: 9, h: 5.4, y: UP },
    C.grey6,
    T.houseTexture(C.grey6, advent, 16),
    tiles,
    advent,
  );
  B.house(
    k,
    { x: -14.4, z: -31.4, yaw: 0.5, w: 9, h: 5, y: UP },
    C.skin0,
    T.houseTexture(C.skin0, advent, 15),
    tiles,
    advent,
  );
  // the grey corner house at the foot of the town hall, where Perczel utca goes off
  {
    const grey = flat(T.houseTexture(C.grey4, advent, 21));
    k.cyl(2.6, 2.6, 4.4, 19.4, 0, 1.0, toon(C.grey4), 18);
    for (const [y, h] of [
      [0.5, 1.5],
      [2.6, 1.2],
    ] as const)
      for (let i = 0; i < 7; i++) {
        const a = -2.0 + i * 0.42;
        k.box(
          0.5,
          h,
          0.1,
          19.4 + Math.sin(a) * 2.58,
          y,
          1.0 + Math.cos(a) * 2.58,
          toon(advent && i % 3 ? C.brass2 : C.ink3),
          {
            rot: [0, a, 0],
          },
        );
      }
    k.panel(4, 4.4, 22, 2.2, 1.6, grey);
    k.cyl(2.8, 2.8, 0.2, 19.4, 4.3, 1.0, stone, 18);
    k.cyl(1.9, 2.6, 1.1, 19.4, 4.5, 1.0, slates, 18, { worldUV: [2, 2] });
  }

  // ======================================================================
  // The Zsolnay fountain, on the forecourt of the Irgalmasok's church
  // ======================================================================
  P.oxFountain(k, FOUNTAIN.x, FOUNTAIN.z, advent);
  k.collide(FOUNTAIN.x, FOUNTAIN.z, 3.9, 3.9);
  // the wall that keeps the forecourt from the street running down past it
  k.box(0.4, 0.55, 1.6, 8.9, 0, 2.2, stone);
  k.box(0.5, 0.1, 1.7, 8.9, 0.55, 2.2, advent ? snow : stoneDk);
  k.collide(8.9, 2.2, 0.5, 1.7);

  // ======================================================================
  // Column, statue, stair, terrace, mosque
  // ======================================================================
  B.trinity(k, COLUMN.x, COLUMN.z, advent);
  B.hunyadi(k, STATUE.x, STATUE.z, advent);
  {
    const n = 7;
    const run = (T.RISE.foot - T.RISE.head) / n;
    for (let i = 0; i < n; i++) {
      const top = ((i + 1) / n) * UP;
      const z = T.RISE.foot - i * run;
      k.box(9.8, top, run, 0, 0, z - run / 2, i % 2 ? toon(C.grey4) : stone);
      // a worn, lighter edge to every tread; snow lies at the back of it
      k.box(9.8, 0.025, 0.09, 0, top, z - 0.05, toon(C.grey6), { cast: false });
      if (advent) k.box(9.7, 0.03, 0.2, 0, top, z - run + 0.14, snow, { cast: false });
    }
    // retaining walls either side with the regiments' reliefs in bronze
    for (const s of [-1, 1]) {
      const x = s * 5.95;
      k.box(2.1, 1.45, 1.5, x, 0, -12.75, stone);
      k.box(2.3, 0.14, 1.7, x, 1.45, -12.75, advent ? snow : toon(C.grey6));
      k.box(1.5, 0.75, 0.08, x, 0.42, -11.98, toon(C.green1));
      for (let i = 0; i < 5; i++)
        k.box(0.13, 0.4 + (i % 2) * 0.1, 0.05, x - 0.5 + i * 0.25, 0.5, -11.92, toon(C.green3), { cast: false });
      k.collide(x, -12.6, 2.3, 1.9);
      if (!advent) B.bush(k, x, 0, -11.35, 0.55, [C.green2, C.green3], 6);
    }
  }
  {
    const Y = B.MOSQUE.y;
    k.box(17, Y, 18, -1.2, 0, -26.6, toon(C.grey3));
    // the terrace wall of pale slabs, and the railing with its scrolls
    k.box(17.1, Y - UP, 0.3, -1.2, UP, -17.55, stone);
    k.box(17.2, 0.1, 0.5, -1.2, Y, -17.6, advent ? snow : toon(C.grey6));
    for (let x = -9.6; x <= 7.2; x += 0.24) {
      k.box(0.05, 0.62, 0.05, x, Y + 0.1, -17.7, iron, { cast: false });
      if (Math.round(x / 0.24) % 3 === 0) k.sphere(0.09, x, Y + 0.36, -17.7, iron, { cast: false });
    }
    k.box(17, 0.06, 0.06, -1.2, Y + 0.72, -17.7, iron);
    B.mosque(k, advent);
    // three dark cypresses under the south-west wall, a clipped yew at the other end
    for (const [x, z, h] of [
      [-6.6, -20.4, 4.2],
      [-7.5, -21.0, 3.4],
      [-5.9, -21.3, 3.8],
    ] as const) {
      k.push(x, Y, z);
      P.cypress(k, h, advent);
      k.pop();
    }
    B.bush(k, 5.4, Y, -20.6, 1.3, advent ? [C.green1, C.green2, C.green1] : [C.green2, C.green3, C.green2], 9);
    if (!advent) {
      // the shrubs that had run wild along the terrace
      for (const [x, z, r, hue] of [
        [-4.4, -18.4, 0.6, C.green3],
        [-8.6, -18.6, 0.8, C.green2],
        [2.4, -18.4, 0.55, C.green4],
        [3.8, -18.8, 0.7, C.green3],
      ] as const)
        B.bush(k, x, Y, z, r, [hue, C.green2, hue]);
      for (let i = 0; i < 16; i++)
        k.sphere(
          0.09,
          2.0 + ((i * 53) % 23) / 9,
          Y + 0.5 + ((i * 31) % 7) / 12,
          -18.0,
          toon(i % 2 ? C.dusk1 : C.red5),
          { cast: false },
        );
    } else {
      // since 2010: the pylon with the eternal flame, a slab of names to each side
      k.box(0.7, 1.3, 0.6, -2.0, UP, -17.1, stone);
      k.cyl(0.26, 0.16, 0.3, -2.0, UP + 1.3, -17.1, toon(C.grey6), 9);
      k.cyl(0.02, 0.1, 0.26, -2.0, UP + 1.6, -17.1, glow(C.brass3, 2.4), 6);
      for (const x of [-4.4, 0.6]) {
        k.box(2.2, 0.7, 0.5, x, UP, -17.15, stone);
        k.box(1.7, 0.44, 0.06, x, UP + 0.14, -16.87, toon(C.ink4));
        k.box(2.2, 0.06, 0.5, x, UP + 0.7, -17.15, snow);
      }
    }
  }

  // ======================================================================
  // April 2006
  // ======================================================================
  if (!advent) {
    const r = rng(58);
    /** The garden's low wall of rough white blocks under a dark coping. */
    const run = (xa: number, za: number, xb: number, zb: number) => {
      const len = Math.hypot(xb - xa, zb - za);
      const n = Math.max(1, Math.round(len / 0.55));
      const yaw = Math.atan2(-(zb - za), xb - xa);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        for (const [y, h] of [
          [0, 0.3],
          [0.31, 0.27],
        ] as const) {
          const tone = r() < 0.5 ? C.grey5 : r() < 0.5 ? C.grey6 : C.grey4;
          k.box(len / n - 0.05, h, 0.42 - r() * 0.05, xa + (xb - xa) * t, y, za + (zb - za) * t, toon(tone), {
            rot: [0, yaw, 0],
          });
        }
      }
      k.box(len + 0.1, 0.1, 0.54, (xa + xb) / 2, 0.58, (za + zb) / 2, stoneDk, { rot: [0, yaw, 0] });
      for (let i = 0; i <= n; i++) k.collide(xa + ((xb - xa) * i) / n, za + ((zb - za) * i) / n, 0.5, 0.5);
    };
    run(-5.4, -4.3, -1.15, -4.1);
    run(1.15, -4.1, 5.4, -4.3);
    for (const s of [-1, 1]) {
      run(s * 5.4, -4.3, s * 6.5, -5.5);
      run(s * 6.5, -5.5, s * 6.5, -7.8);
    }
    // grass, kerbed, and on it the beds put out for spring: tulips, pansies
    for (const [x, z, w, d, bed] of [
      [-3.7, -5.4, 4.4, 1.5, 1],
      [3.35, -5.0, 3.6, 0.9, 1],
      [-5.3, -8.1, 1.6, 2.0, 0],
      [5.4, -9.6, 1.7, 1.2, 0],
    ] as const) {
      k.decal(w, d, x, 0.03, z, flat(T.lawnTexture()), { worldUV: [8, 4] });
      for (const s of [-1, 1]) {
        k.box(w + 0.16, 0.1, 0.1, x, 0, z + (s * d) / 2, stoneDk);
        k.box(0.1, 0.1, d, x + (s * w) / 2, 0, z, stoneDk);
      }
      if (!bed) continue;
      const inner = x < 0 ? x + w / 2 : x - w / 2;
      for (let i = 0; i < 90; i++) {
        // thickest beside the path up to the column
        const px = inner - Math.sign(x) * -1 * (0.2 + r() * r() * (w - 0.5));
        const pz = z - d / 2 + 0.2 + r() * (d - 0.4);
        const hue = i % 7 < 3 ? C.red4 : i % 7 < 5 ? C.brass3 : C.dusk1;
        k.box(0.04, 0.2, 0.04, px, 0, pz, toon(C.green4), { cast: false });
        k.box(0.13, 0.13, 0.13, px, 0.18, pz, toon(hue), { cast: false });
      }
    }
    // the yellow-flowering bush at the west end, the dark fir behind it
    B.bush(k, -5.6, 0, -8.4, 0.95, [C.green3, C.green4, C.green3], 8);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      k.sphere(
        0.09,
        -5.6 + Math.cos(a) * (0.4 + (i % 5) * 0.13),
        0.8 + (i % 4) * 0.17,
        -8.1 + Math.sin(a) * 0.6,
        toon(C.brass3),
        { cast: false },
      );
    }
    k.collide(-5.6, -8.4, 1.5, 1.4);
    // white slatted benches with their backs curled over
    for (const [x, z] of [
      [-3.0, -7.35],
      [-3.0, -9.9],
      [3.6, -10.1],
    ] as const) {
      k.push(x, 0, z);
      P.parkBench(k, C.grey6, C.grey3);
      k.pop();
    }
    // somebody waiting on the bench, two of the school's on the column's steps
    extra(k, { who: "oldman", x: -2.6, z: -9.95, yaw: 0.2, y: -0.35, head: -0.3 });
    extra(k, { who: "youth", x: COLUMN.x - 1.5, z: COLUMN.z + 1.45, yaw: 0.2, y: -0.5, head: 0.5 });

    // the row of cars that stood along the mosque's foot, with a gap to walk through
    for (const [x, paint, hatch] of [
      [-6.65, C.red4, true],
      [-4.35, C.wood6, false],
      [-2.05, C.blue1, false],
      [2.55, C.red3, true],
      [4.85, C.grey5, false],
      [7.15, C.blue2, true],
    ] as const)
      park(x, -15.6 + (x % 1) * 0.2, Math.PI / 2, paint, { hatch }, UP);
    // and along both halls
    k.push(T.TOWN.x, 0, T.TOWN.z, T.TOWN.yaw);
    const byTown = [k.here(3.0, 0, 3.0), k.here(-1.6, 0, 3.0)];
    k.pop();
    park(byTown[0]!.x, byTown[0]!.z, T.TOWN.yaw, C.grey6, { hatch: true });
    park(byTown[1]!.x, byTown[1]!.z, T.TOWN.yaw + Math.PI, C.green3);
    k.push(T.COUNTY.x, 0, T.COUNTY.z, T.COUNTY.yaw);
    const byCounty = k.here(2.7, 0, 2.9);
    k.pop();
    park(byCounty.x, byCounty.z, T.COUNTY.yaw, C.ink5, {}, 0.35);

    // buckets of tulips and daffodils on a trestle, more on the ground
    const f = rng(16);
    k.box(2.3, 0.1, 0.8, -4.2, 0.82, -2.2, toon(C.wood5));
    for (const x of [-5.2, -3.2]) k.box(0.1, 0.82, 0.7, x, 0, -2.2, toon(C.wood3));
    const bucket = (x: number, y: number, z: number, hue: string) => {
      k.cyl(0.2, 0.15, 0.4, x, y, z, toon(C.blue3), 8);
      for (let i = 0; i < 6; i++)
        k.box(0.11, 0.14, 0.11, x + (f() - 0.5) * 0.3, y + 0.5 + f() * 0.24, z + (f() - 0.5) * 0.3, toon(hue));
      k.box(0.16, 0.3, 0.16, x, y + 0.3, z, toon(C.green4));
    };
    for (const [i, hue] of [C.red4, C.brass3, C.grey6, C.dusk1].entries()) bucket(-5.0 + i * 0.55, 0.92, -2.15, hue);
    for (const [x, z, hue] of [
      [-5.6, -1.75, C.brass3],
      [-5.95, -2.3, C.red4],
      [-2.75, -1.7, C.red5],
      [-2.45, -2.25, C.grey6],
    ] as const)
      bucket(x, 0, z, hue);
    k.collide(-4.2, -2.15, 3.6, 1.0);

    // the newspaper kiosk, dark red with a little peaked roof, its shutter up
    {
      const [x, z] = [9.0, -6.3];
      const red = toon(C.red2);
      const trim = toon(C.wood4);
      k.box(2.0, 2.5, 0.16, x, 0, z - 0.4, red);
      for (const s of [-1, 1]) {
        k.box(0.14, 2.5, 1.2, x + s * 0.95, 0, z + 0.2, red);
        k.box(0.12, 2.5, 0.12, x + s * 0.95, 0, z + 0.85, trim);
      }
      k.box(2.04, 1.05, 0.4, x, 0, z + 0.85, red);
      k.box(2.14, 0.1, 0.56, x, 1.05, z + 0.88, trim);
      for (let i = 0; i < 5; i++) {
        const px = x - 0.6 + i * 0.3;
        // magazines hung on the back wall, papers on the counter, more clipped in front
        k.box(0.24, 0.34, 0.04, px, 1.9 + (i % 2) * 0.12, z - 0.3, toon([C.red4, C.grey6, C.blue3][i % 3]!));
        k.box(0.26, 0.05, 0.34, px, 1.15, z + 0.9, toon(i % 2 ? C.grey6 : C.grey5));
        k.box(0.26, 0.4, 0.04, px, 0.45, z + 1.07, toon(i % 2 ? C.grey6 : C.grey5));
        k.box(0.2, 0.07, 0.03, px, 0.74, z + 1.1, toon(i % 3 ? C.ink3 : C.red4));
      }
      extra(k, { who: "oldman", x, z: z + 0.25, yaw: 0, pose: "stand", bend: { upperArmR: -0.5, foreArmR: -0.9 } });
      k.cyl(0.06, 1.6, 0.9, x, 3.0, z - 0.3, toon(C.ink5), 4, { rot: [0, Math.PI / 4, 0] });
      k.cyl(0.02, 0.1, 0.4, x, 3.8, z - 0.3, toon(C.brass1), 6);
      board(T.lettering("HÍRLAP", C.grey6, C.red2, 2), 0.75, x, 3.2, z + 1.0);
      k.collide(x, z + 0.3, 2.1, 1.9);
    }

    // the taxi rank under the garden wall
    park(3.4, -2.75, 0, C.grey6, { taxi: true });
    park(7.5, -2.75, 0, C.brass2, { taxi: true });
    k.box(0.08, 2.4, 0.08, 5.45, 0, -3.72, toon(C.grey4));
    board(T.lettering("TAXI", C.grey6, C.blue1, 2), 0.8, 5.45, 2.7, -3.6);
    // no entry, at the west corner of the garden, and a litter bin beside it
    k.box(0.08, 2.4, 0.08, -6.6, 0, -4.6, toon(C.grey4));
    k.cyl(0.42, 0.42, 0.07, -6.6, 2.4, -4.55, toon(C.red4), 12, { rot: [Math.PI / 2 - 0.5, 0, 0] });
    k.box(0.52, 0.13, 0.05, -6.6, 2.79, -4.36, toon(C.grey6), { rot: [-0.5, 0, 0] });
    k.collide(-6.6, -4.6, 0.4, 0.4);
    k.box(0.4, 0.7, 0.3, 1.75, 0.3, -3.75, toon(C.green1));
    // the stop for the town's buses, before the town hall
    k.box(0.09, 2.6, 0.09, 12.6, 0, -2.9, toon(C.grey4));
    k.box(0.7, 0.7, 0.06, 12.6, 2.4, -2.85, toon(C.blue2), { rot: [-0.5, 0, 0] });
    k.box(0.4, 0.34, 0.07, 12.6, 2.6, -2.8, toon(C.grey6), { rot: [-0.5, 0, 0] });
    k.collide(12.6, -2.9, 0.3, 0.3);
    extra(k, { who: "townwoman", x: 13.4, z: -2.6, yaw: -0.4, pose: "stand" });
    k.collide(13.4, -2.6, 0.7, 0.7);

    // before the House of Arts: two clipped trees, a bench, somebody's bicycle
    for (const [x, seed] of [
      [-9.4, 3],
      [-14.2, 9],
    ] as const) {
      k.cyl(0.07, 0.1, 1.9, x, 0, -0.7, toon(C.wood2), 6);
      B.bush(k, x, 1.5, -0.7, 0.62, [C.green3, C.green4, C.green3], 6 + (seed % 3));
      k.cyl(0.7, 0.7, 0.03, x, 0, -0.7, toon(C.grey6), 14, { cast: false });
      k.cyl(0.4, 0.4, 0.05, x, 0, -0.7, toon(C.wood1), 12, { cast: false });
      k.collide(x, -0.7, 0.4, 0.4);
    }
    k.push(-12.9, 0, 0.1);
    P.parkBench(k, C.wood4, C.ink3);
    k.pop();
    k.prop("bicycle", -15.6, 0, -1.3, 0, { collide: true });

    // the detective's car, left at the kerb by the corner of Jókai tér
    park(-6.6, 1.45, 0, C.blue1, { hatch: false });
  }

  // ======================================================================
  // Advent 2014
  // ======================================================================
  if (advent) {
    const r = rng(1224);
    // the tree
    const [tx, tz] = [-4.5, -7.2];
    k.cyl(0.25, 0.3, 0.6, tx, 0, tz, toon(C.wood2), 8);
    for (let i = 0; i < 6; i++) {
      const rad = 1.85 - i * 0.27;
      const y = 0.55 + i * 0.95;
      k.cyl(rad * 0.25, rad, 1.25, tx, y, tz, toon(i % 2 ? C.green2 : C.green1), 11);
      k.cyl(rad * 0.3, rad * 0.45, 0.1, tx, y + 0.9, tz, snow, 11);
      for (let j = 0; j < 11; j++) {
        const a = (j / 11) * Math.PI * 2 + i * 0.4;
        const hue = [C.brass3, C.red5, C.skin1, C.neonTealLt][Math.floor(r() * 4)]!;
        k.sphere(0.08, tx + Math.cos(a) * rad * 0.86, y + 0.22, tz + Math.sin(a) * rad * 0.86, glow(hue, 1.8));
      }
    }
    for (let i = 0; i < 3; i++)
      k.box(0.62, 0.11, 0.08, tx, 6.55, tz, glow(C.brass3, 2), { rot: [0, 0, (i * Math.PI) / 3], cast: false });
    k.collide(tx, tz - 0.6, 3.2, 4.2);

    // the wreath: fir round a stone table, four candles, all lit
    const [wx, wz] = [0.5, -3.4];
    k.cyl(0.9, 1.0, 0.55, wx, 0, wz, stoneDk, 12);
    k.add(new THREE.TorusGeometry(1.05, 0.26, 6, 18), wx, 0.82, wz, toon(C.green2), { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      k.sphere(0.1, wx + Math.cos(a) * 1.05, 1.08, wz + Math.sin(a) * 1.05, toon(i % 3 ? C.green3 : C.red4));
    }
    for (const [i, a] of [0.8, 2.35, 3.9, 5.5].entries()) {
      const cx = wx + Math.cos(a) * 0.62;
      const cz = wz + Math.sin(a) * 0.62;
      k.cyl(0.11, 0.11, 0.8, cx, 0.55, cz, toon(i === 2 ? C.dusk1 : C.dusk0), 8);
      k.cyl(0.02, 0.08, 0.22, cx, 1.35, cz, glow(C.brass3, 2.6), 6);
    }
    k.collide(wx, wz, 2.2, 2.2);

    /** A stall; `back` sets the back wall and roof off the counter to leave room for a seller. */
    const stall = (x: number, z: number, seed: number, goods: string[], back = 0.5) => {
      const q = rng(seed);
      const wood = toon(C.wood4);
      const tall = back > 0.5 ? 3.4 : 2.4;
      k.box(2.4, 1.0, 0.9, x, 0, z, wood);
      k.box(2.5, 0.1, 1.05, x, 1.0, z, toon(C.wood5));
      for (const dx of [-1.15, 1.15])
        for (const dz of [-back, 0.45]) k.box(0.1, dz < 0 ? tall : 2.4, 0.1, x + dx, 0, z + dz, toon(C.wood3));
      k.box(2.4, 1.6, 0.1, x, 0.9, z - back, toon(C.wood2));
      const eaves = z - back + 0.15 - (back > 0.5 ? 0.25 : 0);
      k.box(2.8, 0.1, 1.0, x, tall + 0.05, eaves, toon(C.wood3), { rot: [-0.35, 0, 0] });
      k.box(2.9, 0.12, 0.95, x, tall + 0.16, eaves, snow, { rot: [-0.35, 0, 0] });
      for (let i = 0; i < 12; i++) {
        const gx = x - 1 + q() * 2;
        const h = 0.14 + q() * 0.2;
        const gz = z - 0.3 + q() * 0.6;
        // the left of the seller's counter is the chestnut pan
        if (back > 0.5 && gx < x - 0.2) continue;
        k.box(0.14, h, 0.14, gx, 1.1, gz, toon(goods[i % goods.length]!));
      }
      k.sphere(0.13, x - 1.0, 2.05, z + 0.45, glow(C.skin1, 2.4));
      k.collide(x, z + (0.5 - back) / 2, 2.5, back + 0.5);
      if (back > 0.5) {
        for (const [dx, h] of [
          [-0.8, 0.7],
          [0, 0.55],
          [0.8, 0.75],
        ] as const)
          k.cyl(0.26, 0.36, h, x + dx, 0, z - back - 0.55, toon(C.wood5), 8);
        k.collide(x, z - back - 0.7, 2.5, 1.2);
      }
    };
    stall(-7.6, -2.0, 3, [C.red4, C.brass2, C.grey6]);
    stall(5.4, -2.4, 4, [C.green4, C.wood6, C.red3], 1.3);
    stall(9.4, -6.2, 5, [C.brass3, C.wood7, C.red2]);
    stall(-8.6, -7.6, 6, [C.blue3, C.red4, C.brass3]);
    // the woman weighing roast chestnuts into a paper bag
    const [cx, cz] = [5.4, -2.4];
    extra(k, {
      who: "townwoman",
      x: cx,
      z: cz - 0.8,
      yaw: 0,
      pose: "stand",
      bend: { upperArmR: -0.75, foreArmR: -0.85, upperArmL: -0.6, foreArmL: -0.9 },
    });
    k.box(0.3, 0.42, 0.22, cx + 0.15, 1.45, cz - 0.15, toon(C.wood7), { rot: [0, 0.3, 0.1] });
    k.cyl(0.42, 0.34, 0.3, cx - 0.65, 1.1, cz + 0.05, toon(C.ink2), 10);
    k.cyl(0.36, 0.36, 0.05, cx - 0.65, 1.38, cz + 0.05, glow(C.red5, 1.6), 10);
    for (let i = 0; i < 9; i++)
      k.sphere(
        0.09,
        cx - 0.65 + Math.cos(i * 2.4) * 0.23 * (i / 8),
        1.48,
        cz + 0.05 + Math.sin(i * 2.4) * 0.23 * (i / 8),
        toon(C.wood3),
      );
    for (const [who, x, z, yaw] of [
      ["townman", -8.2, -0.7, 2.8],
      ["townwoman", -7.0, -0.8, -2.7],
      ["youth", 6.9, -0.9, -2.7],
      ["florist", 9.0, -5.0, 3.0],
    ] as const) {
      extra(k, { who, x, z, yaw, pose: "stand" });
      k.collide(x, z, 0.6, 0.6);
    }
    // the little boy under the tree, counting the bulbs with a finger
    extra(k, { who: "child", x: -2.3, z: -5.5, yaw: -2.0, pose: "stand", bend: { upperArmR: -2.3 } });
    k.collide(-2.3, -5.5, 0.5, 0.5);

    // the water before the town hall, drained: dark granite, a lip, blown snow
    k.push(12.1, 0, -4.7, T.TOWN.yaw);
    k.decal(4.4, 1.5, 0, 0.02, 0, toon(C.ink5));
    k.decal(3.4, 0.5, 0.3, 0.026, 0.3, snow);
    for (const s of [-1, 1]) k.box(4.6, 0.07, 0.14, 0, 0, s * 0.8, stoneDk);
    k.pop();
    // big clay pots with clipped firs, brought in where the oleanders stand in summer
    for (const [x, z] of [
      [-10.2, -9.2],
      [2.9, -10.0],
      [-2.0, -10.0],
    ] as const) {
      k.cyl(0.5, 0.36, 0.7, x, 0, z, toon(C.wood5), 10);
      k.cyl(0.02, 0.5, 1.5, x, 0.7, z, toon(C.green2), 9);
      k.cyl(0.02, 0.22, 0.6, x, 1.7, z, snow, 9);
      k.collide(x, z, 0.9, 0.9);
    }
    // young trees in a row before the houses on the east side, and before the county hall
    for (const [x, z, seed] of [
      [10.2, -12.2, 5],
      [9.6, -15.6, 6],
      [-9.8, -12.4, 8],
    ] as const) {
      k.push(x, T.climb(z), z);
      P.tree(k, seed, false, true);
      k.pop();
    }
    // long benches of dark slats
    for (const [x, z] of [
      [-6.6, -10.0],
      [6.6, -10.2],
    ] as const) {
      k.push(x, 0, z);
      P.parkBench(k, C.wood4, C.ink3);
      k.box(2.1, 0.06, 0.4, 0, 0.7, 0.04, snow);
      k.pop();
    }

    // footprints already leading off toward Jókai tér
    for (let i = 0; i < 16; i++)
      k.decal(0.34, 0.18, -8.6 - i * 0.55, 0.02, 1.35 + (i % 2 ? 0.28 : -0.02), toon(C.blue3));

    // bulbs strung from lamp to lamp
    const string = (a: [number, number], b: [number, number]) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const z = a[1] + (b[1] - a[1]) * t;
        k.sphere(0.07, a[0] + (b[0] - a[0]) * t, 4.5 - Math.sin(t * Math.PI) * 0.7, z, glow(C.brass3, 1.9), {
          cast: false,
        });
      }
    };
    string([-9.1, 1.2], [-7.4, -9.2]);
    string([11.5, -8.5], [7.5, -10.2]);
    string([-7.4, -9.2], [7.5, -10.2]);
    // drifts at the foot of things
    for (const [x, z, s] of [
      [-9.2, -5.4, 1],
      [8.4, 1.6, 0.7],
      [2.6, 2.6, 0.6],
      [13.2, -8.8, 1.1],
      [-11.4, -1.6, 0.9],
      [6.2, -5.0, 0.8],
    ])
      k.sphere(s!, x!, -0.2, z!, snow, { squash: [1.5, 0.4, 1] });
  }

  // ======================================================================
  // Lamps, and the plate at the corner
  // ======================================================================
  for (const [x, z] of [advent ? [-9.1, 1.2] : [-7.4, 0.6], [11.5, -8.5], [-7.4, -9.2], [7.5, -10.2]] as const)
    B.lamp(k, x, 0, z, advent);
  // the way home: past the House of Arts into Jókai tér, and on down Ferencesek utcája
  board(T.lettering("JÓKAI TÉR", C.ink2, C.grey6, 2), 0.8, -11.6, 3.0, -1.4, 0);
  k.collide(-11.6, -1.65, 2.4, 0.3);

  // ======================================================================
  // The sky, far behind everything
  // ======================================================================
  k.panel(T.SKY.w, T.SKY.h, 0, 9.5, -37.5, P.unlit(T.skyTexture(advent), 1.15));

  // ======================================================================
  // Spots
  // ======================================================================
  k.spot("car", -6.6, 2.2, 1.45, { reach: 3.2 });
  k.spot("fountain", FOUNTAIN.x, 2.6, FOUNTAIN.z, { reach: 3.5 });
  k.spot("county", -11.4, 3.2, -9.6, { reach: 3.4 });
  k.spot("townhall", 13.6, 6.0, -9.0, { reach: 3.6 });
  k.spot("column", COLUMN.x, 2.0, COLUMN.z + 1.6, { reach: 2.9 });
  k.spot("statue", STATUE.x, 4.6, STATUE.z, { reach: 3.4 });
  k.spot("mosque", 0.25, 3.4, -18.2, { reach: 2.6 });
  k.spot("florist", -4.2, 0, -3.1, { face: 0.25, reach: 3 });
  k.spot("news", 9.0, 1.8, -5.3, { reach: 2.8 });
  k.spot("taxi", 5.7, 0, -1.35, { face: -0.5, reach: 3 });
  k.spot("bench", -3.0, 1.3, -7.3, { reach: 2.6 });
  k.spot("tree", -4.5, 2.4, -7.2, { reach: 3.4 });
  k.spot("wreath", 0.5, 1.4, -3.4, { reach: 2.8 });
  k.spot("home", -12.6, 1.4, 1.2, { reach: 2.8 });
  k.spot("stall", 5.4, 1.8, -2.4, { reach: 2.8 });

  // ======================================================================
  // Light
  // ======================================================================
  {
    const aim = v(0, 0, -11);
    // April: the sun out under the last of the cloud, low in the south-west; December: a high cold moon
    const from = (advent ? v(-0.45, 0.72, 0.52) : SUN.clone()).normalize();
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(from, 42),
      target: aim,
      color: advent ? "#7f9fe0" : "#ffd29c",
      intensity: advent ? 0.9 : 3.8,
      distance: 0,
      decay: 0,
      angle: 0.6,
      shadow: true,
    });
  }
  if (advent) {
    const warm = (x: number, y: number, z: number, intensity: number, distance: number, shadow = false) =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color: "#ffc27a", intensity, distance, decay: 1.5, shadow });
    warm(-3.4, 3.4, -5.0, 14, 9, true);
    warm(0.5, 2.0, -3.4, 7, 6);
    warm(-7.6, 2.0, -1.0, 7, 6);
    warm(5.4, 2.0, -1.4, 8, 7);
    warm(9.4, 2.0, -5.2, 6, 5);
    // floodlights on the mosque's two walls, the town hall and the coffee house
    warm(-6.4, 2.8, -18.9, 13, 11);
    warm(3.8, 2.8, -19.4, 15, 12);
    warm(12.0, 1.4, -6.4, 12, 10);
    warm(-12.4, 1.4, -8.2, 10, 9);
  } else {
    const lamplight = (x: number, y: number, z: number, intensity: number, distance: number) =>
      k.lights.push({ kind: "point", pos: v(x, y, z), color: "#ffb765", intensity, distance, decay: 1.5 });
    // the coffee house, the newspaper kiosk, the shops under the town hall
    lamplight(-13.6, 1.5, -7.4, 9, 7);
    lamplight(9.0, 2.3, -5.6, 5, 4.5);
    lamplight(14.0, 1.6, -8.0, 6, 6);
  }

  const group = k.build();
  const movers: P.Mover[] = [];
  if (!advent) {
    movers.push(
      P.walker("townman", [-8.6, -9.9], [-8.6, -0.6], { speed: 1.2 }),
      P.walker("youth", [-1.6, 0.5], [8.0, 0.5], { speed: 1.4, offset: 6 }),
      P.walker("townwoman", [10.5, -9.8], [10.5, -2.4], { speed: 1.1, offset: 11 }),
    );
    for (const [x, z, seed] of [
      [-0.4, -5.4, 1],
      [0.9, -5.0, 2],
      [-1.8, -6.2, 3],
      [2.7, -7.6, 4],
      [-2.6, -8.6, 5],
      [2.6, 1.2, 6],
    ])
      movers.push(P.pigeonMover(x!, z!, seed!));
    movers.push(
      P.plume(-15.4, 9.4, -22.4, { height: 6, lean: 0.7, seed: 4, ink: C.grey4 }),
      P.plume(16.2, 8.4, -17.4, { height: 6, lean: 0.7, seed: 9, ink: C.grey4 }),
    );
  } else {
    movers.push(
      P.walker("oldman", [-10.6, -8.4], [-10.6, -0.9], { speed: 0.8 }),
      // before the wreath, from the stalls on one side to those on the other
      P.walker("townwoman", [-4.4, 2.2], [7.6, 1.9], { speed: 1.0, offset: 7 }),
      P.walker("townman", [11.6, -1.9], [10.6, -9.2], { speed: 0.8, offset: 3 }),
      P.snowfall(v(-20, 0, -26), v(20, 13, 3), 700, 25),
    );
  }
  group.add(...movers.map((m) => m.object));

  // The south side of the square, behind the camera: roofs with streets
  // between them. One lets the sun in on the flower seller, one on the taxis,
  // one on the fountain; further up the square it is out in the open.
  const crown = new THREE.Group();
  if (!advent) {
    const Z = 8;
    group.add(
      P.unseen((u) => {
        const m = toon(C.ink1);
        const block = (a: number, b: number, h: number, gable = 0) => {
          u.box(b - a, h, 2, (a + b) / 2, 0, Z, m);
          if (gable) {
            const span = (b - a) / 2;
            for (const s of [-1, 1])
              u.box(Math.hypot(span, gable), 0.4, 2, (a + b) / 2 + (s * span) / 2, h + gable / 2 - 0.3, Z, m, {
                rot: [0, 0, -s * Math.atan2(gable, span)],
              });
            u.box(span, gable * 0.5, 2, (a + b) / 2, h, Z, m);
          }
        };
        block(-40, -14.6, 11);
        block(-10.4, -5.4, 11.6, 1.8);
        block(-7.0, -6.3, 13);
        block(-2.0, 3.6, 10.6, 2);
        block(7.4, 40, 10.2);
      }),
      crown,
    );
    // a chestnut in the first gap, its new leaves stirring on the paving
    crown.add(
      P.unseen((u) => {
        const m = toon(C.ink1);
        const r = rng(77);
        for (let i = 0; i < 22; i++)
          u.sphere(0.16 + r() * 0.24, -1.7 + r() * r() * 3.4, 4.5 + r() * 7, (r() - 0.5) * 1.4, m);
        for (let i = 0; i < 4; i++) u.box(0.1, 5, 0.1, -1.5 + i * 0.4, 3 + i, 0, m, { rot: [0, 0, (i - 1) * -0.28] });
      }),
    );
    crown.position.set(-13.4, 0, Z);
  }

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: -3.4, z: 1.4, yaw: Math.PI * 0.85 },
      car: { x: -3.4, z: 1.4, yaw: Math.PI * 0.85 },
      home: { x: -1.4, z: 1.4, yaw: Math.PI },
    },
    heightAt: (_, z) => T.climb(z),
    camera: OUTDOORS,
    cameraBounds: { minX: -6.5, maxX: 6.5, minZ: -22, maxZ: -4.9 },
    views: { arrival: { pos: v(1.6, 8.6, 20), target: v(0.2, 5.4, -18), fov: 41 } },
    ambience: advent ? "pecs_advent" : "pecs_centre",
    fill: advent
      ? { sky: "#4a5a98", ground: "#453868", intensity: 2.6 }
      : { sky: "#8c96c0", ground: "#5a4658", intensity: 2.45 },
    dust: [],
    animate: (t) => {
      movers.forEach((m) => m.update(t));
      crown.rotation.z = Math.sin(t * 0.7) * 0.012 + Math.sin(t * 1.9) * 0.006;
    },
  };
};
