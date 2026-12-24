/**
 * ch04 out of doors — Alfi Bey Street, downtown Cairo, a June day in 2006. The
 * street is closed to cars: the Hotel Windsor's iron-and-glass canopy and green
 * doors, a coffee house, a juice shop, a kiosk with a telephone, a bookseller
 * and a melon cart. At the right the cross street, with its black-and-white
 * taxis, runs away toward a hazy skyline. See docs/reference/cairo.md.
 *
 * Accent: dusty gold, green iron.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/PixelRenderer";
import { rng } from "../engine/textures";
import { teaGlass } from "./bazaar-parts";
import * as S from "./cairo-street-parts";
import * as T from "./cairo-street-textures";
import { extra, type Extra } from "./court-people";
import * as P from "./props";
import { shell } from "./shell";

const FRONT = 3;
/** The house fronts. */
const FACE = -7.5;
const WHITE = "#ffffff";
/** The glass canopy over the hotel door: its height, and the panes of its fan. */
const MARQUISE = 7.0;
const PANES = 10;
/** A point on the outer edge of the fan: x from the door's axis, y, z. */
const rim = (i: number): [number, number, number] => {
  const a = (i / PANES - 0.5) * Math.PI * 0.96;
  return [2.95 * Math.sin(a), MARQUISE - 0.28, FACE + 0.12 + 0.95 * Math.cos(a)];
};

