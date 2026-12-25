/**
 * Primitive-built furniture of the square: the rock fountain and its channel,
 * lanterns, the gate, trees, pigeons and the tin elephant.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";

const laidInks = new Map<string, THREE.MeshToonMaterial>();

/**
 * Paint lying flat on other paint. Seen from across the square a hair's breadth
 * is less than the depth buffer can tell apart, so each layer is pulled a step
 * nearer: 1 lies on the paving, 2 on that, and so on.
 */
export function laid(color: string, layer: number) {
  const key = `${color}|${layer}`;
  let m = laidInks.get(key);
  if (!m) {
    m = toon(color).clone();
    m.polygonOffset = true;
    m.polygonOffsetFactor = -layer;
    m.polygonOffsetUnits = -8 * layer;
    laidInks.set(key, m);
  }
  return m;
}

/** An irregular flake of limestone, lying flat with its thickness upward. */
function flake(r: () => number, rx: number, rz: number, thick: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 7; i++) {
    const a = ((i + (r() - 0.5) * 0.5) / 7) * Math.PI * 2;
    const f = 0.72 + r() * 0.4;
    const x = Math.cos(a) * rx * f;
    const y = Math.sin(a) * rz * f;
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

/** Last year's leaves, blown into a corner and left there. */
export function leaves(k: Kit, x: number, z: number, w: number, d: number, count: number, seed: number, y = 0.03) {
  const r = rng(seed);
  const tones = [C.wood3, C.wood4, C.wood5, C.brass0, C.wood4];
  for (let i = 0; i < count; i++)
    k.decal(
      0.1 + r() * 0.08,
      0.07 + r() * 0.05,
      x + (r() - 0.5) * w,
      y + r() * 0.02,
      z + (r() - 0.5) * d,
      toon(tones[Math.floor(r() * tones.length)]!),
      { rot: [0, 0, r() * 3] },
    );
}

/** A skin of old ice: grey-blue, white where it has cracked, rime round the rim. */
export function ice(k: Kit, x: number, z: number, w: number, d: number, y = 0.03) {
  k.decal(w + 0.1, d * 0.72, x, y, z, toon(C.grey4));
  k.decal(w * 0.7, d + 0.1, x, y + 0.001, z, toon(C.grey4));
  k.decal(w, d * 0.6, x, y + 0.003, z, toon(C.blue2));
  k.decal(w * 0.6, d, x, y + 0.004, z, toon(C.blue2));
  k.decal(w * 0.5, 0.06, x - w * 0.12, y + 0.007, z - d * 0.12, toon(C.blue4), { rot: [0, 0, 0.4] });
  k.decal(w * 0.3, 0.06, x + w * 0.16, y + 0.007, z + d * 0.18, toon(C.blue4), { rot: [0, 0, -0.5] });
}

/** A sheet of stone bent to a curve in the xy plane, `d` deep, narrowed at the back. */
function curl(points: readonly (readonly [number, number])[], d: number, thick: number) {
  const path = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const at = path.getPoints(16);
  const shape = new THREE.Shape();
  const upper = at.map((p, i) => {
    const q = at[Math.min(i + 1, at.length - 1)]!.clone()
      .sub(at[Math.max(i - 1, 0)]!)
      .normalize();
    return new THREE.Vector2(p.x - q.y * thick, p.y + q.x * thick);
  });
  at.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  for (const p of upper.reverse()) shape.lineTo(p.x, p.y);
  return new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}

/**
 * "A föld köldöke", the millennium fountain of 2001 (Pál Zoltán): the paving
 * itself curls up. Two sheets of smooth pale stone, like paper lifted at the
 * edges, lie end to end on a field of broken flags; the spring rises in the slit
 * between them and leaves by the channel to the south (-x here). Knee high.
 * Both visits fall in February, when it is drained: leaves in the slit, ice.
 * Without `field` the broken flags round it are left to the caller.
 */
export function rockFountain(k: Kit, crust: THREE.Material, field = true) {
  const r = rng(2001);
  const pale = toon(C.grey6);
  const cream = toon(C.grey5);
  const shade = toon(C.grey3);
  if (field) k.decal(6, 3.4, 0, 0.034, 0, crust);
  // the slit, its bed in shadow, and the mouth of the channel
  k.box(0.34, 0.05, 1.5, -0.1, 0.01, 0.1, toon(C.ink4), { rot: [0, 0.3, 0], cast: false });
  // the north sheet: up out of the ground, over, and down again in a second wave
  k.add(
    curl(
      [
        [0.05, 0.08],
        [0.2, 0.62],
        [0.62, 0.82],
        [1.05, 0.36],
        [1.5, 0.22],
        [1.95, 0.5],
        [2.25, 0.34],
      ],
      1.25,
      0.13,
    ),
    0.05,
    0,
    -0.1,
    pale,
    { rot: [0, 0.16, 0] },
  );
  // the south one, lower, its lip rolled right over
  k.add(
    curl(
      [
        [-0.15, 0.06],
        [-0.36, 0.52],
        [-0.8, 0.66],
        [-1.2, 0.3],
        [-1.75, 0.12],
        [-2.2, 0.06],
      ],
      1.05,
      0.12,
    ),
    -0.12,
    0,
    0.22,
    cream,
    { rot: [0, 0.3, 0] },
  );
  // slabs broken off at the north end, stood on edge
  for (const [x, z, h, turn, lean] of [
    [2.3, -0.5, 0.75, 0.5, 0.3],
    [2.55, -0.1, 0.6, 0.9, -0.2],
    [2.35, 0.42, 0.48, 0.2, 0.35],
    [2.75, 0.3, 0.34, 1.3, 0.2],
  ] as const)
    k.box(0.5, h, 0.16, x, 0, z, r() < 0.5 ? cream : toon(C.grey4), { rot: [lean, turn, 0] });
  // the outer flags have thickness where the field ends
  for (const [x, z, s] of [
    [-2.3, 0.9, 0.55],
    [-1.5, 1.25, 0.6],
    [-0.5, 1.4, 0.5],
    [-2.5, 0.1, 0.5],
  ] as const) {
    k.add(flake(r, s, s * 0.6, 0.09), x, 0.02, z, shade, { rot: [0, r() * 3, 0] });
    k.add(flake(r, s * 0.8, s * 0.5, 0.07), x + 0.06, 0.1, z - 0.05, cream, { rot: [0, r() * 3, 0] });
  }
  leaves(k, -0.1, 0.5, 0.4, 1.0, 22, 71, 0.07);
  leaves(k, 1.15, 0.75, 1.3, 0.4, 16, 72, 0.05);
  ice(k, -0.75, 0.95, 0.62, 0.3, 0.05);
  k.collide(0.35, 0.05, 4.6, 1.5);
}

/**
 * The channel from the spring to the basin, from one point to another: a
 * kerb of pale blocks either side of a cut a stride wide, set aslant to the
 * grid of the paving. Drained for the winter.
 */
export function channel(k: Kit, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  k.push((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0));
  k.decal(len, 1.16, 0, 0.026, 0, laid(C.grey5, 1));
  k.decal(len, 0.5, 0, 0.032, 0, laid(C.grey4, 2));
  k.decal(len, 0.36, 0, 0.036, 0, laid(C.grey1, 3));
  // the far wall of the cut in shadow, its near wall catching light, joints in the kerb
  k.decal(len, 0.09, 0, 0.04, -0.14, laid(C.ink3, 4));
  k.decal(len, 0.05, 0, 0.04, 0.17, laid(C.grey6, 4));
  for (let x = -len / 2 + 0.5; x < len / 2; x += 0.92)
    for (const s of [-1, 1]) k.decal(0.05, 0.32, x, 0.034, s * 0.42, laid(C.grey3, 2));
  const r = rng(Math.round(len * 31));
  for (let i = 0; i < len * 2; i++) k.decal(0.3, 0.06, (r() - 0.5) * len, 0.042, 0.02, laid(C.grey2, 5));
  for (const [i, at] of [-0.44, -0.2, 0.06, 0.3, 0.46].entries())
    leaves(k, at * len, 0.03, 1.1, 0.26, 15, 200 + i, 0.046);
  k.pop();
}

/** The square basin at the south end, a step deep, empty but for leaves and a little ice. */
export function basin(k: Kit, w: number, d: number) {
  k.decal(w - 0.3, d - 0.3, 0, 0.044, 0, laid(C.grey2, 1));
  const r = rng(8);
  // its floor is tiled; tide lines and the stain where the last of the water dried
  for (let x = -w / 2 + 0.6; x < w / 2 - 0.2; x += 0.55) k.decal(0.05, d - 0.5, x, 0.047, 0, laid(C.grey1, 2));
  for (let z = -d / 2 + 0.6; z < d / 2 - 0.2; z += 0.55) k.decal(w - 0.5, 0.05, 0, 0.047, z, laid(C.grey1, 2));
  // the shadow of the north and back walls
  k.decal(w - 0.4, 0.22, 0, 0.05, -d / 2 + 0.3, laid(C.ink5, 3));
  k.decal(0.2, d - 0.4, w / 2 - 0.3, 0.05, 0, laid(C.ink5, 3));
  for (let i = 0; i < 22; i++)
    k.decal(
      0.12 + r() * 0.2,
      0.06,
      (r() - 0.5) * (w - 0.7),
      0.05,
      (r() - 0.5) * (d - 0.6),
      toon(r() < 0.5 ? C.grey1 : C.grey3),
    );
  // the blue-grey spout plate under the channel's end
  k.box(0.1, 0.1, 0.7, w / 2 - 0.24, 0.04, -0.2, toon(C.blue2), { cast: false });
  ice(k, -0.55, 0.16, 0.95, 0.5, 0.055);
  leaves(k, w / 2 - 0.65, -d / 2 + 0.52, 0.8, 0.4, 34, 91, 0.06);
  leaves(k, -w / 2 + 0.6, d / 2 - 0.36, 0.7, 0.24, 14, 92, 0.06);
  for (const sz of [-1, 1]) k.box(w, 0.2, 0.32, 0, 0, sz * (d / 2 - 0.16), toon(C.grey5));
  for (const sx of [-1, 1]) k.box(0.32, 0.2, d - 0.64, sx * (w / 2 - 0.16), 0, 0, toon(C.grey5));
  for (let x = -w / 2 + 0.8; x < w / 2; x += 0.9)
    for (const sz of [-1, 1]) k.box(0.04, 0.01, 0.32, x, 0.2, sz * (d / 2 - 0.16), toon(C.grey3), { cast: false });
  // rime along the rim that the sun does not reach
  for (let i = 0; i < 12; i++)
    k.box(0.1 + r() * 0.18, 0.02, 0.05, (r() - 0.5) * (w - 0.3), 0.2, d / 2 - 0.24, toon(C.grey6), { cast: false });
  k.collide(0, 0, w, d);
}

/**
 * The wedge by the shop's corner people sit on: a slab of pale stone rising to
 * a point, its face pierced with rows of square holes, a low seat at its foot.
 */
export function wedgeStone(k: Kit) {
  const [w, h, d] = [2.7, 1.75, 0.42];
  const side = new THREE.Shape([
    new THREE.Vector2(-w / 2, 0),
    new THREE.Vector2(w / 2, 0),
    new THREE.Vector2(w / 2, h),
    new THREE.Vector2(w / 2 - 0.28, h * 0.98),
    new THREE.Vector2(0.2, h * 0.6),
    new THREE.Vector2(-w / 2, 0.24),
  ]);
  k.add(new THREE.ExtrudeGeometry(side, { depth: d, bevelEnabled: false }), 0, 0, -d / 2, toon(C.grey5));
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 7; i++) {
      const x = -w / 2 + 0.36 + i * 0.35;
      const y = 0.22 + j * 0.38;
      // under the slope only
      if (y + 0.22 > 0.24 + ((x + w / 2) / w) * h * 0.98) continue;
      k.box(0.15, 0.15, 0.03, x, y, d / 2 + 0.005, toon(C.ink4), { cast: false });
      k.box(0.15, 0.03, 0.035, x, y, d / 2 + 0.006, toon(C.grey6), { cast: false });
    }
  k.box(0.8, 0.36, 0.7, -w / 2 - 0.2, 0, 0.05, toon(C.grey4));
  k.collide(-0.1, 0, w + 0.7, 0.8);
}

