/**
 * ch05 — the square before the Recoleta cemetery, Buenos Aires, July 2006, a
 * winter afternoon under open sky.
 * From the left: Aldana's house behind its garden railing; Junín coming in
 * between flats and the cemetery wall, with the number 60 on it; the Doric gate
 * behind its oval lawn; the church of Nuestra Señora del Pilar, set back; the
 * great rubber tree, which one walks beneath; Quintana running off beside the
 * café corner with the clock and the red telephone box. The lawns rise and fall
 * and have paths between them. The order and the kinds of thing are the real
 * square's; the distances between them are not. The house, the café and everyone
 * in the square are invented; sources in docs/reference/buenosaires.md.
 *
 * What moves: one west wind takes the leaves, the flags and the hems of the
 * awnings; the shade of the great tree stirs on the ground with single beams in
 * it; now and then a cloud, and a few parakeets between the cemetery and the tree.
 *
 * Variant: any name containing "evening" has the lamps lit and the paving wet.
 */
import * as THREE from "three";
import type { FxDef, SetBuilder } from "../core/types";
import { applyFrame, basePose, makeFrame, STRIDE, walk } from "../engine/animate";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { makeCharacter, type ModelId } from "../engine/models";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";
import * as B from "./buenos-street-parts";
import * as T from "./buenos-street-textures";
import { extra } from "./court-people";
import { OUTDOORS } from "./outdoors";
import * as P from "./props";
import { gateLeaf, gatePillar, ironRail } from "./villa-kit";

const WHITE = "#ffffff";
/** What a lamp makes of damp air. */
const LAMP = "#ffa850";

/**
 * The whole square is planned at life size and set out at this share of it. Houses, landmarks, lawns, streets and
 * the sky all follow this one number; people, stalls, benches and signs do not
 * (`real` below), and traffic has a size of its own.
 */
const SCALE = 0.75;
/** Traffic, against its true size: a cab 6.5 long, the 60 seventeen. */
const TRAFFIC = 0.9;

// The plan. The square is walked from x -60 to 62 and z -36 to 8 of it.
const HOUSE = { x: -52, z: -21 };
const GATE = { x: -5, z: -33.4, scale: 2.9 };
const PILAR = { x: 28.5, z: -46, scale: 2.25 };
const TREE = { x: 44, z: -4 };
/** Junín's carriageway, and Quintana's. */
const JUNIN = [-41.5, -30.5] as const;
const QUINTANA = [45.5, 55.5] as const;
/** Where the ground, and with it the world, ends behind everything. */
const FAR = -97;

/** The open lawns, that one can walk over: [x, z, half width, half depth, height]. */
const MOUNDS = [
  [-3, -5.2, 13, 5.8, 1.6],
  [-46, -0.8, 8, 4.8, 0.9],
  [20.5, 1.2, 7, 4.6, 0.9],
] as const;

/** What the shower at dusk left standing: [x, z, width, depth]. */
const PUDDLES = [
  [-27, -4, 5, 1.8],
  [-52, -8, 4, 1.4],
  [-14, -15.6, 6, 1.6],
  [8, -13, 5, 1.6],
  [22, 5, 5, 1.6],
  [-37, -22, 5, 2.4],
  [47, -5, 4, 1.4],
  [4, -29, 5, 1.5],
] as const;

/** The lie of the plan at (x, z) of it. */
const lie = (x: number, z: number) => {
  let y = 0;
  for (const [cx, cz, rx, rz, h] of MOUNDS) {
    const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2;
    if (d < 1) y = Math.max(y, h * (1 - d) ** 1.5);
  }
  return y;
};
/** The same on the ground itself. */
const heightAt = (x: number, z: number) => lie(x / SCALE, z / SCALE) * SCALE;

