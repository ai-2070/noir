/**
 * Tokyo, August. Two dioramas: the president's office of Ito's firm in
 * Marunouchi, behind the lift hall and the desks of the staff, and, as the `tea`
 * variant, a tea room of four and a half mats in its garden behind Shibuya. What
 * they were checked against is in docs/reference/tokyo.md, "Reference pass".
 * OWNER: the Tokyo lane.
 */
import * as THREE from "three";
import type { SetBuilder, SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { NO_OUTLINE } from "../engine/layers";
import { C } from "../engine/palette";
import { booksTexture, paperTexture, rng, TPU } from "../engine/textures";
import { sinceCue, wind } from "../engine/weather";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";
import * as X from "./tokyo-textures";
import * as V from "./villa-kit";

const FRONT = 3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

// ---------------------------------------------------------------------------
// Marunouchi
// ---------------------------------------------------------------------------

/** A plate or board flat on a wall facing the camera, its foot at y. */
function wallPlate(k: Kit, map: THREE.Texture, x: number, y: number, z: number, scale = 1, lit = 0) {
  const { width, height } = map.image as { width: number; height: number };
  const w = (width / TPU) * scale;
  const h = (height / TPU) * scale;
  k.box(w + 0.08, h + 0.08, 0.05, x, y - 0.04, z + 0.02, toon(C.ink3), { cast: false });
  k.panel(
    w,
    h,
    x,
    y + h / 2,
    z + 0.055,
    toon("#ffffff", { map, emissive: lit ? C.grey2 : C.ink2, emissiveIntensity: lit || 1 }),
  );
}

/** Lettering on a wall, tipped back so that the play camera can read it. */
function plate(
  k: Kit,
  map: THREE.Texture,
  x: number,
  y: number,
  z: number,
  opts: { lit?: boolean; scale?: number } = {},
) {
  k.push(x, y, z);
  signPlate(k, map, opts);
  k.pop();
}

/** The lift: steel doors standing half open in the back wall, the car lit behind them. */
function lift(k: Kit, x: number, z: number, h: number) {
  const w = 2.4;
  const steel = toon(C.grey4);
  // the car, seen through the gap
  k.panel(w, h, x, h / 2, z - 0.62, toon(C.wood6, { emissive: C.wood4 }));
  k.box(w, 0.16, 0.1, x, 1.35, z - 0.56, toon(C.grey5));
  k.decal(w, 0.7, x, 0.02, z - 0.35, toon(C.wood5, { emissive: C.wood2 }));
  for (const s of [-1, 1]) {
    k.box(0.72, h, 0.1, x + s * (w / 2 - 0.36), 0, z - 0.22, steel);
    k.box(0.06, h, 0.12, x + s * (w / 2 - 0.72), 0, z - 0.21, toon(C.grey6), { cast: false });
    k.box(0.2, h + 0.2, 0.2, x + s * (w / 2 + 0.1), 0, z + 0.02, toon(C.grey2));
  }
  k.box(w + 0.4, 0.24, 0.2, x, h, z + 0.02, toon(C.grey2));
  k.box(w, 0.03, 0.24, x, 0, z - 0.1, toon(C.brass2), { cast: false });
  // which floor it is at, and the button
  k.push(x, h + 0.24, z + 0.02);
  signPlate(k, plateTexture("8F", C.neonTealLt, C.ink1), { lit: true });
  k.pop();
  k.box(0.26, 0.5, 0.05, x + w / 2 + 0.5, 1.35, z + 0.03, steel);
  k.box(0.12, 0.12, 0.04, x + w / 2 + 0.5, 1.62, z + 0.07, glow(C.brass3, 1.7), { cast: false });
  // its light on the stone
  k.decal(1.1, 1.6, x, 0.016, z + 0.8, toon(C.skin0, { emissive: C.wood3 }));
  k.light({
    kind: "point",
    pos: [x, 2.0, z + 0.5],
    color: "#ffd59a",
    intensity: 9,
    distance: 5.5,
    decay: 1.5,
    flicker: "bulb",
    seed: 8,
  });
}

/** A clerk's chair, pushed in or left turned. Front toward +Z. */
function clerkChair(k: Kit, color: string) {
  const m = toon(color);
  k.cyl(0.06, 0.06, 0.7, 0, 0.16, 0, toon(C.grey2), 6);
  k.box(0.9, 0.08, 0.1, 0, 0.1, 0, toon(C.ink2));
  k.box(0.1, 0.08, 0.9, 0, 0.1, 0, toon(C.ink2));
  k.box(0.86, 0.16, 0.8, 0, 0.84, 0, m);
  k.box(0.8, 0.72, 0.14, 0, 1.2, -0.42, m);
  k.box(0.1, 0.4, 0.08, 0, 0.95, -0.46, toon(C.ink2));
}

/** One steel desk of an island, its back edge on the seam at z = 0, its owner at +Z. */
function clerkDesk(k: Kit, w: number, seed: number) {
  const r = rng(seed);
  const d = 1.15;
  const top = 1.3;
  k.box(w - 0.03, 0.09, d, 0, top - 0.09, d / 2, toon(C.grey4));
  k.box(w - 0.1, 0.5, 0.05, 0, top - 0.6, 0.12, toon(C.grey2));
  k.box(0.62, top - 0.12, d - 0.1, w / 2 - 0.36, 0, d / 2, toon(C.grey3));
  for (let i = 0; i < 3; i++)
    k.box(0.36, 0.05, 0.03, w / 2 - 0.36, 0.3 + i * 0.36, d - 0.03, toon(C.grey5), { cast: false });
  k.box(0.07, top - 0.1, d - 0.2, -w / 2 + 0.08, 0, d / 2, toon(C.grey2));
  // a dark screen and its keyboard, or a heap where they should be
  if (seed % 3) {
    k.box(0.72, 0.5, 0.07, -0.28, top + 0.18, 0.34, toon(C.ink2));
    k.box(0.62, 0.4, 0.02, -0.28, top + 0.23, 0.385, toon(C.blue0, { emissive: C.ink2 }), { cast: false });
    k.box(0.26, 0.18, 0.2, -0.28, top, 0.32, toon(C.grey1));
    k.box(0.62, 0.04, 0.22, -0.28, top, 0.78, toon(C.grey5), { cast: false });
  }
  // files standing along the seam, papers beside them
  const inks = [C.blue2, C.grey5, C.red3, C.green3, C.grey4, C.brass1];
  for (let x = 0.2; x < w / 2 - 0.12;) {
    const t = 0.09 + r() * 0.08;
    k.box(t, 0.4 + r() * 0.12, 0.36, x + t / 2, top, 0.24, toon(inks[Math.floor(r() * inks.length)]!));
    x += t + 0.01;
  }
  for (let i = 0; i < 3; i++)
    k.box(0.38, 0.04 + r() * 0.05, 0.5, 0.5 + r() * 0.1, top + i * 0.06, 0.76, toon(i % 2 ? C.grey5 : C.grey6), {
      rot: [0, (r() - 0.5) * 0.5, 0],
      cast: false,
    });
}

/** A grey steel cabinet with sliding glass doors over solid ones, along local X, front toward +Z. */
function steelCabinet(k: Kit, w: number, seed: number, h = 3.1) {
  const d = 0.72;
  k.box(w, h, d, 0, 0, 0, toon(C.grey3));
  k.box(w + 0.04, 0.06, d + 0.04, 0, h, 0, toon(C.grey4));
  k.panel(w - 0.14, h * 0.52, 0, h * 0.7, d / 2 + 0.01, tex(booksTexture(w - 0.14, h * 0.52, seed)));
  k.box(w - 0.1, 0.05, 0.05, 0, h * 0.42, d / 2, toon(C.grey5), { cast: false });
  for (const x of [-w / 2 + 0.04, 0, w / 2 - 0.04])
    k.box(0.06, h - 0.1, 0.04, x, 0.05, d / 2 + 0.01, toon(C.grey4), { cast: false });
  k.collide(0, 0, w, d);
}

/**
 * A seat of the reception set: square leather, low, with the white cotton cover
 * over the top of the back and along the arms. `w` across, front toward +Z.
 */
function setSeat(k: Kit, w: number, places: number) {
  const hide = toon(C.wood3);
  const dark = toon(C.wood1);
  const lace = toon(C.grey6);
  k.box(w, 0.42, 1.5, 0, 0.14, 0, dark);
  for (let i = 0; i < places; i++) {
    const pw = (w - 0.56) / places;
    k.box(pw - 0.05, 0.24, 1.1, -w / 2 + 0.28 + pw * (i + 0.5), 0.56, 0.16, hide);
  }
  k.box(w - 0.1, 1.1, 0.34, 0, 0.5, -0.58, hide);
  // the cover hangs down the front and the back of the head, scalloped at its edge
  k.box(w - 0.16, 0.05, 0.4, 0, 1.6, -0.58, lace);
  k.box(w - 0.16, 0.46, 0.03, 0, 1.16, -0.4, lace, { cast: false });
  k.box(w - 0.16, 0.5, 0.03, 0, 1.12, -0.77, lace, { cast: false });
  for (const s of [-1, 1]) {
    k.box(0.28, 0.62, 1.44, s * (w / 2 - 0.14), 0.4, 0.02, hide);
    k.box(0.32, 0.04, 0.8, s * (w / 2 - 0.14), 1.02, 0.3, lace, { cast: false });
  }
  k.collide(0, 0, w, 1.5);
}

/** Ito's cabinet: glass doors, five shelves, every book the same distance from the next. */
function glassCabinet(k: Kit, w: number, h: number) {
  const d = 0.8;
  const m = V.wood.dark();
  k.box(w, h, 0.08, 0, 0, -d / 2 + 0.04, toon(C.wood1));
  for (const s of [-1, 1]) k.box(0.14, h, d, s * (w / 2 - 0.07), 0, 0, m, { worldUV: [1.5, 1.5] });
  k.box(w, 0.8, d, 0, 0, 0, m, { worldUV: [1.5, 1.5] });
  for (const s of [-1, 1]) k.box(w / 2 - 0.2, 0.56, 0.04, s * (w / 4 - 0.01), 0.12, d / 2, toon(C.wood3));
  k.box(w + 0.14, 0.14, d + 0.1, 0, h, 0, toon(C.wood3));
  const gap = (h - 0.95) / 5;
  const inks = [C.red3, C.green3, C.blue2, C.brass1, C.red2, C.grey4, C.blue1, C.wood6];
  const n = 8;
  for (let row = 0; row < 5; row++) {
    const y = 0.86 + row * gap;
    k.box(w - 0.2, 0.05, d - 0.1, 0, y - 0.03, 0, toon(C.wood4));
    for (let i = 0; i < n; i++) {
      // the place nobody has tried to hide
      if (row === 2 && i === 4) {
        k.box(0.3, 0.02, 0.3, -w / 2 + 0.36 + i * ((w - 0.72) / (n - 1)), y + 0.03, 0.12, toon(C.red2), {
          cast: false,
        });
        continue;
      }
      const c = inks[(row * 3 + i) % inks.length]!;
      const x = -w / 2 + 0.36 + i * ((w - 0.72) / (n - 1));
      k.box(0.16, gap * 0.66, 0.36, x, y + 0.02, 0.1, toon(c, { emissive: C.ink2 }), { cast: false });
      k.box(0.17, 0.05, 0.01, x, y + gap * 0.42, 0.285, toon(C.brass3), { cast: false });
    }
  }
  k.box(w - 0.3, 0.05, 0.06, 0, h - 0.1, d / 2 - 0.1, glow(C.skin1, 1.8), { cast: false });
  for (const s of [-1, 1]) {
    k.box(
      w / 2 - 0.12,
      h - 0.95,
      0.02,
      s * (w / 4 - 0.02),
      0.84,
      d / 2,
      toon(C.blue4, { transparent: true, opacity: 0.05 }),
      {
        cast: false,
      },
    );
    k.box(0.05, h - 0.9, 0.05, s * 0.04, 0.82, d / 2 + 0.01, toon(C.wood3), { cast: false });
  }
  k.box(0.05, 0.2, 0.04, 0.1, 2.1, d / 2 + 0.05, toon(C.brass3), { cast: false });
  k.collide(0, 0, w, d);
}

/** Where the glazed partition stands between the staff and the president. */
const PART = -3.5;

function officeSet(): SetDef {
  const k = new Kit();
  const { mats, wall, cap, backWall, floor, frontRail } = shell(k);
  const plain = tex(X.officeWall());
  const panels = tex(X.panelWall());
  const zb = -9;
  const hall = -6.5;

  floor(-12 - T, PART, zb - T, hall, tex(X.liftStone()), 3);
  floor(-12 - T, PART, hall, FRONT, tex(X.carpetTiles()), 2);
  floor(PART, 12 + T, zb - T, FRONT, tex(X.pileCarpet()), 3);
  k.box(PART + 12, 0.03, 0.08, (PART - 12) / 2, 0, hall, toon(C.grey3), { cast: false });

  const LIFT = { x: -9.8, h: 3.3 };
  const WIN = { a: 0.9, b: 7.3, y0: 1.1, y1: 4.2 };
  backWall(-12 - T, PART, zb, plain, { a: LIFT.x - 1.2, b: LIFT.x + 1.2, y0: 0.01, y1: LIFT.h });
  backWall(PART, 12 + T, zb, panels, WIN);
  wall(-12 - T, -12, zb, FRONT, plain);
  cap(-12 - T, -12, zb, FRONT);
  wall(12, 12 + T, zb, FRONT, panels);
  cap(12, 12 + T, zb, FRONT);
  frontRail(-12, 12, FRONT);

  // ------------------------------------------------------------ the lift hall
  lift(k, LIFT.x, zb, LIFT.h);
  k.spot("exit", LIFT.x, 1.6, zb + 0.9, { reach: 2.6 });
  plate(k, X.exitSign(), -7.95, 3.4, zb, { lit: true });
  // the extinguisher in its corner, with its word on it
  k.cyl(0.2, 0.2, 0.9, -7.9, 0.1, zb + 0.32, toon(C.red4), 10);
  k.cyl(0.08, 0.14, 0.16, -7.9, 1.0, zb + 0.32, toon(C.ink2), 8);

  // who is where today, and the firm's calendar
  wallPlate(k, X.planBoard(), -5.35, 1.55, zb, 1);
  plate(k, X.plate("予定表", C.ink3, C.grey6), -5.3, 3.62, zb);
  k.box(3.4, 0.07, 0.18, -5.35, 1.44, zb + 0.1, toon(C.grey5), { cast: false });
  k.collide(-7.8, zb + 0.3, 0.7, 0.6);
  k.push(-11.45, 0, zb + 0.9);
  P.umbrellaStand(k);
  k.pop();

  // --------------------------------------------------- the staff, gone home
  // four desks pushed face to face
  const isle = { x: -9.2, z: -1.6, w: 1.85 };
  for (const [i, s] of [-1, 1].entries()) {
    k.push(isle.x + (s * isle.w) / 2, 0, isle.z);
    clerkDesk(k, isle.w, 31 + i);
    k.pop();
    k.push(isle.x + (s * isle.w) / 2, 0, isle.z, Math.PI);
    clerkDesk(k, isle.w, 34 + i);
    k.pop();
  }
  k.collide(isle.x, isle.z, isle.w * 2, 2.3);
  for (const [x, z, a, c] of [
    [-10.1, -0.05, Math.PI, C.blue1],
    [-8.1, 0.25, Math.PI - 0.5, C.blue1],
    [-10.2, -3.2, 0.1, C.blue1],
    [-8.3, -3.15, 0, C.blue1],
  ] as const) {
    k.push(x, 0, z, a);
    clerkChair(k, c);
    k.pop();
  }
  k.collide(isle.x, isle.z - 1.6, isle.w * 2, 0.8);
  k.collide(isle.x, isle.z + 1.6, isle.w * 2, 0.9);
  // steel cabinets down the side, boxes of files on top
  for (const [z, seed] of [
    [-4.9, 41],
    [-2.7, 42],
    [-0.5, 43],
  ] as const) {
    k.push(-11.62, 0, z, Math.PI / 2);
    steelCabinet(k, 2.15, seed);
    for (const [dx, c] of [
      [-0.6, C.wood6],
      [0.35, C.wood5],
    ] as const)
      k.box(0.8, 0.4, 0.56, dx, 3.16, 0, toon(c), { rot: [0, dx * 0.2, 0] });
    k.pop();
  }
  // the copier, the one everybody queues for
  k.push(-10.9, 0, 1.75);
  k.box(1.7, 1.5, 1.2, 0, 0, 0, toon(C.grey4));
  k.box(1.74, 0.1, 1.24, 0, 1.5, 0, toon(C.grey5));
  k.box(1.5, 0.14, 1.0, -0.05, 1.6, -0.05, toon(C.grey3));
  k.box(0.7, 0.03, 0.3, 0.3, 1.61, 0.5, toon(C.ink3), { cast: false });
  k.box(0.2, 0.02, 0.12, 0.45, 1.64, 0.5, glow(C.neonTeal, 1.2), { cast: false });
  for (const y of [0.25, 0.6, 0.95]) k.box(1.5, 0.04, 0.03, 0, y, 0.61, toon(C.grey2), { cast: false });
  k.box(0.6, 0.05, 0.8, -1.05, 1.0, 0, toon(C.grey5));
  k.collide(0, 0, 1.9, 1.3);
  k.pop();
  // the tea corner on a low cupboard: hot-water pot, cups upside down on a tray
  k.box(2.4, 1.15, 0.8, -7.9, 0, 2.35, toon(C.grey3));
  k.box(2.46, 0.06, 0.86, -7.9, 1.15, 2.35, toon(C.wood6));
  k.cyl(0.28, 0.3, 0.6, -8.6, 1.2, 2.3, toon(C.grey6), 12);
  k.cyl(0.2, 0.26, 0.14, -8.6, 1.8, 2.3, toon(C.ink4), 12);
  k.box(0.9, 0.04, 0.56, -7.5, 1.21, 2.35, toon(C.wood2));
  for (let i = 0; i < 6; i++)
    k.cyl(
      0.08,
      0.1,
      0.15,
      -7.8 + (i % 3) * 0.28,
      1.25,
      2.22 + Math.floor(i / 3) * 0.24,
      toon(i % 2 ? C.blue4 : C.grey6),
      8,
    );
  k.collide(-7.9, 2.35, 2.5, 0.9);

  // the secretary, by the president's door: telephone, call log, one lamp on
  k.push(-5.0, 0, -0.9);
  k.box(2.3, 0.1, 1.25, 0, 1.28, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  k.box(2.2, 1.1, 0.06, 0, 0.14, 0.5, toon(C.grey3));
  for (const s of [-1, 1]) k.box(0.08, 1.28, 1.15, s * 1.08, 0, 0, toon(C.grey2));
  k.collide(0, 0, 2.3, 1.25);
  k.box(0.8, 0.56, 0.07, -0.62, 1.56, -0.25, toon(C.ink2));
  k.box(0.7, 0.46, 0.02, -0.62, 1.61, -0.29, toon(C.ink3), { cast: false });
  k.box(0.26, 0.2, 0.2, -0.62, 1.38, -0.25, toon(C.grey1));
  V.put(k, "deskPhone", 0.72, 1.38, -0.2, 0, () => {
    k.box(0.55, 0.14, 0.45, 0, 0, 0, toon(C.ink3));
    k.box(0.5, 0.1, 0.14, 0, 0.14, -0.12, toon(C.ink4));
  });
  k.box(0.05, 0.03, 0.05, 0.95, 1.62, -0.1, glow(C.red5, 2.4), { cast: false });
  // the log, open, one line underscored
  for (const s of [-1, 1]) k.box(0.4, 0.05, 0.55, 0.12 + s * 0.21, 1.38, 0.24, toon(C.grey6));
  for (let i = 0; i < 5; i++) k.box(0.3, 0.01, 0.03, -0.09, 1.432, 0.06 + i * 0.09, toon(C.grey2), { cast: false });
  k.box(0.32, 0.012, 0.035, 0.34, 1.434, 0.24, toon(C.red4), { cast: false });
  k.push(-0.98, 1.38, 0.3, 0.7);
  P.deskLamp(k);
  k.pop();
  k.light({ kind: "point", pos: [-0.3, 2.5, 0.5], color: "#ffe2b0", intensity: 6, distance: 5, decay: 1.6 });
  k.spot("phone", 0.5, 2.0, 0.1, { reach: 2.8 });
  k.pop();
  k.push(-4.9, 0, -2.25, 0.25);
  clerkChair(k, C.red2);
  k.pop();

  // ------------------------------------------ the partition and its open door
  {
    const door = { a: -5.4, b: -2.7 };
    const post = toon(C.grey4);
    const pane = toon(C.blue4, { transparent: true, opacity: 0.22, emissive: C.blue0 });
    for (const [z0, z1] of [
      [zb, door.a],
      [door.b, FRONT],
    ] as const) {
      const d = z1 - z0;
      const cz = (z0 + z1) / 2;
      k.box(0.16, 1.5, d, PART, 0, cz, toon(C.grey3));
      k.box(0.2, 0.08, d, PART, 1.5, cz, post);
      k.box(0.05, 2.1, d, PART, 1.58, cz, pane, { cast: false });
      k.box(0.2, 0.14, d, PART, 3.66, cz, post);
      const n = Math.max(1, Math.round(d / 1.6));
      for (let i = 0; i <= n; i++) k.box(0.2, 3.7, 0.12, PART, 0, z0 + 0.06 + ((d - 0.12) * i) / n, post);
      k.collide(PART, cz, 0.3, d);
    }
    k.box(0.2, 0.14, door.b - door.a, PART, 3.66, (door.a + door.b) / 2, post);
    // the leaf stands open into the staff's side, so its plate can be read
    const lx = PART - 1.35;
    const lz = door.a - 0.08;
    k.box(2.6, 3.5, 0.1, lx, 0, lz, V.wood.mid(), { worldUV: [1.5, 1.5] });
    k.box(1.9, 0.9, 0.02, lx, 2.3, lz + 0.06, toon(C.skin0, { emissive: C.wood3 }), { cast: false });
    k.box(0.06, 0.4, 0.12, lx - 1.16, 1.4, lz + 0.08, toon(C.brass3), { cast: false });
    plate(k, X.plate("社長室", C.ink1, C.grey6), lx - 0.25, 1.5, lz + 0.02);
    k.collide(lx, lz, 2.6, 0.2);
  }

  // ------------------------------------------------------- the president's room
  // the window over the station square, its blind drawn most of the way up
  {
    const { a, b, y0, y1 } = WIN;
    const w = b - a;
    const cx = (a + b) / 2;
    k.add(new THREE.PlaneGeometry(w, y1 - y0), cx, (y0 + y1) / 2, zb - 0.08, X.stationView(w, y1 - y0), {
      cast: false,
    });
    k.box(w + 0.2, 0.14, 0.34, cx, y0 - 0.1, zb + 0.04, mats.trim);
    k.box(w + 0.2, 0.2, 0.26, cx, y1 - 0.02, zb + 0.05, toon(C.grey2));
    for (const x of [a, a + w / 3, a + (2 * w) / 3, b]) k.box(0.09, y1 - y0, 0.1, x, y0, zb - 0.02, toon(C.ink3));
    const slat = toon(C.grey2);
    for (let y = 3.86; y < 4.18; y += 0.13) k.box(w - 0.06, 0.06, 0.08, cx, y, zb + 0.04, slat, { cast: false });
    k.box(w - 0.02, 0.09, 0.12, cx, 3.76, zb + 0.06, toon(C.grey3), { cast: false });
    for (const x of [a + 0.4, b - 0.4]) k.box(0.03, 1.3, 0.03, x, 2.5, zb + 0.12, toon(C.grey3), { cast: false });
    k.spot("window", a + 1.0, 2.6, zb + 0.5, { reach: 3.2 });
  }

  // the desk: heavy, panelled, and on it one thing
  {
    const x = 4.2;
    const z = -5.2;
    const top = 1.5;
    k.box(4.8, 0.16, 2.0, x, top - 0.16, z, V.wood.mid(), { worldUV: [1.5, 1.5] });
    k.box(4.86, 0.05, 2.06, x, top - 0.2, z, toon(C.wood5));
    for (const s of [-1, 1]) k.box(1.2, top - 0.2, 1.8, x + s * 1.7, 0, z, V.wood.dark(), { worldUV: [1.5, 1.5] });
    k.box(2.4, 1.0, 0.1, x, 0.3, z + 0.7, V.wood.dark(), { worldUV: [1.5, 1.5] });
    for (const dx of [-1.7, 0, 1.7]) {
      k.box(0.96, 0.05, 0.03, x + dx, 1.05, z + (dx ? 0.91 : 0.76), toon(C.wood5), { cast: false });
      k.box(0.96, 0.05, 0.03, x + dx, 0.35, z + (dx ? 0.91 : 0.76), toon(C.wood5), { cast: false });
    }
    k.collide(x, z, 4.8, 2.0);
    // the empty case: olive leather, red velvet, a hollow the size of a book
    const cx = x + 0.35;
    const cz = z + 0.2;
    const hide = toon(C.green3, { emissive: C.green0 });
    k.box(1.3, 0.2, 0.95, cx, top, cz, hide);
    k.box(1.1, 0.03, 0.75, cx, top + 0.2, cz, toon(C.red3), { cast: false });
    k.box(0.72, 0.03, 0.52, cx, top + 0.215, cz, toon(C.red1), { cast: false });
    k.box(1.3, 0.14, 0.9, cx, top + 0.34, cz - 0.66, hide, { rot: [1.2, 0, 0] });
    k.box(1.1, 0.04, 0.72, cx, top + 0.39, cz - 0.59, toon(C.red2), { rot: [1.2, 0, 0], cast: false });
    k.box(0.4, 0.05, 0.2, cx, top + 0.43, cz - 0.56, toon(C.grey6), { rot: [1.2, 0, 0], cast: false });
    for (const s of [-1, 1]) k.box(0.1, 0.06, 0.06, cx + s * 0.38, top + 0.14, cz + 0.48, toon(C.brass3));
    k.spot("case", cx, 2.2, cz, { reach: 3.0 });
    // his chair
    k.box(1.3, 0.22, 1.05, x - 0.2, 0.86, -6.9, toon(C.ink3));
    k.box(1.36, 1.9, 0.24, x - 0.2, 1.0, -7.46, toon(C.ink3));
    k.box(1.1, 0.4, 0.06, x - 0.2, 2.4, -7.32, toon(C.grey6), { cast: false });
    for (const s of [-1, 1]) k.box(0.14, 0.12, 0.9, x - 0.2 + s * 0.68, 1.35, -6.95, toon(C.ink4));
    k.box(0.14, 0.86, 0.14, x - 0.2, 0, -6.9, toon(C.grey3));
    k.spot("ito", x - 0.2, 0, -6.8, { reach: 3.7 });
    // the lamp that stays on over the case: a stand by the desk, a long arm
    const lx = x + 2.85;
    const lz = cz;
    k.cyl(0.42, 0.46, 0.1, lx, 0, lz, toon(C.ink2), 14);
    k.box(0.1, 4.4, 0.1, lx, 0.1, lz, toon(C.brass1));
    k.box(lx - cx, 0.09, 0.09, (lx + cx) / 2, 4.42, cz, toon(C.brass1), { cast: false });
    k.add(
      new THREE.CylinderGeometry(0.16, 0.5, 0.36, 14, 1, true),
      cx,
      4.24,
      cz,
      toon(C.green3, { side: THREE.DoubleSide }),
      {
        cast: false,
      },
    );
    k.sphere(0.12, cx, 4.08, cz, glow(C.light, 2.6), { cast: false });
    k.collide(lx, lz, 0.7, 0.7);
    k.light({
      kind: "point",
      pos: [cx, 3.6, cz + 0.1],
      color: "#ffe2b0",
      intensity: 15,
      distance: 8,
      decay: 1.6,
      shadow: true,
    });
  }

  // the old pine on its stand, under the framed writing
  k.push(-1.3, 0, zb + 0.62);
  k.box(3.1, 1.15, 0.9, 0, 0, 0, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.box(3.2, 0.08, 1.0, 0, 1.15, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  for (const dx of [-1.03, 0, 1.03]) k.box(0.92, 0.8, 0.03, dx, 0.18, 0.46, toon(C.wood3), { cast: false });
  V.put(k, "bonsai", -0.2, 1.23, 0, 0, () => {
    k.box(0.9, 0.18, 0.55, 0, 0, 0, toon(C.blue2));
    k.cyl(0.07, 0.12, 0.35, -0.1, 0.18, 0, toon(C.wood3), 6, { rot: [0, 0, -0.35] });
    k.sphere(0.34, 0, 0.7, 0, toon(C.green3), { squash: [1.3, 0.55, 1] });
  });
  // the shears laid beside it
  k.box(0.36, 0.03, 0.05, 0.75, 1.24, 0.15, toon(C.ink3), { rot: [0, 0.4, 0] });
  k.box(0.36, 0.03, 0.05, 0.78, 1.24, 0.13, toon(C.ink3), { rot: [0, 0.1, 0] });
  k.collide(0, 0, 3.2, 1.0);
  k.spot("bonsai", -0.2, 2.2, 0.3, { reach: 2.6 });
  k.pop();
  plate(k, X.calligraphy(), -1.3, 2.7, zb);
  k.light({ kind: "point", pos: [-1.3, 3.6, zb + 1.5], color: "#ffd59a", intensity: 5, distance: 5, decay: 1.5 });

  // the glass cabinet
  k.push(9.75, 0, zb + 0.45);
  glassCabinet(k, 3.6, 3.95);
  k.spot("books", 0, 2.4, 0.55, { reach: 3.0 });
  k.light({ kind: "point", pos: [0, 3.0, 1.3], color: "#ffd59a", intensity: 4, distance: 5, decay: 1.5 });
  k.pop();

  // the reception set, seated by rank: the long sofa furthest from the door is the guests'
  const SET = { x: 8.1, z: -1.15 };
  k.decal(6.6, 5.4, SET.x + 0.1, 0.012, SET.z, tex(X.officeRug(6.6, 5.4)));
  k.push(SET.x + 2.6, 0, SET.z, -Math.PI / 2);
  setSeat(k, 4.4, 3);
  k.pop();
  for (const dz of [-1.15, 1.15]) {
    k.push(SET.x - 2.35, 0, SET.z + dz, Math.PI / 2);
    setSeat(k, 1.75, 1);
    k.pop();
  }
  // the low table: tea in lidded cups, a cut-glass ashtray and its lighter, the folder
  k.push(SET.x, 0, SET.z);
  k.box(1.7, 0.1, 3.5, 0, 0.72, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  k.box(1.5, 0.04, 3.3, 0, 0.82, 0, toon(C.wood1, { emissive: C.ink1 }), { cast: false });
  for (const x of [-0.7, 0.7]) for (const z of [-1.55, 1.55]) k.box(0.16, 0.72, 0.16, x, 0, z, V.wood.dark());
  k.box(1.4, 0.06, 3.1, 0, 0.3, 0, V.wood.dark());
  k.collide(0, 0, 1.7, 3.5);
  for (const [x, z] of [
    [0.5, -1.0],
    [-0.5, -1.2],
  ] as const) {
    k.cyl(0.18, 0.18, 0.03, x, 0.86, z, toon(C.wood4), 10);
    k.cyl(0.11, 0.08, 0.16, x, 0.89, z, toon(C.grey6), 9);
    k.cyl(0.12, 0.12, 0.03, x, 1.05, z, toon(C.blue3), 9);
  }
  k.cyl(0.2, 0.17, 0.1, 0.05, 0.86, -0.4, toon(C.blue5, { emissive: C.blue1 }), 10);
  k.box(0.12, 0.2, 0.12, 0.38, 0.86, -0.35, toon(C.brass3));
  k.box(0.72, 0.05, 0.92, -0.12, 0.86, 0.7, toon(C.brass2), { rot: [0, 0.16, 0] });
  k.decal(0.56, 0.74, 0.06, 0.92, 0.72, tex(paperTexture(11)), { rot: [0, 0, 0.3] });
  k.decal(0.56, 0.74, 0.3, 0.925, 0.95, tex(paperTexture(12)), { rot: [0, 0, -0.1] });
  k.box(0.26, 0.02, 0.18, -0.3, 0.92, 0.5, toon(C.red4), { cast: false });
  k.spot("file", 0, 1.4, 0.8, { reach: 2.6 });
  V.put(k, "briefcase", 1.55, 0, 2.5, 0.3, () => {
    k.box(0.9, 0.55, 0.22, 0, 0, 0, toon(C.ink3));
    k.box(0.3, 0.08, 0.06, 0, 0.55, 0, toon(C.grey3));
  });
  k.pop();
  k.spot("liaison", 8.3, 0, -4.3, { reach: 2.7, face: -0.3 });
  // a standard lamp in the corner behind the sofa
  k.push(11.0, 0, 1.95);
  k.cyl(0.32, 0.36, 0.08, 0, 0, 0, toon(C.brass1), 12);
  k.box(0.07, 2.7, 0.07, 0, 0.08, 0, toon(C.brass2));
  k.cyl(0.34, 0.56, 0.7, 0, 2.6, 0, toon(C.skin0, { emissive: C.wood5, emissiveIntensity: 1.5 }), 14, { cast: false });
  k.light({ kind: "point", pos: [-0.4, 2.9, 0.4], color: "#ffc27a", intensity: 12, distance: 7.5, decay: 1.6 });
  k.collide(0, 0, 0.8, 0.8);
  k.pop();

  // his maps lie flat under glass, in a case one leans over
  k.push(0.9, 0, 0.75);
  k.box(4.0, 1.25, 1.7, 0, 0, 0, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.box(4.1, 0.1, 1.8, 0, 1.25, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  k.decal(3.7, 1.4, 0, 1.36, 0, toon(C.ink2, { emissive: C.ink1 }));
  k.decal(3.4, 1.15, 0, 1.365, 0, tex(X.oldMap()));
  k.decal(3.7, 1.4, 0, 1.4, 0, toon(C.blue4, { transparent: true, opacity: 0.12 }));
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) {
      k.box(1.8, 0.03, 0.03, s * 0.98, 0.28 + i * 0.34, 0.86, toon(C.wood4), { cast: false });
      k.box(0.24, 0.06, 0.05, s * 0.98, 0.38 + i * 0.34, 0.87, toon(C.brass3), { cast: false });
    }
  k.collide(0, 0, 4.1, 1.8);
  k.pop();
  // a sideboard along the partition: golf cup, clock under glass, a doll in its case
  k.push(PART + 0.55, 0, 0.7, Math.PI / 2);
  k.box(3.6, 1.2, 0.8, 0, 0, 0, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.box(3.7, 0.08, 0.86, 0, 1.2, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  k.cyl(0.24, 0.1, 0.36, 1.2, 1.52, 0, toon(C.brass3), 10);
  k.cyl(0.05, 0.18, 0.24, 1.2, 1.28, 0, toon(C.brass2), 8);
  k.box(0.8, 1.0, 0.56, 0, 1.28, 0, toon(C.blue4, { transparent: true, opacity: 0.16 }), { cast: false });
  k.cyl(0.08, 0.26, 0.56, 0, 1.32, 0, toon(C.red4), 8);
  k.sphere(0.12, 0, 1.98, 0, toon(C.grey6));
  k.sphere(0.14, 0, 2.05, -0.05, toon(C.ink1));
  k.box(0.9, 0.07, 0.66, 0, 1.28, 0, toon(C.ink1));
  k.box(0.9, 0.05, 0.66, 0, 2.28, 0, toon(C.ink1), { cast: false });
  k.cyl(0.26, 0.26, 0.05, -1.2, 1.28, 0, toon(C.ink2), 12);
  k.cyl(0.2, 0.2, 0.5, -1.2, 1.33, 0, toon(C.brass2, { emissive: C.brass0 }), 12);
  k.collide(0, 0, 3.7, 0.9);
  k.pop();
  k.push(-2.75, 0, -6.6);
  P.coatRack(k);
  k.pop();
  k.push(-4.5, 0, 2.2);
  P.pottedPlant(k, 3);
  k.pop();
  // the calendar the bank sends
  wallPlate(k, X.august(), 7.72, 2.1, zb, 0.5);

  // -------------------------------------------------------------------- light
  // a neon board somewhere over the square, in the blind and on the carpet
  k.light({
    kind: "point",
    pos: [2.2, 2.2, zb + 1.2],
    color: "#ff4d7d",
    intensity: 6,
    distance: 6,
    decay: 1.4,
    flicker: "neon",
    seed: 10,
  });
  k.light({
    kind: "point",
    pos: [6.8, 2.4, zb + 1.2],
    color: "#39d0c8",
    intensity: 4,
    distance: 5,
    decay: 1.4,
    flicker: "neon",
    seed: 13,
  });
  const winC = new THREE.Vector3(4.1, 2.7, zb);
  const dir = new THREE.Vector3(-0.3, -Math.sin(0.48), Math.cos(0.48)).normalize();
  k.lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: "#8fc0ff",
    intensity: 6,
    distance: 0,
    decay: 0,
    angle: 0.17,
    shadow: true,
    cookie: "blinds",
  });
  // one strip left on over the staff, the cold tubes of the hall
  k.light({ kind: "point", pos: [-6.4, 4.2, -7.2], color: "#cfe0ff", intensity: 12, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [-9.4, 4.3, -1.0], color: "#b9cdf0", intensity: 9, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [0.4, 4.3, -2.2], color: "#ffd9a0", intensity: 8, distance: 8, decay: 1.4 });
  k.light({ kind: "point", pos: [8.0, 4.3, -2.6], color: "#ffd9a0", intensity: 9, distance: 7, decay: 1.4 });

  const group = k.build();
  const loose = <M extends THREE.Object3D>(o: M) => {
    o.layers.set(NO_OUTLINE);
    group.add(o);
    return o;
  };
  // the square below never keeps still: the floodlit brick trembles on the ceiling line and on
  // the panels round the window, and now and then a car turning before the station sends its
  // lamps through the blind and across the carpet
  const brick = new THREE.PointLight("#ff9a4a", 7, 7, 1.4);
  brick.position.set(4.1, 4.5, zb + 0.9);
  group.add(brick);
  const beam = loose(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 5.4),
      new THREE.MeshBasicMaterial({
        map: X.slatLight(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  beam.rotation.x = -Math.PI / 2;
  // one of the staff has left a screen on: a small box wanders over it and lights the files
  const desk = { x: isle.x - isle.w / 2 - 0.28, y: 1.73, z: isle.z + 0.402 };
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4), glow(C.blue1, 1.1));
  glass.position.set(desk.x, desk.y, desk.z);
  const saver = loose(new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.09), glow(C.blue5, 1.5)));
  group.add(glass);
  const cold = new THREE.PointLight(C.blue4, 3, 3.4, 1.5);
  cold.position.set(desk.x, desk.y + 0.35, desk.z + 0.7);
  group.add(cold);
  /** To and fro between -1 and 1 at an even pace, as such boxes go. */
  const bounce = (n: number) => 1 - 2 * Math.abs((((n % 2) + 2) % 2) - 1);

  return {
    group,
    animate: (t) => {
      brick.intensity = 6.4 + 0.7 * Math.sin(t * 1.3) * Math.sin(t * 0.47) + 0.35 * Math.sin(t * 5.1);
      // four seconds of every nineteen
      const u = (t % 19) / 4;
      beam.visible = u < 1;
      if (beam.visible) {
        const ease = u * u * (3 - 2 * u);
        beam.position.set(-1.6 + 8.8 * ease, 0.03, -3.6 + 0.9 * Math.sin(u * 3.14));
        beam.rotation.z = 0.5 - 1.0 * ease;
        beam.material.color.set(C.brass3).multiplyScalar(0.13 * Math.sin(Math.PI * u));
      }
      const step = Math.floor(t * 6) / 6;
      saver.position.set(desk.x + 0.23 * bounce(step * 0.21), desk.y + 0.14 * bounce(step * 0.33), desk.z + 0.01);
      cold.intensity = 2.6 + 0.5 * bounce(step * 0.21);
    },
    fx: [
      // tea poured for the guest, still hot
      {
        kind: "plume",
        at: [v3(SET.x + 0.5, 1.08, SET.z - 1)],
        count: 10,
        height: 0.95,
        width: 0.16,
        size: 0.11,
        pace: 0.2,
        opacity: 0.3,
      },
      // the lamp over the empty case, and what hangs in its light
      {
        kind: "shaft",
        from: [v3(4.15, 4.2, -5.4), v3(4.95, 4.2, -5.4), v3(4.95, 4.2, -4.6), v3(4.15, 4.2, -4.6)],
        along: v3(0, -2.6, 0),
        color: C.skin1,
        strength: 0.05,
      },
      {
        kind: "drift",
        box: { min: v3(3.4, 1.6, -6), max: v3(5.8, 4, -4) },
        colors: [C.skin1, C.grey5],
        count: 12,
        size: 0.05,
        fall: 0.07,
        sway: 0.25,
        opacity: 0.7,
      },
      // the last of the evening's rain, creeping down the glass a drop at a time
      {
        kind: "drift",
        box: { min: v3(1.1, 1.2, zb + 0.02), max: v3(7.1, 3.7, zb + 0.03) },
        colors: [C.blue4, C.blue3],
        count: 13,
        size: 0.05,
        fall: 0.11,
        sway: 0,
        seed: 23,
      },
      { kind: "halo", at: [v3(LIFT.x, LIFT.h + 0.65, zb + 0.6)], radius: 0.8, color: C.neonTeal, strength: 0.16 },
      {
        kind: "halo",
        at: [v3(LIFT.x + 1.7, 1.68, zb + 0.2)],
        radius: 0.35,
        color: C.brass3,
        strength: 0.3,
        waver: 0.5,
      },
    ],
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: LIFT.x, z: -6.9, yaw: 0.3 } },
    cameraBounds: { minX: -3.5, maxX: 3.5, minZ: -5.2, maxZ: -3 },
    ambience: "tokyo",
    fill: { sky: "#5a6a90", ground: "#2a2240", intensity: 2.9 },
    occluders: [{ pos: new THREE.Vector3(0, 10, zb - 0.35), size: new THREE.Vector3(25.4, 10.8, 0.7) }],
  };
}

// ---------------------------------------------------------------------------
// The teahouse
// ---------------------------------------------------------------------------

/**
 * The tea room: four and a half mats, 6 x 6 units (a little over life size, so
 * that three people and a camera fit). Raised a step over the garden.
 */
const MAT = { x0: -1, x1: 5, z0: -7.4, z1: -1.4, h: 0.34 };
/** Where Márta kneels, and the low table before her. */
const SEAT = { x: 3.35, z: -4.75, face: -0.95 };
/** The whole house and its garden are moved forward and to the middle by this much. */
const SHIFT = { x: 0.9, z: 1.3 };

/** A cut-bamboo fence along local X: four rails, uprights before and behind, tied with black cord. */
function bambooFence(k: Kit, w: number, h = 1.5) {
  const cane = toon(C.brass0, { emissive: C.ink1 });
  const pale = toon(C.wood6);
  const cord = toon(C.ink1);
  for (let i = 0; i < 4; i++)
    k.cyl(0.045, 0.045, w, 0, h * (0.18 + i * 0.24) - w / 2, 0, i % 2 ? cane : pale, 6, { rot: [0, 0, Math.PI / 2] });
  const n = Math.max(2, Math.round(w / 0.42));
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + (w * i) / n;
    const main = i % 3 === 0;
    k.cyl(
      main ? 0.08 : 0.045,
      main ? 0.08 : 0.045,
      main ? h + 0.12 : h,
      x,
      0,
      main ? 0 : i % 2 ? 0.07 : -0.07,
      main ? cane : pale,
      6,
    );
    for (const f of [0.18, 0.66]) k.box(0.11, 0.07, 0.17, x, h * f - 0.03, 0, cord, { cast: false });
  }
  k.collide(0, 0, w, 0.3);
}

/** A stepping stone: rough granite, its own shape, bedded in the gravel with moss in its lee. */
function steppingStone(k: Kit, x: number, z: number, size: number, r: () => number, h = 0.16, wet = 0) {
  const sides = 8;
  const reach = Array.from({ length: sides }, () => 0.78 + r() * 0.36);
  const a = r() * Math.PI;
  const slab = (scale: number, height: number) => {
    const g = new THREE.CylinderGeometry(size * scale, size * scale, height, sides);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      if (Math.hypot(px, pz) < 0.01) continue;
      const n = (Math.round((Math.atan2(px, pz) / (Math.PI * 2)) * sides) + sides) % sides;
      pos.setX(i, px * reach[n]! * 1.12);
      pos.setZ(i, pz * reach[n]! * 0.9);
    }
    g.computeVertexNormals();
    return g;
  };
  k.add(slab(1.14, 0.02), x, 0.012, z, toon(C.ink1), { rot: [0, a, 0], cast: false });
  k.add(slab(1, h), x, h / 2, z, toon(C.grey1), { rot: [0, a, 0] });
  k.add(slab(0.9, 0.04), x, h + 0.015, z, tex(X.stone()), { rot: [0, a, 0], worldUV: [2, 2] });
  for (let i = 0; i < 6; i++) {
    const b = 2.6 + r() * 1.9;
    k.sphere(0.07 + r() * 0.06, x + Math.sin(b) * size, 0.04, z + Math.cos(b) * size * 0.85, toon(C.green2), {
      squash: [1.3, 0.5, 1],
      cast: false,
    });
  }
  // where a lamp reaches it, the water on it shines
  for (let i = 0; i < wet; i++)
    k.decal(
      0.16 + r() * 0.2,
      0.065,
      x + (r() - 0.5) * size * 0.95,
      h + 0.045,
      z + (r() - 0.5) * size * 0.8,
      toon(C.skin1, { emissive: C.wood6 }),
    );
}

/** An old garden pine trained over the gate: a trunk that bends twice, needles in flat clouds. These go into `crown`, which stirs. */
function gatePine(k: Kit, crown: Kit) {
  const bark = toon(C.wood3);
  const limb = (a: [number, number, number], b: [number, number, number], r0: number, r1: number) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new THREE.CylinderGeometry(r1, r0, d.length() + 0.08, 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    k.add(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, bark);
  };
  limb([0, 0, 0], [0.35, 1.2, 0.1], 0.24, 0.19);
  limb([0.35, 1.2, 0.1], [-0.3, 2.5, 0.2], 0.19, 0.14);
  limb([-0.3, 2.5, 0.2], [-1.0, 3.5, 0.35], 0.14, 0.09);
  limb([-0.3, 2.5, 0.2], [0.2, 3.5, -0.1], 0.1, 0.07);
  limb([-1.0, 3.5, 0.35], [-2.0, 3.35, 0.6], 0.09, 0.05);
  const r = rng(47);
  for (const [x, y, z, w] of [
    [-0.95, 3.72, 0.25, 0.8],
    [-2.0, 3.45, 0.55, 0.7],
    [0.15, 4.0, -0.15, 0.68],
  ] as const) {
    crown.sphere(w, x, y, z, toon(C.green2), { squash: [1.15, 0.36, 0.85] });
    crown.sphere(w * 0.86, x - 0.04, y + 0.12, z - 0.04, toon(C.green3), { squash: [1.1, 0.34, 0.8] });
    // needles in tufts, a little paler on the upper side
    for (let i = 0; i < 34; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * w;
      crown.box(
        0.075,
        0.3,
        0.075,
        x + Math.cos(a) * d * 1.15,
        y + 0.24 - d * 0.14,
        z + Math.sin(a) * d * 0.8,
        toon(i % 3 ? C.green4 : C.green5),
        {
          rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9],
          cast: false,
        },
      );
    }
  }
  k.box(0.9, 0.05, 0.9, 0, 0, 0, toon(C.green2));
  k.collide(0.1, 0, 0.6, 0.6);
}

