/**
 * The crowd at the crossing: some three hundred people under umbrellas for about
 * twenty draw calls. Whoever is near is a cast body baked into one mesh and drawn
 * by instances; whoever is further off is a few boxes of the same colours. Every
 * position is a function of the clock and of the walking lights, so nothing has
 * to be simulated. OWNER: the Tokyo lane.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { toonGradient } from "../engine/materials";
import { makeCharacter, type Joint } from "../engine/models";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/layers";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { puff } from "../engine/effects";
import { wind } from "../engine/weather";
import { crowdStreak } from "./tokyo-street-textures";

type Gait = "stand" | "left" | "right";
const GAITS: Gait[] = ["stand", "left", "right"];

/** Clothes for a warm evening: a rig's coat colour is swapped for one of these. */
interface Look {
  who: CharacterId;
  recolor?: [string, string][];
  /** What the plain figure further off wears: top, legs or skirt, and which of the two. */
  top: string;
  legs: string;
  skirt?: boolean;
}

/** Office shirts without ties, summer dresses: nobody here wears a coat. */
const LOOKS: Look[] = [
  { who: "townman", recolor: [[C.blue1, C.grey6]], top: C.grey6, legs: C.ink4 },
  { who: "townwoman", top: C.red2, legs: C.red2, skirt: true },
  { who: "youth", recolor: [[C.green3, C.grey6]], top: C.grey6, legs: C.blue0 },
  { who: "townwoman", recolor: [[C.red2, C.grey6]], top: C.grey6, legs: C.grey6, skirt: true },
  { who: "townman", recolor: [[C.blue1, C.grey5]], top: C.grey5, legs: C.ink3 },
  { who: "youth", recolor: [[C.green3, C.blue4]], top: C.blue4, legs: C.ink4 },
  { who: "cabbie", recolor: [[C.wood3, C.grey6]], top: C.grey6, legs: C.ink3 },
  { who: "townwoman", recolor: [[C.red2, C.blue5]], top: C.blue5, legs: C.blue5, skirt: true },
  { who: "townwoman", recolor: [[C.red2, C.green4]], top: C.green4, legs: C.green4, skirt: true },
];

/** The clear vinyl kind first: half the umbrellas in Tokyo are that. */
const UMBRELLAS = ["vinyl", "vinyl", "vinyl", "vinyl", C.ink3, C.blue2, C.ink2, C.red4, C.grey5, C.brass2, C.dusk1];

// ---------------------------------------------------------------------------
// Bodies
// ---------------------------------------------------------------------------

interface Buffers {
  pos: number[];
  nor: number[];
  col: number[];
}

const buffers = (): Buffers => ({ pos: [], nor: [], col: [] });

function push(out: Buffers, geo: THREE.BufferGeometry, color: THREE.Color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    out.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    out.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    out.col.push(color.r, color.g, color.b);
  }
}

function finish(out: Buffers) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(out.nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(out.col, 3));
  g.computeBoundingSphere();
  return g;
}

/** A cast member's meshes flattened into one, mid-stride, one hand up on an umbrella. */
function body(look: Look, gait: Gait) {
  const c = makeCharacter(look.who, { pieces: true });
  const bend = (j: Joint, x: number) => c.joints[j]?.rotation.set(x, 0, 0);
  const s = gait === "left" ? 1 : gait === "right" ? -1 : 0;
  bend("thighL", -0.42 * s);
  bend("thighR", 0.42 * s);
  bend("shinL", gait === "right" ? 0.6 : 0.05);
  bend("shinR", gait === "left" ? 0.6 : 0.05);
  bend("upperArmL", 0.32 * s);
  bend("foreArmL", -0.2);
  bend("upperArmR", -0.55);
  bend("foreArmR", -1.6);
  c.root.updateMatrixWorld(true);
  const swaps = new Map(
    (look.recolor ?? []).map(([from, to]) => [new THREE.Color(from).getHex(), new THREE.Color(to)]),
  );
  const out = buffers();
  c.root.traverseVisible((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const own = (mesh.material as THREE.MeshToonMaterial).color ?? new THREE.Color(C.grey2);
    // the rig's attributes are packed: read them back as plain floats
    const src = mesh.geometry;
    const plain = new THREE.BufferGeometry();
    for (const name of ["position", "normal"]) {
      const a = src.getAttribute(name);
      const data = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) data[i * 3 + k] = a.getComponent(i, k);
      plain.setAttribute(name, new THREE.BufferAttribute(data, 3));
    }
    plain.setIndex(src.index);
    plain.applyMatrix4(mesh.matrixWorld);
    push(out, plain, swaps.get(own.getHex()) ?? own);
  });
  return finish(out);
}

