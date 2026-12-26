/**
 * The county police headquarters, Pécs, April 2006. Variant "party": the autumn
 * afternoon of the verdict, with champagne. Laid out after photographs of
 * Hungarian police and government offices (docs/reference/pecs.md, "Reference
 * pass"); no picture of the real rooms was found.
 *
 * Three rooms on a corridor, each a cell with one window's worth of light:
 *
 *   room 2: interview  | corridor         | room 3: detectives     | the chief
 *   mirror, clock      | stairwell door   | board | window | map   | pennants
 *   table, typist      | wanted notices   | two desks, end-on      | desk
 *                      | bench            | cabinets, seized goods | armchairs
 *
 *   x [-14.6, -7.6]      [-6.9, -3.1]       [-2.4, 7.8]              [8.5, 14.4]
 */
import * as THREE from "three";
import type { FxDef, LightDef, SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { grainTexture, paperTexture } from "../engine/textures";
import { extra } from "./court-people";
import * as CT from "./court-textures";
import { unseen } from "./pecs-centre-parts";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";
import * as X from "./station-textures";

const FRONT = 3;
const BACK = -9;
/** The interview room is a slice of a deeper one: this is its back wall. */
const ROOM_BACK = -6.6;
const WIN = { a: 1.65, b: 4.25, y0: 1.7, y1: 4.0 };
const DESK = 1.5;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

/** An old tube: steady for a quarter of a minute, then it hesitates over a second. */
function hesitate(t: number) {
  const at = (t % 17) - 12;
  const steps = [0.12, 0.9, 0.12, 0.12, 0.12, 1, 0.3];
  const cut = at > 0 && at < 1.4 ? steps[Math.floor(at / 0.2)]! : 1;
  return cut * (0.97 + 0.03 * Math.sin(t * 11));
}

/** Low clouds going over, 0 dull to 1 bright, slowly. */
const cloud = (t: number) => 0.5 + 0.32 * Math.sin(t * 0.13) + 0.18 * Math.sin(t * 0.31 + 2);

/** Loose things on desks, shared by the rooms. */
function clutter(k: Kit) {
  const paper = tex(paperTexture(12));
  return {
    sheet: (x: number, y: number, z: number, turn: number, w = 0.36, d = 0.46) =>
      k.decal(w, d, x, y, z, paper, { rot: [0, 0, turn] }),
    mug: (x: number, y: number, z: number, color: string) => {
      k.cyl(0.11, 0.1, 0.24, x, y, z, toon(color), 8);
      k.cyl(0.08, 0.08, 0.02, x, y + 0.23, z, toon(C.wood0), 8);
      k.box(0.05, 0.14, 0.04, x + 0.13, y + 0.05, z, toon(color));
    },
    folder: (x: number, y: number, z: number, color: string, turn = 0) =>
      k.box(0.62, 0.07, 0.8, x, y, z, toon(color), { rot: [0, turn, 0] }),
    /** Files in a leaning pile. */
    pile: (x: number, y: number, z: number, n: number, seed: number) => {
      const inks = [C.wood6, C.wood7, C.grey4, C.wood5, C.green5];
      for (let i = 0; i < n; i++)
        k.box(0.62, 0.08, 0.8, x + ((i * 7 + seed) % 5) * 0.03, y + i * 0.085, z, toon(inks[(i * 3 + seed) % 5]!), {
          rot: [0, (((i * 5 + seed) % 7) - 3) * 0.09, 0],
        });
    },
  };
}

/** Origin on the desk top; the shade tips over whoever works to -z. Returns the bulb. */
function enamelLamp(k: Kit, color: string) {
  k.cyl(0.24, 0.3, 0.07, 0, 0, 0, toon(C.ink3), 10);
  k.box(0.06, 0.95, 0.06, 0.04, 0.05, 0, toon(C.ink4), { rot: [0, 0, -0.1] });
  k.box(0.06, 0.06, 0.46, 0.09, 0.96, -0.18, toon(C.ink4), { rot: [-0.25, 0, 0] });
  k.cyl(0.13, 0.35, 0.28, 0.09, 0.76, -0.42, toon(color, { side: THREE.DoubleSide }), 10, { rot: [0.35, 0, 0] });
  k.sphere(0.1, 0.09, 0.78, -0.42, glow(C.light, 2.6), { cast: false });
  return new THREE.Vector3(0.09, 0.62, -0.48);
}

/** A state-issue desk: veneered board, metal legs, one stack of drawers. The sitter is at -z. */
function veneerDesk(k: Kit, w: number, d: number) {
  const top = tex(grainTexture("light"));
  const side = tex(grainTexture("mid"));
  k.box(w, 0.1, d, 0, DESK - 0.1, 0, top, { worldUV: [1.5, 1.5] });
  k.box(w, 0.04, d, 0, DESK - 0.14, 0, toon(C.wood2));
  k.box(0.08, DESK - 0.14, d - 0.1, -w / 2 + 0.06, 0, 0, side, { worldUV: [1.5, 1.5] });
  k.box(0.95, 1.2, d - 0.2, w / 2 - 0.55, 0.12, 0, side, { worldUV: [1.5, 1.5] });
  for (let i = 0; i < 3; i++) {
    k.box(0.85, 0.34, 0.04, w / 2 - 0.55, 0.18 + i * 0.38, -d / 2 + 0.09, toon(C.wood5));
    k.box(0.26, 0.05, 0.04, w / 2 - 0.55, 0.36 + i * 0.38, -d / 2 + 0.06, toon(C.grey3));
  }
  k.box(w - 0.2, 0.7, 0.05, 0, 0.6, d / 2 - 0.12, side, { worldUV: [1.5, 1.5] });
  k.collide(0, 0, w, d);
}

/** A clerk's chair on castors, brown cloth, facing +z. */
function taskChair(k: Kit, cloth: string) {
  const seat = toon(cloth);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.box(0.07, 0.07, 0.5, Math.sin(a) * 0.24, 0.1, Math.cos(a) * 0.24, toon(C.ink3), { rot: [0, a, 0] });
  }
  k.cyl(0.06, 0.06, 0.65, 0, 0.12, 0, toon(C.grey2), 6);
  k.box(0.95, 0.18, 0.9, 0, 0.78, 0, seat);
  k.box(0.9, 0.75, 0.14, 0, 1.25, -0.45, seat, { rot: [-0.08, 0, 0] });
  k.box(0.1, 0.6, 0.06, 0, 0.85, -0.5, toon(C.ink3));
  k.collide(0, 0, 0.95, 0.95);
}

