/**
 * What the weather does on Széchenyi tér. Everything swells with the one gust of
 * `engine/weather.ts`: crowns, flags, the coffee house's valance, flowers, flames.
 * April has clouds that let a patch of sun wander over the wet stones, and a
 * newspaper the wind takes from a table. Advent has four flames that duck and
 * stand up again, and snow that slides off the tree.
 */
import * as THREE from "three";
import type { FxDef, SetDef } from "../core/types";
import { sfx } from "../engine/audio";
import { breathe, buildEffect, puff } from "../engine/effects";
import { Kit } from "../engine/kit";
import { glow, toon, toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";
import { type Mover, unseen } from "./pecs-centre-parts";
import { COLUMN, FOUNTAIN, ground, STAIR } from "./pecs-centre-plan";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const on = (x: number, y: number, z: number) => v(x, ground(x, z) + y, z);

/** Seconds since the last call, never a long jump. */
function stopwatch() {
  let last = -1;
  return (t: number) => {
    const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last));
    last = t;
    return dt;
  };
}

/** Is this point in the picture, or near enough to its edge to be missed? */
const seen = new THREE.Vector3();
function inView(at: THREE.Vector3) {
  seen.copy(at).project(rig.camera);
  return seen.z < 1 && Math.abs(seen.x) < 1.15 && Math.abs(seen.y) < 1.15;
}

/**
 * Bend a group over from the height `foot`: what stands on the ground stays, the
 * top goes furthest. `give` is how far the height of a gust pushes one unit of it.
 */
export function bending(object: THREE.Object3D, foot: number, give: number, seed: number): (t: number) => void {
  object.matrixAutoUpdate = false;
  return (t) => {
    const lean = give * (0.12 + 0.88 * wind.gust);
    const shake = give * (0.16 + 0.42 * wind.gust) * Math.sin(t * (1.7 + (seed % 5) * 0.21) + seed * 1.9);
    const x = lean + shake;
    const z = 0.5 * shake - 0.2 * lean;
    object.matrix.set(1, x, 0, -x * foot, 0, 1, 0, 0, 0, z, 1, -z * foot, 0, 0, 0, 1);
    object.matrixWorldNeedsUpdate = true;
  };
}

/** Low growth in a few groups that nod one after another. */
export function nodding(groups: readonly THREE.Group[], foot: number, give: number, seed = 0): Mover {
  const object = new THREE.Group();
  object.add(...groups);
  const each = groups.map((g, i) => bending(g, foot, give, seed + i * 2.3));
  return { object, update: (t) => each.forEach((f) => f(t)) };
}

export interface Cloth {
  /** Upper corner that stays, and which way the upper edge runs from it. */
  at: THREE.Vector3;
  yaw: number;
  w: number;
  h: number;
  /** Its stripes from the top down. */
  hues: readonly string[];
  /** Held along the top ("eaves"), or by the pole at its near side ("pole"). */
  held: "eaves" | "pole";
  /** Drawn to a point, as a pennant is. */
  point?: boolean;
}

