/**
 * ch09 / ch10 — Jókai tér in February 2014 and the block behind the shop. The
 * play camera looks west from the foot of the Elephant House: the shop's front
 * at Ferencesek utcája 1 in the middle, the mouth of Ferencesek utcája beside
 * it, the white house of No. 2 with its coffered gate slanting forward along
 * the north side; the millennium fountain, its channel and basin across the
 * middle; Jókai utca going off to the south at the left, and in it the gate to
 * the courtyard, the shop's back door and the Három Galamb pension. The
 * courtyard, gate, pension and café are invented; the square follows
 * docs/reference/pecs.md, "Reference pass: the squares".
 *
 * `views.arrival` turns round and looks east from the shop at the Elephant
 * House, which is built for that view alone and is not there in play.
 *
 * Variant: any name containing "night" is the night dressing for ch10.
 */
import { OUTDOORS } from "./outdoors";
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { extra } from "./court-people";
import { house } from "./pecs-centre-buildings";
import { plume, unlit, unseen, type Mover } from "./pecs-centre-parts";
import * as P from "./props";
import * as PC from "./pecs-centre-textures";
import { shell } from "./shell";
import * as S from "./square-parts";
import * as T from "./square-textures";

const FRONT = 3;
const WHITE = "#ffffff";
/** The north kerb of Ferencesek utcája. */
const STREET = 10.6;

/** Where the sun stands as the windows of the east side give it back. */
const GLANCE = new THREE.Vector3(9, 21, 31);

/**
 * The reflections those windows throw: a wall in front of the light, never
 * drawn, pierced so that a paned patch falls on each place worth walking to.
 */
function glances() {
  const Z = 9;
  const wall = new THREE.Shape();
  wall.moveTo(-60, -10).lineTo(60, -10).lineTo(60, 60).lineTo(-60, 60).closePath();
  /** Where the ray to a point passes the wall. */
  const through = (p: THREE.Vector3) => {
    const t = (GLANCE.z - Z) / (GLANCE.z - p.z);
    return new THREE.Vector2(GLANCE.x + (p.x - GLANCE.x) * t, GLANCE.y + (p.y - GLANCE.y) * t);
  };
  /** A window of `cols` by `rows` panes, spread from a corner along two edges. */
  const window = (o: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, cols: number, rows: number) => {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const at = (u: number, w: number) =>
          through(
            o
              .clone()
              .addScaledVector(a, u / cols)
              .addScaledVector(b, w / rows),
          );
        const g = 0.07;
        wall.holes.push(
          new THREE.Path([at(i + g, j + g), at(i + 1 - g, j + g), at(i + 1 - g, j + 1 - g), at(i + g, j + 1 - g)]),
        );
      }
  };
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // the shop's door and window with the name above them
  window(v(0.9, 0.3, -6), v(5, 0, 0), v(0.5, 3.8, 0), 3, 2);
  // the paving about the bench, and the old linden's ring
  window(v(1.4, 0, 0.6), v(2.4, 0, 0), v(-0.5, 0, -2.5), 2, 3);
  // the gate of No. 2 and the hydrant
  window(v(13.4, 0.2, -4.9), v(2.4, 0, 1.6), v(0.3, 3.2, 0), 2, 2);
  // the gate, and the man with the keys
  window(v(-11.9, 0, 1.5), v(4.6, 0, 0), v(-0.4, 0, -2.4), 3, 2);
  // across the yard: the old woman's chair and the door of the pension
  window(v(-17.4, 0, -6.6), v(4.4, 0, 0), v(-0.4, 0, -2.6), 3, 2);
  window(v(-17.6, 0.2, -11), v(3.2, 0, 0), v(0.3, 3, 0), 2, 2);
  // the back door of the shop
  window(v(-10.3, 0.2, -11), v(2.2, 0, 0), v(0.3, 2.7, 0), 2, 2);
  return unseen((u) => u.add(new THREE.ShapeGeometry(wall), 0, 0, Z, toon(C.ink1)));
}

