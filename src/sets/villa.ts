/**
 * Señor Aldana's house in Recoleta, a winter night: a walnut library with a
 * green banker's lamp and, through a double door, the bar corner where he holds
 * his monthly Verne evenings. OWNER: lane C4.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { booksTexture, clockTexture, paperTexture, rugTexture } from "../engine/textures";
import * as P from "./props";
import { shell, T } from "./shell";
import * as V from "./villa-kit";
import * as X from "./villa-textures";

const FRONT = 3;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

export const buildVilla: SetBuilder = () => {
  const k = new Kit();
  const { mats, wall, cap, backWall, floor, frontRail, partition } = shell(k);
  const lib = tex(X.libraryWall());
  const bar = tex(X.barWall());
  const smoke = new THREE.Vector3();
  const fire = new THREE.Vector3();
  const flames: THREE.Mesh[] = [];

  // Library x [-13, 2] z [-10, FRONT] — bar corner x [2, 13] z [-8.5, FRONT]
  floor(-13 - T, 2, -10 - T, FRONT, tex(X.parquet()), 2);
  floor(2, 13 + T, -8.5 - T, FRONT, tex(X.damero()), 2);
  backWall(-13 - T, 2, -10, lib, { a: -3.6, b: -1.0, y0: 0.3, y1: 4.0 });
  backWall(2, 13 + T, -8.5, bar);
  wall(-13 - T, -13, -10, FRONT, lib);
  cap(-13 - T, -13, -10, FRONT);
  wall(13, 13 + T, -8.5, FRONT, bar);
  cap(13, 13 + T, -8.5, FRONT);
  partition(2, -10 - T, FRONT, lib, bar, { a: -5.4, b: 0.6, h: 3.8 });
  frontRail(-13, 13, FRONT);

  // ---------------------------------------------------------------- the iron
  // a low wrought-iron rail along the cut front edge, open at the gate
  k.push(0, 0, FRONT - 0.2);
  V.ironRail(k, -12.9, -12.2);
  V.ironRail(k, -9.0, 2.0);
  V.ironRail(k, 2.3, 12.9);
  k.pop();
  for (const x of [-11.9, -9.3]) {
    k.push(x, 0, FRONT - 0.3);
    const l = V.gatePillar(k);
    k.light({
      kind: "point",
      pos: [l.x, l.y, l.z],
      color: "#ffc27a",
      intensity: x === -11.9 ? 5 : 3.5,
      distance: 6,
      decay: 1.6,
      flicker: "bulb",
    });
    k.pop();
  }
  // the two leaves stand open, swung into the room
  for (const [x, yaw] of [
    [-11.6, 1.05],
    [-9.6, Math.PI - 1.05],
  ] as const) {
    k.push(x, 0, FRONT - 0.3, yaw);
    V.gateLeaf(k, 1.05, 2.5);
    k.pop();
  }
  k.spot("exit", -10.6, 1.4, 1.9);

  // ---------------------------------------------------------------- library
  const zl = -10;
  const cases: [number, number, number][] = [
    [-11.9, 2.0, 3],
    [-5.9, 2.2, 5],
    [0.35, 2.2, 8],
  ];
  for (const [x, w, seed] of cases) {
    k.push(x, 0, zl + 0.45);
    V.libraryCase(k, w, seed);
    k.pop();
  }
  k.spot("shelves", 0.35, 2.6, zl + 1.0, { reach: 3.0 });
  // brass picture lamps over the cases
  for (const x of [-11.9, -5.9, 0.35]) {
    k.box(0.08, 0.08, 0.5, x, 4.45, zl + 0.6, toon(C.brass1));
    k.box(1.1, 0.14, 0.22, x, 4.42, zl + 0.95, toon(C.brass2));
    k.box(0.9, 0.04, 0.14, x, 4.38, zl + 0.97, glow(C.skin1, 1.6), { cast: false });
    k.light({ kind: "point", pos: [x, 3.9, zl + 1.6], color: "#ffcf8a", intensity: 6, distance: 6, decay: 1.4 });
  }

  // fireplace with Fogg's route above it
  {
    const x = -8.9;
    const stone = toon(C.grey4);
    const stoneDk = toon(C.grey3);
    k.box(3.2, 0.1, 1.3, x, 0, zl + 0.65, stoneDk);
    for (const s of [-1, 1]) {
      k.box(0.55, 1.7, 0.7, x + s * 1.1, 0, zl + 0.35, stone);
      k.box(0.3, 1.3, 0.05, x + s * 1.1, 0.18, zl + 0.72, stoneDk);
    }
    k.box(2.8, 0.42, 0.72, x, 1.62, zl + 0.36, stone);
    k.box(0.7, 0.3, 0.05, x, 1.68, zl + 0.74, toon(C.grey5));
    k.box(3.2, 0.14, 0.95, x, 2.04, zl + 0.47, V.wood.dark());
    k.box(1.7, 1.6, 0.05, x, 0.05, zl + 0.04, toon(C.ink0), { cast: false });
    // andirons, logs, embers
    for (const s of [-1, 1]) {
      k.box(0.08, 0.6, 0.08, x + s * 0.6, 0.1, zl + 0.5, toon(C.brass2));
      k.sphere(0.09, x + s * 0.6, 0.74, zl + 0.5, toon(C.brass3));
    }
    for (const [dx, a] of [
      [-0.15, 0.3],
      [0.2, -0.25],
    ])
      k.cyl(0.13, 0.13, 1.0, x + dx, 0.14, zl + 0.4, toon(C.wood2), 7, { rot: [0, a, Math.PI / 2] });
    for (const [dx, h, c] of [
      [-0.32, 0.34, C.red5],
      [-0.08, 0.6, C.brass3],
      [0.17, 0.46, C.red5],
      [0.38, 0.28, C.brass3],
    ] as const) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, h, 6).translate(0, h / 2, 0), glow(c, 1.7));
      flame.position.set(x + dx, 0.45, zl + 0.34);
      flames.push(flame);
    }
    k.box(1.1, 0.07, 0.4, x, 0.12, zl + 0.45, glow(C.red4, 1.4), { cast: false });
    // half-burnt paper on the hearth
    k.decal(0.3, 0.2, x + 0.55, 0.12, zl + 1.0, tex(paperTexture(31)), { rot: [0, 0, 0.5] });
    k.decal(0.22, 0.16, x + 0.2, 0.12, zl + 1.12, toon(C.grey4), { rot: [0, 0, -0.3] });
    k.decal(0.14, 0.1, x + 0.44, 0.13, zl + 1.14, toon(C.green4));
    // mantel: clock, candlesticks, two photographs
    k.box(0.6, 0.5, 0.26, x, 2.18, zl + 0.4, V.wood.mid());
    k.add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 12), x, 2.46, zl + 0.55, tex(clockTexture()), {
      rot: [Math.PI / 2, 0, 0],
    });
    for (const s of [-1, 1]) {
      k.cyl(0.04, 0.1, 0.42, x + s * 1.25, 2.18, zl + 0.45, toon(C.brass2), 8);
      k.box(0.08, 0.14, 0.08, x + s * 1.25, 2.6, zl + 0.45, glow(C.light, 2), { cast: false });
      k.box(0.34, 0.42, 0.06, x + s * 0.72, 2.18, zl + 0.42, toon(C.brass1));
      k.box(0.24, 0.3, 0.02, x + s * 0.72, 2.24, zl + 0.46, toon(C.grey2), { cast: false });
    }
    k.push(x, 2.95, zl);
    P.framed(k, X.routeMap(), 2.75, 1.62);
    k.pop();
    k.collide(x, zl + 0.5, 3.2, 1.2);
    k.spot("fireplace", x + 0.45, 0.9, zl + 1.1, { reach: 2.6 });
    k.spot("map", x - 0.6, 3.6, zl + 0.2, { reach: 3.4 });
    fire.set(x, 1.0, zl + 1.0);
  }

  // the tall window: velvet, and a wrought-iron grille before the city
  {
    const a = -3.6;
    const b = -1.0;
    k.windows.push({ center: new THREE.Vector3((a + b) / 2, 2.15, zl - T - 0.4), w: 3.4, h: 4.2, seed: 2 });
    k.box(b - a + 0.3, 0.14, 0.5, (a + b) / 2, 0.22, zl + 0.05, mats.trimLt);
    k.box(b - a + 0.3, 0.18, 0.2, (a + b) / 2, 3.98, zl + 0.05, mats.trimLt);
    const iron = toon(C.ink3);
    for (let x = a + 0.15; x < b; x += 0.46) k.box(0.06, 3.65, 0.06, x, 0.32, zl - 0.12, iron);
    for (const y of [0.9, 2.7, 3.45]) k.box(b - a, 0.06, 0.06, (a + b) / 2, y, zl - 0.12, iron);
    for (const x of [a + 0.62, (a + b) / 2, b - 0.62]) {
      k.add(new THREE.TorusGeometry(0.21, 0.035, 4, 12), x, 3.08, zl - 0.1, iron);
      k.add(new THREE.TorusGeometry(0.15, 0.03, 4, 10), x, 1.35, zl - 0.1, iron);
    }
    k.box(0.1, 3.7, 0.08, (a + b) / 2, 0.3, zl - 0.04, V.wood.dark());
    for (const x of [a - 0.12, b + 0.12]) {
      k.box(0.55, 3.9, 0.2, x, 0.05, zl + 0.2, tex(X.velvet()), { worldUV: [1, 1] });
      k.box(0.62, 0.14, 0.26, x, 1.4, zl + 0.2, toon(C.brass2));
    }
    k.box(b - a + 1.3, 0.36, 0.3, (a + b) / 2, 4.02, zl + 0.22, tex(X.velvet()), { worldUV: [1, 1] });
  }

  // rolling ladder against the middle case
  {
    const m = V.wood.mid();
    const h = 4.05;
    const run = 1.05;
    const len = Math.hypot(h, run);
    const tilt = -Math.atan2(run, h);
    const zb = zl + 2.0;
    for (const x of [-6.35, -5.45])
      k.add(new THREE.BoxGeometry(0.12, len, 0.12), x, h / 2, zb - run / 2, m, { rot: [tilt, 0, 0] });
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      k.box(0.95, 0.08, 0.2, -5.9, t * h, zb - run * t, m);
    }
    k.box(1.9, 0.08, 0.08, -5.9, 4.08, zl + 0.92, toon(C.brass2));
    for (const x of [-6.35, -5.45]) k.cyl(0.11, 0.11, 0.1, x, 0, zb, toon(C.brass1), 8, { rot: [0, 0, Math.PI / 2] });
    k.collide(-5.9, zl + 1.4, 1.2, 1.3);
    k.spot("ladder", -5.9, 2.2, zl + 2.0, { reach: 2.6 });
  }

  // the writing desk and its green lamp
  k.decal(8.4, 6.0, -6.2, 0.012, -3.4, tex(rugTexture(8.4, 6.0, "navy")));
  {
    k.push(-6.6, 0, -4.9);
    const top = 1.5;
    const m = V.wood.dark();
    k.box(3.3, 0.14, 1.5, 0, top - 0.14, 0, m, { worldUV: [1.5, 1.5] });
    k.box(2.5, 0.02, 1.0, 0, top, 0.02, toon(C.green2), { cast: false });
    for (const s of [-1, 1]) {
      k.box(0.8, top - 0.14, 1.3, s * 1.18, 0, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
      for (let i = 0; i < 3; i++) {
        k.box(0.62, 0.3, 0.05, s * 1.18, 0.14 + i * 0.38, 0.66, m);
        k.box(0.18, 0.05, 0.05, s * 1.18, 0.27 + i * 0.38, 0.7, toon(C.brass2));
      }
    }
    k.collide(0, 0, 3.3, 1.5);
    k.push(-1.05, top, -0.1, 0.25);
    const bulb = P.bankerLamp(k);
    k.light({
      kind: "point",
      pos: [bulb.x, bulb.y + 0.1, bulb.z + 0.15],
      color: "#ffd59a",
      intensity: 11,
      distance: 10,
      decay: 1.6,
      shadow: true,
      flicker: "bulb",
    });
    k.pop();
    k.decal(0.55, 0.7, -0.05, top + 0.022, 0.1, tex(paperTexture(5)), { rot: [0, 0, 0.1] });
    k.decal(0.55, 0.7, 0.45, top + 0.024, 0.0, tex(paperTexture(6)), { rot: [0, 0, -0.14] });
    // letter box, inkwell, pen, loupe
    k.box(0.62, 0.24, 0.44, 1.05, top, -0.25, V.wood.mid());
    for (let i = 0; i < 4; i++)
      k.box(0.5, 0.2, 0.02, 1.05, top + 0.14, -0.4 + i * 0.1, toon(i % 2 ? C.grey5 : C.wood7));
    k.cyl(0.08, 0.1, 0.12, 0.65, top, 0.35, toon(C.ink2), 8);
    k.box(0.5, 0.03, 0.03, 0.25, top + 0.04, 0.45, toon(C.ink3), { rot: [0, 0.4, 0] });
    k.add(new THREE.TorusGeometry(0.13, 0.025, 4, 12), -0.45, top + 0.04, 0.45, toon(C.brass2), {
      rot: [Math.PI / 2, 0, 0],
    });
    V.glass(k, 1.45, top, 0.35, C.brass2);
    k.spot("desk", 1.05, 2.0, 0.2, { reach: 2.8 });
    k.pop();
  }
  k.push(-6.6, 0, -6.4);
  P.swivelChair(k);
  k.pop();

  // lectern with the open volume
  {
    const x = -2.3;
    const z = -6.6;
    k.cyl(0.4, 0.48, 0.1, x, 0, z, V.wood.dark(), 8);
    k.cyl(0.1, 0.13, 1.45, x, 0.1, z, V.wood.mid(), 8);
    k.box(1.25, 0.1, 0.85, x, 1.55, z, V.wood.dark(), { rot: [0.35, 0, 0] });
    for (const s of [-1, 1])
      k.box(0.52, 0.09, 0.64, x + s * 0.27, 1.67, z + 0.02, toon(C.grey6), { rot: [0.35, 0, s * 0.05] });
    k.box(0.03, 0.1, 0.62, x, 1.7, z + 0.03, toon(C.red3), { rot: [0.35, 0, 0] });
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        k.box(0.36, 0.01, 0.02, x + s * 0.27, 1.86 - i * 0.045, z - 0.18 + i * 0.12, toon(C.grey3), {
          rot: [0.35, 0, 0],
          cast: false,
        });
    k.collide(x, z, 1.2, 0.9);
    k.spot("lectern", x, 2.3, z, { reach: 2.7 });
  }

  // armchairs and the decanter table
  k.push(-10.6, 0, -2.9, 0.75);
  V.clubChair(k);
  k.pop();
  k.push(-8.2, 0, -0.8, -2.5);
  V.clubChair(k);
  k.pop();
  k.push(-10.3, 0, -0.7);
  P.sideTable(k);
  V.bottle(k, -0.15, 1.35, -0.1, C.brass1, 0.34);
  V.glass(k, 0.2, 1.35, 0.15, C.brass2);
  V.glass(k, 0.3, 1.35, -0.18);
  k.pop();
  smoke.set(-10.6, 1.45, -0.45);
  k.box(0.24, 0.04, 0.24, -10.6, 1.35, -0.4, toon(C.grey2));
  k.push(-12.3, 0, -4.6);
  const fl = P.floorLamp(k);
  k.light({
    kind: "point",
    pos: [fl.x, fl.y, fl.z],
    color: "#ffc27a",
    intensity: 8,
    distance: 8,
    decay: 1.7,
    flicker: "bulb",
  });
  k.pop();
  k.spot("aldana_lib", -8.9, 0, -2.6, { reach: 2.9, face: 0.25 });

  V.put(k, "globe", -0.2, 0, -4.4, 0, () => V.globe(k), true);
  k.spot("globe", -0.2, 2.0, -4.4, { reach: 2.6 });

  // a vitrine of first editions in the middle of the room
  {
    const x = -2.8;
    const z = -0.7;
    const m = V.wood.dark();
    for (const sx of [-1.1, 1.1]) for (const sz of [-0.45, 0.45]) k.box(0.12, 1.05, 0.12, x + sx, 0, z + sz, m);
    k.box(2.4, 0.12, 1.1, x, 1.05, z, m, { worldUV: [1.5, 1.5] });
    k.box(2.2, 0.04, 0.9, x, 1.17, z, toon(C.red1), { cast: false });
    const covers = [C.red3, C.green3, C.blue2, C.brass1, C.red2];
    covers.forEach((c, i) => {
      const bx = x - 0.85 + i * 0.43;
      k.box(0.32, 0.07, 0.48, bx, 1.21, z, toon(c), { rot: [0, (i % 2 ? 1 : -1) * 0.12, 0] });
      k.box(0.18, 0.01, 0.12, bx, 1.29, z - 0.05, toon(C.brass3), { cast: false });
    });
    for (const sx of [-1.15, 1.15])
      for (const sz of [-0.5, 0.5]) k.box(0.05, 0.3, 0.05, x + sx, 1.17, z + sz, toon(C.brass2));
    for (const sz of [-0.5, 0.5]) k.box(2.34, 0.04, 0.05, x, 1.46, z + sz, toon(C.brass2));
    for (const sx of [-1.15, 1.15]) k.box(0.05, 0.04, 1.0, x + sx, 1.46, z, toon(C.brass2));
    k.collide(x, z, 2.4, 1.1);
    k.spot("vitrine", x, 1.9, z, { reach: 2.6 });
  }

  // piles of books on the floor, a second rug
  for (const [x, z, s] of [
    [-12.2, -7.4, 1],
    [-3.9, -8.3, 2],
    [0.9, -7.6, 3],
  ] as const) {
    for (let i = 0; i < 3 + (s % 2); i++)
      k.box(
        0.7 - i * 0.07,
        0.14,
        0.5,
        x + (i % 2) * 0.05,
        i * 0.14,
        z,
        toon([C.red2, C.green2, C.blue1, C.wood4][(i + s) % 4]),
        {
          rot: [0, (i - 1) * 0.2, 0],
        },
      );
    k.collide(x, z, 0.7, 0.5);
  }
  k.push(0.9, 0, 0.9);
  V.palm(k, 2);
  k.pop();
  k.collide(0.9, 0.9, 0.9, 0.9);

  // ---------------------------------------------------------------- bar corner
  const zb = -8.5;
  // back bar: mirror, pilasters, two glass shelves of bottles, the sign
  k.box(6.6, 2.45, 0.1, 6.8, 1.45, zb + 0.06, toon(C.brass1));
  k.panel(6.2, 2.25, 6.8, 2.67, zb + 0.12, tex(X.barMirror()));
  for (const x of [3.35, 10.25]) {
    k.box(0.34, 3.9, 0.34, x, 0, zb + 0.2, V.wood.dark(), { worldUV: [1.5, 1.5] });
    k.box(0.46, 0.16, 0.44, x, 3.9, zb + 0.2, toon(C.brass2));
  }
  const liquors = [C.brass1, C.green3, C.red3, C.wood5, C.blue2, C.brass2, C.green2];
  for (const [y, off] of [
    [1.75, 0],
    [2.65, 3],
  ]) {
    k.box(6.4, 0.06, 0.34, 6.8, y, zb + 0.3, toon(C.blue4));
    for (let i = 0; i < 12; i++) {
      if ((i + off) % 7 === 5) continue;
      V.bottle(
        k,
        3.95 + i * 0.52,
        y + 0.06,
        zb + 0.3,
        liquors[(i + off) % liquors.length],
        0.28 + ((i + off) % 3) * 0.06,
      );
    }
  }
  k.box(6.7, 1.45, 0.75, 6.8, 0, zb + 0.4, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.collide(6.8, zb + 0.4, 6.7, 0.8);
  k.push(6.8, 3.96, zb);
  P.framed(k, X.filete(), 5.5, 1.0);
  k.pop();

  // the counter
  {
    const x = 6.8;
    const z = -5.3;
    const w = 6;
    const m = V.wood.mid();
    k.box(w, 1.5, 0.9, x, 0, z, m, { worldUV: [1.5, 1.5] });
    k.box(w + 0.3, 0.14, 1.2, x, 1.5, z, V.wood.light(), { worldUV: [1.5, 1.5] });
    k.box(w + 0.32, 0.06, 1.22, x, 1.46, z, toon(C.brass1));
    for (let i = 0; i < 5; i++) {
      const px = x - w / 2 + 0.66 + i * 1.17;
      k.box(0.9, 1.0, 0.05, px, 0.28, z + 0.46, V.wood.dark(), { worldUV: [1.5, 1.5] });
      k.box(0.6, 0.7, 0.04, px, 0.43, z + 0.49, m, { worldUV: [1.5, 1.5] });
    }
    k.box(w, 0.07, 0.07, x, 0.22, z + 0.72, toon(C.brass2));
    for (const px of [x - 2.9, x, x + 2.9]) k.box(0.06, 0.06, 0.3, px, 0.22, z + 0.58, toon(C.brass1));
    k.collide(x, z, w + 0.3, 1.2);

    const top = 1.64;
    V.siphon(k, 4.4, top, z - 0.15);
    V.glass(k, 4.85, top, z + 0.2, C.blue5);
    V.bottle(k, 5.3, top, z - 0.3, C.wood5, 0.38);
    V.glass(k, 5.6, top, z + 0.1, C.brass2);
    // the framed photograph of the June evening
    k.push(6.7, top, z + 0.05, -0.12);
    k.box(0.92, 0.7, 0.08, 0, 0, 0, toon(C.grey5));
    k.panel(0.82, 0.6, 0, 0.35, 0.05, tex(X.barPhoto()));
    k.pop();
    // cash drawer, receipt spike, the matchbook jar
    k.box(0.8, 0.45, 0.6, 8.2, top, z - 0.15, toon(C.brass1));
    k.box(0.66, 0.2, 0.4, 8.2, top + 0.45, z - 0.2, toon(C.brass2), { rot: [-0.25, 0, 0] });
    k.cyl(0.1, 0.1, 0.04, 8.8, top, z + 0.15, toon(C.wood3), 8);
    k.box(0.02, 0.34, 0.02, 8.8, top, z + 0.15, toon(C.grey5));
    k.box(0.2, 0.02, 0.24, 8.8, top + 0.16, z + 0.15, toon(C.grey6), { rot: [0.1, 0.3, 0] });
    k.cyl(0.28, 0.28, 0.5, 9.45, top, z, toon(C.blue4, { opacity: 0.55, transparent: true }), 12, { cast: false });
    k.cyl(0.29, 0.29, 0.05, 9.45, top + 0.5, z, toon(C.grey3), 12);
    const books = [C.red4, C.blue3, C.grey6, C.green4, C.brass3, C.red3];
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      k.box(
        0.17,
        0.1,
        0.12,
        9.45 + Math.cos(a) * 0.1,
        top + 0.02 + i * 0.033,
        z + Math.sin(a) * 0.1,
        toon(books[i % books.length]),
        {
          rot: [0.3 * (i % 2), a, 0.2],
          cast: false,
        },
      );
    }
    k.cyl(0.16, 0.14, 0.05, 7.5, top, z + 0.2, toon(C.grey2), 10);
  }
  k.spot("photo", 6.7, 2.6, -5.1, { reach: 2.9 });
  k.spot("matchjar", 9.45, 2.4, -5.1, { reach: 2.7 });
  k.spot("bartender", 8.1, 0, -6.75, { reach: 3.6, face: -0.15 });
  for (const x of [4.6, 6.4]) {
    V.put(k, "barStool", x, 0, -4.05, 0, () => V.stool(k), true);
  }
  V.put(k, "barStool", 9.2, 0, -3.8, 0.3, () => V.stool(k), true);

  // an upright piano beside the back bar
  V.put(
    k,
    "piano",
    11.6,
    0,
    -7.8,
    0,
    () => {
      const m = V.wood.dark();
      k.box(2.4, 2.1, 0.7, 0, 0, -0.15, m, { worldUV: [1.5, 1.5] });
      k.box(2.5, 0.1, 0.8, 0, 2.1, -0.15, toon(C.wood3));
      k.box(2.2, 0.12, 0.5, 0, 1.05, 0.4, m);
      k.box(2.0, 0.04, 0.26, 0, 1.17, 0.45, toon(C.grey6));
      for (let i = 0; i < 17; i++)
        if (i % 7 !== 2 && i % 7 !== 6) k.box(0.05, 0.05, 0.15, -0.94 + i * 0.118, 1.19, 0.39, toon(C.ink1));
      for (const s of [-1, 1]) k.box(0.14, 1.05, 0.14, s * 1.08, 0, 0.55, m);
      k.box(1.4, 0.55, 0.05, 0, 1.4, 0.22, toon(C.wood2));
      k.box(0.5, 0.4, 0.03, 0, 1.5, 0.3, toon(C.grey5), { rot: [-0.15, 0, 0] });
    },
    true,
  );
  k.box(0.3, 0.3, 0.3, 11.0, 2.2, -8.0, toon(C.brass2));
  k.cyl(0.04, 0.04, 0.3, 12.3, 2.2, -8.0, toon(C.brass1), 6);
  k.box(0.2, 0.2, 0.2, 12.3, 2.5, -8.0, glow(C.light, 2), { cast: false });
  k.spot("piano", 11.6, 2.4, -7.2, { reach: 2.9 });

  // café table by the front, chairs, gramophone, coats
  // a walnut top, so the candle has something darker than itself to stand on
  k.push(8.6, 0, -0.6);
  V.pedestalTable(k);
  k.pop();
  V.glass(k, 8.3, 1.36, -0.45, C.wood5);
  k.cyl(0.14, 0.14, 0.02, 8.9, 1.36, -0.8, toon(C.grey5), 10);
  k.cyl(0.09, 0.07, 0.11, 8.9, 1.38, -0.8, toon(C.grey6), 8);
  k.box(0.46, 0.02, 0.32, 8.45, 1.36, -0.85, toon(C.grey4), { rot: [0, 0.5, 0] });
  // a second table, its chair left pushed out
  k.push(4.9, 0, 0.9);
  V.pedestalTable(k);
  k.pop();
  V.glass(k, 4.75, 1.36, 0.8, C.red4);
  V.bottle(k, 5.1, 1.36, 1.0, C.green3, 0.34);
  V.put(k, "cafeChair", 6.1, 0, 1.2, -Math.PI / 2 - 0.4, () => V.cafeChair(k), true);
  V.put(k, "cafeChair", 7.4, 0, -0.5, Math.PI / 2, () => V.cafeChair(k), true);
  V.put(k, "cafeChair", 9.8, 0, -0.9, -Math.PI / 2 + 0.2, () => V.cafeChair(k), true);
  k.push(3.4, 0, -7.2);
  P.sideTable(k);
  k.box(0.75, 0.24, 0.75, 0, 1.35, 0, V.wood.mid());
  k.cyl(0.3, 0.3, 0.03, 0, 1.59, 0, toon(C.ink1), 14);
  k.cyl(0.07, 0.07, 0.035, 0, 1.6, 0, toon(C.red4), 8);
  k.add(
    new THREE.ConeGeometry(0.34, 0.75, 10, 1, true),
    0.12,
    2.06,
    -0.12,
    toon(C.brass2, { side: THREE.DoubleSide }),
    {
      rot: [Math.PI * 0.8, 0, -0.4],
    },
  );
  k.pop();
  k.push(12.3, 0, 1.6);
  P.coatRack(k);
  k.pop();
  k.push(3.1, 0, 1.6);
  V.palm(k, 0.4);
  k.pop();
  k.collide(3.1, 1.6, 0.9, 0.9);
  k.decal(3.4, 2.4, 8.6, 0.012, -0.6, tex(rugTexture(3.4, 2.4, "navy")));
  k.push(2.75, 0, -7.9);
  P.umbrellaStand(k);
  k.pop();
  for (const x of [2.85, 10.9]) {
    k.push(x, 3.3, zb);
    const s = P.sconce(k);
    k.light({
      kind: "point",
      pos: [s.x, s.y, s.z + 0.2],
      color: "#ffcf8a",
      intensity: 5,
      distance: 7,
      decay: 1.6,
      flicker: "bulb",
    });
    k.pop();
  }
  k.push(12.5, 3.2, zb + 0.05);
  P.wallClock(k);
  k.pop();
  // a little shelf of Aldana's bar books on the right wall
  k.box(0.4, 0.08, 2.2, 12.8, 2.4, -2.8, V.wood.dark());
  k.box(0.3, 0.5, 2.0, 12.82, 2.48, -2.8, tex(booksTexture(2, 0.5, 19)));
  k.spot("aldana_bar", 10.4, 0, -4.7, { reach: 2.9, face: -0.7 });

  k.light({ kind: "point", pos: [6.8, 3.6, -5.6], color: "#ffd59a", intensity: 12, distance: 10, decay: 1.5 });
  // cold street light through the unseen front windows of the bar
  k.light({ kind: "point", pos: [8.5, 3.0, 2.8], color: "#8ab4ff", intensity: 6, distance: 9, decay: 1.4 });
  // a candle on the café table, and the glow of the chandelier that the cutaway removed
  k.cyl(0.04, 0.04, 0.22, 8.6, 1.36, -0.3, toon(C.grey6), 6);
  k.box(0.07, 0.11, 0.07, 8.6, 1.58, -0.3, glow(C.brass3, 2.2), { cast: false });
  k.light({
    kind: "point",
    pos: [8.6, 3.5, 0.4],
    color: "#ffc27a",
    intensity: 4,
    distance: 7,
    decay: 1.5,
    flicker: "bulb",
    seed: 7,
  });
  k.light({ kind: "point", pos: [-6.4, 4.2, -2.4], color: "#ffcf8a", intensity: 12, distance: 11, decay: 1.4 });
  k.light({
    kind: "point",
    pos: [fire.x, fire.y, fire.z],
    color: "#ff8a45",
    intensity: 8,
    distance: 7,
    decay: 1.6,
    flicker: "bulb",
    seed: 4,
  });
  // winter moonlight through the iron grille
  const winC = new THREE.Vector3(-2.3, 2.6, zl);
  const dir = new THREE.Vector3(-0.3, -Math.sin(0.5), Math.cos(0.5)).normalize();
  k.lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: "#9fbde0",
    intensity: 6,
    distance: 0,
    decay: 0,
    angle: 0.14,
    shadow: true,
  });
  k.lights.push({
    kind: "point",
    pos: new THREE.Vector3(-2.3, 3.2, zl - 1.4),
    color: "#39d0c8",
    intensity: 3,
    distance: 7,
    decay: 1.4,
    flicker: "neon",
    seed: 13,
  });

  const group = k.build();
  group.add(...flames);

  return {
    group,
    animate: (t) =>
      flames.forEach((f, i) => {
        f.scale.y = 0.85 + 0.25 * Math.sin(t * (7 + i * 2.3) + i * 4) * Math.sin(t * 3.1 + i);
      }),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: -10.5, z: 0.9, yaw: Math.PI * 0.8 } },
    cameraBounds: { minX: -4.5, maxX: 4.5, minZ: -5.4, maxZ: -3 },
    ambience: "buenos",
    fill: { sky: "#556394", ground: "#33202a", intensity: 3.8 },
    occluders: [{ pos: new THREE.Vector3(-5.5, 10, -10.35), size: new THREE.Vector3(16.4, 10.8, 0.7) }],
    dust: [{ min: new THREE.Vector3(-4, 0.4, -9.5), max: new THREE.Vector3(-0.5, 3.4, -4), count: 30, color: C.blue3 }],
    smoke: [smoke],
  };
};
