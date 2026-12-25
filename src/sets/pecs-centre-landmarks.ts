/**
 * The buildings of Széchenyi tér everybody knows, at their size: county hall,
 * town hall, Nádor, and the mosque at six tenths, which still fills the north.
 * Shapes from photographs of 2004-2015: docs/reference/pecs.md.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import type { Cloth } from "./pecs-centre-air";
import { bow, flag } from "./pecs-centre-buildings";
import * as F from "./pecs-centre-fronts";
import { unlit } from "./pecs-centre-parts";
import { COUNTY, frame, ground, MOSQUE, NADOR, TOWN } from "./pecs-centre-plan";
import { clockTexture, DIAL, slateTexture, tilesTexture } from "./pecs-centre-textures";
import { flat, stand } from "./pecs-centre-things";

const HU = [C.red4, C.grey6, C.green4] as const;
const EU = [C.blue2, C.brass2, C.blue2] as const;
const half = (r: number, seg: number, rows: number) =>
  new THREE.SphereGeometry(r, seg, rows, 0, Math.PI * 2, 0, Math.PI / 2);

/** A flag at twice its old size, on a front. */
/** A flag's pole on the wall; the cloth itself goes to `loose`, for the wind to move. */
const bigFlag = (k: Kit, x: number, y: number, hues: readonly string[], loose: Cloth[]) => {
  k.push(x, y, 0, 0, 2.1);
  flag(k, 0, 0);
  k.pop();
  loose.push({ at: k.here(x + 0.06, y + 1.5, 2.55), yaw: k.yaw(), w: 1.5, h: 0.63 * hues.length, hues, held: "pole" });
};