/** The summer hearth: a black bowl on its board, the kettle in it, and all that belongs beside it. */
function furo(k: Kit) {
  const iron = toon(C.ink3);
  const black = toon(C.ink2, { emissive: C.ink1 });
  k.box(1.15, 0.07, 1.05, 0, 0, 0, toon(C.ink1));
  for (const [x, z] of [
    [-0.24, 0.16],
    [0.24, 0.16],
    [0, -0.26],
  ] as const)
    k.cyl(0.06, 0.05, 0.1, x, 0.07, z, black, 6);
  k.cyl(0.46, 0.32, 0.3, 0, 0.16, 0, black, 14);
  k.cyl(0.4, 0.46, 0.14, 0, 0.46, 0, black, 14);
  // embers in the mouth of it
  k.box(0.34, 0.1, 0.05, 0, 0.42, 0.42, glow(C.red5, 1.7), { cast: false });
  k.decal(0.5, 0.5, 0, 0.604, 0, toon(C.grey3, { emissive: C.red1 }));
  // the kettle: wide shoulders, a small lid with its knob
  k.sphere(0.36, 0, 0.8, 0, iron, { squash: [1.05, 0.85, 1.05] });
  k.cyl(0.19, 0.23, 0.07, 0, 1.05, 0, toon(C.ink4), 12);
  k.sphere(0.055, 0, 1.16, 0, toon(C.brass2));
  for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.08, 0.025, 4, 8), s * 0.38, 0.92, 0, iron);
  // the water jar with its lacquer lid; ladle on its rest; caddy, bowl and whisk
  k.cyl(0.24, 0.21, 0.42, 0.92, 0, -0.1, toon(C.blue2), 12);
  k.cyl(0.25, 0.25, 0.04, 0.92, 0.42, -0.1, toon(C.ink1), 12);
  k.cyl(0.07, 0.07, 0.12, 0.62, 0.07, 0.5, toon(C.brass2), 8);
  k.box(0.045, 0.04, 0.9, 0.66, 0.2, 0.85, toon(C.wood6), { rot: [0, 0.15, 0] });
  k.cyl(0.09, 0.08, 0.13, 0.58, 0.16, 0.4, toon(C.wood6), 8);
  k.cyl(0.11, 0.1, 0.17, 0.92, 0, 0.62, toon(C.ink1), 10);
  k.cyl(0.18, 0.11, 0.17, 1.2, 0, 0.3, toon(C.wood3), 10);
  k.cyl(0.11, 0.06, 0.15, 1.2, 0.14, 0.3, toon(C.brass3), 9);
}