/** A small globe-headed tree, clipped every year to the same knot of twigs. */
export function globeTree(k: Kit, seed: number, ring: THREE.Material) {
  const r = rng(seed);
  const bark = toon(C.wood2);
  k.decal(1.9, 1.9, 0, 0.03, 0, ring);
  k.cyl(0.07, 0.1, 2.3, 0, 0, 0, bark, 6);
  for (let i = 0; i < 54; i++) {
    const a = r() * 6.28;
    const e = r() * 2.4 - 0.7;
    const l = 0.55 + r() * 0.25;
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize();
    const g = new THREE.CylinderGeometry(0.014, 0.035, l, 3).applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir),
    );
    k.add(g, dir.x * l * 0.5, 2.4 + dir.y * l * 0.5, dir.z * l * 0.5, i % 3 ? bark : toon(C.wood3));
  }
  k.collide(0, 0, 0.4, 0.4);
}

/** A cafe umbrella put up for the winter in its cover, tied twice round. */
export function furledUmbrella(k: Kit, hue: string) {
  k.box(0.8, 0.14, 0.8, 0, 0, 0, toon(C.grey2));
  k.cyl(0.05, 0.05, 3.1, 0, 0.1, 0, toon(C.grey4), 6);
  k.cyl(0.05, 0.2, 1.9, 0, 1.0, 0, toon(hue), 7);
  for (const y of [1.35, 2.1]) k.cyl(0.18, 0.2, 0.06, 0, y, 0, toon(C.ink2), 7);
}