/** All the loose cloth of the square in one mesh. */
export function cloths(list: readonly Cloth[]): Mover {
  const rows: { c: Cloth; u: number; w: number; along: THREE.Vector3; out: THREE.Vector3 }[] = [];
  const tint: number[] = [];
  const nor: number[] = [];
  for (const c of list) {
    const along = v(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
    const out = v(Math.sin(c.yaw), 0, Math.cos(c.yaw));
    const nx = Math.max(4, Math.round(c.w / 0.6));
    const n = c.hues.length;
    const ny = c.held === "pole" && n < 4 ? 2 : 1;
    for (let s = 0; s < n; s++) {
      const ink = new THREE.Color(c.hues[s]);
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const [u0, u1] = [i / nx, (i + 1) / nx];
          const [w0, w1] = [(s + j / ny) / n, (s + (j + 1) / ny) / n];
          for (const [u, w] of [
            [u0, w1],
            [u1, w1],
            [u1, w0],
            [u0, w1],
            [u1, w0],
            [u0, w0],
          ] as const) {
            rows.push({ c, u, w, along, out });
            tint.push(ink.r, ink.g, ink.b);
            nor.push(out.x, out.y, out.z);
          }
        }
    }
  }
  const pos = new THREE.BufferAttribute(new Float32Array(rows.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.BufferGeometry()
    .setAttribute("position", pos)
    .setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3))
    .setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  const object = new THREE.Mesh(
    geo,
    new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide }),
  );
  object.frustumCulled = false;
  object.castShadow = true;
  object.receiveShadow = true;
  return {
    object,
    update: (t) => {
      const g = wind.gust;
      rows.forEach(({ c, u, w, along, out }, i) => {
        const free = c.held === "eaves" ? w : u * (0.45 + 0.55 * w);
        const seed = c.at.x * 1.7 + c.at.z;
        const wave = Math.sin(t * (3.2 + 0.4 * (seed % 3)) - u * c.w * 1.5 - w + seed) * (0.05 + 0.3 * g) * free;
        const push = free * (0.05 + 0.75 * g) * c.h * (c.held === "eaves" ? 0.55 : 0.8);
        const drop = (c.point ? w * (1 - u) + 0.5 * u : w) * c.h;
        pos.setXYZ(
          i,
          c.at.x + along.x * u * c.w + out.x * (wave + push * 0.35) + push * 0.6,
          c.at.y - drop + push * 0.45 + wave * 0.25,
          c.at.z + along.z * u * c.w + out.z * (wave + push * 0.35),
        );
      });
      pos.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------- April

/** How far up the light a cloud hangs: 0 on the ground, 1 at the lamp that is the sun. */
const HIGH = 0.49;

/**
 * Clouds nobody sees, only their shadows. When he arrives one lies over the whole
 * square; then it draws off to the east, and the sun comes over the wet stones
 * behind it.
 */
export function clouds(sun: THREE.Vector3): Mover {
  const r = rng(1504);
  const ink = toon(C.ink1);
  const s = 1 - HIGH;
  const one = (wide: number, deep: number, n: number) =>
    unseen((k) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4;
        const d = Math.sqrt((i + 0.5) / n);
        // small lumps at the rim: a ragged edge
        const size = (1.25 - 0.75 * d) * (0.8 + r() * 0.5) * 17 * s;
        k.sphere(size, Math.cos(a) * d * wide * s, 0, Math.sin(a) * d * deep * s, ink, { squash: [1.2, 0.3, 1] });
      }
    });
  const object = new THREE.Group();
  const sky = [
    { shape: one(82, 66, 46), from: 16, z: -30 },
    { shape: one(34, 26, 16), from: -178, z: -48 },
    { shape: one(26, 18, 11), from: -250, z: -8 },
  ];
  object.add(...sky.map((c) => c.shape));
  const LAP = 420;
  let start = -1;
  return {
    object,
    update: (t) => {
      if (start < 0) start = t;
      for (const c of sky) {
        const x = ((((c.from + (t - start) * 5 + 190) % LAP) + LAP) % LAP) - 190;
        c.shape.position.set(x, 0, c.z).lerp(sun, HIGH);
      }
    },
  };
}

/** The sheet's way over the square, from the coffee table to the fountain's bed. */
const WAY = new THREE.CatmullRomCurve3(
  [
    on(-41.2, 1.46, -21.4),
    on(-36, 5.4, -17),
    on(-25, 7, -9.6),
    v(-13, 5.2, -3.4),
    v(-5.4, 2.6, -1),
    v(-1.6, 0.35, 0),
    v(1.8, 0.3, 0.2),
    v(8, 2.6, -1.6),
    v(15, 5, -1.8),
    v(24, 5.6, 0.6),
    v(30, 2.4, 3),
    v(32.6, 0.12, 4.2),
  ],
  false,
  "centripetal",
);

/**
 * Somebody's newspaper. It lies on a table of the coffee house until a gust takes
 * it over the square, touches down before the detective, and goes on to the
 * fountain. It is back on the table once nobody can see either place.
 */