export function countyHall(k: Kit, advent: boolean, flank: THREE.Texture, loose: Cloth[]) {
  const pale = toon(C.grey6);
  const white = toon(C.grey5);
  const snow = toon(C.grey6);
  const iron = toon(C.ink3);
  const roof = flat(F.tileField("red", advent));
  const h = F.HEIGHTS.county;
  const { x, z } = frame(COUNTY);
  stand(
    k,
    COUNTY,
    {
      h,
      y: ground(x, z) - 1.1,
      depth: 17,
      face: F.countyFront(advent, frame(COUNTY).w),
      wall: C.grey5,
      roof,
      rise: 6,
      hip: 3,
      ends: [flank, null],
      snowy: advent,
    },
    (w) => {
      // the corner tower over the coffee house: a round bay up four storeys, a red-scaled dome
      const L = -w / 2 + 0.6;
      const r = 3.3;
      k.cyl(r, r, h + 1.5, L, -1, -1.6, white, 18);
      for (const y of [8.4, 9.2, 16.8, 22.8, h]) k.cyl(r + 0.4, r + 0.3, 0.5, L, y, -1.6, pale, 18);
      for (const [y, wh] of [
        [2.2, 4.6],
        [11.2, 4.4],
        [18, 3.6],
        [23.8, 3.2],
      ] as const)
        for (let i = 0; i < 6; i++) {
          const a = -1.9 + i * 0.62;
          k.box(1.5, wh + 0.5, 0.12, L + Math.sin(a) * r, y - 0.2, -1.6 + Math.cos(a) * r, pale, { rot: [0, a, 0] });
          k.box(
            1.1,
            wh,
            0.2,
            L + Math.sin(a) * r,
            y,
            -1.6 + Math.cos(a) * r,
            toon(advent && (i + Math.floor(y)) % 3 === 0 ? C.brass2 : y < 5 ? C.wood3 : C.blue0),
            {
              rot: [0, a, 0],
            },
          );
        }
      k.cyl(r + 0.2, r + 0.2, 1.2, L, h + 0.4, -1.6, pale, 18);
      const dome = half(r, 18, 8);
      dome.scale(1, 1.35, 1);
      k.add(dome, L, h + 1.6, -1.6, toon(C.red3));
      for (let i = 0; i < 8; i++)
        k.add(new THREE.TorusGeometry(r + 0.05, 0.09, 3, 14, Math.PI), L, h + 1.6, -1.6, toon(C.brass2), {
          rot: [0, (i / 8) * Math.PI, 0],
        });
      k.cyl(0.5, 0.9, 1.2, L, h + 5.8, -1.6, iron, 9);
      k.cyl(0.7, 0.5, 0.5, L, h + 7, -1.6, toon(C.ink4), 9);
      k.cyl(0.05, 0.4, 2.4, L, h + 7.5, -1.6, iron, 7);
      if (advent) k.sphere(1.7, L, h + 5.4, -1.6, snow, { squash: [1.2, 0.35, 1.2] });
      // gable, patterned roof with its iron crest, balcony on brackets, flags
      const g = new THREE.Shape([new THREE.Vector2(-7.4, 0), new THREE.Vector2(7.4, 0), new THREE.Vector2(0, 3.6)]);
      k.add(new THREE.ExtrudeGeometry(g, { depth: 1, bevelEnabled: false }), 0, h, -0.3, pale);
      k.box(4.2, 0.8, 0.1, 0, h + 0.7, 0.75, toon(C.blue2));
      k.taper(17, 5.4, 9, [13, 4], 0, h + 0.2, -6.4, flat(tilesTexture(advent, true)), { worldUV: [4, 4] });
      for (let i = -12; i <= 12; i++) k.box(0.1, i % 4 ? 0.7 : 1.6, 0.1, i * 0.5, h + 5.6, -4.6, iron, { cast: false });
      k.box(15.6, 0.5, 1.6, 0, 9.2, 0.8, pale);
      for (let i = -3; i <= 3; i++) k.box(0.5, 0.9, 1.2, i * 2.4, 8.4, 0.6, white);
      k.box(15.6, 0.16, 0.16, 0, 10.7, 1.5, iron);
      for (let i = 0; i <= 38; i++) k.box(0.07, 1.1, 0.07, -7.7 + i * 0.405, 9.7, 1.5, iron, { cast: false });
      for (const [fx, hues] of [
        [-4.2, EU],
        [-0.8, HU],
        [2.6, [C.green3, C.green3, C.brass2]],
      ] as const)
        bigFlag(k, fx, 10.4, hues, loose);
      // the awning of the coffee house, its valance, and the lamps under it
      k.box(11.6, 0.16, 4.6, -w / 2 + 9.6, 5.8, 2.2, pale, { rot: [0.24, 0, 0] });
      loose.push({
        at: k.here(-w / 2 + 3.8, 5.36, 4.46),
        yaw: k.yaw(),
        w: 11.6,
        h: 0.8,
        hues: [C.grey5, C.grey6],
        held: "eaves",
      });
      if (advent) k.box(11.5, 0.12, 4.4, -w / 2 + 9.6, 5.96, 2.2, snow, { rot: [0.24, 0, 0] });
      for (const dx of [4.1, 9.6, 15.1]) k.cyl(0.07, 0.09, 4.9, -w / 2 + dx, 0, 4.3, iron, 6);
    },
  );
}

