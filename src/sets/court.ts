/**
 * The county court, Pécs. OWNER: lane C2.
 *
 * Variants:
 * - "2006": the trial chamber. A dais with the tanács (one judge, two ülnök),
 *   prosecutor left, defence and the accused right, the witness in the middle,
 *   the public behind a rail. No jury box and no gavel: Hungary has neither.
 * - "2014": the same chamber eight years on, with the shop's shelves, ladder and
 *   two doors rebuilt on the floor (ch11). Has the `ladder_top` view.
 * - "hall" / "hall2014": the corridor outside (court-hall.ts).
 * - "kitchen": the detective's kitchen at night (court-kitchen.ts).
 *
 * Chamber: x [-11, 11], z [-10, 3].
 */
import * as THREE from "three";
import type { SetBuilder, SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { paperTexture } from "../engine/textures";
import { buildHall } from "./court-hall";
import { buildKitchen } from "./court-kitchen";
import { extra } from "./court-people";
import * as X from "./court-textures";
import * as P from "./props";
import { plateTexture, signPlate } from "./signs";
import { shell, T } from "./shell";

const FRONT = 3;
const DAIS = 0.6;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

export const buildCourt: SetBuilder = (variant) => {
  if (variant.startsWith("hall")) return buildHall(variant);
  if (variant === "kitchen") return buildKitchen(variant);
  return buildChamber(variant === "2014");
};

function buildChamber(retrial: boolean): SetDef {
  const k = new Kit();
  const { wall, cap, backWall, floor, frontRail } = shell(k);
  const plaster = tex(X.courtWall());
  const oak = toon(C.wood3);
  const oakDk = toon(C.wood2);
  const oakLt = toon(C.wood4);
  const paper = tex(paperTexture(31));
  const sheet = (x: number, y: number, z: number, turn: number) =>
    k.decal(0.36, 0.46, x, y, z, paper, { rot: [0, 0, turn] });
  const folder = (x: number, y: number, z: number, color: string, turn = 0) =>
    k.box(0.62, 0.08, 0.8, x, y, z, toon(color), { rot: [0, turn, 0] });
  /** A heavy table: top, skirt and a panelled modesty board toward `front`. */
  const desk = (x: number, z: number, w: number, d: number) => {
    k.box(w + 0.15, 0.12, d + 0.15, x, 1.36, z, oakLt);
    k.box(w, 0.18, d, x, 1.18, z, oakDk);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) k.box(0.16, 1.2, 0.16, x + sx * (w / 2 - 0.1), 0, z + sz * (d / 2 - 0.1), oakDk);
    k.collide(x, z, w + 0.15, d + 0.15);
  };

  floor(-11 - T, 11 + T, -10 - T, FRONT, tex(X.parquet()), 2);
  const win = { y0: 1.5, y1: 4.2 };
  backWall(-11 - T, -4, -10, plaster, { a: -7.6, b: -5.4, ...win });
  backWall(-4, 4, -10, plaster);
  backWall(4, 11 + T, -10, plaster, { a: 5.4, b: 7.6, ...win });
  for (const x of [-11 - T, 11]) {
    wall(x, x + T, -10, FRONT, plaster);
    cap(x, x + T, -10, FRONT);
  }
  frontRail(-11, 11, FRONT);

  // tall windows with grey November (or retrial) light behind them
  for (const [cx, seed] of [
    [-6.5, 2],
    [6.5, 3],
  ]) {
    k.box(2.4, 0.16, 0.4, cx, 1.36, -9.9, oakLt);
    for (const x of [cx - 1.1, cx, cx + 1.1]) k.box(0.12, 2.75, 0.12, x, 1.45, -10.02, oakDk);
    for (const y of [2.55, 3.35, 4.15]) k.box(2.3, 0.1, 0.1, cx, y, -10.04, oakDk);
    // heavy curtains drawn to the sides
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        k.box(0.16, 3.0, 0.14 + (i % 2) * 0.08, cx + s * (1.2 + i * 0.16), 1.3, -9.86, toon(i % 2 ? C.red1 : C.red0));
    k.box(3.3, 0.22, 0.24, cx, 4.3, -9.86, toon(C.brass1));
    k.panel(2.3, 3.1, cx, 2.75, -10.28, X.daylight(X.mecsekDay(seed)));
  }

  // the arms of the Republic and two flags
  k.push(0, 2.6, -9.97);
  P.framed(k, X.coatOfArms(), 1.625, 2.0);
  k.pop();
  for (const x of [-3.3, 3.3]) {
    k.cyl(0.05, 0.05, 4.2, x, DAIS, -9.55, toon(C.wood5), 6);
    k.sphere(0.1, x, DAIS + 4.25, -9.55, toon(C.brass2));
    const stripes = [C.red3, C.grey5, C.green3];
    stripes.forEach((c, i) => {
      k.box(0.34, 2.1, 0.12, x + (i - 1) * 0.3 + Math.sign(-x) * 0.5, DAIS + 2.0 - i * 0.04, -9.55, toon(c), {
        rot: [0, 0, (i - 1) * 0.02],
      });
    });
    k.box(1.1, 0.07, 0.07, x + Math.sign(-x) * 0.45, DAIS + 4.08, -9.55, toon(C.wood5));
  }
  // former presidents of the court, and a clock over the door
  for (const [x, seed] of [
    [-2.1, 1],
    [2.1, 2],
    [9.4, 3],
  ]) {
    k.push(x, 2.75, -9.97);
    P.framed(k, X.portrait(seed), 1.125, 1.375);
    k.pop();
  }

  // ------------------------------------------------------------ the dais
  k.box(10, DAIS, 2.7, 0, 0, -8.65, oakDk);
  k.box(10.1, 0.07, 2.8, 0, DAIS, -8.62, toon(C.red1));
  k.box(10.1, 0.12, 0.1, 0, DAIS - 0.06, -7.24, toon(C.brass1));
  k.collide(0, -8.65, 10, 2.7);
  // the bench itself
  k.box(8.4, 1.25, 0.24, 0, DAIS + 0.06, -7.62, oak);
  for (let i = 0; i < 6; i++) {
    k.box(1.1, 0.85, 0.05, -3.4 + i * 1.36, DAIS + 0.28, -7.48, oakLt);
    k.box(0.9, 0.65, 0.04, -3.4 + i * 1.36, DAIS + 0.38, -7.45, oakDk);
  }
  k.box(8.8, 0.14, 1.0, 0, DAIS + 1.31, -7.9, oakLt);
  for (const x of [-4.3, 4.3]) k.box(0.3, 1.55, 0.9, x, DAIS, -7.9, oakDk);
  // three high-backed chairs; the middle one is the president's
  for (const [x, h] of [
    [-2.6, 2.5],
    [0, 2.95],
    [2.6, 2.5],
  ]) {
    k.box(1.3, h, 0.2, x, DAIS, -9.35, oakDk);
    k.box(0.95, h - 1.35, 0.06, x, DAIS + 1.1, -9.22, toon(C.red2));
    k.box(1.45, 0.16, 0.26, x, DAIS + h, -9.35, oakLt);
    k.sphere(0.13, x, DAIS + h + 0.24, -9.35, toon(C.brass2));
  }
  const top = DAIS + 1.45;
  for (const x of [-1.35, 1.35]) {
    k.push(x, top, -7.85);
    const bulb = P.bankerLamp(k);
    k.light({
      kind: "point",
      pos: [bulb.x, bulb.y, bulb.z],
      color: "#ffd59a",
      intensity: 4.5,
      distance: 6,
      decay: 1.6,
    });
    k.pop();
  }
  for (const [x, c] of [
    [-3.3, C.wood7],
    [0.1, C.red3],
    [2.9, C.wood6],
  ] as const) {
    folder(x, top, -7.75, c, x * 0.07);
    sheet(x + 0.55, top + 0.012, -7.8, -0.2);
  }
  // the Criminal Code, thumbed
  k.box(0.5, 0.22, 0.36, 3.75, top, -7.9, toon(C.blue1));
  k.spot("judge", 0, 0, -8.6, { face: 0 });
  k.spot("assessor", -2.6, 0, -8.6, { face: 0 });
  k.spot("assessor2", 2.6, 0, -8.6, { face: 0 });
  extra(k, {
    who: "caretaker",
    x: 2.6,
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

  // --------------------------------------------------- clerk and evidence
  desk(6.9, -7.9, 2.4, 1.1);
  if (retrial) {
    k.box(0.9, 0.6, 0.07, 7.2, 1.72, -7.9, toon(C.ink2), { rot: [0, -0.4, 0] });
    k.panel(0.8, 0.5, 7.22, 2.02, -7.85, toon(C.ink4, { emissive: C.blue2 }), { rot: [0, -0.4, 0] });
    k.box(0.1, 0.24, 0.1, 7.2, 1.48, -7.9, toon(C.grey1));
    k.box(0.7, 0.05, 0.28, 6.5, 1.48, -7.6, toon(C.grey3));
  } else {
    k.prop("computerCRT", 7.3, 1.48, -7.95, -0.4);
  }
  k.prop("typewriter", 6.4, 1.48, -7.85, 0.1, { scale: 0.8 });
  folder(6.0, 1.48, -7.8, C.wood6, 0.2);
  k.prop("woodChair", 6.9, 0, -9.1);
  k.spot("clerk", 6.9, 0, -8.95, { face: 0, reach: 3.2 });
  if (!retrial) extra(k, { who: "pensioner", x: 6.9, z: -8.9, yaw: 0, pose: "desk" });

  desk(-4.4, -6.1, 2.2, 1.1);
  k.box(0.8, 0.05, 0.7, -4.9, 1.48, -6.1, toon(C.grey4));
  k.box(0.42, 0.26, 0.3, -4.95, 1.53, -6.15, toon(C.blue1));
  k.box(0.3, 0.06, 0.22, -4.3, 1.48, -5.85, toon(C.grey6), { rot: [0, 0.3, 0] });
  k.box(0.5, 0.34, 0.4, -3.7, 1.48, -6.2, toon(C.wood6));
  k.prop("evidenceMarker", -4.35, 1.48, -6.3);
  k.prop("evidenceMarker2", -3.35, 1.48, -5.85, 0.4);
  sheet(-3.8, 1.492, -5.8, 0.4);
  k.spot("evidence_table", -4.4, 1.9, -6.1, { reach: 2.8 });

  k.push(-9.3, 0, -9.92);
  P.door(k);
  k.pop();
  k.push(-9.3, 3.95, -9.95);
  P.wallClock(k);
  k.pop();
  k.spot("door", -9.3, 0, -9.0, { face: 0, reach: 2.8 });

  // --------------------------------------------------- prosecution and defence
  const bar = (side: -1 | 1) => {
    const x = side * 7.0;
    desk(x, -5.0, 1.5, 3.0);
    k.box(0.12, 1.25, 2.8, x - side * 0.66, 0.05, -5.0, oak);
    for (let i = 0; i < 3; i++) k.box(0.05, 0.85, 0.66, x - side * 0.74, 0.28, -5.9 + i * 0.9, oakLt);
    k.prop("woodChair", x + side * 1.2, 0, -5.0, -side * (Math.PI / 2));
    folder(x, 1.48, -5.8, side < 0 ? C.red3 : C.wood7, 1.5);
    folder(x, 1.56, -5.78, C.wood6, 1.62);
    sheet(x + 0.1, 1.492, -4.8, 1.4);
    k.cyl(0.09, 0.08, 0.26, x, 1.48, -3.9, toon(C.blue4), 8);
    k.prop("briefcase", x + side * 0.4, 0, -3.4, side * 1.3, { scale: 0.8 });
  };
  bar(-1);
  bar(1);
  k.spot("prosecutor", -8.15, 0, -5.0, { face: Math.PI / 2, reach: 3.2 });
  k.spot("defense", 8.15, 0, -5.0, { face: -Math.PI / 2, reach: 3.2 });

  // the accused's bench, with the guard's place beside it
  k.box(1.0, 0.14, 2.3, 8.5, 0.82, -1.9, oak);
  for (const z of [-2.9, -0.9]) k.box(0.9, 0.82, 0.14, 8.5, 0, z, oakDk);
  k.box(0.14, 1.3, 2.3, 9.02, 0.96, -1.9, oak);
  k.box(0.2, 0.1, 2.4, 9.02, 2.26, -1.9, oakLt);
  k.collide(8.6, -1.9, 1.1, 2.3);
  k.spot("accused", 8.4, 0, -1.9, { face: -Math.PI / 2, reach: 3.0 });
  k.spot("guard", 9.9, 0, -3.0, { face: -Math.PI / 2, reach: 3.4 });

  // --------------------------------------------------- the witness' place
  const wx = retrial ? -4.4 : 0;
  const wz = retrial ? -2.6 : -4.0;
  k.prop("witnessStand", wx, 0, wz, Math.PI);
  k.collide(wx, wz - 0.65, 1.7, 0.25);
  sheet(wx + 0.2, 0.012, wz - 1.2, 0.3);
  k.spot("witness", wx, 0, wz, { face: Math.PI, reach: 2.8 });
  k.light({
    kind: "point",
    pos: [wx + 0.4, 4.4, wz + 0.8],
    color: "#e8d2ae",
    intensity: 9,
    distance: 9,
    decay: 1.5,
    shadow: true,
  });

  // --------------------------------------------------- the rail
  const rail = (x0: number, x1: number) => {
    const n = Math.floor((x1 - x0) / 0.45);
    for (let i = 0; i <= n; i++) k.box(0.1, 1.0, 0.1, x0 + (i * (x1 - x0)) / n, 0, 1 - 2.5, oakDk);
    k.box(x1 - x0 + 0.2, 0.12, 0.22, (x0 + x1) / 2, 1.0, -1.5, oakLt);
    for (const x of [x0, x1]) {
      k.box(0.22, 1.25, 0.22, x, 0, -1.5, oak);
      k.sphere(0.11, x, 1.33, -1.5, toon(C.brass2));
    }
    k.collide((x0 + x1) / 2, -1.5, x1 - x0 + 0.2, 0.22);
  };
  if (!retrial) {
    rail(-10.9, -1.9);
    rail(1.9, 6.6);
    k.decal(2.6, 8.8, 0, 0.012, -0.9, toon(C.red1));
    k.decal(2.3, 8.8, 0, 0.014, -0.9, toon(C.red2));
  }

  // --------------------------------------------------- the public
  const pew = (x: number, z: number) => k.prop("courtBench", x, 0, z, Math.PI, { collide: true });
  const rows = retrial ? [2.0] : [0.2, 2.0];
  for (const z of rows)
    for (const x of [-8.6, -4.6, 4.6, 8.6]) {
      if (retrial && x === 4.6) continue;
      pew(x, z);
    }
  const sit = (who: Parameters<typeof extra>[1]["who"], x: number, z: number, recolor?: [string, string][], head = 0) =>
    extra(k, { who, x, z: z - 0.05, yaw: Math.PI, pose: "sit", recolor, head });
  if (retrial) {
    sit("pensioner", -5.7, 2.0, undefined, 0.3);
    sit("caretaker", -9.3, 2.0);
    sit("neighbor", 9.2, 2.0, [[C.blue1, C.ink4]], -0.2);
  } else {
    sit("neighbor", -5.6, 0.2, undefined, -0.3);
    sit("pensioner", -3.9, 0.2);
    sit("caretaker", -7.9, 0.2, undefined, 0.35);
    sit("cleaner", 4.1, 0.2, undefined, -0.15);
    sit("neighbor", 5.6, 0.2, [
      [C.blue1, C.wood3],
      [C.blue2, C.wood4],
    ]);
    sit("juror", -4.6, 2.0, [
      [C.green3, C.red2],
      [C.green2, C.red1],
    ]);
    sit("cleaner", -8.9, 2.0, [[C.blue2, C.ink4]], 0.25);
    sit("pensioner", 3.6, 2.0, [[C.red3, C.blue2]], -0.3);
    sit("caretaker", 8.1, 2.0, [[C.red3, C.green2]]);
  }
  k.spot("gallery", -3.05, 0, retrial ? 2.0 : 0.2, { face: Math.PI, reach: 2.8 });
  k.spot("gallery2", 3.05, 0, retrial ? 2.0 : 0.2, { face: Math.PI, reach: 2.8 });

  // --------------------------------------------------- the way out
  k.decal(2.2, 1.1, 0, 0.018, 2.4, toon(C.ink3));
  for (const x of [-1.5, 1.5]) {
    k.box(0.16, 1.4, 0.16, x, 0, 2.7, oakDk);
    k.sphere(0.11, x, 1.46, 2.7, toon(C.brass2));
  }
  k.spot("exit", 0, 1.4, 2.3, { reach: 2.4 });

  // radiators, sconces and coats along the side walls
  for (const side of [-1, 1]) {
    for (const z of [-7.4, -2.6]) {
      k.push(side * 10.96, 3.2, z, -side * (Math.PI / 2));
      const at = P.sconce(k);
      k.light({ kind: "point", pos: [at.x, at.y, at.z], color: "#ffc27a", intensity: 4, distance: 6, decay: 1.6 });
      k.pop();
    }
    k.push(side * 10.7, 0, -5.0, -side * (Math.PI / 2));
    P.radiator(k, 2.6);
    k.pop();
  }
  k.prop("coatStand", -10.3, 0, 1.4, 0, { collide: true });
  k.push(10.3, 0, 1.6);
  P.pottedPlant(k, 7);
  k.pop();

  const markers = retrial ? reconstruction(k) : undefined;
  if (retrial) {
    k.light({ kind: "point", pos: [2.4, 3.8, -0.6], color: "#ffd59a", intensity: 7, distance: 8, decay: 1.5 });
    k.light({ kind: "point", pos: [5.4, 4.0, 1.2], color: "#e8d2ae", intensity: 6, distance: 8, decay: 1.4 });
  }

  // --------------------------------------------------- daylight
  const winC = new THREE.Vector3(6.5, 2.85, -10);
  const dir = new THREE.Vector3(-0.45, -Math.sin(0.5), Math.cos(0.5)).normalize();
  k.lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: "#c9dbe6",
    intensity: 3.2,
    distance: 0,
    decay: 0,
    angle: 0.13,
    shadow: true,
  });
  for (const x of [-6.5, 6.5])
    k.light({ kind: "point", pos: [x, 3.6, -8.4], color: "#95b3cf", intensity: 9, distance: 9, decay: 1.4 });
  k.light({ kind: "point", pos: [0, 5.0, -6.0], color: "#f2d5a8", intensity: 8, distance: 10, decay: 1.4 });
  // the two parties' tables, and the middle of the floor
  for (const x of [-6.2, 6.2])
    k.light({ kind: "point", pos: [x, 3.4, -4.2], color: "#ffd59a", intensity: 6, distance: 6, decay: 1.4 });
  k.light({ kind: "point", pos: [-5.5, 4.4, 0.6], color: "#95b3cf", intensity: 6, distance: 9, decay: 1.4 });
  k.light({ kind: "point", pos: [5.5, 4.4, 0.6], color: "#c9b48f", intensity: 6, distance: 9, decay: 1.4 });

  const group = k.build();
  if (markers) group.add(...Object.values(markers));
  // The play camera looks in through the fourth wall, so it is only there while
  // somebody looks out from the ladder; without it the view ends in the void.
  const fourth = retrial ? fourthWall() : undefined;
  if (fourth) group.add(fourth);

  return {
    group,
    animate: fourth ? () => (fourth.visible = rig.view !== null) : undefined,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: {
      default: { x: retrial ? 0.6 : 0, z: retrial ? 1.6 : 0.6, yaw: Math.PI },
      witness_in: { x: wx, z: wz + 0.05, yaw: Math.PI },
    },
    cameraBounds: { minX: -3.4, maxX: 3.4, minZ: -6.8, maxZ: -3.6 },
    ambience: "court",
    fill: { sky: "#8089ab", ground: "#3d2a2a", intensity: 3.8 },
    heightAt: (x, z) => (Math.abs(x) <= 5 && z <= -7.3 ? DAIS : 0),
    views: retrial
      ? {
          ladder_top: {
            pos: new THREE.Vector3(0.4, 5.4, -3.7),
            target: new THREE.Vector3(2.7, 1.2, 0.3),
            fov: 58,
          },
        }
      : undefined,
    markers,
    occluders: [{ pos: new THREE.Vector3(6.5, 10, -10.35), size: new THREE.Vector3(14, 10.8, 0.7) }],
    dust: [{ min: new THREE.Vector3(1.5, 0.5, -8), max: new THREE.Vector3(6.5, 3.8, -3), count: 30, color: C.blue3 }],
  };
}