/** Iron lantern on a post. `lit` for the night. */
export function lantern(k: Kit, lit: boolean) {
  const iron = toon(C.ink3);
  k.cyl(0.2, 0.3, 0.3, 0, 0, 0, iron, 8);
  k.cyl(0.07, 0.11, 3.7, 0, 0.3, 0, iron, 7);
  k.cyl(0.14, 0.14, 0.1, 0, 2.6, 0, iron, 7);
  k.box(0.6, 0.06, 0.06, 0, 3.75, 0, iron);
  k.cyl(0.26, 0.17, 0.52, 0, 4.0, 0, lit ? glow(C.skin1, 2.2) : toon(C.blue4), 4);
  k.cyl(0.06, 0.4, 0.24, 0, 4.52, 0, iron, 4);
  k.sphere(0.08, 0, 4.82, 0, iron);
  k.collide(0, 0, 0.5, 0.5);
}

/** Lantern on a bracket, hung on a wall facing +Z. */
export function wallLantern(k: Kit, lit: boolean) {
  const iron = toon(C.ink2);
  k.box(0.07, 0.07, 0.5, 0, 0.55, 0.25, iron);
  k.box(0.05, 0.3, 0.05, 0, 0.62, 0.05, iron, { rot: [0.8, 0, 0] });
  k.cyl(0.17, 0.11, 0.34, 0, 0.14, 0.48, lit ? glow(C.skin1, 2.4) : toon(C.blue4), 4);
  k.cyl(0.02, 0.24, 0.14, 0, 0.48, 0.48, iron, 4);
}

