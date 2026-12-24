/**
 * What stands on ch05's square: the cemetery portico and the vaults behind its
 * wall, the Pilar church, the great rubber tree on its crutches, the stalls,
 * the kiosk and the traffic. Every part is built at the origin of the kit's
 * current frame, front toward +Z. References: docs/reference/buenosaires.md.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import * as T from "./buenos-street-textures";
import { BOTH_VIEWS, plateTexture } from "./signs";

const WHITE = "#ffffff";

export const painted = (map: THREE.Texture, lit = false) => toon(WHITE, { map, emissive: lit ? C.wood2 : undefined });

const stone = () => toon(WHITE, { map: T.limeTexture() });
const wallStone = () => toon(WHITE, { map: T.rusticTexture() });

/** A lettered board, leant back so the camera reads it square on. */
export function board(
  k: Kit,
  text: string | string[],
  fg: string,
  bg: string,
  x: number,
  y: number,
  z: number,
  opts: { scale?: number; tilt?: number; edge?: string } = {},
) {
  const map = plateTexture(text, fg, bg, opts.edge);
  const img = map.image as { width: number; height: number };
  const s = opts.scale ?? 1;
  k.panel((img.width / 16) * s, (img.height / 16) * 1.12 * s, x, y, z, painted(map, true), {
    rot: [-(opts.tilt ?? BOTH_VIEWS), 0, 0],
  });
}

/** A tapering bar from `a` to `b`: boughs, crutches, leashes. */
export function limb(
  k: Kit,
  a: [number, number, number],
  b: [number, number, number],
  r0: number,
  r1: number,
  mat: THREE.Material,
  seg = 6,
) {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const g = new THREE.CylinderGeometry(r1, r0, way.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  const mid = from.addScaledVector(way, 0.5);
  k.add(g, mid.x, mid.y, mid.z, mat);
}

/** A flat triangle with a little depth, apex up. */
function gable(k: Kit, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  k.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), x, y, z - d / 2, mat);
}

/** A round-headed opening: a rectangle of height `h` and the half circle on it. */
function arch(k: Kit, w: number, h: number, x: number, y: number, z: number, mat: THREE.Material) {
  k.panel(w, h, x, y + h / 2, z, mat);
  k.add(new THREE.CircleGeometry(w / 2, 10, 0, Math.PI), x, y + h, z, mat, { cast: false });
}

function cross(k: Kit, x: number, y: number, z: number, h: number, mat: THREE.Material) {
  k.box(h * 0.12, h, h * 0.12, x, y, z, mat);
  k.box(h * 0.55, h * 0.12, h * 0.12, x, y + h * 0.62, z, mat);
}

// ---------------------------------------------------------------------------
// The cemetery
// ---------------------------------------------------------------------------

/**
 * The entrance: four fluted Doric columns, three iron gates between them, the
 * attic with its inscription and two dark urns. Front of the columns at z = 0,
 * the wall behind them at z = -1.3.
 */
export function portico(k: Kit) {
  const white = stone();
  const shade = toon(C.grey4);
  const iron = toon(C.ink3);
  k.box(10.2, 0.14, 2.0, 0, 0, -0.5, toon(C.grey4));
  for (const x of [-4.2, -1.4, 1.4, 4.2]) {
    k.cyl(0.34, 0.44, 4.1, x, 0.14, 0, white, 14);
    // the flutes, as fine shadow lines down the shaft
    for (const a of [-0.8, -0.27, 0.27, 0.8]) {
      limb(
        k,
        [x + Math.sin(a) * 0.45, 0.3, Math.cos(a) * 0.45],
        [x + Math.sin(a) * 0.35, 4.1, Math.cos(a) * 0.35],
        0.028,
        0.022,
        shade,
        4,
      );
    }
    k.cyl(0.5, 0.36, 0.18, x, 4.2, 0, white, 14);
    k.box(1.05, 0.14, 1.05, x, 4.38, 0, white);
    k.collide(x, 0, 0.9, 0.9);
  }
  // the gates in the three bays
  for (const x of [-2.8, 0, 2.8]) {
    arch(k, 1.9, 2.9, x, 0.14, -1.29, toon(C.ink2));
    for (let i = 0; i <= 8; i++) k.box(0.06, 2.9, 0.06, x - 0.9 + i * 0.225, 0.14, -1.2, iron);
    for (const y of [0.4, 2.1, 3.0]) k.box(1.9, 0.07, 0.07, x, y, -1.19, iron);
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      limb(k, [x, 3.05, -1.2], [x - Math.cos(a) * 0.9, 3.05 + Math.sin(a) * 0.9, -1.2], 0.03, 0.03, iron, 4);
    }
    k.add(new THREE.TorusGeometry(0.95, 0.09, 5, 14, Math.PI), x, 3.04, -1.18, white, { cast: false });
  }
  // architrave, the frieze with its gilt emblems, the cornice
  k.box(10.0, 0.42, 1.7, 0, 4.52, -0.55, white);
  k.box(9.8, 0.42, 1.6, 0, 4.94, -0.58, toon(C.grey5));
  for (let i = -4; i <= 4; i++) {
    k.box(0.2, 0.34, 0.05, i * 1.1, 4.98, 0.24, toon(C.brass1), { cast: false });
    k.box(0.08, 0.14, 0.06, i * 1.1, 5.08, 0.26, toon(C.brass2), { cast: false });
  }
  k.box(10.5, 0.2, 2.0, 0, 5.36, -0.45, white);
  // the attic
  k.box(8.4, 1.1, 1.0, 0, 5.56, -0.75, white);
  k.box(8.8, 0.16, 1.2, 0, 6.66, -0.72, white);
  board(k, "REQUIESCANT IN PACE", C.ink3, C.grey5, 0, 6.1, -0.02, { scale: 1.5, tilt: 0.55, edge: C.grey3 });
  for (const x of [-4.6, 4.6]) {
    k.box(0.5, 0.3, 0.5, x, 5.56, -0.3, toon(C.grey5));
    k.cyl(0.34, 0.12, 0.5, x, 5.86, -0.3, toon(C.ink4), 10);
    k.sphere(0.32, x, 6.4, -0.3, toon(C.ink4), { squash: [1, 0.55, 1] });
    k.cyl(0.04, 0.12, 0.28, x, 6.52, -0.3, toon(C.ink4), 6);
  }
  // the palmette over the middle
  for (let i = -3; i <= 3; i++) {
    limb(k, [i * 0.14, 6.82, -0.7], [i * 0.34, 7.45 - Math.abs(i) * 0.09, -0.7], 0.09, 0.05, toon(C.grey6), 5);
  }
  k.sphere(0.2, 0, 6.9, -0.65, toon(C.grey6));
}

