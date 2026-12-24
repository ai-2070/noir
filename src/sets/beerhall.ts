/**
 * ch09 — a beer hall on the eastern edge of Uránváros. Invented and unnamed.
 * Smoke-cured walls from 2006, smoke-free since: a long counter with its
 * keeper, the tab book nobody has thrown out, a clock that runs ten minutes
 * fast, and the estate in the window.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import * as T from "./beerhall-textures";
import * as P from "./props";
import { shell } from "./shell";

const WHITE = "#ffffff";

export const buildBeerhall: SetBuilder = () => {
  const k = new Kit();
  const { floor, backWall, sideWall, frontRail } = shell(k);
  const flat = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });
  /** Unlit: a view or a screen gives its own light. */
  const picture = (map: THREE.Texture, boost = 1) =>
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color(WHITE).multiplyScalar(boost), toneMapped: false });
  const walls = toon(WHITE, { map: T.hallWallTexture() });
  const dark = toon(C.wood1);
  const mid = toon(C.wood3);
  const brass = toon(C.brass2);

  floor(-10, 10, -8, 3, toon(WHITE, { map: T.linoTexture() }), 4);
  const WIN = { a: 2.6, b: 8.4, y0: 1.75, y1: 4.15 };
  backWall(-10.35, 10.35, -8, walls, WIN);
  sideWall(-10, -8, 3, walls);
  sideWall(10, -8, 3, walls);
  frontRail(-10, 10, 3);

  /** A lettered board, leant back so the camera reads it square on. */
  const board = (map: THREE.Texture, x: number, y: number, z: number, lean = -0.7) => {
    const img = map.image as HTMLCanvasElement;
    // a touch taller than true, so no row of a letter is dropped at this angle
    k.panel(img.width / 16, (img.height / 16) * 1.2, x, y, z, flat(map, true), { rot: [lean, 0, 0] });
  };

  // ----------------------------------------------------------------------
  // The window onto the estate
  // ----------------------------------------------------------------------
  {
    const w = WIN.b - WIN.a;
    const h = WIN.y1 - WIN.y0;
    const cx = (WIN.a + WIN.b) / 2;
    k.panel(w, h + 1.2, cx, WIN.y0 + h / 2, -8.45, picture(T.estateTexture(w, h + 1.2), 0.85), { cast: false });
    for (const x of [WIN.a, cx, WIN.b]) k.box(0.14, h, 0.2, x, WIN.y0, -8.05, dark);
    k.box(w + 0.3, 0.16, 0.45, cx, WIN.y0 - 0.14, -7.9, mid);
    k.box(w + 0.3, 0.16, 0.24, cx, WIN.y1, -7.98, mid);
    // half curtains, gone beige
    for (const x of [WIN.a + 0.35, WIN.b - 0.35]) {
      for (let i = 0; i < 4; i++)
        k.box(
          0.2,
          h + 0.15 - (i % 2) * 0.1,
          0.08,
          x - 0.3 + i * 0.2,
          WIN.y0 - 0.05,
          -7.88 + (i % 2) * 0.06,
          toon(C.red3),
        );
    }
    for (const [x, s] of [
      [3.7, 1],
      [7.2, 2],
    ]) {
      k.push(x, WIN.y0, -7.78);
      k.cyl(0.17, 0.12, 0.26, 0, 0, 0, toon(C.wood4), 8);
      for (let i = 0; i < 5; i++) k.sphere(0.11, (i - 2) * 0.09 * s * 0.6, 0.34 + (i % 2) * 0.12, 0, toon(C.green3));
      k.pop();
    }
    k.push(cx, 0, -7.75);
    P.radiator(k, 3.2);
    k.pop();
  }

  // ----------------------------------------------------------------------
  // The counter and everything behind it
  // ----------------------------------------------------------------------
  {
    // shelves of bottles on the back wall
    const r = rng(12);
    for (const y of [2.05, 2.95]) {
      k.box(5.6, 0.1, 0.45, -4.6, y, -7.78, mid);
      for (let x = -7.2; x < -2.0; x += 0.34 + r() * 0.1) {
        if (x > -5.35 && x < -3.85 && y > 2.5) continue;
        k.push(x, y + 0.1, -7.74);
        P.bottle(k, [C.brass1, C.green3, C.green2, C.red3, C.blue3, C.grey5][Math.floor(r() * 6)]);
        k.pop();
      }
    }
    for (const x of [-7.45, -1.75]) k.box(0.14, 2.2, 0.5, x, 1.6, -7.76, dark);
    // the clock, ten minutes fast
    k.panel(1.5, 1.5, -4.6, 3.55, -7.72, flat(T.barClockTexture(), true), { rot: [-0.45, 0, 0] });

    k.prop("barCounter", -4.6, 0, -5.5, 0, { collide: true });
    k.collide(-7.6, -5.5, 1.0, 1.1);
    k.box(1.0, 1.8, 1.0, -7.6, 0, -5.5, mid);
    k.box(1.2, 0.12, 1.2, -7.6, 1.8, -5.5, dark);
    // taps on their brass column
    k.box(1.2, 0.1, 0.4, -4.9, 1.9, -5.5, toon(C.grey4));
    for (let i = 0; i < 3; i++) {
      const x = -5.3 + i * 0.4;
      k.cyl(0.06, 0.08, 0.55, x, 2.0, -5.55, brass, 6);
      k.box(0.09, 0.28, 0.09, x, 2.55, -5.55, toon([C.red4, C.ink3, C.green3][i]), { rot: [-0.25, 0, 0] });
      k.box(0.05, 0.05, 0.22, x, 2.4, -5.42, brass);
    }
    k.prop("cashRegister", -7.6, 1.92, -5.5, 0);
    // mugs waiting, mugs drying
    for (const [x, z] of [
      [-3.9, -5.25],
      [-3.55, -5.55],
      [-3.2, -5.3],
      [-6.3, -5.2],
    ])
      k.prop("beerMug", x, 1.9, z, x * 3);
    // the tab book, fat with slips, open with a pencil across it
    k.box(0.85, 0.1, 0.6, -2.55, 1.9, -5.35, toon(C.blue1), { rot: [0, 0.15, 0] });
    k.box(0.78, 0.03, 0.52, -2.55, 2.0, -5.35, toon(C.grey6), { rot: [0, 0.15, 0] });
    k.box(0.02, 0.035, 0.52, -2.55, 2.0, -5.35, toon(C.grey3), { rot: [0, 0.15, 0] });
    for (let i = 0; i < 5; i++) {
      k.box(0.28, 0.005, 0.015, -2.77, 2.035, -5.54 + i * 0.09, toon(C.blue2), { cast: false, rot: [0, 0.15, 0] });
      k.box(0.24, 0.005, 0.015, -2.35, 2.035, -5.54 + i * 0.09, toon(C.blue2), { cast: false, rot: [0, 0.15, 0] });
    }
    k.box(0.5, 0.04, 0.04, -2.45, 2.04, -5.2, toon(C.red4), { rot: [0, -0.5, 0] });
    // the brass rail for your feet
    k.box(5.0, 0.07, 0.07, -4.6, 0.32, -4.72, brass);
    for (const x of [-6.7, -4.6, -2.5]) k.box(0.07, 0.34, 0.2, x, 0, -4.8, brass);
    for (const [x, t] of [
      [-6.4, 0.2],
      [-4.9, -0.4],
      [-3.4, 0.1],
    ])
      k.prop("barStool", x, 0, -3.9, t, { collide: true });
    // a jar of pickled peppers, a plate of salt sticks
    k.cyl(0.2, 0.2, 0.42, -6.8, 1.9, -5.6, toon(C.green4), 10);
    k.cyl(0.21, 0.21, 0.05, -6.8, 2.32, -5.6, brass, 10);
  }

  // ----------------------------------------------------------------------
  // The walls: boards, calendar, television, the notice about smoking
  // ----------------------------------------------------------------------
  {
    board(T.boardTexture("smoke", ["DOHÁNYOZNI", "TILOS"], C.red3, C.grey6, C.red2), 0.45, 3.9, -7.6);
    board(T.boardTexture("credit", ["HITEL", "NINCS!"], C.ink2, C.grey6, C.wood1), -2.75, 4.1, -7.45);
    board(
      T.boardTexture("prices", ["KORSÓ 320", "POHÁR 230", "FELES 290"], C.grey6, C.ink3, C.wood4),
      0.45,
      1.4,
      -7.4,
      -0.6,
    );
    k.panel(1.4, 2, -8.55, 2.9, -7.97, flat(T.calendarTexture()));
    // television on a bracket in the corner
    k.box(0.1, 0.1, 0.8, 9.1, 2.95, -7.6, toon(C.ink3));
    k.box(1.9, 1.4, 0.9, 9.0, 3.05, -7.4, toon(C.ink4), { rot: [0.18, -0.25, 0] });
    k.panel(1.6, 1.1, 8.89, 3.73, -6.93, picture(T.footballTexture(), 0.9), { rot: [0.18, -0.25, 0], cast: false });
    // coats by the door
    k.push(-9.2, 0, -1.2);
    P.coatRack(k);
    k.pop();
    // beer crates stacked in the corner
    for (const [x, y, z] of [
      [-9.0, 0, -7.2],
      [-9.0, 0.75, -7.2],
      [-8.9, 0, -6.1],
    ]) {
      k.box(1.0, 0.72, 0.95, x, y, z, toon(y > 0 ? C.red3 : C.blue1));
      for (let i = 0; i < 6; i++)
        k.cyl(0.08, 0.1, 0.2, x - 0.3 + (i % 3) * 0.3, y + 0.72, z - 0.2 + Math.floor(i / 3) * 0.4, toon(C.green2), 6);
      k.collide(x, z, 1.0, 0.95);
    }
    // wall lamps either side of the window
    for (const x of [1.9, 9.3]) {
      k.push(x, 3.1, -7.95);
      P.sconce(k);
      k.pop();
    }
    k.push(9.0, 0, -4.6);
    P.pottedPlant(k, 5);
    k.pop();
  }

  // ----------------------------------------------------------------------
  // Tables
  // ----------------------------------------------------------------------
  const cloth = (x: number, z: number, tone: string, mugs: [number, number][], seed: number) => {
    k.cyl(1.0, 1.0, 0.1, x, 1.18, z, mid, 14);
    k.cyl(0.94, 0.94, 0.02, x, 1.275, z, toon(C.wood4), 14);
    const turn: [number, number, number] = [0, 0.6 + seed * 0.2, 0];
    k.box(1.22, 0.012, 1.22, x, 1.29, z, toon(tone), { rot: turn, cast: false });
    for (const [w, d] of [
      [1.22, 0.08],
      [0.08, 1.22],
    ])
      k.box(w, 0.006, d, x, 1.302, z, toon(C.grey5), { rot: turn, cast: false });
    k.cyl(0.11, 0.14, 1.12, x, 0.06, z, toon(C.ink3), 8);
    k.cyl(0.55, 0.6, 0.08, x, 0, z, toon(C.ink3), 10);
    k.collide(x, z, 1.7, 1.7);
    for (const [dx, dz] of mugs) k.prop("beerMug", x + dx, 1.3, z + dz, seed + dx * 4);
    k.cyl(0.18, 0.16, 0.07, x + 0.1, 1.3, z - 0.35, toon(C.grey4), 8);
  };
  const chair = (x: number, z: number, yaw: number) =>
    k.prop("woodChair", x, 0, z, yaw, { scale: 0.92, collide: true });

  // his old table under the window
  cloth(5.6, -5.3, C.green2, [[-0.4, 0.2]], 1);
  chair(4.1, -5.3, Math.PI / 2);
  chair(7.1, -5.4, -Math.PI / 2 + 0.3);
  // the regular's table
  cloth(
    5.2,
    -0.9,
    C.red3,
    [
      [0.3, -0.1],
      [-0.45, 0.35],
    ],
    2,
  );
  chair(5.2, -2.35, 0);
  chair(6.7, -0.7, -Math.PI / 2 - 0.25);
  // two empties
  cloth(-4.6, 0.0, C.green2, [[0.35, 0.2]], 3);
  chair(-6.1, 0.1, Math.PI / 2 - 0.2);
  chair(-3.1, -0.2, -Math.PI / 2);
  cloth(0.6, -1.8, C.blue1, [], 4);
  chair(-0.9, -1.8, Math.PI / 2);
  chair(0.7, -3.3, 0.15);
  chair(2.1, -1.6, -Math.PI / 2 + 0.4);
  // the newspaper somebody left
  k.box(0.7, 0.04, 0.5, 0.35, 1.3, -1.65, toon(C.grey5), { rot: [0, 0.4, 0] });
  for (let i = 0; i < 4; i++)
    k.box(0.5, 0.005, 0.03, 0.35, 1.342, -1.82 + i * 0.11, toon(C.grey2), { rot: [0, 0.4, 0], cast: false });

  // where the hanging lamps throw their pools (the shades hang above the frame)
  const lamps: [number, number, number][] = [
    [-4.6, 3.6, -4.6],
    [0.6, 3.5, -1.8],
    [5.4, 3.5, -3.2],
    [-4.8, 3.5, 0.0],
  ];

  // the one-armed bandit by the far wall, still paying nobody
  k.box(1.1, 1.3, 0.9, 8.9, 0, 0.3, toon(C.ink4));
  k.box(1.1, 1.2, 0.7, 8.9, 1.3, 0.2, toon(C.red2));
  k.panel(0.85, 0.5, 8.9, 1.85, 0.6, glow(C.brass1, 1.1), { rot: [-0.35, 0, 0] });
  for (let i = 0; i < 3; i++)
    k.box(0.2, 0.28, 0.05, 8.64 + i * 0.26, 1.73, 0.66, toon(C.grey6), { rot: [-0.35, 0, 0] });
  k.box(0.9, 0.25, 0.1, 8.9, 2.55, 0.6, glow(C.neonPink, 1.2));
  k.box(0.07, 0.6, 0.07, 9.55, 1.5, 0.45, toon(C.grey4));
  k.sphere(0.12, 9.55, 2.15, 0.45, toon(C.red5));
  k.collide(8.9, 0.3, 1.2, 1.0);
  chair(7.6, 0.6, Math.PI / 2 - 0.5);
  // a bench and a low table by the front window of 2006's smokers
  k.push(3.3, 0, 1.9);
  P.bench(k, 2.6);
  k.pop();
  // an umbrella somebody will come back for, a dropped beer mat or two
  k.push(-6.4, 0, 2.1);
  P.umbrellaStand(k);
  k.pop();
  for (const [x, z] of [
    [-2.7, -3.0],
    [1.8, 0.5],
    [5.9, -3.9],
    [-5.9, -2.2],
  ])
    k.decal(0.32, 0.32, x, 0.015, z, toon(C.grey5), { rot: [0, 0, x] });

  // doormat and boot scrapings by the way out
  k.decal(1.8, 1.0, -8.0, 0.02, 2.2, toon(C.wood1));
  k.decal(1.5, 0.75, -8.0, 0.03, 2.2, toon(C.red2));

  // ----------------------------------------------------------------------
  // Spots, spawns, light
  // ----------------------------------------------------------------------
  k.spot("barkeep", -3.6, 0, -6.55, { reach: 3.2 });
  k.spot("counter", -4.2, 2.4, -4.6, { reach: 2.6 });
  k.spot("till", -7.5, 2.6, -4.8, { reach: 2.8 });
  k.spot("clock", -4.6, 3.8, -5.0, { reach: 3 });
  k.spot("tabbook", -2.5, 2.4, -4.6, { reach: 2.6 });
  k.spot("table", 5.6, 2.0, -5.0, { reach: 3 });
  k.spot("window", 4.6, 3.0, -7.0, { reach: 3.8 });
  k.spot("regular", 5.2, 0, -2.3, { face: 0, reach: 2.6 });
  k.spot("exit", -8.0, 1.6, 2.0, { reach: 2.2 });

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // low evening sun through the estate window
  k.lights.push({
    kind: "spot",
    pos: v(13, 9, -15),
    target: v(2, 0, -2),
    color: "#ffb070",
    intensity: 1.6,
    distance: 0,
    decay: 0,
    angle: 0.5,
    shadow: true,
  });
  for (const [i, [x, y, z]] of lamps.entries()) {
    k.lights.push({
      kind: "point",
      pos: v(x, y - 0.35, z),
      color: "#ffc885",
      intensity: i === 0 ? 15 : 11,
      distance: 8,
      decay: 1.5,
      shadow: i === 0,
    });
  }
  for (const x of [1.9, 9.3])
    k.lights.push({ kind: "point", pos: v(x, 3.0, -7.3), color: "#ffc27a", intensity: 3, distance: 5, decay: 1.6 });
  k.lights.push({ kind: "point", pos: v(8.4, 2.4, 1.0), color: "#ff8fb0", intensity: 2.5, distance: 4, decay: 1.6 });
  k.lights.push({
    kind: "point",
    pos: v(8.7, 3.4, -6.4),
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
    spawns: { default: { x: -8.0, z: 1.3, yaw: Math.PI * 0.75 } },
    cameraBounds: { minX: -1.6, maxX: 1.6, minZ: -4.1, maxZ: -3.6 },
    ambience: "beerhall",
    fill: { sky: "#55609a", ground: "#32222e", intensity: 2.5 },
    dust: [{ min: v(3, 1.2, -7.5), max: v(8, 3.6, -3.5), count: 45, color: C.skin1 }],
  };
};