/** A two-door sheet-steel cabinet, its doors to +z. */
function steelCabinet(k: Kit, w: number, h: number, d: number, paint: string, edge: string) {
  k.box(w, h, d, 0, 0, 0, toon(paint));
  k.box(w + 0.04, 0.05, d + 0.04, 0, h, 0, toon(edge));
  k.box(0.04, h - 0.2, 0.03, 0, 0.12, d / 2 + 0.01, toon(C.ink2));
  for (const s of [-1, 1]) {
    k.box(0.05, 0.26, 0.05, s * 0.12, h * 0.52, d / 2 + 0.02, toon(C.grey5));
    for (let i = 0; i < 3; i++) k.box(w * 0.26, 0.03, 0.02, (s * w) / 4, h - 0.3 - i * 0.1, d / 2 + 0.01, toon(C.ink3));
  }
  k.collide(0, 0, w, d);
}

/** An open shelf of lever-arch files, their backs to +z. */
function fileShelf(k: Kit, w: number, rows: number, seed: number) {
  const h = rows * 0.875;
  k.box(w + 0.14, h + 0.16, 0.7, 0, 0, -0.06, toon(C.wood3));
  k.panel(w, h, 0, h / 2 + 0.08, 0.3, tex(X.binders(w, rows, seed)));
  k.box(w + 0.2, 0.08, 0.78, 0, h + 0.14, -0.02, toon(C.wood5));
  k.collide(0, 0, w + 0.2, 0.8);
}