/** One leaf of a wrought-iron gate, hinged at the origin, running along +X. */
export function gateLeaf(k: Kit, w: number) {
  const iron = toon(C.ink4);
  for (const y of [0.18, 0.95, 2.35]) k.box(w, 0.08, 0.08, w / 2, y, 0, iron);
  const n = Math.round(w / 0.24);
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * (w - 0.06) + 0.03;
    const h = 2.55 + 0.45 * Math.sin((i / n) * Math.PI * 0.5);
    k.box(0.055, h - 0.1, 0.055, x, 0.1, 0, iron);
    k.cyl(0, 0.07, 0.16, x, h, 0, toon(C.brass1), 4);
  }
  for (const x of [w * 0.3, w * 0.72])
    k.cyl(0.18, 0.18, 0.05, x, 0.52, 0, toon(C.ink3), 8, { rot: [Math.PI / 2, 0, 0] });
}

/** Limbs forking up and out from a point, thinner at each fork: a tree in February. */
function limbs(k: Kit, seed: number, y: number, len: number, thick: number, spread: number, forks: number) {
  const r = rng(seed);
  const bark = toon(C.wood2);
  const twig = toon(C.wood3);
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, l: number, t: number, left: number) => {
    const to = from.clone().addScaledVector(dir, l);
    const geo = new THREE.CylinderGeometry(t * 0.62, t, l, 5);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    const mid = from.clone().lerp(to, 0.5);
    k.add(geo, mid.x, mid.y, mid.z, left > 1 ? bark : twig);
    if (left === 0) return;
    const n = left > 1 ? 3 : 2;
    const turn = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.28 + (r() - 0.5) * 0.7;
      const out = spread * (0.75 + r() * 0.5);
      const next = dir
        .clone()
        .add(new THREE.Vector3(Math.cos(a) * out, 0.12, Math.sin(a) * out))
        .normalize();
      grow(to, next, l * (0.66 + r() * 0.16), Math.max(0.028, t * 0.6), left - 1);
    }
  };
  grow(new THREE.Vector3(0, y, 0), new THREE.Vector3(0, 1, 0), len, thick, forks);
}

