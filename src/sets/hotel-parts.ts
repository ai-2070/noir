/**
 * Furniture of the Windsor that has no Blender model, built from primitives
 * after photographs of the hotel (docs/reference/cairo.md).
 */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { wind } from "../engine/weather";
import { wood } from "./bazaar-parts";
import {
  bottlesTexture,
  caneTexture,
  damaskTexture,
  drapeTexture,
  frostedDoorTexture,
  printTexture,
  voileTexture,
} from "./hotel-textures";

const G: [number, number] = [1.5, 1.5];
const painted = (map: THREE.Texture, emissive?: string) => toon("#ffffff", { map, emissive });
/** Quarter turns for things on the side walls: facing +x and -x. */
const EAST = Math.PI / 2;

// ---------------------------------------------------------------------------
// The barrel lounge
// ---------------------------------------------------------------------------

/** A chair whose back is three bent barrel staves under brass hoops, front toward +Z. */
export function staveChair(k: Kit, x: number, z: number, rotY: number) {
  k.push(x, 0, z, rotY);
  const oak = wood("mid");
  const hoop = toon(C.brass2);
  for (const [sx, sz] of [
    [-0.32, 0.3],
    [0.32, 0.3],
    [-0.32, -0.3],
    [0.32, -0.3],
  ])
    k.box(0.12, 0.8, 0.12, sx!, 0, sz!, wood("dark"));
  k.box(0.84, 0.12, 0.8, 0, 0.8, 0, oak);
  k.box(0.7, 0.08, 0.64, 0, 0.92, 0.04, toon(C.red3));
  for (const s of [-1, 0, 1]) {
    k.box(0.27, 1.12, 0.09, s * 0.27, 0.9, -0.4 + Math.abs(s) * 0.07, oak, { rot: [-0.12, -s * 0.35, 0] });
    for (const y of [1.18, 1.72])
      k.box(0.28, 0.07, 0.11, s * 0.27, y, -0.44 + Math.abs(s) * 0.07 - (y - 1.2) * 0.12, hoop, {
        rot: [-0.12, -s * 0.35, 0],
        cast: false,
      });
  }
  k.pop();
  k.collide(x, z, 0.85, 0.85);
}

/** A whole barrel with brass hoops, standing. */
export function barrel(k: Kit, x: number, z: number, h = 1.0, r = 0.42) {
  k.cyl(r, r * 0.84, h / 2, x, 0, z, wood("mid"), 12);
  k.cyl(r * 0.84, r, h / 2, x, h / 2, z, wood("mid"), 12);
  for (const [t, f] of [
    [0.08, 0.89],
    [0.36, 1.0],
    [0.6, 1.0],
    [0.88, 0.89],
  ])
    k.cyl(r * f! + 0.02, r * f! + 0.02, 0.05, x, h * t!, z, toon(C.brass2), 12);
  k.cyl(r * 0.78, r * 0.78, 0.03, x, h, z, wood("dark"), 12);
  k.collide(x, z, r * 2, r * 2);
}

/** A barrel used as a table: a round board laid on top. */
export function barrelTable(k: Kit, x: number, z: number) {
  barrel(k, x, z, 0.9, 0.42);
  k.cyl(0.62, 0.62, 0.07, x, 0.91, z, wood("light"), 14);
  k.collide(x, z, 1.1, 1.1);
}

/**
 * The cane-sided settee and its armchairs: dark frame, woven panels, red
 * spotted cushions. `seats` is 1 or 2; front toward +Z.
 */
export function caneSofa(k: Kit, x: number, z: number, rotY: number, seats: 1 | 2) {
  const w = seats === 2 ? 2.7 : 1.5;
  const frame = wood("dark");
  const cane = painted(caneTexture());
  const red = toon(C.red3);
  k.push(x, 0, z, rotY);
  k.box(w, 0.16, 1.3, 0, 0.42, 0, frame);
  for (const sx of [-1, 1]) {
    for (const sz of [-0.56, 0.56]) k.box(0.15, 0.44, 0.15, (sx * (w - 0.2)) / 2, 0, sz, frame);
    k.box(0.07, 0.52, 1.1, sx * (w / 2 - 0.04), 0.58, 0, cane, { worldUV: [1, 1] });
    k.box(0.16, 0.12, 1.34, sx * (w / 2 - 0.04), 1.1, 0, frame);
    k.box(0.16, 0.66, 0.14, sx * (w / 2 - 0.04), 0.5, 0.6, frame);
  }
  const each = (w - 0.3) / seats;
  for (let i = 0; i < seats; i++) {
    const cx = (i - (seats - 1) / 2) * each;
    k.box(each - 0.06, 0.24, 1.04, cx, 0.58, 0.08, red);
    k.box(each - 0.1, 0.66, 0.22, cx, 0.84, -0.42, red, { rot: [-0.16, 0, 0] });
    // the hump of the carved back rail, and the pattern of the cloth
    k.box(each - 0.02, 0.12, 0.14, cx, 1.44, -0.6, frame);
    k.box(each * 0.5, 0.12, 0.14, cx, 1.54, -0.6, frame);
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        k.box(0.07, 0.02, 0.07, cx + (a - 1) * each * 0.28, 0.82, -0.12 + b * 0.24, toon(C.skin0), { cast: false });
  }
  k.box(w, 0.7, 0.08, 0, 0.6, -0.62, cane, { worldUV: [1, 1] });
  k.collide(0, 0, w, 1.35);
  k.pop();
}

/** The low table between the settees, a sheet of glass on carved trestles. */
export function trestleTable(k: Kit, x: number, z: number) {
  k.box(2.3, 0.12, 1.05, x, 0.68, z, wood("mid"), { worldUV: G });
  k.box(2.0, 0.02, 0.78, x, 0.8, z, toon(C.ink4));
  k.box(0.9, 0.012, 0.5, x - 0.2, 0.82, z, toon(C.grey5), { cast: false });
  k.cyl(0.16, 0.12, 0.05, x - 0.1, 0.83, z, toon(C.grey4), 10);
  for (const s of [-0.85, 0.85]) {
    k.box(0.16, 0.6, 0.7, x + s, 0.06, z, wood("dark"));
    k.box(0.24, 0.1, 0.9, x + s, 0, z, wood("dark"));
  }
  k.box(1.7, 0.1, 0.14, x, 0.24, z, wood("dark"));
  k.collide(x, z, 2.3, 1.05);
}

