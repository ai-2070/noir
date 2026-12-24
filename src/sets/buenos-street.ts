/**
 * ch05 — the square before the Recoleta cemetery, Buenos Aires, July 2006, a
 * winter afternoon under open sky. From the left: Aldana's house behind its
 * garden gate, the white cemetery wall with the Doric portico, the church of
 * Nuestra Señora del Pilar, and the great rubber tree with the café tables
 * under it. The fair's stalls stand on the paving, the number 60 goes past
 * along the front. The house, the café and everyone in the square are invented;
 * the rest follows docs/reference/buenosaires.md.
 *
 * Variant: any name containing "evening" has the lamps lit and the paving wet.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/PixelRenderer";
import { rng } from "../engine/textures";
import * as B from "./buenos-street-parts";
import * as T from "./buenos-street-textures";
import { extra } from "./court-people";
import * as P from "./props";
import { shell } from "./shell";
import * as S from "./square-parts";
import { gateLeaf, gatePillar, ironRail } from "./villa-kit";

const FRONT = 3;
const WHITE = "#ffffff";

export const buildBuenosStreet: SetBuilder = (variant) => {
  const evening = variant.includes("evening");
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  const at = (x: number, z: number, build: () => void, turn = 0) => {
    k.push(x, 0, z, turn);
    build();
    k.pop();
  };

  // ======================================================================
  // Ground
  // ======================================================================
  const tiles = toon(WHITE, { map: T.tileTexture() });
  const setts = toon(WHITE, { map: T.settsTexture() });
  const gravel = toon(WHITE, { map: T.gravelTexture() });
  floor(-28, 29, -0.6, FRONT, toon(WHITE, { map: T.asphaltTexture() }), 4);
  floor(-28, -14.5, -9.2, -0.6, tiles, 4);
  floor(-14.5, 29, -10.6, -3.6, setts, 4);
  floor(-14.5, 29, -3.6, -0.6, tiles, 4);
  floor(-28, -14.5, -26, -9.2, gravel, 4);
  floor(-14.5, 33, -26, -10.6, gravel, 4);
  frontRail(-28, 29, FRONT);
  // the yellow kerb, and the line down the street
  k.box(57, 0.12, 0.3, 0.5, 0, -0.72, toon(C.brass2));
  for (let x = -27; x < 28; x += 3.2) k.decal(1.6, 0.12, x, 0.012, 1.25, toon(C.grey4));
  k.collide(0.5, -0.45, 58, 0.6);
  // the two ends of the square
  k.collide(-27.1, -5, 0.8, 12);
  k.collide(27.1, -5, 0.8, 12);
  // drains and a manhole
  for (const [x, z] of [
    [-12.4, -1.1],
    [7.2, -1.1],
    [18, -1.1],
  ]) {
    k.decal(0.9, 0.4, x, 0.015, z, toon(C.ink3));
    for (let i = 0; i < 4; i++) k.decal(0.08, 0.34, x - 0.3 + i * 0.2, 0.022, z, toon(C.grey1));
  }
  k.decal(1.0, 1.0, -0.8, 0.015, -2.4, toon(C.grey1));
  k.decal(0.8, 0.8, -0.8, 0.022, -2.4, toon(C.grey2));
  // fallen leaves, drifted against whatever stopped them
  {
    const r = rng(77);
    const inks = [C.wood5, C.wood6, C.brass1, C.wood4];
    for (const [cx, cz, n, spread] of [
      [-12.6, -2, 40, 1.6],
      [4.6, -1.6, 34, 1.4],
      [13.6, -1.8, 34, 1.6],
      [-24, -3, 30, 1.8],
      [23, -5, 60, 3.2],
      [-10, -8.6, 24, 2.4],
      [6, -8.8, 20, 2],
      [0, -4, 24, 6],
    ]) {
      for (let i = 0; i < n; i++)
        k.decal(
          0.16,
          0.1,
          cx + (r() - 0.5) * 2 * spread,
          0.02 + r() * 0.008,
          cz + (r() - 0.5) * spread,
          toon(inks[i % 4]),
          {
            rot: [0, 0, r() * 3],
          },
        );
    }
    if (evening) {
      // a shower came through at dusk
      const water = toon(C.blue0, { emissive: C.ink1 });
      for (const [x, z, w, d] of [
        [-16.5, -3.4, 2.4, 1.1],
        [-5.4, -5.6, 1.8, 0.9],
        [0.6, -1.9, 2.8, 0.8],
        [9.8, -3.6, 2.0, 1.0],
        [-9, 0.2, 3.4, 0.9],
        [6, 2.2, 4.2, 0.8],
      ]) {
        // a few overlapping pools, so no puddle has a straight edge
        for (let i = 0; i < 5; i++) {
          const pool = new THREE.CircleGeometry((d / 2) * (0.45 + r() * 0.5), 9).scale(1.5, 1, 1);
          pool.rotateX(-Math.PI / 2);
          k.add(pool, x + (i / 4 - 0.5) * w * 0.8, 0.028 + i * 0.001, z + (r() - 0.5) * d * 0.4, water, {
            cast: false,
          });
        }
        k.decal(w * 0.3, 0.06, x - w * 0.1, 0.038, z - d * 0.1, glow(C.blue2, 0.7));
      }
    }
  }

  // ======================================================================
  // Aldana's house, and the flats beside it
  // ======================================================================
  {
    const stone = toon(C.grey5);
    const slate = toon(C.ink5);
    const iron = toon(C.ink3);
    k.box(9, 7.5, 3, -19, 0, -10.7, toon(C.grey4));
    k.panel(9, 7.5, -19, 3.75, -9.18, B.painted(T.houseTexture(evening), true));
    k.box(9.4, 0.22, 0.5, -19, 7.42, -9.1, stone);
    // the long balcony on its corbels
    k.box(8.6, 0.16, 0.7, -19, 3.38, -8.86, stone);
    for (let x = -22.8; x <= -15; x += 1.9) k.box(0.16, 0.34, 0.45, x, 3.04, -8.96, stone);
    k.box(8.6, 0.07, 0.07, -19, 4.42, -8.55, iron);
    for (let x = -23.25; x <= -14.7; x += 0.3) k.box(0.045, 0.9, 0.045, x, 3.54, -8.55, iron, { cast: false });
    // the mansard with its two dormers
    k.box(9.2, 1.7, 0.2, -19, 7.62, -9.7, slate, { rot: [-0.42, 0, 0] });
    k.box(9.2, 0.14, 2.1, -19, 9.12, -11.1, slate);
    for (const x of [-21.4, -16.6]) {
      k.box(1.1, 0.95, 0.9, x, 7.75, -9.7, stone);
      k.panel(0.7, 0.6, x, 8.25, -9.23, evening ? glow(C.brass2, 1.1) : toon(C.blue1));
      k.box(1.35, 0.14, 1.1, x, 8.7, -9.72, slate);
    }
    k.box(3.1, 8.5, 3, -25.05, 0, -10.7, toon(C.wood6));
    k.panel(3, 8.5, -25.05, 4.25, -9.18, B.painted(T.flatsTexture(evening), true));
    k.box(3.3, 0.3, 0.5, -25.05, 8.4, -9.1, stone);
    k.collide(-20.75, -9.6, 12.5, 0.8);

    // the front garden behind its railing
    const lawn = toon(WHITE, { map: T.lawnTexture() });
    k.decal(5.6, 2.6, -23.8, 0.012, -7.8, lawn, { worldUV: [4, 4] });
    k.decal(2.4, 2.6, -15.8, 0.012, -7.8, lawn, { worldUV: [4, 4] });
    k.box(1.9, 0.14, 0.5, -19, 0, -8.95, toon(C.grey3));
    at(-24.0, -6.4, () => ironRail(k, -2.6, 2.6, 1.5));
    at(-15.6, -6.4, () => ironRail(k, -1.1, 1.1, 1.5));
    at(-14.5, -6.4, () => ironRail(k, 0, 2.8, 1.5), Math.PI / 2);
    k.collide(-24.0, -6.4, 5.4, 0.35);
    k.collide(-15.6, -6.4, 2.3, 0.35);
    k.collide(-14.5, -7.8, 0.35, 2.9);
    for (const x of [-21.0, -17.0]) at(x, -6.4, () => gatePillar(k));
    // both leaves stand open: somebody is expected
    at(-20.6, -6.45, () => gateLeaf(k, 1.6, 2.2), 1.5);
    at(-17.4, -6.45, () => gateLeaf(k, 1.6, 2.2), Math.PI - 1.5);
    for (const [x, seed] of [
      [-20.6, 4],
      [-17.4, 5],
    ])
      at(x, -8.6, () => S.pot(k, seed, 0.95));
    at(-25.2, -7.7, () => B.palmTree(k, 4.4));
    k.collide(-25.6, -8.7, 1.8, 1.8);
    at(-15.4, -8.0, () => S.pot(k, 12, 1.2));
    // the brass plate on the pillar
    B.board(k, "R. ALDANA", C.ink2, C.brass2, -17.0, 1.75, -6.04);
  }

  // ======================================================================
  // The cemetery
  // ======================================================================
  at(-2.85, -10.6, () => B.wall(k, 23.3, 4.2));
  k.collide(-2.85, -11.0, 23.3, 0.8);
  at(-2, -9.3, () => B.portico(k));
  for (const [x0, x1] of [
    [-14.4, -7.5],
    [3.5, 8.8],
  ]) {
    k.decal(x1 - x0, 1.4, (x0 + x1) / 2, 0.012, -9.9, toon(WHITE, { map: T.lawnTexture() }), { worldUV: [4, 4] });
    at(0, -9.2, () => B.hoops(k, x0, x1));
    k.collide((x0 + x1) / 2, -9.9, x1 - x0, 1.4);
    const r = rng(Math.abs(Math.floor(x0 * 7)));
    for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.7 + r() * 0.6)
      for (let i = 0; i < 5; i++)
        k.box(0.06, 0.45, 0.14, x + (r() - 0.5) * 0.4, 0, -9.9 + (r() - 0.5) * 0.6, toon(i % 2 ? C.green4 : C.green3), {
          rot: [(r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8],
        });
  }
  // the city of the dead behind the wall
  for (const [i, [x, z, w, h]] of [
    [-12.6, -12.8, 2.2, 4.3],
    [-9.6, -14.6, 1.8, 5.0],
    [-6.6, -13.0, 2.4, 3.8],
    [-3.2, -16.4, 2.6, 5.4],
    [0.6, -13.2, 2.0, 4.4],
    [3.6, -15.2, 2.4, 4.8],
    [6.8, -12.8, 1.9, 4.1],
    [-11, -18.5, 2.8, 5.2],
    [-1, -20, 2.4, 5.6],
    [6, -19, 2.6, 5.0],
  ].entries())
    at(x, z, () => B.vault(k, i + 3, w, h));
  at(-7.8, -12.4, () => B.angel(k, 4.5));
  at(5.2, -12.2, () => B.angel(k, 4.1));
  for (const [x, z, h] of [
    [-14, -15.5, 7.5],
    [-5, -18, 6.5],
    [2.4, -12.6, 6.8],
    [8.2, -16, 7.8],
    [-8, -21, 7],
  ])
    at(x, z, () => B.cypress(k, h));
  // trees behind the house
  for (const [x, z, seed] of [
    [-16, -15, 41],
    [-23, -16, 42],
  ])
    at(x, z, () => B.bareTree(k, seed, 8));

  // ======================================================================
  // The Pilar, its atrium, and the white house beyond
  // ======================================================================
  at(14.4, -10.6, () => B.pilar(k, evening));
  k.collide(14.6, -11.0, 11.4, 0.8);
  k.decal(11.2, 2.0, 14.6, 0.012, -9.6, tiles, { worldUV: [4, 4] });
  at(0, -8.6, () => B.churchRail(k, 9.0, 20.2, [14.2, 16.4]));
  k.collide(14.6, -8.8, 11.6, 0.5);
  k.collide(9.0, -9.8, 0.4, 2.4);
  // the atrium gate, closed for the hour
  for (let x = 14.35; x <= 16.3; x += 0.24) k.box(0.05, 1.25, 0.05, x, 0, -8.6, toon(C.ink4));
  k.box(2.2, 0.07, 0.07, 15.3, 1.2, -8.6, toon(C.brass1));
  {
    const roof = toon(C.red3);
    k.box(5, 4, 2.4, 22.8, 0, -12.2, toon(C.grey5));
    k.panel(5, 4, 22.8, 2, -10.98, B.painted(T.cloisterTexture(evening), true));
    k.box(5.3, 0.2, 2.2, 22.8, 4.2, -11.7, roof, { rot: [0.45, 0, 0] });
    for (let x = 20.4; x < 25.4; x += 0.45) k.box(0.1, 0.1, 2.2, x, 4.34, -11.68, toon(C.red2), { rot: [0.45, 0, 0] });
    k.box(3.4, 6.4, 2.4, 27, 0, -12.2, toon(C.wood6));
    k.panel(3, 6.4, 27, 3.2, -10.98, B.painted(T.flatsTexture(evening), true));
  }
  k.collide(23.8, -9.4, 7.2, 0.8);
  // the garden behind the church, which the camera looks over from the rail
  k.decal(24, 12, 20.6, 0.012, -18, toon(WHITE, { map: T.lawnTexture() }), { worldUV: [4, 4] });
  for (const [x, z, h] of [
    [10.6, -15, 4.6],
    [20.4, -14.4, 5.2],
    [28.6, -15.6, 4.4],
  ])
    at(x!, z!, () => B.cypress(k, h!));
  for (const [x, z, seed] of [
    [23.4, -17, 43],
    [13, -19, 44],
  ])
    at(x!, z!, () => B.bareTree(k, seed!, 6));

  // ======================================================================
  // The gran gomero and the café under it
  // ======================================================================
  at(24.4, -7.0, () => B.gomero(k));
  // a low rail keeps feet off its roots, on the side where the crown would hide them
  at(20.8, -8.1, () => ironRail(k, -1.5, 1.5, 0.7), Math.PI / 2);
  at(22.2, -6.6, () => ironRail(k, -1.4, 1.4, 0.7));
  k.collide(22.2, -8.1, 3.0, 3.2);
  at(21.3, -4.2, () => P.bench(k, 2.5));
  {
    const table = (x: number, z: number, turn: number) => {
      k.prop("cafeTable", x, 0, z, 0, { scale: 0.85, collide: true });
      k.prop("cafeChair", x - 0.85, 0, z, Math.PI / 2 + turn, { scale: 0.85 });
      k.prop("cafeChair", x + 0.85, 0, z, -Math.PI / 2 + turn, { scale: 0.85 });
      k.cyl(0.07, 0.05, 0.14, x + 0.16, 1.19, z + 0.1, toon(C.grey6), 7);
      k.cyl(0.12, 0.12, 0.02, x + 0.16, 1.18, z + 0.1, toon(C.grey5), 9);
    };
    table(16.4, -2.4, 0.3);
    table(19.6, -1.9, -0.4);
    table(24.6, -2.8, 0.1);
    // furled parasols wait for spring
    for (const x of [14.9, 26.0]) {
      k.cyl(0.05, 0.05, 2.9, x, 0, -3.3, toon(C.grey5), 6);
      k.cyl(0.06, 0.28, 1.5, x, 1.55, -3.3, toon(C.green3), 9);
      k.cyl(0.2, 0.24, 0.1, x, 2.05, -3.3, toon(C.grey6), 9);
      k.cyl(0.32, 0.4, 0.14, x, 0, -3.3, toon(C.ink4), 10);
      k.collide(x, -3.3, 0.7, 0.7);
    }
    // the café's board stands on the paving on its own two legs, by the terrace
    {
      const [x, z] = [18.1, -4.5];
      for (const s of [-1, 1]) {
        k.box(0.14, 2.0, 0.14, x + s * 1.2, 0, z, toon(C.wood5));
        k.box(0.3, 0.1, 0.75, x + s * 1.2, 0, z, toon(C.wood3));
      }
      k.box(2.4, 0.1, 0.12, x, 0.34, z, toon(C.wood4));
      B.board(k, ["CAFÉ", "GOMERO"], C.brass3, C.green1, x, 1.45, z + 0.14, { scale: 1.25 });
      k.collide(x, z, 2.6, 0.5);
    }
  }

  // ======================================================================
  // The fair, the kiosk and the pavement
  // ======================================================================
  at(-11.6, -6.4, () => B.kiosk(k, evening));
  at(-6.9, -6.4, () => B.stall(k, C.blue1, 61, "books"));
  B.board(k, "LIBROS", C.grey6, C.blue1, -7.45, 2.95, -6.3, { scale: 1.5 });
  at(5.6, -6.7, () => B.stall(k, C.red3, 62, "flowers"));
  at(11.7, -6.6, () => B.stall(k, C.green3, 63, "leather"));
  // behind the awnings are the sellers' crates: nobody else goes there
  for (const [x, w] of [
    [-6.9, 3.0],
    [5.6, 3.0],
    [11.7, 3.0],
  ]) {
    k.collide(x!, -7.9, w!, 1.3);
    for (let i = 0; i < 3; i++)
      k.box(0.62, 0.4 + (i % 2) * 0.22, 0.5, x! - 1.05 + i * 0.95, 0, -8.35, toon(i % 2 ? C.wood4 : C.wood5));
  }
  k.collide(-15.3, -3.6, 1.7, 1.0);
  // the pole the leather man ties his flag to
  k.cyl(0.05, 0.06, 3.6, 13.4, 0, -6.5, toon(C.grey3), 6);
  k.sphere(0.09, 13.4, 3.65, -6.5, toon(C.brass2));
  k.collide(13.4, -6.5, 0.2, 0.2);
  at(17.8, -6.9, () => B.peanutCart(k));
  at(8.8, -2.4, () => B.streetClock(k, evening));
  at(-15.3, -2.5, () => B.phoneBox(k, evening));
  at(-3.3, -1.25, () => B.busStop(k));
  at(-8.6, 0.35, () => B.taxi(k, evening));
  for (const [x, z] of [
    [-5.2, -1.4],
    [-13.6, -5.0],
    [3.9, -8.3],
    [-8.0, -8.3],
    [14.2, -4.4],
  ])
    at(x, z, () => S.lantern(k, evening));
  for (const [x, z, seed] of [
    [-13.1, -1.8, 11],
    [13.6, -1.7, 13],
    [-24.6, -2.6, 14],
  ])
    at(x, z, () => B.bareTree(k, seed));
  // planters along the kerb, as on Junín
  for (const x of [-21.5, -18.5, 1.5]) {
    k.box(2.0, 0.55, 0.6, x, 0, -1.25, toon(C.red2));
    k.box(2.1, 0.1, 0.7, x, 0.55, -1.25, toon(C.grey4));
    for (let i = 0; i < 7; i++)
      k.sphere(0.2, x - 0.75 + i * 0.25, 0.72, -1.25, toon(i % 2 ? C.green2 : C.green3), { squash: [1, 0.7, 1] });
    k.collide(x, -1.25, 2.1, 0.7);
  }

  // ======================================================================
  // People who are only passing
  // ======================================================================
  // the dog walker and her four
  extra(k, { who: "townwoman", x: 2.7, z: -3.9, yaw: -0.9, pose: "stand", recolor: [[C.red2, C.blue3]], head: -0.2 });
  for (const [x, z, turn, coat, size] of [
    [1.3, -3.2, Math.PI * 0.9, C.wood5, 1.15],
    [1.8, -2.5, -0.5, C.grey6, 0.85],
    [0.6, -4.3, Math.PI * 1.1, C.ink4, 1.0],
    [3.7, -2.9, 0.3, C.wood3, 0.75],
  ] as const) {
    at(x, z, () => B.dog(k, coat, size), turn);
    B.limb(k, [2.45, 1.55, -3.65], [x, 0.65 * size, z], 0.016, 0.016, toon(C.ink2), 3);
  }
  k.collide(1.5, -3.4, 2.4, 1.6);
  k.collide(3.6, -2.9, 0.8, 0.6);
  // the stallholders
  extra(k, { who: "oldman", x: -6.9, z: -7.6, yaw: 0.1, pose: "stand" });
  extra(k, { who: "youth", x: 11.6, z: -7.7, yaw: -0.2, pose: "stand" });
  if (!evening) {
    // somebody over a small coffee, and a couple by the church rail
    extra(k, { who: "youth", x: 15.55, z: -2.4, yaw: Math.PI / 2 - 0.4, pose: "sit" });
    for (const [who, x, z, yaw] of [
      ["townwoman", 12.4, -4.2, 2.7],
      ["cabbie", 13.3, -4.0, -2.9],
    ] as const) {
      extra(k, { who, x, z, yaw, pose: "stand" });
      k.collide(x, z, 0.7, 0.7);
    }
  }

  // ======================================================================
  // The sky, with the city under it
  // ======================================================================
  {
    const sky = new THREE.MeshBasicMaterial({ map: T.skyTexture(evening) });
    sky.color.setScalar(1.2);
    k.panel(80, 30, 0.5, 13, -25.6, sky);
  }

  // ======================================================================
  // Spots and spawns
  // ======================================================================
  k.spot("villa_door", -19, 2.4, -8.7, { reach: 3 });
  k.spot("phonebox", -15.3, 4.7, -1.9, { reach: 2.6 });
  k.spot("kiosk", -10.6, 0, -4.7, { face: 0.35, reach: 3 });
  k.spot("books", -6.9, 1.6, -5.6, { reach: 2.8 });
  k.spot("portico", -2, 3.4, -8.7, { reach: 3.4 });
  k.spot("busstop", -3.3, 2.6, -1.3, { reach: 2.6 });
  k.spot("taxi", -6.0, 0, -1.4, { face: -0.3, reach: 3 });
  k.spot("dogs", 2.0, 1.6, -3.4, { reach: 3.2 });
  k.spot("florist", 7.5, 0, -5.2, { face: -0.3, reach: 3 });
  k.spot("street_clock", 8.8, 3.5, -2.3, { reach: 2.8 });
  k.spot("flag", 12.9, 2.6, -6.1, { reach: 2.8 });
  // (a short reach: from the rail the whole cupola is in the frame)
  k.spot("church", 15.3, 3.0, -8.2, { reach: 2.4 });
  k.spot("cafe", 17.0, 1.7, -2.9, { reach: 2.8 });
  k.spot("bench", 21.3, 1.4, -3.9, { reach: 2.6 });
  k.spot("gomero", 24.4, 2.6, -5.6, { reach: 2.8 });

  // ======================================================================
  // Light
  // ======================================================================
  const aim = v(0, 0, -6);
  // by day a low July sun from the north-east, long shadows across the paving
  const from = (evening ? v(-0.35, 0.72, 0.6) : v(0.68, 0.46, 0.56)).normalize();
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(from, 48),
    target: aim,
    color: evening ? "#7f9fe0" : "#ffd29a",
    intensity: evening ? 0.75 : 2.7,
    distance: 0,
    decay: 0,
    angle: 0.66,
    shadow: true,
  });
  const lamp = (x: number, y: number, z: number, intensity: number, distance: number, seed: number, shadow = false) =>
    k.lights.push({
      kind: "point",
      pos: v(x, y, z),
      color: "#ffc27a",
      intensity,
      distance,
      decay: 1.5,
      shadow,
      flicker: "bulb",
      seed,
    });
  if (evening) {
    lamp(-19, 3.0, -5.6, 16, 11, 1, true);
    lamp(-11.6, 2.6, -5.2, 10, 8, 2);
    lamp(-6.4, 4.0, -7.6, 13, 10, 3);
    lamp(2.4, 4.0, -7.6, 13, 10, 4);
    lamp(8.8, 4.3, -1.8, 11, 9, 5);
    lamp(15.3, 3.2, -8.0, 9, 9, 6);
    lamp(14.2, 4.2, -4.0, 12, 10, 7);
    lamp(21.6, 3.4, -2.8, 9, 8, 8);
  } else {
    lamp(-19, 2.6, -8.0, 5, 6, 1);
    lamp(17.5, 2.4, -3.6, 4, 7, 2);
  }

  // ======================================================================
  // What moves
  // ======================================================================
  const group = k.build();

  const busKit = new Kit();
  B.colectivo(busKit, evening);
  const bus = busKit.build();
  bus.position.set(40, 0, 2.15);
  group.add(bus);

  const flagMat = toon(WHITE, { map: T.flagTexture(), side: THREE.DoubleSide, emissive: C.blue0 });
  const flags: THREE.Group[] = [];
  for (const [x, y, z, w] of [
    [-16.2, 4.45, -8.47, 2.0],
    [12.4, 3.5, -6.45, 1.9],
  ]) {
    const hang = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.62), flagMat);
    cloth.position.y = -w * 0.31;
    hang.position.set(x, y, z);
    hang.add(cloth);
    flags.push(hang);
    group.add(hang);
  }

  const pigeons: THREE.Group[] = [];
  for (const [x, z, turn] of [
    [-3.4, -5.4, 0.4],
    [-2.3, -6.1, 2.4],
    [-0.4, -5.0, 4.2],
    [0.9, -6.6, 1.1],
    [-4.6, -3.3, 5.4],
    [6.4, -3.6, 3.2],
    [-16.6, -2.8, 0.2],
  ]) {
    const one = new Kit();
    S.pigeon(one, 0);
    const bird = one.build();
    bird.position.set(x, 0, z);
    bird.rotation.y = turn;
    bird.userData = { x, z, turn };
    pigeons.push(bird);
    group.add(bird);
  }

  const leafGeo = new THREE.PlaneGeometry(0.15, 0.1);
  const leaves: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(leafGeo, toon([C.wood6, C.brass2, C.wood5][i % 3], { side: THREE.DoubleSide }));
    leaf.layers.set(NO_OUTLINE);
    leaves.push(leaf);
    group.add(leaf);
  }

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: -8.4, z: -2.0, yaw: Math.PI },
      gate: { x: -19, z: -4.6, yaw: 0 },
    },
    // (far enough back that the church's cupola is whole from the atrium rail)
    cameraBounds: { minX: -13, maxX: 14, minZ: -13, maxZ: -4.6 },
    ambience: "buenos_street",
    fill: evening
      ? { sky: "#34437a", ground: "#231a32", intensity: 2.1 }
      : { sky: "#a0a6c8", ground: "#5c484a", intensity: 2.5 },
    views: { arrival: { pos: v(0, 11, 32), target: v(0, 4.8, -10), fov: 32 } },
    smoke: [v(17.5, 1.6, -6.9)],
    animate: (t) => {
      // the 60 comes by twice a minute
      const u = (t + 4) % 31;
      bus.visible = u < 8;
      bus.position.x = 40 - u * 10;
      flags.forEach((f, i) => {
        f.rotation.x = -0.12 - 0.1 * Math.sin(t * 1.7 + i * 2);
        f.rotation.z = 0.025 * Math.sin(t * 2.9 + i);
      });
      pigeons.forEach((p, i) => {
        const home = p.userData as { x: number; z: number; turn: number };
        const step = Math.floor(t * 0.4 + i * 0.37);
        const turn = home.turn + Math.sin(step * 2.3 + i) * 0.9;
        p.rotation.y = turn;
        p.rotation.z = -Math.max(0, Math.sin(t * 5 + i * 1.9)) * 0.4;
        p.position.x = home.x + Math.sin(step * 1.7 + i) * 0.3;
        p.position.z = home.z + Math.cos(step * 1.3 + i) * 0.25;
      });
      leaves.forEach((leaf, i) => {
        const w = (t * 0.07 + i * 0.137) % 1;
        leaf.position.set(
          25 - w * 16 - (i % 5) * 7,
          Math.max(0.05, 5.5 - w * 7 + Math.sin(t * 2 + i) * 0.25),
          -6 + (i % 4) * 1.4 + Math.sin(t + i) * 0.4,
        );
        leaf.rotation.set(t * 2 + i, t * 1.3 + i * 2, i);
      });
    },
  };
};