export function newspaper(): Mover {
  const k = new Kit();
  const sheet = toon(C.grey6);
  for (const s of [-1, 1]) {
    k.push(0, 0, 0);
    k.box(0.62, 0.03, 0.9, s * 0.29, 0.07, 0, sheet, { rot: [0, 0, s * 0.22] });
    for (let i = 0; i < 4; i++)
      k.box(0.44, 0.035, 0.05, s * 0.29, 0.075, -0.2 + i * 0.16, toon(C.grey4), { rot: [0, 0, s * 0.22], cast: false });
    k.box(0.46, 0.036, 0.13, s * 0.29, 0.075, -0.36, toon(s < 0 ? C.ink4 : C.grey3), {
      rot: [0, 0, s * 0.22],
      cast: false,
    });
    k.pop();
  }
  const object = k.build();
  object.scale.setScalar(1.35);
  const len = WAY.getLength();
  const [first, last] = [WAY.points[0]!, WAY.points.at(-1)!];
  const lap = stopwatch();
  let gone = 0;
  let waited = 0;
  let flying = false;
  let turn = 0.3;
  return {
    object,
    update: (t) => {
      const dt = lap(t);
      waited += dt;
      if (!flying) {
        if (gone === 0 && waited > 7 && wind.gust > 0.4 && !rig.view) flying = true;
        else if (gone > 0 && waited > 30 && !inView(first) && !inView(last)) {
          gone = 0;
          waited = 0;
        }
      }
      if (flying) {
        gone = Math.min(len, gone + dt * (3.4 + 8 * wind.gust) * Math.min(1, 0.25 + gone / 4));
        if (gone === len) {
          flying = false;
          waited = 0;
        }
      }
      const u = gone / len;
      WAY.getPointAt(u, object.position);
      // it flaps and turns over in the air, and slides flat along the ground
      const aloft = Math.min(
        1,
        Math.max(0, (object.position.y - ground(object.position.x, object.position.z) - 0.4) / 2),
      );
      const loose = flying ? aloft : 0;
      turn += dt * loose * (1.2 + 2 * wind.gust);
      object.position.y += loose * 0.35 * Math.sin(t * 3.1);
      const stir = gone === 0 ? 0.12 * wind.gust * (1 + Math.sin(t * 13)) : 0;
      object.rotation.set(
        loose * (0.7 * Math.sin(turn * 2.1) + 0.5),
        turn,
        loose * 0.9 * Math.sin(turn * 1.7 + 1) + stir,
      );
    },
  };
}

/** Water that wheels throw up out of a puddle. */
const SPRAY = new THREE.Color(C.blue5).multiplyScalar(0.8);
export function splash(at: THREE.Vector3, way: number) {
  for (let i = 0; i < 7; i++)
    puff(
      v(at.x - way * (1.5 + i * 0.3), 0.15, at.z - 1.5),
      v(way * (1 + i * 0.3), 1.2 + (i % 3) * 0.7, -0.6 - (i % 4) * 0.4),
      SPRAY,
      0.12,
      0.45 + (i % 3) * 0.1,
    );
}

/** Puddles of the gutter in front: middle and width. */
export const PUDDLES = [
  [-24, 8],
  [2, 9],
  [14, 7],
  [33, 9],
] as const;

