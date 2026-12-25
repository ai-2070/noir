/**
 * Things of the Uránváros set, drawn at life size (one metre is 1.77 units):
 * cars, the articulated bus, bare trees, lamps, benches, hedges, the glass flat.
 */
import * as THREE from "three";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import * as P from "./pecs-centre-parts";
import * as T from "./uranvaros-textures";

const WHITE = "#ffffff";

/** A car of the period, 4.1 m long, nose toward +x. */
export function car(k: Kit, paint: string, opts: { hatch?: boolean; collide?: boolean } = {}) {
  const body = toon(paint);
  const glass = toon(C.blue1);
  const seam = toon(C.ink3);
  const chrome = toon(C.grey4);
  // the flanks draw in toward the shoulder
  k.taper(7.2, 1.0, 3.0, [6.9, 2.75], 0, 0.55, 0, body);
  k.box(7.3, 0.22, 3.04, 0, 0.5, 0, seam);
  const cabin = opts.hatch ? { x: -0.9, w: 4.9, top: 3.5, shift: -0.25 } : { x: -0.45, w: 4.3, top: 2.7, shift: -0.2 };
  const nose = cabin.x + cabin.w / 2;
  const tail = cabin.x - cabin.w / 2;
  k.box(3.4 - nose, 0.07, 2.4, (nose + 3.4) / 2, 1.54, 0, body);
  if (tail + 3.4 > 0.6) k.box(tail + 3.4, 0.07, 2.4, (tail - 3.4) / 2, 1.54, 0, body);
  // the glasshouse: raked screen, pillars, roof
  k.taper(cabin.w, 0.95, 2.7, [cabin.top, 2.3, cabin.shift], cabin.x, 1.55, 0, glass);
  for (const s of [-1, 1]) {
    for (const px of [-0.15, -1.35])
      k.box(0.17, 1.0, 0.1, cabin.x + px, 1.53, s * 1.28, body, { rot: [s * 0.2, 0, 0] });
    k.box(1.0, 0.5, 0.05, cabin.x + 0.75, 1.75, s * 1.3, toon(C.blue3), { rot: [s * 0.2, 0, 0], cast: false });
    k.box(0.3, 0.24, 0.3, nose - 0.25, 1.7, s * 1.5, body);
    // the gap round the doors, and the handle
    k.box(0.05, 0.75, 0.03, cabin.x - 0.2, 0.75, s * 1.49, seam, { cast: false });
    k.box(0.3, 0.07, 0.04, cabin.x + 0.1, 1.28, s * 1.44, chrome, { cast: false });
  }
  const roof = cabin.x + cabin.shift;
  k.taper(cabin.top + 0.1, 0.18, 2.4, [cabin.top - 0.2, 2.1], roof, 2.48, 0, body);
  for (const x of [-2.25, 2.25])
    for (const z of [-1.4, 1.4]) {
      k.box(1.55, 0.55, 0.1, x, 0.6, z * 1.06, seam, { cast: false });
      k.cyl(0.55, 0.55, 0.42, x, 0.34, z * 0.99, toon(C.ink1), 12, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.28, 0.28, 0.46, x, 0.32, z * 0.99, chrome, 9, { rot: [Math.PI / 2, 0, 0] });
    }
  for (const z of [-1, 1]) {
    k.box(0.08, 0.28, 0.62, 3.5, 1.02, z, toon(C.light));
    k.box(0.08, 0.3, 0.55, -3.5, 1.02, z, toon(C.red3));
  }
  k.box(0.1, 0.26, 1.1, 3.52, 1.03, 0, toon(C.ink2));
  for (const x of [-3.62, 3.62]) {
    k.box(0.2, 0.26, 2.95, x, 0.62, 0, chrome);
    k.box(0.05, 0.2, 0.9, x * 1.03, 0.66, 0, toon(C.grey6), { cast: false });
  }
  if (opts.collide) k.collide(0, 0, 7.4, 3.1);
}

export function movingCar(paint: string, opts: Parameters<typeof car>[2] = {}) {
  const k = new Kit();
  car(k, paint, opts);
  return k.build();
}

/** What turns the bus's plan below into 16.5 m by 2.5 m by 3.2 m. */
const BUS = { x: 2.0, y: 1.48, z: 1.8 };