/** The same person from forty paces: seven boxes, no more. */
function plainBody(look: Look, gait: Gait) {
  const out = buffers();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, tilt = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, -h / 2, 0);
    g.rotateX(tilt);
    g.translate(x, y + h, z);
    push(out, g, new THREE.Color(c));
  };
  const s = gait === "left" ? 1 : gait === "right" ? -1 : 0;
  const skin = C.skin0;
  for (const side of [-1, 1]) box(0.24, 1.5, 0.27, side * 0.16, 0, 0, look.skirt ? skin : look.legs, side * s * 0.42);
  if (look.skirt) {
    const g = new THREE.CylinderGeometry(0.3, 0.5, 1.0, 7);
    g.translate(0, 1.2, 0);
    push(out, g, new THREE.Color(look.legs));
  }
  box(0.68, 1.05, 0.4, 0, 1.45, 0, look.top);
  box(0.18, 0.95, 0.22, -0.43, 1.5, 0, look.top, 0.32 * s);
  box(0.18, 0.5, 0.22, 0.43, 1.95, 0.04, look.top, -0.5);
  box(0.16, 0.2, 0.5, 0.36, 1.85, 0.26, skin);
  box(0.34, 0.46, 0.38, 0, 2.58, 0.02, skin);
  box(0.4, 0.26, 0.44, 0, 2.86, -0.03, look.skirt ? C.wood1 : C.ink2);
  if (look.skirt) box(0.4, 0.4, 0.14, 0, 2.5, -0.2, C.wood1);
  return finish(out);
}

/** An open umbrella over a figure at the origin. Its colour comes from the instance. */
export function umbrellaGeometry() {
  const out = buffers();
  const white = new THREE.Color("#ffffff");
  const shade = new THREE.Color("#c4c4cc");
  const canopy = new THREE.ConeGeometry(0.98, 0.42, 8, 1, true);
  canopy.translate(-0.12, 3.55, 0.12);
  push(out, canopy, white);
  // a paler rib or two, so that it reads as cloth over wire
  const rim = new THREE.CylinderGeometry(0.99, 0.94, 0.07, 8, 1, true);
  rim.translate(-0.12, 3.32, 0.12);
  push(out, rim, shade);
  const tip = new THREE.BoxGeometry(0.06, 0.16, 0.06);
  tip.translate(-0.12, 3.82, 0.12);
  push(out, tip, shade);
  const shaft = new THREE.BoxGeometry(0.05, 1.6, 0.05);
  shaft.translate(-0.16, 2.65, 0.3);
  push(out, shaft, shade);
  return finish(out);
}

/** The same, turned inside out by the wind: a tulip on a stick. */
function blownGeometry() {
  const out = buffers();
  const tulip = new THREE.CylinderGeometry(0.72, 0.1, 0.75, 8, 1, true);
  tulip.translate(-0.12, 3.78, 0.12);
  push(out, tulip, new THREE.Color("#e4e4ea"));
  const shaft = new THREE.BoxGeometry(0.05, 1.7, 0.05);
  shaft.translate(-0.16, 2.65, 0.3);
  push(out, shaft, new THREE.Color("#c4c4cc"));
  return finish(out);
}

// ---------------------------------------------------------------------------
// Instances
// ---------------------------------------------------------------------------

const turn = new THREE.Matrix4();
const put = new THREE.Matrix4();
const axis = new THREE.Vector3();
const size = new THREE.Vector3();

