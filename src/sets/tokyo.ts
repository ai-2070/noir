/**
 * Tokyo, August. Two dioramas: Ito's office in Marunouchi (cool glass, blinds,
 * an empty leather case) and, as the `tea` variant, a warm teahouse behind
 * Shibuya with its wet alley. OWNER: lane C4.
 */
import * as THREE from "three";
import type { SetBuilder, SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { paperTexture, plankTexture, rng } from "../engine/textures";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";
import * as X from "./tokyo-textures";
import * as V from "./villa-kit";

const FRONT = 3;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

// ---------------------------------------------------------------------------
// Marunouchi
// ---------------------------------------------------------------------------

/** A go board on its four short feet, a bowl of stones at each side. */
function goBoard(k: Kit, x: number, z: number) {
  for (const dx of [-0.48, 0.48])
    for (const dz of [-0.48, 0.48]) k.box(0.2, 0.22, 0.2, x + dx, 0, z + dz, toon(C.wood2));
  k.box(1.4, 0.5, 1.4, x, 0.22, z, toon(C.wood5));
  k.box(1.42, 0.06, 1.42, x, 0.66, z, toon(C.wood6));
  for (let i = -2; i <= 2; i++) {
    k.box(1.18, 0.006, 0.03, x, 0.72, z + i * 0.28, toon(C.wood2), { cast: false });
    k.box(0.03, 0.006, 1.18, x + i * 0.28, 0.722, z, toon(C.wood2), { cast: false });
  }
  for (const [i, j, black] of [
    [-2, -1, 1],
    [-1, -1, 0],
    [-1, 0, 1],
    [0, 0, 0],
    [0, 1, 1],
    [1, 1, 0],
    [1, -1, 1],
    [-1, 2, 0],
  ])
    k.cyl(0.12, 0.12, 0.07, x + i! * 0.28, 0.72, z + j! * 0.28, toon(black ? C.ink1 : C.grey6), 8);
  for (const [dx, color] of [
    [-1.05, C.ink2],
    [1.05, C.grey5],
  ] as const) {
    k.cyl(0.26, 0.18, 0.24, x + dx, 0, z + 0.2, toon(C.wood1), 10);
    k.cyl(0.2, 0.2, 0.02, x + dx, 0.24, z + 0.2, toon(color), 10);
  }
  k.collide(x, z, 2.5, 1.5);
}

/**
 * The lift at the cut edge of the floor: steel doors slid half back under a lit
 * sign, the warm light of the car spilling in between them.
 */
function lift(k: Kit, x: number, z: number) {
  const steel = toon(C.grey3);
  const groove = toon(C.grey2);
  const brass = toon(C.brass2);
  // the car's light lying on the floor, and the chequer plate of the threshold
  k.decal(2.1, 1.5, x, 0.014, z - 0.7, toon(C.wood7, { emissive: C.wood1 }));
  k.decal(1.7, 1.0, x, 0.02, z - 0.5, toon(C.skin1, { emissive: C.wood2 }));
  k.box(2.1, 0.06, 0.5, x, 0, z, toon(C.grey4), { cast: false });
  for (let i = 0; i < 9; i++)
    k.decal(0.1, 0.34, x - 0.92 + i * 0.23, 0.065, z, groove, { rot: [0, i % 2 ? 0.7 : -0.7, 0] });
  k.box(2.1, 0.07, 0.07, x, 0, z - 0.29, brass, { cast: false });
  for (const s of [-1, 1]) {
    // a door leaf, its ribs, and the jamb it slides into
    const door = x + s * 1.55;
    k.box(1.0, 1.55, 0.2, door, 0, z, steel);
    k.box(1.02, 0.07, 0.24, door, 1.55, z, toon(C.grey5));
    for (const dx of [-0.3, 0, 0.3]) k.box(0.07, 1.4, 0.02, door + dx, 0.08, z + 0.11, groove, { cast: false });
    k.box(0.09, 1.55, 0.24, x + s * 1.04, 0, z, toon(C.grey5));
    k.box(0.34, 2.05, 0.34, x + s * 2.22, 0, z, toon(C.grey2));
    k.box(0.4, 0.09, 0.4, x + s * 2.22, 2.05, z, brass);
  }
  // the sign on the left door, and the arrow and call button on the right
  k.push(x - 1.55, 0.7, z + 0.13);
  signPlate(k, plateTexture("LIFT", C.grey6, C.ink2));
  k.pop();
  const lamp = glow(C.neonTeal, 1.4);
  for (let i = 0; i < 3; i++)
    k.box(0.42 - i * 0.16, 0.02, 0.09, x + 2.22, 2.15, z + 0.1 - i * 0.1, lamp, { cast: false });
  k.box(0.14, 0.24, 0.04, x + 2.22, 0.85, z + 0.19, lamp, { cast: false });
  k.collide(x - 1.55, z, 1.0, 0.3);
  k.collide(x + 1.55, z, 1.0, 0.3);
  k.light({ kind: "point", pos: [x, 1.6, z + 0.1], color: "#ffd59a", intensity: 7, distance: 4.5, decay: 1.5 });
}

/** A tall paper lamp in a black frame: the lattice keeps it from reading as a blob. */
function paperLamp(k: Kit) {
  const frame = toon(C.ink2);
  k.box(0.86, 0.12, 0.86, 0, 0, 0, frame);
  for (const x of [-0.31, 0.31]) for (const z of [-0.31, 0.31]) k.box(0.09, 2.5, 0.09, x, 0.12, z, frame);
  k.box(0.54, 1.9, 0.54, 0, 0.55, 0, glow("#d99a5a", 0.95), { cast: false });
  for (const y of [0.5, 1.12, 1.76, 2.42]) {
    k.box(0.64, 0.07, 0.04, 0, y, 0.3, frame, { cast: false });
    for (const x of [-0.3, 0.3]) k.box(0.04, 0.07, 0.64, x, y, 0, frame, { cast: false });
  }
  k.box(0.05, 1.9, 0.03, 0, 0.55, 0.29, frame, { cast: false });
  k.box(0.8, 0.09, 0.8, 0, 2.55, 0, frame);
  k.box(0.46, 0.04, 0.46, 0, 2.64, 0, toon(C.wood5, { emissive: C.wood2 }), { cast: false });
  return new THREE.Vector3(0, 1.9, 0.3);
}

function officeSet(): SetDef {
  const k = new Kit();
  const { mats, wall, cap, backWall, floor, frontRail } = shell(k);
  const paper = tex(X.officeWall());
  const zb = -9;

  floor(-12 - T, 12 + T, zb - T, FRONT, tex(X.carpetTiles()), 2);
  // three tall windows
  const holes = [
    { a: -10.4, b: -5.4 },
    { a: -3.5, b: 3.5 },
    { a: 5.4, b: 8.4 },
  ];
  backWall(-12 - T, -4.4, zb, paper, { ...holes[0], y0: 1.0, y1: 4.2 });
  backWall(-4.4, 4.4, zb, paper, { ...holes[1], y0: 1.0, y1: 4.2 });
  backWall(4.4, 12 + T, zb, paper, { ...holes[2], y0: 1.0, y1: 4.2 });
  wall(-12 - T, -12, zb, FRONT, paper);
  cap(-12 - T, -12, zb, FRONT);
  wall(12, 12 + T, zb, FRONT, paper);
  cap(12, 12 + T, zb, FRONT);
  frontRail(-12, 12, FRONT);

  // the views hang just behind the glass: deeper in, the 0.7u reveal hides most of them
  k.windows.push({ center: new THREE.Vector3(-7.9, 2.6, zb - 0.08), w: 5, h: 3.2, seed: 1 });
  k.windows.push({ center: new THREE.Vector3(6.9, 2.6, zb - 0.08), w: 3, h: 3.2, seed: 5 });
  k.add(new THREE.PlaneGeometry(7, 3.25), 0, 2.6, zb - 0.08, X.stationView(), { cast: false });

  const frame = toon(C.ink3);
  const slat = toon(C.grey1);
  for (const { a, b } of holes) {
    const w = b - a;
    const cx = (a + b) / 2;
    k.box(w + 0.2, 0.14, 0.34, cx, 0.92, zb + 0.04, mats.trim);
    k.box(w + 0.2, 0.2, 0.26, cx, 4.18, zb + 0.05, toon(C.grey2));
    for (const x of [a, cx, b]) k.box(0.1, 3.2, 0.1, x, 1.0, zb - 0.02, frame);
    // venetian blind drawn most of the way up
    for (let y = 3.78; y < 4.15; y += 0.14) k.box(w - 0.06, 0.07, 0.08, cx, y, zb + 0.04, slat, { cast: false });
    k.box(w - 0.02, 0.1, 0.14, cx, 3.66, zb + 0.06, toon(C.grey3), { cast: false });
    for (const x of [a + 0.5, b - 0.5]) k.box(0.04, 1.3, 0.04, x, 2.4, zb + 0.12, toon(C.grey3), { cast: false });
  }
  k.spot("window", 0, 2.6, zb + 0.5, { reach: 3.2 });

  // framed calligraphy between the windows, radiator units under them
  k.push(4.45, 2.55, zb + 0.02);
  P.framed(k, X.calligraphy(), 1.0, 1.875);
  k.pop();
  for (const x of [-7.9, 6.9]) {
    k.box(3.4, 0.6, 0.45, x, 0, zb + 0.28, toon(C.grey2));
    for (let i = -7; i <= 7; i++) k.box(0.1, 0.02, 0.36, x + i * 0.2, 0.6, zb + 0.28, toon(C.ink3), { cast: false });
  }

  // Ito's desk: a slab of dark wood on steel, nothing on it but the case
  {
    const z = -4.6;
    const top = 1.5;
    k.box(4.4, 0.16, 1.9, 0, top - 0.16, z, V.wood.dark(), { worldUV: [1.5, 1.5] });
    for (const s of [-1, 1]) {
      k.box(0.12, top - 0.16, 1.7, s * 1.95, 0, z, toon(C.grey3));
      k.box(0.3, 0.06, 1.8, s * 1.95, 0, z, toon(C.grey2));
    }
    k.box(3.8, 0.7, 0.08, 0, 0.55, z - 0.55, V.wood.mid(), { worldUV: [1.5, 1.5] });
    k.collide(0, z, 4.4, 1.9);
    // the empty leather case: base with velvet bed, lid standing open
    const cx = 0.35;
    const cz = z + 0.15;
    k.box(1.25, 0.2, 0.9, cx, top, cz, toon(C.wood4));
    k.box(1.05, 0.03, 0.7, cx, top + 0.2, cz, toon(C.red3), { cast: false });
    k.box(0.72, 0.03, 0.5, cx, top + 0.22, cz, toon(C.red1), { cast: false });
    k.box(1.25, 0.14, 0.85, cx, top + 0.34, cz - 0.62, toon(C.wood4), { rot: [1.25, 0, 0] });
    k.box(1.05, 0.04, 0.66, cx, top + 0.38, cz - 0.55, toon(C.red2), { rot: [1.25, 0, 0], cast: false });
    for (const s of [-1, 1]) k.box(0.1, 0.06, 0.06, cx + s * 0.35, top + 0.14, cz + 0.46, toon(C.brass3));
    k.spot("case", cx, 2.2, cz, { reach: 3.0 });
    k.push(-1.55, top, z - 0.1);
    k.cyl(0.24, 0.3, 0.05, 0, 0, 0, toon(C.ink2), 10);
    k.box(0.05, 0.7, 0.05, 0, 0.05, -0.05, toon(C.grey3), { rot: [-0.25, 0, 0] });
    k.box(0.7, 0.1, 0.22, 0.2, 0.72, 0.05, toon(C.grey2));
    k.box(0.6, 0.02, 0.16, 0.2, 0.7, 0.05, glow(C.light, 2.4), { cast: false });
    k.light({
      kind: "point",
      pos: [0.3, 0.6, 0.35],
      color: "#ffe2b0",
      intensity: 8,
      distance: 7,
      decay: 1.6,
      shadow: true,
    });
    k.pop();
    V.glass(k, 1.75, top, z + 0.3, C.green5);
    // Ito's chair
    k.box(1.2, 0.2, 1.0, -0.3, 0.9, -6.3, toon(C.ink4));
    k.box(1.3, 1.6, 0.2, -0.3, 1.1, -6.82, toon(C.ink4));
    k.box(0.14, 0.9, 0.14, -0.3, 0, -6.3, toon(C.grey3));
    k.box(1.0, 0.1, 0.16, -0.3, 0, -6.3, toon(C.grey2));
    k.box(0.16, 0.1, 1.0, -0.3, 0, -6.3, toon(C.grey2));
    k.spot("ito", -0.3, 0, -6.2, { reach: 3.9 });
  }

  // a deep red rug with a pale line under the visitors' corner
  k.decal(9, 4.5, 0, 0.012, -2.0, tex(X.officeRug()));
  // two low guest chairs in cognac leather on chrome, and a smoked glass table
  for (const [x, a] of [
    [-3.4, 0.85],
    [3.4, -0.85],
  ]) {
    k.push(x, 0, -1.6, Math.PI + a);
    for (const s of [-1, 1]) {
      k.box(0.09, 0.09, 1.3, s * 0.76, 1.12, 0, toon(C.grey4));
      for (const lz of [-0.55, 0.55]) k.box(0.09, 1.12, 0.09, s * 0.76, 0, lz, toon(C.grey3));
    }
    k.box(1.34, 0.3, 1.2, 0, 0.55, 0, toon(C.wood4));
    k.box(1.2, 0.1, 0.9, 0, 0.85, 0.1, toon(C.wood5));
    k.box(1.34, 1.0, 0.24, 0, 0.85, -0.5, toon(C.wood4));
    k.box(1.2, 0.1, 0.26, 0, 1.85, -0.5, toon(C.wood5));
    k.collide(0, 0, 1.5, 1.3);
    k.pop();
  }
  k.box(1.9, 0.08, 1.05, 0, 0.78, -1.5, toon(C.ink4, { emissive: C.ink2 }));
  k.box(1.96, 0.04, 1.11, 0, 0.75, -1.5, toon(C.grey4));
  for (const s of [-1, 1]) k.box(0.08, 0.76, 0.9, s * 0.8, 0, -1.5, toon(C.grey3));
  k.collide(0, -1.5, 1.8, 1.0);
  V.put(k, "teaCup", -0.5, 0.86, -1.3, 0, () => k.cyl(0.1, 0.07, 0.13, 0, 0, 0, toon(C.grey6), 8));
  V.put(k, "teaCup", 0.55, 0.86, -1.65, 0, () => k.cyl(0.1, 0.07, 0.13, 0, 0, 0, toon(C.grey6), 8));
  k.box(0.56, 0.03, 0.4, 0.05, 0.86, -1.45, toon(C.grey5), { rot: [0, 0.35, 0] });
  k.box(0.5, 0.008, 0.12, 0.08, 0.892, -1.52, toon(C.red4), { rot: [0, 0.35, 0], cast: false });
  k.cyl(0.14, 0.12, 0.06, -0.55, 0.86, -1.7, toon(C.grey3), 10);

  // the liaison's side table with the Interpol folder
  k.push(6.6, 0, -3.4, -0.2);
  k.box(2.2, 0.12, 1.2, 0, 1.2, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  for (const s of [-1, 1]) k.box(0.1, 1.2, 1.0, s * 0.95, 0, 0, toon(C.grey3));
  k.collide(0, 0, 2.2, 1.2);
  k.box(0.8, 0.05, 0.6, -0.35, 1.32, 0.1, toon(C.brass1), { rot: [0, 0.2, 0] });
  k.decal(0.55, 0.7, 0.4, 1.33, 0, tex(paperTexture(11)), { rot: [0, 0, -0.2] });
  k.decal(0.55, 0.7, 0.55, 1.335, 0.1, tex(paperTexture(12)), { rot: [0, 0, 0.1] });
  k.box(0.3, 0.02, 0.2, -0.45, 1.37, 0.05, toon(C.red4), { cast: false });
  V.put(k, "briefcase", -0.6, 0, 0.85, 0, () => {
    k.box(0.9, 0.55, 0.22, 0, 0, 0, toon(C.ink3));
    k.box(0.3, 0.08, 0.06, 0, 0.55, 0, toon(C.grey3));
  });
  k.spot("file", 0, 1.9, 0.2, { reach: 2.8 });
  k.pop();
  k.spot("liaison", 5.0, 0, -5.4, { reach: 2.9, face: -0.45 });

  // the secretary's corner: call log, telephone, flat screen
  k.push(-7.8, 0, -4.6, 0.12);
  k.box(3.0, 0.12, 1.4, 0, 1.38, 0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  for (const s of [-1, 1]) k.box(0.1, 1.38, 1.3, s * 1.4, 0, 0, toon(C.grey3));
  k.box(2.7, 0.9, 0.08, 0, 0.4, 0.6, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.box(2.7, 0.05, 0.02, 0, 0.82, 0.65, toon(C.grey4), { cast: false });
  k.collide(0, 0, 3.0, 1.4);
  k.box(1.1, 0.75, 0.08, -0.55, 1.65, -0.2, toon(C.ink2));
  k.box(0.96, 0.62, 0.02, -0.55, 1.72, -0.15, glow(C.blue3, 1.1), { cast: false });
  k.box(0.14, 0.18, 0.14, -0.55, 1.5, -0.22, toon(C.grey2));
  V.put(k, "deskPhone", 0.6, 1.5, -0.2, 0, () => {
    k.box(0.55, 0.14, 0.45, 0, 0, 0, toon(C.ink3));
    k.box(0.5, 0.1, 0.14, 0, 0.14, -0.12, toon(C.ink4));
    k.box(0.22, 0.02, 0.2, 0.08, 0.14, 0.08, toon(C.grey4), { cast: false });
  });
  // the log book, open
  for (const s of [-1, 1]) k.box(0.4, 0.05, 0.55, 0.55 + s * 0.21, 1.5, 0.3, toon(C.grey6));
  for (let i = 0; i < 5; i++) k.box(0.3, 0.01, 0.03, 0.34, 1.555, 0.12 + i * 0.09, toon(C.grey2), { cast: false });
  k.box(0.32, 0.012, 0.035, 0.77, 1.556, 0.3, toon(C.red4), { cast: false });
  k.spot("phone", 0.6, 2.1, 0.2, { reach: 2.8 });
  k.pop();
  k.push(-7.8, 0, -6.2);
  P.swivelChair(k);
  k.pop();
  k.light({ kind: "point", pos: [-7.6, 3.0, -4.4], color: "#cfe0ff", intensity: 5, distance: 7, decay: 1.5 });

  // Ito's library cabinet and files along the right
  k.push(10.4, 0, zb + 0.45);
  V.libraryCase(k, 2.4, 12, 3.9);
  k.pop();
  k.box(2.0, 2.4, 0.03, 10.4, 1.05, zb + 0.9, toon(C.blue4, { transparent: true, opacity: 0.18 }), { cast: false });
  k.spot("books", 10.4, 2.4, zb + 1.0, { reach: 3.0 });
  for (const x of [-11.3]) {
    for (const z of [-7.9, -6.6]) {
      k.push(x, 0, z, Math.PI / 2);
      P.filingCabinet(k);
      k.pop();
    }
  }

  // the old pine in its tray
  k.push(-4.3, 0, -7.9);
  k.box(1.3, 1.1, 0.8, 0, 0, 0, V.wood.dark(), { worldUV: [1.5, 1.5] });
  V.put(k, "bonsai", 0, 1.1, 0, 0, () => {
    k.box(0.9, 0.18, 0.55, 0, 0, 0, toon(C.blue2));
    k.cyl(0.07, 0.12, 0.35, -0.1, 0.18, 0, toon(C.wood3), 6, { rot: [0, 0, -0.35] });
    k.cyl(0.05, 0.07, 0.3, 0.06, 0.45, 0, toon(C.wood3), 6, { rot: [0, 0, 0.5] });
    for (const [x, y, z, r] of [
      [-0.2, 0.75, 0, 0.3],
      [0.22, 0.62, 0.08, 0.24],
      [0.02, 0.92, -0.04, 0.22],
    ])
      k.sphere(r, x, y, z, toon(C.green3), { squash: [1.3, 0.55, 1] });
  });
  k.collide(0, 0, 1.3, 0.8);
  k.spot("bonsai", 0, 2.2, 0.3, { reach: 2.6 });
  k.pop();

  // a low credenza along the front, with one branch in a bowl
  k.box(3.6, 0.9, 0.8, 6.6, 0, 2.0, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.box(3.7, 0.08, 0.9, 6.6, 0.9, 2.0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  for (const dx of [-0.9, 0, 0.9]) k.box(0.06, 0.3, 0.04, 6.6 + dx, 0.3, 2.42, toon(C.grey4));
  k.cyl(0.34, 0.22, 0.16, 5.6, 0.98, 2.0, toon(C.blue2), 12);
  k.box(0.05, 0.8, 0.05, 5.55, 1.08, 2.0, toon(C.wood3), { rot: [0, 0, 0.45] });
  k.box(0.04, 0.45, 0.04, 5.68, 1.08, 2.0, toon(C.wood3), { rot: [0, 0, -0.5] });
  for (const [x, y] of [
    [5.36, 1.76],
    [5.24, 1.56],
    [5.86, 1.46],
  ])
    k.sphere(0.09, x, y, 2.02, toon(C.neonPinkLt));
  for (let i = 0; i < 3; i++)
    k.box(0.8, 0.05, 0.56, 7.5, 0.98 + i * 0.05, 2.0, toon([C.grey5, C.red3, C.grey4][i]), { rot: [0, i * 0.12, 0] });
  k.collide(6.6, 2.0, 3.7, 0.9);

  // where visitors wait by the lift: a bench, umbrellas, and a go game left
  // half played on its block
  k.push(-3.4, 0, 1.9);
  P.bench(k, 2.6);
  k.pop();
  k.box(0.5, 0.05, 0.4, -3.9, 0.94, 1.9, toon(C.grey5), { rot: [0, 0.3, 0] });
  k.push(-5.5, 0, 2.35);
  P.umbrellaStand(k);
  k.pop();
  k.collide(-5.5, 2.35, 0.55, 0.55);
  goBoard(k, 0.6, 1.8);

  k.push(-10.8, 0, 1.4);
  V.palm(k, 1);
  k.pop();
  k.collide(-10.8, 1.4, 0.9, 0.9);
  k.push(10.9, 0, 1.4);
  V.palm(k, 3);
  k.pop();
  k.collide(10.9, 1.4, 0.9, 0.9);
  k.push(11.2, 0, -2.4, -Math.PI / 2);
  P.coatRack(k);
  k.pop();
  k.push(8.5, 3.5, zb);
  P.wallClock(k);
  k.pop();
  lift(k, -7.6, FRONT - 0.3);
  k.spot("exit", -7.6, 1.3, 1.9, { reach: 2.9 });

  k.push(9.2, 0, -0.7);
  const reading = paperLamp(k);
  k.light({
    kind: "point",
    pos: [reading.x, reading.y, reading.z + 0.2],
    color: "#ffc27a",
    intensity: 11,
    distance: 7,
    decay: 1.6,
  });
  k.collide(0, 0, 0.9, 0.9);
  k.pop();

  // the neon again, lying on the carpet under each window
  for (const [x, color, seed] of [
    [-7.9, "#ff4d7d", 10],
    [6.9, "#39d0c8", 13],
  ] as const)
    k.light({
      kind: "point",
      pos: [x, 1.7, zb + 1.7],
      color,
      intensity: 9,
      distance: 8,
      decay: 1.3,
      flicker: "neon",
      seed,
    });

  // neon pouring in through the blinds, pink from the left, teal from the right
  k.lights.push({
    kind: "point",
    pos: new THREE.Vector3(-7.9, 3.4, zb - 1.4),
    color: "#ff4d7d",
    intensity: 11,
    distance: 11,
    decay: 1.3,
    flicker: "neon",
    seed: 10,
  });
  k.lights.push({
    kind: "point",
    pos: new THREE.Vector3(6.9, 3.4, zb - 1.4),
    color: "#39d0c8",
    intensity: 11,
    distance: 11,
    decay: 1.3,
    flicker: "neon",
    seed: 13,
  });
  const winC = new THREE.Vector3(-0.4, 2.7, zb);
  const dir = new THREE.Vector3(0.25, -Math.sin(0.48), Math.cos(0.48)).normalize();
  k.lights.push({
    kind: "spot",
    pos: winC.clone().addScaledVector(dir, -24),
    target: winC.clone().addScaledVector(dir, 8),
    color: "#8fc0ff",
    intensity: 8,
    distance: 0,
    decay: 0,
    angle: 0.17,
    shadow: true,
    cookie: "blinds",
  });
  // recessed ceiling spots left on for the visitors
  k.light({ kind: "point", pos: [1.2, 4.4, -1.6], color: "#b9cdf0", intensity: 11, distance: 11, decay: 1.3 });
  k.light({ kind: "point", pos: [-5.5, 4.4, -0.6], color: "#b9cdf0", intensity: 9, distance: 11, decay: 1.3 });
  k.light({ kind: "point", pos: [0, 4.3, -5.6], color: "#ffe2b0", intensity: 11, distance: 9, decay: 1.4 });
  k.light({ kind: "point", pos: [8.6, 3.6, -4.2], color: "#ffd59a", intensity: 9, distance: 8, decay: 1.5 });
  k.light({ kind: "point", pos: [-1.2, 3.6, 2.2], color: "#ffd59a", intensity: 6, distance: 7, decay: 1.4 });

  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: -7.4, z: 0.6, yaw: Math.PI * 0.75 } },
    cameraBounds: { minX: -3.5, maxX: 3.5, minZ: -5.2, maxZ: -3 },
    ambience: "tokyo",
    fill: { sky: "#5a74a4", ground: "#2a2240", intensity: 3.4 },
    occluders: [{ pos: new THREE.Vector3(0, 10, zb - 0.35), size: new THREE.Vector3(25.4, 10.8, 0.7) }],
    dust: [{ min: new THREE.Vector3(-3, 0.4, -7), max: new THREE.Vector3(3, 3.2, -2), count: 18, color: C.blue3 }],
  };
}

// ---------------------------------------------------------------------------
// The teahouse
// ---------------------------------------------------------------------------

/** The raised mat floor of the tea room. */
const MAT = { x0: -2.4, x1: 11.2, z0: -8, z1: 0.4, h: 0.18 };

function teaSet(): SetDef {
  const k = new Kit();
  const { wall, cap, backWall, floor, frontRail, partition } = shell(k);
  const plaster = tex(X.plaster());
  const boards = tex(X.fence());
  const zb = -8;
  const steam = new THREE.Vector3();

  // alley x [-12, -4], house x [-4, 12]
  floor(-12 - T, -4, zb - T, FRONT, tex(X.gravel()), 3);
  floor(-4, 12 + T, zb - T, FRONT, tex(plankTexture()), 4);
  backWall(-12 - T, -4, zb, boards, { a: -10.5, b: -6, y0: 3.0, y1: 4.55 });
  backWall(-4, 12 + T, zb, plaster);
  wall(-12 - T, -12, zb, FRONT, boards);
  cap(-12 - T, -12, zb, FRONT);
  wall(12, 12 + T, zb, FRONT, plaster);
  cap(12, 12 + T, zb, FRONT);
  partition(-4, zb - T, FRONT, boards, plaster, { a: -3.4, b: 0.2, h: 3.4 });
  frontRail(-12, 12, FRONT);
  k.windows.push({ center: new THREE.Vector3(-8.25, 3.6, zb - T - 0.4), w: 5.4, h: 2.4, seed: 5 });

  // ------------------------------------------------------------- the alley
  // stepping stones up to the noren: rough granite, each its own shape, bedded
  // in the earth with a dark joint round it and moss in the lee
  {
    const top = tex(X.stone());
    const side = toon(C.grey1);
    const bed = toon(C.ink1);
    const r = rng(17);
    for (const [x, z, size] of [
      [-10.2, 0.9, 0.72],
      [-9.0, 0.1, 0.62],
      [-7.8, -0.5, 0.7],
      [-6.6, -1.2, 0.6],
      [-5.3, -1.5, 0.68],
    ] as const) {
      const sides = 8;
      const reach = Array.from({ length: sides }, () => 0.72 + r() * 0.42);
      const a = r() * Math.PI;
      const slab = (scale: number, h: number) => {
        const g = new THREE.CylinderGeometry(size * scale, size * scale, h, sides);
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
      k.add(slab(1.14, 0.02), x, 0.012, z, bed, { rot: [0, a, 0], cast: false });
      k.add(slab(1, 0.16), x, 0.08, z, side, { rot: [0, a, 0] });
      k.add(slab(0.9, 0.04), x, 0.175, z, top, { rot: [0, a, 0], worldUV: [2, 2] });
      for (let i = 0; i < 7; i++) {
        const b = 2.6 + r() * 1.9;
        k.sphere(0.07 + r() * 0.06, x + Math.sin(b) * size, 0.04, z + Math.cos(b) * size * 0.85, toon(C.green3), {
          squash: [1.3, 0.5, 1],
          cast: false,
        });
      }
    }
  }
  // stone lantern
  {
    const x = -7.6;
    const z = -3.4;
    const s = toon(C.grey2);
    k.cyl(0.42, 0.52, 0.22, x, 0, z, s, 8);
    k.cyl(0.14, 0.18, 0.9, x, 0.22, z, s, 8);
    k.cyl(0.42, 0.3, 0.14, x, 1.12, z, s, 8);
    k.box(0.44, 0.56, 0.44, x, 1.26, z, glow(C.brass3, 1.35), { cast: false });
    for (const dx of [-0.23, 0.23]) for (const dz of [-0.23, 0.23]) k.box(0.08, 0.58, 0.08, x + dx, 1.26, z + dz, s);
    k.box(0.5, 0.06, 0.04, x, 1.52, z + 0.24, s);
    k.cyl(0.14, 0.5, 0.24, x, 1.84, z, toon(C.grey3), 6);
    k.sphere(0.11, x, 2.16, z, s);
    k.collide(x, z, 0.95, 0.95);
    k.spot("stonelamp", x, 1.8, z, { reach: 2.5 });
    k.light({
      kind: "point",
      pos: [x, 1.45, z + 0.5],
      color: "#ffc27a",
      intensity: 6,
      distance: 6,
      decay: 1.6,
      flicker: "bulb",
    });
  }
  // bamboo against the fence
  for (let i = 0; i < 11; i++) {
    const x = -11.5 + (i % 5) * 0.34 + (i > 4 ? 0.14 : 0);
    const z = -7.3 + Math.floor(i / 5) * 0.4;
    const h = 3.2 + ((i * 7) % 5) * 0.28;
    k.cyl(0.07, 0.08, h, x, 0, z, toon(i % 3 ? C.green3 : C.green4), 6);
    for (let y = 0.7; y < h; y += 0.75) k.cyl(0.095, 0.095, 0.05, x, y, z, toon(C.green2), 6);
    for (let j = 0; j < 4; j++)
      k.box(0.5, 0.04, 0.12, x + (j % 2 ? 0.24 : -0.24), h - 0.2 - j * 0.34, z + 0.05, toon(C.green4), {
        rot: [0, j * 0.7, (j % 2 ? -1 : 1) * 0.35],
      });
  }
  k.collide(-10.7, -7.1, 2.4, 1.2);
  // the vending machine, humming
  k.box(1.5, 2.9, 0.85, -5.4, 0, -7.45, toon(C.red3));
  k.box(
    1.34,
    2.3,
    0.04,
    -5.4,
    0.45,
    -7.0,
    toon("#c9dbe6", { map: X.vending(), emissive: C.blue0, emissiveIntensity: 0.9 }),
    { cast: false },
  );
  k.box(1.34, 0.22, 0.05, -5.4, 2.64, -7.0, glow(C.neonTealLt, 1.2), { cast: false });
  k.collide(-5.4, -7.45, 1.5, 0.85);
  k.spot("vending", -5.4, 2.2, -6.8, { reach: 2.7 });
  k.light({
    kind: "point",
    pos: [-5.6, 2.0, -5.9],
    color: "#a3fff0",
    intensity: 5,
    distance: 7,
    decay: 1.5,
    flicker: "neon",
    seed: 13,
  });
  // a bicycle and a drain grate
  V.put(
    k,
    "bicycle",
    -9.3,
    0,
    -5.6,
    0.12,
    () => {
      const c = toon(C.ink4);
      for (const x of [-0.72, 0.72]) {
        k.add(new THREE.TorusGeometry(0.5, 0.05, 4, 16), x, 0.55, 0, toon(C.grey1));
        k.box(0.08, 0.08, 0.08, x, 0.51, 0, toon(C.grey3));
      }
      k.box(1.1, 0.07, 0.07, 0, 0.55, 0, c, { rot: [0, 0, 0.05] });
      k.box(0.07, 0.75, 0.07, -0.25, 0.55, 0, c, { rot: [0, 0, 0.35] });
      k.box(0.07, 0.9, 0.07, 0.55, 0.55, 0, c, { rot: [0, 0, 0.3] });
      k.box(0.9, 0.07, 0.07, 0.05, 1.15, 0, c, { rot: [0, 0, 0.08] });
      k.box(0.34, 0.09, 0.18, -0.4, 1.28, 0, toon(C.ink2));
      k.box(0.1, 0.1, 0.6, 0.45, 1.45, 0, toon(C.grey3));
      k.box(0.5, 0.3, 0.4, 0.9, 1.15, 0, toon(C.grey2));
    },
    true,
  );
  for (let i = 0; i < 6; i++) k.decal(0.08, 0.9, -11.0 + i * 0.16, 0.014, -2.4, toon(C.ink1));
  // the near end of the lane: a shop's standing lantern, a bench under the
  // wall, puddles that hold the light, pots by the step
  {
    const x = -7.3;
    const z = 1.65;
    k.box(0.66, 0.1, 0.66, x, 0, z, V.wood.dark());
    k.box(0.5, 1.0, 0.5, x, 0.18, z, glow("#ffb866", 1.05), { cast: false });
    for (const dx of [-0.27, 0.27])
      for (const dz of [-0.27, 0.27]) k.box(0.07, 1.2, 0.07, x + dx, 0, z + dz, V.wood.dark(), { cast: false });
    k.box(0.68, 0.08, 0.68, x, 1.2, z, V.wood.dark(), { cast: false });
    for (const y of [0.52, 0.85]) k.box(0.52, 0.04, 0.02, x, y, z + 0.26, toon(C.wood2), { cast: false });
    k.collide(x, z, 0.7, 0.7);
    k.light({
      kind: "point",
      pos: [x, 1.7, z + 0.2],
      color: "#ffb060",
      intensity: 30,
      distance: 7,
      decay: 1.5,
      flicker: "bulb",
      seed: 9,
    });
  }
  for (const [x, z, w, d] of [
    [-8.6, 1.5, 1.3, 0.55],
    [-6.1, 0.6, 0.9, 0.42],
    [-9.9, -1.2, 0.8, 0.5],
    [-6.0, 2.3, 0.6, 0.34],
  ] as const) {
    // ragged water, not a disc: a few overlapping sheets and two glints
    for (const [dx, dz, sw, sd] of [
      [0, 0, 0.8, 0.55],
      [0.32, 0.12, 0.55, 0.4],
      [-0.34, -0.1, 0.45, 0.45],
      [0.1, -0.24, 0.5, 0.3],
      [-0.14, 0.26, 0.4, 0.28],
    ] as const)
      k.decal(w * sw, d * sd * 1.4, x + dx * w, 0.02, z + dz * d, toon(C.blue0));
    k.decal(w * 0.28, 0.07, x - w * 0.12, 0.028, z - d * 0.16, toon(C.blue3, { emissive: C.blue0 }));
    k.decal(w * 0.12, 0.07, x + w * 0.2, 0.028, z + d * 0.14, toon(C.brass2, { emissive: C.brass0 }));
  }
  // a red-felted bench and an umbrella left to drip
  k.box(2.2, 0.12, 0.7, -10.6, 0.55, 2.0, V.wood.mid(), { worldUV: [1.5, 1.5] });
  k.box(1.9, 0.05, 0.72, -10.6, 0.67, 2.0, toon(C.red3), { cast: false });
  for (const x of [-11.55, -9.65]) k.box(0.16, 0.55, 0.62, x, 0, 2.0, V.wood.dark());
  k.collide(-10.6, 2.0, 2.2, 0.7);
  for (const [x, z, s] of [
    [-4.85, 1.2, 1],
    [-4.8, 2.1, 0.7],
  ] as const) {
    k.cyl(0.3 * s, 0.22 * s, 0.45 * s, x, 0, z, toon(C.blue2), 9);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      k.box(0.07, 0.5 * s, 0.14, x + Math.cos(a) * 0.14 * s, 0.4 * s, z + Math.sin(a) * 0.14 * s, toon(C.green4), {
        rot: [Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5],
      });
    }
    k.collide(x, z, 0.5 * s, 0.5 * s);
  }
  k.light({ kind: "point", pos: [-9.0, 4.0, 1.4], color: "#6a86d8", intensity: 9, distance: 8, decay: 1.3 });

  // Obon paper lanterns on a sagging wire, each on its own pivot so they stir
  const lanterns: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const x = -10.1 + i * 0.86;
    const top = 3.45 - Math.sin((i / 4) * Math.PI) * 0.22;
    const one = new Kit();
    const paper = i % 2 ? toon(C.grey5, { emissive: C.brass1 }) : toon(C.red4, { emissive: C.red3 });
    one.box(0.03, 0.14, 0.03, 0, -0.14, 0, toon(C.ink2), { cast: false });
    one.cyl(0.13, 0.13, 0.06, 0, -0.2, 0, toon(C.ink2), 8, { cast: false });
    one.cyl(0.25, 0.25, 0.34, 0, -0.54, 0, paper, 10, { cast: false });
    one.cyl(0.25, 0.16, 0.08, 0, -0.62, 0, paper, 10, { cast: false });
    one.cyl(0.13, 0.13, 0.06, 0, -0.68, 0, toon(C.ink2), 8, { cast: false });
    const g = one.build();
    g.position.set(x, top, -6.7);
    lanterns.push(g);
    k.box(0.9, 0.03, 0.03, x, top, -6.7, toon(C.ink2), { cast: false });
  }
  k.light({ kind: "point", pos: [-8.4, 2.6, -5.9], color: "#ff9a5a", intensity: 6, distance: 6, decay: 1.5 });

  // a small shrine under a red gate
  k.push(-11.1, 0, -3.8, Math.PI / 2);
  for (const s of [-1, 1]) k.cyl(0.08, 0.1, 1.7, s * 0.55, 0, 0.4, toon(C.red4), 8);
  k.box(1.6, 0.12, 0.18, 0, 1.68, 0.4, toon(C.red4));
  k.box(1.35, 0.1, 0.12, 0, 1.4, 0.4, toon(C.red3));
  k.box(0.8, 0.5, 0.5, 0, 0, -0.1, toon(C.grey2));
  k.box(0.56, 0.55, 0.4, 0, 0.5, -0.1, V.wood.mid());
  k.box(0.76, 0.1, 0.56, 0, 1.05, -0.1, toon(C.wood1));
  k.box(0.12, 0.14, 0.04, 0, 0.65, 0.13, glow(C.brass3, 1.4), { cast: false });
  k.collide(0, 0.1, 1.5, 0.9);
  k.pop();
  k.spot("gate", -10.2, 1.3, 2.0, { reach: 2.9 });

  // the noren on its bamboo pole beside the doorway, turned to the lane, and
  // tipped back so the character reads
  {
    const x = -5.65;
    const z = -3.5;
    const tilt = 0.75;
    k.add(
      new THREE.PlaneGeometry(2.6, 1.69),
      x,
      2.55,
      z,
      toon("#ffffff", { map: X.noren(), emissive: C.blue0, side: THREE.DoubleSide }),
      { rot: [-tilt, 0, 0] },
    );
    const top = 2.55 + Math.cos(tilt) * 0.87;
    k.box(3.0, 0.1, 0.1, x + 0.15, top - 0.05, z - Math.sin(tilt) * 0.87, toon(C.brass1));
    k.box(0.14, top, 0.14, x - 1.42, 0, z - 0.7, V.wood.dark());
    k.collide(x - 1.42, z - 0.7, 0.2, 0.2);
  }
  k.box(0.6, 0.08, 0.08, -4.7, 3.2, 0.6, V.wood.dark());
  k.cyl(0.26, 0.26, 0.7, -4.95, 2.35, 0.6, toon(C.red4, { emissive: C.red3, emissiveIntensity: 1.3 }), 10);
  k.cyl(0.18, 0.18, 0.08, -4.95, 3.05, 0.6, toon(C.ink2), 10);
  k.cyl(0.18, 0.18, 0.08, -4.95, 2.27, 0.6, toon(C.ink2), 10);
  k.light({
    kind: "point",
    pos: [-5.5, 2.6, 0.6],
    color: "#ff7a4a",
    intensity: 5,
    distance: 6,
    decay: 1.5,
    flicker: "bulb",
    seed: 3,
  });

  // ------------------------------------------------------------- the tea room
  const mw = MAT.x1 - MAT.x0;
  const md = MAT.z1 - MAT.z0;
  const mx = (MAT.x0 + MAT.x1) / 2;
  const mz = (MAT.z0 + MAT.z1) / 2;
  k.box(mw, MAT.h - 0.01, md, mx, 0, mz, V.wood.dark(), { worldUV: [1.5, 1.5] });
  k.decal(mw - 0.3, md - 0.3, mx, MAT.h, mz, tex(X.tatami()), { worldUV: [4, 4] });
  const y = MAT.h;

  // shoji, lit from the corridor behind
  const paperLit = toon("#ffffff", { map: X.shoji(), emissive: C.brass0, emissiveIntensity: 0.75 });
  for (const x of [-1.0, 1.65, 4.3]) k.panel(2.55, 3.75, x, y + 1.9, zb + 0.04, paperLit);
  for (const x of [-2.35, 0.32, 2.97, 5.65]) k.box(0.18, 4.0, 0.2, x, y, zb + 0.08, V.wood.dark());
  k.box(8.2, 0.18, 0.24, 1.65, y + 3.82, zb + 0.1, V.wood.dark());
  k.spot("shoji", 1.6, 2.4, zb + 1.0, { reach: 2.8 });

  // tokonoma: raised step, scroll, one branch in a bronze vase
  {
    const x = 8.6;
    k.box(3.6, 0.28, 1.3, x, y, zb + 0.65, V.wood.mid(), { worldUV: [1.5, 1.5] });
    k.box(3.4, 3.9, 0.05, x, y, zb + 0.04, toon(C.grey3));
    for (const s of [-1, 1]) k.box(0.28, 4.1, 0.32, x + s * 1.9, y, zb + 1.1, V.wood.mid(), { worldUV: [1.5, 1.5] });
    k.box(4.1, 0.34, 0.34, x, y + 3.85, zb + 1.1, V.wood.dark());
    k.panel(1.15, 2.8, x - 0.25, y + 2.25, zb + 0.1, tex(X.scroll()));
    k.cyl(0.12, 0.2, 0.6, x + 1.0, y + 0.28, zb + 0.75, toon(C.green2), 8);
    k.box(0.04, 0.9, 0.04, x + 0.92, y + 0.8, zb + 0.75, toon(C.wood2), { rot: [0, 0, 0.35] });
    k.box(0.04, 0.55, 0.04, x + 1.15, y + 0.85, zb + 0.75, toon(C.wood2), { rot: [0, 0, -0.45] });
    for (const [dx, dy] of [
      [0.72, 1.62],
      [0.86, 1.4],
      [1.3, 1.34],
    ])
      k.sphere(0.09, x + dx, y + dy, zb + 0.78, toon(C.neonPinkLt));
    k.cyl(0.14, 0.18, 0.1, x - 1.1, y + 0.28, zb + 0.8, toon(C.brass1), 8);
    k.collide(x, zb + 0.8, 4.0, 1.6);
    k.spot("tokonoma", x, 2.6, zb + 1.3, { reach: 2.8 });
    k.light({ kind: "point", pos: [x - 0.3, 3.5, zb + 1.5], color: "#ffcf8a", intensity: 5, distance: 5, decay: 1.5 });
  }

  // the tea table with its two stools
  {
    const x = 3.6;
    const z = -3.0;
    k.box(2.6, 0.14, 1.35, x, y + 1.05, z, V.wood.mid(), { worldUV: [1.5, 1.5] });
    for (const sx of [-1.1, 1.1])
      for (const sz of [-0.5, 0.5]) k.box(0.12, 1.05, 0.12, x + sx, y, z + sz, V.wood.dark());
    k.collide(x, z, 2.6, 1.35);
    const top = y + 1.19;
    const bowl = (bx: number, bz: number, c: string) => {
      k.cyl(0.17, 0.11, 0.17, bx, top, bz, toon(c), 10);
      k.cyl(0.14, 0.14, 0.02, bx, top + 0.16, bz, toon(C.green5), 10);
    };
    bowl(x - 0.15, z - 0.3, C.wood2);
    bowl(x + 0.1, z + 0.35, C.ink3);
    // sweets on paper, tea caddy, whisk
    k.box(0.42, 0.02, 0.34, x - 0.65, top, z + 0.25, toon(C.grey6), { rot: [0, 0.3, 0] });
    for (const dx of [-0.08, 0.1])
      k.sphere(0.075, x - 0.65 + dx, top + 0.08, z + 0.25, toon(dx < 0 ? C.neonPinkLt : C.green5));
    k.cyl(0.1, 0.1, 0.2, x + 0.75, top, z - 0.25, toon(C.ink1), 10);
    k.cyl(0.11, 0.11, 0.03, x + 0.75, top + 0.2, z - 0.25, toon(C.brass1), 10);
    k.cyl(0.11, 0.06, 0.16, x + 0.72, top, z + 0.25, toon(C.brass3), 9);
    k.cyl(0.03, 0.03, 0.1, x + 0.72, top + 0.16, z + 0.25, toon(C.wood5), 6);
    for (const sz of [-1.25, 1.15]) {
      const sx = sz < 0 ? x : x + 0.9;
      k.box(0.9, 0.14, 0.8, sx, y + 0.86, z + sz, toon(C.red2));
      k.box(0.95, 0.06, 0.85, sx, y + 0.8, z + sz, V.wood.dark());
      for (const a of [-0.34, 0.34])
        for (const b of [-0.3, 0.3]) k.box(0.1, 0.82, 0.1, sx + a, y, z + sz + b, V.wood.dark());
    }
    k.collide(x + 0.9, z + 1.15, 0.9, 0.8);
    k.spot("marta", x, 0, z - 1.25, { reach: 3.4, face: 0.15 });
    k.spot("teatable", x - 0.7, 2.0, z + 0.4, { reach: 2.6 });
  }

  // the sunken brazier and the iron kettle that sings
  {
    const x = 6.8;
    const z = -3.6;
    k.box(1.5, 0.3, 1.5, x, y, z, V.wood.dark(), { worldUV: [1.5, 1.5] });
    k.box(1.2, 0.04, 1.2, x, y + 0.3, z, toon(C.grey1), { cast: false });
    for (const [dx, dz, c] of [
      [-0.15, 0.1, C.red5],
      [0.18, -0.05, C.brass3],
      [0.02, -0.2, C.red4],
      [0.1, 0.22, C.red5],
    ] as const)
      k.box(0.16, 0.08, 0.16, x + dx, y + 0.34, z + dz, glow(c, 1.8), { cast: false });
    for (const s of [-1, 1]) k.box(0.06, 0.4, 0.06, x + s * 0.3, y + 0.32, z, toon(C.ink3));
    k.sphere(0.36, x, y + 0.94, z, toon(C.ink4), { squash: [1.15, 0.85, 1.15] });
    k.cyl(0.2, 0.24, 0.08, x, y + 1.18, z, toon(C.ink5), 10);
    k.sphere(0.07, x, y + 1.32, z, toon(C.brass2));
    k.box(0.36, 0.08, 0.08, x + 0.5, y + 1.0, z, toon(C.ink4), { rot: [0, 0, 0.45] });
    k.add(new THREE.TorusGeometry(0.3, 0.025, 4, 12, Math.PI), x, y + 1.14, z, toon(C.ink5));
    steam.set(x + 0.62, y + 1.2, z);
    k.collide(x, z, 1.5, 1.5);
    k.spot("kettle", x, 2.0, z, { reach: 2.7 });
    k.light({
      kind: "point",
      pos: [x, 1.2, z + 0.4],
      color: "#ff8a45",
      intensity: 5,
      distance: 5,
      decay: 1.6,
      flicker: "bulb",
      seed: 5,
    });
  }

  // floor lanterns, cushions, a folded screen
  for (const [x, z, shadow] of [
    [0.4, -5.2, true],
    [9.8, -1.6, false],
  ] as const) {
    k.box(0.62, 0.08, 0.62, x, y, z, V.wood.dark(), { cast: false });
    k.box(0.5, 0.86, 0.5, x, y + 0.14, z, toon(C.grey5, { emissive: C.brass1, emissiveIntensity: 1.2 }), {
      cast: false,
    });
    for (const dx of [-0.27, 0.27])
      for (const dz of [-0.27, 0.27]) k.box(0.06, 1.06, 0.06, x + dx, y, z + dz, V.wood.dark(), { cast: false });
    k.box(0.62, 0.06, 0.62, x, y + 1.04, z, V.wood.dark(), { cast: false });
    k.collide(x, z, 0.7, 0.7);
    k.light({
      kind: "point",
      pos: [x, y + 1.5, z],
      color: "#ffc27a",
      intensity: shadow ? 10 : 7,
      distance: 8,
      decay: 1.6,
      shadow,
      flicker: "bulb",
      seed: x,
    });
  }
  for (const [x, z, a] of [
    [7.6, -1.4, 0.2],
    [8.6, -0.7, -0.35],
    [-0.9, -2.2, 0.5],
  ])
    V.put(k, "floorCushion", x, y, z, a, () => {
      k.box(0.9, 0.16, 0.9, 0, 0, 0, toon(C.blue1));
      k.box(0.08, 0.03, 0.08, 0, 0.16, 0, toon(C.grey5), { cast: false });
    });
  k.push(10.7, y, -4.6, -Math.PI / 2 + 0.2);
  for (let i = 0; i < 4; i++) {
    const a = i % 2 ? 0.42 : -0.42;
    k.box(0.8, 2.3, 0.08, -1.1 + i * 0.73, 0.05, i % 2 ? 0.16 : 0, toon(C.brass2), { rot: [0, a, 0] });
    k.box(0.14, 1.0, 0.1, -1.1 + i * 0.73, 1.0, i % 2 ? 0.16 : 0, toon(C.green2), { rot: [0, a, 0] });
  }
  k.collide(0, 0, 3.0, 0.6);
  k.pop();

  // the front boards: shoes left at the step, a bench, an umbrella, plants
  for (const [x, z, c, a] of [
    [-1.5, 0.95, C.ink2, 0.05],
    [-0.6, 1.05, C.wood5, -0.12],
  ] as const)
    for (const dx of [-0.16, 0.16]) k.box(0.22, 0.14, 0.52, x + dx, 0, z, toon(c), { rot: [0, a, 0] });
  k.box(2.6, 0.12, 0.8, 2.6, 0.42, 1.7, V.wood.mid(), { worldUV: [1.5, 1.5] });
  for (const x of [1.5, 3.7]) k.box(0.16, 0.42, 0.7, x, 0, 1.7, V.wood.dark());
  k.box(0.8, 0.07, 0.5, 2.2, 0.54, 1.7, toon(C.blue1));
  k.collide(2.6, 1.7, 2.6, 0.8);
  k.cyl(0.28, 0.24, 0.8, -3.2, 0, 1.9, toon(C.ink4), 10);
  for (const [dx, c, a] of [
    [-0.08, C.red3, 0.14],
    [0.1, C.blue2, -0.12],
  ] as const) {
    k.cyl(0.07, 0.03, 1.5, -3.2 + dx, 0.35, 1.9, toon(c), 7, { rot: [0, 0, a] });
    k.box(0.04, 0.22, 0.04, -3.2 + dx * 2.6, 1.8, 1.9, toon(C.wood5));
  }
  k.collide(-3.2, 1.9, 0.6, 0.6);
  for (const [x, seed] of [
    [8.4, 5],
    [10.6, 6],
  ] as const) {
    k.push(x, 0, 1.9);
    V.palm(k, seed);
    k.pop();
    k.collide(x, 1.9, 0.9, 0.9);
  }
  k.light({ kind: "point", pos: [1.2, 2.6, 2.0], color: "#ffb470", intensity: 5, distance: 8, decay: 1.5 });
  k.light({ kind: "point", pos: [3.9, 3.4, -2.4], color: "#ffe2b0", intensity: 9, distance: 7, decay: 1.6 });
  // the stone basin by the path, with its bamboo ladle
  k.cyl(0.52, 0.42, 0.62, -5.3, 0, -4.2, toon(C.grey1), 10);
  k.cyl(0.38, 0.38, 0.02, -5.3, 0.62, -4.2, toon(C.blue3), 10);
  k.box(0.9, 0.05, 0.05, -5.35, 0.68, -4.05, toon(C.brass2), { rot: [0, 0.4, 0] });
  k.cyl(0.1, 0.09, 0.14, -5.75, 0.66, -3.87, toon(C.brass1), 8);
  k.collide(-5.3, -4.2, 1.0, 1.0);

  // the front room: a shelf of tea bowls by the noren
  k.box(1.1, 1.1, 0.6, -3.1, 0, -6.9, V.wood.mid(), { worldUV: [1.5, 1.5] });
  for (const [dx, c] of [
    [-0.3, C.wood2],
    [0.05, C.blue2],
    [0.36, C.green3],
  ] as const)
    k.cyl(0.14, 0.1, 0.16, -3.1 + dx, 1.1, -6.9, toon(c), 10);
  k.collide(-3.1, -6.9, 1.1, 0.6);

  const group = k.build();
  group.add(...lanterns);

  return {
    group,
    animate: (t) => lanterns.forEach((g, i) => (g.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.07)),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: -9.6, z: 0.9, yaw: Math.PI * 0.65 } },
    cameraBounds: { minX: -3.5, maxX: 3.5, minZ: -4.8, maxZ: -2.8 },
    ambience: "tokyo",
    fill: { sky: "#4a619a", ground: "#2a1e36", intensity: 3.2 },
    smoke: [steam],
    dust: [{ min: new THREE.Vector3(0, 0.6, -6), max: new THREE.Vector3(8, 3, -1), count: 14, color: C.wood6 }],
    heightAt: (x, z) => (x > MAT.x0 && x < MAT.x1 && z > MAT.z0 && z < MAT.z1 ? MAT.h : 0),
  };
}

export const buildTokyo: SetBuilder = (variant) => (variant === "tea" ? teaSet() : officeSet());
