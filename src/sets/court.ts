/**
 * The county court, Pécs. OWNER: lane C2.
 *
 * Variants:
 * - "2006": the trial, in the large courtroom of the extension finished in 2005
 *   (Koller és Társa): a bowed dark oak bench under one bronze coat of arms on a
 *   sheet of copper, the keeper of the minutes right in front of it, the two
 *   parties' desks splayed to left and right, a pale oak rail that steps forward
 *   round the witness, the public on green chairs. No jury box and no gavel:
 *   Hungary has neither.
 * - "2014": the same room eight years on, the public's floor cleared and the
 *   shop laid out on it (ch11). Has the `ladder_top` view.
 * - "hall" / "hall2014": the foyer outside (court-hall.ts).
 * - "kitchen": the detective's kitchen at night (court-kitchen.ts).
 *
 * Photographs and plan: docs/reference/pecs-court-office.md.
 *
 *   back wall z = -10      judges' door |  copper  |
 *                              ( the bench )
 *      prosecutor \    exhibits      clerk    / defence
 *   ---------------- rail ---[ witness ]--- rail ----
 *      public                 accused, guards            | gallery
 *      public                 public                     | over the door
 *   cut front z = 3
 */
import * as THREE from "three";
import type { FxDef, SetBuilder, SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { paperTexture, WALL_H } from "../engine/textures";
import { sky } from "./court-air";
import { buildHall } from "./court-hall";
import { buildKitchen } from "./court-kitchen";
import { flat, glassLamps, greenChair, micStand, oak, oakDoor, run, speaker } from "./court-parts";
import { extra } from "./court-people";
import { reconstruction, ladderView } from "./court-shop";
import * as X from "./court-textures";
import { shell, T } from "./shell";

const FRONT = 3;
const BACK = -10;
/** Inner face of the side walls. */
const SIDE = 10.5;
/** The oak behind the president goes on past the cut of the other walls. */
const TOWER = X.TOWER_H;
/** The step the bench stands on. */
const DAIS = 0.3;
/** The public's side of the rail. */
const RAIL = -3.4;

export const buildCourt: SetBuilder = (variant) => {
  if (variant.startsWith("hall")) return buildHall(variant);
  if (variant === "kitchen") return buildKitchen(variant);
  return buildChamber(variant === "2014");
};

function buildChamber(retrial: boolean): SetDef {
  const k = new Kit();
  const { cap, floor, frontRail } = shell(k);
  const dark = oak.dark();
  const darkLt = oak.darkLt();
  const pale = oak.pale();
  const paper = flat(paperTexture(31));
  const sheet = (x: number, y: number, z: number, turn: number) =>
    k.decal(0.36, 0.46, x, y, z, paper, { rot: [0, 0, turn] });
  const folder = (x: number, y: number, z: number, color: string, turn = 0) =>
    k.box(0.62, 0.08, 0.8, x, y, z, toon(color), { rot: [0, turn, 0] });

  // ------------------------------------------------------------------ shell
  floor(-SIDE - T, SIDE + T, BACK - T, FRONT, flat(X.oakFloor()), 4);
  const uv: [number, number] = [4, WALL_H];
  k.box(2 * (SIDE + T), WALL_H, T, 0, 0, BACK - T / 2, flat(X.chamberWall("dado")), { worldUV: uv });
  k.collide(0, BACK - T / 2, 2 * (SIDE + T), T);
  cap(-SIDE - T, SIDE + T, BACK - T, BACK);
  for (const s of [-1, 1]) {
    k.box(T, WALL_H, FRONT - BACK, s * (SIDE + T / 2), 0, (FRONT + BACK) / 2, flat(X.chamberWall("side")), {
      worldUV: uv,
    });
    k.collide(s * (SIDE + T / 2), (FRONT + BACK) / 2, T, FRONT - BACK);
    cap(Math.min(s * SIDE, s * (SIDE + T)), Math.max(s * SIDE, s * (SIDE + T)), BACK, FRONT);
  }
  frontRail(-SIDE, SIDE, FRONT);

  // the oak tower behind the president, the copper in its recess, the arms
  k.box(5.2, TOWER, 0.3, 0, 0, BACK + 0.12, flat(X.chamberWall("tower")), { worldUV: [4, TOWER] });
  k.box(5.2, 0.1, 1.0, 0, TOWER, BACK - 0.22, toon(C.ink3), { cast: false });
  k.box(5.2, TOWER - WALL_H, T, 0, WALL_H, BACK - T / 2, toon(C.wood3));
  for (const s of [-1, 1]) k.box(0.05, 4.1, 0.05, s * 0.52, 0.95, BACK + 0.28, toon(C.wood1), { cast: false });
  k.box(1.06, 0.06, 0.05, 0, 5.02, BACK + 0.28, toon(C.wood1), { cast: false });
  k.panel(0.98, 4.05, 0, 3.0, BACK + 0.285, toon("#ffffff", { map: X.copperSheet(), emissive: C.red1 }));
  k.add(
    new THREE.PlaneGeometry(13 / 16, 19 / 16),
    0,
    4.15,
    BACK + 0.36,
    new THREE.MeshToonMaterial({ map: X.bronzeArms(), alphaTest: 0.5 }),
    { cast: false },
  );
  // the judges' door, and the slot of the air duct
  k.push(-5.6, 0, BACK);
  oakDoor(k, 1.5, 2.75);
  k.pop();
  for (const x of [-8.2, 6.4]) k.box(1.7, 0.1, 0.03, x, 1.1, BACK + 0.02, toon(C.ink2), { cast: false });

  // --------------------------------------------------------------- the bench
  k.box(9.8, DAIS, 2.9, 0, 0, -8.55, toon(C.wood4));
  k.box(9.84, 0.06, 2.94, 0, DAIS - 0.05, -8.55, toon(C.wood5));
  const bow: [number, number][] = [
    [-4.7, -8.75],
    [-3.5, -7.8],
    [-1.35, -7.3],
    [1.35, -7.3],
    [3.5, -7.8],
    [4.7, -8.75],
  ];
  for (let i = 0; i < 5; i++) {
    const a = bow[i]!;
    const b = bow[i + 1]!;
    const lift = i === 2 ? 0.12 : i % 4 ? 0.05 : 0;
    run(k, a, b, { h: DAIS + 1.42 + lift, t: 0.16, mat: dark, over: 0.06, collide: true });
    run(k, a, b, { y: DAIS + 1.42 + lift, h: 0.08, t: 0.3, mat: darkLt, over: 0.1 });
    // the desk top behind the front
    run(k, a, b, { y: DAIS + 1.1, h: 0.1, t: 0.95, off: -0.52, mat: darkLt, over: -0.1 });
    run(k, a, b, { y: DAIS + 0.02, h: 0.1, t: 0.2, off: 0.02, mat: oak.darkDk(), over: 0.05 });
  }
  k.collide(0, -8.9, 9.8, 2.2);
  for (const x of [-3.75, 3.75]) greenChair(k, x, -9.1, x > 0 ? -0.35 : 0.35, 2.35, DAIS);
  for (const x of [-1.95, 1.95]) greenChair(k, x, -8.75, 0, 2.35, DAIS);
  greenChair(k, 0, -8.75, 0, 2.6, DAIS);
  const top = DAIS + 1.2;
  for (const [x, z, c, n] of [
    [-2.5, -8.0, C.wood7, 2],
    [-0.65, -7.75, C.red3, 3],
    [0.75, -7.75, C.wood6, 1],
    [2.75, -8.05, C.wood7, 4],
    [3.4, -8.3, C.grey5, 3],
  ] as const) {
    for (let i = 0; i < n; i++) folder(x, top + i * 0.09, z, i % 2 ? C.grey5 : c, 0.1 * (i - x));
    sheet(x + 0.5, top + 0.012, z - 0.05, -0.2);
  }
  // table microphones, one to a seat
  for (const [x, z] of [
    [-1.6, -7.85],
    [0.3, -7.75],
    [2.2, -7.85],
  ] as const) {
    k.box(0.16, 0.04, 0.16, x, top, z, toon(C.ink2));
    k.box(0.03, 0.44, 0.03, x, top, z - 0.1, toon(C.ink2), { rot: [-0.5, 0, 0] });
  }
  k.spot("judge", 0, 0, -8.6, { face: 0, reach: 5.4 });
  k.spot("assessor", -1.95, 0, -8.6, { face: 0, reach: 5.4 });
  k.spot("assessor2", 1.95, 0, -8.6, { face: 0, reach: 5.4 });
  if (!retrial)
    extra(k, {
      who: "caretaker",
      x: 1.95,
      z: -8.6,
      y: DAIS,
      yaw: 0,
      pose: "desk",
      head: -0.3,
      recolor: [
        [C.red3, C.blue1],
        [C.green3, C.ink4],
      ],
    });

  // --------------------------------------- the keeper of the minutes, in front
  const cx = 3.2;
  run(k, [cx - 1.25, -5.25], [cx + 1.25, -5.25], { h: 1.42, t: 0.12, mat: dark, collide: true });
  run(k, [cx - 1.25, -5.25], [cx + 1.25, -5.25], { y: 1.42, h: 0.06, t: 0.2, mat: darkLt, over: 0.06 });
  for (const s of [-1, 1]) k.box(0.12, 1.25, 0.95, cx + s * 1.19, 0, -5.72, dark, { worldUV: [2, 2] });
  k.box(2.5, 0.1, 0.95, cx, 1.18, -5.72, darkLt);
  k.collide(cx, -5.7, 2.5, 1.0);
  if (retrial) {
    k.box(0.95, 0.62, 0.06, cx + 0.5, 1.45, -5.62, toon(C.ink3), { rot: [0, Math.PI - 0.5, 0] });
    k.box(0.1, 0.2, 0.1, cx + 0.5, 1.28, -5.62, toon(C.ink2));
    k.box(0.66, 0.04, 0.24, cx - 0.35, 1.29, -5.88, toon(C.ink3));
  } else {
    k.prop("computerCRT", cx + 0.6, 1.28, -5.72, Math.PI + 0.5, { scale: 0.85 });
    k.box(0.66, 0.05, 0.26, cx - 0.4, 1.28, -5.88, toon(C.grey4));
  }
  folder(cx - 0.8, 1.28, -5.55, C.wood6, 0.2);
  greenChair(k, cx - 0.2, -6.55, 0, 1.9);
  k.spot("clerk", cx, 0, -6.4, { face: 0, reach: retrial ? 4.1 : 3.6 });
  extra(k, {
    who: "townwoman",
    x: cx - 0.2,
    z: -6.4,
    yaw: 0,
    pose: "desk",
    head: 0.2,
  });

  // ------------------------------------------------------ the exhibits' table
  const ex = -3.1;
  k.box(2.3, 0.12, 1.1, ex, 1.3, -5.45, darkLt);
  for (const sx of [-1, 1]) for (const sz of [-0.42, 0.42]) k.box(0.14, 1.3, 0.14, ex + sx * 1.0, 0, -5.45 + sz, dark);
  k.collide(ex, -5.45, 2.3, 1.1);
  const et = 1.42;
  if (retrial) {
    // the photographs of 2006 in a row, a box of files, the stopwatch
    for (let i = 0; i < 4; i++) {
      k.decal(0.44, 0.34, ex - 0.8 + i * 0.42, et + 0.01, -5.15, toon(C.grey6), { rot: [0, 0, (i - 1.5) * 0.06] });
      k.decal(0.36, 0.26, ex - 0.8 + i * 0.42, et + 0.014, -5.15, toon(i % 2 ? C.ink4 : C.blue1), {
        rot: [0, 0, (i - 1.5) * 0.06],
      });
    }
    k.box(0.75, 0.42, 0.5, ex - 0.6, et, -5.68, toon(C.wood6));
    k.box(0.79, 0.08, 0.54, ex - 0.6, et + 0.42, -5.68, toon(C.wood7));
    k.cyl(0.09, 0.09, 0.04, ex + 0.25, et, -5.6, toon(C.brass2), 8);
  } else {
    // the reading lamp in its bag, the contract, the bank's letter, the ledger
    k.box(0.95, 0.03, 0.6, ex - 0.5, et, -5.5, toon(C.grey4));
    k.cyl(0.13, 0.28, 0.26, ex - 0.75, et + 0.18, -5.5, toon(C.green4), 8, { rot: [0, 0, Math.PI / 2] });
    k.cyl(0.03, 0.03, 0.5, ex - 0.35, et + 0.02, -5.5, toon(C.brass2), 6, { rot: [0, 0, Math.PI / 2] });
    k.prop("ledger", ex + 0.6, et, -5.6, 0.2, { scale: 0.9 });
    sheet(ex + 0.35, et + 0.012, -5.15, 0.2);
    sheet(ex + 0.85, et + 0.014, -5.12, -0.12);
  }
  k.prop("evidenceMarker", ex - 0.98, et, -5.12);
  k.prop("evidenceMarker2", ex + 0.98, et, -5.12, 0.3);
  k.spot("evidence_table", ex, 1.9, -5.3, { reach: retrial ? 3.6 : 3.0 });

  // ------------------------------------------------- the two parties, splayed
  const party = (s: -1 | 1) => {
    const near: [number, number] = [s * 8.1, -4.0];
    const far: [number, number] = [s * 5.5, -6.8];
    const [a, b] = s < 0 ? [near, far] : [far, near];
    run(k, a, b, { h: 1.5, t: 0.14, mat: dark, collide: true });
    run(k, a, b, { y: 1.5, h: 0.08, t: 0.26, mat: darkLt, over: 0.08 });
    run(k, a, b, { y: 1.18, h: 0.1, t: 0.9, off: -0.5, mat: darkLt });
    run(k, a, b, { h: 0.12, t: 0.18, mat: oak.darkDk(), over: 0.02 });
    // the return toward the public
    k.push(near[0] + s * 0.42, 0, near[1] - 0.34, s * 0.82);
    k.box(1.0, 1.5, 0.14, 0, 0, 0, dark, { worldUV: [2, 2] });
    k.box(1.08, 0.08, 0.26, 0, 1.5, 0, darkLt);
    k.pop();
    const face = -s * 0.78;
    const at = (along: number, out: number): [number, number] => {
      const t = 0.5 + along;
      return [near[0] + (far[0] - near[0]) * t + s * out * 0.733, near[1] + (far[1] - near[1]) * t - out * 0.68];
    };
    for (const along of [-0.26, 0.04, 0.34]) {
      const [x, z] = at(along, 1.3);
      greenChair(k, x, z, face, 2.2);
      k.collide(x, z, 0.8, 0.8);
    }
    for (const [along, c, n] of [
      [-0.3, s < 0 ? C.red3 : C.wood7, s < 0 ? 4 : 1],
      [0.12, C.wood6, 2],
      [0.34, C.grey5, s < 0 ? 3 : 1],
    ] as const) {
      const [x, z] = at(along, 0.5);
      for (let i = 0; i < n; i++) folder(x, 1.28 + i * 0.09, z, i % 2 ? C.wood7 : c, face + i * 0.13);
    }
    const [mx, mz] = at(0.0, 0.45);
    k.box(0.16, 0.04, 0.16, mx, 1.28, mz, toon(C.ink2));
    k.box(0.03, 0.4, 0.03, mx, 1.3, mz, toon(C.ink2), { rot: [-0.3, 0, -s * 0.3] });
    const [gx, gz] = at(-0.12, 0.62);
    k.cyl(0.08, 0.07, 0.24, gx, 1.28, gz, toon(C.blue4), 8);
    const [bx, bz] = at(-0.44, 1.75);
    k.prop("briefcase", bx, 0, bz, face + 0.4, { scale: 0.85 });
    const [px, pz] = at(0.04, 1.2);
    return { x: px, z: pz, face };
  };
  const pros = party(-1);
  const def = party(1);
  k.spot("prosecutor", pros.x, 0, pros.z, { face: pros.face, reach: retrial ? 4.8 : 4.0 });
  k.spot("defense", def.x, 0, def.z, { face: def.face, reach: retrial ? 4.8 : 4.0 });

  // ----------------------------------------- the rail and the witness' place
  const beam = (a: [number, number], b: [number, number]) => {
    run(k, a, b, { y: 0.98, h: 0.24, t: 0.32, mat: pale, over: 0.02, collide: true });
    run(k, a, b, { y: 1.2, h: 0.03, t: 0.33, mat: toon(C.wood7), over: 0.02 });
  };
  const post = (x: number, z: number, w = 0.34) => k.box(w, 1.0, 0.3, x, 0, z, pale, { worldUV: [2, 2] });
  const bay = { x: 1.2, z: RAIL - 1.15 };
  beam([-8.0, RAIL], [-bay.x, RAIL]);
  beam([bay.x, RAIL], [8.0, RAIL]);
  beam([-bay.x, RAIL], [-bay.x, bay.z]);
  beam([bay.x, RAIL], [bay.x, bay.z]);
  beam([-bay.x, bay.z], [bay.x, bay.z]);
  for (const s of [-1, 1]) {
    for (const x of [bay.x, 4.6, 7.85]) post(s * x, RAIL);
    post(s * bay.x, bay.z, 0.3);
    for (const z of [-3.75, -4.1]) k.box(0.1, 1.0, 0.1, s * bay.x, 0, z, pale);
  }
  for (let i = 1; i < 7; i++) k.box(0.13, 1.0, 0.1, -bay.x + (i * 2 * bay.x) / 7, 0, bay.z, pale);
  k.spot("witness", 0, 0, -3.85, { face: Math.PI, reach: 2.6 });
  micStand(k, 0.75, bay.z - 0.35, -2.7);
  micStand(k, -4.3, RAIL - 0.5, 2.3);
  // its cable across the floor
  for (const [x, z, w, a] of [
    [1.3, -5.15, 1.2, 0.25],
    [-3.4, -4.25, 2.2, -0.2],
    [-1.4, -4.6, 1.9, 0.15],
  ])
    k.decal(w, 0.05, x, 0.014, z, toon(C.ink2), { rot: [0, 0, a] });
  speaker(k, 8.9, -9.2, -0.35);
  k.prop("coatStand", -9.6, 0, -9.1, 0.4, { collide: true });
  k.prop("coatStand", -8.6, 0, -9.35, 1.1, { collide: true });

  // --------------------------------------------- the accused, between guards
  // right behind the rail, facing the president: he can stand up and hold on to it
  const seat = retrial ? { x: 8.35, z: -2.2, yaw: -2.3 } : { x: 3.35, z: -2.3, yaw: -2.75 };
  const beside = retrial ? [] : [2.1, 4.6];
  greenChair(k, seat.x, seat.z, seat.yaw);
  k.collide(seat.x, seat.z, 0.95, 0.9);
  for (const x of beside) {
    greenChair(k, x, seat.z, Math.PI);
    k.collide(x, seat.z, 0.95, 0.9);
  }
  if (!retrial) extra(k, { who: "guard", x: 2.1, z: seat.z, yaw: Math.PI, pose: "sit", head: -0.35 });
  k.spot("accused", seat.x, 0, seat.z, { face: seat.yaw, reach: 3.0 });
  k.spot("guard", retrial ? 9.75 : 4.45, 0, retrial ? -2.3 : -1.5, { face: retrial ? -1.9 : -2.5, reach: 3.4 });

  // ------------------------------------------------------ the door to the foyer
  const dz = 1.0;
  k.push(SIDE, 0, dz, -Math.PI / 2);
  oakDoor(k, 2.0, 3.3);
  k.pop();
  // one leaf stands open into the room, light from the foyer behind it
  k.push(SIDE - 0.08, 0, dz - 1.0, -Math.PI / 2 - 1.1);
  k.box(1.0, 3.25, 0.09, -0.5, 0, 0, pale, { worldUV: [2, 2] });
  k.box(0.22, 0.06, 0.18, -0.82, 1.5, 0, toon(C.grey4));
  k.pop();
  k.panel(0.95, 3.2, SIDE - 0.13, 1.6, dz - 0.5, glow(C.skin1, 0.9), { rot: [0, -Math.PI / 2, 0] });
  k.light({ kind: "point", pos: [SIDE - 0.9, 2.4, dz - 0.3], color: "#ffe0a0", intensity: 5, distance: 5, decay: 1.6 });
  // the lit sign over it: a man running, an arrow, no word
  k.box(0.5, 0.42, 0.08, SIDE - 0.4, 3.55, dz + 0.1, toon(C.green2));
  k.panel(0.44, 0.36, SIDE - 0.4, 3.76, dz + 0.15, glow(C.green5, 1.3));
  k.panel(0.2, 0.06, SIDE - 0.36, 3.76, dz + 0.16, glow(C.light, 1.4));
  k.spot("door", 9.3, 0, dz + 0.2, { face: -Math.PI / 2 - 0.3, reach: 2.8 });
  k.spot("exit", 9.6, 1.4, dz + 0.4, { reach: 2.4 });

  // --------------------------------------------------------------- the public
  const sit = (
    who: Parameters<typeof extra>[1]["who"],
    x: number,
    z: number,
    yaw: number,
    head = 0,
    recolor?: [string, string][],
  ) => extra(k, { who, x, z, yaw, pose: "sit", recolor, head });
  if (!retrial) {
    const rows: [number, number[]][] = [
      [-1.4, [-8.7, -7.45, -6.2, -4.95, -3.7, -2.45]],
      [0.3, [-8.7, -7.45, -6.2, -4.95, -3.7, -2.45, 2.45, 3.7, 4.95, 6.2, 7.45]],
      [1.95, [-8.6, -7.35, -6.1, -4.85, -3.6, -2.35, 2.35, 3.6, 4.85, 6.1, 7.35]],
    ];
    for (const [z, xs] of rows)
      xs.forEach((x, i) => {
        greenChair(k, x, z, Math.PI + ((i * 37) % 7) * 0.03 - 0.09);
        k.collide(x, z, 1.1, 0.95);
      });
    sit("neighbor", -4.95, -1.45, Math.PI, -0.3);
    sit("oldman", -7.45, -1.45, Math.PI, 0.2);
    sit("pensioner", 6.2, 0.25, Math.PI, 0.35);
    sit("caretaker", -7.45, 0.25, Math.PI, -0.2);
    sit("cleaner", -3.7, 0.25, Math.PI, 0.15);
    sit("townman", 2.45, 0.25, Math.PI);
    sit("neighbor", 4.95, 0.25, Math.PI, 0.3, [
      [C.blue1, C.wood3],
      [C.blue2, C.wood4],
    ]);
    sit("juror", -6.1, 1.9, Math.PI, -0.1, [
      [C.green3, C.red2],
      [C.green2, C.red1],
    ]);
    sit("youth", -2.35, 1.9, Math.PI, 0.25);
    sit("pensioner", 3.6, 1.9, Math.PI, -0.3, [[C.red3, C.blue2]]);
  } else {
    // the floor is the shop's: the public has two files of chairs by the wall
    for (const [i, z] of [-2.35, -1.15, 0.05, 1.25].entries()) {
      greenChair(k, -9.9, z, Math.PI / 2 + 0.05);
      greenChair(k, -8.75, z + 0.1, Math.PI / 2 - 0.04 * i);
    }
    k.collide(-9.35, -0.5, 2.2, 4.8);
    sit("neighbor", -8.7, -2.25, Math.PI / 2, 0.2, [[C.blue1, C.ink4]]);
    sit("pensioner", -8.7, 0.15, Math.PI / 2, 0.3);
    sit("caretaker", -9.85, -1.15, Math.PI / 2, -0.1);
  }
  if (retrial) {
    k.spot("gallery", -9.85, 0, 0.05, { face: Math.PI / 2, reach: 3.9 });
    k.spot("gallery2", -9.85, 0, 1.25, { face: Math.PI / 2, reach: 3.9 });
  } else {
    k.spot("gallery", -2.45, 0, -1.4, { face: Math.PI, reach: 2.8 });
    k.spot("gallery2", 2.45, 0, 0.3, { face: Math.PI, reach: 2.8 });
  }

  // -------------------------------------------- the gallery over the right wall
  {
    const y = 3.5;
    const from = -8.2;
    const mid = (from + FRONT) / 2;
    const len = FRONT - from;
    const back = 12.9;
    k.box(0.62, 0.09, len, SIDE + 0.3, WALL_H, mid, pale, { worldUV: [2, 2] });
    k.box(back - SIDE - T, y, len, (SIDE + T + back) / 2, 0, mid, toon(C.ink2), { cast: false });
    k.box(back - SIDE - T, 0.06, len, (SIDE + T + back) / 2, y, mid, flat(X.oakFloor()), { worldUV: [4, 4] });
    k.box(0.4, 2.7, len, back + 0.2, y, mid, toon(C.grey4));
    k.box(back + 0.4 - SIDE - T, 2.7, 0.3, (SIDE + T + back + 0.4) / 2, y, from - 0.15, toon(C.grey4));
    k.box(0.4, 0.08, len, back + 0.2, y + 2.7, mid, toon(C.ink1), { cast: false });
    // the tall slits in its outer wall, the last of the day in them
    for (const z of [-6.3, -5.3, -1.6, -0.6, 1.6])
      k.panel(0.34, 2.1, back - 0.012, y + 1.5, z, glow(C.blue4, 0.9), { rot: [0, -Math.PI / 2, 0] });
    const people = retrial
      ? ([
          ["townwoman", -4.6],
          ["youth", -2.1],
          ["oldman", 0.4],
        ] as const)
      : ([
          ["townwoman", -7.0],
          ["townman", -5.8],
          ["youth", -3.4],
          ["florist", -2.2],
          ["cabbie", 0.2],
          ["townwoman", 1.4],
        ] as const);
    for (let z = -7.0; z < 2.6; z += 1.2) greenChair(k, 12.15, z, -Math.PI / 2, 2.05, y);
    for (const [i, [who, z]] of people.entries())
      extra(k, {
        who,
        x: 12.1,
        z,
        y,
        yaw: -Math.PI / 2,
        head: (i % 3) * 0.2 - 0.2,
        recolor: who === "townwoman" && i ? [[C.red3, C.blue1]] : undefined,
      });
  }

  const markers = retrial ? reconstruction(k) : undefined;

  // -------------------------------------------------------------------- light
  // the glass cylinders over the well, hung at every height in front of the white
  const lamps: [number, number, number][] = [];
  for (const s of [-1, 1])
    for (const [i, x] of [3.4, 4.3, 5.0, 6.2, 7.1, 7.9, 9.0].entries())
      lamps.push([s * x, 3.35 + ((i * 5) % 7) * 0.13, -9.25 - ((i * 3) % 4) * 0.14]);
  glassLamps(k, lamps);
  // Pools and shade: the bench, the two desks and the clerk each have their own
  // lamp, the witness has the sky, and the corners get what is left over.
  for (const x of [-6, 6])
    k.light({ kind: "point", pos: [x, 3.7, -8.8], color: "#ffe2b8", intensity: 5, distance: 5.5, decay: 1.6 });
  k.light({ kind: "point", pos: [0, 4.4, -7.3], color: "#ffd59a", intensity: 12, distance: 6.5, decay: 1.6 });
  for (const s of [-1, 1])
    k.light({ kind: "point", pos: [s * 6.7, 3.5, -4.9], color: "#ffd59a", intensity: 7.5, distance: 5, decay: 1.6 });
  k.light({ kind: "point", pos: [3.2, 3.2, -5.2], color: "#f2d5a8", intensity: 4, distance: 3.6, decay: 1.6 });
  // a lamp over the front rows that lets the shaft's edge stay sharp
  k.light({
    kind: "point",
    pos: [retrial ? 0.6 : 2.6, 5.0, retrial ? 0.4 : -1.4],
    color: "#e8d2ae",
    intensity: retrial ? 11 : 9,
    distance: 8.5,
    decay: 1.6,
    shadow: true,
  });
  // dusk over the back rows and under the gallery
  for (const [x, z] of [
    [-6.6, 0.6],
    [6.4, 1.2],
  ])
    k.light({ kind: "point", pos: [x!, 4.4, z!], color: "#7f98d0", intensity: 7, distance: 7.5, decay: 1.4 });
  k.light({ kind: "point", pos: [11.8, 6.6, -2.4], color: "#95b3cf", intensity: 6, distance: 7, decay: 1.4 });
  if (retrial) {
    k.light({ kind: "point", pos: [-5.0, 4.2, 1.6], color: "#ffd59a", intensity: 6, distance: 6, decay: 1.6 });
    k.light({ kind: "point", pos: [8.0, 3.6, -2.8], color: "#e8d2ae", intensity: 5, distance: 4.5, decay: 1.6 });
  }

  // The one skylight that is still bright: it stands on the witness's place, and
  // in 2014 it reaches on over the chalk to the ladder's foot.
  const aim = new THREE.Vector3(0, 0, retrial ? -2.3 : -3.9);
  const hole = { w: 2.5, d: retrial ? 5.0 : 3.0 };
  // from the left, so that the beam crosses the exhibits and nobody's face
  const dir = new THREE.Vector3(0.42, -0.78, 0.46).normalize();
  /** How far the sky is open, and how much of the beam that shows. */
  let open = 0.8;
  let seen = 0;
  k.lights.push({
    kind: "spot",
    level: () => open,
    pos: aim.clone().addScaledVector(dir, -30),
    target: aim,
    color: retrial ? "#f6f3e6" : "#dfe8f0",
    intensity: retrial ? 6 : 6.5,
    distance: 0,
    decay: 0,
    angle: 0.17,
    shadow: true,
  });
  // the roof round it: four slabs that only exist in the shadow map
  const at = aim.clone().addScaledVector(dir, 9 / dir.y);
  const slab = (x: number, z: number, w: number, d: number) => ({
    pos: new THREE.Vector3(x, 9, z),
    size: new THREE.Vector3(w, 0.3, d),
  });
  const occluders: SetDef["occluders"] = [
    slab(at.x - hole.w / 2 - 5, at.z, 10, 22),
    slab(at.x + hole.w / 2 + 5, at.z, 10, 22),
    slab(at.x, at.z - hole.d / 2 - 5, hole.w, 10),
    slab(at.x, at.z + hole.d / 2 + 5, hole.w, 10),
  ];

  // The beam itself, and three parcels of dust stacked along it, for it leans.
  const above = (h: number) => aim.clone().addScaledVector(dir, h / dir.y);
  const high = above(4.4);
  const corner = (x: number, z: number) =>
    new THREE.Vector3(high.x + (x * hole.w) / 2, high.y, high.z + (z * hole.d) / 2);
  const fx: FxDef[] = [
    {
      kind: "shaft",
      level: () => seen,
      from: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
      along: dir.clone().multiplyScalar(4.35 / -dir.y),
      color: retrial ? C.blue5 : C.skin1,
      strength: retrial ? 0.02 : 0.03,
    },
  ];
  for (const i of [0, 1, 2]) {
    const m = above(0.7 + i * 1.3);
    fx.push({
      kind: "drift",
      level: () => seen,
      colors: [C.grey6, C.skin1, C.blue5, C.grey5],
      box: {
        min: new THREE.Vector3(m.x - hole.w / 2, 0.1 + i * 1.3, m.z - hole.d / 2),
        max: new THREE.Vector3(m.x + hole.w / 2, 1.4 + i * 1.3, m.z + hole.d / 2),
      },
      count: retrial ? 16 : 11,
      size: 0.03,
      fall: 0.07,
      sway: 0.22,
      boost: 1.1,
      seed: 400 + i,
    });
  }
  // Clouds pass over the skylight. It opens for whoever takes the witness's place,
  // stays up while anybody speaks, and stands still for the view from the ladder.
  const least = retrial ? 0.68 : 0.5;
  const animate = (t: number, dt: number) => {
    const him = rig.target;
    const heard = Math.hypot(him.x, him.z + 3.85) < 1.3;
    const cloud = least + (1 - least) * sky(t);
    const want = rig.view || heard ? 1 : rig.cast.length ? Math.max(0.85, cloud) : cloud;
    open = rig.view ? 1 : THREE.MathUtils.damp(open, want, 0.7, dt);
    // thin air at half light: the beam goes sooner than the patch on the floor
    seen = rig.view ? 0 : THREE.MathUtils.smoothstep(open, 0.4, 1);
  };

  const group = k.build();
  if (markers) group.add(...Object.values(markers));

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: {
      default: { x: retrial ? -1.0 : 0, z: retrial ? 2.2 : 0.6, yaw: Math.PI },
      witness_in: { x: 0, z: -3.75, yaw: Math.PI },
    },
    cameraBounds: { minX: -2.6, maxX: 2.6, minZ: -7.1, maxZ: -3.6 },
    ambience: "court",
    fill: { sky: "#69719e", ground: "#33242c", intensity: 2.8 },
    heightAt: (x, z) => (Math.abs(x) <= 4.9 && z <= -7.4 ? DAIS : 0),
    views: retrial ? { ladder_top: ladderView() } : undefined,
    markers,
    occluders,
    fx,
    animate,
  };
}