function teaSet(): SetDef {
  const k = new Kit();
  const { wall, cap, floor, frontRail } = shell(k);
  // a small garden: everything stands nearer the cut edge than its own numbers say
  k.push(SHIFT.x, 0, SHIFT.z);
  const front = FRONT - SHIFT.z;
  const right = 10.2;
  const clay = tex(X.clay());
  const clayOut = tex(X.clayOutside());
  const boards = tex(X.fence());
  const post = V.wood.dark();
  const y = MAT.h;
  const zb = -8;
  const back = zb - T;
  const steam = new THREE.Vector3();

  // from the left: the lane, the house front, the tea room, the inner garden
  const LANE = -7.6;
  const HOUSE = { x0: -6.6, x1: MAT.x0 - 0.3, z: -4.2 };
  floor(-12 - T, LANE, back, front, tex(X.laneFloor()), 4);
  floor(LANE, right + T, back, front, tex(X.laneFloor()), 4);
  {
    const w = right + T - LANE;
    const d = front - back;
    k.decal(w, d, LANE + w / 2, 0.006, back + d / 2, tex(X.gardenFloor(LANE, back, w, d)));
  }

  wall(-12 - T, HOUSE.x0, back, zb, boards);
  cap(-12 - T, HOUSE.x0, back, zb);
  wall(-12 - T, -12, zb, front, boards);
  cap(-12 - T, -12, zb, front);
  wall(right, right + T, zb, front, tex(X.wovenWall()));
  cap(right, right + T, zb, front);
  frontRail(-12, right, front);

  // ------------------------------------------------------------------ the lane
  k.box(1.5, 2.9, 0.85, -9.4, 0, zb + 0.5, toon(C.red3));
  k.box(
    1.34,
    2.3,
    0.04,
    -9.4,
    0.45,
    zb + 0.95,
    toon("#c9dbe6", { map: X.vending(), emissive: C.blue0, emissiveIntensity: 0.9 }),
    { cast: false },
  );
  k.box(1.34, 0.22, 0.05, -9.4, 2.64, zb + 0.95, glow(C.neonTealLt, 1.2), { cast: false });
  k.collide(-9.4, zb + 0.5, 1.5, 0.85);
  k.spot("vending", -9.4, 2.2, zb + 1.2, { reach: 2.7 });
  k.light({
    kind: "point",
    pos: [-9.5, 2.0, -5.9],
    color: "#a3fff0",
    intensity: 6,
    distance: 7,
    decay: 1.5,
    flicker: "neon",
    seed: 13,
  });
  // crates of empties beside it, a gas meter and its pipe, somebody's bicycle
  for (const [cy, c] of [
    [0, C.brass1],
    [0.5, C.brass1],
    [1.0, C.red3],
  ] as const) {
    k.box(1.0, 0.46, 0.75, -10.95, cy, zb + 0.5, toon(c));
    for (let i = 0; i < 4; i++) k.cyl(0.07, 0.07, 0.1, -11.28 + i * 0.22, cy + 0.42, zb + 0.6, toon(C.wood1), 6);
  }
  k.collide(-10.95, zb + 0.5, 1.0, 0.8);
  k.box(0.1, 4.2, 0.1, -8.1, 0, zb + 0.12, toon(C.grey1));
  k.box(0.4, 0.56, 0.24, -8.1, 1.5, zb + 0.18, toon(C.grey4));
  V.put(k, "bicycle", -11.45, 0, -3.6, Math.PI / 2 + 0.06, () => {
    for (const x of [-0.72, 0.72]) k.add(new THREE.TorusGeometry(0.5, 0.05, 4, 16), x, 0.55, 0, toon(C.grey1));
    k.box(1.1, 0.07, 0.07, 0, 0.9, 0, toon(C.ink4));
  });
  k.collide(-11.45, -3.6, 0.6, 2.2);
  for (let i = 0; i < 6; i++) k.decal(0.08, 0.9, -10.6 + i * 0.16, 0.014, -1.9, toon(C.ink1));
  // pots of morning glory on canes, as every lane has in August
  for (const [x, z] of [
    [-8.2, -5.4],
    [-8.25, -4.3],
  ] as const) {
    k.cyl(0.28, 0.2, 0.42, x, 0, z, toon(C.blue2), 9);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      k.box(0.04, 1.7, 0.04, x + Math.cos(a) * 0.2, 0.3, z + Math.sin(a) * 0.2, toon(C.wood6));
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      k.sphere(
        0.15,
        x + Math.cos(a) * 0.22,
        0.55 + i * 0.16,
        z + Math.sin(a) * 0.22,
        toon(i % 3 ? C.green3 : C.green4),
        {
          squash: [1, 0.6, 1],
        },
      );
      if (i % 3 === 1) k.sphere(0.1, x + Math.cos(a) * 0.32, 0.6 + i * 0.16, z + 0.24, toon(i % 2 ? C.blue4 : C.dusk1));
    }
    k.collide(x, z, 0.5, 0.5);
  }
  k.spot("gate", -10.2, 1.3, 0.9, { reach: 2.9 });
  for (const [x, z, w, d] of [
    [-9.7, 0.2, 1.4, 0.55],
    [-8.7, -2.3, 0.9, 0.5],
    [-10.6, -5.0, 1.0, 0.45],
  ] as const) {
    // ragged water, not a disc: a few overlapping sheets and two glints
    for (const [dx, dz, sw, sd] of [
      [0, 0, 0.8, 0.55],
      [0.32, 0.12, 0.55, 0.4],
      [-0.34, -0.1, 0.45, 0.45],
      [0.1, -0.24, 0.5, 0.3],
    ] as const)
      k.decal(w * sw, d * sd * 1.4, x + dx * w, 0.02, z + dz * d, toon(C.blue0));
    k.decal(w * 0.28, 0.07, x - w * 0.12, 0.028, z - d * 0.16, toon(C.blue3, { emissive: C.blue0 }));
  }

  // white paper lanterns for Obon on a sagging wire, each on its own pivot so they stir
  const lanterns: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const x = -11.3 + i * 1.0;
    const top = 3.9 - Math.sin((i / 3) * Math.PI) * 0.25;
    const one = new Kit();
    const paper = toon(C.grey5, { emissive: C.brass1 });
    one.box(0.03, 0.14, 0.03, 0, -0.14, 0, toon(C.ink2), { cast: false });
    one.cyl(0.13, 0.13, 0.06, 0, -0.2, 0, toon(C.ink2), 8, { cast: false });
    one.cyl(0.23, 0.23, 0.42, 0, -0.62, 0, paper, 10, { cast: false });
    one.cyl(0.13, 0.13, 0.06, 0, -0.68, 0, toon(C.ink2), 8, { cast: false });
    const g = one.build();
    g.position.set(x + SHIFT.x, top, -3.2 + SHIFT.z);
    lanterns.push(g);
    k.box(1.05, 0.03, 0.03, x, top, -3.2, toon(C.ink2), { cast: false });
  }
  k.light({ kind: "point", pos: [-10, 2.8, -2.9], color: "#ffcf9a", intensity: 5, distance: 6, decay: 1.5 });
  k.light({ kind: "point", pos: [-9.6, 4.0, 0.8], color: "#6a86d8", intensity: 6, distance: 8, decay: 1.3 });

  // ----------------------------------------- the garden gate and the house front
  k.push(LANE, 0, -4.6, Math.PI / 2);
  bambooFence(k, 6.4, 1.7);
  k.pop();
  for (const z of [-1.35, 1.5]) {
    k.cyl(0.12, 0.14, 2.9, LANE, 0, z, post, 8);
    k.collide(LANE, z, 0.3, 0.3);
  }
  k.box(0.16, 0.14, 3.5, LANE, 2.86, 0.05, post);
  for (let i = 0; i < 8; i++)
    k.box(0.9, 0.05, 0.4, LANE, 3.0, -1.5 + i * 0.44, toon(i % 2 ? C.wood1 : C.wood2), { cast: false });
  // the wicket of woven bamboo, open
  k.push(LANE + 0.75, 0, -1.3, 0.2);
  for (const s of [-1, 1]) k.box(0.07, 1.3, 0.07, s * 0.65, 0.1, 0, toon(C.wood6));
  for (const h of [0.14, 1.34]) k.box(1.3, 0.07, 0.07, 0, h, 0, toon(C.wood6));
  for (let i = -2; i <= 2; i++)
    for (const s of [-1, 1])
      k.box(0.05, 1.3, 0.03, i * 0.24, 0.12, 0, toon(C.brass0), { rot: [0, 0, s * 0.55], cast: false });
  k.pop();
  k.collide(LANE + 0.75, -1.3, 1.4, 0.2);
  // the pine that leans over the gate
  k.push(-6.75, 0, -2.15);
  const needles = new Kit();
  gatePine(k, needles);
  /** What stirs when the air does: turned a little about its foot. */
  const stirring: { g: THREE.Group; give: number; pace: number }[] = [];
  const crown = needles.build();
  crown.position.copy(k.here());
  stirring.push({ g: crown, give: 0.012, pace: 0.9 });
  k.pop();

  {
    const { x0, x1, z } = HOUSE;
    wall(x0, x1, back, z, clayOut);
    // its own roof of dark tiles, running back from the lane
    k.box(x1 - x0 + 0.2, 0.12, z - back + 0.2, (x0 + x1) / 2, 4.62, (z + back) / 2, tex(X.roofTiles()), {
      worldUV: [2, 2],
      cast: false,
    });
    k.cyl(0.16, 0.16, x1 - x0 + 0.2, (x0 + x1) / 2, 4.86 - (x1 - x0 + 0.2) / 2, -6.4, toon(C.grey0), 8, {
      rot: [0, 0, Math.PI / 2],
      cast: false,
    });
    // corner posts, a skirt of charred boards, a lattice window
    for (const x of [x0 + 0.1, x1 - 0.1]) k.box(0.24, 4.5, 0.12, x, 0, z + 0.04, post);
    const DX = -5.15;
    // the door: a lattice slid half aside, warm paper and a dark step behind it
    k.box(2.2, 3.3, 0.06, DX, 0, z + 0.01, toon(C.ink1), { cast: false });
    k.panel(1.0, 3.1, DX + 0.55, 1.6, z + 0.06, toon(C.skin0, { emissive: C.wood5 }));
    for (let i = 0; i < 7; i++) k.box(0.05, 3.1, 0.05, DX + 0.1 + i * 0.15, 0.05, z + 0.1, post, { cast: false });
    for (const h of [0.9, 2.1]) k.box(1.0, 0.07, 0.05, DX + 0.55, h, z + 0.12, post, { cast: false });
    for (const s of [-1, 1]) k.box(0.16, 3.4, 0.16, DX + s * 1.15, 0, z + 0.06, post);
    k.box(2.5, 0.16, 0.18, DX, 3.3, z + 0.06, post);
    // a narrow pent roof of dark tiles over it
    k.box(x1 - x0 + 0.1, 0.1, 0.6, (x0 + x1) / 2, 3.92, z + 0.3, toon(C.ink4), { rot: [0.3, 0, 0] });
    for (let x = x0 + 0.1; x < x1; x += 0.34)
      k.cyl(0.07, 0.07, 0.62, x, 3.72, z + 0.32, toon(C.grey0), 6, { rot: [Math.PI / 2 + 0.3, 0, 0], cast: false });
    // the indigo curtain on its pole, tipped back so the character reads
    const tilt = 0.75;
    k.add(
      new THREE.PlaneGeometry(2.5, 1.63),
      DX,
      2.4,
      z + 0.78,
      toon("#ffffff", { map: X.noren(), emissive: C.blue0, side: THREE.DoubleSide }),
      { rot: [-tilt, 0, 0] },
    );
    k.box(2.8, 0.09, 0.09, DX, 2.96, z + 0.24, toon(C.brass1));
    // the house's name on a board, and its lamp
    plate(k, X.houseBoard(), -2.62, 1.75, z + 0.05);
    {
      const lx = -3.1;
      const lz = z + 0.75;
      k.box(0.46, 0.08, 0.46, lx, 0, lz, post);
      k.box(0.36, 0.78, 0.36, lx, 0.14, lz, toon(C.grey5, { emissive: C.brass2, emissiveIntensity: 1.2 }), {
        cast: false,
      });
      for (const dx of [-0.2, 0.2])
        for (const dz of [-0.2, 0.2]) k.box(0.05, 0.98, 0.05, lx + dx, 0, lz + dz, post, { cast: false });
      k.box(0.48, 0.06, 0.48, lx, 0.96, lz, post, { cast: false });
      k.collide(lx, lz, 0.5, 0.5);
    }
    // water thrown on the step, salt in a cone either side of it
    k.box(2.6, 0.16, 0.8, DX, 0, z + 0.5, toon(C.grey1));
    for (const s of [-1, 1]) k.cyl(0.0, 0.1, 0.16, DX + s * 1.15, 0.16, z + 0.5, toon(C.grey6), 7);
    k.collide(DX, z + 0.4, 2.6, 0.7);
    k.light({
      kind: "point",
      pos: [-3.3, 1.9, z + 1.4],
      color: "#ffb870",
      intensity: 9,
      distance: 6,
      decay: 1.5,
      flicker: "bulb",
      seed: 3,
    });
  }

  // the stones: from the gate past the door to the guests' ways in, and on to the basin
  {
    const r = rng(17);
    for (const [x, z, size, wet] of [
      [-6.7, 0.2, 0.62, 0],
      [-5.6, -0.4, 0.56, 0],
      [-4.7, -1.6, 0.6, 2],
      [-4.4, 0.4, 0.52, 0],
      [-3.2, 0.1, 0.6, 0],
      [-1.9, 0.5, 0.55, 0],
      [-0.7, 0.15, 0.6, 2],
      [0.75, 0.62, 0.55, 4],
      [2.1, 0.45, 0.54, 3],
      [3.2, 0.1, 0.56, 1],
      [5.0, 0.2, 0.58, 0],
      [5.95, -0.6, 0.52, 1],
      [6.9, -0.9, 0.58, 3],
      [8.7, -1.5, 0.5, 2],
      [9.2, -2.8, 0.55, 1],
      [8.9, -4.2, 0.6, 0],
    ] as const)
      steppingStone(k, x, z, size, r, 0.16, wet);
    // the shoe stone before the open screens, and the one before the crawl-in door
    steppingStone(k, 0.6, -0.72, 0.8, r, 0.24, 4);
    steppingStone(k, 3.95, -0.78, 0.62, r, 0.22);
  }
  // shoes left on it: his, and a pair of straw sandals turned round for going home
  for (const dx of [-0.16, 0.16]) {
    k.box(0.2, 0.13, 0.48, 0.3 + dx, 0.27, -0.7, toon(C.wood4), { rot: [0, 0.08, 0] });
    k.box(0.18, 0.05, 0.44, 1.0 + dx, 0.27, -0.72, toon(C.brass2), { rot: [0, -0.06, 0] });
  }

  // -------------------------------------------------------------- the tea room
  const mw = MAT.x1 - MAT.x0;
  const md = MAT.z1 - MAT.z0;
  const mx = (MAT.x0 + MAT.x1) / 2;
  const mz = (MAT.z0 + MAT.z1) / 2;
  k.box(mw, y - 0.01, md, mx, 0, mz, post, { worldUV: [1.5, 1.5] });
  k.decal(mw, md, mx, y, mz, tex(X.tatami()));

  const thin = 0.3;
  const TOKO = { x0: 1.95, x1: 4.75, z: zb - 0.05 };
  // back wall: the host's door on the left, the alcove on the right
  wall(MAT.x0 - thin, TOKO.x0, back, MAT.z0, clay);
  cap(MAT.x0 - thin, TOKO.x0, back, MAT.z0);
  wall(TOKO.x0, TOKO.x1, back, TOKO.z, clay);
  cap(TOKO.x0, TOKO.x1, back, TOKO.z);
  wall(TOKO.x1, MAT.x1 + thin, back, MAT.z0, clay);
  cap(TOKO.x1, MAT.x1 + thin, back, MAT.z0);
  // the side walls, thin, seen from above as a dark line
  wall(MAT.x0 - thin, MAT.x0, HOUSE.z, MAT.z1 + thin, clayOut);
  cap(MAT.x0 - thin, MAT.x0, HOUSE.z, MAT.z1 + thin);
  wall(MAT.x1, MAT.x1 + thin, MAT.z0, MAT.z1 + thin, clayOut);
  cap(MAT.x1, MAT.x1 + thin, MAT.z0, MAT.z1 + thin);
  // the front wall is cut off at the hip, so that the room can be looked into
  const CUT = 1.35;
  const OPEN = { a: -0.55, b: 1.75 };
  const CRAWL = { a: 3.25, b: 4.65 };
  for (const [a, b] of [
    [MAT.x0, OPEN.a],
    [OPEN.b, CRAWL.a],
    [CRAWL.b, MAT.x1],
  ] as const) {
    wall(a, b, MAT.z1, MAT.z1 + thin, clayOut, 0, CUT);
    cap(a, b, MAT.z1, MAT.z1 + thin, CUT);
  }
  // the tall screens slid back to either side of the open way in, cut with the wall
  for (const [x, s] of [
    [OPEN.a - 0.02, 1],
    [OPEN.b + 0.02, -1],
  ] as const) {
    k.box(0.1, CUT + 0.1, 0.34, x, 0, MAT.z1 + 0.15, post);
    k.box(0.5, CUT - y, 0.05, x + s * 0.28, y, MAT.z1 + 0.08, toon(C.grey5, { emissive: C.brass0 }), { cast: false });
    for (const dx of [0.1, 0.3, 0.5]) k.box(0.03, CUT - y, 0.07, x + s * dx, y, MAT.z1 + 0.08, post, { cast: false });
  }
  k.box(OPEN.b - OPEN.a, 0.06, thin, (OPEN.a + OPEN.b) / 2, y - 0.04, MAT.z1 + thin / 2, V.wood.mid(), { cast: false });
  // the crawl-in door beside it, shut tonight: three rough boards in a frame
  {
    const w = CRAWL.b - CRAWL.a;
    const cx = (CRAWL.a + CRAWL.b) / 2;
    k.box(w, y, thin, cx, 0, MAT.z1 + thin / 2, toon(C.wood1));
    for (let i = 0; i < 3; i++)
      k.box(
        w / 3 - 0.03,
        0.86,
        0.08,
        CRAWL.a + (w / 3) * (i + 0.5),
        y,
        MAT.z1 + thin - 0.05,
        i === 1 ? V.wood.light() : V.wood.mid(),
        {
          worldUV: [1.5, 1.5],
        },
      );
    for (const x of [CRAWL.a, CRAWL.b]) k.box(0.1, CUT, 0.36, x, 0, MAT.z1 + 0.15, post);
    for (const h of [y - 0.05, CUT - 0.14]) k.box(w + 0.1, 0.12, 0.36, cx, h, MAT.z1 + 0.15, post);
    k.box(0.16, 0.1, 0.03, CRAWL.b - 0.24, 0.72, MAT.z1 + thin, toon(C.ink1), { cast: false });
    k.collide(cx, MAT.z1 + thin / 2, w, thin);
  }

  // posts and the dark line under the ceiling; paper pasted along the foot of the walls
  const lath = toon(C.wood2);
  for (const x of [MAT.x0 + 0.08, TOKO.x1 + 0.12]) k.box(0.16, 4.5, 0.12, x, 0, MAT.z0 + 0.04, post);
  k.box(mw, 0.16, 0.14, mx, 4.36, MAT.z0 + 0.05, post, { cast: false });
  k.box(TOKO.x0 - MAT.x0, 0.1, 0.1, (MAT.x0 + TOKO.x0) / 2, 3.62, MAT.z0 + 0.05, lath, { cast: false });
  k.panel(1.0, 0.85, 1.4, y + 0.43, MAT.z0 + 0.012, toon(C.blue1));

  // the host's door: paper screens lit from the pantry, her shadow on them. It moves, and
  // then it keeps still for a long time: she is listening for the kettle, not to them
  const paper = toon("#ffffff", { map: X.shoji(), emissive: C.brass0, emissiveIntensity: 0.9 });
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.65),
    new THREE.MeshBasicMaterial({ map: X.hostess(), transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.layers.set(NO_OUTLINE);
  {
    const cx = 0.02;
    shadow.position.copy(k.here(cx, y + 1.5, MAT.z0 + 0.075));
    k.panel(1.84, 3.1, cx, y + 1.6, MAT.z0 + 0.04, paper);
    for (const s of [-1, 1]) k.box(0.12, 3.2, 0.12, cx + s * 0.95, y, MAT.z0 + 0.06, post);
    k.spot("shoji", cx, 2.4, MAT.z0 + 0.6, { reach: 2.5 });
    k.light({
      kind: "point",
      pos: [cx, 2.6, MAT.z0 + 1.0],
      color: "#ffd9a0",
      intensity: 5,
      distance: 5,
      decay: 1.6,
      flicker: "bulb",
      seed: 4,
    });
  }

  // the alcove: a black sill, one crooked post left in its bark, scroll, one branch
  {
    const cx = (TOKO.x0 + TOKO.x1) / 2;
    const w = TOKO.x1 - TOKO.x0;
    const depth = MAT.z0 - TOKO.z;
    k.box(w, 0.26, depth, cx, y, TOKO.z + depth / 2, toon(C.brass0), { cast: false });
    k.box(w, 0.27, 0.14, cx, y, MAT.z0 - 0.02, toon(C.ink1));
    k.cyl(0.11, 0.14, 2.3, TOKO.x0, 0, MAT.z0 + 0.06, toon(C.wood4), 8, { rot: [0, 0, 0.02] });
    k.cyl(0.1, 0.11, 2.3, TOKO.x0 - 0.03, 2.25, MAT.z0 + 0.06, toon(C.wood4), 8, { rot: [0, 0, -0.03] });
    for (const h of [1.1, 2.2, 3.0]) k.sphere(0.09, TOKO.x0 + 0.08, h, MAT.z0 + 0.14, toon(C.wood3));
    k.box(w + 0.1, 0.14, 0.16, cx, 4.2, MAT.z0 + 0.02, post, { cast: false });
    k.panel(1.1, 2.75, cx + 0.2, y + 2.05, TOKO.z + 0.06, toon("#ffffff", { map: X.scroll(), emissive: C.ink3 }));
    for (const h of [0.66, 3.4]) k.box(1.24, 0.07, 0.07, cx + 0.2, y + h, TOKO.z + 0.1, toon(C.ink1), { cast: false });
    // a cut length of bamboo, and a branch of rose mallow with one flower open
    const vx = cx - 0.75;
    const vz = MAT.z0 - 0.3;
    k.cyl(0.13, 0.13, 0.5, vx, y + 0.26, vz, toon(C.green4), 8);
    k.cyl(0.145, 0.145, 0.05, vx, y + 0.48, vz, toon(C.green3), 8);
    k.box(0.04, 0.85, 0.04, vx + 0.12, y + 0.7, vz, toon(C.green2), { rot: [0, 0, -0.28] });
    for (const [dx, dy] of [
      [0.02, 0.95],
      [0.3, 1.15],
      [0.1, 1.35],
      [0.34, 1.5],
    ] as const)
      k.sphere(0.1, vx + dx, y + dy, vz + 0.02, toon(C.green4), { squash: [1.2, 0.5, 0.8] });
    k.sphere(0.15, vx + 0.22, y + 1.3, vz + 0.12, toon(C.light, { emissive: C.grey1 }), { squash: [1, 0.8, 0.8] });
    k.sphere(0.05, vx + 0.23, y + 1.32, vz + 0.24, toon(C.red4));
    k.collide(cx, MAT.z0 - 0.3, w, 0.7);
    k.spot("tokonoma", cx, 2.6, MAT.z0 + 0.4, { reach: 2.6 });
    k.light({ kind: "point", pos: [cx, 3.3, MAT.z0 + 0.7], color: "#ffcf9a", intensity: 4.5, distance: 4, decay: 1.6 });
  }

  // the host's mat: the brazier at its head with a low screen round it
  {
    const x = -0.25;
    const z = -4.75;
    k.push(x, y, z);
    furo(k);
    k.box(1.9, 0.85, 0.05, 0.35, 0, -0.78, toon(C.brass1));
    k.box(0.05, 0.85, 1.2, -0.62, 0, -0.18, toon(C.brass1));
    for (let i = 0; i < 9; i++) k.box(0.03, 0.8, 0.02, -0.5 + i * 0.21, 0.03, -0.75, toon(C.brass0), { cast: false });
    for (const h of [0, 0.82]) k.box(1.94, 0.06, 0.08, 0.35, h, -0.78, post, { cast: false });
    k.spot("kettle", 0.1, 1.5, 0, { reach: 2.4 });
    k.light({
      kind: "point",
      pos: [0.1, 0.9, 0.8],
      color: "#ff8a45",
      intensity: 1.6,
      distance: 4,
      decay: 1.6,
      flicker: "bulb",
      seed: 5,
    });
    k.collide(0.05, -0.1, 2.0, 1.4);
    k.pop();
    steam.copy(k.here(x + 0.1, y + 1.25, z));
  }

  // a low black table with bowed legs, for guests who cannot fold theirs
  {
    const x = SEAT.x;
    const z = SEAT.z + 1.38;
    const top = y + 0.62;
    const black = toon(C.ink2, { emissive: C.ink1 });
    k.box(1.8, 0.09, 1.1, x, top - 0.09, z, toon(C.wood2, { emissive: C.wood0 }));
    k.box(1.84, 0.05, 1.14, x, top - 0.12, z, black);
    for (const sx of [-0.76, 0.76])
      for (const sz of [-0.42, 0.42])
        k.box(0.14, 0.5, 0.14, x + sx, y, z + sz, black, { rot: [0, 0, sx > 0 ? 0.12 : -0.12] });
    k.collide(x, z, 1.8, 1.1);
    const bowl = (bx: number, bz: number, c: string) => {
      k.cyl(0.18, 0.11, 0.18, bx, top, bz, toon(c), 10);
      k.cyl(0.15, 0.15, 0.02, bx, top + 0.165, bz, toon(C.green5), 10);
    };
    bowl(x + 0.1, z - 0.26, C.wood3);
    bowl(x - 0.1, z + 0.28, C.ink4);
    // the sweet on its folded paper
    for (const [dx, dz, c] of [
      [-0.55, 0.22, C.neonPinkLt],
      [0.58, -0.2, C.green5],
    ] as const) {
      k.box(0.4, 0.02, 0.32, x + dx, top, z + dz, toon(C.grey6), { rot: [0, 0.3, 0] });
      k.sphere(0.08, x + dx, top + 0.07, z + dz, toon(c));
    }
    k.spot("teatable", x, 1.4, z + 0.3, { reach: 2.4 });
    // flat cushions of hemp: hers, and one for whoever comes
    k.box(1.0, 0.09, 1.3, SEAT.x, y, SEAT.z, toon(C.blue1), { rot: [0, SEAT.face, 0] });
    k.box(1.0, 0.09, 0.95, x - 0.1, y, z + 1.0, toon(C.blue1), { rot: [0, 0.06, 0] });
    k.spot("marta", SEAT.x, 0, SEAT.z, { reach: 3.2, face: SEAT.face });
    // her folded legs, which the pose does not know about: shins flat along the
    // cushion under the thighs, white socks crossed behind her
    k.push(SEAT.x, y + 0.09, SEAT.z, SEAT.face);
    for (const s of [-1, 1]) {
      k.cyl(0.12, 0.15, 1.1, s * 0.19, 0.15 - 0.55, 0.12, toon(C.ink4), 8, { rot: [-Math.PI / 2, 0, 0] });
      k.sphere(0.16, s * 0.19, 0.17, 0.66, toon(C.ink4));
      k.sphere(0.14, s * 0.15, 0.14, -0.66, toon(C.grey6), { squash: [0.9, 0.8, 1.7] });
    }
    k.pop();
  }

  // one paper lamp on the floor by the alcove, and her bag beside her
  {
    const x = 4.5;
    const z = -6.3;
    k.box(0.56, 0.07, 0.56, x, y, z, post, { cast: false });
    k.box(0.44, 0.86, 0.44, x, y + 0.12, z, toon(C.grey5, { emissive: C.brass1, emissiveIntensity: 1.3 }), {
      cast: false,
    });
    for (const dx of [-0.24, 0.24])
      for (const dz of [-0.24, 0.24]) k.box(0.05, 1.04, 0.05, x + dx, y, z + dz, post, { cast: false });
    k.box(0.56, 0.05, 0.56, x, y + 1.02, z, post, { cast: false });
    k.collide(x, z, 0.6, 0.6);
    k.light({
      kind: "point",
      pos: [x - 0.1, y + 1.6, z + 0.2],
      color: "#ffcf96",
      intensity: 10,
      distance: 8,
      decay: 1.6,
      shadow: true,
      flicker: "bulb",
      seed: 4,
    });
    k.box(0.62, 0.42, 0.26, 4.6, y, -3.9, toon(C.wood4), { rot: [0, 0.5, 0] });
    k.box(0.3, 0.2, 0.05, 4.6, y + 0.42, -3.9, toon(C.wood3), { rot: [0, 0.5, 0], cast: false });
  }
  // what light the garden gives, coming in low over the cut wall
  k.light({ kind: "point", pos: [2.0, 3.6, -3.0], color: "#ffd9a8", intensity: 6, distance: 6, decay: 1.6 });

  // ---------------------------------------------------------- the inner garden
  // the waiting bench under the back wall, indigo paper behind it as in the old houses
  {
    const x0 = 7.5;
    const x1 = right;
    wall(MAT.x1 + thin, x0, back, zb, tex(X.wovenWall()));
    cap(MAT.x1 + thin, x0, back, zb);
    wall(x0, x1, back, zb, clayOut);
    cap(x0, x1, back, zb);
    const cx = (x0 + x1) / 2;
    k.panel(x1 - x0 - 0.3, 1.3, cx, 1.35, zb + 0.015, toon(C.blue1));
    k.box(x1 - x0 - 0.4, 0.12, 0.85, cx, 0.72, zb + 0.5, V.wood.mid(), { worldUV: [1.5, 1.5] });
    for (const x of [x0 + 0.4, cx, x1 - 0.4]) k.box(0.12, 0.72, 0.6, x, 0, zb + 0.5, post);
    for (const dx of [-0.8, 0.1]) k.cyl(0.32, 0.32, 0.07, cx + dx, 0.84, zb + 0.55, toon(C.brass1), 14);
    k.box(0.44, 0.26, 0.32, x1 - 0.65, 0.84, zb + 0.5, toon(C.wood3));
    k.collide(cx, zb + 0.5, x1 - x0, 0.95);
    // two bark posts and the plate of a small roof, cut away like every other
    for (const x of [x0 + 0.15, x1 - 0.2]) {
      k.cyl(0.1, 0.12, 4.3, x, 0, zb + 1.4, toon(C.wood3), 8);
      k.collide(x, zb + 1.4, 0.24, 0.24);
    }
    k.cyl(0.08, 0.08, x1 - x0, cx, 4.3 - (x1 - x0) / 2, zb + 1.4, toon(C.wood3), 8, {
      rot: [0, 0, Math.PI / 2],
      cast: false,
    });
    k.light({ kind: "point", pos: [cx, 2.4, zb + 1.7], color: "#8fa0e0", intensity: 5, distance: 6, decay: 1.4 });
  }
  // the lantern, low, and the basin one has to stoop to, with its ladle and front stone
  {
    const x = 6.5;
    const z = -3.3;
    const s = toon(C.grey2);
    k.cyl(0.15, 0.2, 0.85, x, 0, z, s, 8);
    k.cyl(0.44, 0.3, 0.14, x, 0.85, z, s, 8);
    k.box(0.44, 0.5, 0.44, x, 0.99, z, glow(C.brass3, 1.35), { cast: false });
    for (const dx of [-0.23, 0.23]) for (const dz of [-0.23, 0.23]) k.box(0.1, 0.52, 0.1, x + dx, 0.99, z + dz, s);
    k.cyl(0.16, 0.6, 0.26, x, 1.5, z, toon(C.grey3), 6);
    k.sphere(0.12, x, 1.84, z, s);
    k.sphere(0.2, x - 0.25, 1.62, z + 0.3, toon(C.green3), { squash: [1.4, 0.4, 1] });
    k.collide(x, z, 0.9, 0.9);
    k.spot("stonelamp", x, 1.6, z, { reach: 2.5 });
    k.light({
      kind: "point",
      pos: [x + 0.3, 1.15, z + 0.75],
      color: "#ffc27a",
      intensity: 15,
      distance: 6.5,
      decay: 1.6,
      flicker: "bulb",
    });
  }
  {
    const x = 7.6;
    const z = -2.5;
    k.cyl(0.55, 0.62, 0.5, x, 0, z, toon(C.grey1), 9);
    k.cyl(0.5, 0.55, 0.06, x, 0.5, z, toon(C.grey2), 9);
    k.cyl(0.34, 0.34, 0.02, x, 0.555, z, toon(C.blue3, { emissive: C.blue0 }), 10, { cast: false });
    for (const dz of [-0.1, 0.08]) k.box(1.0, 0.05, 0.05, x, 0.58, z + 0.24 + dz, toon(C.brass1), { cast: false });
    k.box(0.05, 0.045, 1.0, x + 0.18, 0.64, z + 0.35, toon(C.wood6), { rot: [0, -0.5, 0] });
    k.cyl(0.11, 0.09, 0.13, x - 0.06, 0.62, z - 0.05, toon(C.wood6), 8);
    k.collide(x, z, 1.2, 1.1);
    const r = rng(23);
    steppingStone(k, x + 0.1, z + 1.05, 0.46, r, 0.12, 3);
    // black pebbles where the water falls
    for (let i = 0; i < 16; i++)
      k.sphere(0.07 + r() * 0.06, x - 0.7 + r() * 1.5, 0.04, z + 0.62 + r() * 0.3, toon(i % 2 ? C.ink3 : C.grey0), {
        squash: [1.2, 0.6, 1],
        cast: false,
      });
  }
  // bamboo against the fence, ferns and evergreen low down
  const canes = [new Kit(), new Kit()];
  for (let i = 0; i < 9; i++) {
    const grove = canes[i % 2]!;
    const x = -0.9 + (i % 5) * 0.4 + (i > 4 ? 0.2 : 0);
    const z = -0.25 + Math.floor(i / 5) * 0.45;
    const h = 3.3 + ((i * 7) % 5) * 0.26;
    grove.cyl(0.07, 0.08, h, x, 0, z, toon(i % 3 ? C.green3 : C.green4), 6);
    for (let ny = 0.7; ny < h; ny += 0.75) grove.cyl(0.095, 0.095, 0.05, x, ny, z, toon(C.green2), 6);
    for (let j = 0; j < 4; j++)
      grove.box(0.5, 0.04, 0.12, x + (j % 2 ? 0.24 : -0.24), h - 0.2 - j * 0.34, z + 0.05, toon(C.green4), {
        rot: [0, j * 0.7, (j % 2 ? -1 : 1) * 0.35],
      });
  }
  for (const [i, c] of canes.entries()) {
    const g = c.build();
    g.position.copy(k.here(6.5, 0, zb + 0.6));
    stirring.push({ g, give: 0.02 + i * 0.008, pace: 0.7 + i * 0.35 });
  }
  k.collide(6.4, zb + 0.6, 2.2, 1.0);
  // a sleeve of woven bamboo between the lantern and the grove
  k.box(1.75, 1.75, 0.08, 6.25, 0.1, -5.7, tex(X.wovenPanel()));
  for (const x of [5.4, 7.1]) k.cyl(0.09, 0.09, 2.05, x, 0, -5.7, toon(C.wood3), 8);
  for (const h of [0.12, 0.95, 1.82]) k.box(1.8, 0.08, 0.16, 6.25, h, -5.7, toon(C.brass0));
  k.collide(6.25, -5.7, 1.9, 0.3);
  const fern = rng(29);
  for (const [x, z, s] of [
    [5.75, -4.6, 0.7],
    [9.7, -1.9, 0.6],
    [9.6, -5.6, 0.7],
    [8.4, -3.5, 0.5],
    [-5.9, 1.15, 0.5],
    [3.9, 1.2, 0.55],
    [-2.0, -2.4, 0.7],
  ] as const) {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + fern();
      const len = s * (0.7 + fern() * 0.3);
      k.push(x, 0.05, z, a);
      k.box(0.13 * s, 0.04, len, 0, 0.26 * s, len / 2, toon(i % 3 ? C.green3 : C.green4), { rot: [-0.45, 0, 0] });
      k.box(0.1 * s, 0.04, len * 0.6, 0, 0.36 * s, len * 1.1, toon(C.green3), { rot: [0.35, 0, 0] });
      k.pop();
    }
    if (s > 0.65) k.collide(x, z, 0.7, 0.7);
  }
  // clipped evergreens, low and round, between the ferns
  for (const [x, z, w] of [
    [-2.9, 1.3, 0.5],
    [6.4, 1.05, 0.6],
    [9.5, 0.75, 0.75],
  ] as const) {
    k.sphere(w, x, 0.2, z, toon(C.green2), { squash: [1.15, 0.62, 0.8] });
    k.sphere(w * 0.82, x - 0.08, 0.32 * w + 0.1, z - 0.06, toon(C.green3), { squash: [1.1, 0.6, 0.8] });
    for (let i = 0; i < 7; i++)
      k.box(
        0.09,
        0.04,
        0.07,
        x + (fern() - 0.5) * w * 1.3,
        0.66 * w + 0.12,
        z + (fern() - 0.5) * w * 0.7,
        toon(C.green4),
        { cast: false },
      );
    k.collide(x, z, w * 1.7, w * 1.2);
  }
  // a stone tied with cord on the last stepping stone: no further this way
  k.sphere(0.17, 8.9, 0.32, -4.2, toon(C.grey2));
  k.box(0.36, 0.05, 0.05, 8.9, 0.36, -4.2, toon(C.ink1));
  k.box(0.05, 0.05, 0.36, 8.9, 0.4, -4.2, toon(C.ink1));
  // the room's light raking out over the shoe stone and across the wet garden
  k.lights.push({
    kind: "spot",
    pos: k.here(0.3, 2.1, -2.4),
    target: k.here(1.25, 0, 1.0),
    color: "#ffc98a",
    intensity: 34,
    distance: 8,
    decay: 1.2,
    angle: 0.42,
    flicker: "bulb",
    seed: 4,
  });
  // and what the sky over the city gives
  k.light({ kind: "point", pos: [3.4, 4.0, 1.2], color: "#a4acc4", intensity: 9, distance: 8, decay: 1.3 });
  k.light({ kind: "point", pos: [8.8, 3.8, -0.8], color: "#97a4cc", intensity: 9, distance: 7, decay: 1.3 });
  k.light({ kind: "point", pos: [-4.6, 3.8, 0.8], color: "#97a4cc", intensity: 9, distance: 7, decay: 1.3 });

  const group = k.build();
  group.add(...lanterns, shadow, ...stirring.map((q) => q.g));
  /** Points of the garden where moss breathes out its damp, and the lamps that draw insects. */
  const moss = [
    [-5.9, 1.1],
    [-2.4, -2.5],
    [6.2, -4.3],
    [6.6, 0.9],
    [9.6, 0.4],
  ].map(([x, z]) => k.here(x, 0.08, z));
  const lamp = k.here(6.5, 1.3, -3.3);
  const home = shadow.position.x;
  const flat = (p: THREE.Vector3) => ({ x: p.x, z: p.z });

  return {
    group,
    animate: (t) => {
      lanterns.forEach((g, i) => (g.rotation.z = (0.03 + 0.12 * wind.gust) * Math.sin(t * 1.1 + i * 1.7)));
      for (const { g, give, pace } of stirring) {
        g.rotation.z = -give * (0.35 + 2.2 * wind.gust) * (0.6 + 0.4 * Math.sin(t * pace * 2.1 + g.position.x));
        g.rotation.x = give * 0.6 * Math.sin(t * pace * 1.3 + 2);
      }
      // the flame behind the paper, breathing
      paper.emissiveIntensity = 0.86 + 0.07 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 7.3 + 20);
      // she reaches, settles, and is still
      // the story may call for it ("hostess") when the text speaks of the shadow
      const called = sinceCue("hostess");
      const u = called < 12 ? called + 1.8 : t % 23;
      const reach = Math.min(1, Math.max(0, u - 2)) * Math.min(1, Math.max(0, 6.5 - u));
      shadow.position.x = home + Math.round((0.17 - 0.26 * reach) * 16) / 16;
      shadow.rotation.z = Math.round(reach * 3) * 0.035;
    },
    wind: { x: 0.45, z: 0.12, gusty: 0.55 },
    tread: (wx, wz) => {
      const x = wx - SHIFT.x;
      const z = wz - SHIFT.z;
      return x > MAT.x0 - 0.3 && x < MAT.x1 + 0.3 && z < MAT.z1 + 0.3 ? null : "wet";
    },
    fx: [
      // the kettle: a thread that thickens and is gone
      {
        kind: "plume",
        at: [steam],
        count: 16,
        height: 2.1,
        width: 0.3,
        size: 0.2,
        pace: 0.13,
        lean: 0.25,
        color: C.skin1,
        opacity: 0.26,
      },
      // mist lying on the moss, no higher than a hand
      {
        kind: "plume",
        at: moss,
        count: 7,
        height: 0.45,
        width: 2.6,
        size: 1.1,
        pace: 0.05,
        lean: 0.5,
        color: C.green5,
        boost: 0.6,
        opacity: 0.13,
      },
      // one drop at a time from the ladle into the basin
      {
        kind: "ripples",
        on: [{ ...flat(k.here(7.6, 0, -2.5)), rx: 0.2, rz: 0.17, y: 0.58 }],
        count: 2,
        rate: 0.32,
        size: 0.55,
        opacity: 0.8,
      },
      { kind: "swarm", at: [lamp], count: 6, radius: 0.75, pace: 0.9, color: C.skin1, seed: 82 },
      { kind: "swarm", at: [k.here(-3.1, 1.2, -3.3)], count: 3, radius: 0.5, pace: 0.8, color: C.skin0, seed: 85 },
      { kind: "halo", at: [lamp], radius: 1.5, color: C.brass3, strength: 0.13, waver: 0.25 },
      { kind: "halo", at: [k.here(-3.1, 0.6, -3.1)], radius: 1.0, color: C.skin0, strength: 0.12, waver: 0.2 },
      // a bamboo leaf now and then, taking its time
      {
        kind: "drift",
        box: { min: k.here(5.4, 0.05, -6.4), max: k.here(10, 4.4, 1.2) },
        colors: [C.green5, C.brass2, C.green4],
        count: 5,
        size: 0.13,
        fall: 0.4,
        sway: 0.6,
        tumble: true,
      },
      // the wet on the stones, winking
      {
        kind: "glints",
        box: { min: k.here(-7, 0.23, -1.2), max: k.here(9.2, 0.23, 0.9) },
        count: 26,
        pace: 0.8,
        color: C.skin1,
        boost: 1,
        seed: 63,
      },
    ],
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: -9.4 + SHIFT.x, z: -0.5 + SHIFT.z, yaw: Math.PI * 0.55 } },
    cameraBounds: { minX: -2.2, maxX: 2.2, minZ: -4.2, maxZ: -3 },
    ambience: "tokyo",
    fill: { sky: "#52659a", ground: "#2a1e36", intensity: 3.3 },
    heightAt: (wx, wz) => {
      const x = wx - SHIFT.x;
      const z = wz - SHIFT.z;
      if (x < MAT.x0 || x > MAT.x1 || z < MAT.z0 || z > MAT.z1 + 0.3) return 0;
      // Márta kneels: the seated pose is made for a chair, so she sits lower, the floor
      // hides its shins, and the set gives her folded ones. Nobody else can stand here.
      return Math.abs(x - SEAT.x) < 0.3 && Math.abs(z - SEAT.z) < 0.3 ? MAT.h - 0.55 : MAT.h;
    },
  };
}

export const buildTokyo: SetBuilder = (variant) => (variant === "tea" ? teaSet() : officeSet());
