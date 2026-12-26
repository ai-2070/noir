/**
 * The detective's kitchen on the night after the verdict: one lamp, the file,
 * four papers that do not fit. Variant "kitchen" of the court set, because
 * ch07 ends here. OWNER: lane C2.
 *
 * A galley in an Uránváros block, after photographs of such kitchens
 * (docs/reference/pecs-court-office.md): cooker, worktop and sink in one line
 * under red laminate cupboards, the window with a gas convector under it, the
 * table pushed against the side wall, a strip of the hall on one side and the dark
 * room he ought to be asleep in on the other.
 *
 *   cooker  worktop  sink   window       | larder
 *                           convector    |
 *   fridge                     table     | telephone, coats
 *                      stool   against   |
 *   siphons            chair   the wall  | front door
 *   cut front z = 3
 */
import * as THREE from "three";
import type { SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { paperTexture, WALL_H } from "../engine/textures";
import { flame, unlined } from "./court-air";
import { flat } from "./court-parts";
import * as X from "./court-textures";
import * as P from "./props";
import { shell, T } from "./shell";

const FRONT = 3;
const BACK = -3.6;
/** Inner faces: the room from ROOM to the wall at L, the kitchen from L to R, the hall to HALL. */
const ROOM = -12.6;
const L = -4.6;
const R = 3.3;
const HALL = 6.9;
const WALL = 0.36;

export function buildKitchen(_variant: string): SetDef {
  const k = new Kit();
  const { cap, floor, frontRail } = shell(k);
  const tiled = flat(X.kitchenWall(true));
  const paint = flat(X.kitchenWall(false));
  const hallPaper = flat(X.hallPaper());
  const front = toon(C.red3);
  const frontLt = toon(C.red4);
  const carcass = toon(C.grey5);
  const enamel = toon(C.grey6);
  const top = toon(C.grey4);
  const wood = toon(C.wood4);
  const uv: [number, number] = [2, WALL_H];

  // ------------------------------------------------------------------ shell
  floor(ROOM - T, L - WALL / 2, BACK - T, FRONT, flat(X.parquet()), 2);
  floor(L - WALL / 2, R + WALL / 2, BACK - T, FRONT, flat(X.kitchenFloor()), 2);
  floor(R + WALL / 2, HALL + T, BACK - T, FRONT, flat(X.parquet()), 2);
  const win = { a: 0.55, b: 2.25, y0: 1.95, y1: 4.0 };
  for (const [x0, x1, y0, y1] of [
    [win.b, R + WALL, 0, WALL_H],
    [win.a, win.b, 0, win.y0],
    [win.a, win.b, win.y1, WALL_H],
  ] as const)
    k.box(x1 - x0, y1 - y0, T, (x0 + x1) / 2, y0, BACK - T / 2, paint, { worldUV: uv });
  k.box(win.a - L + WALL, WALL_H, T, (win.a + L - WALL) / 2, 0, BACK - T / 2, tiled, { worldUV: uv });
  k.box(L - WALL - ROOM + T, WALL_H, T, (L - WALL + ROOM - T) / 2, 0, BACK - T / 2, hallPaper, { worldUV: uv });
  cap(ROOM - T, HALL + T, BACK - T, BACK);
  k.box(T, WALL_H, FRONT - BACK, ROOM - T / 2, 0, (FRONT + BACK) / 2, hallPaper, { worldUV: uv });
  cap(ROOM - T, ROOM, BACK, FRONT);
  k.box(HALL + T - R - WALL, WALL_H, T, (HALL + T + R + WALL) / 2, 0, BACK - T / 2, hallPaper, { worldUV: uv });
  k.box(T, WALL_H, FRONT - BACK, HALL + T / 2, 0, (FRONT + BACK) / 2, hallPaper, { worldUV: uv });
  cap(HALL, HALL + T, BACK, FRONT);
  // the thin walls between, each with a doorway near the front
  const gap = { a: 0.35, b: 2.35, h: 3.3 };
  const thin = (x: number, g: typeof gap, left: THREE.Material, right: THREE.Material) => {
    for (const [z0, z1, y] of [
      [BACK, g.a, 0],
      [g.a, g.b, g.h],
      [g.b, FRONT, 0],
    ] as const) {
      k.box(WALL / 2, WALL_H - y, z1 - z0, x + WALL / 4, y, (z0 + z1) / 2, left, { worldUV: uv });
      k.box(WALL / 2, WALL_H - y, z1 - z0, x + (WALL * 3) / 4, y, (z0 + z1) / 2, right, { worldUV: uv });
      if (!y) k.collide(x + WALL / 2, (z0 + z1) / 2, WALL, z1 - z0);
    }
    cap(x, x + WALL, BACK, FRONT);
    for (const z of [g.a - 0.06, g.b + 0.06]) k.box(WALL + 0.14, g.h + 0.1, 0.14, x + WALL / 2, 0, z, carcass);
    k.box(WALL + 0.14, 0.14, g.b - g.a + 0.26, x + WALL / 2, g.h, (g.a + g.b) / 2, carcass);
  };
  thin(R, gap, paint, hallPaper);
  thin(L - WALL, { a: 1.15, b: 2.65, h: 3.3 }, hallPaper, paint);
  k.collide((ROOM + HALL) / 2, BACK - T / 2, HALL - ROOM + 2 * T, T);
  k.collide(ROOM - T / 2, 0, T, 8);
  k.collide(HALL + T / 2, 0, T, 8);
  frontRail(ROOM, HALL, FRONT);

  // --------------------------------------------- the window on the sleeping blocks
  const wx = (win.a + win.b) / 2;
  const ww = win.b - win.a;
  k.panel(
    ww,
    win.y1 - win.y0,
    wx,
    (win.y0 + win.y1) / 2,
    BACK - 0.42,
    new THREE.MeshBasicMaterial({ map: X.blocksNight() }),
  );
  k.box(ww + 0.2, 0.12, 0.62, wx, win.y0 - 0.1, BACK + 0.02, enamel);
  for (const x of [win.a + 0.06, wx + 0.35, win.b - 0.06])
    k.box(0.12, win.y1 - win.y0, 0.12, x, win.y0, BACK - 0.2, enamel);
  for (const y of [win.y0, win.y1 - 0.1]) k.box(ww, 0.1, 0.12, wx, y, BACK - 0.2, enamel);
  // a short lace curtain on a rod, pushed to the sides
  k.box(ww + 0.6, 0.05, 0.05, wx, win.y1 + 0.12, BACK + 0.14, toon(C.brass1));
  for (const [x, w] of [
    [win.a - 0.02, 0.5],
    [win.b - 0.1, 0.44],
  ] as const)
    for (let i = 0; i < 4; i++)
      k.box(
        w / 4 - 0.02,
        1.95 - (i % 2) * 0.08,
        0.05 + (i % 2) * 0.05,
        x + (i - 1.5) * (w / 4),
        win.y1 - 1.82,
        BACK + 0.13,
        toon(i % 2 ? C.grey5 : C.grey4),
        { cast: false },
      );
  // a cactus and an African violet on the sill
  k.cyl(0.15, 0.11, 0.22, win.a + 0.45, win.y0 + 0.02, BACK + 0.12, toon(C.wood5), 8);
  k.sphere(0.16, win.a + 0.45, win.y0 + 0.36, BACK + 0.12, toon(C.green3), { squash: [0.8, 1.2, 0.8] });
  k.cyl(0.16, 0.12, 0.2, win.b - 0.75, win.y0 + 0.02, BACK + 0.12, toon(C.grey5), 8);
  k.sphere(0.2, win.b - 0.75, win.y0 + 0.3, BACK + 0.12, toon(C.green2), { squash: [1.2, 0.6, 1] });
  for (const d of [-0.09, 0.02, 0.1]) k.sphere(0.05, win.b - 0.75 + d, win.y0 + 0.42, BACK + 0.18, toon(C.dusk1));
  k.spot("kitchen_window", wx, 2.7, BACK + 0.7, { reach: 2.8 });
  // the gas convector under it
  k.box(1.9, 1.15, 0.42, wx + 0.1, 0.22, BACK + 0.22, toon(C.wood7));
  k.box(1.96, 0.08, 0.48, wx + 0.1, 1.37, BACK + 0.24, toon(C.grey4));
  for (let i = 0; i < 11; i++)
    k.box(0.06, 0.62, 0.02, wx - 0.56 + i * 0.16, 0.5, BACK + 0.44, toon(C.wood3), { cast: false });
  k.box(0.12, 0.05, 0.02, wx + 1.0, 0.32, BACK + 0.44, glow("#6585ad", 2.2), { cast: false });
  k.collide(wx + 0.1, BACK + 0.24, 2.0, 0.5);

  // ---------------------------------------- the line of units along the back wall
  k.push(L, 0, BACK);
  const d = 1.15;
  const unit = (x0: number, x1: number, doors: number) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w, 1.3, d - 0.08, cx, 0.1, (d - 0.08) / 2, carcass);
    k.box(w, 0.1, d - 0.2, cx, 0, (d - 0.2) / 2, toon(C.ink3));
    k.box(w, 0.1, d + 0.06, cx, 1.4, d / 2 + 0.02, top);
    for (let i = 0; i < doors; i++) {
      const dw = w / doors;
      const x = x0 + dw * (i + 0.5);
      k.box(dw - 0.06, 1.12, 0.05, x, 0.18, d - 0.05, i % 3 === 1 ? frontLt : front);
      k.box(0.3, 0.05, 0.05, x, 1.14, d, toon(C.grey5));
    }
  };
  unit(1.36, 2.56, 2);
  unit(2.56, 4.3, 2);
  k.collide(2.15, d / 2, 4.3, d);
  // sink with its drainer, tap, yesterday's plates
  k.box(1.5, 0.03, 0.85, 3.42, 1.5, 0.6, toon(C.grey3));
  k.box(0.66, 0.012, 0.62, 3.78, 1.532, 0.62, toon(C.ink3), { cast: false });
  for (let i = 0; i < 4; i++) k.box(0.05, 0.02, 0.6, 2.86 + i * 0.16, 1.53, 0.62, toon(C.grey5), { cast: false });
  k.box(0.06, 0.32, 0.06, 3.6, 1.52, 0.14, toon(C.grey5));
  k.box(0.06, 0.05, 0.44, 3.64, 1.84, 0.34, toon(C.grey5));
  for (let i = 0; i < 3; i++)
    k.cyl(0.21, 0.21, 0.03, 2.84 + i * 0.11, 1.66, 0.55, toon(i % 2 ? C.blue4 : C.grey6), 10, { rot: [0, 0, 1.3] });
  k.cyl(0.07, 0.07, 0.34, 4.1, 1.5, 0.25, toon(C.green4), 8);
  // the worktop: bread bin, a jug of spoons, the coffee tin with its lid off
  k.box(0.78, 0.4, 0.55, 2.0, 1.5, 0.36, toon(C.wood6));
  k.box(0.5, 0.05, 0.02, 2.0, 1.68, 0.645, toon(C.wood3), { cast: false });
  k.cyl(0.12, 0.1, 0.3, 1.54, 1.5, 0.3, toon(C.blue2), 8);
  for (const t of [-0.25, 0.1, 0.3])
    k.box(0.03, 0.34, 0.03, 1.54 + t * 0.2, 1.78, 0.3, toon(C.wood7), { rot: [0, 0, -t] });
  k.cyl(0.12, 0.12, 0.28, 1.6, 1.5, 0.86, toon(C.brass2), 8);
  k.cyl(0.13, 0.13, 0.03, 1.92, 1.5, 0.92, toon(C.grey4), 8);

  // the gas cooker: white enamel, four rings, the coffee pot on one
  const gx = 0.69;
  k.box(1.25, 1.42, d, gx, 0.06, d / 2, enamel);
  k.box(1.27, 0.04, d + 0.02, gx, 1.48, d / 2, toon(C.grey3));
  k.box(1.25, 0.5, 0.06, gx, 1.5, 0.05, enamel);
  for (const x of [-0.31, 0.31])
    for (const z of [0.33, 0.85]) {
      k.cyl(0.2, 0.2, 0.03, gx + x, 1.52, z, toon(C.ink3), 10);
      k.box(0.46, 0.025, 0.04, gx + x, 1.56, z, toon(C.ink2), { cast: false });
      k.box(0.04, 0.025, 0.46, gx + x, 1.56, z, toon(C.ink2), { cast: false });
    }
  k.box(0.92, 0.6, 0.03, gx, 0.35, d + 0.01, toon(C.ink3));
  k.box(0.95, 0.05, 0.05, gx, 1.04, d + 0.05, toon(C.grey4));
  for (let i = 0; i < 5; i++) k.box(0.1, 0.1, 0.07, gx - 0.42 + i * 0.21, 1.22, d + 0.03, toon(C.ink3));
  k.box(0.32, 0.6, 0.03, gx + 0.2, 0.48, d + 0.09, toon(C.brass2));
  // the pot that makes it: eight-sided, waisted, on a small blue flame
  const px = gx + 0.31;
  const pz = 0.85;
  k.cyl(0.13, 0.19, 0.24, px, 1.59, pz, toon(C.grey4), 8);
  k.cyl(0.18, 0.12, 0.26, px, 1.83, pz, toon(C.grey6), 8);
  k.cyl(0.03, 0.16, 0.1, px, 2.09, pz, toon(C.grey4), 8);
  k.box(0.2, 0.06, 0.05, px + 0.24, 1.98, pz, toon(C.ink2));
  k.box(0.05, 0.22, 0.05, px + 0.32, 1.8, pz, toon(C.ink2));
  k.cyl(0.14, 0.14, 0.03, px, 1.565, pz, glow("#6585ad", 2.6), 8, { cast: false });
  k.spot("kitchen_kettle", px, 1.9, pz, { reach: 2.6 });
  k.light({ kind: "point", pos: [px, 2.0, pz + 0.3], color: "#6585ad", intensity: 2, distance: 2.4, decay: 1.4 });
  // wall cupboards, and the gas water heater over the sink
  k.box(2.5, 1.2, 0.6, 2.02, 3.0, 0.3, carcass);
  for (let i = 0; i < 3; i++) {
    k.box(0.77, 1.1, 0.04, 1.2 + i * 0.82, 3.05, 0.62, i === 1 ? frontLt : front);
    k.box(0.26, 0.05, 0.05, 1.2 + i * 0.82, 3.14, 0.65, toon(C.grey5));
  }
  // the extractor that has not worked for years, over the cooker
  k.box(1.15, 0.2, 0.75, 0.62, 2.85, 0.38, toon(C.grey4));
  k.box(0.4, 0.95, 0.35, 0.62, 3.05, 0.2, toon(C.grey5));
  k.box(0.8, 1.35, 0.62, 3.82, 2.75, 0.31, enamel);
  k.box(0.24, 0.2, 0.02, 3.82, 3.0, 0.63, toon(C.ink3), { cast: false });
  k.box(0.07, 0.05, 0.02, 3.82, 3.06, 0.645, glow("#95b3cf", 2), { cast: false });
  for (const x of [3.6, 4.02]) k.box(0.05, 0.9, 0.05, x, 1.9, 0.1, toon(C.wood5));
  // ladle, sieve and slice on their hooks, a tea towel
  k.box(1.1, 0.04, 0.04, 2.0, 2.72, 0.06, toon(C.grey3));
  for (const [i, h] of [0.5, 0.42, 0.55, 0.4].entries()) {
    k.box(0.035, h, 0.03, 1.6 + i * 0.26, 2.7 - h, 0.08, toon(C.grey4));
    k.sphere(0.08, 1.6 + i * 0.26, 2.7 - h, 0.1, toon(i % 2 ? C.wood6 : C.grey4), { squash: [1, 1, 0.4] });
  }
  // what ended up on top of the cupboards
  k.cyl(0.24, 0.2, 0.28, 1.3, 4.2, 0.32, toon(C.blue2), 8);
  k.box(0.6, 0.22, 0.4, 2.4, 4.2, 0.32, toon(C.wood5));
  k.pop();

  // the fridge by the door, small and round-shouldered, a radio on it
  const fz = -0.9;
  k.box(1.2, 2.25, 1.15, L + 0.62, 0.08, fz, enamel);
  k.box(1.12, 0.06, 1.07, L + 0.62, 2.33, fz, toon(C.grey4));
  k.box(0.02, 0.03, 1.12, L + 1.23, 1.72, fz, toon(C.grey2), { cast: false });
  k.box(0.07, 0.5, 0.07, L + 1.26, 1.1, fz - 0.4, toon(C.grey2));
  for (const [y, z, c] of [
    [1.36, 0.1, C.brass3],
    [1.02, 0.28, C.grey4],
  ] as const) {
    k.box(0.012, 0.36, 0.28, L + 1.235, y - 0.1, fz + z, toon(c), { cast: false });
    k.box(0.02, 0.07, 0.07, L + 1.245, y + 0.2, fz + z, toon(C.red4), { cast: false });
  }
  k.push(L + 0.55, 2.4, fz, Math.PI / 2 - 0.35, 0.8);
  P.radio(k);
  k.pop();
  k.collide(L + 0.62, fz, 1.2, 1.15);
  // crate of siphon bottles, in the front corner
  k.box(0.95, 0.5, 0.7, L + 0.6, 0, 0.45, toon(C.wood5));
  for (const [x, c] of [
    [0.38, C.blue3],
    [0.8, C.blue2],
  ] as const) {
    k.cyl(0.15, 0.17, 0.62, L + x, 0.2, 0.45, toon(c), 8);
    k.cyl(0.06, 0.1, 0.22, L + x, 0.82, 0.45, toon(C.grey4), 6);
  }
  k.collide(L + 0.6, 0.45, 1.0, 0.75);

  // ------------------------------------- the table against the wall, under the lamp
  const tx = R - 1.05;
  const tz = -0.35;
  const tw = 2.0;
  const tl = 3.0;
  k.box(tw, 0.1, tl, tx, 1.4, tz, toon(C.wood6));
  k.box(tw + 0.03, 0.05, tl + 0.03, tx, 1.37, tz, toon(C.grey4));
  k.box(tw - 0.2, 0.18, tl - 0.2, tx, 1.2, tz, wood);
  for (const sx of [-0.86, 0.86])
    for (const sz of [-1.34, 1.34]) k.cyl(0.05, 0.04, 1.3, tx + sx, 0, tz + sz, toon(C.grey3), 6);
  k.collide(tx, tz, tw, tl);
  k.prop("woodChair", tx - 1.45, 0, tz + 0.85, Math.PI / 2 + 0.15, { collide: true });
  // a stool, the kind that is in every kitchen, half under the table
  const hx = tx - 1.35;
  k.box(0.74, 0.08, 0.74, hx, 0.92, tz - 0.75, enamel);
  for (const sx of [-0.28, 0.28])
    for (const sz of [-0.28, 0.28]) k.box(0.09, 0.92, 0.09, hx + sx, 0, tz - 0.75 + sz, toon(C.grey5));
  k.collide(hx, tz - 0.75, 0.74, 0.74);
  // the file, open, and the four papers laid out side by side
  const ty = 1.51;
  k.box(0.95, 0.12, 1.2, tx + 0.36, ty, tz - 0.78, toon(C.wood7), { rot: [0, 0.08, 0] });
  k.box(0.9, 0.05, 1.12, tx + 0.36, ty + 0.12, tz - 0.78, toon(C.grey6), { rot: [0, 0.02, 0] });
  k.box(0.8, 0.3, 1.05, tx + 0.45, ty, tz + 1.05, toon(C.wood6), { rot: [0, -0.1, 0] });
  k.box(0.76, 0.1, 1.0, tx + 0.45, ty + 0.3, tz + 1.05, toon(C.wood7), { rot: [0, 0.06, 0] });
  for (const [x, z, a, seed] of [
    [-0.66, -0.62, -0.1, 61],
    [-0.62, 0.22, 0.07, 62],
    [0.06, 0.28, -0.06, 63],
    [-0.6, 1.05, 0.14, 64],
  ] as const)
    k.decal(0.54, 0.74, tx + x, ty + 0.004, tz + z, flat(paperTexture(seed)), { rot: [0, 0, a] });
  k.box(0.18, 0.012, 0.13, tx - 0.5, ty + 0.006, tz + 0.9, toon(C.red4), { cast: false });
  k.cyl(0.13, 0.12, 0.26, tx - 0.15, ty, tz - 1.2, toon(C.blue3), 8);
  k.cyl(0.1, 0.1, 0.02, tx - 0.15, ty + 0.25, tz - 1.2, toon(C.wood0), 8);
  k.box(0.04, 0.03, 0.55, tx - 0.18, ty, tz + 0.68, toon(C.brass2), { rot: [0, 0.35, 0] });
  k.push(tx - 0.7, ty, tz - 1.2);
  const ash = P.ashtray(k);
  const smoke = k.here(ash.x, ash.y, ash.z);
  k.pop();
  k.spot("kitchen_file", tx - 0.2, 1.9, tz, { reach: 3.0 });

  // the lamp on its pull-down cord
  k.box(0.03, 1.1, 0.03, tx - 0.1, 3.95, tz - 0.1, toon(C.ink2), { cast: false });
  k.cyl(0.14, 0.52, 0.36, tx - 0.1, 3.6, tz - 0.1, toon(C.red2, { side: THREE.DoubleSide }), 12, { cast: false });
  k.cyl(0.53, 0.53, 0.04, tx - 0.1, 3.58, tz - 0.1, toon(C.grey5), 12, { cast: false });
  k.sphere(0.12, tx - 0.1, 3.56, tz - 0.1, glow(C.light, 2.8), { cast: false });
  const life = nightLife({
    pot: new THREE.Vector3(L + px, 1.6, BACK + pz),
    panes: [
      { x: wx, y: (win.y0 + win.y1) / 2, z: BACK - 0.41, w: ww, h: win.y1 - win.y0 },
      { x: -11.35, y: 1.95, z: BACK + 0.03, w: 1.7, h: 3.5 },
    ],
  });
  k.light({
    kind: "point",
    pos: [tx - 0.15, 3.35, tz],
    level: life.mains,
    color: "#ffd08a",
    intensity: 11,
    distance: 9,
    decay: 1.6,
    shadow: true,
  });

  // the clock at a quarter past two and the calendar, either side of the corner
  k.push(2.8, 3.2, BACK);
  P.wallClock(k);
  k.pop();
  k.spot("kitchen_clock", 2.8, 3.2, BACK + 0.3, { reach: 2.9 });
  k.add(new THREE.PlaneGeometry(0.8, 0.95), 0.12, 2.9, BACK + 0.03, flat(X.kitchenCalendar()), { cast: false });

  // --------------------------------------------------------- the strip of hall
  const hx0 = R + WALL;
  // built-in cupboard at the end: the larder
  k.box(HALL - hx0, 3.7, 1.0, (HALL + hx0) / 2, 0, BACK + 0.5, carcass);
  for (const s of [-1, 1]) {
    k.box(1.55, 3.45, 0.05, (HALL + hx0) / 2 + s * 0.82, 0.12, BACK + 1.02, enamel);
    k.box(1.2, 1.3, 0.03, (HALL + hx0) / 2 + s * 0.82, 0.35, BACK + 1.05, carcass);
    k.box(1.2, 1.4, 0.03, (HALL + hx0) / 2 + s * 0.82, 1.95, BACK + 1.05, carcass);
    k.box(0.06, 0.24, 0.07, (HALL + hx0) / 2 + s * 0.14, 1.6, BACK + 1.08, toon(C.brass2));
  }
  k.collide((HALL + hx0) / 2, BACK + 0.5, HALL - hx0, 1.1);
  // coats on their board: the trench coat, the hat, a cardigan nobody wears
  k.push(HALL, 0, -1.05, -Math.PI / 2, 0.9);
  k.box(2.6, 0.8, 0.07, 0, 2.5, 0.03, wood);
  k.box(2.7, 0.07, 0.5, 0, 3.34, 0.25, wood);
  for (const x of [-0.9, -0.1, 0.7]) k.box(0.07, 0.08, 0.2, x, 2.85, 0.14, toon(C.brass2));
  k.taper(0.8, 1.75, 0.3, [0.66, 0.2], -0.9, 1.05, 0.26, toon(C.wood6));
  k.taper(0.66, 0.2, 0.2, [0.26, 0.12], -0.9, 2.8, 0.22, toon(C.wood7));
  k.box(0.18, 1.3, 0.14, -1.28, 1.5, 0.26, toon(C.wood5));
  k.box(0.18, 1.3, 0.14, -0.5, 1.5, 0.26, toon(C.wood5));
  k.taper(0.62, 1.1, 0.24, [0.5, 0.18], 0.7, 1.65, 0.24, toon(C.blue1));
  k.cyl(0.36, 0.36, 0.04, -0.2, 3.43, 0.26, toon(C.grey0), 12);
  k.cyl(0.2, 0.24, 0.24, -0.2, 3.46, 0.26, toon(C.grey0), 10);
  k.cyl(0.25, 0.25, 0.06, -0.2, 3.47, 0.26, toon(C.red2), 10);
  k.box(2.0, 0.5, 0.62, 0, 0, 0.36, toon(C.wood5));
  for (const x of [-0.6, -0.25, 0.35]) k.box(0.24, 0.16, 0.56, x, 0.5, 0.36, toon(x < 0 ? C.wood1 : C.ink3));
  k.collide(0, 0.36, 2.4, 0.75);
  k.pop();
  // the telephone on its little table, the receiver he will put back
  k.push(R + WALL + 0.42, 0, -1.0);
  k.box(0.75, 0.07, 1.0, 0, 1.25, 0, wood);
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.42, 0.42]) k.box(0.07, 1.25, 0.07, sx, 0, sz, wood);
  k.box(0.6, 0.12, 0.8, 0, 0.45, 0, toon(C.brass2));
  k.prop("rotaryPhone", 0, 1.32, 0.1, 0.3);
  k.collide(0, 0, 0.8, 1.05);
  k.pop();
  // meter box and front door in the right wall
  k.box(0.14, 0.7, 0.6, HALL - 0.07, 2.6, 2.4, toon(C.grey4));
  k.box(0.1, 3.35, 1.7, HALL - 0.05, 0, 1.0, toon(C.grey3));
  k.box(0.1, 3.2, 1.46, HALL - 0.09, 0, 1.0, toon(C.wood5));
  k.box(0.08, 0.12, 0.3, HALL - 0.17, 1.55, 0.5, toon(C.brass2));
  k.box(0.03, 0.09, 0.09, HALL - 0.15, 2.4, 1.0, toon(C.brass3));
  // a rag rug, the mat
  k.decal(1.2, 3.4, (HALL + hx0) / 2 + 0.2, 0.012, -0.9, flat(X.ragRug()), { worldUV: [2, 2] });
  k.decal(1.1, 1.3, HALL - 0.75, 0.014, 1.0, toon(C.wood5));
  for (let i = 0; i < 4; i++) k.decal(0.9, 0.07, HALL - 0.75, 0.018, 0.6 + i * 0.26, toon(C.wood3));
  k.spot("exit", HALL - 0.7, 1.2, 1.0, { reach: 2.4 });
  // the glazed kitchen door stands open into the hall
  k.push(R + WALL + 0.05, 0, gap.b, 0.12);
  k.box(1.7, 3.2, 0.08, 0.9, 0, 0, carcass);
  k.box(1.2, 1.8, 0.1, 0.9, 1.15, 0, toon(C.grey3, { emissive: C.brass0 }));
  k.box(0.06, 1.8, 0.12, 0.9, 1.15, 0, carcass);
  k.collide(0.9, 0, 1.7, 0.1);
  k.pop();

  livingRoom(k);

  // -------------------------------------------------------------------- light
  // moonlight and the street lamp through the window, a night light in the hall
  k.light({ kind: "point", pos: [wx, 3.0, BACK + 1.2], color: "#6585ad", intensity: 12, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [-2.4, 3.6, 0.8], color: "#95b3cf", intensity: 8, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [-2.6, 3.4, -1.2], color: "#c9a878", intensity: 9, distance: 6.5, decay: 1.5 });
  k.light({ kind: "point", pos: [5.2, 3.9, -0.4], color: "#c9783f", intensity: 9, distance: 8, decay: 1.5 });

  const group = k.build();
  group.add(life.group);

  return {
    group,
    animate: life.animate,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: -0.9, z: 1.3, yaw: Math.PI } },
    cameraBounds: { minX: -3.4, maxX: -1.4, minZ: -2.4, maxZ: -1.8 },
    ambience: "office",
    fill: { sky: "#5c6a9a", ground: "#33222a", intensity: 3.8 },
    fx: [
      // the coffee, on for the third time; the cigarette beside the file
      {
        kind: "plume",
        at: [new THREE.Vector3(L + px, 2.2, BACK + pz)],
        count: 12,
        height: 1.15,
        width: 0.34,
        size: 0.2,
        pace: 0.3,
        color: C.grey6,
        opacity: 0.26,
        lean: 0,
      },
      {
        kind: "plume",
        at: [smoke],
        count: 16,
        height: 1.7,
        width: 0.2,
        size: 0.11,
        pace: 0.14,
        opacity: 0.34,
        lean: 0,
      },
      // one moth, late in the year
      {
        kind: "swarm",
        at: [new THREE.Vector3(tx - 0.1, 3.5, tz + 0.05)],
        count: 1,
        radius: 0.72,
        pace: 1.1,
        color: C.grey6,
        seed: 5,
      },
      {
        kind: "halo",
        at: [new THREE.Vector3(tx - 0.1, 3.5, tz - 0.1)],
        radius: 1.0,
        color: C.brass2,
        strength: 0.07,
        waver: 0.06,
      },
      {
        kind: "drift",
        colors: [C.brass3, C.skin0, C.grey5, C.brass2],
        box: { min: new THREE.Vector3(tx - 1.1, 1.6, tz - 1.4), max: new THREE.Vector3(tx + 0.9, 3.4, tz + 1.4) },
        count: 14,
        size: 0.03,
        fall: 0.05,
        sway: 0.2,
        opacity: 0.8,
        seed: 443,
      },
    ],
  };
}

