/**
 * Señor Aldana's house in Recoleta, a winter night: a town palace in the French
 * manner, its rooms in a row with their doors on one line. From the left the
 * marble hall with the iron inner door, the library with its gallery, and the
 * bar where he holds his monthly Verne evenings. OWNER: lane C4.
 *
 * What moves: the fire, which lights the room by breaths; now and then a bus on
 * the avenue, at which the chandelier's glass trembles and lamps go over the hall.
 *
 * Plan (units):  hall x -14.6…-9.95 | library x -9.25…3.65 | bar x 4.35…13
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { puff } from "../engine/effects";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { WALL_H } from "../engine/textures";
import * as P from "./props";
import { shell, T } from "./shell";
import * as B from "./villa-bar";
import * as H from "./villa-house";
import { tex } from "./villa-house";
import * as V from "./villa-kit";
import * as X from "./villa-textures";

const FRONT = 3;
/** Back walls: the hall, the library, the bar. */
const ZH = -7.6;
const ZL = -10;
const ZB = -8.5;
/** The outer wall of the hall. */
const XH = -14.6;
/** The two partitions, and the doorways that line up through them. */
const P1 = -9.6;
const P2 = 4;
const DOOR = { a: -3.4, b: 0.2, h: 3.8 };
/** The library is two storeys high. */
const TALL = 7.9;
const DECK = 4.5;