/** A leg of the white wall, `w` long, with its coping. Face at z = 0. */
export function wall(k: Kit, w: number, h: number) {
  k.box(w, h, 0.8, 0, 0, -0.4, wallStone(), { worldUV: [4, 4] });
  k.box(w + 0.02, 0.5, 0.86, 0, 0, -0.4, toon(C.grey3));
  k.box(w + 0.1, 0.2, 1.0, 0, h, -0.4, toon(C.grey6));
}

/** The low iron hoops that edge the grass at the foot of the wall. */
export function hoops(k: Kit, x0: number, x1: number) {
  const iron = toon(C.ink4);
  for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.5)
    k.add(new THREE.TorusGeometry(0.28, 0.03, 4, 8, Math.PI), x, 0.06, 0, iron);
}

/** One family vault: a little chapel with a dome or a gable, and its cross. */
export function vault(k: Kit, seed: number, w: number, h: number) {
  const r = rng(seed);
  const body = toon([C.grey4, C.grey3, C.grey5, C.grey2][seed % 4]);
  const roof = toon([C.ink5, C.grey1, C.green3, C.grey3][(seed + 1) % 4]);
  k.box(w, h, 1.8, 0, 0, 0, body);
  k.box(w + 0.25, 0.22, 2.0, 0, h, 0, toon(C.grey5));
  if (r() < 0.55) {
    k.cyl(w * 0.34, w * 0.34, 0.5, 0, h + 0.2, 0, body, 10);
    k.add(new THREE.SphereGeometry(w * 0.38, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, h + 0.7, 0, roof);
    cross(k, 0, h + 0.68 + w * 0.36, 0, 0.8, toon(C.grey4));
  } else {
    gable(k, w + 0.1, w * 0.4, 1.8, 0, h + 0.2, 0, body);
    cross(k, 0, h + 0.15 + w * 0.4, 0.3, 0.9, toon(r() < 0.5 ? C.ink4 : C.grey5));
  }
}

/** A white angel with folded wings, on a column. */
export function angel(k: Kit, h: number) {
  const white = toon(C.grey6);
  k.cyl(0.26, 0.32, h, 0, 0, 0, toon(C.grey4), 8);
  k.box(0.75, 0.16, 0.75, 0, h, 0, toon(C.grey5));
  k.cyl(0.14, 0.36, 1.0, 0, h + 0.16, 0, white, 8);
  k.sphere(0.17, 0, h + 1.32, 0, white);
  for (const s of [-1, 1]) {
    k.box(0.14, 0.95, 0.3, s * 0.3, h + 0.6, -0.14, white, { rot: [0, 0, s * -0.28] });
  }
  limb(k, [0.1, h + 0.95, 0.15], [0.48, h + 1.5, 0.2], 0.06, 0.04, white, 5);
}

export function cypress(k: Kit, h: number) {
  k.cyl(0.12, 0.16, 0.8, 0, 0, 0, toon(C.wood2), 6);
  k.cyl(0.02, h * 0.16, h * 0.72, 0, 0.7, 0, toon(C.green2), 8);
  k.cyl(0.02, h * 0.12, h * 0.5, 0.08, h * 0.45, 0.06, toon(C.green1), 7);
}

// ---------------------------------------------------------------------------
// Nuestra Señora del Pilar
// ---------------------------------------------------------------------------

/**
 * The white colonial church: the tall belfry on the left with its blue and
 * white tiled cupola, the pediment in the middle, the two-arched espadaña with
 * the clock on the right. About 10u wide, front at z = 0.
 */
export function pilar(k: Kit, night: boolean) {
  const lime = stone();
  const trim = toon(C.grey5);
  const tile = toon(WHITE, { map: T.azulejoTexture() });
  const dark = toon(C.ink3);
  const wood = toon(C.wood3);
  const lit = night ? glow(C.brass2, 1.15) : toon(C.blue1);

  // the tower, low enough for its cross to fit the frame at the atrium rail
  const tx = -3.4;
  k.box(3.0, 6.5, 2.6, tx, 0, -1.3, lime, { worldUV: [4, 4] });
  for (const y of [3.3, 6.4]) k.box(3.3, 0.22, 2.9, tx, y, -1.3, trim);
  arch(k, 0.55, 0.7, tx, 4.4, 0.01, lit);
  // a plain band: tiles this narrow read as broken lettering from across the square
  k.box(3.02, 0.4, 2.62, tx, 5.95, -1.3, toon(C.blue3));
  // the belfry, open, with a bell in the arch
  k.box(2.7, 2.2, 2.3, tx, 6.62, -1.3, lime, { worldUV: [4, 4] });
  for (const dx of [-0.6, 0.6]) {
    arch(k, 0.75, 0.95, tx + dx, 6.9, -0.14, dark);
    k.cyl(0.12, 0.25, 0.4, tx + dx, 7.35, -0.06, toon(C.brass1), 8);
  }
  k.box(3.1, 0.24, 2.7, tx, 8.82, -1.3, trim);
  for (const dx of [-1.3, 1.3]) {
    for (const z of [-0.2, -2.4]) {
      k.cyl(0.14, 0.2, 0.35, tx + dx, 9.05, z, trim, 6);
      k.sphere(0.16, tx + dx, 9.5, z, tile);
    }
  }
  k.cyl(1.0, 1.1, 0.6, tx, 9.06, -1.3, lime, 10);
  // the bell-shaped cupola
  const profile = [
    [1.2, 0],
    [1.22, 0.25],
    [1.02, 0.55],
    [0.8, 0.85],
    [0.7, 1.15],
    [0.55, 1.4],
    [0.2, 1.62],
    [0.12, 1.9],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  k.add(new THREE.LatheGeometry(profile, 12), tx, 9.66, -1.3, tile);
  k.sphere(0.2, tx, 11.66, -1.3, toon(C.brass2));
  cross(k, tx, 11.8, -1.3, 0.8, dark);

  // the nave front
  const nx = 0.9;
  k.box(5.6, 6.2, 1.6, nx, 0, -0.8, lime, { worldUV: [4, 4] });
  for (const dx of [-2.6, -1.7, 1.7, 2.6]) {
    k.box(0.34, 6.0, 0.16, nx + dx, 0, 0.06, trim);
    k.box(0.5, 0.2, 0.26, nx + dx, 5.9, 0.08, trim);
  }
  k.box(5.9, 0.3, 1.9, nx, 6.2, -0.8, trim);
  k.box(5.7, 0.14, 0.34, nx, 3.55, 0.02, trim);
  gable(k, 5.7, 1.9, 1.1, nx, 6.5, -0.6, lime);
  for (const s of [-1, 1]) {
    limb(k, [nx + s * 2.95, 6.55, 0.02], [nx, 8.5, 0.02], 0.11, 0.11, trim);
    k.cyl(0.06, 0.22, 0.75, nx + s * 2.65, 6.5, 0.02, trim, 6);
  }
  cross(k, nx, 8.4, -0.3, 0.9, dark);
  // the portal under its little pediment, and the arched window above
  k.box(2.3, 2.9, 0.24, nx, 0, 0.1, trim);
  arch(k, 1.5, 2.0, nx, 0, 0.23, night ? glow(C.brass1, 1.1) : wood);
  k.box(0.06, 2.6, 0.04, nx, 0, 0.26, toon(C.wood1), { cast: false });
  gable(k, 2.7, 0.65, 0.34, nx, 2.9, 0.12, trim);
  arch(k, 1.25, 1.0, nx, 4.0, 0.03, trim);
  arch(k, 0.95, 0.95, nx, 4.08, 0.05, lit);
  k.box(0.05, 1.4, 0.03, nx, 4.08, 0.07, trim, { cast: false });
  k.box(0.95, 0.05, 0.03, nx, 4.7, 0.07, trim, { cast: false });
  for (const dx of [-2.15, 2.15]) arch(k, 0.55, 1.1, nx + dx, 4.3, 0.01, dark);

  // the espadaña with the old London clock
  const ex = 4.55;
  k.box(1.9, 6.2, 1.2, ex, 0, -0.6, lime, { worldUV: [4, 4] });
  k.box(2.1, 0.24, 1.4, ex, 6.2, -0.6, trim);
  k.box(1.8, 1.5, 0.4, ex, 6.44, -0.3, lime, { worldUV: [4, 4] });
  for (const dx of [-0.43, 0.43]) arch(k, 0.55, 0.6, ex + dx, 6.6, -0.08, dark);
  k.box(2.0, 0.2, 0.55, ex, 7.94, -0.3, trim);
  gable(k, 1.7, 0.85, 0.4, ex, 8.14, -0.3, lime);
  cross(k, ex, 8.9, -0.3, 0.7, dark);
  k.cyl(0.62, 0.62, 0.14, ex, 4.9 - 0.07, 0.07, trim, 14, { rot: [Math.PI / 2, 0, 0] });
  k.add(new THREE.CircleGeometry(0.48, 14), ex, 4.9, 0.16, night ? glow(C.skin1, 1.2) : toon(C.light), {
    cast: false,
  });
  k.box(0.07, 0.34, 0.02, ex, 4.9, 0.18, dark, { cast: false });
  k.box(0.26, 0.07, 0.02, ex + 0.1, 4.87, 0.18, dark, { cast: false });
}

/** The atrium railing: black bars between white piers. */
export function churchRail(k: Kit, x0: number, x1: number, gap: [number, number]) {
  const iron = toon(C.ink4);
  const post = (x: number) => {
    k.box(0.4, 1.35, 0.4, x, 0, 0, toon(C.grey5));
    k.box(0.5, 0.12, 0.5, x, 1.35, 0, toon(C.grey6));
    k.sphere(0.14, x, 1.6, 0, toon(C.grey6));
  };
  for (const [a, b] of [
    [x0, gap[0]],
    [gap[1], x1],
  ]) {
    const n = Math.max(1, Math.round((b - a) / 2.4));
    for (let i = 0; i <= n; i++) post(a + ((b - a) * i) / n);
    k.box(b - a, 0.07, 0.07, (a + b) / 2, 1.05, 0, iron);
    k.box(b - a, 0.2, 0.3, (a + b) / 2, 0, 0, toon(C.grey4));
    for (let x = a + 0.3; x < b - 0.2; x += 0.3) k.box(0.05, 1.15, 0.05, x, 0.15, 0, iron, { cast: false });
  }
}

// ---------------------------------------------------------------------------
// The gran gomero
// ---------------------------------------------------------------------------

/**
 * The great rubber tree: a fluted trunk on buttress roots, boughs that run
 * nearly level and rest on wooden crutches, a crown of dark leathery leaves.
 * The crown is thrown back and to the right, so it never hides who stands
 * under it.
 */
export function gomero(k: Kit) {
  const bark = toon(C.wood3);
  const barkLight = toon(C.grey1);
  const prop = toon(C.wood5);
  const r = rng(1794);
  // roots on the front and sides, no two alike
  for (const [a, reach] of [
    [0.2, 2.1],
    [0.9, 1.2],
    [1.5, 1.7],
    [2.5, 1.1],
    [3.0, 2.3],
    [4.1, 1.3],
    [5.3, 1.5],
  ]) {
    limb(
      k,
      [Math.cos(a) * reach, 0, Math.sin(a) * reach * 0.65],
      [Math.cos(a) * 0.5, 1.0 + r() * 0.8, Math.sin(a) * 0.4],
      0.1,
      0.45,
      r() < 0.5 ? bark : barkLight,
    );
  }
  // the trunk is a bundle of stems grown together
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    limb(
      k,
      [Math.cos(a) * 0.68, 0, Math.sin(a) * 0.6],
      [Math.cos(a + 0.4) * 0.44, 3.6, Math.sin(a + 0.4) * 0.4],
      0.34,
      0.26,
      i % 2 ? barkLight : bark,
    );
  }
  k.cyl(0.75, 1.0, 3.2, 0, 0, 0, bark, 10);
  k.collide(0, 0, 3.0, 2.4);
  // (short on the west side, or it hides the church clock)
  const boughs: [number, number, number][] = [
    [-3.3, 4.1, 0.2],
    [-1.9, 5.4, -3.6],
    [0.2, 6.4, -4.0],
    [3.6, 5.2, -2.6],
    [4.8, 4.2, 0.2],
    [-1.6, 6.2, -1.4],
    [1.8, 6.6, -0.8],
  ];
  for (const [i, [x, y, z]] of boughs.entries()) {
    const elbow: [number, number, number] = [x * 0.45, 3.4 + (y - 3.4) * 0.35 + 0.5, z * 0.45];
    limb(k, [0, 2.8, 0], elbow, 0.55, 0.3, i % 2 ? bark : barkLight);
    limb(k, elbow, [x, y, z], 0.3, 0.12, i % 2 ? bark : barkLight);
  }
  // the crutches under the two longest boughs
  for (const [x, y, z] of [
    [-2.4, 3.9, 0.15],
    [3.4, 3.85, 0.15],
  ]) {
    for (const s of [-0.45, 0.45]) limb(k, [x + s, 0, z + 0.5], [x, y - 0.2, z], 0.11, 0.09, prop);
    k.box(0.75, 0.14, 0.28, x, y - 0.28, z, prop);
    k.collide(x, z + 0.4, 1.0, 0.5);
  }
  const leaves = [C.green2, C.green2, C.green3, C.green1, C.green3, C.green4];
  const clump = (x: number, y: number, z: number, radius: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * radius;
      const up = r();
      k.sphere(
        0.34 + r() * 0.34,
        x + Math.cos(a) * d,
        y + (up - 0.5) * radius * 0.7,
        z + Math.sin(a) * d * 0.7,
        toon(up > 0.8 ? C.green4 : leaves[Math.floor(r() * leaves.length)]),
        { squash: [1.15, 0.62, 1] },
      );
    }
  };
  for (const [x, y, z] of boughs) clump(x, y + 0.4, z, 1.7, 26);
  clump(0, 6.6, -2.4, 2.8, 50);
  clump(-1.2, 5.8, -2.4, 1.8, 26);
  clump(2.6, 6.0, -1.8, 2.0, 26);
}