/** The articulated Ikarus of the city's lines, nose toward +x, doors on +z. */
export function bus() {
  const k = new Kit();
  const cream = toon(C.grey5);
  const dark = toon(C.ink2);
  const tyre = toon(C.ink1);
  const chrome = toon(C.grey3);
  const face = (map: THREE.Texture) => toon(WHITE, { map });
  const section = (x0: number, x1: number, seed: number) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    k.box(w, 3.1, 2.4, cx, 0.45, 0, cream);
    // the roof curves in on both sides
    k.taper(w, 0.26, 2.42, [w - 0.16, 1.9], cx, 3.55, 0, cream);
    k.decal(w - 0.2, 1.88, cx, 3.82, 0, face(T.busRoof(w, seed)));
    k.box(w + 0.02, 0.07, 2.5, cx, 3.5, 0, toon(C.grey3));
    for (const s of [-1, 1]) {
      const turn = { rot: [0, s > 0 ? 0 : Math.PI, 0] as [number, number, number] };
      k.panel(w, 3.1, cx, 2.0, s * 1.215, face(T.busSide(w, seed)), turn);
      k.panel(w - 0.3, 1.25, cx, 2.62, s * 1.23, P.unlit(T.busWindows(w - 0.3, seed + s), 0.95), turn);
      k.box(w + 0.02, 0.05, 0.05, cx, 1.86, s * 1.23, chrome, { cast: false });
      k.box(w - 0.1, 0.16, 2.3, cx, 0.34, 0, dark, { cast: false });
    }
  };
  section(-7.4, -1.6, 21);
  section(-0.6, 7.0, 34);
  // the concertina between the two halves
  for (let i = 0; i < 5; i++) k.box(0.1, 3.0 - (i % 2) * 0.16, 2.3 - (i % 2) * 0.16, -1.5 + i * 0.2, 0.55, 0, dark);
  k.box(1.0, 2.7, 2.0, -1.1, 0.55, 0, toon(C.ink3));
  // wheels, drawn narrow so that the stretch below leaves them round
  const wheel = (r: number, d: number) =>
    new THREE.CylinderGeometry(r, r, d, 14).rotateX(Math.PI / 2).scale(BUS.y / BUS.x, 1, 1);
  for (const x of [-5.6, 0.9, 5.0])
    for (const z of [-1.06, 1.06]) {
      k.box(1.3, 0.85, 0.34, x, 0.32, z, dark, { cast: false });
      k.add(wheel(0.56, 0.3), x, 0.54, z * 1.06, tyre);
      k.add(wheel(0.26, 0.34), x, 0.54, z * 1.08, chrome);
    }
  // four-leaved doors on the kerb side
  for (const x of [-4.2, 2.8, 6.1]) {
    k.box(1.0, 2.55, 0.06, x, 0.5, 1.24, dark);
    for (const dx of [-0.36, -0.12, 0.12, 0.36]) k.box(0.19, 2.2, 0.05, x + dx, 0.7, 1.27, glow(C.wood5, 0.8));
  }
  // the front: a great screen in two panes, the lit blind above, lamps below
  k.box(0.1, 1.45, 2.16, 7.0, 1.72, 0, toon(C.blue1));
  k.box(0.13, 1.45, 0.07, 7.0, 1.72, 0, dark);
  k.box(0.12, 0.34, 1.5, 7.02, 3.2, 0, dark);
  k.box(0.05, 0.2, 1.2, 7.08, 3.27, 0, glow(C.brass3, 1.1), { cast: false });
  k.box(0.1, 0.3, 2.44, 7.04, 0.42, 0, toon(C.grey2));
  for (const z of [-0.85, 0.85]) {
    k.box(0.08, 0.26, 0.34, 7.05, 0.9, z, glow(C.light, 1.7));
    k.box(0.08, 0.42, 0.2, -7.43, 0.95, z, glow(C.red4, 1.1));
    // mirrors out on their arms
    k.box(0.3, 0.05, 0.05, 7.2, 2.95, z * 1.42, dark, { cast: false });
    k.box(0.08, 0.5, 0.2, 7.36, 2.5, z * 1.46, dark);
  }
  k.box(0.06, 1.0, 1.7, -7.42, 2.1, 0, toon(C.blue0));
  const g = k.build();
  for (const mesh of g.children as THREE.Mesh[]) mesh.geometry.scale(BUS.x, BUS.y, BUS.z);
  return g;
}
/** From the middle of the bus to either end. */
export const BUS_HALF = 7.4 * BUS.x;

