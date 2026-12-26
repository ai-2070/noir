/**
 * Jókai Antikvárium, the corner shop off Jókai tér: the scene of the death.
 * OWNER: lane C1. Used by ch01 (variant "2006", the police morning), ch10
 * (variants "2014-bare" and "2014", the sealed shop at night) and copied by
 * the courtroom. The variants share the geometry and every position, except
 * that "2014-bare" is the room before the night reconstruction: the ladder
 * tipped against the end of the dividing bookcase, the reading lamp stood up
 * elsewhere and no ledger on the counter.
 *
 * Plan (the camera looks toward the square, which is the back wall):
 *
 *   back wall z = -10    window | street door | shelves |\ yard door | yard window
 *                        chair                            \
 *   shelves  | counter          policeman         chalk    \ <- the dividing
 *   all the  | crates                            ladder ->  \   bookcase
 *   way down | cleaner's chair    desk                       \      narrow store
 *   vault    |            [case]       [ waist-high case ]
 *   pier     | armchair   [ waist-high case ][ waist-high case ]
 *   cut front z = 3
 *
 * Laid out after photographs of real second-hand bookshops (docs/reference/
 * pecs.md, "Reference pass"): books on every wall and on top of the cases, the
 * middle filled with waist-high cases, lanes one person wide.
 *
 * The dividing bookcase runs at an angle from the back wall toward the front
 * and is taller than a man's eye on the ladder. That is the whole point: from
 * the ladder (view "ladder_top") the street door is in plain sight and the yard
 * door cannot be seen at all, because 4.6 units of books stand in between.
 *
 * The interior, the back door and the yard are invented; the real shop is a
 * living business and nothing of it is copied (docs/reference/pecs.md).
 */
import * as THREE from "three";
import type { FxDef, SetBuilder, SetDef } from "../core/types";
import { puff } from "../engine/effects";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { propMeshes, type PropId } from "../engine/models";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { grainTexture, rng } from "../engine/textures";
import { sinceCue } from "../engine/weather";
import * as P from "./props";
import { shell, T } from "./shell";
import {
  bookCrate,
  bookWall,
  bundle,
  counterLamp,
  engravings,
  flex,
  islandCase,
  pile,
  readingLamp,
  receiptSpike,
  storeShelf,
  vaultEnd,
  vaultPier,
  workLamp,
} from "./shop-parts";
import {
  chalkMaterial,
  CHALK,
  doorViewTexture,
  dustMaterial,
  mapTexture,
  parquetTexture,
  shopWallTexture,
  storeWallTexture,
  tileTexture,
  viewMaterial,
  webMaterial,
  WINDOW_VIEW,
  windowViewTexture,
  wornMaterial,
  yardSignTexture,
  yardViewTexture,
} from "./shop-textures";

const FRONT = 3;
/** Inner face of the wall on the square. */
const BACK = -10;
/** Inner faces of the side walls: the shop is a narrow old house, not a hall. */
const LEFT = -8.4;
const RIGHT = 8.2;
/** Middle of the counter, whose left end is built into the shelves. */
const COUNTER_X = -5.85;

/** The dividing bookcase: where it leaves the back wall, its angle and length. */
const DIV = { x: 2.0, angle: 0.38, len: 9 };
/** How far along the divider the ladder stands. */
const LADDER_S = 5.8;

const WINDOW = { x0: -7.2, x1: -4.6, y0: 1.0, y1: 3.7 };
/** On the floor by the cleaner's chair: a paper cup somebody has brought her. */
const CUP = { x: -5.7, z: -1.75 };
const DOOR_X = -2.9;
const YARD_X = 4.8;

/** The body lies from the ladder's foot toward the back wall. */
const BODY = { x: 1.1, z: -6.8, face: 0.644 };

/** Where the lamp and the ladder wait in "2014-bare" for someone to put them back. */
const BARE_LAMP = { x: 1.3, z: -2.7 };
const BARE_LADDER_S = DIV.len + 0.87;

/** Point in the divider's frame: `off` is sideways (negative = shop side), `s` along it. */
function onDivider(off: number, y: number, s: number) {
  const sin = Math.sin(DIV.angle);
  const cos = Math.cos(DIV.angle);
  return new THREE.Vector3(DIV.x + off * cos + s * sin, y, BACK - off * sin + s * cos);
}