/** The courtroom's entrance wall, behind the rebuilt street door. */
function fourthWall() {
  const k = new Kit();
  const { wall, cap } = shell(k);
  wall(-11 - T, 11 + T, FRONT, FRONT + T, tex(X.courtWall()));
  cap(-11 - T, 11 + T, FRONT, FRONT + T);
  const oakDk = toon(C.wood2);
  const oakLt = toon(C.wood4);
  // the double doors of the chamber, with their plate
  for (const s of [-1, 1]) {
    k.box(1.25, 3.5, 0.14, 7.4 + s * 0.66, 0, FRONT - 0.07, oakDk);
    for (const [y, h] of [
      [0.35, 1.15],
      [1.8, 1.45],
    ])
      k.box(0.85, h, 0.06, 7.4 + s * 0.66, y, FRONT - 0.17, oakLt);
    k.sphere(0.09, 7.4 + s * 0.16, 1.6, FRONT - 0.24, toon(C.brass2));
  }
  k.box(3.0, 0.24, 0.26, 7.4, 3.5, FRONT - 0.13, oakLt);
  for (const [x, seed] of [
    [-7.0, 5],
    [-3.0, 6],
    [1.2, 7],
  ]) {
    k.push(x, 2.75, FRONT - 0.04, Math.PI);
    P.framed(k, X.portrait(seed), 1.125, 1.375);
    k.pop();
  }
  k.push(4.9, 3.1, FRONT - 0.04, Math.PI);
  P.wallClock(k);
  k.pop();
  for (const x of [-5.0, 2.9]) {
    k.push(x, 3.0, FRONT, Math.PI);
    P.sconce(k);
    k.pop();
  }
  const group = k.build();
  group.visible = false;
  return group;
}