function april(): FxDef[] {
  const { x: fx, z: fz, s } = FOUNTAIN;
  const bowl = 1.98 * s;
  // water falls from the four heads into the bowl
  const jets = [0, 1, 2, 3].map((i): FxDef => {
    const a = (i * Math.PI) / 2;
    const [x, z] = [fx + Math.sin(a) * 0.98 * s, fz + Math.cos(a) * 0.98 * s];
    return {
      kind: "drift",
      colors: [C.blue5, C.blue4, C.light],
      box: { min: v(x - 0.07, bowl, z - 0.07), max: v(x + 0.07, 2.2 * s, z + 0.07) },
      count: 9,
      size: 0.09,
      fall: 1.6,
      sway: 0.02,
      carry: 0,
      seed: 300 + i,
    };
  });
  // the last of the night's rain, from the edges that hold it longest
  const drips = (
    [
      [-39.0, -21.4, 4.8],
      [-38.6, -25.2, 4.8],
      [-38.2, -28.6, 4.8],
      [25.4, -11.4, 4.3],
      [29.6, -11.4, 4.3],
    ] as const
  ).map(([x, z, h], i): FxDef => ({
    kind: "drift",
    colors: [C.blue5, C.light],
    box: { min: on(x - 0.05, 0.05, z - 0.05), max: on(x + 0.05, h, z + 0.05) },
    count: 2,
    size: 0.09,
    fall: 5.5,
    sway: 0,
    carry: 0,
    seed: 320 + i,
  }));
  return [
    { kind: "flock", at: v(-9, 33, -70), reach: 15, count: 11, size: 0.9, pace: 0.3, scattered: false, color: C.ink4 },
    // warm drains on a cool day, and the first taxi of the rank with its engine on
    {
      kind: "plume",
      at: [on(-30, 0.1, -5.6), on(31, 0.1, -26)],
      count: 15,
      height: 3.4,
      width: 0.9,
      size: 0.62,
      pace: 0.13,
      lean: 0.8,
      opacity: 0.2,
      color: C.grey5,
      seed: 5,
    },
    {
      kind: "plume",
      at: [v(18.9, 0.55, -5.3)],
      count: 12,
      height: 0.9,
      width: 0.6,
      size: 0.42,
      pace: 0.3,
      lean: -0.5,
      pulse: true,
      opacity: 0.24,
      color: C.grey5,
      seed: 6,
    },
    // chimneys: the coffee house, behind the town hall, up Hunyadi utca
    {
      kind: "plume",
      at: [v(-50, 27, -78), v(58, 27, -62), v(12, 27, -128)],
      count: 22,
      height: 11,
      width: 3,
      size: 2.6,
      pace: 0.06,
      lean: 2.2,
      opacity: 0.26,
      color: C.grey5,
      seed: 8,
    },
    ...jets,
    {
      kind: "glints",
      box: { min: v(fx - 1.2, bowl + 0.05, fz - 1.2), max: v(fx + 1.2, bowl + 0.05, fz + 1.2) },
      count: 34,
      pace: 3,
      seed: 9,
    },
    {
      kind: "ripples",
      on: [{ x: fx, z: fz, rx: 1.5, rz: 1.5, y: bowl + 0.04 }],
      count: 8,
      rate: 1.4,
      size: 0.5,
      seed: 10,
    },
    ...drips,
    // drops in the standing water in front, and wet stone that takes the light
    {
      kind: "ripples",
      on: PUDDLES.map(([x, w]) => ({ x, z: 13.4, rx: w * 0.36, rz: w * 0.09, y: 0.09 })),
      count: 7,
      rate: 0.45,
      size: 0.7,
      opacity: 0.4,
      seed: 11,
    },
    {
      kind: "glints",
      box: { min: v(-34, 0.07, -7.6), max: v(28, 0.07, 6.8) },
      count: 60,
      pace: 0.7,
      boost: 1.1,
      seed: 13,
    },
  ];
}

/**
 * The engine's falling things, begun a few units before the eye: its own box
 * reaches round behind it, and a flake at arm's length is a white tile.
 */
export function falling(...defs: Extract<FxDef, { kind: "drift" }>[]): Mover {
  const object = new THREE.Group();
  const focus = v(0, 0, 0);
  const look = v(0, 0, 0);
  for (const d of defs) {
    const o = buildEffect(d, () => {}).object as THREE.Points;
    (o.material as THREE.ShaderMaterial).uniforms.uFocus = { value: focus };
    object.add(o);
  }
  return {
    object,
    update: () => {
      rig.camera.getWorldDirection(look).setY(0).normalize();
      focus.copy(rig.camera.position).addScaledVector(look, 33).setY(0);
      // through the long lens of the clock's view the nearest layer would be tiles
      object.children[0]!.visible = !(rig.view && (rig.view.fov ?? 50) < 30);
    },
  };
}