// ---------------------------------------------------------------------------
// Trees of the season
// ---------------------------------------------------------------------------

/** A leafless street tree in July. */
export function bareTree(k: Kit, seed: number, h = 4.6) {
  const r = rng(seed);
  const bark = toon(C.grey1);
  const fine = toon(C.grey2);
  k.cyl(0.14, 0.22, h * 0.5, 0, 0, 0, bark, 7);
  const branch = (from: [number, number, number], yaw: number, len: number, radius: number, depth: number) => {
    const to: [number, number, number] = [
      from[0] + Math.cos(yaw) * len * 0.62,
      from[1] + len * (0.55 + r() * 0.3),
      from[2] + Math.sin(yaw) * len * 0.45,
    ];
    limb(k, from, to, radius, radius * 0.55, depth > 1 ? bark : fine, 4);
    if (depth <= 0) return;
    for (const s of [-1, 1]) branch(to, yaw + s * (0.5 + r() * 0.8), len * 0.7, radius * 0.55, depth - 1);
  };
  for (let i = 0; i < 4; i++) branch([0, h * 0.45, 0], (i / 4) * Math.PI * 2 + r(), h * 0.26, 0.11, 2);
  k.box(0.9, 0.08, 0.9, 0, 0, 0, toon(C.wood1));
  k.collide(0, 0, 0.55, 0.55);
}