export const buildStation: SetBuilder = (variant) => {
  const party = variant === "party";
  const k = new Kit();
  const { mats, wall, cap, backWall, partition, floor, frontRail } = shell(k);
  const office = tex(X.stationWall("office"));
  const room = tex(X.stationWall("room"));
  const hall = tex(X.stationWall("hall"));
  const { sheet, mug, folder, pile } = clutter(k);
  const smoke = new THREE.Vector3();
  const iron = toon(C.ink3);
  // the corridor's tube and the light it gives fail together
  const tube = new THREE.MeshBasicMaterial({ toneMapped: false });
  const strip: LightDef = {
    kind: "point",
    pos: new THREE.Vector3(-4.9, 3.9, -7.4),
    color: "#d6e6e0",
    intensity: 7,
    distance: 8,
    decay: 1.4,
    level: (t) => 0.25 + 0.75 * hesitate(t),
  };

  floor(-14.6 - T, -7.6, ROOM_BACK - T, FRONT, tex(X.linoleum("room")), 2);
  floor(-7.6, -2.4, BACK - T, FRONT, tex(X.linoleum("hall")), 2);
  floor(-2.4, 14.4 + T, BACK - T, FRONT, tex(X.herringbone()), 2);
  backWall(-14.6 - T, -7.6, ROOM_BACK, room);
  backWall(-7.6, -2.75, BACK, hall);
  backWall(-2.75, 8.15, BACK, office, WIN);
  backWall(8.15, 14.4 + T, BACK, office);
  wall(-14.6 - T, -14.6, ROOM_BACK, FRONT, room);
  cap(-14.6 - T, -14.6, ROOM_BACK, FRONT);
  wall(14.4, 14.4 + T, BACK, FRONT, office);
  cap(14.4, 14.4 + T, BACK, FRONT);
  partition(-7.25, BACK - T, FRONT, room, hall, { a: -5.2, b: -2.9, h: 3.4 });
  partition(-2.75, BACK - T, FRONT, hall, office, { a: -4.8, b: -2.5, h: 3.4 });
  partition(8.15, BACK - T, FRONT, office, office, { a: -4.8, b: -2.5, h: 3.4 });
  frontRail(-14.6, 14.4, FRONT);
  // the numbers stand out into the corridor, over the doors
  for (const [x, z, n] of [
    [-6.55, -4.05, "2"],
    [-3.45, -3.65, "3"],
  ] as const) {
    k.push(x, 3.5, z);
    signPlate(k, plateTexture(n, C.ink1, C.grey6, C.ink2));
    k.pop();
  }

  // ======================================================================
  // Room 2: the interview room
  // ======================================================================
  {
    // its door stands open into the room
    k.box(2.0, 3.3, 0.12, -8.65, 0, -5.35, toon(C.grey5));
    k.box(1.5, 1.1, 0.03, -8.65, 0.35, -5.28, toon(C.grey4));
    k.box(1.5, 1.1, 0.03, -8.65, 1.85, -5.28, toon(C.grey4));
    k.box(0.22, 0.06, 0.12, -9.4, 1.62, -5.24, toon(C.brass2));
    k.collide(-8.65, -5.35, 2.0, 0.3);

    // a small table, square on to the mirror
    const tx = -11.5;
    const tz = -2.7;
    k.box(3.0, 0.1, 1.7, tx, 1.4, tz, tex(grainTexture("light")), { worldUV: [1.5, 1.5] });
    k.box(2.9, 0.12, 1.6, tx, 1.28, tz, toon(C.grey0));
    for (const sx of [-1.38, 1.38])
      for (const sz of [-0.72, 0.72]) k.box(0.1, 1.3, 0.1, tx + sx, 0, tz + sz, toon(C.grey2));
    k.collide(tx, tz, 3.0, 1.7);
    k.prop("woodChair", tx, 0, tz - 1.35);
    k.prop("woodChair", tx + 0.7, 0, tz + 1.65, Math.PI - 0.3);
    k.push(tx + 1.15, 1.5, tz + 0.45, -0.75);
    enamelLamp(k, C.green3);
    k.pop();
    k.lights.push({
      kind: "point",
      // clear of the shade, or its shadow swallows the table
      pos: new THREE.Vector3(tx + 0.45, 2.6, tz + 0.15),
      color: "#ffe2b0",
      intensity: 17,
      distance: 10,
      decay: 1.6,
      shadow: true,
      flicker: "bulb",
    });
    // the reel-to-reel, a glass of water, a roll nobody has touched, the form
    k.box(0.75, 0.18, 0.5, tx - 1.0, 1.5, tz + 0.35, toon(C.grey1), { rot: [0, 0.15, 0] });
    for (const s of [-0.18, 0.18]) k.cyl(0.14, 0.14, 0.05, tx - 1.0 + s, 1.68, tz + 0.33 - s * 0.15, toon(C.ink2), 10);
    k.box(0.06, 0.03, 0.06, tx - 0.74, 1.69, tz + 0.5, glow(C.red5, 2), { cast: false });
    k.cyl(0.09, 0.08, 0.26, tx + 0.45, 1.5, tz - 0.45, toon(C.blue4), 8);
    k.cyl(0.26, 0.2, 0.04, tx - 0.55, 1.5, tz - 0.42, toon(C.grey6), 12);
    k.sphere(0.13, tx - 0.55, 1.6, tz - 0.42, toon(C.wood7), { squash: [1.3, 0.75, 1] });
    sheet(tx + 0.2, 1.505, tz + 0.35, 0.1);
    sheet(tx - 0.2, 1.51, tz + 0.4, -0.2);
    k.box(0.34, 0.03, 0.04, tx + 0.02, 1.52, tz + 0.62, toon(C.blue2), { rot: [0, 0.4, 0] });
    k.spot("table", tx, 1.7, tz, { reach: 3.0 });
    k.spot("barath", tx, 0, tz - 1.35, { face: 0 });
    k.spot("recorder", tx - 1.0, 1.9, tz + 0.35, { reach: 2.4 });

    // the side table where the statement is typed, page by page
    k.push(-13.85, 0, 0.35, Math.PI / 2);
    k.box(2.2, 0.1, 1.2, 0, 1.3, 0, tex(grainTexture("mid")), { worldUV: [1.5, 1.5] });
    for (const sx of [-0.98, 0.98]) for (const sz of [-0.48, 0.48]) k.box(0.1, 1.3, 0.1, sx, 0, sz, toon(C.grey2));
    k.collide(0, 0, 2.2, 1.2);
    k.prop("typewriter", 0.35, 1.4, 0, Math.PI);
    k.box(0.5, 0.22, 0.4, -0.7, 1.4, 0, toon(C.grey5), { rot: [0, 0.1, 0] });
    k.pop();
    k.prop("woodChair", -12.6, 0, 0.5, -Math.PI / 2 + 0.2, { collide: true });

    // the one-way mirror, the radiator under it, a clock
    k.box(3.8, 1.75, 0.1, tx, 1.6, ROOM_BACK + 0.02, toon(C.grey1));
    k.panel(3.5, 1.5, tx, 2.47, ROOM_BACK + 0.09, tex(X.mirrorGlass()));
    k.spot("mirror", tx, 2.4, ROOM_BACK + 0.4, { reach: 3.0 });
    k.push(tx, 0, ROOM_BACK + 0.35);
    P.radiator(k, 2.4);
    k.pop();
    k.push(-8.7, 3.75, ROOM_BACK);
    P.wallClock(k);
    k.pop();
    k.push(-14.0, 0, ROOM_BACK + 0.5);
    steelCabinet(k, 1.1, 2.6, 0.8, C.grey2, C.grey3);
    k.pop();
    pile(-14.0, 2.65, ROOM_BACK + 0.5, 3, 2);
    // the duct of the old heating, and a waste basket with paper cups
    k.box(0.16, 4.5, 0.16, -14.45, 0, -1.6, toon(C.grey3));
    k.cyl(0.3, 0.24, 0.6, -8.2, 0, -0.9, toon(C.grey1), 8);
    for (const [dx, dz] of [
      [-0.08, 0],
      [0.12, 0.08],
    ])
      k.cyl(0.07, 0.05, 0.14, -8.2 + dx!, 0.6, -0.9 + dz!, toon(C.grey5), 6);
    k.collide(-8.2, -0.9, 0.6, 0.6);
    // stacked chairs for the days when there is a whole family to hear
    for (let i = 0; i < 3; i++) k.prop("woodChair", -8.3, i * 0.32, 1.9 - i * 0.05, -Math.PI / 2);
    k.collide(-8.3, 1.9, 1.0, 1.0);
    k.light({ kind: "point", pos: [tx, 3.6, -5.4], color: "#8fb0dc", intensity: 5, distance: 8, decay: 1.4 });
    k.light({ kind: "point", pos: [-11.2, 4.2, 0.4], color: "#95b3cf", intensity: 6, distance: 9, decay: 1.4 });
  }

  // ======================================================================
  // The corridor
  // ======================================================================
  {
    // the stairwell: two leaves of wired glass, daylight from the landing
    const dx = -5.75;
    const z = BACK;
    k.box(2.2, 3.7, 0.1, dx, 0, z + 0.03, toon(C.wood3));
    for (const s of [-0.5, 0.5]) {
      k.box(0.94, 3.45, 0.08, dx + s, 0, z + 0.08, toon(C.wood5));
      k.panel(0.66, 2.2, dx + s, 2.15, z + 0.13, glow(party ? C.wood7 : C.blue4, 0.75));
      for (let y = 1.2; y < 3.2; y += 0.34) k.box(0.66, 0.03, 0.02, dx + s, y, z + 0.14, iron, { cast: false });
      for (const vx of [-0.11, 0.11]) k.box(0.03, 2.2, 0.02, dx + s + vx, 1.05, z + 0.14, iron, { cast: false });
      k.box(0.6, 0.3, 0.03, dx + s, 0.1, z + 0.13, toon(C.brass1));
      k.box(0.06, 0.36, 0.08, dx + s * 0.24, 1.5, z + 0.16, toon(C.brass2));
    }
    k.push(dx, 3.75, z + 0.1);
    signPlate(k, plateTexture("KIJÁRAT", C.grey6, C.green2, C.grey5), { lit: true });
    k.pop();
    k.spot("exit", dx, 1.8, z + 0.5, { reach: 2.6 });
    k.decal(2.0, 1.0, dx, 0.014, z + 0.8, toon(C.ink3));
    // the path worn down the middle of the lino
    k.decal(1.3, 9.6, -5.35, 0.008, -2.6, toon(C.grey2, { transparent: true, opacity: 0.25 }));
    // the notices
    k.box(1.18, 2.1, 0.06, -3.85, 1.55, z + 0.03, toon(C.wood3));
    k.panel(1.0625, 1.9375, -3.85, 2.6, z + 0.07, tex(X.wantedBoard(1.0625, 1.9375)));
    // a strip light on the wall, the hydrant's red box, a radiator
    k.box(1.5, 0.1, 0.2, -3.95, 3.95, z + 0.1, toon(C.grey4), { cast: false });
    k.box(1.36, 0.08, 0.08, -3.95, 3.87, z + 0.16, tube, { cast: false });
    for (const s of [-1, 1]) k.box(0.07, 0.14, 0.12, -3.95 + s * 0.7, 3.84, z + 0.16, toon(C.grey5), { cast: false });
    k.lights.push(strip);
    k.box(0.34, 0.95, 0.75, -6.75, 1.5, -6.9, toon(C.red3));
    k.box(0.03, 0.7, 0.5, -6.57, 1.62, -6.9, toon(C.red4));
    k.push(-6.62, 0, 0.2, Math.PI / 2);
    P.radiator(k, 2.6);
    k.pop();
    k.box(0.5, 0.06, 2.8, -6.65, 1.5, 0.2, toon(C.grey5));
    // a cactus somebody's secretary left, and the ashtray on its stand
    k.cyl(0.15, 0.11, 0.24, -6.65, 1.56, 0.9, toon(C.red3), 8);
    k.sphere(0.17, -6.65, 1.94, 0.9, toon(C.green4), { squash: [0.8, 1.3, 0.8] });
    k.cyl(0.05, 0.05, 1.1, -6.35, 0, 2.2, iron, 6);
    k.cyl(0.26, 0.2, 0.14, -6.35, 1.1, 2.2, toon(C.grey3), 10);
    k.cyl(0.24, 0.26, 0.05, -6.35, 0, 2.2, iron, 10);
    k.collide(-6.35, 2.2, 0.5, 0.5);

    // the witnesses' bench, along the wall outside room 3
    k.push(-3.65, 0, 0.35, -Math.PI / 2);
    P.bench(k, 4.4);
    k.pop();
    k.spot("neighbor", -3.8, 0, -0.85, { face: -Math.PI / 2, reach: 3.0 });
    k.spot("cleaner", -3.8, 0, 1.45, { face: -Math.PI / 2, reach: 3.0 });
    k.box(0.4, 0.45, 0.5, -3.7, 0.98, 0.35, toon(C.red2));
    k.light({ kind: "point", pos: [-5.0, 4.0, 0.6], color: "#ffd9a0", intensity: 8, distance: 8, decay: 1.4 });
  }

  // ======================================================================
  // Room 3: the detectives
  // ======================================================================
  {
    const wx = (WIN.a + WIN.b) / 2;
    const zw = BACK;
    k.box(2.9, 0.12, 0.6, wx, 1.6, zw + 0.14, mats.trimLt);
    k.box(2.8, 0.14, 0.14, wx, 3.98, zw + 0.04, mats.trimLt);
    for (const x of [WIN.a, wx, WIN.b]) k.box(0.12, 2.35, 0.12, x, 1.68, zw - 0.02, toon(C.grey5));
    k.box(2.6, 0.08, 0.08, wx, 3.25, zw - 0.05, toon(C.grey5));
    k.panel(2.8, 3.2, wx, 2.75, zw - 0.3, CT.daylight(CT.mecsekDay(party ? 3 : 2, 45, !party)));
    k.spot("window", wx, 2.6, zw + 0.5, { reach: 3.2 });
    k.push(wx, 0, zw + 0.36);
    P.radiator(k, 2.4);
    k.pop();
    // brown curtains nobody has washed since the change of regime
    for (const x of [WIN.a - 0.16, WIN.b + 0.16])
      for (let i = -1; i < 2; i++)
        k.box(0.13, 2.6, 0.12, x + i * 0.14, 1.6, zw + 0.2 + (i % 2) * 0.05, toon(i ? C.wood6 : C.wood5));
    k.box(3.4, 0.07, 0.07, wx, 4.22, zw + 0.24, toon(C.wood2));
    // the sill is a garden
    for (const [x, ink, pot] of [
      [1.95, C.green3, C.red3],
      [2.45, C.green4, C.grey5],
      [3.75, C.green3, C.wood6],
    ] as const) {
      k.cyl(0.15, 0.11, 0.24, x, 1.72, zw + 0.24, toon(pot), 8);
      k.sphere(0.22, x, 2.08, zw + 0.24, toon(ink), { squash: [1.2, 0.8, 1] });
    }

    // this morning's photographs, over the shelf of lever-arch files
    k.push(-0.55, 1.95, zw + 0.03);
    P.framed(k, X.caseBoard(), 3.5, 2.125);
    k.pop();
    k.push(-0.55, 0, zw + 0.5);
    fileShelf(k, 3.0, 2, 71);
    k.pop();
    pile(-1.6, 1.98, zw + 0.5, 2, 4);
    k.spot("board", -1.0, 3.0, zw + 0.8, { reach: 3.4 });

    // the map of the city on its battens, over two low steel cabinets
    k.push(6.05, 2.0, zw + 0.03);
    k.panel(3.0, 2.125, 0, 1.06, 0.03, tex(X.cityMap()));
    for (const y of [-0.04, 2.1]) k.box(3.14, 0.1, 0.1, 0, y, 0.04, toon(C.ink2));
    k.pop();
    k.spot("map", 6.0, 3.0, zw + 0.7, { reach: 3.2 });
    for (const x of [5.45, 6.75]) {
      k.push(x, 0, zw + 0.5);
      steelCabinet(k, 1.2, 1.55, 0.85, C.grey3, C.grey4);
      k.pop();
    }
    pile(5.35, 1.6, zw + 0.5, 4, 1);
    pile(6.9, 1.6, zw + 0.5, 3, 3);

    // two desks pushed together, end-on to the light: the case has the left one
    const dz = -5.35;
    const lx = 2.05;
    const rx = 3.85;
    k.push(lx, 0, dz, Math.PI / 2);
    veneerDesk(k, 3.6, 1.8);
    k.pop();
    k.push(rx, 0, dz, -Math.PI / 2);
    veneerDesk(k, 3.6, 1.8);
    k.pop();
    k.push(0.5, 0, dz, Math.PI / 2);
    taskChair(k, C.wood3);
    k.pop();
    k.push(5.4, 0, dz, -Math.PI / 2);
    taskChair(k, C.blue1);
    k.pop();
    k.spot("policeman", 5.35, 0, dz, { face: -Math.PI / 2, reach: 3.4 });
    k.spot("desk", lx - 0.2, 1.9, dz - 0.5, { reach: 3.0 });
    k.spot("phone", lx - 0.2, 1.9, dz + 1.2, { reach: 2.6 });

    k.push(lx + 0.45, DESK, dz - 1.3, Math.PI / 2);
    const lamp = enamelLamp(k, C.red3);
    k.lights.push({
      kind: "point",
      pos: k.here(lamp.x, lamp.y + 0.35, lamp.z),
      color: "#ffd59a",
      intensity: 11,
      distance: 9,
      decay: 1.6,
      flicker: "bulb",
    });
    k.pop();
    k.prop("deskPhone", lx - 0.1, DESK, dz + 1.25, Math.PI / 2 + 0.3);
    k.push(lx + 0.3, DESK, dz + 0.75);
    const tip = P.ashtray(k);
    smoke.copy(k.here(tip.x, tip.y, tip.z));
    k.pop();
    // the machine they share turns its back to the window
    k.prop("computerCRT", rx + 0.1, DESK, dz - 0.95, Math.PI / 2 - 0.25);
    k.box(0.36, 0.06, 0.95, rx + 0.62, DESK, dz + 0.2, toon(C.grey5));
    k.prop("typewriter", rx - 0.1, DESK, dz + 1.2, Math.PI / 2 + 0.2);
    pile(rx - 0.5, DESK, dz + 0.1, 3, 6);
    if (party) {
      // files shoved aside for the champagne, its foil and four glasses
      k.prop("bottle", lx + 0.1, DESK, dz - 0.35);
      k.cyl(0.09, 0.1, 0.14, lx + 0.1, DESK + 0.62, dz - 0.35, toon(C.brass3), 8);
      for (const [gx, gz] of [
        [-0.45, -0.1],
        [-0.3, 0.35],
        [0.55, 0.2],
        [-0.55, -0.7],
      ]) {
        k.cyl(0.015, 0.015, 0.14, lx + gx!, DESK, dz + gz!, toon(C.blue4), 4);
        k.cyl(0.08, 0.03, 0.22, lx + gx!, DESK + 0.14, dz + gz!, toon(C.blue5), 8);
        k.cyl(0.07, 0.07, 0.08, lx + gx!, DESK + 0.27, dz + gz!, toon(C.brass3, { emissive: C.brass1 }), 8);
      }
      k.box(0.16, 0.03, 0.12, lx + 0.4, DESK, dz + 0.45, toon(C.brass2));
    } else {
      folder(lx - 0.25, DESK, dz, C.wood7, 0.1);
      folder(lx - 0.21, DESK + 0.07, dz - 0.04, C.wood6, -0.08);
      sheet(lx - 0.35, DESK + 0.01, dz - 0.85, 0.4);
      sheet(lx + 0.4, DESK + 0.01, dz + 0.3, -0.3);
      mug(lx + 0.35, DESK, dz - 0.35, C.red3);
      mug(rx + 0.35, DESK, dz + 0.75, C.grey5);
    }
    // the chair for whoever is asked in
    if (!party) k.prop("woodChair", 2.9, 0, -2.8, Math.PI + 0.25, { collide: true });
    k.cyl(0.3, 0.24, 0.62, 0.75, 0, -3.5, toon(C.grey1), 9);
    k.sphere(0.09, 1.25, 0.08, -3.3, toon(C.grey5));
    k.sphere(0.09, 0.77, 0.64, -3.5, toon(C.grey5));
    k.collide(0.75, -3.5, 0.6, 0.6);

    // the coffee: a two-ring stove on a kitchen cupboard, the pot, the sugar
    k.box(1.0, 1.3, 1.5, 7.25, 0, -6.75, toon(C.grey5));
    k.box(0.04, 1.1, 0.04, 6.73, 0.12, -6.75, toon(C.grey2));
    k.box(1.08, 0.08, 1.6, 7.25, 1.3, -6.75, toon(C.wood4));
    k.box(0.55, 0.1, 0.75, 7.3, 1.38, -7.0, toon(C.grey2));
    k.cyl(0.14, 0.18, 0.34, 7.25, 1.48, -7.1, toon(C.grey4), 8);
    k.cyl(0.15, 0.13, 0.2, 7.25, 1.82, -7.1, toon(C.grey5), 8);
    k.box(0.06, 0.2, 0.06, 7.45, 1.86, -7.1, toon(C.ink2));
    k.cyl(0.13, 0.13, 0.26, 7.45, 1.38, -6.35, toon(C.red3), 8);
    mug(7.05, 1.38, -6.35, C.blue3);
    mug(7.25, 1.38, -6.1, C.grey6);
    k.collide(7.25, -6.75, 1.0, 1.5);
    k.spot("kettle", 7.1, 1.9, -6.6, { reach: 2.6 });

    // the big veneer cabinet with its back to the chief's wall
    k.push(7.25, 0, -1.15, -Math.PI / 2);
    k.box(2.2, 3.3, 1.0, 0, 0, 0, tex(grainTexture("mid")), { worldUV: [1.5, 1.5] });
    k.panel(2.2, 3.3, 0, 1.65, 0.51, tex(X.cabinetFront(2.2, 3.3)));
    k.box(2.3, 0.08, 1.08, 0, 3.3, 0, toon(C.wood5));
    k.collide(0, 0, 2.2, 1.0);
    k.pop();
    k.box(0.9, 0.5, 0.7, 7.25, 3.38, -1.5, toon(C.wood6), { rot: [0, 0.2, 0] });
    k.box(0.7, 0.4, 0.6, 7.2, 3.38, -0.65, toon(C.wood7), { rot: [0, -0.15, 0] });
    // the petrol station's calendar, hung on the side of it
    k.panel(1.125, 2.0, 7.25, 2.15, 0.16, tex(X.calendar(party ? "NOV" : "ÁPR", 21)), { rot: [-0.22, 0, 0] });
    k.spot("calendar", 7.2, 2.4, 0.15, { reach: 2.4 });

    // the folding table with what was taken from the shop
    const ex = 4.6;
    const ez = 1.2;
    k.box(3.6, 0.1, 1.8, ex, 1.34, ez, toon(C.wood6));
    k.box(3.5, 0.06, 1.7, ex, 1.28, ez, toon(C.grey1));
    for (const sx of [-1.6, 1.6])
      for (const sz of [-0.75, 0.75]) k.box(0.08, 1.28, 0.08, ex + sx, 0, ez + sz, toon(C.grey2));
    k.collide(ex, ez, 3.6, 1.8);
    k.prop("crate", ex - 1.2, 1.44, ez - 0.4, 0.2, { scale: 0.7 });
    k.panel(0.8, 0.22, ex - 1.15, 1.75, ez - 0.02, tex(X.boxLabel("2006/114")));
    k.prop("ledger", ex - 0.2, 1.44, ez + 0.3, -0.2);
    k.prop("openBook", ex + 0.75, 1.44, ez - 0.35, 0.25);
    k.prop("bookStack", ex + 1.35, 1.44, ez + 0.35, 0.5);
    k.prop("bookRow", ex + 0.1, 1.44, ez - 0.6);
    for (const [bx, bz] of [
      [-1.3, 0.5],
      [0.55, 0.45],
    ]) {
      k.box(0.55, 0.12, 0.42, ex + bx!, 1.44, ez + bz!, toon(C.grey5), { rot: [0, 0.2, 0] });
      k.box(0.18, 0.02, 0.12, ex + bx! + 0.08, 1.56, ez + bz!, toon(C.red4), { cast: false });
    }
    k.prop("crate", ex - 0.8, 0, ez - 0.1, 0.4, { scale: 0.8 });
    k.prop("crate", ex + 0.7, 0, ez + 0.1, -0.2, { scale: 0.7 });
    k.spot("seized", ex, 1.9, ez, { reach: 3.0 });
    k.light({ kind: "point", pos: [ex, 3.6, ez - 0.4], color: "#ffcf8a", intensity: 7, distance: 7, decay: 1.5 });

    // steel along the corridor wall: a tall one, and the low one the shop's papers lie on
    k.push(-1.87, 0, -1.0, Math.PI / 2);
    steelCabinet(k, 1.6, 2.9, 0.95, C.green3, C.green4);
    k.pop();
    pile(-1.87, 2.95, -0.8, 3, 5);
    k.push(-1.85, 0, 0.75, Math.PI / 2);
    steelCabinet(k, 1.5, 1.6, 0.95, C.grey2, C.grey4);
    k.pop();
    folder(-1.85, 1.65, 0.75, C.wood7, 0.35);
    k.box(0.5, 0.03, 0.06, -1.83, 1.73, 0.75, toon(C.red3), { rot: [0, 0.35, 0] });
    sheet(-1.6, 1.74, 1.0, -0.3);
    k.spot("papers", -1.7, 2.0, 0.75, { reach: 2.8 });
    k.prop("coatStand", -1.75, 0, 2.2, 0, { collide: true });
    pile(1.4, 0, 2.3, 5, 2);
    pile(2.1, 0, 2.45, 3, 6);
    k.collide(1.7, 2.4, 1.6, 0.9);
    k.light({ kind: "point", pos: [1.2, 4.2, -1.2], color: "#ffcf8a", intensity: 7, distance: 9, decay: 1.4 });
  }

  // ======================================================================
  // The chief's own room, seen through its padded door
  // ======================================================================
  {
    // the leaf stands open against his files
    k.box(2.1, 3.3, 0.16, 9.6, 0, -4.95, toon(C.wood2));
    k.panel(1.9375, 3.125, 9.6, 1.68, -4.86, tex(X.quilted(1.9375, 3.125)));
    k.box(0.06, 0.4, 0.14, 10.45, 1.5, -4.8, toon(C.brass2));
    k.spot("chief", 6.7, 0, -3.4, { face: -0.6, reach: 3.0 });
    k.light({ kind: "point", pos: [6.1, 3.8, -2.4], color: "#ffd9a0", intensity: 5, distance: 5, decay: 1.4 });
    // he stands before it: nobody walks past him into his room
    k.collide(8.1, -3.65, 0.8, 2.4);

    const z = BACK;
    k.push(9.85, 0, z + 0.45);
    k.box(2.5, 3.3, 0.9, 0, 0, 0, tex(grainTexture("mid")), { worldUV: [1.5, 1.5] });
    k.panel(2.5, 3.3, 0, 1.65, 0.46, tex(X.cabinetFront(2.5, 3.3)));
    k.box(2.6, 0.08, 1.0, 0, 3.3, 0, toon(C.wood5));
    k.pop();
    k.box(3.0, 2.6, 0.05, 12.75, 1.6, z + 0.02, toon(C.wood2));
    k.panel(2.875, 2.5, 12.75, 2.9, z + 0.06, tex(X.pennants(2.875, 2.5)));
    // his desk with the meeting table set against it, his lamp, the red telephone
    k.push(11.7, 0, -5.4);
    k.prop("officeDesk", 0, 0, 0);
    k.push(0, 0, -1.5);
    taskChair(k, C.wood2);
    k.pop();
    k.push(-1.3, 1.55, -0.2, 0.3);
    const lamp = P.bankerLamp(k);
    k.light({
      kind: "point",
      pos: [lamp.x, lamp.y + 0.3, lamp.z],
      color: "#ffcf8a",
      intensity: 9,
      distance: 7,
      decay: 1.6,
    });
    k.pop();
    k.box(0.5, 0.16, 0.42, 1.3, 1.55, 0.1, toon(C.red4), { rot: [0, -0.3, 0] });
    k.box(0.62, 0.09, 0.14, 1.3, 1.72, 0.1, toon(C.red3), { rot: [0, -0.3, 0] });
    folder(0.1, 1.55, 0.2, C.green3, 0.1);
    k.pop();
    k.box(1.7, 0.1, 4.4, 11.7, 1.4, -2.15, tex(grainTexture("mid")), { worldUV: [1.5, 1.5] });
    for (const sz of [-1.9, 1.9]) k.box(1.3, 1.4, 0.1, 11.7, 0, -2.15 + sz, toon(C.wood2));
    k.decal(0.9, 3.9, 11.7, 1.505, -2.15, toon(C.green2));
    for (const sz of [-1.1, 0.3, 1.6])
      for (const s of [-1, 1]) k.prop("woodChair", 11.7 + s * 1.35, 0, -2.15 + sz, (-s * Math.PI) / 2 + sz * 0.05);
    k.cyl(0.2, 0.2, 0.08, 11.6, 1.52, -1.4, toon(C.grey4), 10);
    folder(11.85, 1.51, -0.6, C.wood7, 0.3);
    // a flag in the corner, furled
    k.cyl(0.05, 0.05, 3.4, 13.9, 0, 1.6, toon(C.wood5), 6);
    k.cyl(0.24, 0.24, 0.1, 13.9, 0, 1.6, iron, 10);
    for (const [i, ink] of [C.red4, C.grey6, C.green3].entries())
      k.box(0.16, 1.7, 0.2, 13.76 + i * 0.11, 1.5, 1.68 + i * 0.05, toon(ink));
    k.push(13.7, 0, -7.6);
    P.pottedPlant(k, 3);
    k.pop();
    k.light({ kind: "point", pos: [11.7, 3.8, -0.6], color: "#e8c08a", intensity: 4, distance: 7, decay: 1.5 });
  }

  if (party) celebration(k);

  // ---------------------------------------------------------------- daylight
  const winC = new THREE.Vector3((WIN.a + WIN.b) / 2, 2.85, BACK);
  const dir = new THREE.Vector3(-0.3, -Math.sin(0.46), Math.cos(0.46)).normalize();
  const day: LightDef = {
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: party ? "#e6c08a" : "#9fbde0",
    intensity: party ? 9 : 16,
    distance: 0,
    decay: 0,
    angle: 0.13,
    shadow: true,
    cookie: "blinds",
    level: (t) => 0.6 + 0.4 * cloud(t),
  };
  k.lights.push(day);
  k.light({ kind: "point", pos: [winC.x, 3.6, BACK + 1.2], color: "#6585ad", intensity: 5, distance: 8, decay: 1.4 });
  if (party)
    for (const x of [0.2, 5.6])
      k.light({ kind: "point", pos: [x, 3.8, -3.2], color: "#ffc27a", intensity: 8, distance: 8, decay: 1.4 });

  // ---------------------------------------------------------------- the air
  const group = k.build();
  // a bough of the plane tree in the yard, only ever seen as a shadow on desks and floor
  const bough = unseen((u) => {
    const m = toon(C.ink1);
    u.box(3.6, 0.14, 0.14, 0.3, 0, 0, m, { rot: [0, 0, 0.35] });
    for (const [x, y, turn, len] of [
      [-0.7, -0.2, 1.3, 1.3],
      [0.1, 0.1, -0.75, 1.4],
      [0.7, 0.3, 1.5, 1.2],
      [1.3, 0.5, -0.4, 1.3],
    ] as const)
      u.box(len, 0.08, 0.08, x, y, 0, m, { rot: [0, 0, turn] });
  });
  bough.position.copy(winC).addScaledVector(dir, -5);
  group.add(bough);
  // November, dusk: now and then a car turns into the yard, and its lamps go over the room
  const lamps = party ? new THREE.SpotLight("#ffe2b0", 0, 0, 0.055, 0.05, 0) : null;
  if (lamps) {
    // whatever it does out there, it can only come in through the window
    lamps.target.position.copy(winC);
    group.add(lamps, lamps.target);
  }
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const fx: FxDef[] = [
    // the beam under the window
    {
      kind: "shaft",
      from: [V(WIN.a, WIN.y0, BACK), V(WIN.b, WIN.y0, BACK), V(WIN.b, WIN.y1, BACK), V(WIN.a, WIN.y1, BACK)],
      along: dir.clone().multiplyScalar(5.6),
      color: party ? C.wood7 : C.blue5,
      strength: 0.15,
      level: (t) => 0.47 + 0.53 * cloud(t),
    },
    // his cigarette, left burning
    {
      kind: "plume",
      at: [smoke],
      height: 2.6,
      width: 0.45,
      size: 0.2,
      pace: 0.09,
      count: 34,
      boost: 0.9,
      opacity: 0.7,
    },
    // the pot on the ring
    {
      kind: "plume",
      at: [V(7.2, 2.05, -7.05)],
      height: 1.0,
      width: 0.22,
      size: 0.16,
      pace: 0.3,
      count: 10,
      color: C.grey6,
      opacity: 0.75,
      pulse: !party,
    },
    // dust in the beam, and a little over the table in room 2
    {
      kind: "drift",
      box: { min: V(0.2, 0.3, -8.7), max: V(4.2, 3.7, -3.4) },
      colors: [party ? C.wood7 : C.blue5],
      count: 26,
      size: 0.03,
      fall: 0.05,
      sway: 0.3,
      opacity: 0.6,
    },
    {
      kind: "drift",
      box: { min: V(-12.9, 1.6, -3.6), max: V(-10.1, 3.4, -1.8) },
      colors: [C.wood6],
      count: 9,
      size: 0.03,
      fall: 0.04,
      sway: 0.25,
      opacity: 0.6,
      seed: 22,
    },
  ];
  if (party) {
    // two more who smoke among the guests
    fx.push({
      kind: "plume",
      at: [V(4.3, 2.0, -2.3), V(2.3, 2.1, 1.1)],
      height: 1.9,
      width: 0.4,
      size: 0.15,
      pace: 0.1,
      count: 20,
      opacity: 0.6,
    });
  }

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: {
      default: party ? { x: 0.2, z: -1.6, yaw: Math.PI * 0.8 } : { x: -5.2, z: -5.4, yaw: 0 },
    },
    cameraBounds: { minX: -5.2, maxX: 2.6, minZ: -5.6, maxZ: -3.5 },
    ambience: "station",
    fill: { sky: "#7a86b4", ground: "#403038", intensity: 4.0 },
    occluders: [{ pos: new THREE.Vector3(4, 10, BACK - 0.35), size: new THREE.Vector3(26, 10.8, 0.7) }],
    fx,
    animate: (t) => {
      tube.color.set(C.grey6).multiplyScalar(0.35 + 1.25 * hesitate(t));
      // it is a breezy day out there
      bough.rotation.z = 0.05 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 2.3 + 1);
      bough.position.x = winC.x - dir.x * 5 + 0.12 * Math.sin(t * 0.6);
      if (lamps) {
        const u = ((t + 14) % 26) / 2.6;
        lamps.intensity = u < 1 ? 14 * Math.sin(Math.PI * u) ** 0.5 : 0;
        lamps.position.copy(winC);
        lamps.position.x += -5 + 13 * u;
        lamps.position.y += 9;
        lamps.position.z -= 21;
      }
    },
  };
};