/**
 * The square's old large-leaved linden, bare: one straight stem, and branches
 * that climb close to it, so that the whole is a tall cone.
 */
export function linden(k: Kit, seed: number, ring: THREE.Material) {
  const r = rng(seed);
  const bark = toon(C.wood2);
  const twig = toon(C.wood3);
  const up = new THREE.Vector3(0, 1, 0);
  const stick = (from: THREE.Vector3, dir: THREE.Vector3, l: number, t: number, m: THREE.Material) => {
    const g = new THREE.CylinderGeometry(t * 0.4, t, l, t > 0.05 ? 6 : 3);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    const mid = from.clone().addScaledVector(dir, l / 2);
    k.add(g, mid.x, mid.y, mid.z, m);
    return from.clone().addScaledVector(dir, l);
  };
  k.decal(2.6, 2.6, 0, 0.03, 0, ring);
  stick(new THREE.Vector3(), up, 6.6, 0.2, bark);
  for (let i = 0; i < 34; i++) {
    const t = i / 34;
    const a = i * 2.4 + r();
    const dir = new THREE.Vector3(Math.cos(a), 0.85 + t * 0.7, Math.sin(a)).normalize();
    const len = (1 - t) * 1.55 + 0.35;
    const from = new THREE.Vector3(0, 1.7 + t * 4.3, 0);
    stick(from, dir, len, 0.055 * (1.2 - t), bark);
    for (let j = 0; j < 4; j++) {
      const b = a + (r() - 0.5) * 2.4;
      const out = new THREE.Vector3(Math.cos(b), 0.9 + r(), Math.sin(b)).normalize();
      stick(from.clone().addScaledVector(dir, len * (0.4 + r() * 0.5)), out, 0.3 + r() * 0.35 * (1.2 - t), 0.022, twig);
    }
  }
  leaves(k, 0, 0, 2.6, 2.6, 30, seed, 0.045);
  k.collide(0, 0, 0.55, 0.55);
}

/** The courtyard's old walnut: spreading, low, bare. */
export function yardTree(k: Kit, seed: number) {
  limbs(k, seed, 0, 1.6, 0.27, 0.85, 4);
  leaves(k, 0.3, 0.2, 3.4, 2.4, 40, seed);
  k.collide(0, 0, 0.8, 0.8);
}