export function palmTree(k: Kit, h: number) {
  const r = rng(Math.floor(h * 10));
  for (let i = 0; i < 9; i++) {
    k.cyl(0.24 - i * 0.008, 0.29 - i * 0.008, h / 9, 0, (i * h) / 9, 0, toon(i % 2 ? C.wood3 : C.wood4), 8);
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + r() * 0.3;
    const mid: [number, number, number] = [Math.cos(a) * 1.0, h + 0.5 + r() * 0.3, Math.sin(a) * 1.0];
    const tip: [number, number, number] = [Math.cos(a) * 2.0, h - 0.35, Math.sin(a) * 2.0];
    const leaf = toon(i % 3 ? C.green3 : C.green4);
    limb(k, [0, h, 0], mid, 0.1, 0.24, leaf, 4);
    limb(k, mid, tip, 0.24, 0.02, leaf, 4);
  }
  k.collide(0, 0, 0.6, 0.6);
}

// ---------------------------------------------------------------------------
// Stalls, kiosk, street furniture
// ---------------------------------------------------------------------------

/** A fair stall: trestle table under a striped canvas. Returns nothing; 2.6u wide. */
export function stall(k: Kit, hue: string, seed: number, goods: "books" | "flowers" | "leather") {
  const r = rng(seed);
  const wood = toon(C.wood4);
  k.box(2.7, 0.1, 1.1, 0, 1.0, 0, wood);
  k.box(2.6, 0.5, 0.06, 0, 0.5, 0.52, toon(hue));
  for (const x of [-1.25, 1.25]) {
    for (const z of [-0.45, 0.45]) k.box(0.1, 1.0, 0.1, x, 0, z, toon(C.wood2));
    k.box(0.08, 2.6, 0.08, x, 0, -0.55, toon(C.ink3));
  }
  // the canvas, pitched back so the goods show under it
  for (let i = 0; i < 9; i++)
    k.box(0.33, 0.07, 1.0, -1.32 + i * 0.33, 2.55, -0.65, toon(i % 2 ? hue : C.grey6), { rot: [0.32, 0, 0] });
  for (let i = 0; i < 9; i++)
    k.box(0.3, 0.2, 0.05, -1.32 + i * 0.33, 2.22, -0.17, toon(i % 2 ? hue : C.grey6), { cast: false });
  k.collide(0, 0, 2.8, 1.2);

  if (goods === "books") {
    const spines = [C.red2, C.red3, C.green2, C.blue1, C.wood3, C.brass1, C.grey5];
    for (let x = -1.2; x < 1.15; x += 0.14) {
      const h = 0.28 + r() * 0.14;
      k.box(0.11, h, 0.34, x, 1.1, -0.18, toon(spines[Math.floor(r() * spines.length)]));
    }
    for (let i = 0; i < 6; i++) {
      const x = -1.0 + i * 0.4;
      const c = toon(spines[Math.floor(r() * spines.length)]);
      k.box(0.3, 0.06 + r() * 0.12, 0.38, x, 1.1, 0.26, c, { rot: [0, (r() - 0.5) * 0.5, 0] });
    }
    // a crate of odd volumes underneath, spines up
    k.box(0.9, 0.4, 0.5, 0.6, 0, 0.75, toon(C.wood3));
    for (let i = 0; i < 7; i++)
      k.box(0.1, 0.2, 0.4, 0.25 + i * 0.12, 0.34, 0.75, toon(spines[(i * 3) % spines.length]));
  } else if (goods === "flowers") {
    const heads = [C.light, C.red4, C.red5, C.brass3, C.neonPinkLt, C.light];
    for (const [x, y, z] of [
      [-0.95, 1.1, 0.1],
      [-0.3, 1.1, -0.15],
      [0.35, 1.1, 0.15],
      [1.0, 1.1, -0.1],
      [-1.0, 0, 0.85],
      [0.0, 0, 0.9],
      [1.05, 0, 0.8],
    ]) {
      k.cyl(0.24, 0.17, 0.45, x, y, z, toon(C.grey3), 9);
      const hue2 = heads[Math.floor(r() * heads.length)];
      for (let i = 0; i < 9; i++) {
        const a = r() * Math.PI * 2;
        const d = r() * 0.22;
        const h = y + 0.6 + r() * 0.22;
        limb(k, [x, y + 0.35, z], [x + Math.cos(a) * d, h, z + Math.sin(a) * d], 0.015, 0.012, toon(C.green3), 3);
        k.sphere(0.075, x + Math.cos(a) * d, h + 0.04, z + Math.sin(a) * d, toon(hue2));
      }
    }
  } else {
    // belts, bags and mate gourds
    for (let i = 0; i < 6; i++) {
      const x = -1.05 + i * 0.3;
      k.cyl(0.1, 0.12, 0.2, x, 1.1, 0.25, toon(i % 2 ? C.wood3 : C.wood5), 8);
      k.box(0.02, 0.24, 0.02, x + 0.05, 1.28, 0.25, toon(C.grey5), { rot: [0, 0, -0.4], cast: false });
    }
    for (const [x, c] of [
      [-0.8, C.wood2],
      [0.0, C.red2],
      [0.8, C.wood4],
    ] as const) {
      k.box(0.55, 0.38, 0.2, x, 1.1, -0.2, toon(c));
      k.add(new THREE.TorusGeometry(0.16, 0.025, 4, 8, Math.PI), x, 1.48, -0.2, toon(C.ink4));
    }
    for (let i = 0; i < 5; i++) k.box(0.07, 0.75, 0.04, 0.7 + i * 0.12, 1.45, -0.55, toon(i % 2 ? C.wood2 : C.wood4));
  }
}

