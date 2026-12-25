/**
 * What stands on ch05's square: the cemetery portico and the vaults behind its
 * wall, the Pilar church, the great rubber tree in its railed ring, the lawns,
 * the café corner, the stalls and the traffic. Every part is built at the origin of the kit's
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
  opts: { scale?: number; tilt?: number; edge?: string; tall?: number } = {},
) {
  const map = plateTexture(text, fg, bg, opts.edge);
  const img = map.image as { width: number; height: number };
  const s = opts.scale ?? 1;
  k.panel((img.width / 16) * s, (img.height / 16) * (opts.tall ?? 1.12) * s, x, y, z, painted(map, true), {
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
export function portico(k: Kit, night: boolean) {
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
  // the gates in the three bays, square-headed and as tall as the columns
  k.panel(8.5, 4.36, 0, 2.32, -1.42, new THREE.MeshBasicMaterial({ map: T.avenueTexture(night) }));
  for (const x of [-2.8, 0, 2.8]) {
    for (let i = 0; i <= 8; i++) k.box(0.06, 4.3, 0.06, x - 0.92 + i * 0.23, 0.14, -1.2, iron);
    for (const y of [0.4, 2.0, 2.95, 4.2]) k.box(1.9, 0.08, 0.07, x, y, -1.19, iron);
    for (const dx of [-0.62, 0, 0.62])
      k.add(new THREE.TorusGeometry(0.24, 0.035, 4, 10), x + dx, 3.6, -1.18, iron, { cast: false });
    for (const s of [-1, 1]) k.box(0.36, 4.36, 0.2, x + s * 1.14, 0.14, -1.24, white);
  }
  // the pavilion's own ends, scored like the wall
  for (const s of [-1, 1]) k.box(0.95, 4.4, 1.3, s * 4.75, 0.14, -0.75, wallStone(), { worldUV: [4, 4] });
  // architrave, the frieze with its row of round gilt emblems, the cornice
  k.box(10.4, 0.42, 1.7, 0, 4.52, -0.55, white);
  k.box(10.2, 0.5, 1.6, 0, 4.94, -0.58, toon(C.grey5));
  for (let i = -5; i <= 5; i++) {
    k.cyl(0.17, 0.17, 0.05, i * 0.86, 5.17, 0.24, toon(C.brass2), 10, { rot: [Math.PI / 2, 0, 0], cast: false });
    k.box(0.09, 0.09, 0.05, i * 0.86, 5.14, 0.28, toon(C.wood5), { cast: false });
  }
  k.box(10.9, 0.2, 2.0, 0, 5.44, -0.45, white);
  // the attic, its gilt words, two urns standing on it and a scroll at each end
  k.box(8.7, 1.45, 1.0, 0, 5.64, -0.75, white);
  k.box(9.0, 0.16, 1.2, 0, 7.09, -0.72, white);
  board(k, "REQUIESCANT IN PACE", C.wood5, C.grey6, 0, 6.36, 0.06, {
    scale: 1.62,
    tall: 1.34,
    tilt: 0.55,
    edge: C.grey4,
  });
  for (const s of [-1, 1]) {
    k.box(0.5, 0.2, 0.5, s * 3.3, 7.25, -0.7, toon(C.grey5));
    k.cyl(0.34, 0.12, 0.5, s * 3.3, 7.45, -0.7, toon(C.ink4), 10);
    k.sphere(0.32, s * 3.3, 7.98, -0.7, toon(C.ink4), { squash: [1, 0.55, 1] });
    k.cyl(0.04, 0.12, 0.28, s * 3.3, 8.1, -0.7, toon(C.ink4), 6);
    k.box(0.55, 0.7, 0.7, s * 5.0, 5.64, -0.6, white);
    k.cyl(0.3, 0.3, 0.72, s * 4.95, 5.95, -0.6, toon(C.grey5), 10, { rot: [Math.PI / 2, 0, 0] });
  }
}

/** A leg of the white wall, `w` long, with its coping. Face at z = 0. */
export function wall(k: Kit, w: number, h: number) {
  k.box(w, h, 0.8, 0, 0, -0.4, wallStone(), { worldUV: [4, 4] });
  k.box(w + 0.02, 0.5, 0.86, 0, 0, -0.4, toon(C.grey3));
  k.box(w + 0.1, 0.2, 1.0, 0, h, -0.4, toon(C.grey6));
}

/** The knee-high iron fence round every lawn: pickets with a hoop over each pair. */
export function hoopFence(k: Kit, points: [number, number][], tall = 1) {
  const iron = toon(C.ink4);
  for (let p = 1; p < points.length; p++) {
    const [ax, az] = points[p - 1];
    const [bx, bz] = points[p];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / (0.62 * tall)));
    k.push((ax + bx) / 2, 0, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), tall);
    for (const y of [0.18, 0.42]) k.box(len / tall, 0.035, 0.035, 0, y, 0, iron, { cast: false });
    for (let i = 0; i < n; i++) {
      const x = (-len / 2 + (len * (i + 0.5)) / n) / tall;
      k.box(0.04, 0.5, 0.04, x - 0.13, 0, 0, iron, { cast: false });
      k.add(new THREE.TorusGeometry(0.13, 0.025, 4, 6, Math.PI), x, 0.5, 0, iron, { cast: false });
      k.box(0.04, 0.5, 0.04, x + 0.13, 0, 0, iron, { cast: false });
    }
    k.pop();
  }
}