/**
 * ch11: the shop rebuilt on the courtroom floor. Two shelf units, the ladder,
 * the counter and both doors. The courtyard door stands behind the side shelf,
 * so from the ladder's top it cannot be seen; the street door can.
 */
function reconstruction(k: Kit) {
  const wood = toon(C.wood3);
  // floor tape marking the shop's walls
  for (const z of [-5.9, 1.3]) k.decal(8.8, 0.1, -0.4, 0.02, z, toon(C.brass3));
  for (const x of [-4.8, 4.0]) k.decal(0.1, 7.3, x, 0.02, -2.3, toon(C.brass3));

  k.prop("shelfUnit", 0, 0, -5.2, 0, { collide: true });
  k.prop("shelfUnit", 3.0, 0, -5.2, 0, { collide: true });
  k.prop("ladder", 0.4, 0, -4.05, 0, { collide: true });
  k.prop("shelfUnit", -2.55, 0, -3.95, Math.PI / 2, { collide: true });
  k.prop("bookStack", -2.55, 3.95, -4.6, 0.3);
  k.prop("bookStack", -2.55, 3.95, -3.3, -0.5);
  k.prop("shopCounter", -3.0, 0, -0.5, 0, { collide: true });
  k.prop("ledger", -2.5, 1.6, -0.45, 0.2);
  k.prop("bookStack", -3.9, 1.6, -0.6, 0.4);
  k.spot("ladder", 0.4, 1.4, -2.9, { reach: 2.8 });
  // where someone stands three rungs up it, facing the shelves
  k.spot("ladder_rung", 0.4, 1.23, -3.4, { face: Math.PI });
  k.spot("shelf", -0.9, 2.4, -4.5, { reach: 2.8 });
  k.spot("marta", -1.4, 0, -2.0, { face: 0.5, reach: 2.8 });

  // the fallen lamp, the chalk figure at the ladder's foot, numbered tents
  k.cyl(0.22, 0.26, 0.08, 1.3, 0.04, -2.7, toon(C.brass1), 10, { rot: [0, 0, Math.PI / 2] });
  k.cyl(0.04, 0.04, 0.8, 1.7, 0.1, -2.7, toon(C.brass2), 6, { rot: [0, 0, Math.PI / 2] });
  k.cyl(0.14, 0.3, 0.3, 2.15, 0.1, -2.7, toon(C.green4), 8, { rot: [0, 0, Math.PI / 2] });
  const chalk = toon(C.grey6);
  const stroke = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    k.decal(len, 0.08, (x0 + x1) / 2, 0.025, (z0 + z1) / 2, chalk, { rot: [0, 0, -Math.atan2(z1 - z0, x1 - x0)] });
  };
  const body: [number, number][] = [
    [-0.7, -2.9],
    [0.2, -2.75],
    [0.9, -3.05],
    [1.0, -2.75],
    [0.3, -2.45],
    [0.9, -1.9],
    [0.6, -1.75],
    [0.0, -2.2],
    [-0.8, -2.0],
    [-0.9, -2.3],
    [-0.3, -2.5],
    [-0.75, -2.6],
  ];
  body.forEach(([x, z], i) => {
    const [x1, z1] = body[(i + 1) % body.length];
    stroke(x, z, x1, z1);
  });
  k.prop("evidenceMarker", 1.0, 0, -1.9, 0.3);
  k.prop("evidenceMarker2", 2.5, 0, -2.4, -0.4);

  // two mock doors, each its own group so a test can measure what is visible
  const mockDoor = (x: number, z: number, yaw: number, bell: boolean) => {
    const d = new Kit();
    d.push(x, 0, z, yaw);
    for (const sx of [-0.95, 0.95]) {
      d.box(0.18, 3.3, 0.18, sx, 0, 0, wood);
      d.box(0.34, 0.1, 0.8, sx, 0, 0, wood);
    }
    d.box(2.08, 0.2, 0.2, 0, 3.3, 0, wood);
    d.box(1.72, 1.5, 0.08, 0, 0, 0, toon(C.wood4));
    d.box(1.72, 0.14, 0.1, 0, 1.5, 0, toon(C.wood5));
    d.box(0.08, 1.65, 0.08, 0, 1.64, 0, toon(C.wood5));
    d.sphere(0.09, 0.68, 1.35, 0.12, toon(C.brass2));
    const card = bell ? "UTCA" : "UDVAR";
    // turned to the camera whichever way the door hangs: on the leaf, or over the lintel
    d.push(0, yaw ? 3.5 : 0.75, yaw ? 0 : 0.1, -yaw);
    signPlate(d, plateTexture(card, C.brass3, C.ink2, C.brass1));
    d.pop();
    if (bell) {
      // and on the far face, for whoever looks down from the ladder
      d.push(0, 0.75, -0.1, Math.PI);
      signPlate(d, plateTexture(card, C.brass3, C.ink2, C.brass1));
      d.pop();
    }
    if (bell) {
      d.cyl(0.06, 0.2, 0.24, -0.6, 2.95, 0.2, toon(C.brass3), 8);
      d.sphere(0.05, -0.6, 2.9, 0.2, glow(C.light, 1.6), { cast: false });
    }
    d.pop();
    k.collide(x, z, yaw ? 0.3 : 2.1, yaw ? 2.1 : 0.3);
    return d.build();
  };
  return {
    streetDoor: mockDoor(3.1, 0.5, 0, true),
    courtyardDoor: mockDoor(-4.3, -4.0, Math.PI / 2, false),
  };
}