/** The long table under the window. */
export function longTable(k: Kit, x: number, z: number, w: number) {
  k.box(w, 0.12, 1.1, x, 1.12, z, wood("mid"), { worldUV: G });
  k.box(w - 0.3, 0.015, 0.8, x, 1.24, z, toon(C.wood3), { cast: false });
  for (const s of [-1, 1]) {
    k.box(0.2, 1.1, 0.8, x + s * (w / 2 - 0.3), 0, z, wood("dark"));
    k.box(0.28, 0.1, 1.0, x + s * (w / 2 - 0.3), 0, z, wood("dark"));
  }
  k.collide(x, z, w, 1.1);
}

/**
 * The bar: mahogany with a rounded corner at its right-hand end, a pewter rail
 * on brackets and strips of the same metal. It comes out of the left wall at
 * `x0`, turns at `x1` and runs back to `zBack`. Front face at `z`.
 */
export function barCounter(k: Kit, x0: number, x1: number, z: number, zBack: number) {
  const red = toon("#6e3a22");
  const top = toon(C.wood1);
  const pewter = toon(C.grey4);
  const D = 1.1;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const cz = z - D / 2;
  k.box(w, 1.44, D, cx, 0, cz, red);
  k.cyl(D, D, 1.44, x1, 0, z - D, red, 20);
  const run = z - D - zBack;
  k.box(D, 1.44, run, x1 + D / 2, 0, zBack + run / 2, red);
  // the top, a hand wider all round
  k.box(w, 0.12, D + 0.12, cx, 1.44, cz + 0.06, top);
  k.cyl(D + 0.12, D + 0.12, 0.12, x1, 1.44, z - D, top, 20);
  k.box(D + 0.12, 0.12, run, x1 + D / 2 + 0.06, 1.44, zBack + run / 2, top);
  // kick plate, two bright strips, and the rail held off on brackets
  for (const [y, h, out] of [
    [0, 0.14, 0.02],
    [0.62, 0.05, 0.03],
    [1.02, 0.05, 0.03],
  ]) {
    const m = y ? pewter : top;
    k.box(w, h!, 0.04, cx, y!, z + out!, m, { cast: false });
    k.cyl(D + out! + 0.02, D + out! + 0.02, h!, x1, y!, z - D, m, 20, { cast: false });
    k.box(0.04, h!, run, x1 + D + out!, y!, zBack + run / 2, m, { cast: false });
  }
  for (let x = x0 + 0.5; x < x1 + 0.1; x += 1.2) {
    k.box(0.05, 1.3, 0.04, x, 0.1, z + 0.03, pewter, { cast: false });
    k.box(0.06, 0.06, 0.3, x, 1.24, z + 0.16, pewter, { cast: false });
  }
  const rail: [number, number][] = [[x0, z + 0.3]];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    rail.push([x1 + Math.sin(a) * (D + 0.3), z - D + Math.cos(a) * (D + 0.3)]);
  }
  rail.push([x1 + D + 0.3, zBack + 0.2]);
  for (let i = 1; i < rail.length; i++) {
    const [ax, az] = rail[i - 1]!;
    const [bx, bz] = rail[i]!;
    k.push((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bx - ax, bz - az));
    k.box(0.1, 0.1, Math.hypot(bx - ax, bz - az) + 0.06, 0, 1.3, 0, toon(C.grey5));
    k.pop();
  }
  k.collide(cx, cz, w, D + 0.2);
  k.collide(x1 + D / 2, (z + zBack) / 2, D + 0.2, z - zBack);
}