/** A clump of agapanthus: strap leaves falling every way. */
export function agapanthus(k: Kit, x: number, z: number, size: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2;
    const reach = (0.35 + r() * 0.3) * size;
    const m = toon([C.green4, C.green5, C.green3][i % 3]);
    const mid: [number, number, number] = [x + Math.cos(a) * reach * 0.5, 0.42 * size, z + Math.sin(a) * reach * 0.5];
    limb(k, [x, 0, z], mid, 0.05, 0.05, m, 3);
    limb(k, mid, [x + Math.cos(a) * reach, 0.2 * size, z + Math.sin(a) * reach], 0.05, 0.015, m, 3);
  }
}

/** Winter pansies, blue and white, scattered along a bed. */
export function pansies(k: Kit, x: number, z: number, w: number, d: number, seed: number) {
  const r = rng(seed);
  k.decal(w, d, x, 0.03, z, toon(C.green1));
  for (let i = 0; i < w * d * 26; i++) {
    const c = r();
    k.box(
      0.11,
      0.06,
      0.11,
      x + (r() - 0.5) * w,
      0.08 + r() * 0.08,
      z + (r() - 0.5) * d,
      toon(c < 0.45 ? C.blue3 : c < 0.75 ? C.blue5 : c < 0.9 ? C.grey6 : C.dusk0),
      { cast: false },
    );
  }
}

/** An oval lawn with a stone kerb and its fence, radii `rx` and `rz`. */
export function lawn(k: Kit, rx: number, rz: number, tall = 1) {
  const N = 26;
  const oval = (f: number, y: number, mat: THREE.Material) => {
    const g = new THREE.CircleGeometry(1, 30);
    g.scale(rx * f, rz * f, 1);
    g.rotateX(-Math.PI / 2);
    k.add(g, 0, y, 0, mat, { cast: false, worldUV: [4, 4] });
  };
  oval(1, 0.02, toon(C.grey3));
  oval(0.965, 0.035, toon(WHITE, { map: T.lawnTexture() }));
  const ring: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    ring.push([Math.cos(a) * rx * 0.96, Math.sin(a) * rz * 0.94]);
  }
  hoopFence(k, ring, tall);
  k.collide(0, 0, rx * 1.5, rz * 1.95);
  k.collide(0, 0, rx * 1.95, rz * 1.1);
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
  k.add(new THREE.LatheGeometry(profile, 12), tx, 9.66, -1.3, tile, { worldUV: [1, 1] });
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
  for (const dx of [-1.45, 1.45]) {
    k.cyl(0.05, 0.17, 0.5, nx + dx, 7.45, -0.1, trim, 6);
    k.sphere(0.1, nx + dx, 8.0, -0.1, trim);
  }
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
  // it agrees with the clock on the corner: five to five; twenty past seven by lamplight
  const hands: [number, number][] = night
    ? [
        [0.31, -0.18],
        [-0.15, -0.18],
      ]
    : [
        [-0.18, 0.31],
        [0.13, -0.2],
      ];
  for (const [i, [x, y]] of hands.entries())
    limb(k, [ex, 4.9, 0.19], [ex + x, 4.9 + y, 0.19], i ? 0.045 : 0.032, i ? 0.03 : 0.02, dark, 4);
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

type V3 = [number, number, number];

/**
 * A stem through `points`, `r0` thick at the root and `r1` at the tip, corded:
 * `lobes` ridges run along it and wind a little as they go.
 */
function stem(k: Kit, points: V3[], r0: number, r1: number, mat: THREE.Material, lobes = 5, ridge = 0.14, deep = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const length = curve.getLength();
  const n = Math.max(4, Math.round(length * 1.7));
  const seg = lobes * 3;
  const { normals, binormals } = curve.computeFrenetFrames(n, false);
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const c = curve.getPointAt(t);
    const thick = r0 + (r1 - r0) * Math.sqrt(t);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const d = thick * (1 + ridge * Math.cos(a * lobes + t * length * 0.55));
      const q = c
        .clone()
        .addScaledVector(normals[i], Math.cos(a) * d)
        .addScaledVector(binormals[i], Math.sin(a) * d);
      pos.push(q.x, q.y, q.z * deep);
      // (the tree is set out larger than this frame: the bark keeps its sixteen texels to the unit)
      uv.push((j / seg) * Math.max(1, Math.round(r0 * 3)) * 2, (t * length) / 0.85);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j;
      const b = a + seg + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  k.add(g, 0, 0, 0, mat);
}

/** The rubber tree is modelled in its own frame and set out `TREE_SCALE` larger. */
export const TREE_SCALE = 2.5;
/** The ring the trunk stands in, in that frame: [half width, half depth]. */
const RING = [3.0, 2.7] as const;
/** Half the spread of the crown, in the units of the square's plan. */
export const SPREAD = [30, 25] as const;

/**
 * The great rubber tree: a curtain of grown-together roots
 * inside a railed stone ring, heavy boughs that snake out nearly level and fork,
 * the longest of them on posts, and a dome of leaves that
 * one walks beneath. The roof of it hangs above the walking camera; only on the
 * far side does it come down to head height, as the real one does all round.
 * The leaves and boughs go into `roof`, which the set raises when the camera itself has come
 * in among them.
 */