export const buildSquare: SetBuilder = (variant) => {
  const night = variant.includes("night");
  const k = new Kit();
  const { floor, frontRail, mats } = shell(k);
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  const plaster = (tone: T.Plaster, seed: number) => toon(WHITE, { map: T.plasterTexture(tone, 4, 4.6, seed) });
  const roofs = {
    red: toon(WHITE, { map: T.roofTexture("red") }),
    brown: toon(WHITE, { map: T.roofTexture("brown") }),
    slate: toon(WHITE, { map: T.roofTexture("slate") }),
  };

  /** A lettered board, leant back so the camera reads it square on. */
  const sign = (
    text: string,
    fg: string,
    bg: string,
    x: number,
    y: number,
    z: number,
    face: typeof T.signTexture = T.signTexture,
  ) => {
    const map = face(text, fg, bg);
    const img = map.image as HTMLCanvasElement;
    // a touch taller than true, so no row of a letter is dropped at this angle
    k.panel(img.width / 16, (img.height / 16) * 1.15, x, y, z, flat(map, true), { rot: [-0.85, 0, 0] });
  };

  /** An enamel street plate, leant back like the signs. */
  const plate = (text: string, x: number, y: number, z: number) => {
    const map = T.plateTexture(text);
    const img = map.image as HTMLCanvasElement;
    k.panel(img.width / 16, (img.height / 16) * 1.15, x, y, z, flat(map, true), { rot: [-0.85, 0, 0] });
  };

  /** A pitched roof whose eave is at the front (z0, height y) and rises `rise` to z1. */
  const roof = (x0: number, x1: number, z0: number, z1: number, y: number, rise: number, m: THREE.Material) => {
    const run = z0 - z1;
    const len = Math.hypot(run, rise);
    k.box(x1 - x0, 0.22, len + 0.3, (x0 + x1) / 2, y + rise / 2 - 0.11, (z0 + z1) / 2, m, {
      worldUV: [2, 2],
      rot: [Math.atan2(rise, run), 0, 0],
    });
    k.box(x1 - x0, 0.14, 0.3, (x0 + x1) / 2, y + rise - 0.02, z1, toon(C.red1));
    k.box(x1 - x0 + 0.1, 0.16, 0.22, (x0 + x1) / 2, y - 0.14, z0 + 0.12, toon(C.grey2));
  };

  // ======================================================================
  // Ground
  // ======================================================================
  floor(-5, 20, -6, FRONT, toon(C.grey3), 4);
  floor(-22.4, -5, -1.5, FRONT, toon(C.grey2), 4);
  for (const area of [T.PAVED, T.LANE]) {
    const { x0, x1, z0, z1 } = area;
    k.decal(x1 - x0, z1 - z0, (x0 + x1) / 2, 0.006, (z0 + z1) / 2, flat(T.limestonePaving(area)));
  }
  floor(6, STREET, -30, -6, toon(WHITE, { map: T.settsTexture(true) }), 2);
  floor(-22.4, -5, -11, -1.5, toon(WHITE, { map: T.yardTexture() }), 4);
  // Ferencesek utcája runs west: pale pavements either side, a drain down the middle
  const kerb = toon(C.grey4);
  k.box(0.55, 0.05, 24, 6.3, 0, -18, kerb);
  k.box(0.55, 0.05, 24, STREET - 0.3, 0, -18, kerb);
  k.decal(0.3, 24, 8.3, 0.015, -18, toon(C.grey3));
  k.decal(0.08, 24, 8.3, 0.022, -18, toon(C.ink5));
  for (const [x, z, seed] of [
    [6.5, -8.4, 61],
    [6.5, -12.2, 62],
  ]) {
    k.push(x, 0, z);
    S.pot(k, seed, 1.15, true);
    k.pop();
  }
  // ground under the far houses, so no gap shows between the roofs
  floor(-24, 6, -30, -11, toon(C.ink3), 2);
  floor(STREET, 20, -30, -6, toon(C.ink3), 2);
  floor(20, 21, -6, FRONT, toon(C.ink4), 2);
  floor(-24, -22.4, -11, FRONT, toon(C.ink4), 2);
  frontRail(-24, 20, FRONT);
  // the cut edges at the far end and behind the north row, where no wall stands
  k.collide(-24.3, -5, 0.6, 18);
  k.collide(20.5, -5, 0.8, 18);
  k.collide(-2, -11.9, 46, 0.8);
  // kerb between the side street and the courtyard wall, a drain, a manhole
  k.box(17.4, 0.06, 0.22, -13.7, 0, -0.75, toon(C.grey4));
  for (const [x, z] of [
    [-12.4, 2.2],
    [-13.5, -5.2],
    [10.0, -4.6],
  ]) {
    k.decal(0.8, 0.8, x, 0.02, z, toon(C.ink4));
    for (let i = 0; i < 4; i++) k.decal(0.62, 0.07, x, 0.028, z - 0.24 + i * 0.16, toon(C.grey1));
  }

  // ======================================================================
  // The shop corner
  // ======================================================================
  {
    const { x0, x1, h } = T.SHOP;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w, h, 5.7, cx, 0, -8.86, plaster("pale", 3), { worldUV: [4, 4.6] });
    k.panel(w, h, cx, h / 2, -6, flat(T.shopFacadeTexture(night)));
    k.collide(cx, -8.86, w, 5.72);
    k.box(w + 0.4, 0.2, 0.55, cx, h - 0.16, -5.85, toon(C.grey5));
    k.box(w + 0.2, 0.12, 0.3, cx, 3.45, -5.9, toon(C.grey5));
    // sills and hoods of the five upper windows
    for (let i = 0; i < 5; i++) {
      const x = x0 + (12 + i * 34 + 9) / 16;
      k.box(1.5, 0.12, 0.3, x, 4.34, -5.88, toon(C.grey6));
      k.box(1.5, 0.12, 0.24, x, 6.6, -5.9, toon(C.grey5));
    }
    sign("KÁVÉZÓ", C.grey6, C.green2, -2.1, 3.15, -5.3, T.fasciaTexture);
    // the shop's name in dark letters straight on the wall, no board under it
    sign("ANTIKVÁRIUM", C.wood1, C.grey6, 2.15, 3.15, -5.3, (t, a, b) => T.fasciaTexture(t, a, b, b));
    // a street plate at the corner, white in a dark line
    plate("FERENCESEK U.", 4.9, 4.08, -5.75);
    // pilasters at the two corners
    for (const x of [x0 + 0.14, x1 - 0.14]) k.box(0.28, h - 0.2, 0.18, x, 0, -5.93, toon(C.grey4));
    // doorsteps, a boot scraper, flower pots either side
    k.box(1.8, 0.14, 0.5, 2.5, 0, -5.75, toon(C.grey3));
    k.box(1.5, 0.1, 0.4, -3.95, 0, -5.8, toon(C.grey3));
    for (const [x, s] of [
      [1.2, 31],
      [3.55, 32],
    ]) {
      k.push(x, 0, -5.55);
      S.pot(k, s, 0.85, true);
      k.pop();
    }
    for (const x of [-1.2, 5.75]) {
      k.push(x, 2.5, -5.98);
      S.wallLantern(k, false);
      k.pop();
    }

    roof(x0, x1, -5.75, -11.6, h, 2.2, roofs.red);
    for (const x of [-2.6, 2.8]) {
      // dormers
      k.box(1.1, 0.8, 1.0, x, 8.05, -7.6, plaster("pale", 3));
      k.panel(0.7, 0.5, x, 8.47, -7.09, toon(night ? C.ink3 : C.blue1));
      k.box(1.3, 0.14, 1.2, x, 8.85, -7.65, roofs.brown, { rot: [0.12, 0, 0] });
    }
    for (const [x, z] of [
      [-4, -9.8],
      [0.6, -10.4],
      [4.6, -9.2],
    ]) {
      k.push(x, 8.4, z);
      S.chimney(k, 1.6);
      k.pop();
    }
    k.push(1.8, 9.2, -10.4);
    S.aerial(k);
    k.pop();
  }

  // ======================================================================
  // The north side: No. 2 across the street's mouth, the low green house beyond
  // ======================================================================
  {
    const o = T.NO2;
    house(k, { ...o, depth: 5.6, rise: 2.2 }, C.grey5, T.no2FacadeTexture(night), roofs.brown, false, () => {
      for (let i = 0; i < 5; i++) k.box(1.3, 0.1, 0.24, -5.5 + (19.5 + i * 36) / 16, 4.2, 0.1, toon(C.grey6));
      // canvas over the two western shops: striped, and plum
      for (const [x, w, a, b] of [
        [-4.06, 1.9, C.grey5, C.grey3],
        [-1.6, 1.5, C.dusk0, C.dusk0],
      ] as const) {
        const n = Math.round(w / 0.24);
        for (let i = 0; i < n; i++)
          k.box(0.24, 0.07, 0.8, x - w / 2 + (i + 0.5) * (w / n), 2.5, 0.36, toon(i % 2 ? a : b), { rot: [0.5, 0, 0] });
      }
      // lanterns on scrolled brackets, one by the shops and one by the gate
      for (const x of [-2.75, 2.35]) {
        k.push(x, 3.1, 0.02);
        // at night a single one burns on the whole square
        S.wallLantern(k, night && x < 0);
        k.pop();
      }
      // the red hydrant everybody's photograph has in it
      k.cyl(0.17, 0.2, 0.62, 2.7, 0, 0.6, toon(C.red4), 8);
      k.sphere(0.18, 2.7, 0.68, 0.6, toon(C.red4));
      k.box(0.5, 0.13, 0.13, 2.7, 0.36, 0.6, toon(C.red3));
      // a blackboard propped by the last shop, and pots
      k.box(0.7, 1.0, 0.06, 4.7, 0, 0.7, toon(C.ink2), { rot: [-0.2, 0, 0] });
      for (const [x, s] of [
        [-5.0, 44],
        [3.2, 45],
        [5.2, 46],
      ] as const) {
        k.push(x, 0, 0.5);
        S.pot(k, s, 1.0, true);
        k.pop();
      }
      for (const x of [-3, 2.6]) {
        k.push(x, o.h + 1.2, -2.2);
        S.chimney(k, 1.6);
        k.pop();
      }
    });
    house(k, { ...T.NO4, depth: 5, rise: 1.8 }, C.green5, T.no4FacadeTexture(night), roofs.red, false);
  }

  // ======================================================================
  // Courtyard buildings: the shop's rear wing and the pension
  // ======================================================================
  {
    const { x0, x1, h, door } = T.WING;
    const cx = (x0 + x1) / 2;
    k.box(x1 - x0, h, 2.4, cx, 0, -12.21, plaster("grey", 23), { worldUV: [4, 4.6] });
    k.panel(x1 - x0, h, cx, h / 2, -11, flat(T.wingFacadeTexture(night)));
    k.collide(cx, -12.2, x1 - x0, 2.42);
    k.box(x1 - x0, 0.16, 0.4, cx, h - 0.12, -10.9, toon(C.grey3));
    // the gallery and its thin black rail
    k.box(x1 - x0, 0.14, 0.62, cx, 3.34, -10.7, toon(C.grey3));
    k.box(x1 - x0, 0.06, 0.06, cx, 4.36, -10.42, toon(C.ink2), { cast: false });
    for (let x = x0 + 0.15; x < x1; x += 0.36) k.box(0.04, 0.9, 0.04, x, 3.46, -10.42, toon(C.ink3), { cast: false });
    for (const x of [-12.4, -8.0, -5.5]) k.box(0.14, 0.14, 0.62, x, 3.2, -10.7, toon(C.ink4), { rot: [0.3, 0, 0] });
    // pots on the gallery, a cloth over the rail
    for (const [x, s] of [
      [-11.9, 5],
      [-6.6, 6],
    ]) {
      k.push(x, 3.48, -10.7);
      S.pot(k, s, 0.55, true);
      k.pop();
    }
    k.box(0.8, 0.75, 0.05, -9.9, 3.65, -10.38, toon(C.red3));
    k.box(0.8, 0.12, 0.05, -9.9, 4.0, -10.34, toon(C.grey5));
    // step and lamp at the back door
    k.box(2.1, 0.16, 0.55, door, 0, -10.72, toon(C.grey3));
    k.push(door + 1.55, 2.0, -11);
    S.wallLantern(k, night);
    k.pop();
    roof(x0, x1, -10.75, -13.4, h, 1.3, roofs.brown);
  }
  {
    const { x0, x1, h, door } = T.PENSION;
    const cx = (x0 + x1) / 2;
    k.box(x1 - x0, h, 2.4, cx, 0, -12.21, plaster("white", 41), { worldUV: [4, 4.6] });
    k.panel(x1 - x0, h, cx, h / 2, -11, flat(T.pensionFacadeTexture(night)));
    k.collide(cx, -12.2, x1 - x0, 2.42);
    k.box(x1 - x0, 0.18, 0.42, cx, h - 0.14, -10.9, toon(C.grey4));
    // the sign with its three pigeons, leaning out so it reads from above
    k.panel(78 / 16, 32 / 16, door - 0.3, 4.0, -10.25, flat(T.pigeonSignTexture(), true), { rot: [-0.85, 0, 0] });
    // flower boxes under the upper windows
    for (const px of [20, 36 + 26, 112]) {
      const x = x0 + (px + 8) / 16;
      k.box(1.2, 0.22, 0.3, x, 4.0, -10.82, toon(C.wood4));
      for (let i = 0; i < 6; i++) k.sphere(0.1, x - 0.45 + i * 0.18, 4.28, -10.82, toon(i % 2 ? C.dusk0 : C.green3));
    }
    k.box(1.9, 0.16, 0.55, door, 0, -10.72, toon(C.grey3));
    k.decal(1.3, 0.7, door, 0.18, -10.6, toon(C.red2));
    roof(x0, x1, -10.75, -13.4, h, 1.4, roofs.red);
    for (const x of [-20.2, -15]) {
      k.push(x, 7.7, -12.4);
      S.chimney(k, 1.4);
      k.pop();
    }
  }

  // ======================================================================
  // Courtyard walls and the gate
  // ======================================================================
  {
    const wallMat = plaster("cream", 51);
    const brick = toon(C.red2);
    const run = (xa: number, xb: number, za: number, zb: number, h: number) => {
      const w = xb - xa;
      const d = zb - za;
      const x = xa + w / 2;
      const z = za + d / 2;
      k.box(w, h, d, x, 0, z, wallMat, { worldUV: [4, 4.6] });
      k.box(w + 0.02, 0.4, d + 0.02, x, 0, z, brick);
      // a row of tiles along the top
      k.box(w + 0.16, 0.14, d + 0.22, x, h, z, roofs.red, { worldUV: [2, 2] });
      k.collide(x, z, w, d);
    };
    run(-22.4, -10.3, -1.75, -1.25, 2.3);
    run(-6.7, -4.7, -1.75, -1.25, 2.3);
    run(-5.3, -4.7, -6, -1.75, 2.3);
    run(-22.4, -21.9, -11, -1.75, 3.2);
    // gate posts with stone balls, and the iron arch with its lamp
    for (const x of [-10.3, -6.7]) {
      k.box(0.6, 3.1, 0.7, x, 0, -1.5, toon(C.grey4));
      k.box(0.76, 0.14, 0.86, x, 3.1, -1.5, toon(C.grey5));
      k.sphere(0.22, x, 3.44, -1.5, toon(C.grey3));
      k.collide(x, -1.5, 0.6, 0.7);
    }
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = Math.PI * t;
      k.box(0.34, 0.07, 0.07, -8.5 - Math.cos(a) * 1.55, 3.3 + Math.sin(a) * 0.7, -1.5, toon(C.ink3), {
        rot: [0, 0, Math.atan(Math.cos(a) * 1.0)],
      });
    }
    k.cyl(0.16, 0.1, 0.3, -8.5, 3.55, -1.5, night ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
    // the leaves: open into the yard by day, one drawn to at night
    k.push(-10.0, 0, -1.55, night ? 0.12 : 1.72);
    S.gateLeaf(k, 1.45);
    k.pop();
    k.push(-7.0, 0, -1.55, night ? Math.PI - 1.45 : Math.PI - 1.72);
    S.gateLeaf(k, 1.45);
    k.pop();
    // the house rules, framed beside the gate and leaning into the light
    k.panel(38 / 16, (28 / 16) * 1.12, -5.7, 1.55, -0.45, flat(T.houseRulesTexture(), true), { rot: [-0.85, 0, 0] });
    plate("JÓKAI U.", -13.6, 1.9, -0.8);
    // post boxes and the bell board
    k.box(0.9, 0.7, 0.14, -11.2, 1.3, -1.17, toon(C.wood2));
    for (let i = 0; i < 6; i++)
      k.box(0.26, 0.26, 0.04, -11.48 + (i % 3) * 0.29, 1.36 + Math.floor(i / 3) * 0.32, -1.08, toon(C.brass1));
  }

  // ======================================================================
  // Inside the courtyard
  // ======================================================================
  {
    k.push(-20.2, 0, -4.4);
    S.yardTree(k, 17);
    k.pop();
    // the pensioner's chair, a stool with a bowl of apples
    k.prop("woodChair", -14.4, 0, -8.55);
    k.cyl(0.42, 0.36, 0.08, -13.2, 0.72, -8.3, toon(C.wood4), 10);
    k.cyl(0.08, 0.14, 0.72, -13.2, 0, -8.3, toon(C.wood2), 6);
    k.cyl(0.3, 0.2, 0.16, -13.2, 0.8, -8.3, toon(C.blue3), 10);
    for (const [x, z, c] of [
      [-13.3, -8.34, C.red4],
      [-13.08, -8.26, C.brass2],
      [-13.2, -8.18, C.red3],
    ] as const)
      k.sphere(0.1, x, 1.0, z, toon(c));
    k.collide(-13.2, -8.3, 0.7, 0.7);
    // bins, crates, the old cast-iron pump
    for (const [x, hue] of [
      [-21.1, C.green2],
      [-21.1, C.blue1],
    ] as const) {
      const z = hue === C.green2 ? -8.4 : -7.1;
      k.box(0.9, 1.2, 0.9, x, 0, z, toon(hue));
      k.box(1.0, 0.16, 1.0, x, 1.2, z, toon(C.ink4));
      k.collide(x, z, 0.9, 0.9);
    }
    k.prop("crate", -20.9, 0, -9.8, 0.2, { collide: true });
    k.cyl(0.18, 0.24, 1.3, -6.1, 0, -5.0, toon(C.green1), 8);
    k.sphere(0.2, -6.1, 1.42, -5.0, toon(C.green1));
    k.box(0.45, 0.1, 0.1, -6.4, 1.0, -5.0, toon(C.green2));
    k.box(0.08, 0.6, 0.08, -5.8, 1.15, -5.0, toon(C.ink4), { rot: [0, 0, -0.6] });
    k.box(1.0, 0.2, 0.7, -6.6, 0, -5.0, toon(C.grey3));
    k.collide(-6.1, -5.0, 0.6, 0.6);
    // a woman's bicycle against the party wall
    k.prop("bicycle", -5.75, 0, -8.0, Math.PI / 2, { collide: true });
    for (const [x, z, s] of [
      [-12.7, -10.5, 1],
      [-11.9, -10.4, 2],
      [-21.2, -10.4, 3],
      [-5.9, -10.4, 4],
      [-18.6, -10.5, 7],
      [-19.6, -2.4, 8],
      [-18.6, -2.35, 9],
    ]) {
      k.push(x, 0, z);
      S.pot(k, s, x < -18 && z > -3 ? 1.1 : 0.95, true);
      k.pop();
    }
    // a washing line from the tree to the wall
    k.box(5.4, 0.02, 0.02, -18.6, 2.62, -6.2, toon(C.grey3), { cast: false });
    for (const [x, w, hue, h] of [
      [-19.6, 0.8, C.grey6, 0.9],
      [-18.5, 0.55, C.blue4, 0.7],
      [-17.4, 0.9, C.grey5, 1.0],
    ] as const)
      k.box(w, h, 0.05, x, 2.62 - h, -6.2, toon(hue));
    k.box(0.1, 2.7, 0.1, -15.9, 0, -6.2, toon(C.wood2));
    k.collide(-15.9, -6.2, 0.25, 0.25);
    // the courtyard cat, on the step
    const fur = toon(C.ink4);
    k.sphere(0.2, -10.5, 0.33, -10.65, fur, { squash: [1.3, 0.9, 1] });
    k.sphere(0.13, -10.22, 0.52, -10.6, fur);
    for (const dx of [-0.07, 0.07]) k.cyl(0, 0.05, 0.12, -10.22 + dx, 0.6, -10.6, fur, 3);
    k.box(0.4, 0.07, 0.07, -10.85, 0.2, -10.55, fur, { rot: [0, 0.5, 0] });
  }

  // ======================================================================
  // The side street
  // ======================================================================
  {
    k.prop("car", -16.2, 0, 1.15, 0, { collide: true });
    k.prop("bicycle", -12.6, 0, -0.75, 0, { collide: true });
    for (const [x, s] of [
      [-19.4, 21],
      [-20.4, 22],
    ]) {
      k.push(x, 0, -0.75);
      S.pot(k, s, 1.05, true);
      k.pop();
    }
    k.push(-21.2, 0, 0.6);
    S.lantern(k, night);
    k.pop();
    // ivy over the courtyard wall
    const r = rng(9);
    for (let i = 0; i < 150; i++) {
      const x = -21.6 + r() * 5.4;
      const y = 2.45 - r() * r() * 1.8;
      k.sphere(
        0.09 + r() * 0.09,
        x,
        y,
        -1.2 + r() * 0.06,
        toon(r() < 0.5 ? C.green2 : r() < 0.5 ? C.green3 : C.green4),
        {
          squash: [1, 0.8, 0.5],
        },
      );
    }
  }

  // ======================================================================
  // The square
  // ======================================================================
  /** Cloth-thin things with clear texels round them. */
  const cutout = (map: THREE.Texture) => {
    const m = flat(map);
    m.alphaTest = 0.5;
    return m;
  };
  const ring = cutout(T.treeRingTexture());
  {
    k.push(9.6, 0, -1.3);
    S.rockFountain(k, cutout(T.crustTexture()));
    k.pop();
    S.channel(k, 9.2, -0.95, -0.9, 1.05);
    k.push(-2.7, 0, 1.3);
    S.basin(k, 3.9, 2.1);
    k.pop();

    // a bench of wood and iron beside the channel, the big clay pots next to it
    k.push(2.2, 0, -1.9);
    P.bench(k, 2.5);
    k.pop();
    for (const [x, z, s, seed] of [
      [4.15, -1.35, 1.35, 71],
      [4.75, -0.75, 1.1, 72],
      [-5.4, 2.3, 1.2, 73],
      [12.2, -1.9, 1.2, 74],
    ] as const) {
      k.push(x, 0, z);
      S.pot(k, seed, s, true);
      k.pop();
      k.collide(x, z, 0.75, 0.75);
    }
    // the great linden, between the channel and the terrace
    k.push(6.3, 0, 1.15);
    S.linden(k, 88, ring);
    k.pop();
    // the pierced wedge by the corner, and two of the clipped trees down Jókai utca
    k.push(5.9, 0, -4.25, 0.12);
    S.wedgeStone(k);
    k.pop();
    for (const [x, z, seed] of [
      [-6.9, 1.95, 5],
      [-10.4, 1.95, 6],
    ] as const) {
      k.push(x, 0, z);
      S.globeTree(k, seed, ring);
      k.pop();
    }

    // café terrace
    for (const [x, z, turn] of [
      [-3.5, -3.9, 0.3],
      [-0.7, -4.1, -0.4],
      [-2.4, -1.9, 0.1],
    ]) {
      k.prop("cafeTable", x, 0, z, 0, { scale: 0.85, collide: true });
      k.prop("cafeChair", x - 0.85, 0, z, Math.PI / 2 + turn, { scale: 0.85 });
      k.prop("cafeChair", x + 0.85, 0, z, -Math.PI / 2 + turn, { scale: 0.85 });
      k.cyl(0.07, 0.05, 0.14, x + 0.16, 1.19, z + 0.1, toon(C.grey6), 7);
      k.cyl(0.11, 0.11, 0.02, x + 0.16, 1.18, z + 0.1, toon(C.grey5), 9);
    }
    k.box(0.22, 0.3, 0.16, -3.62, 1.18, -3.85, toon(C.red4));
    k.panel(25 / 16, (30 / 16) * 1.12, -3.7, 1.4, -2.8, flat(T.chalkboardTexture()), { rot: [-0.85, 0, 0] });
    for (const dx of [-0.6, 0.6]) k.box(0.08, 1.3, 0.08, -3.75 + dx, 0, -3.15, toon(C.wood3), { rot: [-0.2, 0, 0] });
    k.collide(-3.75, -3.05, 1.5, 0.6);

    // round stone bollards at the mouth of the street, and the length of tram rail left in the setts
    for (const x of [7.7, 9.3]) {
      k.cyl(0.24, 0.28, 0.34, x, 0, -6.5, toon(C.grey4), 9);
      k.sphere(0.25, x, 0.36, -6.5, toon(C.grey5));
      k.collide(x, -6.5, 0.5, 0.5);
    }
    for (const x of [7.9, 8.75]) {
      k.decal(0.1, 8, x, 0.03, -10.6, toon(C.blue3));
      k.decal(0.05, 8, x + 0.08, 0.031, -10.6, toon(C.ink4));
    }
    k.prop("bicycle", 17.4, 0, 0.4, -0.75, { collide: true });

    for (const [x, z, turn] of [
      [7.2, 0.3, 0.6],
      [7.7, 0.7, 2.6],
      [11.4, 0.3, 4.1],
      [3.4, -3.4, 1.2],
      [1.0, 0.0, 5.3],
    ]) {
      k.push(x, 0, z);
      S.pigeon(k, turn);
      k.pop();
    }
  }

  // ======================================================================
  // Passers-by: the square is never empty
  // ======================================================================
  if (!night) {
    const stroll = (who: Parameters<typeof extra>[1]["who"], x: number, z: number, yaw: number, head = 0) => {
      extra(k, { who, x, z, yaw, head, pose: "stand" });
      k.collide(x, z, 0.7, 0.7);
    };
    stroll("cleaner", 13.4, -2.4, -1.2, 0.3);
    stroll("juror", 8.9, -9.6, 0.2);
    stroll("coroner", 7.4, -13.4, 3.0);
    // somebody over a coffee
    extra(k, { who: "pensioner", x: -1.55, z: -4.1, yaw: Math.PI / 2 - 0.4, pose: "sit" });
  }

  // ======================================================================
  // The near side, cut open: the steps of the terrace, and the foot of the
  // Elephant House with its north corner left standing for the elephant
  // ======================================================================
  const near = new Kit();
  {
    const n = near;
    const yellow = plaster("yellow", 61);
    const cream = toon(C.grey5);
    const pale = toon(C.grey6);
    // three broad steps up from the basin to the terrace
    for (let i = 0; i < 3; i++) {
      n.box(6.0, 0.14 * (i + 1), 0.42, 2.6, 0, 2.02 + i * 0.4, i % 2 ? toon(C.grey4) : cream);
      n.box(6.0, 0.02, 0.07, 2.6, 0.14 * (i + 1), 1.86 + i * 0.4, pale, { cast: false });
    }
    // the wall: plinth, the brown sill line, two openings with their shutters to the ground
    for (const [a, b] of [
      [7.6, 8.6],
      [9.6, 11.2],
      [12.2, 13.4],
    ] as const) {
      n.box(b - a, 1.0, 0.6, (a + b) / 2, 0, 2.72, yellow, { worldUV: [4, 4.6] });
      n.box(b - a + 0.06, 0.09, 0.7, (a + b) / 2, 1.0, 2.72, mats.cap, { worldUV: [1, 1] });
    }
    for (const x of [9.1, 11.7]) {
      n.box(1.0, 0.18, 0.7, x, 0, 2.7, cream);
      n.box(1.0, 0.8, 0.08, x, 0.18, 2.8, toon(C.wood1));
      for (const dx of [-0.24, 0.24]) n.box(0.4, 0.7, 0.05, x + dx, 0.22, 2.74, toon(C.wood3));
    }
    // the corner pier up to the string course, and the stone console the elephant stands on
    n.box(0.62, 3.2, 0.62, 13.25, 0, 2.6, yellow, { worldUV: [4, 4.6] });
    n.box(0.74, 0.2, 0.74, 13.25, 3.0, 2.6, pale);
    n.box(0.5, 0.1, 0.5, 13.25, 3.2, 2.6, yellow);
    n.box(0.5, 0.3, 0.44, 13.7, 2.72, 2.2, pale, { rot: [0, 0.7, 0] });
    n.box(1.6, 0.18, 0.62, 14.05, 3.02, 1.95, pale, { rot: [0, 0.7, 0] });
    n.push(14.1, 3.2, 1.9, Math.PI + 0.7);
    S.tinElephant(n, 1.35);
    n.pop();
    // the terrace put away for the winter: chairs stacked and chained, umbrellas in their covers
    for (const [x, m] of [
      [8.1, 4],
      [10.3, 5],
    ] as const) {
      for (let i = 0; i < m; i++) {
        n.box(0.6, 0.06, 0.6, x + i * 0.03, 0.62 + i * 0.16, 2.12 - i * 0.02, toon(i % 2 ? C.wood3 : C.wood4));
        n.box(0.6, 0.5, 0.06, x + i * 0.03, 0.66 + i * 0.16, 2.4 - i * 0.02, toon(i % 2 ? C.wood3 : C.wood4));
      }
      for (const dx of [-0.26, 0.26])
        for (const dz of [-0.24, 0.24]) n.box(0.05, 0.62, 0.05, x + dx, 0, 2.12 + dz, toon(C.ink3));
      n.box(0.72, 0.05, 0.05, x + 0.04, 0.9, 1.78, toon(C.grey4), { rot: [0, 0, 0.12] });
    }
    for (const x of [9.2, 11.6]) {
      n.push(x, 0, 2.0);
      S.furledUmbrella(n, C.green2);
      n.pop();
    }
    for (const [x, s] of [
      [7.2, 81],
      [12.5, 82],
    ] as const) {
      n.push(x, 0, 2.1);
      S.pot(n, s, 1.15, true);
      n.pop();
    }
    k.collide(2.6, 2.5, 6.0, 1.3);
    k.collide(9.6, 2.4, 7.4, 1.2);
    k.collide(13.25, 2.55, 0.75, 0.9);
    // where the passage leaves for Széchenyi tér
    k.collide(19.2, 1.6, 0.8, 4);
  }

  // ======================================================================
  // The town behind: roofs, chimneys and the tower up the street
  // ======================================================================
  {
    const town = (x0: number, x1: number, z: number, h: number, tone: T.Plaster, m: THREE.Material, seed: number) => {
      const w = x1 - x0;
      const cx = (x0 + x1) / 2;
      k.box(w, h, 2.5, cx, 0, z - 1.25, toon(WHITE, { map: T.farHouseTexture(tone, night, seed % 3) }), {
        worldUV: [4, 6],
      });
      roof(x0, x1, z + 0.1, z - 3, h, 1.6, m);
      const r = rng(seed);
      for (let x = x0 + 1; x < x1 - 1; x += 3 + r() * 2.5) {
        k.push(x, h + 0.6, z - 1.4 - r());
        if (r() < 0.6) S.chimney(k, 0.9 + r() * 0.5);
        else S.aerial(k);
        k.pop();
      }
    };
    town(-24, -17, -15.5, 6.8, "grey", roofs.slate, 1);
    town(-17, -9.5, -16.5, 7.8, "ochre", roofs.brown, 2);
    town(-9.5, -1, -15, 7.0, "cream", roofs.red, 3);
    town(-1, 6, -17, 8.6, "grey", roofs.slate, 4);
    town(13, 22, -16.5, 7.4, "ochre", roofs.red, 5);
    town(-22, -12, -21, 9, "ochre", roofs.red, 6);
    town(-12, 0, -22, 10, "ochre", roofs.brown, 7);
    town(0, 6, -23, 9, "grey", roofs.red, 8);
    town(10.6, 20, -22, 9.5, "grey", roofs.slate, 9);
    town(5, 12, -28, 5.5, "ochre", roofs.brown, 10);
  }

  // ======================================================================
  // Spots and spawns
  // ======================================================================
  k.spot("shop_door", 2.5, 2.2, -5.5, { reach: 3 });
  k.spot("shop_window", 4.7, 2.2, -5.5, { reach: 2.8 });
  k.spot("cafe", -2.1, 1.8, -3.0, { reach: 3 });
  k.spot("barista", -4.4, 0, -5.0, { face: 0.5 });
  k.spot("caretaker", -10.9, 0, 0.15, { face: 0.45, reach: 3 });
  k.spot("gate", -8.5, 2.2, -1.2, { reach: 3 });
  k.spot("courtyard_door", -9.2, 2.2, -10.6, { reach: 3 });
  k.spot("pension_door", -16, 2.2, -10.6, { reach: 3 });
  k.spot("pensioner", -14.4, 0, -8.45, { face: 0.25, reach: 3 });
  k.spot("bench", 2.2, 1.7, -1.6, { reach: 2.8 });
  k.spot("fountain", 9.4, 1.2, -1.0, { reach: 3.4 });
  k.spot("car", -15, 2.2, 1.2, { reach: 3.6 });
  k.spot("elephant", 14.0, 3.9, 1.9, { reach: 3 });
  k.spot("exit", 17.8, 1.4, 1.6, { reach: 2.2 });

  // ======================================================================
  // Light
  // ======================================================================
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = v(-2, 0, -5);
  // by day the February sun stands low over the far end of Ferencesek utcája, where
  // it will set: it comes down the street into the square, and the rest lies in shade
  const from = night ? aim.clone().addScaledVector(v(-0.35, 0.72, 0.6).normalize(), 42) : v(8.4, 18.5, -42);
  k.lights.push({
    kind: "spot",
    pos: from,
    target: aim,
    color: night ? "#7f9fe0" : "#ffc98a",
    intensity: night ? 0.65 : 6.4,
    distance: 0,
    decay: 0,
    angle: night ? 0.56 : 0.62,
    shadow: true,
  });
  if (night) {
    for (const [x, z, seed] of [
      [12.6, -4.7, 1],
      [-21.2, 0.9, 4],
    ]) {
      k.lights.push({
        kind: "point",
        pos: v(x, z > 0 ? 4 : 3.3, z),
        color: "#ffc27a",
        intensity: 19,
        distance: 13,
        decay: 1.5,
        flicker: "bulb",
        seed,
      });
    }
    // the lamp left burning in the antiquarian's window, thrown out across the paving
    k.lights.push({ kind: "point", pos: v(1.8, 2.2, -4.7), color: "#ffc27a", intensity: 8, distance: 7, decay: 1.5 });
    // over the back door, the gate arch, and the pension's lit window
    k.lights.push({
      kind: "point",
      pos: v(-7.65, 2.5, -10.3),
      color: "#ffcf8a",
      intensity: 7,
      distance: 8,
      decay: 1.6,
      shadow: true,
    });
    k.lights.push({ kind: "point", pos: v(-8.5, 3.4, -1.1), color: "#ffcf8a", intensity: 5, distance: 7, decay: 1.6 });
    k.lights.push({
      kind: "point",
      pos: v(-19.8, 2.0, -10.2),
      color: "#ffd59a",
      intensity: 5,
      distance: 6,
      decay: 1.6,
    });
  } else {
    // warmth spilling from the café
    k.lights.push({ kind: "point", pos: v(-2.4, 2.0, -5.0), color: "#ffb765", intensity: 9, distance: 7, decay: 1.5 });
    // and the windows of the houses across the square, which throw the sun back
    k.lights.push({
      kind: "spot",
      pos: GLANCE,
      target: v(0, 0, -5),
      color: "#ffd39a",
      intensity: 4.4,
      distance: 0,
      decay: 0,
      angle: 0.56,
      shadow: true,
    });
  }

  // ======================================================================
  // What the shop looks out on, for the arrival view: the Elephant House in the
  // sun, its terrace, the street to Széchenyi tér and the town hall's tower
  // ======================================================================
  const far = new Kit();
  {
    const e = T.ELEPHANT;
    const pale = toon(C.grey6);
    far.decal(120, 40, 4, 0.004, 22.6, toon(WHITE, { map: T.settsTexture(true) }), { worldUV: [2, 2] });
    far.decal(25, 9, 7.5, 0.008, 7.4, flat(T.limestonePaving({ x0: -5, x1: 20, z0: 2.9, z1: 11.9 })));
    house(
      far,
      { x: e.x, z: e.z, yaw: Math.PI, w: e.w, h: e.h, depth: 9, rise: 3.6, hip: 4 },
      C.brass2,
      T.elephantHouseTexture(night),
      roofs.red,
      false,
      () => {
        // local x runs the other way here: the north corner, nearest Széchenyi tér, is at -w/2
        const c = -e.w / 2;
        far.box(e.w + 0.3, 0.16, 0.2, 0, 3.0, 0.08, pale);
        far.box(0.6, 0.3, 0.5, c - 0.2, 2.9, 0.1, pale);
        far.box(1.3, 0.16, 0.6, c - 0.35, 3.1, 0.25, pale);
        far.push(c - 0.35, 3.26, 0.25, 0.25);
        S.tinElephant(far, 1.15);
        far.pop();
        far.box(0.7, 2.2, 0.18, 1.4, 3.4, 0.2, toon(C.ink2));
        for (let i = 0; i < 4; i++) far.box(0.24, 0.3, 0.03, 1.4, 5.1 - i * 0.44, 0.3, pale);
        for (const x of [-7.6, -4.4, 4.6]) {
          far.push(x, 0, 1.8);
          S.furledUmbrella(far, C.green2);
          far.pop();
        }
        for (let i = 0; i < 7; i++) {
          far.push(-8 + i * 2.6, 0, 2.6);
          S.pot(far, 90 + i, 1.0, true);
          far.pop();
        }
        far.push(5.4, 7.6, -1.6);
        S.chimney(far, 1.8);
        far.pop();
      },
    );
    // the terrace steps at its south end
    for (let i = 0; i < 3; i++)
      far.box(9, 0.14 * (3 - i), 0.45, 0.2, 0, 6.4 - i * 0.45, toon(i % 2 ? C.grey4 : C.grey5));
    // north of it: more of the white row, a tall yellow front across the end, the clock tower over it
    house(
      far,
      { x: 21.6, z: 5.2, yaw: -1.3, w: 9, h: 6, depth: 4 },
      C.grey5,
      PC.houseTexture(C.grey6, night, 12),
      roofs.brown,
      false,
    );
    house(
      far,
      { x: 18.2, z: 20, yaw: Math.PI - 0.35, w: 10, h: 8.4, depth: 4 },
      C.brass2,
      T.farHouseTexture("yellow", night, 2),
      roofs.red,
      false,
    );
    house(
      far,
      { x: 26.5, z: 16, yaw: -2.2, w: 11, h: 7, depth: 4 },
      C.grey5,
      PC.houseTexture(C.grey5, night, 13),
      roofs.red,
      false,
    );
    house(
      far,
      { x: -14.6, z: 11, yaw: 2.2, w: 12, h: 5.6, depth: 4 },
      C.wood7,
      T.farHouseTexture("rose", night, 1),
      roofs.red,
      false,
    );
    {
      const [x, z] = [20.6, 27];
      far.push(0, -3.4, 0);
      const cream = toon(C.grey5);
      const gold = toon(C.brass2);
      const lead = toon(C.ink4);
      far.box(3.2, 13.5, 3.2, x, 0, z, cream);
      for (const y of [9.6, 13.4]) far.box(3.7, 0.3, 3.7, x, y, z, gold);
      far.box(2.6, 2.2, 2.6, x, 13.6, z, cream);
      far.cyl(1.16, 1.16, 0.18, x, 14.6, z - 1.28, gold, 14, { rot: [Math.PI / 2, 0, 0] });
      far.cyl(0.96, 0.96, 0.2, x, 14.6, z - 1.34, toon(night ? C.light : C.grey6), 14, { rot: [Math.PI / 2, 0, 0] });
      far.box(0.14, 0.7, 0.06, x, 14.6, z - 1.52, toon(C.ink1));
      far.box(0.5, 0.12, 0.06, x + 0.2, 14.56, z - 1.52, toon(C.ink1));
      far.add(new THREE.SphereGeometry(1.8, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), x, 15.8, z, lead);
      far.cyl(0.55, 0.65, 1.1, x, 17.2, z, toon(C.ink3), 8);
      far.add(new THREE.SphereGeometry(0.75, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), x, 18.3, z, lead);
      far.cyl(0.02, 0.1, 1.5, x, 18.8, z, lead, 5);
      far.pop();
    }
    far.panel(130, 49, 10, 17, 44, unlit(T.eastSkyTexture(night), 1.1), { rot: [0, Math.PI, 0] });
  }

  const group = k.build();
  const nearSide = near.build();
  const farSide = far.build();
  farSide.visible = false;
  group.add(nearSide, farSide);
  const movers: Mover[] = [];
  const back = night ? null : glances();
  if (!night) {
    group.add(back!);
    movers.push(
      plume(-4, 10.2, -9.8, { height: 5, lean: -0.7, seed: 2, ink: C.grey5 }),
      plume(12.2, 9.6, -9.4, { height: 5, lean: -0.7, seed: 7, ink: C.grey5 }),
    );
    group.add(...movers.map((m) => m.object));
  }

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: {
      default: { x: 1.0, z: 0.0, yaw: Math.PI },
      courtyard: { x: -9.0, z: -9.0, yaw: 0 },
      gate: { x: -8.5, z: 0.7, yaw: Math.PI },
      car: { x: -12.4, z: 1.4, yaw: Math.PI / 2 },
    },
    camera: OUTDOORS,
    cameraBounds: { minX: -12.5, maxX: 5.4, minZ: -7, maxZ: -4.4 },
    views: { arrival: { pos: v(7.8, 4.5, -8.7), target: v(9.7, 2.3, 9), fov: 49 } },
    ambience: night ? "night" : "square",
    fill: night
      ? { sky: "#33427a", ground: "#1e1630", intensity: 2.0 }
      : { sky: "#9a9fc0", ground: "#66525a", intensity: 3.2 },
    smoke: night ? [] : [v(-0.54, 1.4, -4.0)],
    animate: (t) => {
      farSide.visible = rig.view !== null;
      nearSide.visible = !farSide.visible;
      if (back) back.visible = nearSide.visible;
      for (const m of movers) m.update(t);
    },
  };
};