/** A mesh whose instances are written afresh each frame. */
class Pool {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, size: number, tinted: boolean, outline = true) {
    this.mesh = new THREE.InstancedMesh(geo, mat, size);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (tinted) {
      this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(size * 3).fill(1), 3);
      this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    if (!outline) this.mesh.layers.set(NO_OUTLINE);
  }
  begin() {
    this.n = 0;
  }
  add(x: number, y: number, z: number, yaw: number, s: number, tint?: THREE.Color) {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    const a = this.mesh.instanceMatrix.array as Float32Array;
    const o = this.n * 16;
    const c = Math.cos(yaw) * s;
    const k = Math.sin(yaw) * s;
    a[o] = c;
    a[o + 1] = 0;
    a[o + 2] = -k;
    a[o + 3] = 0;
    a[o + 4] = 0;
    a[o + 5] = s;
    a[o + 6] = 0;
    a[o + 7] = 0;
    a[o + 8] = k;
    a[o + 9] = 0;
    a[o + 10] = c;
    a[o + 11] = 0;
    a[o + 12] = x;
    a[o + 13] = y;
    a[o + 14] = z;
    a[o + 15] = 1;
    if (tint && this.mesh.instanceColor) tint.toArray(this.mesh.instanceColor.array, this.n * 3);
    this.n++;
  }
  /** As `add`, but leaning by `tilt` round the horizontal (ax, az), from the hand that holds it. */
  lean(
    x: number,
    z: number,
    yaw: number,
    s: number,
    tint: THREE.Color,
    ax: number,
    az: number,
    tilt: number,
    lift: number,
  ) {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    const hand = 2.1;
    turn.makeRotationAxis(axis.set(ax, 0, az), tilt);
    turn.setPosition(x, (hand + lift) * s, z);
    put.makeRotationY(yaw).setPosition(0, -hand * s, 0);
    put.scale(size.setScalar(s));
    turn.multiply(put).toArray(this.mesh.instanceMatrix.array, this.n * 16);
    if (this.mesh.instanceColor) tint.toArray(this.mesh.instanceColor.array, this.n * 3);
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Where they go
// ---------------------------------------------------------------------------

/** A patch of ground: x0, x1, z0, z1. */
export type Patch = readonly [number, number, number, number];

/** People who wait in one patch and walk to another when the lamps are green, and back at the next. */
export interface Wave {
  a: Patch;
  b: Patch;
  n: number;
}

/** People on their way along a line, over and over, without regard to the lamps. */
export interface Stream {
  from: readonly [number, number];
  to: readonly [number, number];
  /** How far to either side of the line they spread. */
  spread: number;
  n: number;
}

export interface Lights {
  cycle: number;
  /** Seconds of the cycle in which people may set off. */
  leave: number;
}

interface Person {
  look: number;
  brolly: THREE.Color | "vinyl" | null;
  size: number;
  speed: number;
  phase: number;
  /** How badly the wind serves them, 0..1. */
  luck: number;
  aside: number;
  at: (t: number, p: Person) => readonly [x: number, z: number, yaw: number, gone: number, moving: boolean];
}

const VINYL = new THREE.Color(C.blue5);
const WET = new THREE.Color(C.blue5).multiplyScalar(0.9);
const drop = new THREE.Vector3();
const fly = new THREE.Vector3();

export function makeCrowd(plan: {
  lights: Lights;
  waves: Wave[];
  streams: Stream[];
  /** Standing about: x, z, yaw. */
  still: (readonly [number, number, number])[];
  /** Somebody to talk to: umbrellas over them are seen through. */
  spoken: { x: number; z: number }[];
}) {
  const r = rng(808);
  const people: Person[] = [];
  const person = (at: Person["at"], bare = 0.07): Person => {
    const u = UMBRELLAS[Math.floor(r() * UMBRELLAS.length)]!;
    return {
      look: Math.floor(r() * LOOKS.length),
      brolly: r() < bare ? null : u === "vinyl" ? "vinyl" : new THREE.Color(u),
      size: 0.92 + r() * 0.12,
      speed: 3.0 + r() * 1.3,
      phase: r() * 4,
      luck: r(),
      aside: 0,
      at,
    };
  };
  const inside = ([x0, x1, z0, z1]: Patch) => [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)] as const;
  const { cycle, leave } = plan.lights;
  for (const w of plan.waves)
    for (let i = 0; i < w.n; i++) {
      const a = inside(w.a);
      const b = inside(w.b);
      const delay = r() * leave;
      const odd = r() < 0.5 ? 1 : 0;
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      const there = Math.atan2(dx, dz);
      people.push(
        person((t, p) => {
          const n = Math.floor(t / cycle);
          const back = (n + odd) % 2 === 1;
          const gone = Math.min(len, Math.max(0, (t - n * cycle - delay) * p.speed));
          const u = back ? 1 - gone / len : gone / len;
          const moving = gone > 0 && gone < len;
          // standing, they face the way they will go next
          const out = back ? there + Math.PI : there;
          return [a[0] + dx * u, a[1] + dz * u, gone < len ? out : out + Math.PI, gone, moving];
        }),
      );
    }
  for (const s of plan.streams)
    for (let i = 0; i < s.n; i++) {
      const dx = s.to[0] - s.from[0];
      const dz = s.to[1] - s.from[1];
      const len = Math.hypot(dx, dz);
      const back = i % 2 === 1;
      const start = ((i + r()) / s.n) * len;
      // everybody keeps to the left
      const off = (0.15 + r() * 0.85) * s.spread * (back ? 1 : -1);
      const nx = (-dz / len) * off;
      const nz = (dx / len) * off;
      const yaw = Math.atan2(dx, dz) + (back ? Math.PI : 0);
      people.push(
        person((t, p) => {
          const gone = (start + t * p.speed * 0.85) % len;
          const u = back ? 1 - gone / len : gone / len;
          return [s.from[0] + dx * u + nx, s.from[1] + dz * u + nz, yaw, gone, true];
        }),
      );
    }
  for (const [x, z, yaw] of plan.still) people.push(person(() => [x, z, yaw, 0, false] as const, 0.2));

  const skin = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  const cloth = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: toonGradient(),
    side: THREE.DoubleSide,
    emissive: C.ink3,
  });
  const vinyl = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: toonGradient(),
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
    emissive: C.blue0,
  });
  const ghost = vinyl.clone();
  ghost.opacity = 0.14;
  const dark = new THREE.MeshBasicMaterial({ color: C.ink1, transparent: true, opacity: 0.5, depthWrite: false });
  const wet = new THREE.MeshBasicMaterial({
    map: crowdStreak(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const all: Pool[] = [];
  const pool = (...args: ConstructorParameters<typeof Pool>) => {
    const p = new Pool(...args);
    all.push(p);
    return p;
  };
  const near = LOOKS.map((l) => GAITS.map((g) => pool(body(l, g), skin, 40, false)));
  const far = LOOKS.map((l) => GAITS.map((g) => pool(plainBody(l, g), skin, 90, false)));
  const top = umbrellaGeometry();
  const painted = pool(top, cloth, 400, true);
  const clear = pool(top, vinyl, 400, true);
  const faint = pool(top, ghost, 80, true, false);
  const blown = pool(blownGeometry(), cloth, 60, true);
  const flat = (w: number, d: number, dz: number) => {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, dz);
    return g;
  };
  const blob = new THREE.CircleGeometry(0.62, 9);
  blob.rotateX(-Math.PI / 2);
  const shadows = pool(blob, dark, 520, false, false);
  const streaks = pool(flat(1.5, 4.6, 2.7), wet, 520, true, false);

  const group = new THREE.Group();
  for (const p of all) group.add(p.mesh);

  /** Where the line of sight to somebody passes, `dz` on the near side of him. */
  const line = (at: { x: number; z: number }, dz: number) => {
    const eye = rig.camera.position;
    const far = eye.z - at.z;
    return dz <= 0 || far < 12 ? at.x : at.x + ((eye.x - at.x) * dz) / far;
  };
  /** An umbrella nearer the camera than somebody covers him; how much nearer depends on how low it looks. */
  const covers = (x: number, z: number, at: { x: number; z: number }) =>
    Math.abs(x - line(at, z - at.z)) < 1.9 && z - at.z > -0.6 && z - at.z < 8.5;
  const hides = (x: number, z: number) => covers(x, z, rig.target) || plan.spoken.some((s) => covers(x, z, s));
  const glint = new THREE.Color();

  /** Umbrellas near enough for the drops on them to be seen. */
  const wetTops: number[] = [];
  let due = 0;
  const update = (t: number, dt: number) => {
    for (const p of all) p.begin();
    wetTops.length = 0;
    // the wind's way on the ground, and what turns an umbrella into it
    const blows = Math.hypot(wind.now.x, wind.now.z) || 1;
    const ax = -wind.now.z / blows;
    const az = wind.now.x / blows;
    // close to, people are people; further off they are colours under umbrellas
    const eye = rig.view ? rig.view.pos : rig.target;
    const reach = rig.view ? 40 : 27;
    const lens = rig.camera.position;
    for (const p of people) {
      const [px, z, yaw, gone, moving] = p.at(t + 100, p);
      // nobody walks through the detective, or stands between him and the camera:
      // they step aside, giving him a long berth on the near side
      const dz = z - rig.target.z;
      const dx = px - (rig.view ? rig.target.x : line(rig.target, dz));
      const k = dz > 0 ? dz / 10.5 : dz / 1.6;
      const room = Math.abs(k) < 1 ? 1.95 * Math.sqrt(1 - k * k) : 0;
      const want = Math.abs(dx) < room ? (dx < 0 ? -1 : 1) * (room - Math.abs(dx)) : 0;
      p.aside += (want - p.aside) * (1 - Math.exp(-7 * dt));
      const x = px + p.aside;
      const gait = !moving ? 0 : Math.floor(gone / 0.82 + p.phase) % 2 ? 1 : 2;
      const close = Math.hypot(x - eye.x, z - eye.z) < reach;
      (close ? near : far)[p.look]![gait]!.add(x, 0, z, yaw, p.size);
      shadows.add(x, 0.03, z, 0, p.size);
      // what shines in the wet runs toward the eye
      const slant = lens.z > z + 3 ? Math.atan2(lens.x - x, lens.z - z) : 0;
      if (p.brolly) {
        const tint = p.brolly === "vinyl" ? VINYL : p.brolly;
        // held into the wind; in a gust the unlucky are pulled the other way, arm out,
        // and for some the ribs go
        const shake = 0.6 + 0.4 * Math.sin(t * (5 + p.luck * 3) + p.phase * 9);
        const caught = p.luck > 0.78 && wind.gust > 0.35;
        const tilt = caught ? -0.75 * wind.gust * shake : 0.05 + 0.52 * wind.gust * shake;
        const over = p.luck > 0.9 && wind.gust > 0.55;
        const which = hides(x, z) ? faint : over ? blown : p.brolly === "vinyl" ? clear : painted;
        which.lean(x, z, yaw, p.size, tint, ax, az, tilt, caught ? 0.35 * wind.gust * shake : 0);
        if (which !== faint && Math.abs(x - eye.x) < 16 && Math.abs(z - eye.z) < 13) wetTops.push(x, z);
        streaks.add(x, 0.035, z, slant, 1, glint.copy(tint).multiplyScalar(0.16));
      } else streaks.add(x, 0.035, z, slant, 1, glint.set(LOOKS[p.look]!.top).multiplyScalar(0.1));
    }
    for (const p of all) p.end();
    // drops bursting on the cloth, and running off the rim
    due = Math.min(2, due + dt * 22);
    while (due > 1) {
      due--;
      if (!wetTops.length) continue;
      const i = Math.floor(Math.random() * (wetTops.length / 2)) * 2;
      const a = Math.random() * 6.283;
      const rim = Math.random() < 0.45;
      const d = rim ? 0.98 : Math.random() * 0.8;
      drop.set(wetTops[i]! + Math.cos(a) * d, rim ? 3.25 : 3.72 - d * 0.42, wetTops[i + 1]! + Math.sin(a) * d);
      if (rim) puff(drop, fly.set(0, -5.5, 0), WET, 0.06, 0.55);
      else puff(drop, fly.set(Math.cos(a) * 0.5, 1.3, Math.sin(a) * 0.5), WET, 0.06, 0.22);
    }
  };
  update(0, 1);
  return { group, update, count: people.length };
}