/** Bud scales of the planes, a few petals from the gardens up the hill. */
export const petals = () =>
  falling({
    kind: "drift",
    colors: [C.brass2, C.green4, C.skin1, C.grey6],
    height: 13,
    count: 64,
    size: 0.08,
    fall: 0.75,
    sway: 0.7,
    carry: 1.1,
    tumble: true,
    seed: 41,
  });

/**
 * The engine's pigeons in darker feathers, a size larger, with shadows: from this
 * far off the plain ones are lost on the grey flags.
 */
export function pigeons(): Mover {
  const object = new THREE.Group();
  const flocks = (
    [
      { kind: "pigeons", at: on(COLUMN.x + 0.6, 0.04, -14.6), radius: 2.8, count: 15, seed: 7 },
      { kind: "pigeons", at: on(-30.5, 0.06, 0.6), radius: 1.9, count: 6, seed: 12 },
    ] satisfies FxDef[]
  ).map((d) => buildEffect(d, () => sfx("wings")));
  for (const f of flocks) {
    const [body, head, wing] = f.object.children as THREE.InstancedMesh[];
    for (const [mesh, ink, size] of [
      [body!, C.blue0, 1.5],
      [head!, C.ink3, 1.5],
      [wing!, C.grey4, 1.7],
    ] as const) {
      mesh.geometry.scale(size, size, size);
      mesh.material = toon(ink);
      mesh.castShadow = true;
    }
    object.add(f.object);
  }
  const lap = stopwatch();
  return {
    object,
    update: (t) => {
      const dt = lap(t);
      for (const f of flocks) f.update?.(t, dt);
    },
  };
}

/** Damp leaves on the stones: they lie still, and only a gust takes them on. */
export function wetLeaves(): Mover {
  const { object } = buildEffect(
    {
      kind: "litter",
      colors: [C.wood5, C.brass1, C.green3, C.wood4],
      box: { min: v(-34, 0.02, -7.8), max: v(30, 0.02, 5) },
      count: 34,
      size: 0.11,
      seed: 15,
    },
    () => {},
  );
  const carried = v(0, 0, 0);
  ((object as THREE.Points).material as THREE.ShaderMaterial).uniforms.uDrift = { value: carried };
  const lap = stopwatch();
  return {
    object,
    update: (t) => {
      carried.addScaledVector(wind.now, lap(t) * Math.min(1, wind.gust * 2));
    },
  };
}

// --------------------------------------------------------------------- Advent

/** The bloom round a lamp, to be hung in the lamp's own group so that it goes when the lamp does. */
export const bloom = (at: THREE.Vector3[], radius: number, strength: number, waver = 0.06, color: string = C.brass3) =>
  buildEffect({ kind: "halo", at, radius, strength, waver, color }, () => {}).object;

/**
 * The four flames of the wreath, and their light. A gust presses them down one
 * after another until they are nearly out; then they stand up again. None goes out.
 */
export function flames(at: readonly THREE.Vector3[]): Mover {
  const object = new THREE.Group();
  const hot = glow(C.brass3, 2.6);
  const core = glow(C.light, 3);
  const lit = at.map((p) => {
    const one = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.17, 0.5, 6).translate(0, 0.25, 0), hot);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.1, 0.24, 6).translate(0, 0.1, 0.09), core);
    one.add(outer, inner);
    one.position.copy(p);
    object.add(one);
    return one;
  });
  const middle = at.reduce((a, p) => a.add(p), v(0, 0, 0)).divideScalar(at.length);
  const light = new THREE.PointLight("#ffc27a", 30, 14, 1.5);
  light.position.copy(middle).add(v(0, 1.1, 0.5));
  object.add(light);
  // each flame feels the gust a little after the one before it
  const felt = at.map(() => 0);
  const lap = stopwatch();
  return {
    object,
    update: (t) => {
      const dt = lap(t);
      let all = 0;
      lit.forEach((f, i) => {
        felt[i]! += (Math.min(1, wind.gust * 2.4) - felt[i]!) * Math.min(1, dt * (2.6 - i * 0.5));
        const w = felt[i]!;
        const flicker = 0.5 * Math.sin(t * (7.3 + i) + i * 5) + 0.5 * Math.sin(t * (12.7 - i) + i);
        const high = Math.max(0.24, 1 - 0.68 * w + flicker * (0.1 + 0.12 * w));
        all += high;
        f.scale.set(0.85 + 0.15 * high, high, 0.85 + 0.15 * high);
        f.rotation.z = -0.9 * w - 0.07 * flicker;
        f.rotation.x = 0.06 * flicker;
      });
      light.intensity = 8 + 24 * (all / at.length);
    },
  };
}