/**
 * The room beyond, dark but for the street: the veneered wall unit every flat was
 * given, the television, the sofa bed that has not been folded up for days.
 */
function livingRoom(k: Kit) {
  const wood = flat(X.veneer());
  const edge = toon(C.wood4);
  // the balcony door and its lace, the blocks beyond
  const bx = -11.35;
  k.panel(1.7, 3.5, bx, 1.95, BACK + 0.02, new THREE.MeshBasicMaterial({ map: X.blocksNight() }));
  for (const x of [-0.9, 0, 0.9]) k.box(0.12, 3.6, 0.1, bx + x, 0.15, BACK + 0.06, toon(C.grey4));
  for (const y of [0.1, 1.2, 3.7]) k.box(1.9, 0.12, 0.1, bx, y, BACK + 0.06, toon(C.grey4));
  for (const [x, n] of [
    [-1.05, 4],
    [0.75, 5],
  ] as const)
    for (let i = 0; i < n; i++)
      k.box(0.12, 3.75, 0.07 + (i % 2) * 0.06, bx + x + i * 0.12, 0.1, BACK + 0.22, toon(i % 2 ? C.blue5 : C.blue4), {
        cast: false,
      });

  // the wall unit: cupboards below, the set and some glasses in the middle, books
  const ux = -7.65;
  const w = 4.7;
  k.box(w, 3.75, 0.1, ux, 0, BACK + 0.05, toon(C.wood1));
  k.box(w, 1.15, 0.95, ux, 0.08, BACK + 0.5, wood, { worldUV: [2, 2] });
  k.box(w + 0.06, 0.08, 1.0, ux, 1.23, BACK + 0.5, edge);
  k.box(w, 0.85, 0.7, ux, 2.95, BACK + 0.36, wood, { worldUV: [2, 2] });
  k.box(w + 0.06, 0.07, 0.76, ux, 3.8, BACK + 0.38, edge);
  for (let i = 0; i <= 3; i++) k.box(0.1, 1.7, 0.66, ux - w / 2 + 0.05 + (i * (w - 0.1)) / 3, 1.28, BACK + 0.36, edge);
  for (let i = 0; i < 5; i++) {
    const x = ux - w / 2 + 0.47 + i * 0.94;
    k.box(0.88, 0.95, 0.04, x, 0.18, BACK + 0.98, edge);
    k.box(0.88, 0.7, 0.04, x, 3.02, BACK + 0.72, edge);
    k.box(0.05, 0.16, 0.05, x + 0.34, 0.6, BACK + 1.02, toon(C.brass2));
    k.box(0.05, 0.14, 0.05, x + 0.34, 3.1, BACK + 0.76, toon(C.brass2));
  }
  // the television, a crocheted cloth on it, a green light that says it is asleep
  k.box(1.3, 1.02, 0.75, ux, 1.32, BACK + 0.55, toon(C.ink3));
  k.box(1.06, 0.78, 0.04, ux - 0.06, 1.45, BACK + 0.94, toon(C.ink4, { emissive: C.ink2 }));
  k.box(0.05, 0.05, 0.03, ux + 0.55, 1.42, BACK + 0.95, glow(C.red5, 1.8), { cast: false });
  k.box(0.7, 0.02, 0.5, ux, 2.35, BACK + 0.55, toon(C.grey5));
  k.cyl(0.1, 0.13, 0.3, ux, 2.37, BACK + 0.55, toon(C.green3), 8);
  const spines = [C.red2, C.green3, C.blue2, C.wood6, C.grey4, C.dusk0];
  for (const [i, x0] of [-9.85, -6.75].entries())
    for (let j = 0; j < (i ? 6 : 9); j++)
      k.box(0.12, 0.5 + ((j * 7) % 5) * 0.05, 0.4, x0 + j * 0.14, 1.3, BACK + 0.45, toon(spines[(j * 5 + i) % 6]!), {
        cast: false,
      });
  k.box(1.36, 0.05, 0.6, -9.2, 2.15, BACK + 0.4, edge);
  for (let j = 0; j < 5; j++) k.cyl(0.06, 0.045, 0.2, -9.6 + j * 0.2, 2.2, BACK + 0.45, toon(C.blue4), 6);
  // a framed photograph, turned a little to the wall
  k.box(0.34, 0.44, 0.05, -5.65, 1.34, BACK + 0.6, toon(C.brass1), { rot: [-0.15, -0.5, 0] });
  k.collide(ux, BACK + 0.5, w, 1.0);

  // the sofa bed along the left wall, slept in
  k.push(ROOM + 0.95, 0, 0.35, Math.PI / 2);
  k.box(4.4, 0.62, 1.75, 0, 0.12, 0, toon(C.wood5));
  k.box(4.4, 0.2, 1.7, 0, 0.72, 0.02, toon(C.grey5));
  k.box(4.4, 1.0, 0.3, 0, 0.7, -0.75, toon(C.wood5));
  k.box(1.1, 0.24, 0.75, 1.5, 0.92, 0.05, toon(C.grey6), { rot: [0.1, 0.2, 0.05] });
  k.box(2.3, 0.2, 1.5, -0.7, 0.88, 0.12, toon(C.red2), { rot: [0, 0.1, 0.02] });
  k.box(1.2, 0.26, 1.2, -1.2, 0.96, 0.3, toon(C.red1), { rot: [0.06, -0.3, 0.05] });
  k.collide(0, 0, 4.4, 1.8);
  k.pop();
  // rug, low table, a newspaper and Monday's cup
  k.decal(3.8, 3.2, -8.3, 0.012, 0.4, flat(X.ragRug()), { worldUV: [2, 2] });
  k.box(1.8, 0.1, 1.0, -8.6, 0.78, 0.2, edge);
  for (const sx of [-0.78, 0.78])
    for (const sz of [-0.38, 0.38]) k.box(0.09, 0.78, 0.09, -8.6 + sx, 0, 0.2 + sz, toon(C.wood2));
  k.decal(0.9, 0.62, -8.8, 0.885, 0.2, toon(C.grey5), { rot: [0, 0, 0.2] });
  k.decal(0.4, 0.26, -8.7, 0.89, 0.16, toon(C.grey1), { rot: [0, 0, 0.2] });
  k.cyl(0.11, 0.1, 0.22, -8.05, 0.88, 0.4, toon(C.grey6), 8);
  k.collide(-8.6, 0.2, 1.8, 1.0);
  k.push(-6.0, 0, 0.0, -Math.PI / 2 - 0.3);
  P.clientChair(k);
  // the shirt and tie he wore in court, over its back
  k.box(1.05, 0.75, 0.2, 0, 1.55, -0.44, toon(C.grey5));
  k.box(0.13, 0.7, 0.03, 0.1, 1.45, -0.32, toon(C.red3));
  k.pop();
  k.light({
    kind: "point",
    pos: [bx + 0.4, 2.6, BACK + 1.3],
    color: "#6585ad",
    intensity: 13,
    distance: 8,
    decay: 1.4,
  });
  k.light({ kind: "point", pos: [-8.6, 4.0, 0.8], color: "#5f74b0", intensity: 8, distance: 8, decay: 1.4 });
}