export function gomero(k: Kit, roof: Kit) {
  k.push(0, 0, 0, 0, TREE_SCALE);
  roof.push(0, 0, 0, 0, TREE_SCALE);
  trunk(k, roof);
  roof.pop();
  k.pop();
  crown(roof);
}

function crown(k: Kit) {
  const r = rng(1878);
  const greens = ([0, 1, 2, 3] as const).map((n) => toon(WHITE, { map: T.leavesTexture(n) }));
  const [RX, RZ] = SPREAD;
  const leaf = (x: number, y: number, z: number, size: number, light: number) => {
    const g = new THREE.IcosahedronGeometry(size, 1);
    g.scale(1.25, 0.55, 1);
    k.add(g, x, y, z, greens[light > 0.66 ? 3 : light > 0.38 ? 2 : light > 0.14 ? 1 : 0], {
      worldUV: [2, 2],
      rot: [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6],
      cast: false,
    });
  };
  /** How low the leaves hang at (x, z): high toward the camera and the café, low at the back. */
  const hem = (x: number, z: number) => {
    const out = Math.min(1, Math.hypot(x / RX, z / RZ));
    const near = Math.min(1, Math.max(0, (z + 9) / 14));
    const east = Math.max(0, x / RX);
    const far = 12.6 - out * out * (3.4 - east * 2.4);
    return far + (15.4 - far) * near;
  };
  /** The top of the dome there. */
  const dome = (x: number, z: number) => {
    const out = Math.min(1, Math.hypot(x / RX, z / RZ));
    return 10 + 25 * Math.sqrt(1 - out * out * 0.97) + 1.6 * Math.sin(x * 0.33) * Math.cos(z * 0.29);
  };
  // the outside, from the hem over the top
  const N = 1050;
  for (let i = 0; i < N; i++) {
    // even over the disc, thicker toward the rim where the dome is steep
    const out = Math.pow((i + 0.5) / N, 0.42);
    const a = i * 2.399963;
    const x = Math.cos(a) * out * RX;
    const z = Math.sin(a) * out * RZ;
    if (z > RZ * 0.9 && out > 0.97) continue;
    if (x < -14 && z < -10) continue;
    const top = dome(x, z);
    const up = r();
    leaf(x, top - r() * 1.6, z, 1.25 + r() * 1.05, 0.2 + up * 0.5 + (x > 0 ? 0.1 : -0.04) + (1 - out) * 0.3);
  }
  // the skirt, tier under tier round the rim
  for (let i = 0; i < 330; i++) {
    const a = (i / 330) * Math.PI * 2 * 7;
    const f = 0.9 + r() * 0.12;
    const x = Math.cos(a) * RX * f;
    const z = Math.sin(a) * RZ * f;
    if (x < -14 && z < -10) continue;
    const low = hem(x, z);
    const y = low + r() * Math.max(1, dome(x, z) - low);
    leaf(x, y, z, 1.1 + r() * 0.9, 0.1 + r() * 0.55 + (y - low) * 0.02);
  }
  // the ceiling seen from under it: dark, with the light coming through between
  for (let i = 0; i < 420; i++) {
    const out = Math.sqrt((i + 0.5) / 420) * 0.95;
    const a = i * 2.399963 + 1;
    const x = Math.cos(a) * out * RX;
    const z = Math.sin(a) * out * RZ;
    if (x < -14 && z < -10) continue;
    leaf(x, hem(x, z) + r() * 2.4, z, 1.0 + r() * 1.1, r() < 0.2 ? 0.5 : r() * 0.34);
  }
}

