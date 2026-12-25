/**
 * ch05 — the square before the Recoleta cemetery, Buenos Aires, July 2006, a
 * winter afternoon under open sky. From the left: Aldana's house behind its
 * garden gate; the cemetery wall with the Doric gate and the oval lawn before
 * it; the church of Nuestra Señora del Pilar, set back; the great rubber tree in
 * its railed ring, and the café corner with the clock and the red telephone box.
 * The order and the kinds of thing are the real square's, looking west from the
 * street; the distances are not. The house, the café and everyone in the square
 * are invented; sources in docs/reference/buenosaires.md.
 *
 * Variant: any name containing "evening" has the lamps lit and the paving wet.
 */
import { OUTDOORS } from "./outdoors";
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/layers";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import * as B from "./buenos-street-parts";
import * as T from "./buenos-street-textures";
import type { ModelId } from "../engine/models";
import { extra } from "./court-people";
import * as P from "./props";
import { shell } from "./shell";
import * as S from "./square-parts";
import { gateLeaf, gatePillar, ironRail } from "./villa-kit";

const FRONT = 3;
const WHITE = "#ffffff";

/** The eastern end of the square, and what stands where. */
const EAST = 31.4;
const GATE = -5.2;
const PILAR = 9.4;
const TREE = { x: 19, z: -5.3 };
/** Where the pavement stops; the street runs from here to the cut edge. */
const KERB = 0.1;
/** The middle of the 60 when its nose is at the post. */
const STOP = -3.8;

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
  const pink = toon(WHITE, { map: T.pinkTiles() });
  const setts = toon(WHITE, { map: T.settsTexture() });
  const gravel = toon(WHITE, { map: T.gravelTexture() });
  const grass = toon(WHITE, { map: T.lawnTexture() });
  floor(-28, EAST, KERB, FRONT, toon(WHITE, { map: T.roadTexture() }), 16);
  floor(-28, -14.5, -9.2, KERB, tiles, 4);
  floor(-14.5, 11, -3.3, KERB, tiles, 4);
  floor(11, EAST, -3.3, KERB, pink, 4);
  floor(-14.5, 22.6, -11.8, -3.3, setts, 4);
  floor(22.6, EAST, -11.8, -3.3, pink, 4);
  floor(-28, -14.5, -26, -9.2, gravel, 4);
  floor(-14.5, 35, -26, -11.8, gravel, 4);
  frontRail(-28, EAST, FRONT);
  // the kerb: granite, its face and lip painted yellow and worn where wheels rub
  k.box(EAST + 28, 0.1, 0.34, (EAST - 28) / 2, 0, KERB - 0.1, toon(C.grey3));
  for (let x = -27.5, i = 0; x < EAST - 1; x += 2.1, i++)
    if (i % 7 !== 3) k.box(1.96, 0.13, 0.35, x + 0.6, 0, KERB - 0.09, toon(i % 5 === 2 ? C.brass1 : C.brass2));
  k.collide((EAST - 28) / 2, KERB + 0.15, EAST + 30, 0.6);
  // the two ends of the square
  k.collide(-27.1, -5, 0.8, 12);
  k.collide(EAST - 0.1, -5, 0.8, 12);
  // drains and a manhole
  for (const [x, z] of [
    [-9.6, -0.4],
    [6.9, -0.4],
    [18, -0.4],
  ]) {
    k.decal(0.9, 0.4, x, 0.015, z, toon(C.ink3));
    for (let i = 0; i < 4; i++) k.decal(0.08, 0.34, x - 0.3 + i * 0.2, 0.022, z, toon(C.grey1));
  }
  k.decal(1.0, 1.0, 0.8, 0.015, -2.4, toon(C.grey1));
  k.decal(0.8, 0.8, 0.8, 0.022, -2.4, toon(C.grey2));
  // fallen leaves, drifted against whatever stopped them; the rubber tree's are big and brown
  {
    const r = rng(77);
    const inks = [C.wood5, C.wood6, C.brass1, C.wood4];
    for (const [cx, cz, n, spread, size] of [
      [-8.4, -1.1, 40, 1.6, 1],
      [8.2, -1.0, 34, 1.5, 1],
      // plane and ash leaves blown into the gutter
      [-20, 0.4, 60, 6, 1.2],
      [-2, 0.4, 70, 8, 1.2],
      [16, 0.4, 70, 9, 1.2],
      [-24, -3, 30, 1.8, 1],
      [TREE.x - 1, TREE.z + 3, 70, 4.6, 1.5],
      [TREE.x - 5, TREE.z, 40, 2.4, 1.5],
      [-12, -8.6, 24, 2.4, 1],
      [1, -8.4, 20, 2, 1],
      [0, -4, 24, 6, 1],
    ]) {
      for (let i = 0; i < n!; i++)
        k.decal(
          0.16 * size!,
          0.1 * size!,
          cx! + (r() - 0.5) * 2 * spread!,
          0.02 + r() * 0.008,
          cz! > 0 ? KERB + 0.1 + r() * r() * 1.2 : Math.min(-0.2, cz! + (r() - 0.5) * spread!),
          toon(inks[i % 4]),
          { rot: [0, 0, r() * 3] },
        );
    }
    // by day the shade of the great crown, full of holes, and the long shadows of the
    // bare plane trees on the near side of the street
    if (!evening) {
      const cast = (map: THREE.Texture) => toon(WHITE, { map, transparent: true, opacity: 0.99 });
      k.decal(17, 7, TREE.x - 1.2, 0.034, -3.7, cast(T.dappleTexture()));
      k.decal(56, 7, 0, 0.032, -0.5, cast(T.planeShadows()));
    }
    if (evening) {
      // a shower came through at dusk
      const water = toon(C.blue0, { emissive: C.ink1 });
      for (const [x, z, w, d] of [
        [-16.5, -3.4, 2.4, 1.1],
        [-4.4, -7.4, 1.8, 0.9],
        [0.6, -1.9, 2.8, 0.8],
        [9.8, -3.6, 2.0, 1.0],
        [-7, 1.4, 3.4, 0.9],
        [6, 2.2, 4.2, 0.8],
        [23.4, -1.1, 2.2, 0.8],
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
  at(-5.6, -10.6, () => B.wall(k, 17.8, 4.4));
  k.collide(-5.6, -11.0, 17.8, 0.8);
  at(GATE, -9.3, () => B.portico(k));
  for (const [x0, x1] of [
    [-14.3, GATE - 5.6],
    [GATE + 5.6, 3.2],
  ]) {
    k.decal(x1 - x0, 1.3, (x0 + x1) / 2, 0.012, -9.9, grass, { worldUV: [4, 4] });
    B.hoopFence(k, [
      [x0, -9.2],
      [x1, -9.2],
    ]);
    k.collide((x0 + x1) / 2, -9.9, x1 - x0, 1.4);
    for (let x = x0 + 0.5, i = 0; x < x1 - 0.3; x += 0.8, i++) B.agapanthus(k, x, -9.9, 0.9, i + 3);
  }
  // the oval lawn before the gate
  at(GATE, -5.05, () => {
    B.lawn(k, 4.9, 1.3);
    for (const [x, z, s, i] of [
      [-3.2, 0.1, 1.2, 21],
      [-1.9, -0.45, 1.0, 22],
      [2.0, -0.4, 1.1, 23],
      [3.3, 0.15, 1.2, 24],
    ])
      B.agapanthus(k, x!, z!, s!, i!);
    B.pansies(k, 0, 0.45, 3.4, 0.5, 31);
  });
  // the city of the dead behind the wall
  for (const [i, [x, z, w, h]] of [
    [-12.6, -12.8, 2.2, 4.3],
    [-9.8, -14.6, 1.8, 5.4],
    [-7.4, -13.0, 2.4, 3.8],
    [-4.4, -16.4, 2.6, 5.8],
    [-1.6, -13.2, 2.0, 4.6],
    [1.2, -15.2, 2.4, 5.2],
    [-11, -18.5, 2.8, 5.4],
    [-2, -20, 2.4, 6.0],
    [3.6, -19, 2.6, 5.4],
  ].entries())
    at(x, z, () => B.vault(k, i + 3, w, h));
  at(-8.6, -12.4, () => B.angel(k, 4.6));
  at(0.2, -12.2, () => B.angel(k, 4.3));
  for (const [x, z, h] of [
    [-14, -15.5, 7.5],
    [-6, -18, 6.8],
    [-10.4, -21, 7],
  ])
    at(x, z, () => B.cypress(k, h));
  // trees behind the house
  for (const [x, z, seed] of [
    [-16, -15, 41],
    [-23, -16, 42],
  ])
    at(x, z, () => B.bareTree(k, seed, 8));

  // ======================================================================
  // The Pilar, set back behind its atrium, and the convent beside it
  // ======================================================================
  // the dark tree that always stands between the gate and the church
  at(3.2, -12.4, () => B.evergreen(k, 5.4, 88));
  k.box(3.2, 2.4, 0.5, 4.2, 0, -11.2, toon(WHITE, { map: T.limeTexture() }), { worldUV: [4, 4] });
  k.box(3.4, 0.16, 0.7, 4.2, 2.4, -11.2, toon(C.red3));
  k.collide(4.2, -11.0, 3.2, 0.8);
  at(PILAR, -12.4, () => B.pilar(k, evening));
  k.collide(PILAR, -12.6, 11.4, 0.8);
  // two lawns and the path to the door
  k.decal(3.4, 3.2, PILAR - 2.6, 0.012, -10.4, grass, { worldUV: [4, 4] });
  k.decal(3.4, 3.2, PILAR + 4.2, 0.012, -10.4, grass, { worldUV: [4, 4] });
  k.decal(3.0, 3.6, PILAR + 0.9, 0.012, -10.5, tiles, { worldUV: [4, 4] });
  B.pansies(k, PILAR - 2.6, -9.6, 2.6, 0.5, 32);
  B.pansies(k, PILAR + 4.2, -9.6, 2.6, 0.5, 33);
  at(0, -8.6, () => B.churchRail(k, 3.5, 15.4, [PILAR - 0.2, PILAR + 2.0]));
  k.collide(9.4, -8.8, 12.2, 0.5);
  // the atrium gate, closed for the hour
  for (let x = PILAR - 0.05; x <= PILAR + 1.9; x += 0.24) k.box(0.05, 1.25, 0.05, x, 0, -8.6, toon(C.ink4));
  k.box(2.2, 0.07, 0.07, PILAR + 0.9, 1.2, -8.6, toon(C.brass1));
  {
    const roof = toon(C.red3);
    k.box(6.4, 3.6, 2.4, 18.8, 0, -13.0, toon(C.grey5));
    k.panel(6.4, 3.6, 18.8, 1.8, -11.78, B.painted(T.cloisterTexture(evening), true));
    k.box(6.7, 0.2, 2.3, 18.8, 3.8, -12.5, roof, { rot: [0.45, 0, 0] });
    for (let x = 15.7; x < 22.1; x += 0.45) k.box(0.1, 0.1, 2.3, x, 3.95, -12.48, toon(C.red2), { rot: [0.45, 0, 0] });
  }
  k.collide(19.2, -10.0, 7.6, 0.8);
  k.decal(7, 2.2, 19.2, 0.012, -10.8, grass, { worldUV: [4, 4] });
  B.hoopFence(k, [
    [15.6, -9.6],
    [22.8, -9.6],
  ]);
  // the garden behind the church, which the camera looks over from the rail
  k.decal(24, 10, 18, 0.013, -19, grass, { worldUV: [4, 4] });
  for (const [x, z, h] of [
    [15.0, -15, 5.2],
    [13.4, -17, 4.6],
  ])
    at(x!, z!, () => B.cypress(k, h!));
  at(16.2, -14.6, () => B.datePalm(k, 9.4, 5));
  at(13.0, -16.6, () => B.datePalm(k, 7.6, 6));

  // ======================================================================
  // The gran gomero, and the café corner behind it
  // ======================================================================
  const crownKit = new Kit();
  k.push(TREE.x, 0, TREE.z);
  crownKit.push(TREE.x, 0, TREE.z);
  B.gomero(k, crownKit);
  crownKit.pop();
  k.pop();
  at(13.7, -4.9, () => P.bench(k, 2.4));
  at(27.4, -7.7, () => B.cafeCorner(k, evening));
  k.collide(27.4, -8.2, 8, 1.4);
  {
    const table = (x: number, z: number, turn: number) => {
      k.prop("cafeTable", x, 0, z, 0, { scale: 0.85, collide: true });
      k.cyl(0.5, 0.5, 0.03, x, 1.19, z, toon(C.grey6), 14);
      k.prop("cafeChair", x - 0.85, 0, z, Math.PI / 2 + turn, { scale: 0.85 });
      k.prop("cafeChair", x + 0.85, 0, z, -Math.PI / 2 + turn, { scale: 0.85 });
      k.cyl(0.07, 0.05, 0.14, x + 0.16, 1.22, z + 0.1, toon(C.grey6), 7);
      k.cyl(0.12, 0.12, 0.02, x + 0.16, 1.22, z + 0.1, toon(C.grey5), 9);
    };
    table(26.9, -3.0, 0.3);
    table(29.5, -2.5, -0.4);
    table(26.4, -5.4, 0.1);
    table(29.2, -5.0, -0.2);
    // furled parasols wait for spring
    for (const [x, z] of [
      [28.2, -4.0],
      [25.0, -5.9],
      [30.6, -3.9],
    ]) {
      k.cyl(0.05, 0.05, 2.9, x, 0, z, toon(C.grey5), 6);
      k.cyl(0.06, 0.28, 1.5, x, 1.55, z, toon(C.ink3), 9);
      k.cyl(0.2, 0.24, 0.1, x, 2.05, z, toon(C.grey6), 9);
      k.cyl(0.32, 0.4, 0.14, x, 0, z, toon(C.ink4), 10);
      k.collide(x, z, 0.6, 0.6);
    }
    // boxes of shrubs mark off the terrace from the square
    at(24.3, -5.2, () => B.planter(k, 2.2, 51), Math.PI / 2);
  }
  // the clock and the red box stand together on the corner
  at(22.8, -3.4, () => B.streetClock(k, evening));
  at(24.5, -2.95, () => B.phoneBox(k, evening));
  for (const x of [20.6, 21.6, 22.6, 26.2, 27.2]) B.bollard(k, x, -0.5);

  // ======================================================================
  // The fair, the kiosk and the pavement
  // ======================================================================
  at(-12.7, -5.6, () => B.kiosk(k, evening));
  at(6.9, -6.8, () => B.stall(k, C.blue1, 61, "books"));
  B.board(k, "LIBROS", C.grey6, C.blue1, 6.4, 2.95, -6.7, { scale: 1.5 });
  // the flower stand keeps close to the gate, where its trade is
  at(2.6, -6.7, () => B.stall(k, C.red3, 62, "flowers"));
  at(11.6, -6.7, () => B.stall(k, C.green3, 63, "leather"));
  // behind the awnings are the sellers' crates: nobody else goes there
  for (const [x, w] of [
    [2.6, 2.8],
    [6.9, 3.0],
    [11.6, 2.8],
  ]) {
    k.collide(x!, -7.9, w!, 1.1);
    for (let i = 0; i < 3; i++)
      k.box(0.62, 0.4 + (i % 2) * 0.22, 0.5, x! - 1.05 + i * 0.95, 0, -8.15, toon(i % 2 ? C.wood4 : C.wood5));
  }
  // the pole the leather man ties his flag to
  k.cyl(0.05, 0.06, 3.6, 10.05, 0, -6.4, toon(C.grey3), 6);
  k.sphere(0.09, 10.05, 3.65, -6.4, toon(C.brass2));
  k.collide(10.05, -6.4, 0.2, 0.2);
  at(14.9, -7.6, () => B.peanutCart(k));
  at(-6.4, -0.55, () => B.busStop(k));
  // the rank: two cabs waiting
  at(-12.0, 0.92, () => B.taxi(k, evening));
  at(-17.6, 0.92, () => B.taxi(k, evening));
  at(-16.0, -0.9, () => B.buzon(k));
  for (const [x, z] of [
    [-14.0, -8.4],
    [GATE - 6, -8.2],
    [GATE + 6, -8.2],
    [10.7, -0.6],
    [15.6, -1.0],
    [10.7, -3.9],
  ])
    at(x, z, () => S.lantern(k, evening));
  for (const [x, z, seed] of [
    [-8.5, -0.9, 11],
    [8.8, -0.9, 13],
    [-24.6, -0.9, 14],
  ])
    at(x, z, () => B.bareTree(k, seed));
  // brick planters along the kerb, as on Junín
  for (const x of [-21.2, 2.4, 12.2]) {
    const z = -0.6;
    k.box(2.0, 0.55, 0.6, x, 0, z, toon(C.red2));
    k.box(2.1, 0.1, 0.7, x, 0.55, z, toon(C.grey4));
    for (let i = 0; i < 7; i++)
      k.sphere(0.2, x - 0.75 + i * 0.25, 0.72, z, toon(i % 2 ? C.green2 : C.green3), { squash: [1, 0.7, 1] });
    k.collide(x, z, 2.1, 0.7);
  }

  // ======================================================================
  // People who are only passing
  // ======================================================================
  // the dog walker before the gate, with the morning's whole round on her hand
  const hand = [-0.75, 1.55, -1.75] as const;
  extra(k, { who: "townwoman", x: -0.5, z: -1.9, yaw: -1.3, pose: "stand", recolor: [[C.red2, C.blue3]], head: -0.2 });
  for (const [x, z, turn, coat, size] of [
    [-1.8, -1.1, Math.PI * 0.95, C.wood5, 1.15],
    [-1.9, -2.3, Math.PI * 1.08, C.ink4, 1.0],
    [-2.9, -1.6, Math.PI, C.grey6, 0.95],
    [-3.3, -0.9, Math.PI * 1.1, C.wood3, 0.8],
    [-3.2, -2.4, Math.PI * 0.9, C.wood6, 1.1],
    [-4.3, -1.7, Math.PI * 1.02, C.grey2, 0.85],
  ] as const) {
    at(x, z, () => B.dog(k, coat, size), turn);
    B.limb(k, [...hand], [x + 0.3 * size, 0.7 * size, z], 0.016, 0.016, toon(C.ink2), 3);
  }
  k.collide(-2.5, -1.65, 4.6, 1.8);
  // the stallholders
  extra(k, { who: "oldman", x: 6.9, z: -7.8, yaw: 0.1, pose: "stand" });
  extra(k, { who: "youth", x: 11.5, z: -7.8, yaw: -0.2, pose: "stand" });
  if (!evening) {
    // somebody over a small coffee; a paper read on the bench by the railing
    extra(k, { who: "youth", x: 26.05, z: -3.0, yaw: Math.PI / 2 - 0.4, pose: "sit" });
    at(-24.0, -5.3, () => P.bench(k, 2.4));
    extra(k, { who: "oldman", x: -24.4, z: -5.2, yaw: 0.15, pose: "desk", recolor: [[C.grey4, C.wood3]] });
    k.box(0.8, 0.56, 0.03, -24.32, 1.75, -4.45, toon(C.grey6), { rot: [-0.5, 0.15, 0] });
    const passers: [ModelId, number, number, number, [string, string][]][] = [
      // the tree has its admirers, the gate its visitors, the flowers a customer
      ["townwoman", 11.9, -3.4, 2.2, []],
      ["cabbie", 12.8, -3.2, -2.6, []],
      [
        "townwoman",
        -7.6,
        -7.5,
        2.7,
        [
          [C.red2, C.grey5],
          [C.ink1, C.wood4],
        ],
      ],
      [
        "youth",
        -6.7,
        -7.7,
        -2.9,
        [
          [C.green3, C.red3],
          [C.green2, C.red2],
        ],
      ],
      ["oldman", 1.7, -5.2, 2.9, [[C.grey4, C.blue2]]],
      // a couple out walking, a mother and child on their way to the gate
      ["oldman", -22.3, -3.0, 1.25, []],
      [
        "townwoman",
        -21.5,
        -2.4,
        1.4,
        [
          [C.red2, C.wood5],
          [C.ink1, C.grey4],
        ],
      ],
      ["townwoman", -15.6, -3.3, 1.2, [[C.red2, C.green2]]],
      ["child", -14.8, -2.9, 1.3, []],
    ];
    for (const [who, x, z, yaw, recolor] of passers) {
      extra(k, { who, x, z, yaw, pose: "stand", recolor });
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
  k.spot("phonebox", 24.5, 4.7, -2.3, { reach: 2.6 });
  k.spot("kiosk", -10.5, 0, -3.8, { face: 0.35, reach: 3 });
  k.spot("books", 6.9, 1.6, -5.9, { reach: 2.8 });
  k.spot("portico", GATE, 3.4, -8.7, { reach: 3.4 });
  k.spot("busstop", -6.4, 2.6, -0.6, { reach: 2.6 });
  k.spot("taxi", -13.7, 0, -0.95, { face: -0.3, reach: 3 });
  k.spot("dogs", -2.6, 1.6, -1.9, { reach: 3.2 });
  k.spot("florist", 4.5, 0, -5.3, { face: -0.3, reach: 3 });
  k.spot("street_clock", 22.8, 3.5, -3.2, { reach: 2.8 });
  k.spot("flag", 11.0, 2.6, -6.2, { reach: 2.8 });
  // (a short reach: from the rail the whole cupola is in the frame)
  k.spot("church", PILAR + 0.9, 3.0, -8.2, { reach: 2.4 });
  k.spot("cafe", 27.7, 1.7, -3.4, { reach: 2.8 });
  k.spot("bench", 13.7, 1.4, -4.6, { reach: 2.6 });
  k.spot("gomero", TREE.x, 2.6, TREE.z + 2.2, { reach: 2.8 });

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
    lamp(-12.7, 2.6, -4.4, 10, 8, 2);
    lamp(GATE - 5.6, 4.0, -7.4, 13, 10, 3);
    lamp(GATE + 5.6, 4.0, -7.4, 13, 10, 4);
    lamp(-6.6, 3.8, 0.4, 5, 6, 10);
    lamp(PILAR + 0.9, 3.2, -8.8, 12, 11, 6);
    lamp(10.7, 4.2, -3.6, 12, 10, 7);
    lamp(15.6, 4.0, -2.2, 12, 10, 8);
    lamp(23.4, 4.2, -2.6, 11, 9, 5);
    lamp(27.4, 2.8, -6.0, 14, 9, 9);
  } else {
    lamp(-19, 2.6, -8.0, 5, 6, 1);
    lamp(27.4, 2.4, -6.4, 4, 7, 2);
  }

  // ======================================================================
  // What moves
  // ======================================================================
  const group = k.build();

  // the dome of the rubber tree hangs over the square only when seen from outside it
  const crown = crownKit.build();
  crown.traverse((o) => (o.castShadow = false));
  crown.visible = false;
  group.add(crown);

  const vehicle = (build: (kit: Kit, night: boolean) => void, z: number) => {
    const kit = new Kit();
    build(kit, evening);
    const body = kit.build();
    body.position.set(40, 0, z);
    group.add(body);
    return body;
  };
  const bus = vehicle(B.colectivo, 2.25);
  const cab = vehicle(B.taxi, 2.3);

  const flagMat = toon(WHITE, { map: T.flagTexture(), side: THREE.DoubleSide, emissive: C.blue0 });
  const flags: THREE.Group[] = [];
  for (const [x, y, z, w] of [
    [-16.2, 4.45, -8.47, 2.0],
    [11.05, 3.5, -6.35, 1.9],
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
    [-1.4, -7.4, 0.4],
    [-3.3, -7.1, 2.4],
    [0.9, -5.0, 4.2],
    [1.0, -7.0, 1.1],
    [-5.4, -2.9, 5.4],
    [10.4, -2.6, 3.2],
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
      default: { x: -11.4, z: -2.0, yaw: 2.2 },
      gate: { x: -19, z: -4.6, yaw: 0 },
    },
    // (far enough back that the church's cupola is whole from the atrium rail)
    camera: OUTDOORS,
    cameraBounds: { minX: -13, maxX: 16.4, minZ: -13, maxZ: -4.6 },
    ambience: "buenos_street",
    fill: evening
      ? { sky: "#3b4468", ground: "#261c30", intensity: 2.1 }
      : { sky: "#a0a6c8", ground: "#5c484a", intensity: 2.5 },
    views: { arrival: { pos: v(3.4, 8.6, 31), target: v(2.6, 5.7, -10), fov: 34 } },
    smoke: [v(14.6, 1.6, -7.6)],
    animate: (t) => {
      crown.visible = rig.view !== null;
      // the 60 pulls in at its stop, waits, and goes on; a cab follows. From the
      // arrival view a standing bus would hide the gate, so there only the cab passes
      const u = (t + 9) % 34;
      const [arrive, wait, leave] = [5, 17, 22];
      bus.visible = u < leave && rig.view === null;
      if (u < arrive) bus.position.x = STOP + (40 - STOP) * (1 - u / arrive) ** 2;
      else if (u < wait) bus.position.x = STOP;
      else bus.position.x = STOP - (45 + STOP) * Math.min(1, (u - wait) / (leave - wait)) ** 2;
      cab.visible = u > 24;
      cab.position.x = 38 - (u - 24) * 8.5;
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