interface Pane {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
}

/**
 * What still moves at a quarter past two: the gas under the pot; the fridge, whose
 * motor pulls the lamp down for a moment and then hums in it; a car in the street
 * below, whose lights cross the dark room; and one of the two lit kitchens opposite,
 * which goes dark. The other, where somebody sits up with a child, stays lit.
 */
function nightLife(o: { pot: THREE.Vector3; panes: Pane[] }) {
  const group = new THREE.Group();
  const ring = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 4), glow(i % 2 ? "#95b3cf" : "#6585ad", 2.4));
    m.position.set(o.pot.x + Math.cos(a) * 0.19, o.pot.y + 0.02, o.pot.z + Math.sin(a) * 0.19);
    ring.add(m);
  }
  unlined(ring);
  // the neighbour's window is two texels of X.blocksNight(), at (25, 23) of 48 by 34
  const dark = o.panes.map((p) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry((p.w * 2) / 48, (p.h * 2) / 34),
      new THREE.MeshBasicMaterial({ color: C.ink3 }),
    );
    m.position.set(p.x + p.w * (26 / 48 - 0.5), p.y + p.h * (0.5 - 24 / 34), p.z + 0.012);
    m.visible = false;
    return unlined(m);
  });
  const car = new THREE.PointLight("#ffe2b8", 0, 5.5, 1.3);
  group.add(ring, car, ...dark);

  let here = 0;
  const animate = (t: number, dt: number) => {
    here += dt;
    // eight steps a second is as fast as a drawn flame should move
    const beat = Math.floor(t * 8);
    for (const [i, m] of ring.children.entries()) m.scale.y = 0.75 + 0.5 * Math.abs(Math.sin(beat * 2.4 + i * 1.9));
    for (const m of dark) m.visible = here > 26 && here % 260 > 26;
    // up the wall unit from the balcony door, over the ceiling that is not there, gone
    const pass = ((here + 24) % 38) / 3.6;
    car.intensity = pass < 1 ? 7 * Math.sin(Math.PI * pass) ** 0.7 : 0;
    car.position.set(-11.2 + pass * 6.2, 2.6 + pass * 1.3, -1.9);
  };
  /** The kitchen lamp, with the fridge on the same wire. */
  const mains = (t: number) => {
    const fridge = here % 41;
    const running = fridge > 9 && fridge < 24;
    const pull = running && fridge < 9.35 ? 0.8 : 1;
    return pull * (running ? 0.985 + 0.02 * Math.sin(t * 38) : 1) * (0.98 + 0.02 * flame(t));
  };
  return { group, animate, mains };
}
