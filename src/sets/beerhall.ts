/**
 * ch09 — a beer hall on the eastern edge of Uránváros, on the ground floor of a
 * block. Invented and unnamed. Laid out after photographs of small Hungarian
 * pubs (docs/reference/pecs.md, "Reference pass"): one low room, a boarded
 * counter with everything pinned up behind it, boarded stalls down the right,
 * a ledge to stand at on the left, orange globes hung low.
 *
 *   back wall   fridge | bottles, clock, cups | price list | window | television
 *   till | counter, stools        kegs        table under the window
 *   ledge                                     [ boards ]
 *   along the          table                  the regular's stall
 *   wall        table                         [ boards ]
 *   door                      stand-up table  table football
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { neonFlicker } from "../engine/rig";
import { rng } from "../engine/textures";
import * as T from "./beerhall-textures";
import * as P from "./props";
import { shell, T as THICK } from "./shell";
import { plateTexture, signPlate } from "./signs";

const WHITE = "#ffffff";
/** Inner faces of the walls. */
const SIDE = 7;
const BACK = -6.8;
/** A shop unit under a block of flats: lower than the old houses in town. */
const LOW = 4.1;
const TOP = 1.9;

const FRIDGE = 4;

export const buildBeerhall: SetBuilder = () => {
  const k = new Kit();
  const { floor, wall, cap, frontRail } = shell(k);
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  /** Unlit: a view or a screen gives its own light. */
  const picture = (map: THREE.Texture, boost = 1) =>
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color(WHITE).multiplyScalar(boost), toneMapped: false });
  const walls = flat(T.hallWallTexture());
  const boards = flat(T.boardTexture());
  const dark = toon(C.wood1);
  const mid = toon(C.wood3);
  const pale = toon(C.wood5);
  const brass = toon(C.brass2);
  const steel = toon(C.grey4);
  /** The fridge's own glass, whose tube is on its way out. */
  const cold = new THREE.MeshBasicMaterial({ color: C.blue4, toneMapped: false });

  // ----------------------------------------------------------------------
  // Shell
  // ----------------------------------------------------------------------
  const WIN = { a: 2.6, b: 5.8, y0: 1.85, y1: 3.6 };
  floor(-SIDE, SIDE, BACK, 3, flat(T.floorTexture()), 2);
  wall(-SIDE - THICK, WIN.a, BACK - THICK, BACK, walls, 0, LOW);
  wall(WIN.b, SIDE + THICK, BACK - THICK, BACK, walls, 0, LOW);
  wall(WIN.a, WIN.b, BACK - THICK, BACK, walls, 0, WIN.y0);
  wall(WIN.a, WIN.b, BACK - THICK, BACK, walls, WIN.y1, LOW, false);
  cap(-SIDE - THICK, SIDE + THICK, BACK - THICK, BACK, LOW);
  for (const x of [-SIDE - THICK, SIDE]) {
    wall(x, x + THICK, BACK, 3, walls, 0, LOW);
    cap(x, x + THICK, BACK, 3, LOW);
  }
  frontRail(-SIDE, SIDE, 3);

  /** A printed notice on its own tipped plate; y is its bottom edge. */
  const notice = (lines: string[], fg: string, bg: string, edge: string, x: number, y: number, z: number) => {
    k.push(x, y, z);
    signPlate(k, plateTexture(lines, fg, bg, edge));
    k.pop();
  };

  // ----------------------------------------------------------------------
  // The window onto the estate
  // ----------------------------------------------------------------------
  {
    const w = WIN.b - WIN.a;
    const h = WIN.y1 - WIN.y0;
    const cx = (WIN.a + WIN.b) / 2;
    k.panel(w, h + 1.2, cx, WIN.y0 + h / 2, BACK - 0.45, picture(T.estateTexture(w, h + 1.2), 0.85), { cast: false });
    for (const x of [WIN.a, cx, WIN.b]) k.box(0.12, h, 0.2, x, WIN.y0, BACK - 0.05, dark);
    k.box(w + 0.3, 0.14, 0.45, cx, WIN.y0 - 0.12, BACK + 0.1, pale);
    k.box(w + 0.5, 0.08, 0.12, cx, WIN.y1 + 0.05, BACK + 0.12, brass);
    // nylon net over the lower half, a curtain at either end
    for (let x = WIN.a + 0.1; x < WIN.b; x += 0.25)
      k.box(0.06, 0.5, 0.03, x, WIN.y0, BACK + 0.02, toon(C.grey5), { cast: false });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = cx + s * (w / 2 + 0.1 - i * 0.16);
        k.box(0.17, h + 0.3 - (i % 2) * 0.08, 0.08, x, WIN.y0 - 0.2, BACK + 0.12 + (i % 2) * 0.06, toon(C.green2));
      }
    }
    for (const x of [3.2, 4.8]) {
      k.push(x, WIN.y0 + 0.02, BACK + 0.16);
      k.cyl(0.15, 0.11, 0.22, 0, 0, 0, toon(C.red3), 8);
      for (let i = 0; i < 4; i++) k.sphere(0.1, (i - 1.5) * 0.1, 0.28 + (i % 2) * 0.12, 0, toon(C.green4));
      k.pop();
    }
    k.push(cx, 0, BACK + 0.25);
    P.radiator(k, 2.6);
    k.pop();
    // the club's scarf over the curtain rail
    k.panel(2.5, 0.375, cx, 3.86, BACK + 0.1, flat(T.scarfTexture(2.5)), { rot: [-0.3, 0, 0] });
  }

  // ----------------------------------------------------------------------
  // The counter: boarded, dark top, everything within the keeper's reach
  // ----------------------------------------------------------------------
  {
    const z = -4.6;
    k.box(5.9, TOP - 0.12, 0.95, -4.05, 0, z, boards, { worldUV: [2, 2] });
    k.box(6.0, 0.12, 1.15, -4.0, TOP - 0.12, z, toon(C.wood2));
    k.box(6.02, 0.06, 0.05, -4.0, TOP - 0.1, z + 0.58, toon(C.green3), { cast: false });
    k.box(5.92, 0.2, 0.98, -4.05, 0, z, dark);
    k.collide(-4.05, z, 5.95, 1.15);
    // the brass rail for your feet
    k.box(5.6, 0.07, 0.07, -4.05, 0.32, z + 0.72, brass);
    for (const x of [-6.6, -4.9, -3.2, -1.5]) k.box(0.07, 0.34, 0.22, x, 0, z + 0.62, brass);

    // the till: yellowed plastic, keys, a lit display that keeps the right time
    k.push(-6.45, TOP, z - 0.05);
    k.box(0.85, 0.24, 0.75, 0, 0, 0, toon(C.skin0));
    k.box(0.8, 0.3, 0.3, 0, 0.24, -0.22, toon(C.wood7));
    k.box(0.62, 0.16, 0.03, 0, 0.32, -0.06, toon(C.ink1), { cast: false });
    for (const x of [-0.2, -0.08, 0.08, 0.2])
      k.box(0.07, 0.1, 0.02, x, 0.35, -0.04, glow(C.neonTeal, 1.1), { cast: false });
    for (let i = 0; i < 12; i++)
      k.box(
        0.1,
        0.04,
        0.08,
        -0.24 + (i % 4) * 0.14,
        0.24,
        0.05 + Math.floor(i / 4) * 0.12,
        toon(i % 4 === 3 ? C.red4 : C.grey5),
      );
    k.box(0.2, 0.2, 0.02, 0.24, 0.5, -0.2, toon(C.grey6), { rot: [-0.4, 0, 0] });
    k.pop();

    // taps on a steel bridge, the drip tray under them
    k.box(1.3, 0.04, 0.42, -4.35, TOP, z + 0.12, steel);
    for (const x of [-4.8, -3.9]) k.cyl(0.07, 0.08, 0.5, x, TOP, z - 0.12, steel, 8);
    k.box(1.15, 0.16, 0.16, -4.35, TOP + 0.5, z - 0.12, steel);
    for (let i = 0; i < 3; i++) {
      const x = -4.72 + i * 0.37;
      k.box(0.05, 0.12, 0.16, x, TOP + 0.42, z + 0.03, brass);
      k.box(0.14, 0.34, 0.1, x, TOP + 0.64, z - 0.12, toon([C.red4, C.green4, C.brass3][i]!), { rot: [-0.15, 0, 0] });
    }
    // mugs, soda siphons with blue heads, salt sticks, a jar of peppers
    for (const x of [-3.4, -3.1, -5.3, -5.6]) k.prop("beerMug", x, TOP, z + ((x * 7) % 0.3), x * 3);
    for (const x of [-2.75, -2.45]) {
      k.cyl(0.11, 0.12, 0.36, x, TOP, z - 0.25, toon(C.blue4), 8);
      k.cyl(0.05, 0.1, 0.12, x, TOP + 0.36, z - 0.25, toon(C.blue4), 8);
      k.box(0.1, 0.16, 0.22, x, TOP + 0.48, z - 0.2, toon(C.blue2));
    }
    k.cyl(0.18, 0.18, 0.38, -2.05, TOP, z - 0.25, toon(C.green4), 10);
    k.cyl(0.19, 0.19, 0.05, -2.05, TOP + 0.38, z - 0.25, toon(C.red4), 10);
    // the keeper's own coffee, just poured
    k.cyl(0.15, 0.13, 0.03, -3.75, TOP, z + 0.2, toon(C.grey5), 9);
    k.cyl(0.09, 0.07, 0.15, -3.75, TOP + 0.03, z + 0.2, toon(C.grey6), 8);
    // a rubber beer towel along the edge
    k.box(1.5, 0.02, 0.28, -2.75, TOP, z + 0.38, toon(C.green2), { cast: false });

    // the tab book at the end of the counter, half under the cloth
    k.push(-1.55, TOP, z + 0.12, 0.15);
    k.box(0.85, 0.1, 0.6, 0, 0, 0, toon(C.blue1));
    k.box(0.78, 0.03, 0.52, 0, 0.1, 0, toon(C.grey6));
    k.box(0.02, 0.035, 0.52, 0, 0.1, 0, toon(C.grey3));
    for (let i = 0; i < 5; i++) {
      k.box(0.28, 0.005, 0.015, -0.22, 0.135, -0.19 + i * 0.09, toon(C.blue2), { cast: false });
      k.box(0.24, 0.005, 0.015, 0.2, 0.135, -0.19 + i * 0.09, toon(C.blue2), { cast: false });
    }
    k.box(0.5, 0.04, 0.04, 0.1, 0.14, 0.15, toon(C.red4), { rot: [0, -0.5, 0] });
    k.pop();

    for (const [x, t] of [
      [-5.0, 0.2],
      [-4.2, -0.4],
    ] as const)
      k.prop("barStool", x, 0, -3.35, t, { collide: true });
  }

  // ----------------------------------------------------------------------
  // The wall behind it
  // ----------------------------------------------------------------------
  {
    const z = BACK + 0.24;
    const r = rng(12);
    // the refrigerator, humming, the only cold light in the room
    k.box(1.15, 2.5, 0.8, -6.35, 0, BACK + 0.45, toon(C.grey5));
    k.panel(0.9, 1.9, -6.35, 1.4, BACK + 0.86, cold);
    for (let i = 0; i < 4; i++) {
      k.box(0.9, 0.04, 0.02, -6.35, 0.55 + i * 0.46, BACK + 0.87, toon(C.grey3), { cast: false });
      for (let j = 0; j < 5; j++)
        k.box(
          0.11,
          0.3,
          0.02,
          -6.71 + j * 0.18,
          0.59 + i * 0.46,
          BACK + 0.88,
          toon([C.green3, C.brass1, C.red4][(i + (j >> 1)) % 3]!),
          {
            cast: false,
          },
        );
    }
    k.collide(-6.35, BACK + 0.45, 1.15, 0.8);
    k.prop("crate", -6.35, 2.5, BACK + 0.45, 0.1, { scale: 0.7 });

    // boards with bottles; glasses upside down below, cups along the top
    k.box(4.4, 2.0, 0.08, -3.5, 1.55, BACK + 0.04, boards, { worldUV: [2, 2] });
    for (const x of [-5.7, -1.3]) k.box(0.1, 2.15, 0.45, x, 1.45, z, dark);
    for (const y of [1.55, 2.25, 3.4]) k.box(4.5, 0.08, 0.46, -3.5, y, z, mid);
    for (let x = -5.5; x < -1.4; x += 0.29 + r() * 0.08) {
      if (x > -4.4 && x < -2.65) continue;
      k.push(x, 2.33, z + 0.04);
      P.bottle(k, [C.brass1, C.green3, C.green2, C.red3, C.blue3, C.grey5][Math.floor(r() * 6)]);
      k.pop();
    }
    for (let x = -5.5; x < -1.45; x += 0.21)
      k.cyl(0.07, 0.08, 0.24, x, 1.63, z + 0.1, toon(r() < 0.7 ? C.blue4 : C.grey5), 6);
    // cups from the works league
    for (const [x, h, c] of [
      [-5.45, 0.5, C.brass3],
      [-5.05, 0.36, C.brass2],
      [-4.72, 0.44, C.grey5],
      [-2.35, 0.4, C.brass3],
      [-2.0, 0.56, C.brass3],
      [-1.6, 0.34, C.brass2],
    ] as const) {
      k.box(0.2, 0.1, 0.2, x, 3.48, z, toon(C.wood0));
      k.cyl(0.03, 0.05, h * 0.4, x, 3.58, z, toon(c), 6);
      k.cyl(0.15, 0.06, h * 0.6, x, 3.58 + h * 0.4, z, toon(c), 8);
      for (const s of [-1, 1]) k.box(0.03, h * 0.3, 0.04, x + s * 0.17, 3.58 + h * 0.55, z, toon(c), { cast: false });
    }
    // the clock, ten minutes fast
    k.panel(1.5, 1.5, -3.5, 3.05, BACK + 0.62, flat(T.barClockTexture(), true), { rot: [-0.45, 0, 0] });
    // paper money and postcards pinned along the shelf edge
    for (let i = 0; i < 9; i++) {
      const c = [C.wood7, C.red4, C.blue4, C.grey5, C.green5, C.skin0][i % 6]!;
      k.box(0.26, 0.17, 0.02, -5.4 + i * 0.47, 2.06 + (i % 2) * 0.04, z + 0.24, toon(c), {
        rot: [-0.2, 0, (i % 3) * 0.1 - 0.1],
        cast: false,
      });
    }
  }

  // ----------------------------------------------------------------------
  // Price list, credit, smoking, television; kegs and crates below them
  // ----------------------------------------------------------------------
  {
    notice(["HITEL", "NINCS!"], C.ink1, C.wood6, C.wood0, -1.95, 0.5, -4.08);
    notice(["KORSÓ 320", "POHÁR 230", "FELES 290"], C.grey6, C.ink3, C.wood4, -0.1, 1.8, BACK + 0.03);
    k.panel(1.125, 1.375, 1.85, 2.75, BACK + 0.3, flat(T.noSmokingTexture()), { rot: [-0.5, 0, 0] });
    // television on a bracket in the corner, the match without its sound
    k.box(0.1, 0.1, 0.7, 6.45, 2.75, BACK + 0.4, toon(C.ink3));
    k.box(1.55, 1.15, 0.7, 6.25, 2.8, BACK + 0.65, toon(C.ink4), { rot: [0.18, -0.25, 0] });
    k.panel(1.3, 0.9, 6.15, 3.36, BACK + 1.02, picture(T.footballTexture(), 0.9), {
      rot: [0.18, -0.25, 0],
      cast: false,
    });
    // they also close the way behind the counter
    for (const [x, z] of [
      [-0.5, -6.3],
      [-0.65, -5.6],
    ]) {
      k.cyl(0.32, 0.32, 0.9, x!, 0, z!, steel, 12);
      for (const y of [0.25, 0.6]) k.cyl(0.34, 0.34, 0.05, x!, y, z!, toon(C.grey5), 12);
      k.cyl(0.08, 0.08, 0.08, x!, 0.9, z!, toon(C.ink3), 8);
    }
    for (const [x, y, z, c] of [
      [1.7, 0, -6.2, C.green3],
      [0.6, 0, -6.2, C.green3],
      [0.55, 0.62, -6.18, C.red3],
    ] as const) {
      k.box(1.0, 0.56, 0.8, x, y, z, toon(c));
      k.box(0.6, 0.1, 0.02, x, y + 0.34, z + 0.405, toon(C.ink2), { cast: false });
    }
    k.collide(-0.62, -5.85, 0.95, 1.5);
    k.collide(1.1, -6.2, 2.2, 0.85);
  }

  // ----------------------------------------------------------------------
  // Stalls: chest-high boards with a rail along the top
  // ----------------------------------------------------------------------
  const stall = (z: number, x0: number, h: number) => {
    const w = SIDE - x0;
    const cx = (SIDE + x0) / 2;
    k.box(w, h, 0.14, cx, 0, z, boards, { worldUV: [2, 2] });
    k.box(w + 0.1, 0.1, 0.3, cx - 0.05, h, z, pale);
    k.box(0.2, h + 0.18, 0.24, x0, 0, z, mid);
    k.sphere(0.13, x0, h + 0.28, z, pale);
    k.collide(cx, z, w + 0.1, 0.3);
  };
  stall(-3.3, 3.9, 1.75);
  stall(0.75, 3.9, 1.45);
  // the seasons of the works team, framed, along the lower rail
  for (const [i, x] of [4.6, 5.5, 6.4].entries()) {
    k.box(0.8, 0.56, 0.05, x, 0.62, 0.86, toon(C.wood1));
    k.panel(0.7, 0.46, x, 0.9, 0.89, flat(T.teamTexture(i)));
  }

  // ----------------------------------------------------------------------
  // Tables
  // ----------------------------------------------------------------------
  const table = (
    x: number,
    z: number,
    w: number,
    d: number,
    tone: "green" | "red" | "blue" | null,
    mugs: [number, number][],
    turn = 0,
  ) => {
    k.push(x, 0, z, turn);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) k.box(0.1, 1.16, 0.1, sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12), dark);
    k.box(w, 0.1, d, 0, 1.16, 0, tone ? mid : pale);
    if (tone) {
      k.decal(w + 0.08, d + 0.08, 0, 1.275, 0, flat(T.oilclothTexture(w, d, tone)));
      // it hangs down a hand's breadth in front
      k.panel(w + 0.08, 0.26, 0, 1.15, d / 2 + 0.045, flat(T.oilclothTexture(w, 0.25, tone)));
    }
    k.collide(0, 0, w, d);
    for (const [dx, dz] of mugs) k.prop("beerMug", dx, 1.28, dz, x + dx * 4);
    // beer mats standing in their holder
    k.box(0.3, 0.05, 0.2, w * 0.28, 1.28, -d * 0.2, toon(C.grey6));
    k.cyl(0.15, 0.15, 0.1, w * 0.28, 1.36, -d * 0.2, toon(C.green4), 10, { rot: [Math.PI / 2, 0, 0] });
    k.pop();
  };
  const chair = (x: number, z: number, yaw: number) =>
    k.prop("woodChair", x, 0, z, yaw, { scale: 0.92, collide: true });

  // his old table, under the window, its back to the room
  table(4.7, -4.9, 2, 1.125, "green", [[-0.5, 0.15]]);
  chair(3.1, -4.9, Math.PI / 2);
  chair(6.3, -4.8, -Math.PI / 2 + 0.2);
  // the regular's stall
  table(5.3, -0.7, 2.125, 1.125, "red", [
    [0.15, -0.2],
    [-0.6, 0.2],
  ]);
  chair(5.2, -2.1, 0);
  // two in the middle
  table(0.9, -1.9, 1.5, 1.125, "green", [[0.3, 0.2]], 0.08);
  chair(-0.35, -1.9, Math.PI / 2 - 0.15);
  chair(2.15, -1.75, -Math.PI / 2 + 0.3);
  table(-2.2, 0.55, 1.5, 1.125, "blue", [], -0.06);
  chair(-3.45, 0.5, Math.PI / 2);
  chair(-2.1, -0.75, 0.1);
  chair(-0.95, 0.75, -Math.PI / 2 - 0.35);
  // the newspaper somebody left
  k.box(0.7, 0.04, 0.5, -2.4, 1.28, 0.6, toon(C.grey5), { rot: [0, 0.4, 0] });
  for (let i = 0; i < 4; i++)
    k.box(0.5, 0.005, 0.03, -2.4, 1.322, 0.43 + i * 0.11, toon(C.grey2), { rot: [0, 0.4, 0], cast: false });
  // a tall one to stand at
  k.cyl(0.55, 0.55, 0.08, 1.7, 1.7, 1.6, pale, 14);
  k.cyl(0.08, 0.08, 1.7, 1.7, 0, 1.6, steel, 8);
  k.cyl(0.4, 0.44, 0.07, 1.7, 0, 1.6, toon(C.ink3), 10);
  k.prop("beerMug", 1.55, 1.78, 1.5, 0.4);
  k.cyl(0.2, 0.16, 0.06, 1.95, 1.78, 1.7, toon(C.grey5), 8);
  k.collide(1.7, 1.6, 0.95, 0.95);

  k.prop("barStool", 2.75, 0, 1.75, 0.6, { collide: true });

  // table football, where the slot machine stood until they were banned
  k.push(5.2, 0, 2.05);
  {
    const w = 2.75;
    const d = 1.25;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) k.box(0.16, 0.9, 0.16, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1), dark);
    k.box(w, 0.42, d, 0, 0.8, 0, toon(C.blue1));
    k.decal(w - 0.25, d - 0.25, 0, 1.225, 0, flat(T.pitchTexture(w - 0.25, d - 0.25)));
    for (const s of [-1, 1]) {
      k.box(w, 0.2, 0.1, 0, 1.2, s * (d / 2 - 0.05), pale);
      k.box(0.1, 0.2, d, s * (w / 2 - 0.05), 1.2, 0, pale);
    }
    for (let i = 0; i < 8; i++) {
      const x = -1.05 + i * 0.3;
      const mine = [0, 1, 3, 5].includes(i);
      k.box(0.04, 0.04, d + 0.7, x, 1.42, mine ? 0.12 : -0.12, steel);
      k.box(0.09, 0.09, 0.22, x, 1.4, mine ? d / 2 + 0.5 : -d / 2 - 0.5, toon(C.ink2));
      const men = [1, 2, 3, 4, 4, 3, 2, 1][i]!;
      for (let m = 0; m < men; m++)
        k.box(0.1, 0.24, 0.1, x, 1.25, ((m + 0.5) / men - 0.5) * (d - 0.35), toon(mine ? C.red4 : C.grey6), {
          cast: false,
        });
    }
    k.collide(0, 0, w, d + 0.5);
  }
  k.pop();

  // ----------------------------------------------------------------------
  // Left wall: the ledge one stands at, the door, coats
  // ----------------------------------------------------------------------
  k.box(0.6, 0.1, 2.7, -SIDE + 0.3, 1.7, -1.75, pale);
  for (const z of [-2.9, -0.6]) k.box(0.45, 0.4, 0.08, -SIDE + 0.23, 1.32, z, mid);
  for (const [z, t] of [
    [-2.6, 0.3],
    [-1.3, 1.4],
  ])
    k.prop("beerMug", -SIDE + 0.33, 1.8, z!, t);
  k.cyl(0.16, 0.13, 0.05, -SIDE + 0.3, 1.8, -1.9, toon(C.grey5), 8);
  k.collide(-SIDE + 0.3, -1.75, 0.6, 2.7);
  {
    // the street door stands in the left wall, its frosted pane still light
    const z = 1.15;
    const x = -SIDE + 0.03;
    k.box(0.16, 3.3, 2.0, x, 0, z, dark);
    k.box(0.14, 3.1, 1.64, x + 0.05, 0.03, z, toon(C.wood4));
    k.box(0.04, 1.5, 1.2, x + 0.12, 1.4, z, glow(C.dusk1, 0.9), { cast: false });
    for (const d of [-0.62, 0, 0.62]) k.box(0.05, 1.6, 0.08, x + 0.14, 1.35, z + d, toon(C.wood3));
    k.box(0.05, 0.5, 1.4, x + 0.12, 0.2, z, steel);
    k.sphere(0.09, x + 0.2, 1.3, z - 0.68, brass);
    k.decal(1.1, 1.8, -SIDE + 0.75, 0.02, z, toon(C.ink3));
    k.decal(0.85, 1.5, -SIDE + 0.75, 0.03, z, toon(C.red2));
  }
  // coats on a board of hooks past the door
  k.box(0.08, 0.22, 1.1, -SIDE + 0.05, 2.65, 2.45, mid);
  for (const [z, len, c] of [
    [2.05, 1.7, C.ink4],
    [2.42, 1.3, C.green2],
    [2.8, 1.55, C.wood4],
  ] as const) {
    k.box(0.14, 0.05, 0.05, -SIDE + 0.13, 2.7, z, brass);
    k.box(0.26, len, 0.32, -SIDE + 0.2, 2.66 - len, z, toon(c));
    k.box(0.2, 0.16, 0.2, -SIDE + 0.2, 2.6, z, toon(c));
  }
  k.collide(-SIDE + 0.2, 2.45, 0.45, 1.1);
  k.push(-4.1, 0, 2.55, 0, 0.9);
  P.pottedPlant(k, 5);
  k.pop();
  k.push(-0.5, 0, 2.55);
  P.umbrellaStand(k);
  k.pop();
  // beer mats that missed the table
  for (const [x, z] of [
    [-3.7, -2.4],
    [2.9, 0.4],
    [-0.2, -3.3],
  ])
    k.decal(0.3, 0.3, x!, 0.015, z!, toon(C.grey5), { rot: [0, 0, x!] });

  // ----------------------------------------------------------------------
  // Orange plastic globes on long flexes
  // ----------------------------------------------------------------------
  const globes: [number, number, number][] = [
    [-2.2, 3.15, 0.55],
    [0.9, 3.15, -1.9],
    [5.9, 3.0, -1.1],
    [4.2, 3.05, -4.9],
  ];
  for (const [x, y, z] of globes) {
    k.box(0.04, LOW + 0.5 - y, 0.04, x, y, z, toon(C.ink2), { cast: false });
    k.cyl(0.1, 0.16, 0.14, x, y + 0.3, z, toon(C.grey5), 8, { cast: false });
    k.sphere(0.4, x, y, z, glow(C.red5, 1.25), { squash: [1, 0.82, 1], cast: false });
    k.cyl(0.2, 0.2, 0.03, x, y - 0.34, z, glow(C.light, 2), 10, { cast: false });
  }
  // a strip light under the bottle shelf
  k.box(3.6, 0.05, 0.08, -3.5, 3.33, BACK + 0.42, glow(C.light, 1.6), { cast: false });

  // ----------------------------------------------------------------------
  // Spots, spawns, light
  // ----------------------------------------------------------------------
  k.spot("barkeep", -2.95, 0, -5.5, { reach: 3.2 });
  k.spot("counter", -5.3, 2.4, -3.9, { reach: 2.6 });
  k.spot("till", -6.4, 2.6, -4.1, { reach: 2.8 });
  k.spot("clock", -4.0, 4.4, -5.3, { reach: 3 });
  k.spot("tabbook", -1.5, 2.4, -3.9, { reach: 2.6 });
  k.spot("table", 4.7, 2.0, -4.7, { reach: 3 });
  k.spot("window", 3.9, 3.0, -5.9, { reach: 3.8 });
  k.spot("regular", 5.2, 0, -2.05, { face: 0, reach: 2.8 });
  k.spot("exit", -6.3, 1.6, 1.15, { reach: 2.2 });

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // low evening sun through the estate window
  k.lights.push({
    kind: "spot",
    pos: v(12.1, 8.6, -18.9),
    target: v(0.6, 0, -1.6),
    color: "#ffa860",
    intensity: 15,
    distance: 0,
    decay: 0,
    angle: 0.3,
    shadow: true,
  });
  for (const [i, [x, y, z]] of globes.entries()) {
    k.lights.push({
      kind: "point",
      pos: v(x, y - 0.5, z),
      color: "#ffb878",
      intensity: 9,
      distance: 6.5,
      decay: 1.5,
      shadow: i === 1,
      flicker: i === 0 ? "bulb" : undefined,
    });
  }
  const point = (x: number, y: number, z: number, color: string, intensity: number, distance: number) =>
    k.lights.push({ kind: "point", pos: v(x, y, z), color, intensity, distance, decay: 1.5 });
  point(-3.9, 3.3, -3.1, "#ffd8a0", 9, 6);
  point(-3.5, 2.9, -6.1, "#ffd9a0", 2, 3.5);
  k.lights.push({
    kind: "point",
    pos: v(-6.2, 1.7, -5.4),
    color: "#9fc4ea",
    intensity: 3,
    distance: 3,
    decay: 1.5,
    flicker: "neon",
    seed: FRIDGE,
  });
  point(-5.6, 2.6, 1.4, "#c08fb0", 6, 5);
  point(4.6, 3.2, 3.2, "#a8b4e0", 6, 5.5);
  point(-1.6, 3.4, 3.4, "#9aa4d8", 6, 6);
  k.lights.push({
    kind: "point",
    pos: v(5.9, 3.0, -5.3),
    color: "#8fc7a0",
    intensity: 2.5,
    distance: 4,
    decay: 1.6,
    flicker: "neon",
    seed: 7,
  });

  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: -5.5, z: 1.15, yaw: Math.PI * 0.75 } },
    cameraBounds: { minX: -0.8, maxX: 0.8, minZ: -3.5, maxZ: -2.7 },
    ambience: "beerhall",
    fill: { sky: "#55609a", ground: "#32222e", intensity: 3.2 },
    // without a ceiling the sun would come over the wall as well as through the glass
    occluders: [{ pos: v(0, LOW + 5.1, BACK - THICK / 2), size: v(18, 10, THICK) }],
    fx: [
      // the evening sun through the estate window, and what hangs in it
      {
        kind: "shaft",
        from: [
          v(WIN.a + 0.1, WIN.y0 + 0.1, BACK),
          v(WIN.b - 0.1, WIN.y0 + 0.1, BACK),
          v(WIN.b - 0.1, WIN.y1 - 0.1, BACK),
          v(WIN.a + 0.1, WIN.y1 - 0.1, BACK),
        ],
        along: v(-11.5, -8.6, 17.3).multiplyScalar(0.27),
        color: C.wood7,
        strength: 0.05,
      },
      {
        kind: "drift",
        colors: [C.skin1, C.brass3],
        box: { min: v(1, 0.6, -6), max: v(5.6, 3.4, -2.6) },
        count: 30,
        size: 0.03,
        fall: 0.035,
        sway: 0.35,
        opacity: 0.75,
      },
      {
        kind: "plume",
        at: [v(-3.75, TOP + 0.2, -4.4)],
        count: 12,
        height: 0.9,
        width: 0.2,
        size: 0.2,
        pace: 0.2,
        color: C.grey6,
        boost: 1.1,
        opacity: 0.8,
      },
      // light turning on the glasses, the bottles, the foam
      {
        kind: "glints",
        box: { min: v(-5.6, 2.62, BACK + 0.4), max: v(-1.4, 2.62, BACK + 0.45) },
        count: 9,
        pace: 0.5,
        seed: 3,
      },
      {
        kind: "glints",
        box: { min: v(-5.7, TOP + 0.42, -4.7), max: v(-3, TOP + 0.42, -4.4) },
        count: 5,
        pace: 0.45,
        seed: 6,
      },
      { kind: "glints", box: { min: v(4.9, 1.72, -0.9), max: v(5.7, 1.72, -0.5) }, count: 4, pace: 0.5, seed: 9 },
    ],
    animate: (t) => cold.color.set(C.blue4).multiplyScalar(0.9 * neonFlicker(t, FRIDGE)),
  };
};