/** Round polished stool. */
export function barStool(k: Kit, x: number, z: number) {
  k.cyl(0.36, 0.3, 0.12, x, 0.98, z, toon("#8c4b2a"), 12);
  k.cyl(0.26, 0.26, 0.02, x, 1.1, z, toon("#a8603a"), 12, { cast: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    k.box(0.09, 1.0, 0.09, x + Math.sin(a) * 0.25, 0, z + Math.cos(a) * 0.25, wood("dark"));
  }
  k.cyl(0.3, 0.3, 0.05, x, 0.36, z, wood("dark"), 8);
  k.collide(x, z, 0.5, 0.5);
}

/** A mirrored cabinet of bottles on a dark sideboard, jugs on top. Back at `z`. */
export function bottleCabinet(k: Kit, x: number, z: number, seed: number) {
  const dark = wood("dark");
  k.box(2.4, 1.3, 0.6, x, 0, z + 0.3, dark, { worldUV: G });
  k.box(2.5, 0.08, 0.7, x, 1.3, z + 0.34, wood("mid"));
  k.box(2.2, 1.95, 0.4, x, 1.5, z + 0.2, dark);
  k.panel(2.0, 1.8, x, 2.48, z + 0.42, new THREE.MeshBasicMaterial({ map: bottlesTexture(seed) }));
  k.box(2.44, 0.14, 0.54, x, 3.45, z + 0.26, wood("mid"));
  for (const [i, dx] of [-0.8, -0.25, 0.3, 0.8].entries()) {
    const h = 0.34 + ((i * 7 + seed) % 3) * 0.08;
    k.cyl(0.1, 0.17, h, x + dx, 3.59, z + 0.28, wood("mid"), 9);
    k.cyl(0.18, 0.18, 0.05, x + dx, 3.68, z + 0.28, toon(C.wood7), 9);
  }
  k.collide(x, z + 0.3, 2.4, 0.7);
}

/** The arched niche between the cabinets, with a little fridge glowing in it. */
export function barNiche(k: Kit, x: number, z: number) {
  k.box(1.24, 2.5, 0.08, x, 0, z + 0.05, toon(C.ink1));
  k.cyl(0.62, 0.62, 0.08, x, 2.44, z + 0.05, toon(C.ink1), 18, { rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    k.box(0.3, 0.14, 0.16, x + Math.cos(a) * 0.68, 2.42 + Math.sin(a) * 0.68, z + 0.1, wood("dark"), {
      rot: [0, 0, a + Math.PI / 2],
    });
  }
  for (const s of [-0.68, 0.68]) k.box(0.14, 2.5, 0.16, x + s, 0, z + 0.1, wood("dark"));
  k.box(0.84, 1.9, 0.3, x, 0, z + 0.25, toon(C.grey4));
  k.box(0.7, 1.3, 0.03, x, 0.3, z + 0.41, glow(C.green3, 1.1), { cast: false });
  for (let i = 0; i < 10; i++)
    k.box(0.08, 0.3, 0.02, x - 0.27 + (i % 5) * 0.135, 0.42 + Math.floor(i / 5) * 0.56, z + 0.44, toon(C.brass3), {
      cast: false,
    });
  k.box(0.74, 0.26, 0.03, x, 1.62, z + 0.41, glow(C.brass3, 1.1), { cast: false });
}

/** A horned skull on a dark shield, facing +Z. `spread` 1 is a hartebeest, less a gazelle. */
export function horns(k: Kit, x: number, y: number, z: number, spread = 1) {
  const bone = toon(C.grey5);
  const horn = toon(C.ink4);
  k.box(0.4 * spread + 0.1, 0.62 * spread + 0.1, 0.08, x, y - 0.32 * spread, z, wood("dark"));
  k.sphere(0.14 * spread + 0.03, x, y, z + 0.14, bone, { squash: [1, 1.1, 0.7] });
  k.box(0.12 * spread, 0.34 * spread, 0.12, x, y - 0.32 * spread, z + 0.14, bone);
  for (const s of [-1, 1]) {
    k.box(0.09, 0.4 * spread, 0.09, x + s * 0.14 * spread, y + 0.08, z + 0.16, horn, { rot: [0, 0, -s * 0.5] });
    k.box(0.08, 0.36 * spread, 0.08, x + s * 0.29 * spread, y + 0.34 * spread, z + 0.18, horn, {
      rot: [0, 0, s * 0.1],
    });
    k.box(0.06, 0.26 * spread, 0.06, x + s * 0.24 * spread, y + 0.62 * spread, z + 0.18, horn, {
      rot: [0, 0, s * 0.45],
    });
  }
}

/** The ship: a chandelier with a carved hull, a leather sail and hanging bells. */
export function shipLamp(k: Kit, x: number, y: number, z: number) {
  const hull = toon(C.wood2);
  const sail = toon(C.wood5, { side: THREE.DoubleSide, emissive: C.wood1 });
  k.box(1.1, 0.2, 0.34, x, y, z, hull);
  k.box(0.8, 0.16, 0.24, x, y - 0.14, z, hull);
  for (const s of [-1, 1]) {
    // prow and stern sweep up
    k.box(0.16, 0.62, 0.22, x + s * 0.64, y + 0.1, z, hull, { rot: [0, 0, -s * 0.55] });
    k.box(0.12, 0.42, 0.18, x + s * 0.86, y + 0.52, z, hull, { rot: [0, 0, -s * 0.1] });
    k.box(0.6, 0.86, 0.04, x + s * 0.33, y + 0.34, z + 0.05, sail, { rot: [-0.2, 0, s * 0.06] });
    for (const dz of [-0.24, 0.24]) {
      k.cyl(0.04, 0.12, 0.18, x + s * 0.86, y + 0.12, z + dz, toon(C.brass2), 7);
      k.sphere(0.06, x + s * 0.86, y + 0.11, z + dz, glow(C.light, 1.8), { cast: false });
    }
  }
  k.cyl(0.05, 0.05, 1.3, x, y + 0.2, z, hull, 6);
  k.box(1.3, 0.07, 0.07, x, y + 1.04, z, hull);
}

/** Twisted-wood chandelier with little cup shades. */
export function cupChandelier(k: Kit, x: number, y: number, z: number) {
  const dark = wood("dark");
  for (let i = 0; i < 6; i++) k.sphere(0.09, x, y + 0.2 + i * 0.13, z, dark, { cast: false });
  k.box(1.5, 0.08, 0.08, x, y + 0.08, z, dark, { cast: false });
  k.box(0.08, 0.08, 1.0, x, y + 0.08, z, dark, { cast: false });
  for (const [dx, dz] of [
    [-0.72, 0],
    [0.72, 0],
    [-0.36, 0],
    [0.36, 0],
    [0, -0.48],
    [0, 0.48],
  ]) {
    k.cyl(0.08, 0.15, 0.22, x + dx!, y - 0.2, z + dz!, glow("#dc9a5a", 1.25), 8, { cast: false });
    k.cyl(0.03, 0.03, 0.1, x + dx!, y, z + dz!, dark, 5, { cast: false });
  }
}

/** A brass light-box, open upward, that the lounge has on every pier and wall. */
export function lightBox(k: Kit, x: number, y: number, z: number) {
  k.box(0.9, 0.2, 0.2, x, y, z + 0.1, toon(C.wood6, { emissive: C.brass0 }));
  k.box(0.8, 0.04, 0.12, x, y + 0.2, z + 0.1, glow(C.light, 1.9), { cast: false });
}

/** Three carved leaves of a folding screen, along Z. */
export function foldingScreen(k: Kit, x: number, z: number) {
  for (let i = 0; i < 3; i++) {
    const s = i % 2 ? 1 : -1;
    k.push(x + s * 0.06, 0, z + (i - 1) * 0.78, EAST + s * 0.32);
    k.box(0.84, 3.0, 0.1, 0, 0, 0, wood("dark"));
    k.cyl(0.42, 0.42, 0.1, 0, 2.95, 0, wood("dark"), 14, { rot: [Math.PI / 2, 0, 0] });
    k.box(0.6, 1.1, 0.03, 0, 1.6, 0.06, wood("mid"), { cast: false });
    k.box(0.6, 1.0, 0.03, 0, 0.3, 0.06, wood("mid"), { cast: false });
    k.pop();
  }
  k.collide(x, z, 0.5, 2.4);
}

/** Tall arched window under voile. `yaw` turns it onto a side wall; the origin is at the wall face. */
export function voileWindow(k: Kit, x: number, z: number, yaw = 0) {
  k.push(x, 0, z, yaw);
  // the bright pane behind the cloth, which itself hangs loose (`hanging`)
  k.panel(2.7, 3.5, 0, 2.2, 0.03, toon(C.skin1, { emissive: C.wood5 }));
  k.box(3.3, 0.18, 0.26, 0, 4.05, 0.13, wood("dark"));
  k.pop();
}

// ---------------------------------------------------------------------------
// Reception and stairs
// ---------------------------------------------------------------------------

/** A guitar hung by its neck, facing +Z. */
/**
 * A cloth that hangs from its top edge and swells into the room with the wind; it
 * looks along its own +z. `sway` moves it: call it every frame.
 */
export function hanging(map: THREE.Texture, w: number, h: number, swell: number, emissive?: string) {
  const geo = new THREE.PlaneGeometry(w, h, 6, 9).translate(0, -h / 2, 0);
  const pos = (geo.getAttribute("position") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  const mesh = new THREE.Mesh(geo, toon("#ffffff", { map, emissive, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return {
    object: mesh as THREE.Object3D,
    sway(t: number) {
      const by = mesh.position.x + mesh.position.z;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const f = -pos.getY(i) / h;
        // fullest a little above the hem, which trails behind
        const belly = Math.sin(Math.min(1, f * 1.08) * 2.3);
        const idle = 0.05 * Math.sin(t * 0.8 + x * 1.4 + by);
        pos.setZ(
          i,
          0.03 + f * (idle + 0.05) + belly * f * swell * wind.gust * (1 + 0.3 * Math.sin(t * 1.9 + x * 2 + f * 3)),
        );
      }
      pos.needsUpdate = true;
    },
  };
}
export const voile = (swell: number) => hanging(voileTexture(), 3.0, 3.75, swell, C.wood5);

export function guitar(k: Kit, x: number, y: number, z: number) {
  const body = toon(C.wood6);
  k.sphere(0.34, x, y, z, body, { squash: [1, 1, 0.25] });
  k.sphere(0.26, x, y + 0.38, z, body, { squash: [1, 1, 0.25] });
  k.sphere(0.1, x, y + 0.14, z + 0.09, toon(C.ink1), { squash: [1, 1, 0.3] });
  k.box(0.09, 0.8, 0.05, x, y + 0.56, z + 0.02, wood("dark"));
  k.box(0.16, 0.2, 0.06, x, y + 1.34, z + 0.02, wood("mid"));
}

/** Mahogany reception counter, front toward +Z, top at 1.55. */
export function hotelCounter(k: Kit, x: number, z: number, w: number) {
  k.box(w, 1.42, 1.0, x, 0, z, wood("dark"), { worldUV: G });
  k.box(w + 0.3, 0.14, 1.3, x, 1.42, z, wood("mid"), { worldUV: G });
  k.box(w + 0.1, 0.12, 0.1, x, 0, z + 0.53, toon(C.wood1));
  const n = Math.floor(w / 1.1);
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + (w / n) * (i + 0.5);
    k.box(w / n - 0.24, 0.94, 0.06, px, 0.26, z + 0.52, wood("mid"), { worldUV: G });
    k.box(0.22, 0.22, 0.03, px, 0.62, z + 0.56, toon(C.brass1), { rot: [0, 0, 0.78] });
  }
  k.box(w + 0.1, 0.05, 0.05, x, 0.22, z + 0.72, toon(C.brass2));
  for (let i = 0; i <= n; i++) k.box(0.05, 0.05, 0.2, x - w / 2 + (w / n) * i, 0.22, z + 0.62, toon(C.brass1));
  k.collide(x, z, w + 0.3, 1.2);
}

/** Pigeonholes and brass key tags, facing +Z. */
export function keyBoard(k: Kit, x: number, z: number) {
  k.box(2.0, 2.0, 0.14, x, 1.4, z, wood("dark"), { worldUV: G });
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 5; col++) {
      const px = x - 0.76 + col * 0.38;
      const py = 1.55 + row * 0.45;
      k.box(0.32, 0.34, 0.04, px, py, z + 0.07, toon(C.ink2));
      if ((row * 5 + col) % 3 !== 1) {
        k.box(0.05, 0.16, 0.04, px, py + 0.12, z + 0.11, toon(C.brass2), { cast: false });
        k.box(0.14, 0.1, 0.04, px, py + 0.04, z + 0.11, toon(C.brass3), { cast: false });
      }
      if ((row * 7 + col) % 6 === 0) k.box(0.22, 0.14, 0.03, px + 0.03, py, z + 0.1, toon(C.grey5), { cast: false });
    }
  k.box(2.1, 0.1, 0.24, x, 3.4, z + 0.04, wood("mid"));
}

/** A cord switchboard cabinet, facing +Z. */
export function switchboard(k: Kit, x: number, z: number) {
  k.box(1.5, 1.2, 0.8, x, 0, z, wood("dark"), { worldUV: G });
  k.box(1.6, 0.1, 0.95, x, 1.2, z + 0.06, wood("mid"), { worldUV: G });
  k.box(1.4, 1.2, 0.3, x, 1.3, z - 0.22, wood("mid"), { worldUV: G });
  k.box(1.24, 1.0, 0.04, x, 1.4, z - 0.05, toon(C.ink2));
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 6; col++) {
      k.box(0.09, 0.09, 0.04, x - 0.5 + col * 0.2, 1.52 + row * 0.22, z - 0.02, toon(C.brass2), { cast: false });
      if ((row * 6 + col) % 7 === 2)
        k.box(0.05, 0.05, 0.05, x - 0.5 + col * 0.2, 1.62 + row * 0.22, z, toon(C.red2), { cast: false });
    }
  const cords: [number, number, string][] = [
    [-0.45, 0.1, C.red3],
    [-0.1, 0.5, C.green4],
    [0.35, -0.3, C.red4],
  ];
  for (const [a, b, hue] of cords) {
    k.box(0.04, 0.5, 0.04, x + a, 1.32, z + 0.1, toon(hue), { rot: [-0.5, 0, 0.12] });
    k.box(Math.abs(b - a) + 0.04, 0.04, 0.04, x + (a + b) / 2, 1.34, z + 0.22, toon(hue));
    k.cyl(0.04, 0.04, 0.16, x + b, 1.3, z + 0.34, toon(C.brass3), 6);
  }
  k.collide(x, z, 1.6, 0.9);
}

/** The old wooden cage lift, open front toward +Z. */
export function liftCage(k: Kit, x: number, z: number) {
  const mid = wood("mid");
  // the shaft behind
  k.box(2.6, 4.0, 0.1, x, 0, z - 0.9, toon(C.ink3));
  for (const sx of [-1.3, 1.3]) {
    k.box(0.2, 3.8, 0.2, x + sx, 0, z + 0.8, mid, { worldUV: G });
    k.box(0.2, 3.8, 0.2, x + sx, 0, z - 0.8, mid, { worldUV: G });
    k.sphere(0.16, x + sx, 3.95, z + 0.8, toon(C.brass3));
    // side lattice
    for (let i = 0; i < 6; i++) k.box(0.05, 3.3, 0.05, x + sx, 0.2, z - 0.55 + i * 0.22, mid);
    k.box(0.1, 0.1, 1.6, x + sx, 1.5, z, mid);
    k.box(0.1, 0.1, 1.6, x + sx, 3.5, z, mid);
  }
  // an open frame on top, so the car shows from above
  for (const dz of [-0.82, 0.82]) {
    k.box(2.8, 0.24, 0.18, x, 3.5, z + dz, wood("light"), { worldUV: G });
    k.box(2.82, 0.06, 0.2, x, 3.74, z + dz, toon(C.brass2));
  }
  for (const dx of [-1.3, -0.45, 0.45, 1.3]) k.box(0.08, 0.1, 1.6, x + dx, 3.56, z, mid);
  k.box(2.4, 0.08, 1.6, x, 0.02, z, mid, { worldUV: G });
  // back panel and bench
  k.box(2.4, 1.3, 0.08, x, 0.1, z - 0.72, wood("light"), { worldUV: G });
  k.box(2.2, 0.12, 0.4, x, 0.7, z - 0.5, toon(C.red2));
  k.panel(1.4, 1.2, x, 2.3, z - 0.66, toon(C.blue4, { emissive: C.blue1 }));
  k.box(1.5, 0.08, 0.04, x, 1.68, z - 0.65, mid);
  // folded gate
  for (let i = 0; i < 6; i++) k.box(0.06, 3.3, 0.06, x - 1.14 + i * 0.13, 0.1, z + 0.84, toon(C.brass2));
  for (let i = 0; i < 3; i++) k.box(0.06, 3.3, 0.06, x + 0.86 + i * 0.13, 0.1, z + 0.84, toon(C.brass2));
  for (const y of [0.3, 1.2, 2.2, 3.1]) k.box(0.75, 0.06, 0.06, x - 0.82, y, z + 0.85, toon(C.brass3));
  // lever and crown
  k.cyl(0.14, 0.14, 0.07, x + 0.85, 1.45, z + 0.55, toon(C.brass2), 10);
  k.box(0.06, 0.45, 0.06, x + 0.85, 1.5, z + 0.55, toon(C.brass3), { rot: [0, 0, -0.5] });
  k.sphere(0.08, x + 0.99, 1.95, z + 0.55, toon(C.ink2));
  k.collide(x, z - 0.1, 2.9, 1.9);
}

/**
 * The stairs that climb round the lift: up on its right, a landing along the
 * back wall, and up again on its left. `x` is the middle of the cage, `z`
 * the front of both flights, `zBack` the wall.
 */
export function stairWell(k: Kit, x: number, z: number, zBack: number) {
  const W = 1.6;
  const mid = wood("mid");
  const iron = toon(C.ink3);
  const brass = toon(C.brass2);
  const LAND = 2.2;
  const zl = zBack + 1.3;
  const steps = 9;
  const run = (z - zl) / steps;
  const xr = x + 1.5 + W / 2;
  const xl = x - 1.5 - W / 2;
  /** One flight; `up` -1 climbs toward the back wall, +1 toward the camera. */
  const flight = (cx: number, y0: number, zFrom: number, dir: 1 | -1, inner: 1 | -1) => {
    for (let i = 0; i < steps; i++) {
      const y = y0 + ((i + 1) * LAND) / steps;
      const sz = zFrom + dir * run * (i + 0.5);
      k.box(W, y, run, cx, 0, sz, mid, { worldUV: G });
      k.box(W * 0.62, 0.03, run - 0.04, cx, y, sz, toon(C.red3), { cast: false });
      k.box(W * 0.62, LAND / steps, 0.02, cx, y - LAND / steps, sz - dir * (run / 2) * 1.02, toon(C.red2), {
        cast: false,
      });
      k.box(0.05, 0.86, 0.05, cx + inner * (W / 2 - 0.08), y, sz, iron, { cast: false });
    }
    const len = Math.hypot(run * steps, LAND);
    k.box(0.1, 0.1, len, cx + inner * (W / 2 - 0.08), y0 + LAND / 2 + 1.0, zFrom + (dir * run * steps) / 2, brass, {
      rot: [-dir * Math.atan2(LAND, run * steps), 0, 0],
    });
  };
  flight(xr, 0, z, -1, -1);
  flight(xl, LAND, zl, 1, 1);
  k.box(xr - xl + W, LAND, 1.3, (xl + xr) / 2, 0, zBack + 0.65, mid, { worldUV: G });
  k.box(xr - xl + W * 0.62, 0.03, 0.8, (xl + xr) / 2, LAND, zBack + 0.65, toon(C.red3), { cast: false });
  // the panelled end of the upper flight, and the newel at the foot of the lower one
  k.box(W, LAND * 2, 0.08, xl, 0, z + 0.03, wood("dark"), { worldUV: G });
  for (const y of [0.3, 1.7, 3.1]) k.box(W - 0.4, 1.1, 0.05, xl, y, z + 0.08, mid, { worldUV: G });
  k.box(0.22, 1.5, 0.22, xr - W / 2 + 0.08, 0, z + 0.05, wood("dark"));
  k.sphere(0.17, xr - W / 2 + 0.08, 1.62, z + 0.05, toon(C.brass3));
  k.collide(xr, (z + zBack) / 2, W, z - zBack);
  k.collide(xl, (z + zBack) / 2, W, z - zBack);
  return { left: xl, right: xr, width: W };
}

/** The frame every bag has to pass through, just inside a Cairo hotel's door. */
export function detectorGate(k: Kit, x: number, z: number) {
  const shell = toon(C.grey3);
  for (const s of [-1, 1]) {
    k.box(0.2, 3.5, 0.6, x + s * 0.95, 0, z, shell);
    k.box(0.34, 0.08, 0.8, x + s * 0.95, 0, z, toon(C.grey2));
    k.box(0.03, 2.8, 0.1, x + s * 0.84, 0.4, z + 0.1, toon(C.ink4), { cast: false });
    k.collide(x + s * 0.95, z, 0.34, 0.7);
  }
  k.box(2.1, 0.34, 0.6, x, 3.4, z, shell);
  k.box(0.12, 0.08, 0.02, x + 0.5, 3.56, z + 0.31, glow(C.green5, 1.6), { cast: false });
}

/** Black carved table with turned legs, a pierced clay lamp on it. */
export function carvedTable(k: Kit, x: number, z: number) {
  const black = toon(C.wood1);
  k.box(2.3, 0.14, 1.2, x, 1.24, z, black);
  k.box(2.4, 0.06, 1.3, x, 1.38, z, toon(C.wood3));
  for (const sx of [-0.95, 0.95])
    for (const sz of [-0.42, 0.42]) {
      k.cyl(0.09, 0.09, 1.24, x + sx, 0, z + sz, black, 6);
      k.sphere(0.15, x + sx, 0.82, z + sz, black, { squash: [1, 1.3, 1] });
      k.sphere(0.12, x + sx, 0.34, z + sz, black);
    }
  for (const sx of [-0.95, 0.95]) k.box(0.1, 0.1, 0.84, x + sx, 0.12, z, black);
  k.sphere(0.24, x, 1.66, z, toon(C.skin0), { squash: [1, 0.9, 1] });
  k.sphere(0.17, x, 1.98, z, toon(C.skin0));
  k.cyl(0.05, 0.1, 0.34, x, 2.06, z, toon(C.skin0), 8);
  for (let i = 0; i < 5; i++)
    k.box(0.05, 0.12, 0.05, x - 0.18 + i * 0.09, 1.62 + (i % 2) * 0.06, z + 0.21, glow(C.brass3, 1.8), { cast: false });
  k.collide(x, z, 2.4, 1.3);
}

/** Eight-sided table with an ashtray and a paper left on it. */
export function hallTable(k: Kit, x: number, z: number) {
  k.cyl(0.8, 0.8, 0.09, x, 1.08, z, wood("mid"), 8);
  k.cyl(0.66, 0.66, 0.015, x, 1.17, z, toon(C.wood3), 8, { cast: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.78;
    k.box(0.11, 1.08, 0.11, x + Math.sin(a) * 0.52, 0, z + Math.cos(a) * 0.52, wood("dark"));
  }
  k.box(0.5, 0.02, 0.36, x + 0.1, 1.19, z + 0.12, toon(C.grey5), { rot: [0, 0.4, 0] });
  k.box(0.4, 0.01, 0.04, x + 0.08, 1.21, z + 0.04, toon(C.ink4), { rot: [0, 0.4, 0], cast: false });
  k.cyl(0.13, 0.1, 0.05, x - 0.32, 1.19, z - 0.2, toon(C.brass2), 8);
  k.collide(x, z, 1.5, 1.5);
}

/** Plain dark chair of the halls, front toward +Z. */
export function hallChair(k: Kit, x: number, z: number, rotY: number) {
  const black = toon(C.wood1);
  k.push(x, 0, z, rotY);
  k.box(0.8, 0.12, 0.76, 0, 0.84, 0, toon(C.red2));
  for (const sx of [-0.33, 0.33]) {
    k.box(0.1, 0.86, 0.1, sx, 0, 0.3, black);
    k.box(0.1, 2.0, 0.1, sx, 0, -0.32, black);
  }
  for (const y of [1.2, 1.5, 1.8]) k.box(0.7, 0.13, 0.06, 0, y, -0.33, black);
  k.collide(0, 0, 0.8, 0.8);
  k.pop();
}

/** Three pierced brass lamps on one hook. */
export function brassLamps(k: Kit, x: number, y: number, z: number) {
  for (const [dx, dy, dz] of [
    [-0.36, 0, 0],
    [0.36, 0.1, 0],
    [0, -0.28, 0.2],
  ]) {
    k.cyl(0.26, 0.2, 0.08, x + dx!, y + dy! + 0.22, z + dz!, toon(C.brass3), 10, { cast: false });
    k.sphere(0.25, x + dx!, y + dy! + 0.06, z + dz!, toon(C.brass2, { emissive: C.brass0 }), {
      squash: [1, 0.85, 1],
      cast: false,
    });
    k.cyl(0.1, 0.01, 0.24, x + dx!, y + dy! - 0.32, z + dz!, toon(C.brass2), 7, { cast: false });
    for (let i = 0; i < 4; i++)
      k.box(0.05, 0.05, 0.05, x + dx! - 0.15 + i * 0.1, y + dy! + 0.02, z + dz! + 0.23, glow(C.light, 1.6), {
        cast: false,
      });
    k.box(0.02, 0.9, 0.02, x + dx! * 0.8, y + dy! + 0.28, z + dz!, toon(C.ink3), { cast: false });
  }
}

/** Frosted double doors on a back wall, or on a side wall with a `yaw`. */
export function frostedDoors(k: Kit, x: number, z: number, yaw = 0, white = false) {
  k.push(x, 0, z, yaw);
  const frame = white ? toon(C.grey6) : wood("dark");
  k.panel(
    2.0,
    3.62,
    0,
    1.82,
    0.06,
    painted(frostedDoorTexture(white ? C.grey6 : C.wood1, white ? C.light : C.wood3), C.wood3),
  );
  for (const s of [-1.08, 1.08]) k.box(0.18, 3.75, 0.14, s, 0, 0.07, frame);
  k.box(2.34, 0.18, 0.16, 0, 3.66, 0.08, frame);
  k.pop();
}

/** A small framed print on a wall facing +Z, or turned. */
export function print(k: Kit, x: number, y: number, z: number, kind: "view" | "photo" = "photo", yaw = 0) {
  k.push(x, 0, z, yaw);
  k.box(0.92, 0.74, 0.06, 0, y - 0.37, 0.03, wood("dark"));
  k.panel(0.875, 0.69, 0, y, 0.07, painted(printTexture(kind), C.ink3));
  k.pop();
}

// ---------------------------------------------------------------------------
// Room 21
// ---------------------------------------------------------------------------

/** Bentwood hat stand with its crown of double hooks. */
export function hatStand(k: Kit, x: number, z: number) {
  const m = toon("#6e3a22");
  k.cyl(0.07, 0.08, 3.2, x, 0.15, z, m, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    k.box(0.08, 0.5, 0.08, x + sx * 0.24, 0, z + sz * 0.24, m, { rot: [sz * 0.7, 0, -sx * 0.7] });
    k.box(0.07, 0.42, 0.07, x + sx * 0.2, 3.02, z + sz * 0.2, m, { rot: [sz * 0.8, 0, -sx * 0.8] });
    k.box(0.07, 0.24, 0.07, x + sx * 0.36, 3.24, z + sz * 0.36, m, { rot: [-sz * 0.3, 0, sx * 0.3] });
    k.sphere(0.07, x + sx * 0.3, 3.5, z + sz * 0.3, m);
  }
  k.sphere(0.1, x, 3.42, z, m);
  k.collide(x, z, 0.6, 0.6);
}

/** Folding luggage bench with a slatted top. */
export function luggageBench(k: Kit, x: number, z: number) {
  const m = wood("mid");
  for (let i = 0; i < 5; i++) k.box(0.16, 0.07, 0.8, x - 0.52 + i * 0.26, 0.72, z, m);
  for (const s of [-0.38, 0.38]) k.box(1.4, 0.1, 0.08, x, 0.64, z + s, wood("dark"));
  for (const sx of [-0.62, 0.62])
    for (const sz of [-0.36, 0.36]) k.box(0.1, 0.66, 0.1, x + sx, 0, z + sz, wood("dark"));
  k.collide(x, z, 1.4, 0.85);
}

/** Low red armchair with flat wooden arms, front toward +Z. */
export function redArmchair(k: Kit, x: number, z: number, rotY: number) {
  const red = toon(C.red3);
  const arm = wood("light");
  k.push(x, 0, z, rotY);
  k.box(1.1, 0.5, 1.15, 0, 0.24, 0, red);
  k.box(0.98, 0.16, 0.95, 0, 0.72, 0.08, toon(C.red4));
  k.box(1.1, 0.95, 0.28, 0, 0.7, -0.5, red, { rot: [-0.16, 0, 0] });
  k.cyl(0.55, 0.55, 0.26, 0, 1.46, -0.62, red, 14, { rot: [Math.PI / 2 - 0.16, 0, 0] });
  for (const s of [-0.66, 0.66]) {
    k.box(0.18, 0.1, 1.2, s, 1.02, 0.02, arm);
    k.box(0.12, 1.02, 0.12, s, 0, 0.5, arm);
    k.box(0.12, 1.02, 0.12, s, 0, -0.5, arm);
    k.box(0.1, 0.5, 0.9, s, 0.42, 0, red);
  }
  k.collide(0, 0, 1.45, 1.3);
  k.pop();
}

/** An old television on a chest of drawers, front toward +Z. */
export function televisionChest(k: Kit, x: number, z: number, rotY: number) {
  k.push(x, 0, z, rotY);
  k.box(1.5, 1.5, 0.85, 0, 0.1, 0, wood("light"), { worldUV: G });
  k.box(1.6, 0.08, 0.95, 0, 1.6, 0, wood("mid"));
  for (let i = 0; i < 4; i++) {
    k.box(1.34, 0.3, 0.04, 0, 0.2 + i * 0.35, 0.43, wood("mid"));
    for (const s of [-0.4, 0.4]) k.box(0.14, 0.05, 0.04, s, 0.33 + i * 0.35, 0.46, toon(C.brass2), { cast: false });
  }
  k.box(1.0, 0.78, 0.62, 0, 1.68, -0.05, toon(C.grey3));
  k.box(0.7, 0.56, 0.03, -0.08, 1.79, 0.27, toon(C.ink4));
  k.box(0.3, 0.04, 0.02, -0.16, 2.2, 0.29, toon(C.blue3), { cast: false });
  k.box(0.6, 0.3, 0.4, 0, 1.76, -0.42, toon(C.grey2));
  for (const s of [-1, 1]) k.box(0.03, 0.7, 0.03, s * 0.2, 2.44, -0.1, toon(C.grey5), { rot: [0, 0, -s * 0.5] });
  k.collide(0, 0, 1.6, 0.95);
  k.pop();
}

/** Striped curtain hanging beside a window, centred on x. */
export function drape(k: Kit, x: number, z: number, w = 0.55) {
  const cloth = painted(drapeTexture());
  k.box(w, 3.9, 0.12, x, 0.15, z + 0.12, cloth);
  k.box(w * 0.5, 3.86, 0.16, x + w * 0.12, 0.17, z + 0.14, cloth);
}

/**
 * An iron bed, head toward -Z: square posts, straight bars. The white cover the
 * story describes; the damask one lies pulled down over the foot, and one
 * corner of the mattress was never tucked back.
 */
export function ironBed(k: Kit, x: number, z: number, rotY = 0) {
  const iron = toon(C.ink5);
  k.push(x, 0, z, rotY);
  k.box(2.1, 0.16, 3.2, 0, 0.5, 0, iron);
  k.box(2.0, 0.34, 3.1, 0, 0.64, 0, toon(C.grey4));
  k.box(2.06, 0.1, 2.3, 0, 0.96, 0.2, toon(C.grey6));
  // the hollow in the middle
  k.box(0.9, 0.02, 1.3, 0, 1.055, 0.1, toon(C.grey5), { cast: false });
  k.box(1.6, 0.24, 0.62, 0, 0.98, -1.2, toon(C.grey6));
  k.box(1.3, 0.05, 0.4, 0, 1.2, -1.2, toon(C.light), { cast: false });
  const damask = painted(damaskTexture());
  k.box(2.24, 0.12, 0.95, 0, 1.02, 1.02, damask, { worldUV: [2, 2], rot: [0, 0.05, 0] });
  for (const s of [-1, 1]) k.box(0.06, 0.72, 0.95, s * 1.12, 0.36, 1.02, damask, { worldUV: [2, 2] });
  k.box(0.7, 0.05, 0.7, 0.62, 1.1, 0.5, toon(C.grey4), { rot: [0, 0.78, 0.12] });
  for (const [zz, h] of [
    [-1.66, 2.3],
    [1.66, 1.6],
  ]) {
    for (const sx of [-1.02, 1.02]) {
      k.box(0.16, h!, 0.16, sx, 0, zz!, iron);
      k.box(0.22, 0.08, 0.22, sx, h!, zz!, iron);
    }
    k.box(2.04, 0.1, 0.1, 0, h! - 0.2, zz!, iron);
    for (let i = 1; i < 7; i++) k.box(0.07, h! - 0.8, 0.07, -1.02 + i * 0.29, 0.6, zz!, iron);
  }
  k.collide(0, 0, 2.3, 3.5);
  k.pop();
}

/** A tall wardrobe, one door a long mirror, front toward +Z. Back at `z`. */
export function wardrobe(k: Kit, x: number, z: number) {
  const w = 1.8;
  const zc = z + 0.42;
  k.box(w, 3.4, 0.84, x, 0.12, zc, wood("mid"), { worldUV: G });
  k.box(w + 0.16, 0.14, 0.96, x, 3.52, zc, wood("dark"));
  k.box(w * 0.6, 0.12, 0.9, x, 3.66, zc, wood("dark"));
  k.box(0.78, 2.6, 0.05, x - 0.43, 0.7, zc + 0.43, wood("light"), { worldUV: G });
  k.cyl(0.2, 0.2, 0.04, x - 0.43, 2.3, zc + 0.46, wood("dark"), 10, { rot: [Math.PI / 2, 0, 0], cast: false });
  k.box(0.7, 2.5, 0.05, x + 0.42, 0.75, zc + 0.43, toon(C.blue4, { emissive: C.blue0 }));
  k.box(0.14, 2.2, 0.02, x + 0.3, 0.9, zc + 0.46, toon(C.blue5, { emissive: C.blue1 }), { cast: false });
  k.box(w - 0.1, 0.4, 0.05, x, 0.22, zc + 0.43, wood("light"), { worldUV: G });
  for (const dx of [-0.1, 0.1]) k.box(0.06, 0.2, 0.05, x + dx, 1.8, zc + 0.48, toon(C.brass2));
  k.collide(x, zc, w, 0.9);
}

/** Marble-topped washstand with basin, jug and its own spotted mirror, front toward +Z. */
export function washstand(k: Kit, x: number, z: number, rotY: number) {
  k.push(x, 0, z, rotY);
  k.box(1.5, 1.1, 0.8, 0, 0.1, 0, wood("mid"), { worldUV: G });
  for (const s of [-0.36, 0.36]) k.box(0.62, 0.8, 0.04, s, 0.22, 0.41, wood("light"), { worldUV: G });
  k.box(1.6, 0.1, 0.9, 0, 1.2, 0, toon(C.grey6));
  k.cyl(0.38, 0.24, 0.2, -0.22, 1.3, 0.06, toon(C.light), 14);
  k.cyl(0.31, 0.31, 0.02, -0.22, 1.49, 0.06, toon(C.grey4), 14);
  k.cyl(0.13, 0.2, 0.44, 0.44, 1.3, 0, toon(C.light), 10);
  k.box(0.05, 0.26, 0.12, 0.64, 1.4, 0, toon(C.light));
  // the mirror, leaning a little
  k.box(1.24, 1.7, 0.08, 0, 1.5, -0.36, wood("dark"), { rot: [-0.08, 0, 0] });
  k.box(1.04, 1.48, 0.04, 0, 1.61, -0.31, toon(C.grey4, { emissive: C.grey0 }), { rot: [-0.08, 0, 0] });
  for (const [dx, dy] of [
    [-0.3, 2.7],
    [0.36, 1.9],
    [0.2, 2.5],
    [-0.38, 1.8],
  ])
    k.box(0.12, 0.1, 0.01, dx!, dy!, -0.285, toon(C.grey2), { rot: [-0.08, 0, 0], cast: false });
  k.box(0.4, 0.7, 0.05, 0.98, 0.6, 0.1, toon(C.grey6));
  k.collide(0, 0, 1.6, 0.9);
  k.pop();
}

/** A ceiling fan as its own spinning object; the rod hangs from above. */
export function fan(x: number, y: number, z: number) {
  const still = new Kit();
  still.cyl(0.05, 0.05, 1.3, 0, 0.1, 0, toon(C.brass2), 6, { cast: false });
  still.cyl(0.14, 0.14, 0.1, 0, 1.4, 0, toon(C.brass1), 8, { cast: false });
  still.cyl(0.28, 0.24, 0.18, 0, -0.05, 0, toon(C.brass2), 10);
  // a milk-glass globe under the motor
  still.sphere(0.19, 0, -0.18, 0, glow(C.skin1, 1.25), { cast: false });
  const blades = new Kit();
  for (let i = 0; i < 4; i++) {
    blades.push(0, 0, 0, (i * Math.PI) / 2);
    blades.box(0.95, 0.04, 0.3, 0.86, 0, 0, toon(C.wood6, { emissive: C.wood1 }), { rot: [0.14, 0, 0] });
    blades.box(0.08, 0.05, 0.3, 1.34, 0, 0, toon(C.brass2), { rot: [0.14, 0, 0] });
    blades.box(0.34, 0.03, 0.09, 0.3, 0, 0, toon(C.brass2));
    blades.pop();
  }
  const group = still.build();
  const rotor = blades.build();
  group.add(rotor);
  group.position.set(x, y, z);
  return { group: group as THREE.Object3D, rotor: rotor as THREE.Object3D };
}