/** Trunk, roots, ring and boughs, in the tree's own small frame. */
function trunk(k: Kit, over: Kit) {
  const bark = toon(WHITE, { map: T.barkTexture(0) });
  const warm = toon(WHITE, { map: T.barkTexture(1) });
  const r = rng(1794);
  const [RX, RZ] = RING;

  // the ring: a stone kerb to sit on, packed earth, the railing
  const oval = (f: number, y: number, h: number, mat: THREE.Material) => {
    const g = new THREE.CylinderGeometry(1, 1, h, 26);
    g.scale(RX * f, 1, RZ * f);
    k.add(g, 0, y + h / 2, 0, mat);
  };
  oval(1, 0, 0.42, toon(C.grey3));
  oval(1.04, 0.4, 0.1, toon(C.grey4));
  oval(0.9, 0.5, 0.02, toon(C.wood1));
  // packed earth, last year's leaves, a little ivy
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2;
    const f = Math.sqrt(r()) * 0.86;
    k.decal(
      0.13,
      0.08,
      Math.cos(a) * RX * f,
      0.53 + i * 0.0001,
      Math.sin(a) * RZ * f,
      toon([C.wood3, C.wood5, C.wood4, C.wood2, C.green2][i % 5]!),
      {
        rot: [0, 0, r() * 3],
      },
    );
  }
  const iron = toon(C.ink4);
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * RX * 0.94, Math.sin(a) * RZ * 0.94];
    // open to the camera, or the bars would cover the roots
    if (z > RZ * 0.5) continue;
    k.box(0.05, 1.0, 0.05, x, 0.5, z, iron, { cast: false });
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const b = ((i + 1) / 26) * Math.PI * 2;
    if (Math.sin(a) > 0.5 || Math.sin(b) > 0.5) continue;
    limb(
      k,
      [Math.cos(a) * RX * 0.94, 1.45, Math.sin(a) * RZ * 0.94],
      [Math.cos(b) * RX * 0.94, 1.45, Math.sin(b) * RZ * 0.94],
      0.035,
      0.035,
      iron,
      4,
    );
  }
  k.collide(0, 0, RX * 2.05, RZ * 1.5);
  k.collide(0, 0, RX * 1.4, RZ * 2.05);

  // the trunk, as wide as it is high under the first fork, and the curtain of roots
  // braided down over it, each running out as a buttress to the kerb
  stem(
    k,
    [
      [0, 0.4, 0],
      [0.05, 1.8, 0],
      [-0.05, 3.1, -0.05],
      [0.1, 4.2, -0.3],
      [0.0, 5.4, -0.9],
      [0.3, 7.2, -1.6],
      [0.1, 9.4, -2.0],
    ],
    1.95,
    0.42,
    warm,
    9,
    0.13,
    0.74,
  );
  for (let i = 0; i < 19; i++) {
    const a = (i / 19) * Math.PI * 2 + (r() - 0.5) * 0.2;
    const reach = 2.0 + r() * 0.6;
    const twist = (i % 2 ? 1 : -1) * (0.16 + r() * 0.3);
    const on = (turn: number, d: number, y: number): V3 => [Math.cos(a + turn) * d, y, Math.sin(a + turn) * d * 0.7];
    stem(
      k,
      [
        on(0, reach, 0.48),
        on(0.05, reach * 0.8, 0.78),
        on(twist * 0.4, 1.62, 1.6),
        on(twist, 1.34, 2.7),
        on(twist * 1.5, 1.05, 3.7),
      ],
      0.17,
      0.2 + r() * 0.1,
      i % 3 === 1 ? bark : warm,
      3,
      0.16,
    );
  }
  // the boughs: [points, thickness at the trunk and at the tip]; a fork starts on its parent
  const boughs: [V3[], number, number][] = [
    // the long low one on the left, that dips, climbs and dips again
    [
      [
        [-0.5, 2.7, 0.2],
        [-1.7, 3.6, 0.9],
        [-3.1, 3.4, 1.5],
        [-4.4, 4.2, 1.0],
        [-5.5, 4.0, 1.5],
        [-6.7, 4.5, 1.1],
      ],
      0.68,
      0.2,
    ],
    [
      [
        [-3.0, 3.4, 1.4],
        [-3.9, 4.4, 0.5],
        [-5.0, 4.8, -0.9],
        [-6.2, 5.5, -1.3],
      ],
      0.36,
      0.13,
    ],
    // its fellow on the right, thinner, kinked upward
    [
      [
        [0.6, 2.5, 0.2],
        [1.8, 3.0, 1.1],
        [3.2, 3.9, 1.0],
        [4.5, 3.6, 1.6],
        [6.3, 4.4, 1.0],
      ],
      0.56,
      0.18,
    ],
    [
      [
        [3.1, 3.85, 1.0],
        [3.8, 4.8, -0.2],
        [5.0, 5.0, -1.4],
      ],
      0.32,
      0.13,
    ],
    // two that lean back over the convent garden
    [
      [
        [-0.5, 3.1, -0.3],
        [-1.5, 4.5, -0.9],
        [-3.1, 4.6, -2.0],
        [-3.9, 5.8, -2.9],
        [-5.4, 6.0, -3.6],
      ],
      0.6,
      0.18,
    ],
    [
      [
        [-3.0, 4.6, -2.0],
        [-2.4, 5.8, -2.9],
        [-2.9, 6.9, -3.8],
      ],
      0.3,
      0.12,
    ],
    [
      [
        [0.5, 3.2, -0.3],
        [1.0, 4.7, -1.2],
        [2.8, 5.0, -1.9],
        [3.5, 6.3, -2.9],
        [5.2, 6.6, -3.6],
      ],
      0.58,
      0.18,
    ],
    // the leader, that lost its way
    [
      [
        [0.1, 3.8, -0.2],
        [0.5, 5.0, -0.8],
        [-0.5, 6.1, -1.7],
        [0.2, 7.4, -3.0],
      ],
      0.55,
      0.2,
    ],
    // out to the edges of the crown, thin as an arm
    [
      [
        [-6.5, 4.5, 1.1],
        [-8.4, 4.2, 0.6],
        [-10.6, 4.9, -0.4],
      ],
      0.22,
      0.08,
    ],
    [
      [
        [6.1, 4.4, 1.0],
        [8.0, 4.1, 0.2],
        [10.4, 4.7, -0.8],
      ],
      0.2,
      0.08,
    ],
    [
      [
        [-5.2, 6.0, -3.6],
        [-6.4, 5.4, -5.6],
        [-6.0, 5.6, -8.4],
      ],
      0.2,
      0.08,
    ],
    [
      [
        [5.0, 6.6, -3.6],
        [6.0, 5.7, -6.0],
        [7.6, 5.4, -7.8],
      ],
      0.2,
      0.08,
    ],
    [
      [
        [-0.4, 6.0, -1.6],
        [0.9, 6.9, -2.4],
        [1.8, 7.8, -3.4],
      ],
      0.28,
      0.12,
    ],
  ];
  for (const [i, [points, r0, r1]] of boughs.entries()) stem(over, points, r0, r1, i % 3 === 1 ? warm : bark, 4, 0.12);
  // hanging roots that never reached the ground
  for (const [x, y, z, len] of [
    [-2.6, 3.3, 1.3, 1.3],
    [-3.6, 3.7, 1.4, 0.9],
    [2.5, 3.2, 1.2, 1.1],
    [-2.3, 4.2, -1.4, 1.2],
  ])
    limb(over, [x, y, z], [x + 0.1, y - len, z + 0.05], 0.05, 0.02, warm, 4);
  // timber posts under the two longest
  for (const [x, y, z] of [
    [-4.4, 3.85, 1.0],
    [3.3, 3.55, 1.1],
  ]) {
    k.cyl(0.09, 0.11, y, x, 0, z, toon(C.wood2), 8);
    k.box(0.6, 0.12, 0.24, x, y - 0.1, z, toon(C.wood3));
    k.collide(x, z, 0.3, 0.3);
  }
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
/** Where the hem of a stall's canvas hangs from, in the stall's frame. */
export const STALL_HEM = [0, 2.42, -0.17] as const;
/** The hem itself, hanging from its origin: loose, so that the wind can have it. */
export function stallHem(k: Kit, hue: string) {
  for (let i = 0; i < 9; i++)
    k.box(0.3, 0.22, 0.05, -1.32 + i * 0.33, -0.2, 0, toon(i % 2 ? hue : C.grey6), { cast: false });
}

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