/** A length of branch from a to b. */
function limb(k: Kit, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), r0 > 0.2 ? 7 : 4, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  const m = a.clone().add(b).multiplyScalar(0.5);
  k.add(g, m.x, m.y, m.z, mat);
}

/** A grown street tree, bare: a clean trunk, then limbs that fork twice. Origin at its foot. */
export function bareTree(k: Kit, h: number, seed: number, bark: string = C.wood2) {
  const r = rng(seed * 97 + 5);
  const mat = toon(bark);
  const fork = h * (0.3 + r() * 0.06);
  const top = new THREE.Vector3((r() - 0.5) * 0.8, fork, (r() - 0.5) * 0.8);
  limb(k, new THREE.Vector3(0, -0.1, 0), top, h * 0.03, h * 0.022, mat);
  k.sphere(h * 0.024, top.x, top.y, top.z, mat);
  const n = 5 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r();
    const out = h * (0.12 + r() * 0.1);
    const up = h * (0.24 + r() * 0.12);
    const knee = top.clone().add(new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out));
    limb(k, top, knee, h * 0.014, h * 0.008, mat);
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.9 + (r() - 0.5) * 0.5;
      const o2 = h * (0.06 + r() * 0.09);
      const tip = knee.clone().add(new THREE.Vector3(Math.cos(b) * o2, h * (0.14 + r() * 0.16), Math.sin(b) * o2));
      limb(k, knee, tip, h * 0.007, h * 0.003, mat);
    }
  }
  k.collide(0, 0, 1.1, 1.1);
}

/** A conical lamp on a thin post, six metres up; its shade glows when `lit`. */
export function lamp(k: Kit, x: number, z: number, h: number, lit: boolean) {
  k.cyl(0.11, 0.17, h, x, 0, z, toon(C.grey3), 8);
  k.cyl(0.2, 0.24, 0.9, x, 0, z, toon(C.grey2), 8);
  k.cyl(0.95, 0.24, 0.7, x, h, z, lit ? glow(C.skin1, 1.5) : toon(C.grey5), 12);
  k.cyl(0.98, 0.98, 0.14, x, h + 0.7, z, toon(C.ink4), 12);
  k.collide(x, z, 0.5, 0.5);
}

/** The boulevard's tall mast with an arm over the carriageway, toward +z or -z. */
export function mast(k: Kit, x: number, z: number, dir: number) {
  k.cyl(0.14, 0.24, 15, x, 0, z, toon(C.grey3), 8);
  k.box(0.16, 0.16, 4.2, x, 14.8, z + dir * 1.9, toon(C.grey3), { rot: [-dir * 0.12, 0, 0] });
  k.box(0.55, 0.24, 1.6, x, 15.0, z + dir * 4.2, toon(C.grey4));
  k.collide(x, z, 0.6, 0.6);
}

/** A bench facing +z: slats on two concrete ends. */
export function bench(k: Kit, wood: string, w = 3.6) {
  const e = toon(C.grey6);
  const s = toon(wood);
  for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) {
    k.box(0.24, 0.76, 0.95, x, 0, 0, e);
    k.box(0.22, 0.85, 0.2, x, 0.72, -0.42, e, { rot: [-0.16, 0, 0] });
  }
  for (const z of [-0.26, 0.04, 0.34]) k.box(w, 0.1, 0.25, 0, 0.76, z, s);
  for (const y of [1.05, 1.38]) k.box(w, 0.22, 0.09, 0, y, -0.46 - (y - 1.05) * 0.16, s);
  k.collide(0, 0, w, 1.1);
}

/** A clipped hedge along x, the top gone a little ragged. */
export function hedge(k: Kit, x0: number, x1: number, z: number, d = 1.2, h = 1.0) {
  const r = rng(Math.round(x0 * 10 + z * 7 + 900));
  const n = Math.max(1, Math.round((x1 - x0) / 3.2));
  const step = (x1 - x0) / n;
  const mat = toon(WHITE, { map: T.hedgeTexture() });
  for (let i = 0; i < n; i++)
    k.box(step + 0.02, h * (0.92 + r() * 0.16), d * (0.94 + r() * 0.12), x0 + (i + 0.5) * step, 0, z, mat, {
      worldUV: [4, 4],
    });
  k.collide((x0 + x1) / 2, z, x1 - x0, d);
}