/** A clay pot; in `winter` whatever is evergreen, and nothing in flower. */
export function pot(k: Kit, seed: number, scale = 1, winter = false) {
  const r = rng(seed);
  k.cyl(0.34 * scale, 0.24 * scale, 0.5 * scale, 0, 0, 0, toon(C.red3), 8);
  k.cyl(0.38 * scale, 0.38 * scale, 0.07 * scale, 0, 0.47 * scale, 0, toon(C.wood5), 8);
  for (let i = 0; i < 7; i++) {
    k.sphere(
      (0.14 + r() * 0.1) * scale,
      (r() - 0.5) * 0.4 * scale,
      (0.62 + r() * 0.4) * scale,
      (r() - 0.5) * 0.4 * scale,
      toon(winter ? (r() < 0.6 ? C.green2 : C.green3) : r() < 0.5 ? C.green3 : C.green4),
    );
  }
  if (winter) return;
  for (let i = 0; i < 3; i++)
    k.sphere(
      0.07 * scale,
      (r() - 0.5) * 0.55 * scale,
      (0.8 + r() * 0.3) * scale,
      0.18 * scale,
      toon(i % 2 ? C.red5 : C.neonPinkLt),
    );
}

export function pigeon(k: Kit, turn: number) {
  k.push(0, 0, 0, turn);
  k.sphere(0.15, 0, 0.19, 0, toon(C.grey3), { squash: [1.35, 0.9, 0.9] });
  k.sphere(0.075, 0.2, 0.33, 0, toon(C.blue3));
  k.box(0.07, 0.025, 0.03, 0.29, 0.31, 0, toon(C.brass2), { cast: false });
  k.box(0.18, 0.04, 0.12, -0.22, 0.17, 0, toon(C.grey2));
  k.box(0.03, 0.09, 0.03, 0.03, 0, 0.05, toon(C.red4), { cast: false });
  k.pop();
}

/** The little tin elephant on its iron bracket, the old spice shop's sign. */
export function tinElephant(k: Kit, s = 1.5) {
  const tin = toon(C.grey1);
  const dark = toon(C.grey0);
  const ball = (r: number, x: number, y: number, z: number, m = tin, squash?: [number, number, number]) =>
    k.sphere(r * s, x * s, y * s, z * s, m, { squash });
  const leg = (rt: number, rb: number, h: number, x: number, y: number, z: number, roll = 0) =>
    k.cyl(rt * s, rb * s, h * s, x * s, y * s, z * s, tin, 6, { rot: [0, 0, roll] });
  ball(0.34, 0, 0.46, 0, tin, [1.35, 1, 0.75]);
  ball(0.25, -0.52, 0.64, 0);
  for (const side of [-1, 1]) ball(0.18, -0.42, 0.64, side * 0.24, dark, [0.8, 1.25, 0.35]);
  leg(0.08, 0.11, 0.42, -0.74, 0.3, 0, -0.3);
  leg(0.06, 0.08, 0.22, -0.86, 0.14, 0, -0.9);
  ball(0.04, -0.7, 0.72, 0.19, toon(C.ink1));
  // white tusks
  for (const z of [-0.12, 0.12])
    k.cyl(0.02 * s, 0.045 * s, 0.26 * s, -0.78 * s, 0.42 * s, z * s, toon(C.grey6), 4, { rot: [0, 0, 0.9] });
  for (const [x, z] of [
    [-0.27, 0.15],
    [0.28, 0.15],
    [-0.27, -0.15],
    [0.28, -0.15],
  ])
    leg(0.09, 0.11, 0.32, x, 0, z);
  k.cyl(0.02 * s, 0.02 * s, 0.34 * s, 0.47 * s, 0.26 * s, 0, dark, 4, { rot: [0, 0, 0.6] });
}

/** A chimney with a clay pot, on a roof. */
export function chimney(k: Kit, h = 1.2) {
  k.box(0.6, h, 0.6, 0, 0, 0, toon(C.red2));
  k.box(0.76, 0.14, 0.76, 0, h, 0, toon(C.grey2));
  k.cyl(0.13, 0.15, 0.3, 0, h + 0.14, 0, toon(C.wood4), 6);
}

export function aerial(k: Kit) {
  const m = toon(C.ink4);
  k.box(0.04, 1.5, 0.04, 0, 0, 0, m, { cast: false });
  for (const [y, w] of [
    [1.45, 0.7],
    [1.2, 0.5],
    [0.95, 0.35],
  ])
    k.box(w, 0.035, 0.035, 0, y, 0, m, { cast: false });
}