export const buildBuenosStreet: SetBuilder = (variant) => {
  const evening = variant.includes("evening");
  const k = new Kit();
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // from here on, coordinates are the plan's
  k.push(0, 0, 0, 0, SCALE);
  const at = (x: number, z: number, build: () => void, turn = 0, scale = 1) => {
    k.push(x, lie(x, z), z, turn, scale);
    build();
    k.pop();
  };
  /** At (x, z) of the plan, but at its own size: whatever a person sits on, reads or leans against. */
  const real = (x: number, z: number, build: () => void, turn = 0, scale = 1) => at(x, z, build, turn, scale / SCALE);
  const spot = (name: string, x: number, y: number, z: number, opts?: { reach?: number; face?: number }) =>
    k.spot(name, x, y / SCALE, z, opts);

  /**
   * Things tall enough to stand between the camera and the detective once he is
   * well past them. Each is drawn on its own, and left out while it would.
   */
  const screens: { kit: Kit; x: number; z: number; loose: THREE.Object3D[]; shown: boolean }[] = [];
  const screen = (x: number, z: number, build: (kit: Kit) => void, turn = 0, scale = 1) => {
    const kit = new Kit();
    kit.push(x * SCALE, lie(x, z) * SCALE, z * SCALE, turn, scale);
    build(kit);
    kit.pop();
    k.colliders.push(...kit.colliders);
    const s = { kit, x: x * SCALE, z: z * SCALE, loose: [] as THREE.Object3D[], shown: true };
    screens.push(s);
    return s;
  };

  /** Shadows of leaves and branches, each on its own so that it can stir. */
  const shade: THREE.Group[] = [];

  /** What falls, rises and shines here; gathered as the things that need it are set up. */
  const fx: FxDef[] = [];

  /** Fences keep their height on the smaller plan. */
  const TALL = 1 / SCALE;

  // ======================================================================
  // Ground
  // ======================================================================
  const tiles = toon(WHITE, { map: T.tileTexture() });
  const pink = toon(WHITE, { map: T.pinkTiles() });
  const setts = toon(WHITE, { map: T.settsTexture() });
  const gravel = toon(WHITE, { map: T.gravelTexture() });
  const grass = toon(WHITE, { map: T.lawnTexture() });
  const road = toon(WHITE, { map: T.roadTexture() });
  const ground = (x0: number, x1: number, z0: number, z1: number, mat: THREE.Material, tile = 4, y = 0) =>
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, mat, { worldUV: [tile, tile] });
  {
    const [j0, j1] = JUNIN;
    const [q0, q1] = QUINTANA;
    // the square itself: pale slabs on the west, cobbles before the gate and under
    // the tree, the café's pink tiles on the east
    ground(-170, -58, -40, 40, tiles);
    ground(-58, j0, -24, 9.6, tiles);
    ground(j0, j1, -14, 9.6, tiles);
    ground(j1, 34, -14.4, 9.6, tiles);
    ground(j1, 34, -31.2, -14.4, setts);
    ground(34, 56, -31.2, 9.6, setts);
    ground(56, 170, -31.2, 40, pink);
    // the lawns beyond the fence, toward the avenue, and the path down to it
    ground(-58, -22, 9.6, 40, grass, 16);
    ground(-22, -14, 9.6, 40, tiles);
    ground(-14, 56, 9.6, 40, grass, 16);
    // Junín, the street that crosses behind Aldana's house, Quintana and its own crossing
    ground(j0, j1, FAR, -14, road, 16);
    ground(-170, j0, -40, -29, road, 16, 0.01);
    ground(-58, j0, -29, -24, tiles);
    ground(j1, GATE.x + 15, -36, -31.2, tiles);
    ground(j0 - 3, j0, FAR, -40, tiles);
    ground(j1, j1 + 3.4, FAR, -36, tiles);
    ground(j1 + 3.4, 19, FAR, -36, gravel);
    ground(GATE.x + 15, q0 - 3, -36, -31.2, tiles);
    ground(19, q0 - 3, FAR, -36, grass, 16);
    ground(q0 - 3, q0, FAR, -31.2, tiles);
    ground(q0, q1, FAR, -31.2, road, 16);
    ground(q1, 170, -41, -31.2, road, 16);
    ground(q1, 170, FAR, -41, tiles);
    ground(-170, j0 - 3, FAR, -40, tiles);
    // kerbs, painted yellow at the corners as in the photographs
    const kerb = (x0: number, x1: number, z0: number, z1: number, ink: string) =>
      k.box(Math.max(0.35, x1 - x0), 0.16, Math.max(0.35, z1 - z0), (x0 + x1) / 2, 0, (z0 + z1) / 2, toon(ink), {
        cast: false,
      });
    for (const x of [j0, j1]) {
      kerb(x, x, FAR, x === j0 ? -40 : -31, C.grey3);
      kerb(x, x, -31, -14, x === j0 ? C.brass1 : C.brass2);
    }
    kerb(j0, j1, -14, -14, C.brass2);
    for (const x of [q0, q1]) kerb(x, x, x === q1 ? -31 : FAR, -31.2, C.grey3);
    kerb(q0, q1, -31.2, -31.2, C.brass2);
    kerb(q1, q1, FAR, -41, C.grey3);
    kerb(-56, j0, -29, -29, C.grey3);
    // the cobbled strip's own edge
    kerb(j1, 34, -14.4, -14.4, C.grey3);
  }
  // the pale paving is laid out in bands of pink and grey, as in the old photographs
  {
    const band = toon(WHITE, { map: T.pinkTiles() });
    const edge = toon(C.grey2);
    const strip = (x0: number, x1: number, z0: number, z1: number) => {
      ground(x0, x1, z0, z1, band, 4, 0.012);
      const along = x1 - x0 > z1 - z0;
      for (const s of [0, 1])
        if (along) k.decal(x1 - x0, 0.12, (x0 + x1) / 2, 0.016, s ? z1 : z0, edge);
        else k.decal(0.12, z1 - z0, s ? x1 : x0, 0.016, (z0 + z1) / 2, edge);
    };
    strip(-58, 33.4, 5.4, 7.8);
    strip(-58, 33.4, -13.8, -11.8);
    for (const x of [-57, -36.4, -21.4, 10.4]) strip(x, x + 2.4, -11.8, 5.4);
  }
  // a round bed in the open paving, knee-high and fenced: it hides nobody
  for (const [x, z, rx, rz, i] of [[-29.4, 0.6, 5, 3.4, 61]])
    at(x!, z!, () => {
      B.lawn(k, rx!, rz!, TALL);
      B.pansies(k, 0, 0.5, rx! * 1.1, rz! * 0.5, i!);
      for (const dx of [-0.6, 0.55]) B.agapanthus(k, dx * rx!, -rz! * 0.35, 2.4, i! + dx * 10);
    });
  // drains and manholes
  for (const [x, z] of [
    [-29, -13],
    [-6, -15.2],
    [30, -15.2],
    [-19, 1],
  ]) {
    k.decal(1.4, 0.7, x!, 0.02, z!, toon(C.ink3));
    for (let i = 0; i < 5; i++) k.decal(0.12, 0.56, x! - 0.48 + i * 0.24, 0.03, z!, toon(C.grey1));
  }

  // the open lawns, rising out of the paving
  for (const [cx, cz, rx, rz, h] of MOUNDS) {
    const rings = 7;
    const seg = 40;
    const pos: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= rings; i++)
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        const f = i / rings;
        pos.push(cx + Math.cos(a) * rx * f, h * (1 - f * f) ** 1.5 + 0.03, cz + Math.sin(a) * rz * f);
        if (i < rings && j < seg) {
          const p = i * (seg + 1) + j;
          index.push(p, p + 1, p + seg + 1, p + 1, p + seg + 2, p + seg + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    k.add(g, 0, 0, 0, grass, { worldUV: [16, 16], cast: false });
    // a granite edge flush with the paving
    for (let j = 0; j < 56; j++) {
      const a = (j / 56) * Math.PI * 2;
      const [x, z] = [cx + Math.cos(a) * rx * 1.01, cz + Math.sin(a) * rz * 1.01];
      k.box(((rx + rz) * Math.PI) / 56, 0.1, 0.22, x, 0, z, toon(C.grey4), {
        rot: [0, -Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx), 0],
        cast: false,
      });
    }
  }

  // leaves: brown plane leaves in the gutters and on the grass, the rubber tree's big ones under it
  {
    const r = rng(77);
    const inks = [C.wood5, C.wood6, C.brass1, C.wood4];
    for (const [cx, cz, n, sx, sz, size] of [
      [-39, -19, 90, 6, 6, 1.6],
      [-24, 3, 110, 12, 5, 1.6],
      // blown up against the beds and the lawn edges, where the camera is nearest
      [-29, 4.6, 70, 6, 0.8, 2],
      [-45, 5.0, 80, 9, 0.9, 1.6],
      [-7, 1.8, 80, 13, 0.8, 1.6],
      [20.5, 6.6, 70, 7, 0.7, 2],
      [-40, -9, 70, 14, 3, 1.5],
      [-7, -5, 60, 13, 6, 1.4],
      [-47, 3, 60, 9, 4, 1.4],
      [0, -20, 60, 16, 6, 1.4],
      [TREE.x, TREE.z + 8, 160, 18, 4, 2.2],
      [TREE.x - 14, TREE.z - 2, 90, 8, 9, 2.2],
      [57, -10, 60, 5, 8, 2],
    ]) {
      for (let i = 0; i < n!; i++) {
        const x = cx! + (r() - 0.5) * 2 * sx!;
        const z = Math.min(9, cz! + (r() - 0.5) * 2 * sz!);
        k.decal(0.17 * size!, 0.1 * size!, x, heightAt(x, z) + 0.05 + r() * 0.01, z, toon(inks[i % 4]!), {
          rot: [0, 0, r() * 3],
        });
      }
    }
    // by day the shade of the great crown, full of holes, and the shadows of the
    // bare planes that stand toward the avenue
    if (!evening) {
      const cast = (map: THREE.Texture) => toon(WHITE, { map, transparent: true, opacity: 0.99 });
      const lay = (w: number, d: number, x: number, y: number, z: number, map: THREE.Texture) => {
        const one = new Kit();
        one.push(0, 0, 0, 0, SCALE);
        one.decal(w, d, x, y, z, cast(map));
        shade.push(one.build());
      };
      for (const [x, z, y] of [
        [TREE.x - 9, TREE.z + 5.6, 0.034],
        [TREE.x + 8.5, TREE.z + 6.4, 0.036],
        [TREE.x - 13, TREE.z - 4, 0.038],
        [TREE.x + 11, TREE.z - 3, 0.04],
        [TREE.x - 1, TREE.z - 12, 0.042],
      ])
        lay(24, 10, x!, y!, z!, T.dappleTexture());
      lay(62, 10, -28, 0.032, 4.4, T.planeShadows());
      lay(74, 12, -14, 0.029, -6.4, T.planeShadows());
    } else {
      // a shower came through at dusk
      const water = toon(C.blue0, { emissive: C.ink1 });
      for (const [x, z, w, d] of PUDDLES) {
        for (let i = 0; i < 6; i++) {
          const pool = new THREE.CircleGeometry((d! / 2) * (0.45 + r() * 0.5), 9).scale(1.6, 1, 1);
          pool.rotateX(-Math.PI / 2);
          k.add(pool, x! + (i / 5 - 0.5) * w! * 0.8, 0.044 + i * 0.001, z! + (r() - 0.5) * d! * 0.4, water, {
            cast: false,
          });
        }
        k.decal(w! * 0.3, 0.08, x! - w! * 0.1, 0.056, z! - d! * 0.1, glow(C.blue2, 0.7));
        k.decal(w! * 0.2, 0.07, x! + w! * 0.15, 0.056, z! + d! * 0.12, glow(C.brass2, 0.6));
      }
    }
  }

  // ======================================================================
  // The fence and the beds toward the avenue: low, so that nobody is hidden
  // ======================================================================
  B.hoopFence(
    k,
    [
      [-62, 9.3],
      [-22.4, 9.3],
    ],
    TALL,
  );
  B.hoopFence(
    k,
    [
      [-13.6, 9.3],
      [64, 9.3],
    ],
    TALL,
  );
  for (const x of [-20.4, -18, -15.6]) real(x, 9.4, () => B.bollard(k, 0, 0));
  k.collide(0, 9.2, 134, 0.8);
  B.pansies(k, -33, 11.4, 15, 1.2, 31);
  B.pansies(k, 2, 11.4, 22, 1.2, 32);
  B.pansies(k, 40, 11.6, 20, 1.2, 33);
  B.pansies(k, -40, 17.6, 12, 1.6, 35);
  B.pansies(k, 14, 18.4, 16, 1.6, 36);
  for (let x = -54, i = 0; x < 52; x += 5.5, i++)
    if (Math.abs(x + 18) > 6) B.agapanthus(k, x, 13.8 + (i % 3), 2.4, i + 3);

  // ======================================================================
  // Aldana's house, and the row it stands in
  // ======================================================================
  {
    const stone = toon(C.grey5);
    const slate = toon(C.ink5);
    const iron = toon(C.ink3);
    const W = 19;
    const H = 20.8;
    k.push(HOUSE.x, 0, HOUSE.z);
    k.box(W, H, 8, 0, 0, -4, toon(C.grey4));
    k.panel(
      W,
      H,
      0,
      H / 2,
      0.03,
      B.painted(
        T.front({
          w: W,
          h: H,
          ground: 8,
          storey: 6.4,
          bays: 5,
          fit: { pane: 1.8, door: [3.6, 5] },
          inks: [C.grey5, C.grey6, C.grey3],
          shutters: true,
          u: 16,
          night: evening,
          seed: 19,
          door: 0.5,
        }),
        evening,
      ),
    );
    k.box(W + 1, 0.55, 1.3, 0, H - 0.1, 0.2, stone);
    // the long balcony on its corbels
    k.box(W - 1, 0.35, 1.5, 0, 7.8, 0.75, stone);
    for (let x = -8.6; x <= 8.7; x += 3.44) {
      k.box(0.4, 0.9, 1.1, x, 6.9, 0.55, stone);
      k.box(0.5, 0.25, 1.3, x, 7.6, 0.6, toon(C.grey4));
    }
    k.box(W - 1, 0.12, 0.12, 0, 9.8, 1.42, iron);
    k.box(W - 1, 0.07, 0.07, 0, 8.35, 1.42, iron);
    for (let x = -8.9; x <= 9; x += 0.42) k.box(0.07, 1.65, 0.07, x, 8.15, 1.42, iron, { cast: false });
    // the mansard with its dormers
    k.box(W + 0.4, 4.6, 0.4, 0, H + 0.4, -1.0, slate, { rot: [-0.32, 0, 0] });
    k.box(W + 0.4, 0.3, 6, 0, H + 4.7, -4.8, slate);
    for (const x of [-6.6, 0, 6.6]) {
      k.box(2.4, 2.8, 2, x, H + 0.6, -0.9, stone);
      k.panel(1.4, 1.9, x, H + 2.0, 0.14, evening && x < 1 ? glow(C.brass2, 1.0) : toon(C.blue1));
      k.box(2.9, 0.35, 2.4, x, H + 3.4, -0.9, slate);
    }
    // the chimney of the library's fire
    k.box(1.5, 3.4, 1.1, 5.4, H + 4.8, -4.2, toon(C.grey3));
    k.box(1.8, 0.3, 1.4, 5.4, H + 8.1, -4.2, stone);
    k.cyl(0.26, 0.32, 0.8, 5.4, H + 8.4, -4.2, toon(C.red3), 8);
    // the steps to the door
    k.box(5.4, 0.3, 1.8, 0, 0, 0.9, toon(C.grey4));
    k.box(4.6, 0.3, 1.0, 0, 0.3, 0.5, toon(C.grey5));
    k.collide(0, -3.4, W + 1, 7.2);
    k.pop();

    // the front garden behind its railing, the gate standing open
    const RAIL = HOUSE.z + 5.6;
    ground(HOUSE.x - 9.6, HOUSE.x - 3.4, HOUSE.z + 0.2, RAIL, grass, 16, 0.02);
    ground(HOUSE.x + 3.4, HOUSE.x + 9.6, HOUSE.z + 0.2, RAIL, grass, 16, 0.02);
    for (const s of [-1, 1]) {
      at(HOUSE.x + s * 3.1, RAIL, () => gatePillar(k), 0, 2);
      at(HOUSE.x + s * 6.9, RAIL, () => ironRail(k, -2.0, 2.0, 1.4), 0, 1.6);
      k.collide(HOUSE.x + s * 6.9, RAIL, 6.6, 0.5);
      at(HOUSE.x + s * 10.0, HOUSE.z + 0.2, () => ironRail(k, -3.4, 0, 1.4), Math.PI / 2, 1.6);
      k.collide(HOUSE.x + s * 10.0, HOUSE.z + 2.9, 0.5, 5.8);
      at(HOUSE.x + s * 2.6, RAIL - 0.2, () => gateLeaf(k, 1.5, 2.4), s < 0 ? 1.5 : Math.PI - 1.5, 1.6);
      at(HOUSE.x + s * 3.9, HOUSE.z + 1.6, () => B.shrub(k, 1.7));
      k.collide(HOUSE.x + s * 6.8, HOUSE.z + 3, 5.4, 4.6);
    }
    at(HOUSE.x - 7.2, HOUSE.z + 3, () => B.datePalm(k, 11, 3));
    at(HOUSE.x + 6.8, HOUSE.z + 2.8, () => B.shrub(k, 1.9));
    // the brass plate on the pillar
    B.board(k, "R. ALDANA", C.ink2, C.brass2, HOUSE.x + 6.6, 3.4, RAIL + 0.6, { scale: 2.1, tilt: 0.12 });

    // flats to the west of it, and the far side of the street behind
    const flats = { night: evening, storey: 6.2, ground: 7.8 };
    B.block(k, [-83.6, -62.2], [-33, -21.4], {
      ...flats,
      h: 33.6,
      bay: 3.6,
      inks: [C.wood7, C.grey6, C.wood5],
      faces: ["south"],
      long: true,
      seed: 23,
    });
    B.block(k, [-130, -84], [-33, -20.8], {
      ...flats,
      h: 27.4,
      bay: 3.4,
      inks: [C.grey5, C.grey6, C.grey3],
      faces: ["south"],
      mansard: true,
      seed: 24,
    });
    // Junín's west side, house after house into the distance
    for (const [z0, z1, h, inks, long, mansard, seed] of [
      [-54, -40.6, 27.4, [C.grey5, C.grey6, C.grey3], false, true, 31],
      [-68, -54.2, 33.6, [C.grey6, C.grey5, C.grey4], true, false, 32],
      [-82, -68.2, 27.4, [C.skin0, C.grey6, C.wood5], false, true, 33],
      [FAR, -82.2, 39.8, [C.grey4, C.grey6, C.grey2], true, false, 34],
    ] as [number, number, number, [string, string, string], boolean, boolean, number][])
      B.block(k, [-64, JUNIN[0] - 3], [z0, z1], {
        ...flats,
        h,
        bay: 3.4,
        inks,
        long,
        mansard,
        shops: long,
        faces: z1 > -41 ? ["south", "east"] : ["east"],
        seed,
      });
    B.block(k, [-120, -64.4], [-56, -40.6], {
      ...flats,
      h: 27.4,
      bay: 3.6,
      inks: [C.grey4, C.grey5, C.grey2],
      long: true,
      faces: ["south"],
      seed: 35,
    });
  }

  // ======================================================================
  // The cemetery
  // ======================================================================
  at(GATE.x, GATE.z, () => B.portico(k, evening), 0, GATE.scale);
  k.collide(GATE.x, GATE.z - 3, 31, 3.6);
  // the wall runs off both ways, and turns up Junín
  at((JUNIN[1] + 3 + GATE.x - 5 * GATE.scale) / 2, GATE.z - 1.6, () =>
    B.wall(k, GATE.x - 5 * GATE.scale - JUNIN[1] - 3, 8.2),
  );
  at((GATE.x + 5 * GATE.scale + 19) / 2, GATE.z - 1.6, () => B.wall(k, 19 - GATE.x - 5 * GATE.scale, 8.2));
  at(JUNIN[1] + 3.4, (FAR + GATE.z - 2) / 2, () => B.wall(k, GATE.z - 2 - FAR, 8.2), -Math.PI / 2);
  k.collide(JUNIN[1] + 3.0, -36, 1.0, 5);
  k.collide((GATE.x + 32) / 2, GATE.z - 1.8, 18, 1.2);
  k.collide(-23.5, GATE.z - 1.8, 9, 1.2);
  // the city of the dead behind it
  {
    const r = rng(1822);
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 8);
      const x = -25 + (i % 8) * 5.6 + (r() - 0.5) * 2.4 + (row % 2) * 1.8;
      const z = -40 - row * 8.5 - r() * 3;
      at(x, z, () => B.vault(k, i + 3, 1.9 + r() * 0.8, 4.6 + r() * 1.7 + row * 0.35), 0, 1.9);
    }
    for (const [x, z, h] of [
      [-23.6, -38.6, 5],
      [11.2, -38.4, 5],
      [-9, -47, 5],
    ])
      at(x!, z!, () => B.angel(k, h!), 0, 1.9);
    for (const [x, z, h] of [
      [-25, -50, 9],
      [-17, -61, 9],
      [15.4, -47, 9],
      [8, -66, 10],
      [-12, -74, 9],
    ])
      at(x!, z!, () => B.cypress(k, h!), 0, 1.9);
  }
  // the oval lawn before the gate, fenced
  at(GATE.x, -22.2, () => {
    B.lawn(k, 9.6, 3.5, TALL);
    for (const [x, z, s, i] of [
      [-6.4, 0.2, 2.0, 21],
      [-4.2, -1.2, 1.7, 22],
      [4.4, -1.1, 1.8, 23],
      [6.6, 0.3, 2.0, 24],
      [0.4, -1.5, 1.6, 25],
    ])
      B.agapanthus(k, x!, z!, s!, i!);
    B.pansies(k, 0, 1.3, 9, 1.1, 34);
  });

  // ======================================================================
  // The Pilar, set back behind its atrium, and the convent beside it
  // ======================================================================
  at(PILAR.x, PILAR.z, () => B.pilar(k, evening), 0, PILAR.scale);
  // the nave and its roof behind the front
  k.box(13, 13, 30, PILAR.x + 2, 0, PILAR.z - 19, toon(C.grey5), { cast: false });
  // two lawns and the path to the door
  for (const [x, w] of [
    [PILAR.x - 6, 9],
    [PILAR.x + 8.5, 9],
  ]) {
    ground(x! - w! / 2, x! + w! / 2, -45, -37.4, grass, 16, 0.02);
    B.pansies(k, x!, -38.8, w! - 1, 1.1, Math.round(x!));
  }
  ground(PILAR.x - 1, PILAR.x + 5.6, -46, -36, tiles, 4, 0.02);
  k.push(PILAR.x, 0, -36.4, 0, 1.6);
  B.churchRail(k, -9 / 1.6, 13.4 / 1.6, [-0.4 / 1.6, 4.8 / 1.6]);
  // the atrium gate, closed for the hour
  for (let x = -0.3; x <= 4.8; x += 0.36) k.box(0.05, 1.5, 0.05, x / 1.6, 0, 0, toon(C.ink4), { cast: false });
  k.box(5.2 / 1.6, 0.08, 0.08, 2.2 / 1.6, 1.45, 0, toon(C.brass1));
  k.pop();
  k.collide(PILAR.x + 2.5, -36.8, 24, 0.9);
  // the dark trees that always stand between the gate and the church
  at(19.4, -41.5, () => B.evergreen(k, 12, 88));
  // the convent: white walls and red roofs, along Quintana
  {
    const lime = toon(WHITE, { map: T.limeTexture() });
    const roof = toon(C.red3);
    const front = B.painted(T.cloisterTexture(evening), true);
    k.box(9, 7.4, 26, 37.8, 0, -66, lime, { cast: false });
    k.panel(9, 7.2, 37.8, 3.6, -52.95, front);
    k.panel(26, 7.2, 42.35, 3.6, -66, front, { rot: [0, Math.PI / 2, 0] });
    k.box(6.2, 0.35, 27, 40.4, 8.2, -66, roof, { rot: [0, 0, -0.42], cast: false });
    k.box(6.2, 0.35, 27, 35.2, 8.2, -66, toon(C.red2), { rot: [0, 0, 0.42], cast: false });
  }
  at(43.4, -43, () => B.datePalm(k, 15, 5), 0, 1.3);
  at(17.4, -55, () => B.datePalm(k, 13, 6), 0, 1.3);
  // the two formal lawns before the church
  for (const [x, i] of [
    [PILAR.x - 7.6, 41],
    [PILAR.x + 11.6, 42],
  ])
    at(x!, -26.8, () => {
      B.lawn(k, 6, 3.1, TALL);
      B.pansies(k, 0, 1.0, 6, 0.9, i!);
      B.agapanthus(k, -3.6, -0.6, 1.8, i! + 5);
      B.agapanthus(k, 3.4, -0.7, 1.7, i! + 7);
    });

  // ======================================================================
  // The great rubber tree, and the café corner on Quintana
  // ======================================================================
  const roofKit = new Kit();
  roofKit.push(TREE.x * SCALE, 0, TREE.z * SCALE, 0, SCALE);
  at(TREE.x, TREE.z, () => B.gomero(k, roofKit));
  roofKit.pop();
  real(30.5, -5.4, () => P.bench(k, 2.8), -0.5);
  at(69.5, -20, () => B.cafeCorner(k, evening));
  k.collide(69.5, -22, 26, 4.6);
  {
    const table = (x: number, z: number, turn: number, solid = true) =>
      real(x, z, () => {
        k.prop("cafeTable", 0, 0, 0, 0, { scale: 0.9, collide: solid });
        k.cyl(0.55, 0.55, 0.03, 0, 1.26, 0, toon(C.grey6), 14);
        k.prop("cafeChair", -0.9, 0, 0, Math.PI / 2 + turn, { scale: 0.92 });
        k.prop("cafeChair", 0.9, 0, 0, -Math.PI / 2 + turn, { scale: 0.92 });
        k.cyl(0.07, 0.05, 0.14, 0.16, 1.29, 0.1, toon(C.grey6), 7);
        k.cyl(0.12, 0.12, 0.02, 0.16, 1.29, 0.1, toon(C.grey5), 9);
      });
    table(60.6, -12.6, 0.3);
    for (const [x, z] of [
      [66.4, -11.4],
      [68, -16.4],
      [73, -12.2],
      [75, -16.6],
      [80, -11.6],
    ])
      table(x!, z!, (x! % 1) - 0.4, false);
    // furled parasols wait for spring
    for (const [x, z] of [
      [63.6, -14.8],
      [70.6, -14.2],
      [77.6, -14.4],
    ])
      real(x!, z!, () => {
        k.cyl(0.05, 0.05, 3.6, 0, 0, 0, toon(C.grey5), 6);
        k.cyl(0.06, 0.3, 1.9, 0, 1.75, 0, toon(C.ink3), 9);
        k.cyl(0.22, 0.26, 0.1, 0, 2.35, 0, toon(C.grey6), 9);
        k.cyl(0.36, 0.44, 0.14, 0, 0, 0, toon(C.ink4), 10);
        k.collide(0, 0, 0.7, 0.7);
      });
    // boxes of shrubs mark off the terrace, and end the square on this side
    for (const x of [67, 73, 79]) real(x, -7.2, () => B.planter(k, 2.8, 51 + x));
    for (const z of [-4.4, 1.4, 7]) real(64, z, () => B.planter(k, 2.8, 60 - z), Math.PI / 2);
    k.collide(64, 0.6, 1.2, 19);
    k.collide(64.4, -13, 0.8, 13);
  }
  // the clock and the red box stand together on the corner
  real(54.6, -11.4, () => B.streetClock(k, evening), 0, 1.4);
  real(58.4, -5.6, () => B.phoneBox(k, evening), -0.35);
  for (let x = QUINTANA[0] + 1; x < QUINTANA[1]; x += 2.6) real(x, -30.4, () => B.bollard(k, 0, 0));
  k.collide(50.5, -31.0, 16, 0.9);
  k.collide(43, -34, 0.9, 7);
  k.collide(57.4, -28, 3.6, 7);
  real(43, -29.4, () => B.streetSign(k, "QUINTANA"), 0, 0.9);
  {
    const flats = { night: evening, storey: 6.2, ground: 7.8 };
    // the brick block behind the tree, and Quintana's east side
    B.block(k, [58.6, 93], [-62, -41.4], {
      ...flats,
      h: 46,
      bay: 4.4,
      inks: [C.wood5, C.grey5, C.red2],
      long: true,
      shops: true,
      faces: ["south", "west"],
      seed: 51,
    });
    B.block(k, [58.6, 77], [-78, -62.4], {
      ...flats,
      h: 27.4,
      bay: 3.4,
      inks: [C.grey5, C.grey6, C.grey3],
      mansard: true,
      faces: ["west"],
      seed: 52,
    });
    B.block(k, [58.6, 77], [FAR, -78.4], {
      ...flats,
      h: 33.6,
      bay: 3.6,
      inks: [C.skin0, C.grey6, C.wood5],
      long: true,
      faces: ["west"],
      seed: 53,
    });
    B.block(k, [28, 42.3], [FAR, -80], {
      ...flats,
      h: 27.4,
      bay: 3.6,
      inks: [C.grey6, C.grey5, C.grey4],
      long: true,
      faces: ["south", "east"],
      seed: 54,
    });
    // past the café, the town goes on
    B.block(k, [82.4, 116], [-31, -20], {
      ...flats,
      h: 27.4,
      bay: 3.4,
      inks: [C.grey5, C.grey6, C.grey3],
      mansard: true,
      faces: ["south"],
      seed: 55,
    });
    B.block(k, [93.4, 140], [-62, -41.4], {
      ...flats,
      h: 33.6,
      bay: 3.6,
      inks: [C.grey6, C.grey5, C.grey4],
      long: true,
      faces: ["south"],
      seed: 56,
    });
  }

  // ======================================================================
  // Trees, lamps and the furniture of the streets
  // ======================================================================
  // bare planes: along Junín and Quintana, a few in the square
  for (const [x, z, seed, h] of [
    [JUNIN[0] - 1.6, -27, 11, 1],
    [JUNIN[0] - 1.6, -44, 12, 0.95],
    [JUNIN[0] - 1.6, -57, 13, 1],
    [JUNIN[0] - 1.6, -70, 14, 0.9],
    [JUNIN[0] - 1.6, -84, 15, 1],
    [JUNIN[1] + 1.7, -47, 16, 0.95],
    [JUNIN[1] + 1.7, -61, 17, 1],
    [JUNIN[1] + 1.7, -76, 18, 0.9],
    [QUINTANA[1] + 1.6, -47, 19, 1],
    [QUINTANA[1] + 1.6, -61, 20, 0.95],
    [QUINTANA[1] + 1.6, -75, 21, 1],
    [QUINTANA[0] - 1.6, -55, 22, 0.9],
    [QUINTANA[0] - 1.6, -72, 23, 1],
    [-66, -12, 24, 1],
    [-72, -4, 25, 1],
  ])
    at(x!, z!, () => B.bareTree(k, seed!, 5.4), seed!, 3.3 * h!);
  for (const [x, z] of [
    [GATE.x - 14.6, -28.6],
    [GATE.x + 14.6, -28.6],
    // never on the near side of where one walks
    [-29.2, -15.6],
    [14.4, -11.4],
    [PILAR.x - 1.6, -33.8],
    [PILAR.x + 6.4, -33.8],
    [33.6, -13.6],
    [HOUSE.x - 5.8, -14],
  ]) {
    const post = screen(x!, z!, (kit) => B.farola(kit, evening), 0, 0.85);
    if (!evening) continue;
    // the damp air round its two lanterns, and what still flies in July
    const heads = [-1, 1].map((s) => v(x! * SCALE + s * 0.81, lie(x!, z!) * SCALE + 7.45, z! * SCALE));
    // they go when the post is left out of the picture
    const add = (d: FxDef) => fx.push({ ...d, level: () => (post.shown ? 1 : 0) });
    add({
      kind: "halo",
      at: heads,
      radius: 1.5,
      color: LAMP,
      strength: 0.42,
      waver: 0.12,
      seed: Math.round(x! + 90),
    });
    if (x! > -30 && x! < 20 && z! > -20)
      add({
        kind: "swarm",
        at: [heads[1]!],
        count: 3,
        radius: 0.9,
        color: C.light,
        boost: 0.9,
        seed: Math.round(x! + 60),
      });
  }
  screen(37.6, -21.4, (kit) => B.bareTree(kit, 27, 5.4), 27, 2.3);
  // smaller ones running off up the streets
  for (const z of [-50, -66, -82]) {
    at(JUNIN[1] + 1.2, z, () => B.farola(k, evening));
    at(QUINTANA[0] - 1.2, z, () => B.farola(k, evening));
  }
  real(JUNIN[1] + 1.6, -30.4, () => B.busStop(k), 0, 1.45);
  screen(JUNIN[0] - 1.6, -17.4, (kit) => B.streetSign(kit, "JUNÍN"), 0, 0.85);
  real(-44.4, -12.4, () => B.buzon(k));
  // the rank at the end of Junín, and what is parked along it
  real(-38.8, -20, () => B.taxi(k, evening), Math.PI / 2, TRAFFIC);
  real(-38.8, -31, () => B.taxi(k, evening), Math.PI / 2, TRAFFIC);
  k.collide(-38.8, -25.4, 4.6, 21);
  for (const x of [-35.6, -32.4]) real(x, -13.4, () => B.bollard(k, 0, 0));
  // nobody walks off up Junín
  k.collide(-35, -34.6, 18, 0.9);
  for (const [x, z, paint] of [
    [-39, -50, C.grey4],
    [-39, -62, C.blue1],
    [-39, -80, C.red2],
    [53.4, -48, C.grey5],
    [53.4, -60, C.ink3],
    [53.4, -76, C.green2],
  ] as const)
    real(x, z, () => B.car(k, evening, paint), Math.PI / 2, TRAFFIC);
  // the western end: planters, a bench, the pavement going on past them
  for (const z of [-9.4, -3.2, 3, 8]) real(-62, z, () => B.planter(k, 2.8, 70 - z), Math.PI / 2);
  k.collide(-62, -13, 1.2, 48);
  k.collide(HOUSE.x + 10.6, -27.6, 5, 12);
  B.block(k, [-130, -82], [-14, 12], {
    night: evening,
    storey: 6.2,
    ground: 7.8,
    h: 27.4,
    bay: 3.4,
    inks: [C.grey5, C.grey6, C.grey3],
    mansard: true,
    faces: ["east"],
    seed: 57,
  });
  B.block(k, [96, 140], [-14, 12], {
    night: evening,
    storey: 6.2,
    ground: 7.8,
    h: 27.4,
    bay: 3.4,
    inks: [C.wood7, C.grey6, C.wood5],
    long: true,
    faces: ["west"],
    seed: 58,
  });

  // ======================================================================
  // The kiosk and the fair
  // ======================================================================
  screen(-25.8, -19.4, (kit) => B.kiosk(kit, evening), 0, 1.3);
  /** The loose hem along the front of a canvas: hinged where it is sewn on. */
  const hem = (x: number, y: number, z: number, turn: number, scale: number, build: (kit: Kit) => void) => {
    const kit = new Kit();
    build(kit);
    const arm = new THREE.Group();
    const cloth = kit.build();
    arm.position.set(x, y, z);
    arm.rotation.y = turn;
    arm.scale.setScalar(scale);
    arm.add(cloth);
    hems.push(cloth);
    return arm;
  };
  const hems: THREE.Group[] = [];
  const STALL = 1.2;
  const canvas = (x: number, z: number, hue: string, turn = 0) => {
    const [, y, dz] = B.STALL_HEM;
    const out = dz * STALL;
    return hem(
      x * SCALE + Math.sin(turn) * out,
      lie(x, z) * SCALE + y * STALL,
      z * SCALE + Math.cos(turn) * out,
      turn,
      STALL,
      (kit) => B.stallHem(kit, hue),
    );
  };
  // the flower stand keeps close to the gate, where its trade is
  real(10.6, -24, () => B.stall(k, C.red3, 62, "flowers"), 0, STALL);
  const loose: THREE.Object3D[] = [canvas(10.6, -24, C.red3)];
  screen(
    21,
    -15.4,
    (kit) => {
      B.stall(kit, C.blue1, 61, "books");
      B.board(kit, "LIBROS", C.grey6, C.blue1, 0, 3.05, 0.15, { scale: 1.55, tilt: 0.15 });
    },
    0,
    STALL,
  ).loose.push(canvas(21, -15.4, C.blue1));
  screen(29.2, -16, (kit) => B.stall(kit, C.green3, 63, "leather"), 0, STALL).loose.push(canvas(29.2, -16, C.green3));
  screen(37.6, -17.4, (kit) => B.stall(kit, C.wood5, 64, "leather"), -0.3, STALL).loose.push(
    canvas(37.6, -17.4, C.wood5, -0.3),
  );
  for (const [x, w] of B.CAFE_AWNINGS)
    loose.push(
      hem((69.5 + x) * SCALE, B.CAFE_HEM[0] * SCALE, (-20 + B.CAFE_HEM[1]) * SCALE, 0, SCALE, (kit) =>
        B.cafeHem(kit, w),
      ),
    );
  real(43.6, -23, () => B.peanutCart(k), 0, 1.1);
  for (const [x, z] of [
    [21, -18.2],
    [29.2, -18.8],
    [10.6, -26.8],
  ]) {
    k.collide(x!, z!, 5, 2.2);
    real(x!, z!, () => {
      for (let i = 0; i < 3; i++)
        k.box(0.62, 0.4 + (i % 2) * 0.22, 0.5, -1.05 + i * 0.95, 0, -0.3, toon(i % 2 ? C.wood4 : C.wood5));
    });
  }
  // the pole the leather man ties his flag to
  real(25.4, -15.6, () => {
    k.cyl(0.05, 0.06, 4.2, 0, 0, 0, toon(C.grey3), 6);
    k.sphere(0.1, 0, 4.25, 0, toon(C.brass2));
    k.collide(0, 0, 0.2, 0.2);
  });

  // ======================================================================
  // People who are only passing
  // ======================================================================
  // the dog walker and her four
  real(-9.6, 4.4, () => {
    extra(k, { who: "townwoman", x: 0, z: 0, yaw: 1.3, pose: "stand", recolor: [[C.red2, C.blue3]], head: 0.2 });
    for (const [x, z, turn, coat, size] of [
      [1.7, 0.6, 0.05, C.wood5, 1.15],
      [1.7, -0.5, 0.1, C.ink4, 1.0],
      [2.8, 0.1, 0, C.grey6, 0.9],
      [3.4, 0.7, -0.1, C.wood3, 0.75],
    ] as const) {
      k.push(x, 0, z, turn);
      B.dog(k, coat, size);
      k.pop();
      B.limb(k, [0.3, 1.55, 0.2], [x - 0.3, 0.7 * size, z], 0.018, 0.018, toon(C.ink2), 3);
    }
    k.collide(1.8, 0.1, 4.2, 1.7);
  });
  const person = (
    who: ModelId,
    x: number,
    z: number,
    yaw: number,
    recolor: [string, string][] = [],
    pose: "stand" | "sit" | "desk" = "stand",
    solid = true,
  ) =>
    real(x, z, () => {
      extra(k, { who, x: 0, z: 0, yaw, pose, recolor });
      if (solid) k.collide(0, 0, 0.7, 0.7);
    });
  const coat = (ink: string, hair?: string): [string, string][] =>
    hair
      ? [
          [C.red2, ink],
          [C.ink1, hair],
        ]
      : [[C.red2, ink]];
  // the stallholders
  person("oldman", 21, -17.4, 0.1);
  person("youth", 29.2, -18, -0.2);
  person("oldman", 38.4, -19.6, -0.3, [[C.grey4, C.green2]], "stand", false);
  if (!evening) {
    // at the gate, at the flowers, on the grass, under the tree, on the terrace
    person("townwoman", -11, -28.4, 2.8, coat(C.grey5, C.wood4));
    person("youth", -9, -28.9, -2.9, [
      [C.green3, C.red3],
      [C.green2, C.red2],
    ]);
    person("oldman", 1.6, -29, 2.6, [[C.grey4, C.blue2]]);
    person("oldman", 8.6, -20.4, 2.9, [[C.grey4, C.wood3]]);
    person("townwoman", 11.4, -8.6, 0.5, coat(C.wood5, C.grey4));
    person("youth", 13.6, -8.2, -1.2, [[C.green3, C.blue2]]);
    person("townwoman", 35.4, 6.2, 2.2, coat(C.red2));
    person("cabbie", 37.6, 6.8, -2.8);
    person("youth", 59, -12.6, Math.PI / 2, [], "sit", false);
    person("townwoman", 64.8, -11.4, Math.PI / 2, coat(C.green2), "sit", false);
    person("oldman", 68, -11.4, -Math.PI / 2, [], "sit", false);
    person("oldman", 74.6, -12.2, -Math.PI / 2, [[C.grey4, C.wood3]], "sit", false);
    // a mother and child by the lawn, a reader at the railing
    person("townwoman", -53.4, -8.8, 1.4, coat(C.green2));
    person("child", -51.4, -8.2, 1.5);
    real(-59, -12, () => {
      P.bench(k, 2.4);
      extra(k, { who: "oldman", x: -0.3, z: 0.1, yaw: 0.15, pose: "desk", recolor: [[C.grey4, C.wood3]] });
      k.box(0.8, 0.56, 0.03, -0.22, 1.75, 0.85, toon(C.grey6), { rot: [-0.5, 0.15, 0] });
    });
  }
  // small figures far up the streets
  for (const [x, z, yaw, who] of [
    [JUNIN[1] + 1.6, -54, 0.1, "townman"],
    [JUNIN[1] + 1.4, -69, 3.0, "townwoman"],
    [JUNIN[0] - 1.4, -49, 0, "youth"],
    [JUNIN[0] - 1.6, -64, 3.1, "oldman"],
    [QUINTANA[0] - 1.5, -44, 0.2, "townwoman"],
    [QUINTANA[0] - 1.4, -63, 3.1, "townman"],
    [QUINTANA[1] + 1.4, -52, 0, "oldman"],
  ] as const)
    person(who, x, z, yaw, who === "townwoman" ? coat(C.ink5) : [], "stand", false);

  // ======================================================================
  // The sky, with the city under it
  // ======================================================================
  {
    const [w, h, foot] = T.SKY;
    const sky = new THREE.MeshBasicMaterial({ map: T.skyTexture(evening) });
    sky.color.setScalar(evening ? 1.2 : 1.25);
    k.panel(w, h, 0, foot + h / 2, FAR - 0.5, sky);
    B.vista(k, (JUNIN[0] + JUNIN[1]) / 2, FAR + 0.5, 18, 23, evening, 91);
    B.vista(k, (QUINTANA[0] + QUINTANA[1]) / 2, FAR + 0.5, 18, 26, evening, 92);
  }

  // ======================================================================
  // Spots
  // ======================================================================
  spot("villa_door", HOUSE.x, 2.4, HOUSE.z + 2.4, { reach: 3 });
  spot("phonebox", 58.4, 4.7, -4.4, { reach: 2.6 });
  spot("kiosk", -21.6, 0, -16.6, { face: 0.35, reach: 3 });
  spot("books", 21, 1.8, -14, { reach: 2.8 });
  spot("portico", GATE.x, 3.4, GATE.z + 2, { reach: 3.4 });
  spot("busstop", JUNIN[1] + 1.6, 3, -30, { reach: 2.8 });
  spot("taxi", -33.6, 0, -18, { face: 0.4, reach: 3 });
  spot("dogs", -6.4, 1.6, 4.6, { reach: 3.2 });
  spot("florist", 15.6, 0, -21.6, { face: -0.3, reach: 3 });
  spot("street_clock", 54.6, 4.0, -10.8, { reach: 2.8 });
  spot("flag", 27.4, 2.9, -14.4, { reach: 2.8 });
  spot("church", PILAR.x + 2.2, 2.6, -35.8, { reach: 2.6 });
  spot("cafe", 60.6, 1.8, -11.6, { reach: 2.8 });
  spot("bench", 30.5, 1.5, -5, { reach: 2.6 });
  spot("gomero", TREE.x - 1, 2.8, TREE.z + 7.6, { reach: 2.8 });
  k.pop();

  // ======================================================================
  // Light
  // ======================================================================
  // (the plan is closed: from here on, real coordinates, given as the plan's times SCALE)
  const aim = v(0, 0, -10);
  // by day a July sun from the north, over the right shoulder, and long shadows
  const from = (evening ? v(-0.35, 0.72, 0.6) : v(0.6, 0.52, 0.6)).normalize();
  /** A small cloud before the sun, about once a minute. */
  const light = (t: number) => 1 - 0.42 * THREE.MathUtils.smoothstep(Math.sin(t * 0.105 - 1.2), 0.86, 0.97);
  k.lights.push({
    kind: "spot",
    pos: aim.clone().addScaledVector(from, 125),
    target: aim,
    color: evening ? "#7f9fe0" : "#ffd29a",
    intensity: evening ? 0.75 : 2.7,
    distance: 0,
    decay: 0,
    angle: 0.62,
    shadow: true,
    shadowMap: 2048,
    shadowFar: 220,
    level: evening ? undefined : light,
  });
  const lamp = (x: number, y: number, z: number, intensity: number, distance: number, seed: number, shadow = false) =>
    k.lights.push({
      kind: "point",
      pos: v(x * SCALE, y * SCALE, z * SCALE),
      color: "#ffc27a",
      intensity: intensity * SCALE ** 1.3,
      distance: distance * SCALE,
      decay: 1.3,
      shadow,
      flicker: "bulb",
      seed,
    });
  if (evening) {
    lamp(HOUSE.x, 6, HOUSE.z + 6.4, 34, 24, 1, true);
    lamp(-28, 7.6, -13, 40, 28, 2);
    lamp(GATE.x - 13, 7.6, -27, 42, 26, 3);
    lamp(GATE.x + 13, 7.6, -27, 42, 26, 4);
    lamp(PILAR.x + 2, 7, -36, 40, 30, 6);
    lamp(14.4, 7.6, -9.4, 40, 26, 7);
    lamp(33.6, 7.4, -11.4, 34, 24, 8);
    lamp(40, 7.0, 7, 26, 24, 9);
    lamp(61, 5.4, -12, 34, 26, 5);
    lamp(-36, 7.4, -52, 40, 34, 10);
    lamp(50, 7.4, -52, 40, 34, 11);
  } else {
    lamp(69, 4.0, -17, 14, 16, 2);
  }

  // ======================================================================
  // What moves
  // ======================================================================
  const group = k.build();
  const roof = roofKit.build();
  group.add(roof);
  group.add(...shade, ...loose);
  const standing: { body: THREE.Group; screen: (typeof screens)[number] }[] = [];
  for (const s of screens) {
    const body = s.kit.build();
    if (s.loose.length) body.add(...s.loose);
    group.add(body);
    standing.push({ body, screen: s });
  }

  /** Something that drives along a line of points and comes round again. Nose toward its own -X. */
  const vehicle = (
    build: (kit: Kit, night: boolean) => void,
    points: [number, number][],
    speed: number,
    start: number,
    /** Stops here (share of the way) for so many seconds. */
    halt?: [number, number],
    pause = 6,
  ) => {
    const kit = new Kit();
    kit.push(0, 0, 0, 0, TRAFFIC);
    build(kit, evening);
    const body = kit.build();
    group.add(body);
    const way = new THREE.CatmullRomCurve3(
      points.map(([x, z]) => v(x * SCALE, 0, z * SCALE)),
      false,
      "centripetal",
    );
    const length = way.getLength();
    const drive = length / speed;
    const round = drive + pause + (halt?.[1] ?? 0);
    // an old diesel pulling away: up behind the roof, where it shows from the square
    let pulling = -1;
    if (halt)
      fx.push({
        kind: "plume",
        follow: body,
        at: [v(0.9, 3.4, -8.2)],
        count: 22,
        height: 4.4,
        width: 2.8,
        size: 1.7,
        pace: 0.42,
        color: C.grey2,
        boost: evening ? 0.6 : 0.8,
        opacity: 0.55,
        level: () =>
          body.visible
            ? THREE.MathUtils.smoothstep(pulling, -0.5, 0.4) * (1 - THREE.MathUtils.smoothstep(pulling, 2.4, 4.4))
            : 0,
      });
    return (t: number) => {
      const u = (t + start) % round;
      let gone = u;
      if (halt) {
        const [share, wait] = halt;
        const before = share * drive;
        // brakes for three seconds, and pulls away as slowly
        const brake = (s: number) => (s < 3 ? (s * s) / 6 : s - 1.5);
        if (u < before) gone = before - brake(before - u);
        else if (u < before + wait) gone = before;
        else gone = before + brake(u - before - wait);
      }
      const share = gone / drive;
      body.visible = share >= 0 && share < 1;
      if (!body.visible) return;
      const p = way.getPointAt(Math.min(1, Math.max(0, share)));
      const d = way.getTangentAt(Math.min(1, Math.max(0, share)));
      body.position.set(p.x, 0, p.z);
      body.rotation.y = Math.atan2(d.z, -d.x);
      if (halt) pulling = u - halt[0] * drive - halt[1];
    };
  };
  const down: [number, number][] = [
    [-33.4, FAR + 6],
    [-33.4, -70],
    [-33.6, -52],
    [-34.6, -43],
    [-42, -36.6],
    [-56, -35.8],
    [-110, -35.8],
  ];
  const traffic = [
    // the 60 comes down Junín, waits at its post, and turns off behind the house
    vehicle(B.colectivo, down, 6, 6, [0.27, 11], 9),
    vehicle(B.taxi, down, 8, 30, undefined, 21),
    vehicle(
      B.taxi,
      [
        [-110, -31.6],
        [-60, -31.6],
        [-46, -33],
        [-37.4, -40],
        [-36.2, -54],
        [-36.2, FAR + 4],
      ],
      10,
      12,
      undefined,
      14,
    ),
    // Quintana: out from behind the café and away; and back
    vehicle(
      (kit, n) => B.car(kit, n, C.grey4),
      [
        [118, -34],
        [70, -34],
        [57, -35],
        [51, -42],
        [50.4, -56],
        [50.4, FAR + 4],
      ],
      10,
      3,
      undefined,
      9,
    ),
    vehicle(
      B.taxi,
      [
        [47.6, FAR + 4],
        [47.6, -60],
        [48.2, -47],
        [54, -39.4],
        [68, -38.6],
        [118, -38.6],
      ],
      9,
      16,
      undefined,
      12,
    ),
  ];

  // people crossing the square; they wait for the detective rather than walk through him
  const strollers = (
    [
      ["townman", [-40, -9.6], [-19, -11], [[C.blue1, C.grey2]], 1.7],
      ["townwoman", [6, -13], [40, -13], coat(C.dusk0), 1.6],
      ["youth", [32, 7], [0, 7], [[C.green3, C.wood4]], 2.6],
      ["oldman", [-22, -30], [40, -33], [], 1.2],
      ["townwoman", [-58, 6], [-22, 6.6], coat(C.green3, C.wood5), 1.5],
      ["townman", [58, 4.6], [44, 7.4], [[C.blue1, C.wood3]], 1.5],
    ] as [ModelId, [number, number], [number, number], [string, string][], number][]
  ).map(([who, from, to, recolor, speed], i) => {
    const a = [from[0] * SCALE, from[1] * SCALE] as const;
    const b = [to[0] * SCALE, to[1] * SCALE] as const;
    const body = makeCharacter(who);
    const ink = (c: string) => toon(c, { side: THREE.FrontSide });
    const swaps = new Map<THREE.Material, THREE.Material>(recolor.map(([f, t]) => [ink(f), ink(t)]));
    body.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material)) mesh.material = swaps.get(mesh.material) ?? mesh.material;
    });
    group.add(body.root);
    const frame = makeFrame();
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let gone = (i * 7.3) % (2 * len);
    return (dt: number) => {
      const back = gone > len;
      const s = back ? 2 * len - gone : gone;
      const x = a[0] + ((b[0] - a[0]) * s) / len;
      const z = a[1] + ((b[1] - a[1]) * s) / len;
      const [dx, dz] = back ? [a[0] - b[0], a[1] - b[1]] : [b[0] - a[0], b[1] - a[1]];
      const toHim = (rig.target.x - x) * dx + (rig.target.z - z) * dz;
      const held = Math.hypot(rig.target.x - x, rig.target.z - z) < 2.2 && toHim > 0;
      if (!held) gone = (gone + dt * speed) % (2 * len);
      body.root.position.set(x, heightAt(x, z), z);
      body.root.rotation.y = Math.atan2(dx, dz);
      basePose(frame, "stand");
      if (!held) walk(frame, (gone / STRIDE) * Math.PI * 2, 1, 0);
      applyFrame(body, frame, 1);
    };
  });

  const flagMat = toon(WHITE, { map: T.flagTexture(), side: THREE.DoubleSide, emissive: C.blue0 });
  const COLS = 10;
  const ROWS = 4;
  /** A flag with its hoist at the origin's side; `hung` by its upper edge from a balcony, or flown from a pole. */
  const flag = (x: number, y: number, z: number, w: number, hung: boolean) => {
    const h = w * 0.62;
    const g = new THREE.PlaneGeometry(w, h, COLS, ROWS).translate(w / 2, -h / 2, 0);
    const cloth = new THREE.Mesh(g, flagMat);
    cloth.position.set(x, y, z);
    cloth.frustumCulled = false;
    group.add(cloth);
    const pos = g.getAttribute("position") as THREE.BufferAttribute;
    const flat = pos.clone();
    return (t: number) => {
      const blown = 0.25 + 0.75 * wind.gust;
      for (let i = 0; i < pos.count; i++) {
        const px = flat.getX(i);
        const py = flat.getY(i);
        // free is 0 where it is made fast and 1 at the far edge
        const free = hung ? -py / h : px / w;
        const wave = Math.sin(t * (2.2 + 3 * wind.gust) - (hung ? px * 1.4 - py : px * 3.2) + x);
        // what is flown hangs down in a lull and lifts with the gust
        const drop = hung ? 0 : free * free * w * 0.32 * (1 - wind.gust);
        pos.setXYZ(
          i,
          px - drop * 0.5,
          py - drop,
          free * w * 0.11 * blown * wave + (hung ? free * 0.16 * wind.gust : 0),
        );
      }
      pos.needsUpdate = true;
    };
  };
  const flags = [
    flag((HOUSE.x + 5.6) * SCALE - 1.7, 9.7 * SCALE, (HOUSE.z + 1.62) * SCALE, 3.4, true),
    flag(25.4 * SCALE + 0.08, 4.1, -15.5 * SCALE, 2, false),
  ];

  // monk parakeets: out of the cemetery's trees into the rubber tree, and back
  // later; quick straight flight, all beating at once
  const FLOCK = 6;
  const parrots = (["body", "wings"] as const).map((part) => {
    const geo =
      part === "body"
        ? new THREE.BoxGeometry(0.2, 0.2, 0.75)
        : new THREE.BoxGeometry(0.55, 0.05, 0.3).translate(0.27, 0, 0);
    const mesh = new THREE.InstancedMesh(
      geo,
      toon(part === "body" ? C.green5 : C.green3),
      part === "body" ? FLOCK : FLOCK * 2,
    );
    mesh.layers.set(NO_OUTLINE);
    mesh.frustumCulled = false;
    mesh.visible = false;
    group.add(mesh);
    return mesh;
  });
  // behind the gate, so that they never cross its inscription
  const ROUTES = [
    [v(-46, 17, -58), v(28, 12.5, -16)],
    [v(18, 12, -11), v(-14, 21, -66)],
  ] as const;
  const bird = new THREE.Object3D();
  const wing = new THREE.Object3D();
  bird.add(wing);
  const fly = (t: number) => {
    const clock = (t + 14) % 44;
    const route = ROUTES[clock < 22 ? 0 : 1];
    const [a, b] = route;
    const len = a.distanceTo(b);
    const gone = (clock % 22) * 12;
    const out = gone < len + 9;
    for (const m of parrots) m.visible = out;
    if (!out) return;
    for (let i = 0; i < FLOCK; i++) {
      const u = (gone - i * 1.5) / len;
      const there = u > 0 && u < 1;
      bird.position.lerpVectors(a, b, Math.min(1, Math.max(0, u)));
      bird.position.x += Math.sin(i * 4.1) * 1.3;
      bird.position.y += Math.sin(i * 2.7) * 1.1 + 0.35 * Math.sin(t * 5 + i * 2);
      bird.position.z += Math.cos(i * 5.3) * 1.5;
      bird.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      bird.scale.setScalar(there ? 1 : 0.001);
      const beat = 0.85 * Math.sin(t * 34 + i);
      for (const side of [0, 1]) {
        wing.rotation.set(0, side ? Math.PI : 0, beat);
        bird.updateMatrixWorld(true);
        parrots[1]!.setMatrixAt(i * 2 + side, wing.matrixWorld);
      }
      parrots[0]!.setMatrixAt(i, bird.matrixWorld);
    }
    for (const m of parrots) m.instanceMatrix.needsUpdate = true;
  };

  // single beams through holes in the crown, along the sun's own way to the ground;
  // they go when the roof is lifted
  let lifted = 0;
  const HOLES = 15.6;
  if (!evening)
    for (const [i, [x, z, w]] of (
      [
        [38.1, 15.5, 0.6],
        [42.7, 17.3, 0.45],
        [32.5, 11.7, 0.4],
      ] as const
    ).entries())
      fx.push({
        kind: "shaft",
        from: [
          v(x - w / 2, HOLES, z - w / 3),
          v(x + w / 2, HOLES, z - w / 3),
          v(x + w / 2, HOLES, z + w / 3),
          v(x - w / 2, HOLES, z + w / 3),
        ],
        along: from.clone().multiplyScalar(-HOLES / from.y),
        color: C.wood7,
        strength: 0.07,
        level: (t) => (0.62 + 0.38 * Math.sin(t * (0.5 + 0.12 * i) + i * 2.1)) * (1 - lifted) * light(t),
      });

  // ======================================================================
  // Air
  // ======================================================================
  const leafInks = [C.wood5, C.wood6, C.brass1, C.wood4];
  const cup = (x: number, z: number) => v(x * SCALE + 0.16, 1.45, z * SCALE + 0.1);
  fx.push(
    // the last leaves of the planes, and what lies about when a gust comes
    {
      kind: "drift",
      colors: leafInks,
      box: { min: v(-50, 0, -13), max: v(20, 10, 3.5) },
      count: evening ? 16 : 30,
      size: 0.15,
      fall: 0.9,
      sway: 0.9,
      tumble: true,
      boost: evening ? 0.6 : 0.9,
      seed: 5,
    },
    {
      kind: "litter",
      colors: leafInks,
      box: { min: v(-44, 0, -10.4), max: v(23, 0, 6.6) },
      count: 100,
      size: 0.13,
      boost: evening ? 0.5 : 0.85,
    },
    // the rubber tree drops a big leathery leaf now and then, all the year
    {
      kind: "drift",
      colors: [C.wood6, C.brass1, C.green3, C.wood5],
      box: { min: v(20, 0, -12), max: v(46, 9.4, 7) },
      count: 7,
      size: 0.2,
      fall: 1.1,
      sway: 0.5,
      carry: 0.4,
      tumble: true,
      boost: evening ? 0.5 : 0.85,
      seed: 6,
    },
    // the peanut man's copper pan
    {
      kind: "plume",
      at: [v(43.6 * SCALE - 0.31, 1.65, -23 * SCALE)],
      count: 16,
      height: 2.8,
      width: 0.6,
      size: 0.42,
      lean: 0.6,
      color: C.grey6,
      opacity: 0.3,
    },
    // Aldana keeps a fire in the library
    {
      kind: "plume",
      at: [v((HOUSE.x + 5.4) * SCALE, 30.1 * SCALE, (HOUSE.z - 4.2) * SCALE)],
      count: 22,
      height: 6,
      width: 1.4,
      size: 0.9,
      pace: 0.09,
      lean: 2.4,
      color: evening ? C.grey3 : C.grey4,
      opacity: 0.3,
    },
  );
  // the shower goes up again from the grass as the air cools: low banks that shift
  // and thin out, over the lawns only
  const mist = evening
    ? (
        [
          [-3, 0.7, -5.4, 18],
          [-34.4, 0.35, -1.2, 11],
          [15.6, 0.35, 0.4, 10],
          [-29, 0.05, 8.4, 24],
          [9, 0.05, 9, 26],
          [31, 0.05, 8.2, 22],
          [-3.4, 0.1, -21.4, 14],
        ] as const
      ).map(([x, y, z, w]) => {
        const sheet = new THREE.Mesh(
          new THREE.PlaneGeometry(w, w / 10),
          new THREE.MeshBasicMaterial({ map: T.mistTexture(), color: C.blue3, transparent: true, depthWrite: false }),
        );
        sheet.layers.set(NO_OUTLINE);
        sheet.position.set(x, y + w / 20, z);
        sheet.userData = { x };
        group.add(sheet);
        return sheet;
      })
    : [];
  if (evening) {
    fx.push(
      // the lamps up the two streets, the café's globes, the lanterns on Aldana's gate
      {
        kind: "halo",
        at: [-50, -66, -82].flatMap((z) =>
          [JUNIN[1] + 1.2, QUINTANA[0] - 1.2].flatMap((x) =>
            [-0.95, 0.95].map((s) => v((x + s) * SCALE, 8.8 * SCALE, z * SCALE)),
          ),
        ),
        radius: 1.3,
        color: LAMP,
        strength: 0.42,
      },
      {
        kind: "halo",
        at: [-4.1, 2.9].map((x) => v((69.5 + x) * SCALE, 4.2 * SCALE, -19.3 * SCALE)),
        radius: 1.1,
        color: LAMP,
        strength: 0.42,
      },
      {
        kind: "glints",
        box: { min: v(-28, 0.06, -23), max: v(26, 0.06, -9) },
        count: 34,
        pace: 0.8,
        color: C.brass3,
        boost: 0.9,
      },
    );
  } else {
    fx.push(
      {
        kind: "plume",
        at: [cup(60.6, -12.6), cup(66.4, -11.4), cup(73, -12.2)],
        count: 8,
        height: 0.8,
        width: 0.14,
        size: 0.13,
        color: C.grey6,
        opacity: 0.32,
      },
      // midges in the beams
      {
        kind: "swarm",
        at: [v(25.6, 4.6, 3), v(30.4, 4.8, 5.2)],
        count: 9,
        radius: 0.8,
        pace: 1.1,
        color: C.skin1,
        boost: 0.9,
      },
      // doves: on the crown of the big lawn, before the gate, by the bed, on the terrace side
      { kind: "pigeons", at: v(MOUNDS[0][0] * SCALE, 1.08, MOUNDS[0][1] * SCALE), radius: 1.5, count: 5, seed: 3 },
      { kind: "pigeons", at: v(-13.6, 0, -19.4), radius: 1.8, count: 6, seed: 4 },
      { kind: "pigeons", at: v(-15.4, 0, -4.8), radius: 2, count: 6, seed: 8 },
      { kind: "pigeons", at: v(42.6, 0, 1.6), radius: 1.5, count: 4, seed: 9 },
    );
  }

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: -17 * SCALE, z: 4.6 * SCALE, yaw: 2.9 },
      gate: { x: HOUSE.x * SCALE, z: -11 * SCALE, yaw: 0.6 },
    },
    // a little lower and wider than the common one, or the gate would lose its attic
    camera: { ...OUTDOORS, pitch: 15, fov: 50 },
    cameraBounds: { minX: -30, maxX: 31, minZ: -36, maxZ: -4.4 },
    heightAt,
    ambience: "buenos_street",
    fill: evening
      ? { sky: "#3b4468", ground: "#261c30", intensity: 2.1 }
      : { sky: "#a0a6c8", ground: "#5c484a", intensity: 2.5 },
    views: { arrival: { pos: v(-7, 19.5, 52), target: v(-7, 8.4, -16), fov: 45 } },
    fx,
    // from the west, so that the flags fly away from their poles
    wind: { x: 1.3, z: 0.35 },
    haze: evening
      ? { color: "#4a3f66", near: 70, far: 160, amount: 0.42 }
      : { color: "#b4c2dc", near: 72, far: 160, amount: 0.55 },
    cold: evening,
    tread: (x, z) =>
      evening &&
      PUDDLES.some(([px, pz, w, d]) => Math.hypot((x / SCALE - px) / (w / 2), (z / SCALE - pz) / (d * 0.7)) < 1)
        ? "wet"
        : null,
    animate: (t, dt) => {
      const { x: hx, z: hz } = rig.target;
      const playing = rig.view === null;
      for (const { body, screen: s } of standing) {
        s.shown = !(playing && s.z - hz > 7 && Math.abs(s.x - hx) < 23);
        body.visible = s.shown;
      }
      // the roof of leaves goes up out of the frame as the camera comes in under its back edge
      const inside = playing && hx > 2 ? THREE.MathUtils.smoothstep(-hz, 13, 19) : 0;
      lifted = inside;
      roof.position.y = inside * 15;
      roof.visible = inside < 1;
      for (const drive of traffic) drive(t);
      for (const stroll of strollers) stroll(dt);
      for (const wave of flags) wave(t);
      hems.forEach((h, i) => {
        h.rotation.x =
          -0.05 - 0.3 * wind.gust + (0.05 + 0.22 * wind.gust) * Math.sin(t * (2.6 + 3 * wind.gust) + i * 1.7);
      });
      // the shade stirs, a texel or two; more in a gust
      const stir = 0.06 + 0.2 * wind.gust;
      shade.forEach((g, i) => {
        g.position.x = stir * Math.sin(t * (0.9 + (i % 3) * 0.23) + i * 1.9);
        g.position.z = stir * 0.6 * Math.sin(t * (0.7 + (i % 2) * 0.3) + i);
      });
      roof.position.x = 0.14 * wind.gust * Math.sin(t * 1.9);
      mist.forEach((m, i) => {
        m.position.x = (m.userData as { x: number }).x + 1.6 * Math.sin(t * 0.07 + i * 1.3);
        m.material.opacity = (0.2 + 0.1 * Math.sin(t * 0.16 + i * 2.2)) * (1 - 0.6 * wind.gust);
      });
      if (!evening) fly(t);
    },
  };
};