/** Tubular railing between two points on one axis, waist high. */
export function railing(k: Kit, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 3));
  const mat = toon(C.blue3);
  for (let i = 0; i <= n; i++) k.box(0.14, 1.8, 0.14, x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n, mat);
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  for (const y of [0.85, 1.75])
    k.box(along ? len : 0.11, 0.11, along ? 0.11 : len, (x0 + x1) / 2, y, (z0 + z1) / 2, mat);
  k.collide((x0 + x1) / 2, (z0 + z1) / 2, along ? len : 0.3, along ? 0.3 : len);
}

/**
 * "37 m²": a miner's flat at its true size, tipped on one corner and sunk into
 * the pavement, its walls coloured glass in a steel frame.
 */
export function glassFlat(k: Kit, x: number, z: number) {
  const [L, H, D] = [8.6, 5.0, 6.0];
  const pose = new THREE.Matrix4().compose(
    new THREE.Vector3(x, 3.9, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.42, 0.62, "YZX")),
    new THREE.Vector3(1, 1, 1),
  );
  const put = (geo: THREE.BufferGeometry, px: number, py: number, pz: number, mat: THREE.Material, cast = true) =>
    k.add(geo.applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeTranslation(px, py, pz))), 0, 0, 0, mat, {
      cast,
    });
  const steel = toon(C.grey3);
  const bar = 0.22;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      put(new THREE.BoxGeometry(L + bar, bar, bar), 0, (a * H) / 2, (b * D) / 2, steel);
      put(new THREE.BoxGeometry(bar, H + bar, bar), (a * L) / 2, 0, (b * D) / 2, steel);
      put(new THREE.BoxGeometry(bar, bar, D + bar), (a * L) / 2, (b * H) / 2, 0, steel);
    }
  // the partitions of the flat: kitchen, bath, passage, the room and a half
  const glass = (ink: string, lit: string) =>
    toon(ink, { transparent: true, opacity: 0.55, emissive: lit, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const inks = [
    glass(C.blue3, C.blue2),
    glass(C.brass2, C.brass1),
    glass(C.red4, C.red3),
    glass(C.green4, C.green3),
    glass(C.wood6, C.wood4),
    glass(C.blue2, C.blue1),
  ];
  const split = -1.0;
  for (const s of [-1, 1]) {
    // long walls: one tall pane, then two over one another
    const pz = (s * D) / 2;
    const wa = split + L / 2;
    const wb = L / 2 - split;
    put(new THREE.BoxGeometry(wa, H, 0.05), -L / 2 + wa / 2, 0, pz, inks[s > 0 ? 0 : 3]!, false);
    put(new THREE.BoxGeometry(wb, H / 2, 0.05), split + wb / 2, H / 4, pz, inks[s > 0 ? 1 : 5]!, false);
    put(new THREE.BoxGeometry(wb, H / 2, 0.05), split + wb / 2, -H / 4, pz, inks[s > 0 ? 4 : 2]!, false);
    put(new THREE.BoxGeometry(bar, H, bar), split, 0, pz, steel);
    put(new THREE.BoxGeometry(wb, bar, bar), split + wb / 2, 0, pz, steel);
    const px = (s * L) / 2;
    put(new THREE.BoxGeometry(0.05, H, D / 2), px, 0, -D / 4, inks[s > 0 ? 3 : 1]!, false);
    put(new THREE.BoxGeometry(0.05, H, D / 2), px, 0, D / 4, inks[s > 0 ? 2 : 0]!, false);
    put(new THREE.BoxGeometry(bar, H, bar), px, 0, 0, steel);
    const py = (s * H) / 2;
    put(new THREE.BoxGeometry(L / 2, 0.05, D), -L / 4, py, 0, inks[s > 0 ? 5 : 4]!, false);
    put(new THREE.BoxGeometry(L / 2, 0.05, D), L / 4, py, 0, inks[s > 0 ? 0 : 3]!, false);
    put(new THREE.BoxGeometry(bar, bar, D), 0, py, 0, steel);
  }
  k.collide(x, z, 7.4, 6.2);
}

/** A bus stop's post: the blue plate, the timetable under it. */
export function stopPost(k: Kit, x: number, z: number, seed: number) {
  k.cyl(0.09, 0.12, 5.2, x, 0, z, toon(C.grey4), 8);
  k.box(1.6, 1.6, 0.12, x, 4.0, z + 0.06, toon(C.grey5));
  k.panel(1.5, 1.5, x, 4.8, z + 0.13, toon(WHITE, { map: T.stopTexture() }));
  k.panel(1.5, 1.9, x, 2.5, z + 0.2, toon(WHITE, { map: T.timetableTexture(seed) }));
  k.collide(x, z, 0.6, 0.5);
}

/** A litter bin on its foot. */
export function bin(k: Kit, x: number, z: number) {
  k.cyl(0.5, 0.42, 1.5, x, 0, z, toon(C.green2), 10);
  k.cyl(0.55, 0.55, 0.14, x, 1.5, z, toon(C.green1), 10);
  k.collide(x, z, 0.9, 0.9);
}

/** Capitals of sheet metal on a rack, `dot` units to a dot, standing on (x, y, z). */
export function roofSign(k: Kit, text: string, x: number, y: number, z: number, dot: number, ink: string) {
  const mat = toon(ink);
  const w = (text.length * 7 - 2) * dot;
  for (const [i, c] of [...text].entries())
    for (const [row, bits] of (T.ROOF_GLYPHS[c] ?? []).entries())
      for (const run of bits.matchAll(/1+/g)) {
        const at = x - w / 2 + (i * 7 + run.index + run[0].length / 2) * dot;
        k.box(run[0].length * dot, dot, 0.5, at, y + (6 - row) * dot, z, mat);
      }
  for (let i = 0; i <= text.length; i++)
    k.box(0.22, dot * 7.6, 0.22, x - w / 2 + (w * i) / text.length, y - dot * 0.8, z - 0.6, toon(C.ink3));
}

/** Leaves and paper the wind takes across the square, in gusts. One to three pixels each. */
export function litter(x0: number, x1: number, z0: number, z1: number, n: number): P.Mover {
  const r = rng(77);
  const bits = Array.from({ length: n }, () => [r(), r(), r()] as const);
  const pos = new Float32Array(n * 3);
  const tint = new Float32Array(n * 3);
  const inks = [C.wood5, C.wood6, C.grey6, C.wood4].map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) inks[i % inks.length]!.toArray(tint, i * 3);
  const geo = new THREE.BufferGeometry()
    .setAttribute("position", new THREE.BufferAttribute(pos, 3))
    .setAttribute("color", new THREE.BufferAttribute(tint, 3));
  const mat = new THREE.PointsMaterial({ vertexColors: true, sizeAttenuation: false });
  const object = new THREE.Points(geo, mat);
  object.layers.set(NO_OUTLINE);
  object.frustumCulled = false;
  const w = x1 - x0;
  return {
    object,
    update: (t) => {
      mat.size = 2 / rig.dpr;
      // a gust every ten seconds or so; between them everything lies still
      const blown = t * 1.6 + Math.sin(t * 0.62) * 2.4;
      const gust = Math.max(0, 1.6 + Math.cos(t * 0.62) * 1.5) / 3.1;
      for (const [i, [a, b, c]] of bits.entries()) {
        const u = (a * w + blown * (1.4 + b * 1.6)) % w;
        const hop = Math.abs(Math.sin(u * (0.5 + c) + a * 20));
        pos[i * 3] = x0 + u;
        pos[i * 3 + 1] = 0.08 + hop * gust * (0.4 + c * 1.6);
        pos[i * 3 + 2] = z0 + c * (z1 - z0) + Math.sin(u * 0.18 + b * 9) * 2;
      }
      geo.attributes.position!.needsUpdate = true;
    },
  };
}

/** A picture on the ground: a puddle that froze again, keeping the sky's light. */
export function ice(k: Kit, x: number, z: number, w: number, d: number, seed: number) {
  k.decal(w, d, x, 0.035, z, P.unlit(T.puddleTexture(seed), 0.95));
}