export const buildCairoStreet: SetBuilder = () => {
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  const painted = (map: THREE.Texture, emissive?: string) => toon(WHITE, { map, emissive });
  const block = (tone: "cream" | "tan" | "rose") => painted(T.blockTexture(tone));

  /** A lettered board, leant back so the camera reads it square on. */
  const board = (map: THREE.Texture, x: number, y: number, z: number, scale = 1, tilt = 0.85) => {
    const img = map.image as { width: number; height: number };
    const w = (img.width / 16) * scale;
    const h = (img.height / 16) * 1.12 * scale;
    k.panel(w, h, x, y, z, painted(map, C.wood2), { rot: [-tilt, 0, 0] });
  };

  const still = (who: Extra["who"], x: number, z: number, yaw: number, opts: Partial<Extra> = {}) => {
    extra(k, { who, x, z, yaw, pose: "stand", ...opts });
    k.collide(x, z, 0.75, 0.75);
  };

  // ======================================================================
  // Ground
  // ======================================================================
  floor(-19, 11, -11, FRONT, painted(T.paverTexture()), 4);
  floor(11, 18, -30, FRONT, painted(T.asphaltTexture()), 4);
  floor(18, 23, -30, FRONT, painted(T.paverTexture()), 4);
  floor(-24, 11, -30, -11, toon(C.grey1), 2);
  floor(-23, -19, -11, FRONT, toon(C.grey1), 2);
  frontRail(-19, 11, FRONT);
  // kerbs, a drain band down the middle of the walking street
  for (const x of [11.05, 18]) k.box(0.3, 0.1, 40, x, 0, -17, toon(C.grey4));
  k.decal(29.6, 0.5, -4, 0.012, -0.6, toon(C.grey2));
  k.decal(29.6, 0.08, -4, 0.016, -0.6, toon(C.grey0));
  for (let z = -24; z < 2; z += 3.4) k.decal(0.14, 1.5, 15.4, 0.012, z, toon(C.grey4));
  // litter and drifted sand
  const r = rng(404);
  for (let i = 0; i < 90; i++) {
    const x = -18 + r() * 28;
    const z = -6.8 + r() * 9.4;
    k.decal(
      0.07 + r() * 0.16,
      0.06 + r() * 0.08,
      x,
      0.02,
      z,
      toon(r() < 0.6 ? C.skin0 : r() < 0.5 ? C.grey6 : C.grey2),
      {
        rot: [0, 0, r() * 3],
      },
    );
  }
  // bollards and chain where the cars stop
  for (let z = -6.6; z <= 2.4; z += 1.5) {
    k.cyl(0.12, 0.15, 0.85, 10.75, 0, z, toon(C.ink4), 7);
    k.sphere(0.14, 10.75, 0.92, z, toon(C.ink5));
    if (z < 2) k.box(0.05, 0.05, 1.5, 10.75, 0.66, z + 0.75, toon(C.ink3), { cast: false });
  }
  k.collide(10.95, -2.5, 0.7, 11);
  k.collide(-19.3, -3, 0.6, 12);
  k.collide(-4, FACE - 0.55, 31, 1.1);

  // ======================================================================
  // Hotel Windsor
  // ======================================================================
  {
    const cx = -4;
    k.box(12, 10, 3.5, cx, 0, FACE - 1.76, block("tan"), { worldUV: [4, 4] });
    k.panel(12, 10, cx, 5, FACE, painted(T.hotelFacadeTexture()));
    k.box(12.2, 0.22, 0.5, cx, 9.86, FACE + 0.1, toon(C.grey5));
    for (let x = cx - 5.6; x < cx + 6; x += 1) k.box(0.45, 0.34, 0.3, x, 10.08, FACE, toon(C.grey4));
    k.box(12.1, 0.16, 0.34, cx, 4.22 + 2.6, FACE + 0.1, toon(C.grey5));
    // sills and hoods of the upper windows
    for (let i = 0; i < 6; i++) {
      const x = cx - 5 + i * 2;
      k.box(1.3, 0.1, 0.3, x, 7.2, FACE + 0.1, toon(C.grey6));
      k.box(1.2, 0.1, 0.3, x, 4.66, FACE + 0.1, toon(C.grey6));
    }
    // two wooden oriels with lattice screens
    for (const x of [cx - 5, cx + 5]) {
      k.box(1.5, 0.16, 0.7, x, 7.2, FACE + 0.35, toon(C.wood3));
      k.box(1.3, 1.6, 0.55, x, 7.36, FACE + 0.28, toon(C.wood2));
      for (let i = -2; i <= 2; i++)
        k.box(0.05, 1.5, 0.04, x + i * 0.26, 7.4, FACE + 0.57, toon(C.wood5), { cast: false });
      for (let j = 0; j < 4; j++)
        k.box(1.26, 0.05, 0.04, x, 7.6 + j * 0.36, FACE + 0.58, toon(C.wood4), { cast: false });
      k.box(1.56, 0.18, 0.74, x, 8.96, FACE + 0.37, toon(C.wood4));
      k.box(0.14, 0.5, 0.4, x - 0.5, 6.72, FACE + 0.22, toon(C.wood2), { rot: [0.5, 0, 0] });
      k.box(0.14, 0.5, 0.4, x + 0.5, 6.72, FACE + 0.22, toon(C.wood2), { rot: [0.5, 0, 0] });
    }
    // ground-floor grilles
    for (const x of [-8.75, 0.75]) {
      for (let i = -2; i <= 2; i++)
        k.box(0.05, 2.1, 0.05, x + i * 0.22, 1.05, FACE + 0.1, toon(C.green1), { cast: false });
      for (const y of [1.1, 2.1, 3.0]) k.box(1.15, 0.06, 0.07, x, y, FACE + 0.11, toon(C.green2), { cast: false });
      k.box(1.5, 0.14, 0.34, x, 0.82, FACE + 0.14, toon(C.grey5));
    }

    // the door
    k.panel(3.2, 3.1, cx, 1.55, FACE + 0.05, painted(T.hotelDoorTexture(), C.ink3));
    for (const s of [-1, 1]) {
      k.box(0.2, 3.2, 0.22, cx + s * 1.7, 0, FACE + 0.08, toon(C.green2));
      // caps and brass plaques on the striped piers
      k.box(1.2, 0.18, 0.34, cx + s * 2.25, 4.06, FACE + 0.12, toon(C.grey5));
      k.box(0.82, 0.94, 0.08, cx + s * 2.25, 1.55, FACE + 0.06, toon(C.brass0));
      for (let i = 0; i < 5; i++)
        k.box(0.62 - (i % 2) * 0.16, 0.05, 0.03, cx + s * 2.25, 1.68 + i * 0.16, FACE + 0.12, toon(C.brass2), {
          cast: false,
        });
    }
    k.box(3.6, 0.14, 0.3, cx, 3.1, FACE + 0.12, toon(C.green3));
    k.box(3.6, 0.1, 0.62, cx, 0, FACE + 0.3, toon(C.grey4));
    k.decal(2.6, 0.9, cx, 0.11, FACE + 0.3, toon(C.grey5));
    // large and leaning less than the rest: the name must read from the arrival view
    board(T.latinSign("WINDSOR HOTEL", C.brass3, C.green2, C.green1), cx, 3.45, FACE + 0.5, 1.5, 0.6);
    board(T.arabicSign("فندق وندسور", 60, 13, C.ink3, C.grey6, C.grey3, 11), cx, 4.55, FACE + 0.18);
    // the lantern on its bracket
    k.box(0.06, 0.06, 0.5, cx + 3.55, 3.66, FACE + 0.25, toon(C.ink2));
    k.cyl(0.18, 0.12, 0.42, cx + 3.55, 3.14, FACE + 0.48, toon(C.brass3, { emissive: C.brass0 }), 6);
    k.cyl(0.03, 0.24, 0.16, cx + 3.55, 3.55, FACE + 0.48, toon(C.ink2), 6);
    k.cyl(0.1, 0.03, 0.12, cx + 3.55, 3.02, FACE + 0.48, toon(C.ink2), 6);

    // the marquise: iron ribs fanning from one hub over the door; its glass is added below
    const iron = toon(C.ink3);
    k.box(5.9, 0.14, 0.12, cx, MARQUISE - 0.05, FACE + 0.08, iron);
    for (let i = 0; i <= PANES; i++) {
      const [x, y, z] = rim(i);
      const run = Math.hypot(x, z - FACE);
      const drop = MARQUISE - y;
      k.push(cx, 0, FACE, Math.atan2(x, z - FACE));
      k.box(0.06, 0.07, Math.hypot(run, drop), 0, (MARQUISE + y) / 2, run / 2, iron, {
        rot: [Math.atan2(drop, run), 0, 0],
      });
      k.pop();
      k.cyl(0, 0.07, 0.22, cx + x, y + 0.02, z, toon(C.brass1), 4);
      if (i === PANES) continue;
      // the scalloped iron fringe along the rim
      const [nx, ny, nz] = rim(i + 1);
      k.push(cx + (x + nx) / 2, (y + ny) / 2 - 0.08, (z + nz) / 2, Math.atan2(z - nz, nx - x));
      k.box(Math.hypot(nx - x, nz - z) + 0.03, 0.14, 0.05, 0, 0, 0, iron);
      k.pop();
    }
    for (const s of [-1, 1]) {
      k.box(0.07, 0.07, 1.1, cx + s * 2.85, MARQUISE - 0.7, FACE + 0.34, iron, { rot: [-0.95, 0, 0] });
      k.box(0.07, 1.2, 0.07, cx + s * 2.85, MARQUISE - 1.2, FACE + 0.08, iron);
    }
    k.spot("hotel_door", cx, 1.6, FACE + 0.5, { reach: 2.8 });
    k.spot("plate", cx - 2.3, 2.4, FACE + 0.6, { reach: 2.4 });

    // the electrical cabinet, and the street's cat on it
    k.box(1.15, 1.25, 0.4, -9.7, 0, FACE + 0.2, toon(C.grey4));
    k.box(1.2, 0.08, 0.46, -9.7, 1.25, FACE + 0.2, toon(C.grey5));
    k.box(0.04, 1.1, 0.02, -9.7, 0.08, FACE + 0.41, toon(C.grey2), { cast: false });
    k.box(0.3, 0.08, 0.02, -9.42, 0.9, FACE + 0.41, toon(C.red4), { cast: false });
    S.cat(k, -9.9, 1.33, FACE + 0.22, C.wood5);
    // a tourist policeman in summer white, on a brown plastic chair
    const plastic = toon(C.wood3);
    k.box(0.72, 0.1, 0.62, -8.4, 0.9, -6.95, plastic);
    k.box(0.72, 0.8, 0.08, -8.4, 1.0, -7.26, plastic);
    for (const [dx, dz] of [
      [-0.3, -0.25],
      [0.3, -0.25],
      [-0.3, 0.25],
      [0.3, 0.25],
    ])
      k.box(0.08, 0.92, 0.08, -8.4 + dx, 0, -6.95 + dz, plastic);
    still("officer", -8.4, -6.9, 0.25, {
      pose: "sit",
      head: 0.35,
      recolor: [
        [C.blue4, C.grey6],
        [C.blue3, C.grey5],
        [C.blue0, C.grey6],
        [C.blue2, C.grey5],
      ],
    });

    for (const [x, z, seed, lush] of [
      [-8.3, -5.2, 8, 0.6],
      [0.7, -5.5, 12, 0.6],
    ]) {
      k.push(x, 0, z);
      S.streetTree(k, seed, lush);
      k.pop();
    }

    // the shoe shiner: stool, box with brass studs, footrest, brushes, tins
    k.box(0.7, 0.98, 0.6, -1.1, 0, -6.65, toon(C.wood2));
    k.box(0.9, 0.5, 0.56, -1.1, 0, -5.75, toon(C.wood4));
    k.box(0.96, 0.07, 0.62, -1.1, 0.5, -5.75, toon(C.brass1));
    for (let i = 0; i < 5; i++) k.sphere(0.045, -1.46 + i * 0.18, 0.3, -5.46, toon(C.brass3));
    k.box(0.2, 0.22, 0.4, -1.1, 0.57, -5.72, toon(C.brass2), { rot: [-0.25, 0, 0] });
    for (const [x, c] of [
      [-1.45, C.ink2],
      [-0.75, C.wood3],
    ] as const) {
      k.box(0.26, 0.12, 0.12, x, 0.57, -5.8, toon(c));
      k.cyl(0.09, 0.09, 0.07, x, 0.57, -5.55, toon(C.grey5), 8);
    }
    k.collide(-1.1, -5.75, 0.95, 0.6);
    k.spot("shine", -1.1, 0, -6.55, { face: 0.2, reach: 2.8 });
  }

  // ======================================================================
  // The coffee house
  // ======================================================================
  {
    const cx = -14.5;
    k.box(9, 8.4, 3.5, cx, 0, FACE - 1.76, block("rose"), { worldUV: [4, 4] });
    k.panel(9, 8.4, cx, 4.2, FACE, painted(T.cafeFacadeTexture()));
    k.box(9.2, 0.2, 0.5, cx, 8.26, FACE + 0.1, toon(C.grey5));
    k.box(9, 0.14, 0.3, cx, 5.5, FACE + 0.08, toon(C.wood6));
    for (const [i, x] of [-17.4, -14.56, -11.7].entries()) {
      k.push(x, 5.75, FACE);
      S.balcony(k, 2.0);
      k.pop();
      if (i === 1) {
        k.push(x + 0.6, 6.0, FACE + 0.1);
        S.dish(k, -0.4);
        k.pop();
      }
    }
    for (const [x, y] of [
      [-16.0, 7.0],
      [-12.9, 3.9],
    ]) {
      k.push(x, y, FACE);
      S.airConditioner(k);
      k.pop();
    }
    board(T.arabicSign("قهوة", 44, 17, C.grey6, C.green2, C.brass2, 13), cx, 4.35, FACE + 0.45);
    k.spot("cafe", -12.3, 1.5, -2.5, { reach: 2.7 });
    S.tinTable(k, -12.3, -2.8);
    S.backgammon(k, -12.3, 1.18, -2.8);
    teaGlass(k, -12.62, 1.18, -2.6);
    S.caneSeat(k, -13.35, -2.8, Math.PI / 2);
    S.caneSeat(k, -11.2, -2.8, -Math.PI / 2 - 0.4);
    S.tinTable(k, -15.8, -3.9);
    teaGlass(k, -15.6, 1.18, -3.8);
    teaGlass(k, -16.05, 1.18, -4.05);
    S.caneSeat(k, -16.85, -3.9, Math.PI / 2);
    S.caneSeat(k, -14.75, -3.9, -Math.PI / 2);
    S.tinTable(k, -15.0, -0.6);
    teaGlass(k, -15.2, 1.18, -0.5);
    S.caneSeat(k, -16.05, -0.6, Math.PI / 2 + 0.3);
    S.caneSeat(k, -13.95, -0.6, -Math.PI / 2 + 0.2);
    S.waterPipe(k, -17.3, -3.0);
    still("oldman", -16.85, -3.9, Math.PI / 2, { pose: "sit" });
    still("cabbie", -14.75, -3.9, -Math.PI / 2, { pose: "sit", recolor: [[C.wood3, C.blue2]] });
    still("teaboy", -13.6, -5.9, 0.35);
  }

  // ======================================================================
  // The juice shop
  // ======================================================================
  {
    const cx = 6.5;
    k.box(9, 7.4, 3.5, cx, 0, FACE - 1.76, block("cream"), { worldUV: [4, 4] });
    k.panel(9, 7.4, cx, 3.7, FACE, painted(T.juiceFacadeTexture()));
    k.box(9.2, 0.2, 0.5, cx, 7.26, FACE + 0.1, toon(C.grey6));
    for (const x of [3.5, 6.5, 9.5]) {
      k.push(x, 5.1, FACE);
      S.balcony(k, 1.9);
      k.pop();
    }
    for (const [x, y] of [
      [4.9, 6.0],
      [8.1, 4.0],
    ]) {
      k.push(x, y, FACE);
      S.airConditioner(k);
      k.pop();
    }
    board(T.arabicSign("عصير قصب", 58, 16, C.grey6, C.red3, C.brass2, 12), 5.8, 3.95, FACE + 0.45);
    // counter, press, glasses
    k.box(4.6, 1.35, 0.6, 5.8, 0, FACE + 0.65, toon(C.blue2));
    for (let x = 3.7; x < 8.1; x += 0.42) k.box(0.28, 0.28, 0.03, x, 0.7, FACE + 0.96, toon(C.grey6), { cast: false });
    k.box(4.8, 0.1, 0.74, 5.8, 1.35, FACE + 0.65, toon(C.grey5));
    k.box(0.8, 0.7, 0.45, 4.2, 1.45, FACE + 0.65, toon(C.grey3));
    k.cyl(0.3, 0.3, 0.12, 4.2, 1.7, FACE + 0.92, toon(C.grey5), 10, { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 6; i++) teaGlass(k, 5.4 + i * 0.3, 1.45, FACE + 0.75);
    k.cyl(0.2, 0.16, 0.5, 7.6, 1.45, FACE + 0.65, toon(C.green5, { emissive: C.green1 }), 10);
    // oranges and mangoes in nets, cane leaning at the corner
    for (const [x, n, c] of [
      [2.7, 9, C.wood7],
      [3.4, 6, C.brass2],
      [7.9, 8, C.red5],
      [8.6, 7, C.wood7],
      [9.3, 6, C.green4],
    ] as const) {
      k.box(0.03, 0.6, 0.03, x, 2.75, FACE + 0.55, toon(C.ink4), { cast: false });
      for (let i = 0; i < n; i++)
        k.sphere(
          0.15,
          x + ((i % 3) - 1) * 0.17 * (i > 5 ? 0.5 : 1),
          2.72 - Math.floor(i / 3) * 0.24,
          FACE + 0.55 + (i % 2) * 0.1,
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
        FACE + 0.4 + r() * 0.3,
        toon(i % 3 ? C.green5 : C.brass1),
        5,
        {
          rot: [-0.08, 0, (r() - 0.5) * 0.18],
        },
      );
    k.collide(5.8, FACE + 0.6, 4.8, 0.8);
    k.collide(10.2, FACE + 0.55, 1.0, 0.7);
    k.spot("juice", 5.8, 2.0, FACE + 1.1, { reach: 2.5 });
    still("townwoman", 7.6, -6.0, Math.PI - 0.3, {
      recolor: [
        [C.red2, C.ink3],
        [C.red1, C.ink2],
        [C.grey5, C.ink3],
      ],
    });
  }

  // ======================================================================
  // The kiosk with the telephone
  // ======================================================================
  {
    const x = -8.6;
    const z = -2.6;
    k.push(x, 0, z);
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
    k.pop();
    board(T.arabicSign("سجائر", 36, 14, C.grey6, C.blue1, C.grey4, 11), x, 3.98, z - 0.5);
    // its front leaves room to stand and talk from the pavement side
    k.collide(x, z + 0.15, 3.1, 2.0);
    for (const s of [-1.82, 1.82]) k.collide(x + s, z + 0.95, 0.66, 0.4);
    // his stock stacked behind, where a man standing would be lost to view
    for (const [dx, dz, n] of [
      [-0.9, -1.35, 3],
      [0.05, -1.45, 2],
      [0.95, -1.3, 3],
      [-0.35, -2.2, 2],
      [0.7, -2.15, 1],
    ])
      for (let i = 0; i < n!; i++) {
        k.box(0.82, 0.38, 0.7, x + dx!, i * 0.42, z + dz!, toon(i % 2 ? C.red3 : C.blue2), { rot: [0, dz! * 0.1, 0] });
        for (let b = 0; b < 6; b++)
          k.cyl(
            0.07,
            0.07,
            0.1,
            x + dx! - 0.22 + (b % 3) * 0.22,
            i * 0.42 + 0.36,
            z + dz! - 0.14 + (b > 2 ? 0.28 : 0),
            toon(C.green4),
            6,
          );
      }
    k.collide(x, z - 1.9, 3.2, 2.2);
    k.spot("kiosk", x, 0, z + 0.05, { reach: 3.3 });
  }

  // ======================================================================
  // The bookseller's trestle
  // ======================================================================
  {
    const x = 5.2;
    const z = -2.5;
    const wood = toon(C.wood4);
    k.push(x, 0, z);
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
    k.pop();
    k.collide(x, z, 3.4, 1.5);
    k.collide(x - 2.05, z + 0.45, 0.6, 0.5);
    k.collide(x + 2.05, z + 0.45, 0.6, 0.5);
    k.spot("books", x - 0.9, 0, z - 1.35, { face: 0.2, reach: 3 });
    k.spot("pile", x + 1.2, 1.5, z + 0.5, { reach: 2.3 });
  }

  // ======================================================================
  // The rest of the walking street
  // ======================================================================
  {
    // the melon cart, stopped at the kerb end
    k.push(6.3, 0, 1.15);
    S.donkeyCart(k, true);
    k.pop();
    k.collide(7.35, 1.15, 5.5, 1.75);
    still("townman", 4.0, 1.5, 0.6, {
      recolor: [
        [C.blue1, C.green2],
        [C.blue0, C.green1],
      ],
    });
    k.spot("cart", 6.9, 1.7, 0.7, { reach: 2.8 });
    k.spot("taxi", 11.3, 1.6, -2.6, { reach: 3.0 });

    for (const [x, z] of [
      [-11.0, -6.2],
      [2.3, -6.4],
      [10.0, -5.6],
      [-17.8, 1.6],
    ]) {
      k.push(x, 0, z);
      S.lampPost(k);
      k.pop();
    }
    for (const [x, z, seed, lush] of [
      [-10.9, 1.3, 21, 0.8],
      [-3.9, 1.6, 33, 1],
    ]) {
      k.push(x, 0, z);
      S.streetTree(k, seed, lush);
      k.pop();
    }
    for (const x of [-1.5, -6.6]) {
      k.push(x, 0, 1.7);
      P.bench(k, 2.3);
      k.pop();
    }
    for (const [x, z, turn] of [
      [1.2, -1.4, 0.5],
      [1.9, -0.9, 2.4],
      [0.6, -0.5, 4.2],
      [2.4, -1.8, 5.6],
      [-4.6, -3.0, 1.3],
      [-5.3, -2.5, 3.4],
    ]) {
      S.pigeon(k, x!, z!, turn!);
    }
  }

  // ======================================================================
  // The cross street, and the town behind the front row
  // ======================================================================
  {
    for (const [x, z, turn] of [
      [13.2, -2.6, 1.42],
      [12.8, -8.2, 1.6],
    ]) {
      k.push(x!, 0, z!, turn!);
      S.taxi(k);
      k.pop();
    }
    // the first driver: his door wide open, he dozes on a stool beside it
    k.box(0.9, 0.9, 0.1, 11.85, 0.55, -2.9, toon(C.ink4), { rot: [0, 0.35, 0] });
    k.box(0.8, 0.34, 0.12, 11.85, 1.05, -2.9, toon(C.blue4), { rot: [0, 0.35, 0] });
    k.box(0.6, 0.62, 0.6, 11.75, 0, -1.75, toon(C.wood3));
    extra(k, {
      who: "cabbie",
      x: 11.75,
      z: -1.75,
      yaw: -Math.PI / 2 + 0.5,
      pose: "sit",
      y: -0.38,
      head: 0.3,
      recolor: [
        [C.wood3, C.blue2],
        [C.wood2, C.blue1],
      ],
    });
    /** A block of flats seen mostly from above: front, roof, water tanks, dishes. */
    const house = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      h: number,
      tone: "cream" | "tan" | "rose",
      seed: number,
    ) => {
      const w = x1 - x0;
      const d = z1 - z0;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      k.box(w, h, d, cx, 0, cz, block(tone), { worldUV: [4, 4] });
      k.box(w + 0.2, 0.3, d + 0.2, cx, h, cz, toon(C.grey3));
      k.box(w - 0.4, 0.06, d - 0.4, cx, h + 0.3, cz, toon(C.grey2));
      const roof = rng(seed);
      for (let x = x0 + 1; x < x1 - 1; x += 2.2 + roof() * 1.6) {
        const zz = cz + (roof() - 0.5) * (d - 2);
        if (roof() < 0.45) {
          k.push(x, h + 0.36, zz);
          S.dish(k, (roof() - 0.5) * 2);
          k.pop();
        } else {
          for (const s of [-0.3, 0.3]) k.box(0.08, 0.5, 0.08, x + s, h + 0.36, zz, toon(C.ink4));
          k.cyl(0.45, 0.45, 0.9, x, h + 0.86, zz, toon(roof() < 0.5 ? C.grey5 : C.grey4), 9);
        }
      }
    };
    house(-21, -10, -18, -12.5, 7.6, "cream", 1);
    house(-10, -2, -20, -13, 6.4, "rose", 2);
    house(-2, 5, -17, -12, 7.0, "tan", 3);
    house(5, 10.4, -23, -13, 5.6, "cream", 4);
    house(-18, -6, -28, -23, 6.0, "tan", 5);
    house(-4, 6, -28, -22, 5.2, "rose", 6);
    house(19, 25, -13, -8, 6.2, "rose", 7);
    house(19.4, 26, -23, -15, 7.4, "cream", 8);
    house(19, 24, -29, -25, 5.0, "tan", 9);
    // the low cut corner across the road
    k.box(3.4, 1.25, 8, 21.4, 0, -2.0, block("tan"), { worldUV: [4, 4] });
    k.box(3.5, 0.09, 8.1, 21.4, 1.25, -2.0, toon(C.ink3));
    for (const z of [-4.6, -2.0, 0.6]) {
      k.box(0.06, 0.9, 1.3, 19.68, 0, z, toon(C.green2), { cast: false });
    }
  }

  // ======================================================================
  // Light: a high, hard early-afternoon sun from the left
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(0, 0, -4);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(v(-0.52, 0.72, 0.46).normalize(), 42),
    target: aim,
    color: "#ffd9a0",
    intensity: 3.1,
    distance: 0,
    decay: 0,
    angle: 0.58,
    shadow: true,
  });
  k.lights.push({ kind: "point", pos: v(-4, 2.6, -6.6), color: "#ffc27a", intensity: 4, distance: 5, decay: 1.5 });
  k.lights.push({ kind: "point", pos: v(-14.5, 2.2, -6.6), color: "#ffcf8a", intensity: 5, distance: 6, decay: 1.5 });
  k.lights.push({ kind: "point", pos: v(5.8, 3.0, -6.2), color: "#ffd59a", intensity: 3.5, distance: 5, decay: 1.5 });
  k.lights.push({ kind: "point", pos: v(-8.6, 2.9, -2.4), color: "#ffdca0", intensity: 2.5, distance: 4, decay: 1.5 });

  const group = k.build();

  // ======================================================================
  // What is not nailed down
  // ======================================================================
  // the painted sky, far behind everything
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(T.SKY_W / 9, 22),
    new THREE.MeshBasicMaterial({ map: T.skylineTexture(), color: new THREE.Color(1.12, 1.12, 1.12) }),
  );
  sky.position.set(2, 9, -31);
  group.add(sky);

  // the marquise's dirty glass, paler and yellower pane by pane
  const panes = [C.blue4, C.grey6].map(
    (color) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
  );
  for (let i = 0; i < PANES; i++) {
    const [ax, ay, az] = rim(i);
    const [bx, by, bz] = rim(i + 1);
    const shape = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, MARQUISE, FACE + 0.08, ax, ay, az, bx, by, bz], 3),
    );
    const pane = new THREE.Mesh(shape, panes[i % 2]!);
    pane.position.x = -4;
    pane.layers.set(NO_OUTLINE);
    group.add(pane);
  }

  /** A part with its own pivot, so it can sway. */
  const hung = (x: number, y: number, z: number, build: (kit: Kit) => void) => {
    const own = new Kit();
    build(own);
    const part = own.build();
    part.position.set(x, y, z);
    group.add(part);
    return part;
  };
  const awnings = [
    hung(-14.5, 3.2, FACE, (a) => S.awning(a, 8.4, 0.85, C.green3, C.grey5)),
    hung(5.8, 3.0, FACE, (a) => S.awning(a, 5.2, 0.45, C.red3, C.grey6)),
  ];
  const washing = (
    [
      [3.2, 0.55, 0.75, C.grey6],
      [3.85, 0.5, 0.6, C.blue4],
      [6.2, 0.75, 0.9, C.grey5],
      [7.0, 0.45, 0.55, C.red4],
      [9.3, 0.6, 0.8, C.green5],
    ] as const
  ).map(([x, w, h, hue]) => hung(x, 5.82, FACE + 0.68, (a) => a.box(w, h * 0.7, 0.04, 0, -h * 0.7, 0, toon(hue))));

  // the donkey cart and a taxi working along the cross street
  const cart = hung(14.6, 0, -12, (a) => {
    a.push(0, 0, 0, -Math.PI / 2);
    S.donkeyCart(a, false);
    extra(a, { who: "oldman", x: 0.45, z: 0.2, y: 0.02, yaw: Math.PI / 2, pose: "sit" });
    // a load of clover for the animals, tied down
    for (const [x, z, y] of [
      [-1.15, -0.35, 1.06],
      [-1.1, 0.35, 1.06],
      [-0.4, -0.05, 1.06],
      [-0.85, 0, 1.4],
    ])
      a.sphere(0.45, x!, y! + 0.16, z!, toon(y! > 1.2 ? C.green4 : C.green3), { squash: [1.1, 0.6, 0.9] });
    a.box(0.06, 0.04, 1.3, -0.85, 1.82, 0, toon(C.brass1));
    a.pop();
  });
  const cab = hung(16.6, 0, -20, (a) => {
    a.push(0, 0, 0, Math.PI / 2);
    S.taxi(a);
    a.pop();
  });

  const movers = [
    S.walker("teaboy", [19.0, -19], [19.0, 1.5], {
      speed: 1.6,
      load: S.breadTray,
      recolor: [
        [C.grey6, C.blue3],
        [C.grey5, C.blue2],
        [C.red2, C.blue3],
      ],
    }),
    S.walker("townman", [20.0, -2], [20.0, -16], {
      speed: 1.1,
      offset: 9,
      recolor: [[C.blue1, C.grey5]],
    }),
    S.walker("youth", [17.6, -24], [17.6, -6], { speed: 1.3, offset: 17 }),
  ];
  group.add(...movers.map((m) => m.object));

  const kites = [
    [-6, 12.6, -22, 4.5, 0.32, 0],
    [8, 13.8, -24, 5.5, -0.25, 2],
    [15, 11.8, -19, 3.2, 0.4, 4],
  ].map(([x, y, z, radius, speed, phase]) => {
    const bird = S.kite();
    group.add(bird);
    return { bird, x: x!, y: y!, z: z!, radius: radius!, speed: speed!, phase: phase! };
  });

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 8.4, z: -4.2, yaw: -Math.PI / 2 },
      door: { x: -4, z: -5.9, yaw: 0 },
    },
    cameraBounds: { minX: -7.5, maxX: 5, minZ: -5.6, maxZ: -3.6 },
    ambience: "cairo_street",
    fill: { sky: "#948cb4", ground: "#80583e", intensity: 2.7 },
    views: {
      arrival: { pos: v(-4.5, 12.5, 28), target: v(1, 5.4, -10), fov: 32.5 },
    },
    dust: [{ min: v(-14, 0.3, -6.5), max: v(9, 3.6, 1.5), count: 70, color: C.skin1 }],
    smoke: [v(-17.3, 1.65, -3.0), v(-12.62, 1.4, -2.6)],
    animate: (t) => {
      awnings.forEach((a, i) => (a.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.025 + Math.sin(t * 3.1 + i) * 0.008));
      washing.forEach((w, i) => (w.rotation.x = Math.sin(t * 1.1 + i * 1.7) * 0.12));
      // the donkey plods down the road toward us; the taxi hurries away
      cart.position.z = -30 + ((t * 0.75 + 16) % 37);
      cart.position.y = Math.abs(Math.sin(t * 4.2)) * 0.03;
      cab.position.z = 7 - ((t * 5.5 + 9) % 52);
      movers.forEach((m) => m.update(t));
      for (const q of kites) {
        const a = t * q.speed + q.phase;
        q.bird.position.set(q.x + Math.cos(a) * q.radius, q.y + Math.sin(a * 0.7) * 0.4, q.z + Math.sin(a) * q.radius);
        q.bird.rotation.set(0, -a + (q.speed > 0 ? 0 : Math.PI), q.speed > 0 ? 0.22 : -0.22);
      }
    },
  };
};