export function townHall(k: Kit, advent: boolean, flank: THREE.Texture, loose: Cloth[]) {
  const gold = toon(C.brass2);
  const cream = toon(C.grey5);
  const white = toon(C.grey6);
  const lead = toon(C.ink4);
  const green = toon(C.green1);
  const snow = toon(C.grey6);
  const h = F.HEIGHTS.town;
  const slates = flat(slateTexture(advent));
  stand(
    k,
    TOWN,
    {
      h,
      y: -0.2,
      depth: 18,
      face: F.townFront(advent, frame(TOWN).w),
      wall: C.brass2,
      roof: slates,
      rise: 5,
      hip: 2,
      ends: [flank, flank],
      snowy: advent,
    },
    (w) => {
      for (const x of [-w / 2 + 3, w / 2 - 3]) {
        k.box(6, 2.6, 5, x, h, -2.4, gold);
        bow(k, 6.2, 3, 0.7, x, h, 0.2, white);
        bow(k, 5.2, 2.4, 0.2, x, h, 0.85, gold);
        k.sphere(0.6, x, h + 1.2, 1.1, white);
        k.taper(6.6, 2.4, 6, [3.8, 3.4], x, h + 2.6, -2.6, advent ? snow : green);
        // the pavilions stand a little out of the line, in two square piers
        for (const s of [-1, 1]) k.box(0.9, h - 9, 0.35, x + s * 2.7, 8.6, 0.14, toon(C.brass3));
      }
      k.box(13, 1.6, 1.2, 0, h, -0.4, gold);
      bow(k, 13.6, 5.6, 0.9, 0, h, 0, white);
      bow(k, 12, 4.6, 0.25, 0, h, 0.8, gold);
      k.box(1.7, 2.2, 0.4, 0, h + 0.9, 1.05, white);
      // two reclining figures hold it, knees outward
      for (const s of [-1, 1]) {
        k.sphere(0.42, s * 1.5, h + 2.5, 1.05, white);
        k.box(1.3, 0.8, 0.4, s * 1.9, h + 1.4, 1.0, white, { rot: [0, 0, -s * 0.7] });
        k.box(1.9, 0.62, 0.4, s * 2.9, h + 0.7, 1.0, cream, { rot: [0, 0, -s * 0.14] });
        k.box(1.0, 0.34, 0.34, s * 4.0, h + 0.6, 1.0, white, { rot: [0, 0, s * 0.1] });
        k.box(0.9, 0.26, 0.3, s * 1.2, h + 2.0, 1.2, cream, { rot: [0, 0, s * 0.5] });
      }
      k.sphere(0.7, 0, h + 5.9, 0.4, white);
      // the dome behind, swelling to an onion and a spike
      k.taper(12, 5, 11, [7, 6.4], 0, h + 1, -7.4, lead);
      k.sphere(2.5, 0, h + 7.2, -7.4, lead, { squash: [1, 0.8, 1] });
      k.cyl(0.12, 0.9, 3.4, 0, h + 8.8, -7.4, lead, 9);
      if (advent) k.box(7, 0.2, 5, 0, h + 6, -6.8, snow);
      // balcony over the door
      k.box(8.4, 0.45, 2, 0, 8.4, 0.9, white);
      for (let i = 0; i <= 20; i++) k.box(0.08, 1.2, 0.08, -4 + i * 0.4, 8.85, 1.8, toon(C.ink3), { cast: false });
      k.box(8.4, 0.14, 0.14, 0, 10, 1.8, toon(C.ink3));
      for (const [x, hues] of [
        [-3.4, EU],
        [0, HU],
        [3.4, [C.brass3, C.blue1, C.brass3]],
      ] as const)
        bigFlag(k, x, 9.6, hues, loose);

      // the clock tower, over the corner of Király utca
      const tx = -w / 2 + 6;
      const tz = -7.5;
      const T = h + 1;
      // the shaft is cut short, so that the clock is in the arrival view
      const SHAFT = 6.6;
      const up = T + SHAFT - 12;
      k.box(8.4, T, 8.4, tx, 0, tz, gold);
      bow(k, 8.2, 3, 0.5, tx, h - 0.5, tz + 4.1, white);
      k.box(7.2, SHAFT, 7.2, tx, T, tz, cream);
      for (const [turn] of [[0], [-Math.PI / 2]] as const) {
        k.push(tx, 0, tz, turn);
        for (const s of [-1, 1]) k.box(0.9, SHAFT, 0.3, s * 2.9, T, 3.68, white);
        for (const y of [T + 1.8]) k.box(1.5, 3.4, 0.2, 0, y, 3.62, toon(advent ? C.brass2 : C.ink4));
        k.pop();
      }
      k.box(8.6, 0.7, 8.6, tx, up + 12, tz, white);
      k.box(6.4, 7, 6.4, tx, up + 12.7, tz, cream);
      for (const turn of [0, -Math.PI / 2, Math.PI / 2]) {
        k.push(tx, 0, tz, turn);
        k.cyl(2.9, 2.9, 0.6, 0, up + 16.4, 3.1, gold, 18, { rot: [Math.PI / 2, 0, 0] });
        const dial = unlit(clockTexture(advent, advent ? 5 : 3, advent ? 10 : 35), advent ? 1.6 : 0.98);
        k.panel(DIAL.size, DIAL.size, 0, up + 16.7, 3.5, dial);
        k.pop();
      }
      const bell = half(4.2, 14, 6);
      k.add(bell, tx, up + 19.6, tz, lead);
      k.cyl(4.3, 4.3, 0.36, tx, up + 19.5, tz, toon(C.ink3), 14);
      k.cyl(1.3, 1.6, 2.6, tx, up + 23, tz, toon(C.ink3), 8);
      k.add(half(1.8, 10, 5), tx, up + 25.6, tz, lead);
      k.cyl(1.9, 1.9, 0.24, tx, up + 25.4, tz, toon(C.ink3), 10);
      k.cyl(0.06, 0.3, 3.4, tx, up + 27, tz, lead, 6);
      if (advent) k.sphere(3.6, tx, up + 21, tz, snow, { squash: [1.1, 0.5, 1.1] });
    },
  );
}