/** The red telephone box, British by pattern, as one stood here in 2006. */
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
  // the sign under the cornice said TELECOM in 2006; only this much can be read at this width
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

/** The café's three awnings: middle and width. Their hems hang from CAFE_HEM. */
export const CAFE_AWNINGS: [number, number][] = [
  [-7.8, 6.6],
  [-0.6, 5.4],
  [6.6, 6.6],
];
export const CAFE_HEM = [4.55, 2.26] as const;
/** The hem of an awning `w` wide, hanging from its origin. */
export function cafeHem(k: Kit, w: number) {
  const n = Math.round(w / 0.42);
  for (let i = 0; i < n; i++)
    k.box(w / n, 0.42, 0.06, -w / 2 + (w * (i + 0.5)) / n, -0.4, 0, toon(i % 2 ? C.green5 : C.grey6), { cast: false });
}

/**
 * The café on the corner of Quintana: grey-green, two storeys of it, tall timber
 * windows, striped awnings. 24u wide, the
 * front at z = 0, its west side on the street.
 */
export function cafeCorner(k: Kit, night: boolean) {
  const wall = toon(C.grey1);
  const trim = toon(C.ink4);
  k.box(24, 12.5, 11, 0, 0, -5.5, wall, { cast: false });
  const s = 1.5;
  for (const x of [-8, 4]) k.panel(8 * s, 5.2 * s, x + 2, 2.6 * s, 0.03, painted(T.cafeFront(night), true));
  k.panel(11, 5.2 * s, -12.03, 2.6 * s, -5.5, painted(T.cafeFront(night), true), { rot: [0, -Math.PI / 2, 0] });
  // the upper floor behind its cornices
  k.box(24.8, 0.5, 11.8, 0, 7.8, -5.5, trim, { cast: false });
  for (let x = -10.5; x <= 11; x += 3.5) {
    k.box(1.9, 2.6, 0.1, x, 8.9, 0.02, toon(C.grey3), { cast: false });
    k.box(1.5, 2.2, 0.12, x, 9.1, 0.04, night ? glow(C.brass2, 0.8) : toon(C.ink3), { cast: false });
  }
  k.box(25, 0.7, 12, 0, 12.4, -5.5, trim, { cast: false });
  // awnings, green and white
  for (const [x, w] of CAFE_AWNINGS) {
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) {
      const ax = x - w / 2 + (w * (i + 0.5)) / n;
      k.box(w / n, 0.08, 2.5, ax, 5.0, 1.15, toon(i % 2 ? C.green5 : C.grey6), { rot: [0.42, 0, 0] });
    }
  }
  board(k, "EL GOMERO", C.light, C.ink3, -1, 6.9, 0.4, { scale: 3, tilt: 0.12 });
  k.push(-12, 0, -5, -Math.PI / 2);
  board(k, "CAFÉ", C.light, C.ink3, 0, 6.9, 0.3, { scale: 3, tilt: 0.12 });
  k.pop();
  for (const x of [-4.1, 2.9]) k.sphere(0.3, x, 4.2, 0.5, night ? glow(C.skin1, 1.6) : toon(C.grey6), { cast: false });
}

/** The red iron pillar box of the Correo Argentino, British in pattern like the telephone box. */
export function buzon(k: Kit) {
  const red = toon(C.red3);
  k.cyl(0.42, 0.46, 0.2, 0, 0, 0, toon(C.ink3), 12);
  k.cyl(0.36, 0.38, 1.9, 0, 0.2, 0, red, 12);
  k.cyl(0.46, 0.46, 0.14, 0, 2.05, 0, toon(C.red4), 12);
  k.sphere(0.44, 0, 2.18, 0, red, { squash: [1, 0.45, 1] });
  k.box(0.4, 0.09, 0.05, 0, 1.75, 0.35, toon(C.ink1), { cast: false });
  k.box(0.3, 0.34, 0.04, 0, 1.2, 0.37, toon(C.grey6), { cast: false });
  k.collide(0, 0, 0.9, 0.9);
}