/** The green iron newsstand with its papers pegged up. */
export function kiosk(k: Kit, night: boolean) {
  const green = toon(C.green2);
  const trim = toon(C.green3);
  k.box(3.0, 2.7, 1.5, 0, 0, -0.75, green);
  k.box(3.3, 0.18, 2.0, 0, 2.7, -0.6, trim);
  k.cyl(0.3, 1.2, 0.5, 0, 2.88, -0.75, green, 4, { rot: [0, Math.PI / 4, 0] });
  k.sphere(0.14, 0, 3.45, -0.75, toon(C.brass2));
  k.panel(2.5, 1.5, 0, 1.45, 0.01, painted(T.magazinesTexture(), true));
  k.box(2.8, 0.12, 0.5, 0, 0.62, 0.22, trim);
  for (let i = 0; i < 4; i++) {
    const x = -1.05 + i * 0.7;
    k.box(0.55, 0.2, 0.36, x, 0.74, 0.22, toon(C.grey5), { rot: [0, (i % 2 ? 1 : -1) * 0.08, 0] });
    k.box(0.4, 0.01, 0.08, x, 0.95, 0.14, toon(C.ink4), { cast: false });
  }
  board(k, "DIARIOS", C.light, C.green1, 0, 2.6, 0.55, { scale: 1.5 });
  if (night) k.box(2.2, 0.06, 0.06, 0, 2.3, 0.2, glow(C.skin1, 1.8), { cast: false });
  k.collide(0, -0.55, 3.1, 1.9);
}