/** Everyone who stands about in the cold, as faces: each breathes in his own time. */
export function breaths(faces: readonly (() => { at: THREE.Vector3; yaw: number } | null)[]): (t: number) => void {
  const count = faces.map(() => -1);
  return (t) => {
    if (rig.view) return;
    faces.forEach((face, i) => {
      const n = Math.floor(t / (3.7 + (i % 5) * 0.31) + i * 0.37);
      if (n === count[i]) return;
      const first = count[i] === -1;
      count[i] = n;
      const f = first ? null : face();
      if (f && f.at.distanceToSquared(rig.camera.position) < 48 * 48) breathe(f.at, f.yaw);
    });
  };
}

const POWDER = new THREE.Color(C.grey6).multiplyScalar(0.85);

/**
 * Now and then a bough of the tree lets go of its snow. A cushion slips, falls,
 * bursts on the snow below, and a veil of powder comes down after it.
 */
export function snowslide(x: number, z: number): Mover {
  const k = new Kit();
  for (const [dx, dy, r] of [
    [0, 0, 0.5],
    [-0.55, -0.06, 0.36],
    [0.5, -0.05, 0.38],
    [0.95, -0.1, 0.22],
    [-0.95, -0.1, 0.2],
  ] as const)
    k.sphere(r, dx, dy, 0, toon(C.grey6), { squash: [1.1, 0.68, 1] });
  const object = k.build();
  const foot = ground(x, z);
  const r = rng(24);
  const lap = stopwatch();
  let rest = 11;
  let age = 0;
  let sifted = 0;
  let a = 0;
  let [out, high] = [0, 0];
  const lay = () => {
    a = 0.6 + r() * 1.9;
    const tier = 1 + Math.floor(r() * 4);
    out = (1.85 - tier * 0.19) * 3 * 0.86;
    high = foot + (0.55 + tier * 0.62 + 0.28) * 3;
    age = 0;
    sifted = 0;
  };
  lay();
  return {
    object,
    update: (t) => {
      const dt = lap(t);
      rest -= dt;
      if (rest < 0 && (age > 0 || wind.gust > 0.12)) age += dt;
      // it slips for a second, then it is in the air
      const slip = Math.min(1, age / 1.1);
      const fall = Math.max(0, age - 1.1);
      const y = high - slip * slip * 0.7 - 1.5 * fall - 9 * fall * fall;
      // the boughs below stand out further: it goes down over them, not through them
      const skirt = 5.55 - Math.max(0, y - foot - 1.65) * 0.306;
      const far = out + (skirt + 0.7 - out) * slip * slip;
      object.position.set(x + Math.cos(a) * far, Math.max(y, foot), z + Math.sin(a) * far);
      object.rotation.set(0, Math.PI / 2 - a, 0);
      object.scale.setScalar(rest > 8 ? 0.001 : Math.min(1, (8 - rest) / 8));
      if (age > 0.7 && age > sifted) {
        sifted = age + 0.07;
        puff(
          object.position.clone().add(v((Math.random() - 0.5) * 1.8, 0.2, 0.3)),
          v(0.2, -1.2, 0.15),
          POWDER,
          0.3,
          1.6,
        );
      }
      if (y > foot + 0.1) return;
      for (let i = 0; i < 18; i++) {
        const b = i * 2.4;
        const s = 0.5 + (i % 4) * 0.5;
        puff(
          object.position.clone().add(v(Math.cos(b) * 0.4, 0.2, Math.sin(b) * 0.4)),
          v(Math.cos(b) * s, 0.8 + (i % 3) * 0.6, Math.sin(b) * s),
          POWDER,
          i % 3 ? 0.42 : 0.16,
          1 + (i % 4) * 0.2,
        );
      }
      rest = 26 + r() * 16;
      lay();
    },
  };
}