/** A painted iron bollard with a ball on it. */
export function bollard(k: Kit, x: number, z: number) {
  const iron = toon(C.ink4);
  k.cyl(0.12, 0.15, 0.8, x, 0, z, iron, 7);
  k.cyl(0.16, 0.16, 0.08, x, 0.6, z, toon(C.ink5), 7);
  k.sphere(0.13, x, 0.9, z, iron);
}

/** A planter box of flowering shrubs, along local X. */
export function planter(k: Kit, w: number, seed: number) {
  const r = rng(seed);
  k.box(w, 0.5, 0.5, 0, 0.12, 0, toon(C.green5));
  k.box(w + 0.06, 0.07, 0.56, 0, 0.6, 0, toon(C.grey4));
  for (let i = 0; i < w * 9; i++) {
    const s = 0.18 + r() * 0.12;
    k.sphere(
      s,
      (r() - 0.5) * (w - 0.2),
      0.78 + r() * 0.5,
      (r() - 0.5) * 0.4,
      toon([C.green3, C.green4, C.green2][i % 3]),
    );
  }
  for (let i = 0; i < w * 5; i++)
    k.box(
      0.07,
      0.07,
      0.07,
      (r() - 0.5) * (w - 0.2),
      0.95 + r() * 0.45,
      0.12 + r() * 0.14,
      toon(i % 3 ? C.red4 : C.brass3),
      {
        cast: false,
      },
    );
  k.collide(0, 0, w, 0.6);
}

/** A tall date palm with its skirt of dead fronds. */
export function datePalm(k: Kit, h: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    k.cyl(0.34 - t * 0.08, 0.38 - t * 0.08, h / 12, 0, t * h, 0, toon(i % 2 ? C.wood2 : C.wood3), 8);
  }
  k.sphere(0.55, 0, h, 0, toon(C.wood4), { squash: [1, 1.1, 1] });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + r() * 0.25;
    const low = i % 3 === 0;
    const reach = low ? 1.7 : 2.5 + r() * 0.5;
    const rise = low ? 0.1 : 0.9 + r() * 0.7;
    const mid: [number, number, number] = [Math.cos(a) * reach * 0.55, h + rise, Math.sin(a) * reach * 0.55];
    const tip: [number, number, number] = [Math.cos(a) * reach, h + rise - 1.3, Math.sin(a) * reach];
    const m = toon(low ? C.green1 : [C.green2, C.green3, C.green4][i % 3]);
    limb(k, [0, h + 0.2, 0], mid, 0.1, 0.26, m, 4);
    limb(k, mid, tip, 0.26, 0.03, m, 4);
  }
}

/** A dense dark evergreen, as stands between the gate and the church. */
export function evergreen(k: Kit, h: number, seed: number) {
  const r = rng(seed);
  k.cyl(0.24, 0.34, h * 0.4, 0, 0, 0, toon(C.wood2), 7);
  const greens = ([0, 1, 2] as const).map((n) => toon(WHITE, { map: T.leavesTexture(n) }));
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2;
    const t = r();
    const d = Math.sqrt(1 - (t * 2 - 1) ** 2) * (0.75 + r() * 0.25);
    const g = new THREE.IcosahedronGeometry(0.36 + r() * 0.28, 1);
    g.scale(1.1, 0.7, 1);
    k.add(
      g,
      Math.cos(a) * d * h * 0.34,
      h * (0.3 + t * 0.68),
      Math.sin(a) * d * h * 0.26,
      greens[t > 0.78 ? 2 : t > 0.3 ? 1 : 0],
      { worldUV: [2, 2] },
    );
  }
}

// ---------------------------------------------------------------------------
// Traffic
// ---------------------------------------------------------------------------

function wheel(k: Kit, x: number, z: number, r: number) {
  k.cyl(r, r, 0.42, x, r - 0.21, z, toon(C.ink2), 12, { rot: [Math.PI / 2, 0, 0] });
  k.cyl(r * 0.5, r * 0.5, 0.46, x, r - 0.23, z, toon(C.grey4), 8, { rot: [Math.PI / 2, 0, 0] });
}

/** A saloon of about 2000, 7.3u long. Nose toward -X. A cab is black, yellow from the windows up. */
export function car(k: Kit, night: boolean, paint: string, cab = false) {
  const body = toon(paint);
  const roof = cab ? toon(C.brass3, { emissive: night ? C.brass0 : undefined }) : body;
  const pane = toon(C.blue1);
  k.taper(7.3, 0.95, 3.05, [7.05, 2.85], 0, 0.42, 0, body);
  k.box(7.34, 0.16, 3.1, 0, 0.78, 0, toon(C.ink3));
  k.taper(2.2, 0.16, 2.7, [1.8, 2.5, 0.12], -2.45, 1.36, 0, body);
  k.taper(4.5, 0.86, 2.7, [3.0, 2.3, 0.18], 0.45, 1.36, 0, pane);
  // pillars and roof
  for (const s of [-1, 1])
    for (const x of [-0.6, 0.75, 1.95]) k.box(0.14, 0.9, 0.1, x, 1.34, s * 1.25, roof, { rot: [s * -0.2, 0, 0] });
  k.taper(3.2, 0.18, 2.4, [2.9, 2.1], 0.62, 2.2, 0, roof);
  if (cab) {
    k.box(0.9, 0.34, 0.5, 0.2, 2.38, 0, night ? glow(C.brass3, 1.5) : toon(C.grey6));
    // the sign is a box: its faces must not cut through one another
    for (const [turn, out] of [
      [0, 0.86],
      [-Math.PI / 2, 0.86],
      [Math.PI / 2, 0.86],
    ]) {
      k.push(0.2, 0, 0, turn);
      board(k, "TAXI", C.ink1, C.brass3, 0, 2.95, out!, { scale: 1.4, tilt: 0 });
      k.pop();
    }
    k.box(1.0, 0.4, 0.03, 0.5, 0.85, 1.55, toon(C.brass3), { cast: false });
  }
  for (const x of [-2.35, 2.3]) for (const z of [-1.4, 1.4]) wheel(k, x, z, 0.56);
  const lamp = night ? glow(C.light, 2.0) : toon(C.grey6);
  for (const z of [-1.1, 1.1]) {
    k.box(0.08, 0.26, 0.55, -3.62, 0.95, z, lamp, { cast: false });
    k.box(0.08, 0.26, 0.5, 3.62, 1.0, z, night ? glow(C.red5, 1.5) : toon(C.red4), { cast: false });
  }
  for (const x of [-3.68, 3.68]) k.box(0.2, 0.26, 3.0, x, 0.5, 0, toon(C.grey3));
}