/** A clock on an iron post with a lantern over it, as porteño corners have. */
export function streetClock(k: Kit, night: boolean) {
  const iron = toon(C.ink4);
  k.cyl(0.24, 0.34, 0.35, 0, 0, 0, iron, 8);
  k.cyl(0.08, 0.13, 2.6, 0, 0.35, 0, iron, 8);
  k.cyl(0.55, 0.55, 0.26, 0, 3.45 - 0.13, 0, iron, 14, { rot: [Math.PI / 2, 0, 0] });
  const face = night ? glow(C.skin1, 1.5) : toon(C.light, { emissive: C.ink5 });
  k.add(new THREE.CircleGeometry(0.44, 14), 0, 3.45, 0.14, face, { cast: false });
  const ink = toon(C.ink2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.box(0.05, 0.05, 0.02, Math.sin(a) * 0.36, 3.43 + Math.cos(a) * 0.36, 0.15, ink, { cast: false });
  }
  // five to five in the afternoon; twenty past seven by lamplight
  const [long, short]: [[number, number], [number, number]] = night
    ? [
        [0.29, -0.17],
        [-0.14, -0.17],
      ]
    : [
        [-0.17, 0.29],
        [0.12, -0.19],
      ];
  limb(k, [0, 3.45, 0.17], [long[0], 3.45 + long[1], 0.17], 0.03, 0.02, ink, 4);
  limb(k, [0, 3.45, 0.17], [short[0], 3.45 + short[1], 0.17], 0.045, 0.03, ink, 4);
  k.cyl(0.05, 0.05, 0.3, 0, 4.0, 0, iron, 6);
  k.cyl(0.24, 0.15, 0.42, 0, 4.3, 0, night ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
  k.cyl(0.03, 0.32, 0.2, 0, 4.72, 0, iron, 4);
  k.collide(0, 0, 0.55, 0.55);
}

/** The red telephone box. */
export function phoneBox(k: Kit, night: boolean) {
  const red = toon(C.red3);
  const dark = toon(C.red2);
  const pane = night ? toon(C.brass3, { emissive: C.brass1 }) : toon(C.blue5, { emissive: C.blue1 });
  k.box(1.7, 0.14, 1.5, 0, 0, 0, toon(C.grey2));
  // a solid red box on a plinth: the panes are set into it, behind their bars
  k.box(1.4, 0.34, 1.2, 0, 0.14, 0, dark);
  k.box(1.34, 2.62, 1.14, 0, 0.48, 0, red);
  for (const x of [-0.66, 0.66]) for (const z of [-0.56, 0.56]) k.box(0.18, 2.72, 0.18, x, 0.44, z, red);
  k.box(1.0, 2.1, 0.02, 0, 0.66, 0.58, pane, { cast: false });
  for (const x of [-0.68, 0.68]) k.box(0.02, 2.1, 0.82, x, 0.66, 0, pane, { cast: false });
  for (const x of [-0.17, 0.17]) k.box(0.06, 2.1, 0.03, x, 0.66, 0.6, red, { cast: false });
  for (let y = 0.98; y < 2.7; y += 0.36) {
    k.box(1.0, 0.06, 0.03, 0, y, 0.6, red, { cast: false });
    for (const x of [-0.7, 0.7]) k.box(0.03, 0.06, 0.82, x, y, 0, red, { cast: false });
  }
  k.box(0.07, 0.3, 0.05, 0.4, 1.5, 0.64, toon(C.brass3), { cast: false });
  // the telephone and its handset, dark against the glass: without them the
  // grid of panes reads as a keypad
  k.box(0.56, 0.62, 0.04, 0, 1.62, 0.625, toon(C.ink2), { cast: false });
  k.box(0.14, 0.46, 0.05, -0.2, 1.7, 0.645, toon(C.ink4), { cast: false });
  k.box(0.2, 0.2, 0.05, 0.1, 1.9, 0.645, toon(C.grey5), { cast: false });
  // the domed roof, stepped, which is what names it from above
  k.box(1.62, 0.2, 1.42, 0, 3.1, 0, red);
  k.box(1.34, 0.18, 1.14, 0, 3.3, 0, dark);
  k.sphere(0.7, 0, 3.46, 0, red, { squash: [1, 0.42, 0.86] });
  // the ribs of the crown, and the pale rim under the dome: a box would have neither
  for (const turn of [0, Math.PI / 2])
    k.add(new THREE.TorusGeometry(0.62, 0.035, 4, 14, Math.PI), 0, 3.5, 0, toon(C.red4), {
      rot: [0, turn, 0],
      cast: false,
    });
  k.box(1.4, 0.05, 1.2, 0, 3.46, 0, toon(C.grey5), { cast: false });
  k.sphere(0.11, 0, 3.98, 0, toon(C.brass3));
  // the lit sign under the cornice; only the short form can be read at this width
  board(k, "TEL", C.ink1, C.grey6, 0, 2.9, 0.74, { scale: 1, tilt: 0.85 });
  if (night) k.box(0.9, 0.06, 0.4, 0, 3.06, 0.6, glow(C.skin1, 1.6), { cast: false });
  k.collide(0, 0, 1.7, 1.5);
}

export function busStop(k: Kit) {
  k.cyl(0.06, 0.06, 2.9, 0, 0, 0, toon(C.grey3), 7);
  board(k, "60", C.ink1, C.brass3, 0, 3.15, 0.05, { scale: 1.8 });
  k.collide(0, 0, 0.3, 0.3);
}

/** A sugared-peanut cart: the sweet smell of every porteño square. */
export function peanutCart(k: Kit) {
  const red = toon(C.red3);
  k.box(1.3, 0.65, 0.75, 0, 0.5, 0, red);
  k.box(1.4, 0.08, 0.85, 0, 1.15, 0, toon(C.grey5));
  k.cyl(0.3, 0.24, 0.22, -0.28, 1.23, 0, toon(C.brass2), 10);
  k.cyl(0.26, 0.26, 0.05, -0.28, 1.43, 0, toon(C.wood4), 10);
  for (let i = 0; i < 5; i++)
    k.box(0.14, 0.28, 0.14, 0.14 + (i % 3) * 0.17, 1.23, -0.15 + (i % 2) * 0.28, toon(C.wood7));
  for (const x of [-0.45, 0.45]) {
    k.cyl(0.34, 0.34, 0.1, x, 0.34 - 0.05, 0.44, toon(C.ink3), 10, { rot: [Math.PI / 2, 0, 0] });
  }
  limb(k, [0.65, 0.95, 0], [1.25, 1.15, 0], 0.035, 0.035, toon(C.ink4), 5);
  k.collide(0, 0, 1.5, 1.0);
}

/** A dog standing at the origin, nose toward +X. */
export function dog(k: Kit, coat: string, size: number) {
  const m = toon(coat);
  const s = size;
  k.box(0.75 * s, 0.34 * s, 0.3 * s, 0, 0.34 * s, 0, m);
  k.sphere(0.2 * s, 0.46 * s, 0.82 * s, 0, m);
  k.box(0.22 * s, 0.14 * s, 0.14 * s, 0.66 * s, 0.7 * s, 0, m);
  k.box(0.07 * s, 0.07 * s, 0.1 * s, 0.77 * s, 0.76 * s, 0, toon(C.ink2), { cast: false });
  for (const z of [-0.13, 0.13]) k.box(0.08 * s, 0.2 * s, 0.07 * s, 0.4 * s, 0.9 * s, z * s, toon(C.wood2));
  for (const x of [-0.29, 0.29]) for (const z of [-0.09, 0.09]) k.box(0.09 * s, 0.36 * s, 0.09 * s, x * s, 0, z * s, m);
  limb(k, [-0.37 * s, 0.6 * s, 0], [-0.62 * s, 0.95 * s, 0], 0.06 * s, 0.03 * s, m, 4);
}

// ---------------------------------------------------------------------------
// Traffic
// ---------------------------------------------------------------------------

function wheel(k: Kit, x: number, z: number, r: number) {
  k.cyl(r, r, 0.22, x, r - 0.11, z, toon(C.ink2), 12, { rot: [Math.PI / 2, 0, 0] });
  k.cyl(r * 0.45, r * 0.45, 0.24, x, r - 0.12, z, toon(C.grey4), 8, { rot: [Math.PI / 2, 0, 0] });
}

/** A porteño taxi: black below, yellow from the windows up. Nose toward -X. */
export function taxi(k: Kit, night: boolean) {
  const black = toon(C.ink2);
  const yellow = toon(C.brass3, { emissive: night ? C.brass0 : undefined });
  const pane = toon(C.blue1);
  k.taper(3.8, 0.62, 1.52, [3.64, 1.4], 0, 0.32, 0, black);
  k.box(3.6, 0.1, 1.44, 0, 0.88, 0, black);
  k.taper(2.3, 0.56, 1.38, [1.66, 1.18, 0.08], 0.25, 0.96, 0, pane);
  for (const z of [-0.64, 0.64]) k.box(0.1, 0.58, 0.09, 0.3, 0.95, z, yellow, { rot: [z * 0.2, 0, 0] });
  k.taper(1.76, 0.14, 1.22, [1.6, 1.08], 0.33, 1.5, 0, yellow);
  k.box(0.5, 0.2, 0.3, 0.1, 1.64, 0, night ? glow(C.brass3, 1.6) : toon(C.grey6));
  board(k, "TAXI", C.ink1, C.brass3, 0.1, 2.05, 0.2, { scale: 1.35 });
  for (const x of [-1.2, 1.2]) for (const z of [-0.68, 0.68]) wheel(k, x, z, 0.36);
  const lamp = night ? glow(C.light, 2.0) : toon(C.grey6);
  for (const z of [-0.5, 0.5]) {
    k.box(0.06, 0.16, 0.26, -1.93, 0.6, z, lamp, { cast: false });
    k.box(0.06, 0.14, 0.24, 1.93, 0.6, z, night ? glow(C.red5, 1.5) : toon(C.red3), { cast: false });
  }
  for (const x of [-1.93, 1.93]) k.box(0.14, 0.14, 1.56, x, 0.36, 0, toon(C.grey3));
}

/**
 * The number 60 colectivo, short and stubby, nose toward -X. Kept low: it runs
 * along the cut front, and a tall one would wipe out the pavement across the road.
 */
export function colectivo(k: Kit, night: boolean) {
  const yellow = toon(C.brass3);
  const black = toon(C.ink3);
  k.taper(5.6, 0.56, 1.3, [5.6, 1.34], 0, 0.34, 0, black);
  k.box(5.6, 0.34, 1.34, 0, 0.9, 0, yellow);
  k.box(5.5, 0.54, 1.28, 0, 1.24, 0, night ? glow(C.brass2, 1.0) : toon(C.blue2));
  for (let x = -2.75; x <= 2.76; x += 0.69) k.box(0.1, 0.54, 1.33, x, 1.24, 0, yellow);
  // a rounded roof, with its two vents
  k.taper(5.7, 0.24, 1.4, [5.4, 1.06], 0, 1.78, 0, yellow);
  k.box(4.4, 0.07, 0.8, 0, 2.02, 0, toon(C.grey5));
  for (const x of [-1.3, 1.3]) k.box(0.7, 0.07, 0.46, x, 2.09, 0, toon(C.grey3));
  // the route on a board along the roof, where the high camera cannot miss it
  board(k, "60 CONSTITUCIÓN", C.ink1, C.brass3, -0.4, 2.3, 0.3, { scale: 1.0, tilt: 0.8 });
  k.box(0.7, 1.35, 0.04, 2.3, 0.42, 0.68, toon(C.ink4));
  for (const x of [-1.8, 1.7]) for (const z of [-0.6, 0.6]) wheel(k, x, z, 0.42);
  for (const z of [-0.45, 0.45]) k.box(0.06, 0.18, 0.26, -2.83, 0.7, z, night ? glow(C.light, 2.0) : toon(C.grey6));
}