/** The verdict afternoon: a banner, paper bunting, a cake and colleagues. */
function celebration(k: Kit) {
  const colours = [C.red4, C.brass3, C.green4, C.blue4];
  // two swags of bunting across the back of the office
  for (const [x0, x1] of [
    [-2.3, 1.3],
    [4.7, 7.7],
  ] as const) {
    const n = Math.round((x1 - x0) / 0.42);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const y = 4.4 - Math.sin(t * Math.PI) * 0.4;
      const x = x0 + (x1 - x0) * t;
      k.box(0.44, 0.05, 0.05, x, y, BACK + 0.38, toon(C.grey5), { cast: false });
      k.cyl(0.19, 0.01, 0.48, x, y - 0.46, BACK + 0.4, toon(colours[i % colours.length]!), 3, { cast: false });
    }
  }
  k.push(2.95, 3.5, BACK + 0.45);
  signPlate(k, plateTexture("GRATULÁLUNK!", C.red3, C.grey6, C.red2));
  k.pop();
  // a cake on the evidence table, where the books were shoved aside
  k.cyl(0.52, 0.52, 0.06, 3.55, 1.45, 1.6, toon(C.grey4), 12);
  k.cyl(0.42, 0.42, 0.26, 3.55, 1.51, 1.6, toon(C.wood6), 12);
  k.cyl(0.43, 0.43, 0.08, 3.55, 1.77, 1.6, toon(C.grey6), 12);
  for (let i = 0; i < 6; i++)
    k.sphere(0.06, 3.55 + Math.sin(i) * 0.26, 1.89, 1.6 + Math.cos(i) * 0.26, toon(C.red4), { cast: false });
  // colleagues who came in for a glass
  const guest = (who: Parameters<typeof extra>[1]["who"], x: number, z: number, yaw: number, head = 0) => {
    extra(k, { who, x, z, yaw, head, pose: "stand" });
    k.collide(x, z, 0.8, 0.8);
  };
  guest("sergeant", 2.4, -2.7, 1.1, -0.2);
  guest("coroner", 3.9, -2.6, -0.7, 0.2);
  guest("caretaker", 1.9, 0.9, 1.0);
}