export function nadorHotel(k: Kit, advent: boolean) {
  const h = F.HEIGHTS.nador;
  stand(
    k,
    NADOR,
    {
      h,
      y: 3,
      depth: 15,
      face: F.nadorFront(advent, frame(NADOR).w),
      wall: C.wood7,
      roof: flat(F.tileField("red", advent)),
      rise: 4,
      hip: 2,
      snowy: advent,
    },
    () => {
      k.box(14.4, 2.2, 1.2, 0, h, -0.6, toon("#a8603a"));
      k.panel(14.5, 5, 0, h + 2.5, 0.2, unlit(F.nadorGable(), advent ? 0.7 : 0.95));
      k.box(11, 2.8, 7, 0, h + 2.6, -5.6, toon(C.ink4));
      k.box(11.6, 0.3, 7.6, 0, h + 5.4, -5.6, toon(advent ? C.grey6 : C.grey3));
      k.cyl(0.06, 0.3, 3.6, 0, h + 5.6, -5.6, toon(C.ink4), 6);
      k.box(9.6, 0.4, 1.6, 0, 8.6, 0.8, toon("#dc9a5a"));
    },
  );
}

export function mosque(k: Kit, advent: boolean) {
  const { x, z, y, yaw, side, h } = MOSQUE;
  const s = side / 2;
  const chop = 3.4;
  const snow = toon(C.grey6);
  const copper = toon(C.green4);
  k.push(x, y, z, yaw);
  const plan = new THREE.Shape(
    (
      [
        [-s, s],
        [s - chop, s],
        [s, s - chop],
        [s, -s],
        [-s + chop, -s],
        [-s, -s + chop],
      ] as const
    ).map(([a, b]) => new THREE.Vector2(a, -b)),
  );
  const hall = new THREE.ExtrudeGeometry(plan, { depth: h, bevelEnabled: false });
  hall.rotateX(-Math.PI / 2);
  k.add(hall, 0, 0, 0, flat(F.rubbleTexture(), advent), { worldUV: [12, 12] });
  const len = side - chop;
  k.panel(len, h, -chop / 2, h / 2, s + 0.04, flat(F.mosqueFront(advent, len, h, true), advent));
  k.panel(len, h, -s - 0.04, h / 2, chop / 2, flat(F.mosqueFront(advent, len, h, false), advent), {
    rot: [0, -Math.PI / 2, 0],
  });
  for (const [a, b, turn] of [
    [-chop / 2, s + 0.2, 0],
    [-s - 0.2, chop / 2, Math.PI / 2],
  ] as const)
    k.box(len + 0.6, 0.36, 0.7, a, h - 0.2, b, advent ? snow : copper, { rot: [0, turn, 0] });
  k.box(5, 0.36, 0.7, s - chop / 2 + 0.1, h - 0.2, s - chop / 2 + 0.1, advent ? snow : copper, {
    rot: [0, Math.PI / 4, 0],
  });
  // the copper pipe down the corner between the two walls
  k.cyl(0.26, 0.26, h, -s - 0.1, 0, s + 0.1, toon(C.green5), 7);
  for (const py of [3.4, 7.6, 11.6]) k.cyl(0.36, 0.36, 0.2, -s - 0.1, py, s + 0.1, copper, 7);
  k.box(side - 1.6, 0.3, side - 1.6, 0, h - 0.08, 0, advent ? snow : flat(slateTexture(false)), { worldUV: [4, 4] });
  const R = 10.3;
  const dh = 3;
  const drum = new THREE.CylinderGeometry(R, R, dh, 8, 1, false, Math.PI / 8);
  k.add(drum, 0, h + dh / 2, 0, flat(F.drumFront(advent, 2 * R * Math.sin(Math.PI / 8), dh), advent));
  k.cyl(R + 0.45, R + 0.35, 0.36, 0, h + dh, 0, advent ? snow : copper, 8, { rot: [0, Math.PI / 8, 0] });
  const dome = half(R - 0.25, 40, 14);
  dome.scale(1, 0.7, 1);
  k.add(
    dome,
    0,
    h + dh + 0.3,
    0,
    toon("#ffffff", { map: F.domeSkin(advent), emissive: advent ? C.green1 : undefined }),
  );
  const top = y + h + dh + 0.3 + (R - 0.25) * 0.7;
  k.pop();
  // a crescent on its back, the cross standing in it, turned to the town
  const gilt = advent ? glow(C.brass3, 1.5) : toon(C.brass3, { emissive: C.brass1 });
  k.push(x, top, z);
  k.cyl(0.16, 0.4, 0.9, 0, -0.1, 0, gilt, 8);
  k.sphere(0.4, 0, 1.0, 0, gilt);
  k.add(new THREE.TorusGeometry(0.95, 0.2, 5, 16, Math.PI * 1.2), 0, 2.3, 0, gilt, { rot: [0, 0, Math.PI * 0.9] });
  k.box(0.28, 2.6, 0.28, 0, 1.4, 0, gilt);
  k.box(1.5, 0.28, 0.28, 0, 2.95, 0, gilt);
  k.pop();

  // the curved church of 1942 behind its west side: tall slots of glass, a low cone of tiles
  k.push(-21, 3.4, -88);
  k.add(new THREE.CylinderGeometry(10.5, 10.5, 12, 32), 0, 6, 0, flat(F.ashlarFace(9, 9, 1942), advent), {
    worldUV: [9, 9],
  });
  k.cyl(11, 11, 0.6, 0, 12, 0, advent ? snow : toon(C.grey5), 32);
  k.cyl(1, 10.2, 3, 0, 12.6, 0, advent ? snow : flat(F.tileField("red", false)), 32, { worldUV: [8, 8] });
  for (let i = 0; i < 9; i++) {
    const a = -1.4 + i * 0.32;
    k.box(1.5, 7.4, 0.3, Math.sin(a) * 10.45, 2.6, Math.cos(a) * 10.45, toon(advent ? C.brass2 : C.ink3), {
      rot: [0, a, 0],
    });
  }
  k.pop();
}