export const buildVilla: SetBuilder = () => {
  const k = new Kit();
  const { mats, wall, cap, floor, frontRail } = shell(k);
  const lib = tex(X.libraryWall());
  const bar = tex(X.barWall());
  const hall = tex(X.hallWall());
  const at = (x: number, z: number, build: () => void, turn = 0) => {
    k.push(x, 0, z, turn);
    build();
    k.pop();
  };

  /**
   * A partition cut right through at its doorway, lintel and all, so that from
   * above the line of open doors can be seen from one end of the house to the other.
   */
  const partition = (x: number, z0: number, left: THREE.Material, right: THREE.Material) => {
    for (const [xa, xb, m] of [
      [x - T / 2, x, left],
      [x, x + T / 2, right],
    ] as const) {
      wall(xa, xb, z0, DOOR.a, m);
      wall(xa, xb, DOOR.b, FRONT, m);
    }
    cap(x - T / 2, x + T / 2, z0, DOOR.a);
    cap(x - T / 2, x + T / 2, DOOR.b, FRONT);
    for (const [z, s] of [
      [DOOR.a, 1],
      [DOOR.b, -1],
    ]) {
      k.box(T + 0.24, WALL_H + 0.1, 0.16, x, 0, z! + s! * 0.05, V.wood.mid(), { worldUV: [1.5, 1.5] });
      k.box(T + 0.3, 0.12, 0.22, x, WALL_H, z! + s! * 0.06, toon(C.brass1));
    }
    k.decal(T, DOOR.b - DOOR.a, x, 0.01, (DOOR.a + DOOR.b) / 2, tex(X.marble("red")), { worldUV: [2, 2] });
  };

  // ---------------------------------------------------------------- the shell
  floor(XH - T, P1, ZH - T, FRONT, tex(X.hallFloor()), 2);
  k.decal(P2 - P1, FRONT - ZL + T, (P1 + P2) / 2, 0, (FRONT + ZL - T) / 2, tex(X.parquet()), { worldUV: [2, 3] });
  k.box(P2 - P1, 0.8, FRONT - ZL + T, (P1 + P2) / 2, -0.802, (FRONT + ZL - T) / 2, mats.slab, {
    worldUV: [1, 1],
    cast: false,
  });
  floor(P2, 13 + T, ZB - T, FRONT, tex(X.damero()), 2);

  wall(XH - T, XH, ZH - T, FRONT, hall);
  cap(XH - T, XH, ZH - T, FRONT);
  const door = { x: -11.55, w: 1.9, h: 3.45 };
  wall(XH, door.x - door.w / 2, ZH - T, ZH, hall);
  wall(door.x + door.w / 2, P1, ZH - T, ZH, hall);
  wall(door.x - door.w / 2, door.x + door.w / 2, ZH - T, ZH, hall, door.h, WALL_H, false);
  k.collide(door.x, ZH - T / 2, door.w, T);
  cap(XH, P1, ZH - T, ZH);
  partition(P1, ZL - T, hall, lib);

  // the library's back wall, with the window's hole, and its upper storey
  const win = { x: -0.75, w: 2.3, top: 3.45 };
  const [wa, wb] = [win.x - win.w / 2, win.x + win.w / 2];
  wall(P1, wa, ZL - T, ZL, lib);
  wall(wb, P2, ZL - T, ZL, lib);
  wall(wa, wb, ZL - T, ZL, lib, 0, 0.3, false);
  wall(wa, wb, ZL - T, ZL, lib, win.top, WALL_H, false);
  k.collide(win.x, ZL - T / 2, win.w, T);
  wall(P1 - T / 2, P2 + T / 2, ZL - T, ZL, lib, WALL_H, TALL, false);
  cap(P1 - T / 2, P2 + T / 2, ZL - T, ZL, TALL);
  partition(P2, ZL - T, lib, bar);
  wall(P2 - T / 2, P2 + T / 2, ZL, -5.9, lib, WALL_H, TALL, false);
  cap(P2 - T / 2, P2 + T / 2, ZL, -5.9, TALL);

  // the bar, its back wall carried up behind the sign
  wall(P2, 13 + T, ZB - T, ZB, bar);
  wall(P2 + T / 2, 13 + T, ZB - T, ZB, bar, WALL_H, 6.05, false);
  cap(P2 + T / 2, 13 + T, ZB - T, ZB, 6.05);
  wall(13, 13 + T, ZB, FRONT, bar);
  cap(13, 13 + T, ZB, FRONT);
  frontRail(XH, 13, FRONT);

  // ---------------------------------------------------------------- the hall
  at(-13.0, 1.75, () => H.stair(k, 1.6, 2.6));
  at(door.x, ZH, () => H.cancel(k, door.w, door.h));
  k.spot("exit", door.x, 2.7, ZH + 0.35, { reach: 2.9 });
  // steamer tickets in frames, over the door and down the pier beside it
  for (let i = 0; i < 4; i++) {
    k.push(-12.4 + i * 0.56, 3.72, ZH + 0.02);
    P.framed(k, X.ticket(i), 0.42, 0.56);
    k.pop();
  }
  // a console with a lamp and a bowl of oranges
  at(-10.27, -5.6, () => {
    k.box(0.55, 0.1, 1.7, 0, 1.3, 0, tex(X.marble("red")), { worldUV: [2, 2] });
    k.box(0.45, 0.14, 1.55, 0, 1.16, 0, toon(C.brass1));
    for (const z of [-0.7, 0.7]) k.taper(0.2, 1.16, 0.16, [0.34, 0.2], 0, 0, z, toon(C.brass1));
    k.cyl(0.26, 0.14, 0.14, 0, 1.4, 0.45, toon(C.blue4), 10);
    for (const [x, y, z] of [
      [-0.08, 1.56, 0.38],
      [0.1, 1.56, 0.44],
      [-0.02, 1.57, 0.55],
      [0.01, 1.68, 0.46],
    ])
      k.sphere(0.1, x, y, z, toon(C.wood7));
    k.push(0, 1.4, -0.4);
    P.deskLamp(k);
    k.pop();
    k.collide(0, 0, 0.6, 1.7);
  });
  at(-10.35, 1.6, () => P.umbrellaStand(k));
  k.decal(1.2, 6.6, -11.5, 0.012, -2.4, tex(X.carpet(1.2, 6.6)));

  // ---------------------------------------------------------------- the library
  H.doorLeaves(k, P1 + T / 2 + 0.2, DOOR.a, DOOR.b, DOOR.h);
  const stack = { x: -4.0, w: 3.3 };
  H.gallery(k, {
    zl: ZL,
    y: DECK,
    left: P1 + T / 2,
    right: P2 - T / 2,
    stack: [stack.x - stack.w / 2, stack.x + stack.w / 2],
  });
  k.push(stack.x, 0, ZL + 0.9);
  const flames = H.chimney(k, stack.w, 7.4);
  k.spot("fireplace", 0.45, 0.9, 0.9, { reach: 2.6 });
  k.spot("map", -0.6, 3.6, 0.3, { reach: 3.4 });
  const fire = k.here(0, 1.0, 0.9);
  k.pop();
  at(-7.5, ZL + 0.45, () => H.floorCase(k, 3.3, 3, 4.15));
  at(1.72, ZL + 0.45, () => H.verneCase(k, 1.95));
  k.spot("shelves", 1.9, 2.6, ZL + 1.0, { reach: 3.0 });
  at(P2 - T / 2 - 0.42, -7.45, () => H.floorCase(k, 2.7, 6, 4.0), -Math.PI / 2);
  k.push(win.x, 0, ZL);
  const curtains = H.gardenWindow(k, win.w, win.top);
  k.pop();
  at(-8.0, ZL + 2.05, () => H.rollingLadder(k));
  k.box(3.2, 0.07, 0.07, -7.5, 4.0, ZL + 0.95, toon(C.brass2));
  k.spot("ladder", -8.0, 2.2, ZL + 2.0, { reach: 2.6 });
  // brass lamps under the edge of the gallery
  for (const x of [-7.5, 1.72]) {
    k.box(1.1, 0.12, 0.2, x, 4.1, ZL + 1.15, toon(C.brass2));
    k.box(0.9, 0.04, 0.14, x, 4.06, ZL + 1.17, glow(C.skin1, 1.6), { cast: false });
    k.light({ kind: "point", pos: [x, 3.7, ZL + 1.9], color: "#ffcf8a", intensity: 6, distance: 6, decay: 1.4 });
  }

  // the hearth: two chairs face each other across the carpet
  k.decal(5.4, 3.6, stack.x, 0.012, -6.1, tex(X.carpet(5.4, 3.6, "sand")));
  at(-6.0, -6.3, () => H.leatherChair(k), Math.PI / 2);
  at(-2.0, -6.3, () => H.leatherChair(k), -Math.PI / 2);
  // where he pours: the tray on its table by the left-hand chair
  at(-7.75, -5.2, () => {
    P.sideTable(k);
    k.cyl(0.5, 0.5, 0.03, 0, 1.35, 0, toon(C.brass2), 14);
    V.bottle(k, -0.2, 1.38, -0.14, C.brass1, 0.34);
    V.bottle(k, 0.06, 1.38, -0.24, C.wood5, 0.28);
    V.glass(k, 0.25, 1.38, 0.12, C.brass2);
    V.glass(k, -0.08, 1.38, 0.22);
    // his cigar, left burning in a saucer
    k.cyl(0.13, 0.09, 0.04, 0.3, 1.38, -0.14, toon(C.grey5), 9);
    k.box(0.24, 0.05, 0.05, 0.36, 1.43, -0.14, toon(C.wood3), { rot: [0, 0.5, 0.1], cast: false });
    k.box(0.05, 0.055, 0.055, 0.245, 1.42, -0.08, glow(C.red5, 1.1), { rot: [0, 0.5, 0.1], cast: false });
  });
  const cigar = new THREE.Vector3(-7.75 + 0.24, 1.5, -5.2 - 0.08);
  k.spot("aldana_lib", -6.5, 0, -4.45, { reach: 2.9, face: 0.35 });
  at(-8.65, -6.9, () => {
    const l = P.floorLamp(k);
    k.light({
      kind: "point",
      pos: [l.x, l.y, l.z],
      color: "#ffc27a",
      intensity: 8,
      distance: 8,
      decay: 1.7,
      flicker: "bulb",
    });
  });

  // the desk stands across the window's light
  at(0.35, -5.5, () => H.desk(k));
  at(0.35, -6.95, () => P.swivelChair(k));

  // the runner from door to door
  k.decal(12.7, 1.6, (P1 + P2) / 2, 0.012, -1.6, tex(X.carpet(12.7, 1.6)));

  // along the front: atlases, the glass case, the reading stand, the globe
  at(-7.6, 1.7, () => H.atlasCabinet(k, 2.3));
  at(-4.1, 1.35, () => H.vitrine(k));
  at(-0.7, 1.4, () => H.readingStand(k));
  V.put(k, "globe", 1.7, 0, 1.4, 0, () => V.globe(k), true);
  k.spot("globe", 1.7, 2.0, 1.4, { reach: 2.4 });
  V.put(k, "palmPot", 3.0, 0, 2.1, 0.4, () => V.palm(k, 2), true);

  // ---------------------------------------------------------------- the bar
  const cx = 8.65;
  at(cx, ZB, () => B.backBar(k, 8.3));
  k.push(cx + 3.5, 1.5, ZB + 0.56);
  B.coffeeMachine(k);
  k.pop();
  k.push(cx, 5.12, ZB + 0.12);
  k.box(5.7, 1.02, 0.08, 0, 0.02, 0.36, toon(C.ink1), { rot: [-0.5, 0, 0] });
  k.panel(5.5, 1.0, 0, 0.53, 0.42, toon("#ffffff", { map: X.filete(), emissive: C.wood2 }), { rot: [-0.5, 0, 0] });
  k.pop();

  at(cx - 0.15, -5.3, () => B.counter(k, 6.8));
  const top = 1.62;
  const on = (x: number, z: number, build: () => void, turn = 0) => {
    k.push(x, top, z, turn);
    build();
    k.pop();
  };
  // the house telephone lives at the end of the counter
  V.put(k, "rotaryPhone", 5.4, top, -5.35, 0.2, () => k.box(0.5, 0.3, 0.45, 0, 0, 0, toon(C.ink2)));
  on(
    6.25,
    -5.25,
    () => {
      // the framed photograph of the June evening
      k.box(0.96, 0.74, 0.08, 0, 0, 0, toon(C.grey5), { rot: [-0.2, 0, 0] });
      k.panel(0.82, 0.6, 0, 0.38, 0.05, toon("#ffffff", { map: X.barPhoto(), emissive: C.ink4 }), {
        rot: [-0.2, 0, 0],
      });
    },
    -0.12,
  );
  on(7.6, -5.45, () => B.chopera(k));
  on(8.45, -5.2, () => B.glasses(k, 4, 3));
  V.put(k, "cashRegister", 9.4, top, -5.5, 0, () => k.box(0.8, 0.45, 0.6, 0, 0, 0, toon(C.brass1)));
  on(10.4, -5.2, () => B.matchJar(k));
  V.siphon(k, 7.05, top, -5.65);
  V.glass(k, 10.8, top, -4.95, C.brass2);
  V.bottle(k, 10.95, top, -5.45, C.wood5, 0.38);
  on(11.5, -5.35, () => B.gramophone(k), 0.3);
  k.spot("photo", 6.25, 2.6, -5.1, { reach: 2.9 });
  k.spot("matchjar", 10.4, 2.4, -5.1, { reach: 2.7 });
  k.spot("bartender", 8.35, 0, -6.75, { reach: 3.6, face: -0.15 });
  for (const [x, z, turn] of [
    [5.2, -4.1, 0],
    [7.35, -4.05, 0.4],
    [9.25, -4.1, 0],
  ])
    V.put(k, "barStool", x, 0, z, turn, () => V.stool(k), true);
  k.spot("aldana_bar", 11.45, 0, -4.1, { reach: 2.9, face: -0.7 });

  // the piano against the side wall, its keys toward the room
  V.put(k, "piano", 12.35, 0, -1.7, -Math.PI / 2, () => k.box(2.4, 2.1, 0.7, 0, 0, 0, V.wood.dark()), true);
  k.spot("piano", 12.2, 2.4, -1.7, { reach: 2.9 });

  // small tables close together, as in any café
  for (const [x, z, laid] of [
    [6.1, 1.55, 2],
    [6.3, -0.95, 3],
    [9.25, -1.15, 1],
    [9.0, 1.7, 2],
    [12.0, 1.75, 3],
  ])
    at(x, z, () => B.marbleTable(k, laid));
  const chair = (x: number, z: number, turn: number) =>
    V.put(k, "cafeChair", x, 0, z, turn, () => V.cafeChair(k), true);
  chair(5.1, 1.6, Math.PI / 2);
  chair(7.1, 1.4, -Math.PI / 2 - 0.3);
  chair(7.25, -1.05, -Math.PI / 2 + 0.2);
  chair(8.3, -1.1, Math.PI / 2);
  chair(10.2, -1.3, -Math.PI / 2 + 0.25);
  chair(7.95, 1.9, Math.PI / 2);
  chair(10.05, 1.75, -Math.PI / 2);
  // one chair in the corner that nobody has used since June
  chair(12.0, 0.65, 0);
  k.push(12.75, 3.1, -5.6);
  B.wallShelf(k, 4.6, 5);
  k.pop();
  k.push(12.75, 2.6, 0.9);
  B.wallShelf(k, 3.4, 9);
  k.pop();
  at(4.85, 2.35, () => P.umbrellaStand(k));

  // the chandelier's arm
  k.box(0.09, 0.09, 1.3, win.x, TALL - 0.15, ZL + 0.62, toon(C.brass1));

  // ---------------------------------------------------------------- light
  const lamp = (
    x: number,
    y: number,
    z: number,
    intensity: number,
    distance: number,
    seed: number,
    color = "#ffcf8a",
  ) => k.light({ kind: "point", pos: [x, y, z], color, intensity, distance, decay: 1.5, flicker: "bulb", seed });
  lamp(-10.4, 2.4, -5.7, 7, 7, 1);
  lamp(-11.3, 3.6, -0.6, 9, 9, 2);
  lamp(-3.4, 4.4, -2.0, 11, 11, 3);
  lamp(-5.2, 6.6, -7.8, 7, 9, 4);
  lamp(1.6, 6.6, -7.8, 7, 9, 10);
  lamp(2.0, 3.4, -4.0, 5, 6, 11);
  lamp(cx - 2.95, 3.6, ZB + 1.5, 6, 7, 5);
  lamp(cx + 2.95, 3.6, ZB + 1.5, 6, 7, 6);
  lamp(cx, 3.8, -4.6, 9, 9, 7, "#ffd59a");
  lamp(8.4, 3.4, 0.6, 7, 8, 8, "#ffc27a");
  lamp(stack.x, 5.0, ZL + 2.0, 4, 5, 9);
  // the fire sinks and draws up again, slowly, with a quick unrest on top
  k.light({
    kind: "point",
    pos: [fire.x, fire.y, fire.z],
    color: "#ff8a45",
    intensity: 9,
    distance: 8.5,
    decay: 1.6,
    level: (t) =>
      0.86 + 0.2 * Math.sin(t * 0.55) * Math.sin(t * 0.23 + 1) + 0.07 * Math.sin(t * 5.3) * Math.sin(t * 2.1),
  });
  /** A bus on the avenue every fifty seconds or so: 0 most of the time, 1 as it passes. */
  const bus = (t: number) => {
    const u = ((t + 32) % 53) / 5;
    return u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
  };
  // its lamps, over the inner door
  k.light({
    kind: "point",
    pos: [door.x + 0.5, 2.8, ZH + 1.1],
    color: "#ffe2b0",
    intensity: 11,
    distance: 8,
    decay: 1.6,
    level: bus,
  });
  // the lantern in the front garden, through the open leaf
  k.light({ kind: "point", pos: [door.x, 2.2, ZH + 0.9], color: "#8ab4ff", intensity: 3, distance: 6, decay: 1.4 });
  // winter moonlight over the cemetery, through the garden window
  const winC = new THREE.Vector3(win.x, 2.1, ZL);
  const dir = new THREE.Vector3(-0.3, -Math.sin(0.5), Math.cos(0.5)).normalize();
  k.lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: "#9fbde0",
    intensity: 6,
    distance: 0,
    decay: 0,
    angle: 0.12,
    shadow: true,
  });

  const group = k.build();
  group.add(...flames, ...curtains);

  // on an arm from the library's back wall, over the gallery's rail
  const lustre = H.chandelier();
  const hook = new THREE.Vector3(win.x, TALL - 0.15, ZL + 1.25);
  const hanging = new THREE.Group();
  hanging.position.copy(hook);
  hanging.add(lustre.brass, lustre.glass);
  group.add(hanging);

  // the lit arch throws its colours over the counter and the tiles before it
  const stains = [C.green5, C.brass3, C.wood7, C.green4, C.brass3, C.green5, C.wood7].map((ink, i) => {
    const onFloor = i > 3;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(onFloor ? 0.9 : 0.62, onFloor ? 0.36 : 0.2),
      new THREE.MeshBasicMaterial({
        color: ink,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    m.layers.set(NO_OUTLINE);
    m.rotation.set(-Math.PI / 2, 0, (i % 2 ? 1 : -1) * 0.25);
    const across = onFloor ? (i - 5) * 2.1 : (i - 1.5) * 1.5;
    m.position.set(cx + across * 0.9, onFloor ? 0.03 : top + 0.012, onFloor ? -3.3 + (i % 2) * 0.4 : -5.0);
    m.userData = { x: m.position.x };
    group.add(m);
    return m;
  });

  const EMBER = new THREE.Color(C.brass3).multiplyScalar(2.2);
  let nextSpark = 3;

  return {
    group,
    animate: (t) => {
      flames.forEach((f, i) => {
        f.scale.y = 0.85 + 0.25 * Math.sin(t * (7 + i * 2.3) + i * 4) * Math.sin(t * 3.1 + i);
      });
      if (t > nextSpark || t < nextSpark - 20) {
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++)
          puff(
            new THREE.Vector3(fire.x + (Math.random() - 0.5) * 0.7, 0.5, fire.z - 0.35),
            new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.1 + Math.random() * 0.7, 0.35 + Math.random() * 0.5),
            EMBER,
            0.05,
            0.6 + Math.random() * 0.5,
          );
        nextSpark = t + 5 + Math.random() * 9;
      }
      const near = bus(t);
      lustre.glass.rotation.z = 0.012 * Math.sin(t * 1.1) + 0.075 * near * Math.sin(t * 31);
      lustre.glass.position.x = 0.03 * near * Math.sin(t * 27);
      hanging.rotation.z = 0.006 * Math.sin(t * 0.9) + 0.014 * near * Math.sin(t * 5);
      curtains.forEach((c, i) => {
        c.rotation.x = 0.03 + 0.045 * Math.sin(t * 0.6 + i * 0.8) * Math.sin(t * 0.17 + i);
        c.rotation.z = 0.012 * Math.sin(t * 0.8 + i * 2);
      });
      stains.forEach((m, i) => {
        m.material.opacity = (i > 3 ? 0.08 : 0.13) + 0.04 * Math.sin(t * 0.7 + i * 1.9);
        m.position.x = (m.userData as { x: number }).x + 0.06 * Math.sin(t * 0.4 + i);
      });
    },
    fx: [
      // the cigar, the coffee, a candle here and there
      {
        kind: "plume",
        at: [cigar],
        count: 22,
        height: 2.3,
        width: 0.26,
        size: 0.12,
        pace: 0.13,
        color: C.grey5,
        opacity: 0.4,
      },
      {
        kind: "plume",
        at: [new THREE.Vector3(cx + 3.5, 2.45, ZB + 0.58)],
        count: 14,
        height: 1.3,
        width: 0.34,
        size: 0.24,
        pulse: true,
        color: C.grey6,
        opacity: 0.4,
      },
      {
        kind: "halo",
        at: [-1.3, 1.3].map((s) => new THREE.Vector3(stack.x + s, 2.66, ZL + 1.36)),
        radius: 0.5,
        color: "#ffa850",
        strength: 0.2,
        waver: 0.35,
      },
      {
        kind: "halo",
        at: [hook.clone().add(new THREE.Vector3(0, -0.95, 0.3))],
        radius: 1.3,
        color: "#ffa850",
        strength: 0.16,
      },
      {
        kind: "halo",
        at: [-2.95, 2.95].map((x) => new THREE.Vector3(cx + x, 3.78, ZB + 0.9)),
        radius: 0.8,
        color: "#ffa850",
        strength: 0.2,
      },
      // the moon over the cemetery, in the old air of the room
      {
        kind: "shaft",
        from: [
          new THREE.Vector3(wa + 0.35, 0.8, ZL + 0.1),
          new THREE.Vector3(wb - 0.35, 0.8, ZL + 0.1),
          new THREE.Vector3(wb - 0.35, win.top - 0.3, ZL + 0.1),
          new THREE.Vector3(wa + 0.35, win.top - 0.3, ZL + 0.1),
        ],
        along: dir.clone().multiplyScalar(5),
        color: C.blue4,
        strength: 0.02,
      },
    ],
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: -11.5, z: -4.4, yaw: 0.5 } },
    // far enough back that the gallery is whole in the frame, all the way through
    cameraBounds: { minX: -8, maxX: 4.6, minZ: -5.2, maxZ: -4.4 },
    ambience: "buenos",
    fill: { sky: "#556394", ground: "#33202a", intensity: 3.6 },
    occluders: [
      { pos: new THREE.Vector3(-12.6, 8, ZH - 0.35), size: new THREE.Vector3(5.4, 6.7, 0.7) },
      { pos: new THREE.Vector3(-3, 13, ZL - 0.35), size: new THREE.Vector3(26, 10.4, 0.7) },
    ],
    dust: [{ min: new THREE.Vector3(-2, 0.4, -9.5), max: new THREE.Vector3(1.5, 3.4, -4), count: 30, color: C.blue3 }],
  };
};