export const taxi = (k: Kit, night: boolean) => car(k, night, C.ink2, true);

/**
 * The number 60 colectivo at true size, 19u long and 5.2 high: yellow, a black
 * and a red line under the windows, black and white number board over the
 * windscreen, a painted flash on the front. Nose toward -X, doors on -Z.
 */
export function colectivo(k: Kit, night: boolean) {
  const yellow = toon(C.brass3);
  const black = toon(C.ink3);
  const L = 19;
  const pane = night ? glow(C.brass2, 1.0) : toon(C.blue1);
  k.box(L, 1.0, 4.2, 0, 0.55, 0, black);
  k.box(L, 1.0, 4.3, 0, 1.5, 0, yellow);
  k.box(L - 0.1, 1.6, 4.1, 0, 2.5, 0, pane);
  for (let x = -L / 2 + 0.1; x <= L / 2; x += 1.86) k.box(0.26, 1.6, 4.26, x, 2.5, 0, yellow);
  for (const z of [-2.17, 2.17]) {
    k.box(L, 0.22, 0.04, 0, 2.2, z, toon(C.ink2), { cast: false });
    k.box(L, 0.18, 0.04, 0, 1.92, z, toon(C.red4), { cast: false });
    k.box(L, 0.12, 0.04, 0, 0.75, z, toon(C.grey3), { cast: false });
    // the slogan's flourish, as far as it can be read
    k.box(3.4, 0.5, 0.04, 3, 1.4, z, toon(C.red3), { cast: false });
  }
  k.taper(L, 0.7, 4.3, [L - 0.7, 3.7], 0, 4.1, 0, yellow);
  k.box(L - 3, 0.16, 2.6, 0, 4.8, 0, toon(C.grey5));
  for (const x of [-5, 0, 5]) k.box(1.6, 0.2, 1.4, x, 4.95, 0, toon(C.grey3));
  // the front: one wide windscreen, the flash, bumper, lamps, and the board
  k.box(0.08, 1.75, 3.8, -L / 2 - 0.02, 2.4, 0, toon(C.blue1), { cast: false });
  k.box(0.1, 1.75, 0.12, -L / 2 - 0.04, 2.4, 0, black, { cast: false });
  k.box(0.08, 0.7, 1.5, -L / 2 - 0.03, 1.55, 1.0, toon(C.red4), { cast: false });
  k.box(0.3, 0.5, 4.3, -L / 2 - 0.1, 0.55, 0, toon(C.grey2));
  k.box(0.3, 0.5, 4.3, L / 2 + 0.1, 0.55, 0, toon(C.grey2));
  k.box(0.08, 1.5, 3.4, L / 2 + 0.02, 2.5, 0, toon(C.blue1), { cast: false });
  for (const z of [-1.55, 1.55]) {
    k.box(0.1, 0.4, 0.8, -L / 2 - 0.05, 1.15, z, night ? glow(C.light, 2.0) : toon(C.grey6), { cast: false });
    k.box(0.1, 0.4, 0.6, L / 2 + 0.05, 1.15, z, night ? glow(C.red5, 1.5) : toon(C.red4), { cast: false });
  }
  for (const [x, turn] of [
    [-L / 2, -Math.PI / 2],
    [L / 2, Math.PI / 2],
  ]) {
    k.push(x!, 0, 0, turn);
    board(k, "60", C.ink1, C.grey6, 0, 4.9, 0.25, { scale: 2.6, tilt: 0.1 });
    k.pop();
  }
  for (const [turn, z] of [
    [0, 2.2],
    [Math.PI, -2.2],
  ]) {
    k.push(0, 0, 0, turn);
    board(k, "60 CONSTITUCIÓN", C.ink1, C.grey6, -4, 4.3, Math.abs(z!), { scale: 1.6, tilt: 0.1 });
    k.pop();
  }
  // doors, on the pavement side
  for (const x of [-7.6, 2.4]) k.box(2.0, 3.3, 0.05, x, 0.7, -2.18, toon(C.ink4), { cast: false });
  for (const x of [-6.0, 5.4]) for (const z of [-1.9, 1.9]) wheel(k, x, z, 0.92);
}

// ---------------------------------------------------------------------------
// Houses at their full height
// ---------------------------------------------------------------------------