/** A stone saint on a small base, feet at y: robe in folds, cloak, an arm raised or a hand at the breast. */
function saint(k: Kit, x: number, y: number, z: number, turn: number, kind: number, h = 3) {
  const lit = toon(C.grey6);
  const fold = toon(C.grey5);
  const deep = toon(C.grey4);
  k.push(x, y, z, turn, h / 3);
  k.cyl(0.5, 0.56, 0.2, 0, 0, 0, fold, 8);
  // the robe swells at the hem and is gathered at the girdle
  k.cyl(0.3, 0.46, 1.2, 0.04, 0.2, 0, lit, 7);
  for (let i = 0; i < 5; i++)
    k.box(0.07, 1.1, 0.08, -0.28 + i * 0.14, 0.22, 0.34 - Math.abs(i - 2) * 0.05, i % 2 ? deep : fold, {
      rot: [-0.09, 0, (i - 2) * 0.05],
      cast: false,
    });
  k.cyl(0.33, 0.29, 0.75, 0, 1.38, 0, lit, 8);
  k.sphere(0.36, 0, 2.08, 0, lit, { squash: [1.15, 0.55, 0.8] });
  // the cloak hangs behind and is thrown across
  k.box(0.78, 1.7, 0.16, 0, 0.4, -0.28, fold, { rot: [0.08, 0, 0] });
  k.box(0.2, 1.0, 0.16, 0.2, 1.1, 0.27, fold, { rot: [0, 0, 0.55], cast: false });
  k.cyl(0.1, 0.12, 0.2, 0, 2.2, 0, fold, 6);
  k.sphere(0.2, 0, 2.52, 0.02, lit, { squash: [0.88, 1.12, 0.95] });
  k.sphere(0.21, 0, 2.6, -0.06, deep, { squash: [1, 0.95, 0.95] });
  if (kind % 2) k.cyl(0.05, 0.13, 0.26, 0, 2.24, 0.14, deep, 5);
  const arm = (s: number, raise: number) => {
    k.push(s * 0.38, 2.02, 0.02);
    k.box(0.17, 0.62, 0.2, s * 0.05, -0.56, 0.02, lit, { rot: [-raise * 0.5, 0, s * 0.2] });
    k.box(0.14, 0.5, 0.15, s * (raise > 1 ? 0.12 : -0.1), raise > 1 ? -0.2 : -0.66, 0.28, lit, {
      rot: [raise > 1 ? 0.5 : 1.2, 0, s * -0.4],
    });
    k.pop();
  };
  arm(1, kind === 1 ? 1.4 : 0.6);
  arm(-1, kind === 2 ? 1.4 : 0.6);
  // what one knows them by: a staff, a book, a tree stump
  if (kind === 0) k.box(0.07, 2.7, 0.07, 0.56, 0.1, 0.3, deep);
  if (kind === 1) k.box(0.36, 0.44, 0.12, -0.2, 1.3, 0.42, fold, { rot: [0.2, 0.2, 0] });
  if (kind === 2) k.cyl(0.16, 0.24, 1.7, -0.48, 0.1, -0.1, fold, 6);
  k.pop();
}