/** Where a stall's roof keeps the snow off. */
const roofs = (stalls: readonly (readonly [number, number])[]) =>
  stalls.map(([x, z]) => ({ minX: x - 2.9, maxX: x + 2.9, minZ: z - 2, maxZ: z + 2, top: ground(x, z) + 4.6 }));

/** A few flakes near the eye, and the fall itself behind them. */
export function snow(stalls: readonly (readonly [number, number])[]): Mover {
  const dry = roofs(stalls);
  const all = { kind: "drift", carry: 0.9, dry } as const;
  return falling(
    { ...all, colors: [C.grey6, C.light], height: 17, count: 110, size: 0.13, fall: 1.5, sway: 0.7, seed: 21 },
    {
      ...all,
      colors: [C.grey6, C.grey5, C.blue5],
      height: 26,
      count: 1000,
      size: 0.07,
      fall: 1.25,
      sway: 0.55,
      seed: 22,
    },
  );
}

function advent(stalls: readonly (readonly [number, number])[], pan: THREE.Vector3, pot: THREE.Vector3): FxDef[] {
  return [
    // the veil of snow over the hill; what falls nearer is in `snow`
    {
      kind: "drift",
      colors: [C.blue5, C.grey4, C.blue4],
      box: { min: v(-85, 2, -120), max: v(85, 48, -34) },
      count: 760,
      size: 0.1,
      fall: 1.1,
      sway: 0.5,
      carry: 0.8,
      seed: 23,
    },
    {
      kind: "plume",
      at: [pot],
      count: 16,
      height: 2.3,
      width: 0.7,
      size: 0.5,
      pace: 0.2,
      lean: 0.35,
      opacity: 0.42,
      color: C.grey6,
      seed: 24,
    },
    {
      kind: "plume",
      at: [pan],
      count: 10,
      height: 1.5,
      width: 0.5,
      size: 0.36,
      pace: 0.2,
      lean: -0.3,
      opacity: 0.2,
      color: C.grey5,
      seed: 25,
    },
    {
      kind: "plume",
      at: [v(-50, 27, -78), v(58, 27, -62), v(12, 27, -128), v(-26, 24, -150)],
      count: 22,
      height: 15,
      width: 2.6,
      size: 2.5,
      pace: 0.045,
      lean: 3,
      opacity: 0.3,
      color: C.grey4,
      boost: 0.6,
      seed: 26,
    },
    {
      kind: "halo",
      at: stalls.map(([x, z]) => on(x, 3.4, z + 1.4)),
      radius: 3,
      strength: 0.2,
      waver: 0.05,
      color: C.brass3,
      seed: 27,
    },
  ];
}

/** Air, wind and what is in it, for the set's definition. */
export function weather(
  night: null | { stalls: readonly (readonly [number, number])[]; pan: THREE.Vector3; pot: THREE.Vector3 },
): Pick<SetDef, "fx" | "wind" | "haze" | "cold" | "tread"> {
  if (night)
    return {
      wind: { x: 0.42, z: 0.12, gusty: 0.45 },
      haze: { color: "#3b4176", near: 40, far: 230, amount: 0.4 },
      cold: true,
      // only the ways through the garden and up the stair are swept
      tread: (x, z) => (x > -17 && x < 1 && z < -14 && z > STAIR.foot + 3 ? null : "snow"),
      fx: advent(night.stalls, night.pan, night.pot),
    };
  return {
    wind: { x: 1.1, z: -0.2, gusty: 1 },
    haze: { color: "#8f94b4", near: 46, far: 270, amount: 0.42, until: 208 },
    tread: (x, z) => (Math.sin(x * 0.9) * Math.sin(z * 1.1 + x * 0.3) > 0.45 && z > -9 ? "wet" : null),
    fx: april(),
  };
}