/**
 * A block of town: a box with a painted front on each face that can be seen.
 * `x` and `z` are its corners; `lean` is the wall's ink for roof and blind sides.
 */
export function block(
  k: Kit,
  x: [number, number],
  z: [number, number],
  o: Omit<T.Front, "w" | "bays"> & { bay: number; faces: ("south" | "east" | "west")[]; mansard?: boolean },
) {
  const w = x[1] - x[0];
  const d = z[1] - z[0];
  const cx = (x[0] + x[1]) / 2;
  const cz = (z[0] + z[1]) / 2;
  k.box(w, o.h, d, cx, 0, cz, toon(o.inks[2]), { cast: false });
  for (const face of o.faces) {
    const len = face === "south" ? w : d;
    const map = T.front({
      ...o,
      w: len,
      bays: Math.max(2, Math.round(len / o.bay)),
      door: undefined,
      fit: { pane: 1.8, door: [3.6, 5] },
    });
    const mat = painted(map, o.night);
    if (face === "south") k.panel(len, o.h, cx, o.h / 2, z[1] + 0.03, mat);
    else {
      const s = face === "east" ? 1 : -1;
      k.panel(len, o.h, s > 0 ? x[1] + 0.03 : x[0] - 0.03, o.h / 2, cz, mat, { rot: [0, (s * Math.PI) / 2, 0] });
    }
  }
  k.box(w + 0.9, 0.5, d + 0.9, cx, o.h, cz, toon(o.inks[1]), { cast: false });
  if (o.mansard) {
    const slate = toon(C.ink5);
    k.add(
      new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 1.12, 1, 4, 1)
        .rotateY(Math.PI / 4)
        .scale(w * 0.9, 4.6, d * 0.9),
      cx,
      o.h + 2.7,
      cz,
      slate,
      { cast: false },
    );
    for (let i = 0; i < Math.floor(w / o.bay); i++) {
      const dx = x[0] + (w * (i + 0.5)) / Math.floor(w / o.bay);
      k.box(1.7, 2.2, 1.6, dx, o.h + 0.9, z[1] - d * 0.06, toon(o.inks[1]), { cast: false });
      k.panel(1.0, 1.4, dx, o.h + 2.0, z[1] - d * 0.06 + 0.83, o.night ? glow(C.brass2, 0.9) : toon(C.blue1));
    }
  } else {
    // lift house, tank, aerial
    k.box(3, 2.4, 3, cx - w * 0.2, o.h + 0.5, cz, toon(o.inks[2]), { cast: false });
    k.cyl(1, 1, 1.6, cx + w * 0.2, o.h + 0.9, cz, toon(C.grey2), 8, { cast: false });
  }
}

/** What closes a long street: a pale block across the end of it, half lost in the haze. */
export function vista(k: Kit, x: number, z: number, w: number, h: number, night: boolean, seed: number) {
  const inks: [string, string, string] = night ? [C.blue0, C.ink5, C.ink4] : [C.blue5, C.grey6, C.blue4];
  const map = T.front({ w, h, ground: 5, storey: 4.6, bays: Math.round(w / 3), inks, u: 4, night, seed, long: true });
  k.panel(w, h, x, h / 2, z, new THREE.MeshBasicMaterial({ map }));
}

/** A park lamp of the square: a fluted green-black post and a pair of lanterns, 10.4u high. */
export function farola(k: Kit, lit: boolean) {
  const iron = toon(C.ink4);
  k.cyl(0.36, 0.55, 0.9, 0, 0, 0, iron, 8);
  k.cyl(0.24, 0.3, 1.1, 0, 0.9, 0, toon(C.ink5), 8);
  k.cyl(0.11, 0.19, 6.4, 0, 2.0, 0, iron, 7);
  k.box(2.1, 0.12, 0.12, 0, 7.9, 0, iron);
  k.sphere(0.2, 0, 8.5, 0, toon(C.ink5));
  for (const s of [-1, 1]) {
    k.add(new THREE.TorusGeometry(0.42, 0.05, 4, 8, Math.PI), s * 0.55, 7.5, 0, iron, { cast: false });
    k.box(0.1, 0.35, 0.1, s * 0.95, 8.0, 0, iron);
    k.cyl(0.42, 0.26, 0.9, s * 0.95, 8.35, 0, lit ? glow(C.skin1, 2.1) : toon(C.blue4), 6, { cast: false });
    k.cyl(0.06, 0.52, 0.42, s * 0.95, 9.25, 0, iron, 6);
    k.sphere(0.09, s * 0.95, 9.75, 0, iron);
  }
  k.collide(0, 0, 0.9, 0.9);
}

/** A street-name plate on its post, white on black as the city's are. */
export function streetSign(k: Kit, name: string) {
  k.cyl(0.09, 0.09, 5.4, 0, 0, 0, toon(C.grey4), 7);
  board(k, name, C.grey6, C.ink2, 0, 5.4, 0.12, { scale: 2.6, tilt: 0.1, edge: C.grey5 });
  k.collide(0, 0, 0.4, 0.4);
}

/** A clay pot with a clipped shrub. */
export function shrub(k: Kit, s = 1) {
  k.cyl(0.5 * s, 0.36 * s, 0.8 * s, 0, 0, 0, toon(C.red3), 9);
  k.sphere(0.75 * s, 0, 1.45 * s, 0, toon(WHITE, { map: T.leavesTexture(2) }), { worldUV: [2, 2] });
}