export const buildShop: SetBuilder = (variant) => {
  const night = variant.startsWith("2014");
  const bare = variant === "2014-bare";
  const k = new Kit();
  const { wall, cap, backWall, floor, frontRail } = shell(k);
  const paint = {
    wall: toon("#ffffff", { map: shopWallTexture() }),
    store: toon("#ffffff", { map: storeWallTexture() }),
    parquet: toon("#ffffff", { map: parquetTexture() }),
    tiles: toon("#ffffff", { map: tileTexture() }),
    grain: toon("#ffffff", { map: grainTexture("dark") }),
    grainMid: toon("#ffffff", { map: grainTexture("mid") }),
  };
  const open = night ? "14" : "06";

  // =====================================================================
  // Shell
  // =====================================================================
  floor(LEFT - T, RIGHT + T, BACK - T, FRONT, paint.parquet, 2);
  backWall(LEFT - T, DIV.x, BACK, paint.wall, { a: WINDOW.x0, b: WINDOW.x1, y0: WINDOW.y0, y1: WINDOW.y1 });
  backWall(DIV.x, RIGHT + T, BACK, paint.store);
  wall(LEFT - T, LEFT, BACK, FRONT, paint.wall);
  cap(LEFT - T, LEFT, BACK, FRONT);
  wall(RIGHT, RIGHT + T, BACK, FRONT, paint.store);
  cap(RIGHT, RIGHT + T, BACK, FRONT);
  frontRail(LEFT, RIGHT, FRONT);
  // the store keeps the haunches of its barrel vault, over the yard door and the little window
  k.push(0, 0, BACK);
  vaultEnd(k, 2.5, RIGHT, 2.75, 0.34, paint.store);
  k.pop();

  // the back store has its own floor beyond the divider, stepped along it
  for (let s = 0; s < DIV.len; s += 0.75) {
    const x = onDivider(0, 0, s + 0.375).x;
    const z0 = onDivider(0, 0, s).z;
    k.decal(RIGHT - x, 0.72, (RIGHT + x) / 2, 0.006, z0 + 0.35, paint.tiles, { worldUV: [2, 2] });
  }
  const frontZ = onDivider(0, 0, DIV.len).z;
  k.decal(RIGHT - 5.35, FRONT - frontZ, (RIGHT + 5.35) / 2, 0.006, (FRONT + frontZ) / 2, paint.tiles, {
    worldUV: [2, 2],
  });
  // brass threshold where the two floors meet, round the end of the divider
  k.box(0.14, 0.03, FRONT - frontZ, 5.35, 0, (FRONT + frontZ) / 2, toon(C.brass1), { cast: false });

  // =====================================================================
  // The wall on the square: window, shutter, shelves
  // =====================================================================
  {
    const { x0, x1, y0, y1 } = WINDOW;
    const w = x1 - x0;
    const h = y1 - y0;
    const cx = (x0 + x1) / 2;
    k.panel(
      w,
      h,
      cx,
      y0 + h / 2,
      BACK - 0.22,
      viewMaterial(`window${open}`, () => windowViewTexture(night), night ? 0.95 : 1.15),
    );
    const frame = toon(C.wood2);
    k.box(w + 0.36, 0.18, 0.2, cx, y1, BACK + 0.06, frame);
    for (const x of [x0 - 0.09, x1 + 0.09]) k.box(0.18, h, 0.2, x, y0, BACK + 0.06, frame);
    k.box(w + 0.5, 0.14, 0.62, cx, y0 - 0.12, BACK + 0.14, toon(C.wood4));
    k.box(0.07, h, 0.07, cx, y0, BACK - 0.03, frame);
    k.box(w, 0.07, 0.07, cx, y0 + h * 0.66, BACK - 0.03, frame);
    // roller shutter, run up into its box with a few slats still showing
    k.box(w + 0.4, 0.36, 0.3, cx, y1 + 0.16, BACK + 0.12, toon(C.grey0));
    for (let i = 0; i < 3; i++) k.box(w, 0.07, 0.05, cx, y1 - 0.1 - i * 0.11, BACK - 0.14, toon(C.grey1));
    // the display: two books on little easels and a flat row
    k.box(0.5, 0.62, 0.07, x0 + 0.55, y0 + 0.02, BACK + 0.12, toon(C.red2), { rot: [-0.2, 0.12, 0] });
    k.box(0.3, 0.07, 0.02, x0 + 0.55, y0 + 0.4, BACK + 0.19, toon(C.brass2), { rot: [-0.2, 0.12, 0] });
    k.box(0.44, 0.54, 0.07, x0 + 1.3, y0 + 0.02, BACK + 0.12, toon(C.green2), { rot: [-0.2, -0.1, 0] });
    k.prop("bookStack", x1 - 0.5, y0 + 0.02, BACK + 0.16, 0.2, { scale: 0.8 });
    k.collide(cx, BACK + 0.25, w + 0.4, 0.5);
  }
  // shelves filling the corner and the stretch between the door and the divider
  k.push(LEFT, 0, BACK);
  bookWall(k, { w: 0.95, seed: 11, heaped: true, dusty: night });
  k.pop();
  k.collide(LEFT + 0.47, BACK + 0.3, 0.95, 0.6);
  k.push(-1.55, 0, BACK);
  bookWall(k, { w: 3.0, seed: 23, heaped: true, dusty: night });
  k.pop();
  k.collide(-0.05, BACK + 0.3, 3.0, 0.6);

  P.wallClock(k.push(-4.25, 3.35, BACK));
  k.pop();
  k.push(-4.25, 1.7, BACK + 0.03);
  P.framed(k, mapTexture(), 0.5, 0.8);
  k.pop();

  // =====================================================================
  // Left wall: shelves, the glazed case for the rare ones, the pier of the vault
  // =====================================================================
  k.push(LEFT, 0, -2.4, Math.PI / 2);
  bookWall(k, { w: 6.95, seed: 37, heaped: true, dusty: night });
  k.pop();
  k.collide(LEFT + 0.3, -5.9, 0.6, 7.0);
  k.prop("bookcaseGlass", LEFT + 0.45, 0, -1.15, Math.PI / 2, { collide: true });
  k.push(LEFT, 0, 1.65, Math.PI / 2);
  bookWall(k, { w: 1.55, seed: 41, heaped: true, dusty: night });
  k.pop();
  k.collide(LEFT + 0.3, 0.88, 0.6, 1.55);
  k.push(LEFT, 0, 1.7);
  vaultPier(k, 0.7, paint.wall);
  k.pop();

  // =====================================================================
  // Counter, built into the shelves: register, spike, lamp, ledger, wrapping
  // paper, a county map on its front and the unsorted stock at its foot
  // =====================================================================
  const top = 1.6;
  k.prop("shopCounter", COUNTER_X, 0, -5.6, 0, { collide: true });
  k.prop("cashRegister", COUNTER_X - 1.25, top, -5.65, Math.PI);
  k.push(COUNTER_X - 0.35, top, -5.35);
  receiptSpike(k);
  k.pop();
  k.push(COUNTER_X + 0.35, top, -5.9, 0.15);
  const counterBulb = k.here(0, 0.55, 0.12);
  counterLamp(k, !night);
  k.pop();
  pile(k, COUNTER_X - 0.62, top, -5.85, { n: 6, seed: 3, dusty: night });
  k.push(COUNTER_X + 0.35, 0.5, -4.97);
  P.framed(k, mapTexture(), 1.1, 0.85);
  k.pop();
  for (const [x, z, c, seed] of [
    [COUNTER_X - 1.35, -4.6, C.brass1, 5],
    [COUNTER_X - 0.25, -4.56, C.green3, 9],
  ] as const) {
    k.push(x, 0, z, seed === 5 ? 0.06 : -0.09);
    bookCrate(k, c, seed);
    k.pop();
    k.collide(x, z, 1.05, 0.75);
  }
  if (!bare) {
    k.prop("ledger", COUNTER_X + 1.15, top, -5.45, 0.12, { scale: 1.25 });
    k.box(0.5, 0.03, 0.04, COUNTER_X + 1.2, top + 0.19, -5.3, toon(C.ink2), { rot: [0, 0.6, 0] });
  }
  // the roll of brown wrapping paper, a torn end hanging
  k.add(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10), COUNTER_X + 1.7, top + 0.13, -5.98, toon(C.wood5), {
    rot: [0, 0, Math.PI / 2],
  });
  k.box(0.56, 0.015, 0.2, COUNTER_X + 1.7, top + 0.005, -5.86, toon(C.wood6), { cast: false });
  // behind it: his chair, and the books that have to be priced
  k.prop("woodChair", COUNTER_X - 0.25, 0, -7.0, 0.3, { collide: true });
  k.prop("crate", -7.2, 0, -7.5, 0.12, { collide: true });
  k.prop("bookRow", -7.2, 0.82, -7.5, 0.12, { scale: 0.8 });
  pile(k, -7.45, 0, -8.5, { n: 9, seed: 21, dusty: night });
  pile(k, -7.4, 0, -9.05, { n: 5, seed: 22, dusty: night });
  k.collide(-7.42, -8.77, 0.7, 1.05);

  // =====================================================================
  // Weisz's desk, with the clean ring where the reading lamp used to stand
  // =====================================================================
  k.prop("antiqueDesk", -3.2, 0, -0.7, 0, { collide: true });
  const desk = 1.43;
  k.prop("typewriter", -4.15, desk, -0.75, 0.2);
  k.prop("rotaryPhone", -3.35, desk, -1.0, -0.2);
  k.prop("openBook", -3.0, desk, -0.45, 0.1);
  k.prop("magnifier", -2.6, desk, -0.3, 0.7);
  k.push(-4.35, desk, -0.25, 0.3);
  P.paperStack(k, 12);
  k.pop();
  // a card index box and the note propped against it
  k.box(0.5, 0.3, 0.3, -2.45, desk, -1.0, paint.grainMid, { worldUV: [1.5, 1.5] });
  k.box(0.3, 0.2, 0.02, -2.45, desk + 0.04, -0.83, toon(C.grey6), { rot: [-0.25, 0, 0] });
  k.cyl(0.26, 0.26, 0.012, -2.0, desk, -0.55, toon(C.green4), 12);
  k.cyl(0.2, 0.2, 0.014, -2.0, desk, -0.55, toon(C.green3), 12);
  k.prop("woodChair", -3.2, 0, -2.0, 0.1, { collide: true });
  // the waste basket
  k.cyl(0.36, 0.28, 0.75, -1.15, 0, -0.15, toon(C.wood4), 10);
  for (const y of [0.18, 0.42, 0.66]) k.cyl(0.37, 0.35, 0.04, -1.15, y, -0.15, toon(C.wood2), 10);
  k.cyl(0.33, 0.33, 0.02, -1.15, 0.72, -0.15, toon(C.wood1), 10);
  for (const [x, z, r] of [
    [-1.27, -0.2, 0.13],
    [-1.02, -0.06, 0.11],
    [-1.1, -0.32, 0.1],
  ])
    k.sphere(r, x, 0.76, z, toon(C.grey5));
  k.collide(-1.15, -0.15, 0.7, 0.7);

  // =====================================================================
  // The middle of the shop: the worn lane, lamp on the floor, low shelf by the head
  // =====================================================================
  for (const [w, d, x, z] of [
    [2, 6.5, -2.75, -5.75],
    [5, 1.5, 0.25, -3.25],
    [9, 1.25, 0, 1.375],
  ] as const)
    k.decal(w, d, x, 0.008, z, wornMaterial(w, d, x, z));
  // found lying on its side with the shade whole: laid down, not knocked over
  // put back, its green glass holds a little of the light
  const lamp = buildLamp(night && !bare);
  if (bare) lamp.position.set(BARE_LAMP.x, 0, BARE_LAMP.z);
  else {
    lamp.position.set(-0.6, 0.3, -4.75);
    lamp.rotation.set(0, 2.3, Math.PI / 2);
  }
  flex(
    k,
    bare
      ? [
          [BARE_LAMP.x - 0.2, BARE_LAMP.z],
          [0.2, -2.1],
          [-1.4, -1.6],
          [-2.0, -1.25],
        ]
      : [
          [-0.65, -4.6],
          [-1.05, -3.7],
          [-0.85, -2.6],
          [-1.5, -1.8],
          [-2.0, -1.25],
        ],
  );

  // a waist-high bookshelf under the back shelves; its corner is where he struck
  k.push(-0.55, 0, -9.4);
  k.box(1.5, 0.12, 0.95, 0.75, 0, 0.475, toon(C.wood2));
  k.box(1.58, 0.1, 1.02, 0.75, 0.98, 0.49, paint.grain, { worldUV: [1.5, 1.5] });
  k.box(0.1, 0.98, 0.95, 0.05, 0, 0.475, toon(C.wood3));
  k.box(0.1, 0.98, 0.95, 1.45, 0, 0.475, toon(C.wood3));
  k.box(1.4, 0.07, 0.9, 0.75, 0.52, 0.45, toon(C.wood3));
  {
    const r = rng(47);
    for (const y of [0.12, 0.59]) {
      for (let x = 0.14; x < 1.34; x += 0.15) {
        const c = [C.red2, C.green3, C.blue1, C.wood5, C.brass1, C.dusk0][Math.floor(r() * 6)];
        k.box(0.13, 0.26 + r() * 0.11, 0.3, x + 0.06, y, 0.74, toon(c), { cast: false });
      }
    }
  }
  k.pop();
  k.collide(0.2, -8.95, 1.58, 1.0);
  k.prop("globe", -0.3, 1.08, -9.0, 0.4, { scale: 0.6 });

  // chalk outline
  const head = new THREE.Vector2(-Math.sin(BODY.face), -Math.cos(BODY.face));
  k.decal(CHALK.w, CHALK.h, BODY.x + head.x * 0.05, 0.02, BODY.z + head.y * 0.05, chalkMaterial(), {
    rot: [0, 0, BODY.face],
  });

  // =====================================================================
  // The ladder against the divider
  // =====================================================================
  const ladder = buildLadder(night && !bare);
  k.push(DIV.x, 0, BACK, DIV.angle);
  if (bare) {
    // tipped back against the end of the dividing bookcase, far from the gap
    ladder.position.copy(onDivider(0, 0, BARE_LADDER_S));
    ladder.rotation.set(-0.16, DIV.angle, 0.05, "YXZ");
    k.collide(0, BARE_LADDER_S, 1.2, 1.2);
  } else {
    ladder.position.copy(onDivider(-1.15, 0, LADDER_S));
    ladder.rotation.y = DIV.angle - Math.PI / 2;
    k.collide(-1.15, LADDER_S, 1.4, 1.2);
  }
  k.pop();
  // eight years on, four clean squares still show where it stood
  if (night) {
    for (const [off, along] of [
      [-1.8, -0.54],
      [-1.8, 0.54],
      [-1.01, -0.48],
      [-1.01, 0.48],
    ]) {
      const p = onDivider(off, 0, LADDER_S + along);
      k.box(0.19, 0.006, 0.19, p.x, 0.016, p.z, toon(C.wood7), { rot: [0, DIV.angle, 0], cast: false });
    }
  }
  // where its feet scraped the boards
  for (const off of [-1.75, -1.7]) {
    for (let i = 0; i < 5; i++) {
      const p = onDivider(off - i * 0.07, 0, LADDER_S + (off < -1.72 ? -0.5 : 0.5) + i * i * 0.012);
      k.box(0.09, 0.008, 0.05, p.x, 0.012, p.z, toon(C.wood7), { rot: [0, DIV.angle, 0], cast: false });
    }
  }

  // =====================================================================
  // Back store: yard door's wall, keys, cellar hatch, kettle, coat, boxes
  // =====================================================================
  {
    // the little barred window onto the yard
    const wx = 7.4;
    k.panel(
      0.95,
      1.5,
      wx,
      2.6,
      BACK + 0.02,
      viewMaterial(`yard${open}`, () => yardViewTexture(night), night ? 0.8 : 0.9),
    );
    const frame = toon(C.grey1);
    k.box(1.15, 0.12, 0.14, wx, 3.35, BACK + 0.05, frame);
    k.box(1.15, 0.12, 0.3, wx, 1.73, BACK + 0.1, toon(C.grey3));
    for (const x of [-0.52, 0.52]) k.box(0.12, 1.6, 0.14, wx + x, 1.8, BACK + 0.05, frame);
    for (const x of [-0.24, 0, 0.24]) k.box(0.05, 1.5, 0.05, wx + x, 1.85, BACK + 0.08, toon(C.ink3));
  }
  // key board beside the yard door: two keys, and one bare hook under its tag
  k.box(1.0, 0.5, 0.08, 6.38, 1.85, BACK + 0.04, toon(C.wood4));
  for (let i = 0; i < 3; i++) {
    const x = 6.06 + i * 0.32;
    k.box(0.04, 0.04, 0.1, x, 2.17, BACK + 0.12, toon(C.brass2), { cast: false });
    k.box(0.18, 0.09, 0.01, x, 2.25, BACK + 0.09, toon(C.grey6), { cast: false });
    if (i === 2) continue;
    k.add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), x, 2.1, BACK + 0.13, toon(C.grey4), { cast: false });
    k.box(0.035, 0.2, 0.02, x, 1.87, BACK + 0.13, toon(C.grey4), { cast: false });
    k.box(0.08, 0.035, 0.02, x + 0.04, 1.89, BACK + 0.13, toon(C.grey4), { cast: false });
  }
  // cellar hatch in the floor, shut from above with a padlock, furred with dust
  k.box(1.7, 0.05, 1.5, 7.2, 0, -6.6, toon(C.wood2), { cast: false });
  for (let i = 0; i < 6; i++) k.box(0.26, 0.02, 1.36, 6.53 + i * 0.27, 0.05, -6.6, toon(C.wood3), { cast: false });
  for (const z of [-7.05, -6.15]) k.box(1.6, 0.02, 0.1, 7.2, 0.07, z, toon(C.ink4), { cast: false });
  k.add(new THREE.TorusGeometry(0.15, 0.03, 4, 10), 7.2, 0.1, -6.35, toon(C.ink4), {
    rot: [Math.PI / 2, 0, 0],
    cast: false,
  });
  k.box(0.22, 0.09, 0.2, 7.2, 0.07, -5.9, toon(C.grey3), { cast: false });
  k.add(new THREE.TorusGeometry(0.08, 0.022, 4, 8, Math.PI), 7.2, 0.12, -6.0, toon(C.grey4), {
    rot: [-Math.PI / 2, 0, 0],
    cast: false,
  });
  k.decal(1.6, 1.4, 7.2, 0.085, -6.6, dustMaterial(), { worldUV: [4, 4] });

  // tea corner
  k.box(1.2, 0.08, 0.8, 7.55, 1.1, -8.75, toon(C.wood4));
  for (const x of [7.05, 8.05]) for (const z of [-9.05, -8.45]) k.box(0.09, 1.1, 0.09, x, 0, z, toon(C.wood2));
  k.prop("teapot", 7.3, 1.18, -8.8, 0.6, { scale: 1.3 });
  k.prop("teaCup", 7.75, 1.18, -8.55, 0.2, { scale: 1.3 });
  k.prop("teaCup", 7.95, 1.18, -8.9, 2.2, { scale: 1.3 });
  k.collide(7.55, -8.75, 1.2, 0.8);
  k.prop("coatStand", 7.7, 0, -4.75, -0.5, { collide: true });
  k.push(RIGHT - 0.32, 0, -2.3, -Math.PI / 2);
  storeShelf(k, 3.2);
  k.pop();
  // by the street door, out of everybody's way
  P.umbrellaStand(k.push(-4.3, 0, -9.62));
  k.pop();
  // clear of the way into the store, which the stored ladder already narrows
  k.prop("crate", 7.6, 0, 1.4, 0.08, { collide: true });
  k.prop("crate", 7.65, 0.8, 1.38, -0.1, { scale: 0.75 });
  k.prop("crate", 7.6, 0, 2.5, -0.1, { collide: true });
  k.prop("bookStack", 7.6, 0.82, 2.5, 0.6);
  for (const [x, z, h, c] of [
    [6.75, 2.6, 0.5, C.grey4],
    [6.2, -8.4, 0.45, C.grey4],
    [5.3, -6.5, 0.6, C.wood6],
  ] as const) {
    k.push(x, 0, z, (x + z) % 1);
    bundle(k, h, c);
    k.pop();
    k.collide(x, z, 0.85, 0.65);
  }

  // =====================================================================
  // Front of the shop: the cleaner's chair, waist-high cases, a reading corner
  // =====================================================================
  k.prop("woodChair", -7.0, 0, -2.35, 0.9, { collide: true });
  // bucket and mop, set down just inside and never used
  k.cyl(0.32, 0.26, 0.5, -7.65, 0, -3.35, toon(C.blue2), 10);
  k.cyl(0.27, 0.27, 0.02, -7.65, 0.49, -3.35, toon(C.ink3), 10);
  k.box(0.07, 2.3, 0.07, -7.85, 0, -3.6, toon(C.wood6), { rot: [0.12, 0, 0.1] });
  k.box(0.4, 0.16, 0.2, -7.88, 0, -3.58, toon(C.grey4));
  k.collide(-7.7, -3.4, 0.7, 0.6);

  k.prop("armchair", -6.7, 0, 1.55, 2.5);
  k.collide(-6.7, 1.55, 1.8, 1.7);
  if (night)
    unlitProp(k.push(-6.9, 0, 2.62), "floorLamp")
      .collide(0, 0, 1, 0.8)
      .pop();
  else k.prop("floorLamp", -6.9, 0, 2.62, 0, { collide: true });
  // one case stands end-on beside the desk, the others across the front
  k.push(-5.2, 0, 0.5, Math.PI / 2);
  islandCase(k, { w: 2.0, seed: 201, dusty: night });
  k.pop();
  k.push(1.55, 0, 0.2);
  islandCase(k, { w: 3.6, seed: 214, dusty: night });
  k.pop();
  k.push(-2.55, 0, 2.5);
  islandCase(k, { w: 3.1, seed: 227, dusty: night });
  k.pop();
  k.push(1.75, 0, 2.5);
  islandCase(k, { w: 3.6, seed: 238, dusty: night });
  k.pop();
  // overflow on the floor, at the foot of the shelves
  for (const [s0, n] of [
    [7.55, 7],
    [8.2, 4],
    [4.2, 3],
  ] as const) {
    const p = onDivider(-0.74, 0, s0);
    pile(k, p.x, 0, p.z, { n, seed: s0, dusty: night });
    k.collide(p.x, p.z, 0.5, 0.5);
  }

  // =====================================================================
  // Pendant lamps
  // =====================================================================
  const pendant = (x: number, z: number, y: number, on: boolean) => {
    k.box(0.04, 1.3, 0.04, x, y + 0.2, z, toon(C.ink2), { cast: false });
    k.cyl(0.12, 0.42, 0.28, x, y, z, toon(C.green2, { side: THREE.DoubleSide }), 12, { cast: false });
    k.cyl(0.13, 0.13, 0.06, x, y + 0.28, z, toon(C.brass2), 10, { cast: false });
    k.sphere(0.09, x, y - 0.02, z, on ? glow(C.light, 2.4) : toon(C.grey3), { cast: false });
  };
  pendant(-6.1, -2.3, 3.5, !night);
  pendant(5.9, -6.3, 3.7, !night);

  // =====================================================================
  // Scene of crime, 2006 / eight years of dust, 2014
  // =====================================================================
  let workBulb = new THREE.Vector3();
  if (!night) {
    k.push(-2.0, 0, -3.0, 0.9);
    const l = workLamp(k);
    workBulb = k.here(l.x, l.y, l.z);
    k.pop();
    k.cyl(0.11, 0.08, 0.26, CUP.x, 0, CUP.z, toon(C.grey6), 8);
    k.cyl(0.09, 0.09, 0.01, CUP.x, 0.255, CUP.z, toon(C.wood1), 8, { cast: false });
    // numbered markers, and the little that was spilt at the corner of the low shelf
    for (const [id, x, z, a] of [
      ["evidenceMarker", 0.85, -8.15, 0.1],
      ["evidenceMarker2", -0.65, -4.2, -0.08],
      ["evidenceMarker3", 1.55, -3.3, 0.12],
      ["evidenceMarker4", -1.3, -1.9, 0.05],
    ] as const) {
      k.prop(id, x, 0, z, a, { scale: 2 });
    }
    for (const [x, z, w, d] of [
      [0.05, -8.35, 0.32, 0.18],
      [0.22, -8.22, 0.14, 0.14],
      [-0.12, -8.2, 0.1, 0.1],
    ]) {
      k.decal(w, d, x, 0.03, z, toon(C.red1));
    }
  } else {
    // the same work light's stand, gone; dust, webs, the seal on the yard door
    k.decal(16.4, 12.6, -0.1, 0.016, -3.6, dustMaterial(), { worldUV: [4, 4] });
    k.decal(3.8, 1.0, COUNTER_X, top + 0.005, -5.6, dustMaterial(), { worldUV: [4, 4] });
    k.decal(1.4, 1.2, -4.0, desk + 0.012, -0.7, dustMaterial(), { worldUV: [4, 4] });
    const web = webMaterial();
    k.panel(1.7, 1.7, LEFT + 1.0, 3.7, BACK + 0.66, web);
    k.panel(1.3, 1.3, 4.4, 3.9, BACK + 0.36, web);
    k.panel(1.0, 1.0, 0.95, 4.0, BACK + 0.68, web, { rot: [0, Math.PI, 0] });
    k.panel(0.8, 0.8, WINDOW.x0 + 0.4, WINDOW.y1 - 0.4, BACK + 0.02, web);
    // the defender's things: the file, the photographs, the tape measure
    k.box(0.9, 0.09, 0.65, -1.7, 0, -2.7, toon(C.wood6), { rot: [0, 0.35, 0] });
    k.box(0.8, 0.03, 0.55, -1.7, 0.09, -2.7, toon(C.grey5), { rot: [0, 0.3, 0] });
    for (const [x, z, a] of [
      [-0.95, -3.0, -0.4],
      [-1.15, -2.3, 0.2],
      [-0.6, -2.5, 0.7],
    ]) {
      k.decal(0.42, 0.32, x, 0.035, z, toon(C.grey6), { rot: [0, 0, a] });
      k.decal(0.34, 0.24, x, 0.037, z, toon(C.ink4), { rot: [0, 0, a] });
    }
    k.decal(3.4, 0.05, 0.2, 0.04, -3.75, toon(C.brass1), { rot: [0, 0, 0.42] });
    k.cyl(0.16, 0.16, 0.08, -1.45, 0, -3.05, toon(C.brass2), 10);
    // the briefcase, with the ledger still in it until the room is put back
    k.box(0.8, 0.52, 0.26, -2.4, 0, -2.5, toon(C.wood2), { rot: [0, 0.5, 0] });
    k.box(0.3, 0.07, 0.07, -2.4, 0.52, -2.5, toon(C.wood0), { rot: [0, 0.5, 0] });
    for (const d of [-0.2, 0.2]) {
      k.box(0.08, 0.12, 0.29, -2.4 + d * 0.88, 0.32, -2.5 - d * 0.48, toon(C.brass2), { rot: [0, 0.5, 0] });
    }
    // flashlight on the end of a case, aimed at the ladder
    k.box(0.72, 0.13, 0.5, 0.15, 1.12, 0.05, toon(C.red2), { rot: [0, 0.2, 0] });
    k.push(0.15, 1.25, 0.02, 0.82);
    k.box(0.62, 0.17, 0.17, 0, 0, 0, toon(C.ink4));
    k.box(0.18, 0.24, 0.24, 0.34, -0.035, 0, toon(C.grey2));
    k.box(0.03, 0.18, 0.18, 0.44, 0, 0, glow(C.light, 2.8), { cast: false });
    k.pop();
  }

  // =====================================================================
  // The two doors, each its own mesh so the eye-line can be measured
  // =====================================================================
  const streetDoor = buildStreetDoor(night);
  const yardDoor = buildYardDoor(night);
  k.collide(DOOR_X, BACK + 0.15, 2.3, 0.3);
  k.collide(YARD_X, BACK + 0.15, 2.1, 0.3);

  // =====================================================================
  // The dividing bookcase (its own group)
  // =====================================================================
  const divider = buildDivider(night);
  for (let s = 0.3; s < DIV.len; s += 0.6) {
    k.push(DIV.x, 0, BACK, DIV.angle);
    k.collide(0, Math.min(s, DIV.len - 0.3), 1.0, 0.65);
    k.pop();
  }

  // =====================================================================
  // Spots
  // =====================================================================
  k.spot("door_street", DOOR_X, 1.9, BACK + 0.4);
  k.spot("exit", DOOR_X, 1.9, BACK + 0.4);
  k.spot("window", -5.9, 2.3, BACK + 0.4);
  k.spot("counter", COUNTER_X - 0.8, 2.1, -5.2);
  k.spot("ledger", COUNTER_X + 1.2, 2.0, -5.45);
  k.spot("cleaner", -7.0, 0, -2.35, { face: 0.9 });
  // seen from the top of the ladder these two stand clear of the street door and of each other
  k.spot("policeman", -3.95, 0, -8.45, { face: 0.6 });
  k.spot("coroner", -2.05, 0, -6.4, { face: 1.5 });
  k.spot("desk", -3.2, 1.9, -0.7);
  k.spot("basket", -1.15, 1.1, -0.15);
  if (bare) k.spot("lamp", BARE_LAMP.x, 0.9, BARE_LAMP.z);
  else k.spot("lamp", -0.25, 0.9, -4.6);
  k.spot("body", BODY.x, 0, BODY.z, { face: BODY.face });
  const at = (name: string, p: THREE.Vector3) => k.spot(name, p.x, p.y, p.z);
  at("ladder", bare ? onDivider(0, 2.2, BARE_LADDER_S) : onDivider(-1.15, 2.4, LADDER_S));
  at("ladder_foot", onDivider(-1.9, 0.2, LADDER_S + 0.8));
  at("shelf_top", onDivider(-0.45, 3.9, LADDER_S - 0.1));
  k.spot("shelf_low", 0.55, 1.3, -8.5);
  k.spot("door_courtyard", YARD_X, 1.9, BACK + 0.4);
  k.spot("keyhook", 6.38, 2.2, BACK + 0.4);
  k.spot("cellar", 7.2, 0.3, -6.2);
  k.spot("coat", 7.7, 2.4, -4.75);
  k.spot("shelves", LEFT + 0.6, 2.2, -3.4);
  k.spot("cabinet", LEFT + 0.6, 2.0, -1.15);

  // =====================================================================
  // Light
  // =====================================================================
  const moon = new THREE.Vector3((WINDOW.x0 + WINDOW.x1) / 2, 2.35, BACK);
  // at night the moon is low and lays the window, cross-bars and all, across the floor to the chalk
  const dir = (night ? new THREE.Vector3(0.6, -0.36, 0.71) : new THREE.Vector3(0.52, -0.5, 0.69)).normalize();
  k.lights.push({
    kind: "spot",
    pos: moon.clone().addScaledVector(dir, -24),
    target: moon.clone().addScaledVector(dir, 8),
    color: night ? "#78a0ff" : "#8fa8e0",
    intensity: night ? 30 : 6,
    distance: 0,
    decay: 0,
    angle: 0.17,
    shadow: true,
    cookie: night ? undefined : "blinds",
  });
  if (!night) {
    k.lights.push({
      kind: "point",
      pos: workBulb,
      color: "#ffe2b8",
      intensity: 10,
      distance: 11,
      decay: 1.5,
      shadow: true,
    });
    k.lights.push({
      kind: "point",
      pos: counterBulb,
      color: "#ffd59a",
      intensity: 3,
      distance: 7,
      decay: 1.6,
      flicker: "bulb",
    });
    k.light({
      kind: "point",
      pos: [-6.1, 3.3, -2.3],
      color: "#ffc27a",
      intensity: 9,
      distance: 8,
      decay: 1.6,
      flicker: "bulb",
    });
    k.light({
      kind: "point",
      pos: [5.9, 3.5, -6.3],
      color: "#ffc27a",
      intensity: 8,
      distance: 8,
      decay: 1.6,
      flicker: "bulb",
    });
    k.light({ kind: "point", pos: [-6.7, 3.1, 2.5], color: "#ffc27a", intensity: 7, distance: 7, decay: 1.6 });
    // the grey of dawn over the front of the shop, cool against the lamps, so
    // that the near half of the room is not one brown murk
    k.light({ kind: "point", pos: [-5.4, 4.2, 3.6], color: "#9fb6e6", intensity: 8, distance: 8, decay: 1.3 });
    k.light({ kind: "point", pos: [3.4, 4.6, 1.6], color: "#aebfe8", intensity: 8, distance: 9, decay: 1.3 });
    // and the lamp light off the pages on the front table
    k.light({ kind: "point", pos: [-0.3, 2.9, 1.7], color: "#ffd7a0", intensity: 4.5, distance: 5.5, decay: 1.4 });
    k.light({ kind: "point", pos: [-4.6, 3.0, -9.0], color: "#8f9ee0", intensity: 5, distance: 6, decay: 1.4 });
    k.light({ kind: "point", pos: [1.0, 4.3, -5.0], color: "#ffc98a", intensity: 4.5, distance: 6, decay: 1.5 });
    k.light({ kind: "point", pos: [7.7, 3.0, -9.0], color: "#7f9bd0", intensity: 3, distance: 5, decay: 1.4 });
    // daylight spilling in at the street door, and the middle of the floor
    k.light({ kind: "point", pos: [DOOR_X, 4.7, -7.0], color: "#c9dbe6", intensity: 9, distance: 8, decay: 1.4 });
    k.light({ kind: "point", pos: [-1.0, 4.4, -1.4], color: "#f4dcb2", intensity: 11, distance: 10, decay: 1.4 });
  } else {
    // The torch's hard cone, and the second shadow of the set: it throws the
    // ladder's shadow up the books. The spot's shadow camera starts 10 units
    // out, so the source sits far back along the beam, beyond the cut front.
    // Until the room is put back it picks out the bare squares on the floor;
    // afterwards it takes in the ladder, the lamp and the chalk together.
    const aim = bare ? onDivider(-1.4, 0, LADDER_S) : onDivider(-1.4, 0.9, LADDER_S - 0.2);
    k.lights.push({
      kind: "spot",
      pos: aim.clone().addScaledVector(new THREE.Vector3(-0.75, 0.34, 0.57).normalize(), 15),
      target: aim,
      color: "#ffe9c4",
      intensity: bare ? 2.6 : 3.4,
      distance: 0,
      decay: 0,
      angle: bare ? 0.085 : 0.16,
      shadow: true,
    });
    k.light({ kind: "point", pos: [-5.6, 3.0, -8.8], color: "#5f86d8", intensity: 11, distance: 8, decay: 1.4 });
    k.light({ kind: "point", pos: [-2.9, 3.4, -9.0], color: "#6f8fd8", intensity: 6, distance: 5, decay: 1.4 });
    k.light({ kind: "point", pos: [0.4, 3.2, -8.2], color: "#7f98d0", intensity: 5, distance: 6, decay: 1.4 });
    k.light({ kind: "point", pos: [7.7, 3.2, -8.8], color: "#5f86d8", intensity: 8, distance: 7, decay: 1.4 });
    k.light({ kind: "point", pos: [-7.0, 3.6, -0.6], color: "#4a5ea8", intensity: 11, distance: 9, decay: 1.4 });
    k.light({ kind: "point", pos: [-2.4, 4.0, -2.0], color: "#7488c8", intensity: 9, distance: 9, decay: 1.4 });
    k.light({ kind: "point", pos: [4.6, 3.6, 0.6], color: "#5f74c0", intensity: 8, distance: 8, decay: 1.4 });
    // what is put back catches the light: the green glass of the lamp by the chalk
    if (!bare)
      k.light({ kind: "point", pos: [-1.0, 1.5, -4.4], color: "#a8ffd0", intensity: 3, distance: 2.6, decay: 1.2 });
  }

  // =====================================================================
  // Assemble
  // =====================================================================
  const group = new THREE.Group();
  group.add(k.build(), divider, streetDoor, yardDoor, lamp, ladder);

  // what the light shows in the air. From the ladder's top it is perfectly clear
  const clear = () => (rig.view === null ? 1 : 0);
  const beam: FxDef[] = [
    {
      kind: "shaft",
      from: [
        new THREE.Vector3(WINDOW.x0 + 0.1, WINDOW.y0 + 0.1, BACK + 0.05),
        new THREE.Vector3(WINDOW.x1 - 0.1, WINDOW.y0 + 0.1, BACK + 0.05),
        new THREE.Vector3(WINDOW.x1 - 0.1, WINDOW.y1 - 0.4, BACK + 0.05),
        new THREE.Vector3(WINDOW.x0 + 0.1, WINDOW.y1 - 0.4, BACK + 0.05),
      ],
      along: dir.clone().multiplyScalar(night ? 7 : 5),
      color: night ? C.blue4 : C.grey5,
      strength: night ? 0.07 : 0.05,
      level: clear,
    },
    {
      kind: "drift",
      colors: night ? [C.blue4, C.blue5] : [C.grey5, C.blue5],
      box: { min: new THREE.Vector3(-7, 0.3, -9.6), max: new THREE.Vector3(night ? -2 : -3.4, 3.4, night ? -5 : -6.4) },
      count: night ? 60 : 26,
      level: clear,
      size: 0.03,
      fall: 0.03,
      sway: 0.3,
      opacity: 0.7,
    },
  ];
  const fx: FxDef[] = night
    ? beam
    : [
        ...beam,
        { kind: "halo", at: [workBulb], radius: 1.1, color: C.brass3, strength: 0.09, waver: 0.05 },
        {
          kind: "drift",
          colors: [C.light, C.brass3],
          box: {
            min: workBulb.clone().add(new THREE.Vector3(-0.4, -1.9, -1.2)),
            max: workBulb.clone().add(new THREE.Vector3(2.4, 0.1, 1.4)),
          },
          count: 18,
          size: 0.03,
          fall: 0.05,
          sway: 0.35,
          opacity: 0.7,
          seed: 5,
        },
        {
          kind: "plume",
          at: [new THREE.Vector3(CUP.x, 0.3, CUP.z)],
          count: 12,
          height: 1,
          width: 0.2,
          size: 0.2,
          pace: 0.2,
          color: C.grey6,
          boost: 1.1,
          opacity: 0.8,
        },
      ];

  let animate: SetDef["animate"];
  if (night) {
    // the torch's cone in the dust, while he walks; the ladder's view stays clear
    const cone = torchBeam(
      new THREE.Vector3(0.44, 1.33, -0.3),
      bare ? onDivider(-1.4, 0.4, LADDER_S) : onDivider(-1.1, 1.6, LADDER_S),
    );
    group.add(cone);
    // eight years on the piles: brushing past one sends it up
    const was = new THREE.Vector3();
    let walked = 0;
    let knock = Infinity;
    animate = () => {
      const here = rig.target;
      // the street door pulled to: eight years come down off its lintel
      const since = sinceCue("shop_door");
      if (since < knock && since < 1) dustOff(new THREE.Vector3(DOOR_X, 3.5, BACK + 0.5));
      knock = since;
      cone.visible = rig.view === null;
      if (rig.view === null) walked += Math.min(1, was.distanceTo(here));
      was.copy(here);
      if (walked < 2.6) return;
      walked = 0;
      const pile = DUSTY.find(([x, , z]) => Math.hypot(x - here.x, z - here.z) < 1.9);
      if (pile) dustOff(new THREE.Vector3(...pile));
    };
  }
  if (!night) {
    // the patrol car's beacon, seen through the window
    const beacon = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.12), glow("#3fa0ff", 2.4));
    beacon.position.set(
      WINDOW.x0 + (WINDOW_VIEW.beacon.x / WINDOW_VIEW.w) * (WINDOW.x1 - WINDOW.x0),
      WINDOW.y1 - (WINDOW_VIEW.beacon.y / WINDOW_VIEW.h) * (WINDOW.y1 - WINDOW.y0),
      BACK - 0.2,
    );
    group.add(beacon);
    animate = (t) => {
      beacon.visible = t % 1.1 < 0.14 || (t % 1.1 > 0.28 && t % 1.1 < 0.42);
    };
  }

  const eye = onDivider(-1.75, 4.5, LADDER_S);
  const yaw = THREE.MathUtils.degToRad(-19);
  const pitch = THREE.MathUtils.degToRad(-24);
  const target = eye
    .clone()
    .add(
      new THREE.Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        -Math.cos(yaw) * Math.cos(pitch),
      ).multiplyScalar(6),
    );

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: {
      default: { x: DOOR_X, z: -7.7, yaw: 0 },
      courtyard: { x: YARD_X, z: -8.3, yaw: 0 },
    },
    views: { ladder_top: { pos: eye, target, fov: 56 } },
    markers: { streetDoor, courtyardDoor: yardDoor },
    cameraBounds: { minX: -1.2, maxX: 1.2, minZ: -6.4, maxZ: -3.4 },
    ambience: night ? "night" : "rain",
    fill: night
      ? { sky: "#5c80c4", ground: "#3f3470", intensity: 7.2 }
      : { sky: "#8490bc", ground: "#4a3238", intensity: 4.4 },
    occluders: [{ pos: new THREE.Vector3(0, 10, BACK - 0.35), size: new THREE.Vector3(20.5, 10.8, 0.7) }],
    fx,
    // February again, and nobody has heated here for eight years
    cold: night,
    tread: night ? "dust" : undefined,
    animate,
  };
};