/** A child's head between two wings. */
function cherub(k: Kit, x: number, y: number, z: number, s = 1) {
  const lit = toon(C.grey6);
  k.sphere(0.2 * s, x, y, z, lit);
  for (const d of [-1, 1]) {
    k.box(0.42 * s, 0.16 * s, 0.08, x + d * 0.32 * s, y - 0.06 * s, z - 0.06, toon(C.grey5), { rot: [0, 0, d * 0.5] });
    k.box(0.3 * s, 0.12 * s, 0.08, x + d * 0.3 * s, y - 0.2 * s, z - 0.05, toon(C.grey4), { rot: [0, 0, d * 0.15] });
  }
}

/**
 * The Trinity column (Kiss György, 1908), twenty units high: a pedestal of four
 * piers with a segmental arch and a bronze relief on every side, saints on its
 * corners, the Trinity seated above with a gilded cross, the obelisk wound with
 * cloud and cherubs, and the gilded glory. Steps on the south side.
 */
export function column(k: Kit, x: number, z: number, advent: boolean) {
  const stone = toon(C.grey5);
  const lit = toon(C.grey6);
  const dim = toon(C.grey4);
  const snow = toon(C.grey6);
  const gold = advent ? glow(C.brass3, 1.4) : toon(C.brass3, { emissive: C.brass1 });
  const oct = { rot: [0, Math.PI / 8, 0] as [number, number, number] };
  k.push(x, ground(x, z) - 0.1, z);
  k.cyl(5.2, 5.3, 0.5, 0, 0, 0, toon(C.grey3), 8, oct);
  k.cyl(5.25, 5.25, 0.08, 0, 0.5, 0, dim, 8, oct);
  k.cyl(4.1, 4.2, 0.5, 0, 0.5, 0, stone, 8, oct);
  if (advent) k.cyl(4.0, 4.0, 0.06, 0, 1.0, 0, snow, 8, oct);
  for (let i = 0; i < 4; i++) {
    k.box(4.4, 0.25 * (4 - i), 0.6, 0, 0, 5.6 - i * 0.6, i % 2 ? dim : stone);
    k.box(4.4, 0.05, 0.12, 0, 0.25 * (4 - i), 5.86 - i * 0.6, lit, { cast: false });
  }
  const B = 1.0;
  k.box(3.0, 5.0, 3.0, 0, B, 0, toon(C.grey3));
  // a wall with an arch in it, on each side
  const plate = new THREE.Shape([
    new THREE.Vector2(-1.75, 0),
    new THREE.Vector2(1.75, 0),
    new THREE.Vector2(1.75, 5),
    new THREE.Vector2(-1.75, 5),
  ]);
  const hole = new THREE.Path();
  hole.moveTo(-1.1, 1.7).lineTo(1.1, 1.7).lineTo(1.1, 3.4).absarc(0, 3.4, 1.1, 0, Math.PI, false).lineTo(-1.1, 1.7);
  plate.holes.push(hole);
  for (let side = 0; side < 4; side++) {
    k.push(0, B, 0, (side * Math.PI) / 2);
    k.add(new THREE.ExtrudeGeometry(plate, { depth: 0.55, bevelEnabled: false }), 0, 0, 1.4, stone);
    k.box(2.3, 3.0, 0.06, 0, 1.65, 1.56, toon(C.ink3), { cast: false });
    // the plague year in bronze
    for (const [dx, h, dy] of [
      [-0.7, 1.3, 0],
      [-0.3, 1.0, 0.4],
      [0.1, 1.5, 0],
      [0.5, 1.1, 0.1],
      [0.8, 0.8, 0],
    ] as const) {
      k.taper(0.3, h, 0.14, [0.22, 0.1], dx, 1.72 + dy, 1.66, toon(dx < 0 ? C.green3 : C.green2), { cast: false });
      k.sphere(0.12, dx, 1.84 + dy + h, 1.68, toon(C.green4), { cast: false });
    }
    // the table under it, panelled, and the bowed cornice with its keystone
    k.box(2.6, 0.2, 0.9, 0, 1.4, 1.9, lit);
    k.box(2.3, 1.2, 0.7, 0, 0.2, 1.85, stone);
    k.box(1.6, 0.7, 0.06, 0, 0.45, 2.22, dim, { cast: false });
    k.box(0.5, 0.12, 0.06, 0, 0.74, 2.26, lit, { cast: false });
    k.box(0.12, 0.5, 0.06, 0, 0.55, 2.26, lit, { cast: false });
    bow(k, 3.8, 1.15, 0.5, 0, 4.55, 1.75, lit);
    bow(k, 3.1, 0.8, 0.1, 0, 4.55, 2.2, dim);
    k.box(0.5, 0.8, 0.3, 0, 4.5, 2.2, lit);
    cherub(k, 0, 5.2, 2.42, 0.9);
    k.pop();
  }
  // the piers on the diagonals, scrolled at the foot
  for (let i = 0; i < 4; i++) {
    k.push(0, B, 0, Math.PI / 4 + (i * Math.PI) / 2);
    k.taper(1.3, 0.5, 1.4, [1.2, 1.2], 0, 0, 2.55, dim);
    k.taper(1.05, 4.2, 1.2, [0.85, 0.8], 0, 0.5, 2.45, stone);
    k.box(0.5, 2.8, 0.1, 0, 1.2, 3.0, lit, { rot: [-0.05, 0, 0], cast: false });
    k.cyl(0.42, 0.42, 1.16, 0, 0.35, 3.1, lit, 10, { rot: [0, 0, Math.PI / 2] });
    k.box(1.2, 0.3, 1.2, 0, 4.7, 2.4, lit);
    k.box(1.4, 0.22, 1.4, 0, 5.0, 2.4, stone);
    if (advent) k.box(1.3, 0.08, 1.3, 0, 5.22, 2.4, snow);
    k.pop();
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    saint(k, Math.sin(a) * 2.45, B + 5.2, Math.cos(a) * 2.45, a > Math.PI ? a - Math.PI * 2 : a, i % 3, 3.1);
  }
  // the upper block with a saint before it
  k.taper(3.0, 0.5, 3.0, [2.7, 2.7], 0, B + 5.0, 0, lit);
  k.taper(2.5, 3.0, 2.5, [2.2, 2.2], 0, B + 5.5, 0, stone);
  for (const s of [-1, 1]) k.box(0.3, 2.7, 0.12, s * 0.95, B + 5.6, 1.2, lit, { cast: false });
  saint(k, 0, B + 5.4, 1.7, 0, 1, 3.2);
  k.box(2.8, 0.26, 2.8, 0, B + 8.5, 0, lit);
  k.box(3.1, 0.2, 3.1, 0, B + 8.76, 0, stone);
  if (advent) k.box(3.0, 0.08, 3.0, 0, B + 8.96, 0, snow);
  // Father and Son enthroned on cloud, the globe between, the cross on the Son's shoulder
  const T = B + 8.9;
  for (const [dx, r, dy] of [
    [-1.1, 0.42, 0.2],
    [-0.5, 0.5, 0.16],
    [0.2, 0.46, 0.2],
    [0.8, 0.44, 0.14],
    [1.2, 0.34, 0.2],
  ] as const)
    k.sphere(r, dx, T + dy, 1.05, dx % 0.5 ? lit : stone, { squash: [1.2, 0.8, 1] });
  saint(k, -0.75, T + 0.35, 0.85, -0.15, 2, 2.5);
  saint(k, 0.75, T + 0.35, 0.85, 0.2, 1, 2.5);
  k.sphere(0.32, 0, T + 1.3, 1.3, gold);
  k.box(0.18, 3.6, 0.18, -1.35, T + 0.7, 1.15, gold, { rot: [0, 0, 0.62] });
  k.box(1.5, 0.18, 0.18, -2.05, T + 3.3, 1.15, gold, { rot: [0, 0, 0.62] });
  // the obelisk
  k.taper(1.75, 9.2, 1.75, [0.85, 0.85], 0, T, 0, stone);
  for (const s of [-1, 1])
    k.taper(0.12, 8.8, 0.1, [0.08, 0.06, -s * 0.4], s * 0.82, T + 0.2, 0.84, lit, { rot: [-0.045, 0, 0], cast: false });
  const q = [0.2, 0.7, 0.4, 0.9, 0.1, 0.6, 0.35, 0.8];
  for (let i = 0; i < 34; i++) {
    // cloud climbing round it from left to right and back
    const t = i / 33;
    const y = T + 2.7 + t * 5.2;
    const w = 0.86 - t * 0.3;
    const side = Math.sin(t * 9 + 0.6);
    k.sphere(
      0.2 + q[i % 8]! * 0.2,
      side * w,
      y + q[(i * 3) % 8]! * 0.25,
      w + 0.02 - Math.abs(side) * 0.12,
      i % 3 ? lit : dim,
      { squash: [1.15, 0.85, 0.8] },
    );
  }
  for (const [dx, dy] of [
    [0.4, 3.5],
    [-0.35, 5.0],
    [0.25, 6.6],
  ] as const)
    cherub(k, dx, T + dy, 1.12 - dy * 0.05, 0.95);
  // capital, ball, star of rays with the dove
  k.taper(0.9, 0.4, 0.9, [1.5, 1.5], 0, T + 9.2, 0, lit);
  k.box(1.6, 0.2, 1.6, 0, T + 9.6, 0, stone);
  if (advent) k.box(1.5, 0.08, 1.5, 0, T + 9.8, 0, snow);
  k.cyl(0.14, 0.5, 0.8, 0, T + 9.8, 0, gold, 8);
  const Y = T + 11.5;
  for (let i = 0; i < 12; i++) {
    const long = i % 2 ? 1.05 : 1.5;
    k.push(0, Y, 0);
    k.add(
      new THREE.ConeGeometry(0.13, long, 4),
      Math.sin((i / 12) * Math.PI * 2) * long * 0.5,
      Math.cos((i / 12) * Math.PI * 2) * long * 0.5,
      0,
      glow(C.brass3, advent ? 1.5 : 1),
      {
        rot: [0, 0, (-i / 12) * Math.PI * 2],
        cast: false,
      },
    );
    k.pop();
  }
  k.sphere(0.42, 0, Y, 0.05, gold, { squash: [1, 1, 0.5] });
  k.box(0.9, 0.16, 0.1, 0, Y + 0.02, 0.3, lit);
  k.box(0.2, 0.5, 0.1, 0, Y - 0.24, 0.3, lit);
  k.collide(0, 0, 9.2, 9.2);
  k.collide(0, 5.2, 4.4, 1.6);
  k.pop();
}