/** Tops of the book piles beside the lanes, where a coat brushes past. */
const DUSTY: [number, number, number][] = [
  [-7.4, 1.4, -8.5],
  [COUNTER_X - 0.6, 2.5, -5.6],
  [COUNTER_X - 1.35, 1, -4.6],
  // the overflow at the foot of the dividing bookcase
  [4.1, 0.9, -2.7],
];

/** A little cloud off the top of a pile of books. */
function dustOff(at: THREE.Vector3) {
  const ink = new THREE.Color(C.grey4).multiplyScalar(0.6);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    const off = new THREE.Vector3(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.2);
    puff(
      at.clone().add(off),
      off
        .clone()
        .multiplyScalar(0.8)
        .setY(0.16 + (i % 3) * 0.08),
      ink,
      0.24 + (i % 3) * 0.08,
      2.2 + (i % 4) * 0.4,
    );
  }
}

/** The widening beam of the torch, brightest at the glass, gone where it lands. */
function torchBeam(from: THREE.Vector3, to: THREE.Vector3) {
  const len = from.distanceTo(to);
  const geo = new THREE.CylinderGeometry(0.75, 0.09, len, 14, 6, true).translate(0, len / 2, 0);
  const at = geo.getAttribute("position");
  const tint = new Float32Array(at.count * 3);
  const ink = new THREE.Color(C.skin1);
  for (let i = 0; i < at.count; i++) {
    const u = Math.min(1, Math.max(0, at.getY(i) / len));
    const glow = 0.05 * (1 - u) ** 1.2;
    tint.set([ink.r * glow, ink.g * glow, ink.b * glow], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  mesh.position.copy(from);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  mesh.layers.set(NO_OUTLINE);
  mesh.renderOrder = 5;
  return mesh;
}

/** A prop with its bulbs out: the shop has had no power for eight years. */
function unlitProp(k: Kit, id: PropId) {
  for (const m of propMeshes(id) ?? []) {
    const dead = m.material instanceof THREE.MeshBasicMaterial ? toon(C.grey1) : m.material;
    k.add(m.geometry.clone(), 0, 0, 0, dead);
  }
  return k;
}

function buildLamp(lit: boolean) {
  const k = new Kit();
  readingLamp(k, lit ? toon(C.green4, { side: THREE.DoubleSide, emissive: C.green2 }) : undefined);
  const g = k.build();
  if (lit) g.scale.setScalar(1.3);
  return g;
}

/**
 * Its own group, so it can be tipped out of true. Standing where it belongs it
 * is drawn a step paler, so it stands off the spines behind it at a glance.
 */
function buildLadder(lit: boolean) {
  const k = new Kit();
  if (!lit) return k.prop("ladder", 0, 0, 0).build();
  const rail = toon(C.wood7, { emissive: C.wood1 });
  const step = toon(C.skin1, { emissive: C.wood1 });
  for (const m of propMeshes("ladder") ?? []) {
    const colour = (m.material as THREE.MeshToonMaterial).color.getHexString();
    k.add(m.geometry.clone(), 0, 0, 0, `#${colour}` === C.wood7 ? step : rail);
  }
  return k.build();
}

/** The door from Jókai tér: glazed top, a bell on a spring, the shutter box. */
function buildStreetDoor(night: boolean) {
  const k = new Kit();
  const frame = toon(C.wood1);
  const slab = toon("#ffffff", { map: grainTexture("mid") });
  const x = DOOR_X;
  const z = BACK + 0.07;
  for (const s of [-1, 1]) k.box(0.22, 3.75, 0.24, x + s * 1.11, 0, z, frame);
  k.box(2.44, 0.2, 0.26, x, 3.6, z, frame);
  k.box(2.0, 3.6, 0.1, x, 0, z - 0.02, slab, { worldUV: [1.5, 1.5] });
  // two raised panels below
  for (const s of [-1, 1]) {
    k.box(0.78, 1.0, 0.05, x + s * 0.46, 0.3, z + 0.05, toon(C.wood4));
    k.box(0.56, 0.78, 0.04, x + s * 0.46, 0.41, z + 0.08, toon(C.wood3));
  }
  k.panel(
    1.5,
    1.64,
    x,
    2.42,
    z + 0.045,
    viewMaterial(`door${night ? "14" : "06"}`, () => doorViewTexture(night), night ? 1.1 : 1.25),
  );
  const bar = toon(C.wood3);
  for (const s of [-1, 0, 1]) k.box(0.07, 1.7, 0.05, x + s * 0.77, 1.58, z + 0.07, bar);
  for (const y of [1.56, 3.22]) k.box(1.62, 0.09, 0.06, x, y, z + 0.07, bar);
  k.box(1.9, 0.22, 0.04, x, 0.04, z + 0.05, toon(C.brass1));
  k.box(0.09, 0.34, 0.05, x + 0.84, 1.28, z + 0.08, toon(C.brass2));
  k.sphere(0.09, x + 0.84, 1.55, z + 0.15, toon(C.brass3));
  // bell on its curled spring
  k.add(new THREE.TorusGeometry(0.16, 0.025, 4, 10, Math.PI * 1.4), x + 0.55, 3.62, z + 0.2, toon(C.ink4), {
    cast: false,
  });
  k.cyl(0.07, 0.2, 0.22, x + 0.72, 3.38, z + 0.24, toon(C.brass3), 10);
  k.sphere(0.05, x + 0.72, 3.34, z + 0.24, toon(C.brass1));
  // shutter box and mat
  k.box(2.5, 0.36, 0.3, x, 3.86, z + 0.04, toon(C.grey0));
  k.box(1.9, 0.04, 0.8, x, 0, BACK + 0.65, toon(C.wood1), { cast: false });
  k.box(1.6, 0.02, 0.55, x, 0.04, BACK + 0.65, toon(C.grey0), { cast: false });
  const g = k.build();
  g.name = "streetDoor";
  return g;
}

/** The plank door to the yard: iron straps, a bare keyhole, no key. */
function buildYardDoor(night: boolean) {
  const k = new Kit();
  const x = YARD_X;
  const z = BACK + 0.06;
  const frame = toon(C.grey1);
  for (const s of [-1, 1]) k.box(0.2, 3.55, 0.22, x + s * 0.98, 0, z, frame);
  k.box(2.16, 0.2, 0.24, x, 3.4, z, frame);
  k.box(1.76, 3.4, 0.08, x, 0, z - 0.02, toon(C.green1));
  for (let i = 0; i < 6; i++) k.box(0.26, 3.36, 0.04, x - 0.73 + i * 0.292, 0.02, z + 0.04, toon(C.green2));
  const iron = toon(C.ink4);
  for (const y of [0.55, 2.7]) {
    k.box(1.55, 0.14, 0.04, x - 0.1, y, z + 0.08, iron);
    for (let i = 0; i < 5; i++) k.box(0.06, 0.06, 0.03, x - 0.7 + i * 0.32, y + 0.04, z + 0.11, toon(C.grey3));
  }
  // lock plate with an empty keyhole, a bolt drawn back
  k.box(0.28, 0.5, 0.04, x + 0.62, 1.45, z + 0.08, toon(C.grey3));
  k.box(0.07, 0.07, 0.02, x + 0.62, 1.68, z + 0.11, toon(C.ink0), { cast: false });
  k.box(0.035, 0.1, 0.02, x + 0.62, 1.58, z + 0.11, toon(C.ink0), { cast: false });
  k.box(0.3, 0.07, 0.07, x + 0.52, 1.82, z + 0.12, toon(C.brass2));
  k.box(0.5, 0.11, 0.04, x + 0.56, 2.12, z + 0.08, iron);
  // fanlight over the door
  k.panel(
    1.7,
    0.55,
    x,
    3.9,
    z,
    viewMaterial(`yard${night ? "14" : "06"}`, () => yardViewTexture(night), night ? 0.8 : 0.9),
  );
  for (const s of [-0.85, 0, 0.85]) k.box(0.08, 0.6, 0.08, x + s, 3.6, z + 0.04, frame);
  k.box(1.9, 0.1, 0.12, x, 4.18, z + 0.02, frame);
  if (night) {
    // the police seal, yellowed and split since 2006
    k.box(0.85, 0.16, 0.02, x + 0.82, 2.35, z + 0.14, toon(C.wood7), { rot: [0, 0, -0.25], cast: false });
    for (const d of [-0.2, 0.15]) {
      k.box(0.1, 0.1, 0.02, x + 0.82 + d, 2.35 - d * 0.25 + 0.03, z + 0.155, toon(C.red3), { cast: false });
    }
  }
  const g = k.build();
  g.name = "courtyardDoor";
  return g;
}

/** Back-to-back bookcases, 4.6 high, with the overflow piled on top. */
function buildDivider(night: boolean) {
  const k = new Kit();
  k.push(DIV.x, 0, BACK, DIV.angle);
  k.box(0.14, 4.56, DIV.len + 0.5, 0, 0, DIV.len / 2 - 0.25, toon(C.wood1));
  // shop side: the empty place is in the top row, at arm's length from the ladder
  k.push(0, 0, 0, -Math.PI / 2);
  bookWall(k, { w: DIV.len, seed: 53, d: 0.46, gap: { x: LADDER_S, row: 4, w: 0.44 }, dusty: night });
  // bare board, the clean oblong where the book stood, and its card on the lip
  k.box(0.42, 0.015, 0.4, LADDER_S, 3.58, 0.24, toon(C.wood5), { cast: false });
  k.box(0.28, 0.008, 0.34, LADDER_S, 3.595, 0.25, toon(C.wood7), { cast: false });
  k.box(0.44, 0.12, 0.02, LADDER_S, 3.45, 0.525, toon(C.grey6), { cast: false });
  k.box(0.34, 0.02, 0.012, LADDER_S, 3.51, 0.54, toon(C.ink3), { cast: false });
  k.pop();
  k.push(0, 0, DIV.len, Math.PI / 2);
  bookWall(k, { w: DIV.len, seed: 67, d: 0.46, dusty: night });
  k.pop();
  // the end toward the room
  k.box(1.06, 4.56, 0.12, 0, 0, DIV.len + 0.06, toon("#ffffff", { map: grainTexture("mid") }), { worldUV: [1.5, 1.5] });
  k.box(1.16, 0.12, 0.2, 0, 4.4, DIV.len + 0.08, toon(C.wood4));
  k.push(0, 0, DIV.len + 0.14);
  engravings(k, 4, [
    [0.75, 0.88, 3.3],
    [0.81, 0.63, 2.45],
    [0.63, 0.81, 1.45],
    [0.75, 0.56, 0.7],
  ]);
  k.pop();
  // the white enamel plate on its bracket: the way to the yard is behind these books
  {
    const w = 35 / 16;
    const x = -0.55 - w / 2;
    // tipped back a little, so it reads from below the camera and from the ladder alike
    k.push(x, 3.5, 1.0, -DIV.angle);
    const tilt: [number, number, number] = [-0.8, 0, 0];
    k.add(new THREE.BoxGeometry(w + 0.08, 0.76, 0.05), 0, 0, 0, toon(C.ink2), { rot: tilt });
    const plate = toon("#ffffff", { map: yardSignTexture(), emissive: C.ink3 });
    k.panel(w, 11 / 16, 0, Math.sin(0.8) * 0.035, Math.cos(0.8) * 0.035, plate, { rot: tilt });
    k.pop();
    // the rail runs behind the plate, or it strikes an accent through the U
    k.box(w + 0.2, 0.05, 0.05, x + 0.06, 3.86, 0.55, toon(C.ink4));
  }

  // overflow along the top: bundles, folios, a globe
  const r = rng(91);
  for (let s = 0.7; s < DIV.len - 0.3; s += 0.95) {
    k.push((r() - 0.5) * 0.2, 4.58, s, r() * 0.8 - 0.4);
    if (r() < 0.45) bundle(k, 0.2 + r() * 0.25, r() < 0.5 ? C.grey3 : C.wood5);
    else {
      let y = 0;
      for (let i = 0; i < 2 + Math.floor(r() * 3); i++) {
        const c = [C.red2, C.green2, C.blue1, C.wood4, C.ink5, C.brass1][Math.floor(r() * 6)];
        const w = 0.68 - r() * 0.2;
        k.box(w, 0.11, 0.46, 0, y, 0, toon(c), { rot: [0, r() * 0.3 - 0.15, 0] });
        y += 0.11;
      }
    }
    k.pop();
  }
  k.prop("globe", 0, 4.58, DIV.len - 0.35, 0.6, { scale: 0.55 });
  k.pop();
  const g = k.build();
  g.name = "divider";
  return g;
}
