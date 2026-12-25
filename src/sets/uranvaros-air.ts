/**
 * What the wind and the hour do in Uránváros: crowns, lamps, washing and a cloth
 * valance that all swell with the one gust of `engine/weather.ts`, a plastic bag
 * that crosses the square, leaves that lie still between gusts, and windows that
 * light up one after another.
 */
import * as THREE from "three";
import type { FxDef } from "../core/types";
import { breathe, buildEffect, puff } from "../engine/effects";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { toon, toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { wind } from "../engine/weather";
import * as P from "./pecs-centre-parts";
import * as U from "./uranvaros-parts";
import * as T from "./uranvaros-textures";

const m4 = new THREE.Matrix4();
const pos = new THREE.Vector3();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();
const size = new THREE.Vector3();

/** A tree in the current frame of `k` whose crown gives with the wind; the trunk stays in `k`. */
export function swayingTree(k: Kit, h: number, seed: number, bark?: string): P.Mover {
  const crown = new Kit();
  const fork = U.bareTree(k, h, seed, bark, crown);
  const object = crown.build();
  object.position.copy(k.here(fork.x, fork.y, fork.z));
  return {
    object,
    update: (t) => {
      const lean = 0.006 + 0.04 * wind.gust;
      const shiver = (0.004 + 0.016 * wind.gust) * Math.sin(t * (1.9 + (seed % 5) * 0.17) + seed);
      object.rotation.z = -lean - shiver;
      object.rotation.x = 0.6 * shiver - lean * 0.25;
    },
  };
}

/** Copies of one thing standing at `places`, rocking about their feet, each in its own time. */
export function rocking(thing: THREE.Group, places: readonly (readonly [number, number])[], scale: number): P.Mover {
  const object = new THREE.Group();
  const copies = (thing.children as THREE.Mesh[]).map((mesh) => {
    const copy = new THREE.InstancedMesh(mesh.geometry, mesh.material, places.length);
    copy.castShadow = mesh.castShadow;
    copy.receiveShadow = mesh.receiveShadow;
    copy.frustumCulled = false;
    object.add(copy);
    return copy;
  });
  return {
    object,
    update: (t) => {
      for (const [i, [x, z]] of places.entries()) {
        const shake = Math.sin(t * 3.1 + x) * (0.0015 + 0.007 * wind.gust);
        euler.set(shake * 0.5, 0, -0.008 * wind.gust - shake);
        m4.compose(pos.set(x, 0, z), quat.setFromEuler(euler), size.setScalar(scale));
        for (const copy of copies) copy.setMatrixAt(i, m4);
      }
      for (const copy of copies) copy.instanceMatrix.needsUpdate = true;
    },
  };
}

export interface Cloth {
  /** Middle of the edge it hangs from. */
  at: THREE.Vector3;
  w: number;
  h: number;
  ink: string;
}

/** Pieces of cloth on a line. `loose` is how far the height of a gust lifts them, in radians. */
export function hanging(cloths: readonly Cloth[], loose: number): P.Mover {
  const box = new THREE.BoxGeometry(1, 1, 0.06).translate(0, -0.5, 0);
  const object = new THREE.InstancedMesh(
    box,
    new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: toonGradient() }),
    cloths.length,
  );
  object.frustumCulled = false;
  object.receiveShadow = true;
  for (const [i, c] of cloths.entries()) object.setColorAt(i, new THREE.Color(c.ink));
  return {
    object,
    update: (t) => {
      for (const [i, c] of cloths.entries()) {
        // the gust runs along the line, so the next piece follows a moment later
        const wave = Math.sin(t * 4.2 - c.at.x * 1.1) * 0.5 + Math.sin(t * 2.3 + i) * 0.5;
        const lift = Math.max(0, wind.gust * (0.6 + 0.4 * wave) + 0.05 * wave);
        euler.set(-loose * lift, 0, 0.12 * loose * lift);
        m4.compose(c.at, quat.setFromEuler(euler), size.set(c.w, c.h, 1));
        object.setMatrixAt(i, m4);
      }
      object.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * The engine's leaves, but carried by the gusts alone: `wind.drift` also counts the
 * calm between them, in which leaves on the ground lie still.
 */
export function leaves(def: Extract<FxDef, { kind: "litter" }>): P.Mover {
  const { object } = buildEffect(def, () => {});
  const carried = new THREE.Vector3();
  const mat = (object as THREE.Points).material as THREE.ShaderMaterial;
  mat.uniforms.uDrift = { value: carried };
  let last = 0;
  return {
    object,
    update: (t) => {
      const dt = Math.min(0.05, Math.max(0, t - last));
      last = t;
      carried.addScaledVector(wind.now, dt * Math.min(1, wind.gust * 2.2));
    },
  };
}

/**
 * A carrier bag, the small event of the place: it lies on the paving, a gust fills
 * it and takes it across the square; when the wind drops it comes down again.
 * It crosses from `x0` to `x1` at depth `z`, and settles only where `free` allows.
 */
export function carrierBag(x0: number, x1: number, z: number, free: (x: number) => boolean): P.Mover {
  const k = new Kit();
  const film = toon(C.grey6);
  k.taper(0.5, 0.62, 0.34, [0.72, 0.5], 0, -0.3, 0, film);
  for (const s of [-1, 1]) k.box(0.1, 0.3, 0.3, s * 0.24, 0.3, 0, film, { rot: [0, 0, s * 0.35] });
  k.box(0.34, 0.2, 0.03, 0, -0.1, 0.24, toon(C.red4), { cast: false });
  const object = k.build();
  let x = x0 + (x1 - x0) * 0.42;
  let y = 0.2;
  let turn = 0;
  let last = 0;
  return {
    object,
    update: (t) => {
      const dt = Math.min(0.05, Math.max(0, t - last));
      last = t;
      const fill = Math.max(0, wind.gust - 0.18) * 1.2;
      const aloft = fill > 0 || !free(x) ? Math.max(0.28, fill) : 0;
      const high = aloft > 0 ? 0.5 + aloft * (3 + 1.4 * Math.sin(t * 1.3)) : 0.2;
      y += (high - y) * Math.min(1, dt * (high > y ? 1.5 : 0.9));
      const flying = Math.min(1, (y - 0.2) * 2);
      x += dt * flying * (1.2 + wind.now.x * 1.1);
      turn += dt * flying * (1.4 + 2.2 * wind.gust);
      // it comes round again from beyond the frame
      if (x > x1) x = x0;
      object.position.set(x, y, z + Math.sin(x * 0.13) * 1.6);
      object.rotation.set(flying * Math.sin(turn * 1.7) * 0.8, turn, flying * Math.sin(turn * 1.1) * 0.9);
      object.scale.set(1, 0.45 + 0.55 * flying, 1);
    },
  };
}

export interface Pane {
  at: THREE.Vector3;
  w: number;
  h: number;
}

/** Windows that light up one by one as the afternoon goes; now and then one goes dark again. */
export function eveningWindows(panes: readonly Pane[], every: number): P.Mover {
  const object = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), P.unlit(T.litPane(), 1.1), panes.length);
  object.frustumCulled = false;
  object.layers.set(NO_OUTLINE);
  let since = -1;
  let shown = -1;
  return {
    object,
    update: (t) => {
      if (since < 0) since = t;
      const step = Math.floor((t - since) / every);
      if (step === shown) return;
      shown = step;
      for (const [i, p] of panes.entries()) {
        const lit = step >= i + 1 && (step + i * 5) % 23 !== 0;
        m4.compose(p.at, quat.identity(), lit ? size.set(p.w, p.h, 1) : size.setScalar(0));
        object.setMatrixAt(i, m4);
      }
      object.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Breath of those who are only part of the set: `where` gives mouth and way they face. */
export function breathing(where: readonly (() => { x: number; y: number; z: number; yaw: number })[]) {
  const turn = where.map(() => -1);
  return (t: number) => {
    for (const [i, face] of where.entries()) {
      const n = Math.floor(t / 3.7 + i * 0.37);
      if (n === turn[i]) continue;
      turn[i] = n;
      const f = face();
      breathe(pos.set(f.x, f.y, f.z), f.yaw);
    }
  };
}

const SOOT = new THREE.Color(C.grey4).multiplyScalar(0.8);
/** One puff of a cold diesel, somewhere about the tail pipe at (x, y, z). */
export function exhaust(x: number, y: number, z: number) {
  const r = Math.random;
  pos.set(x + (r() - 0.3) * 1.4, y + r() * 0.5, z + (r() - 0.5) * 1.2);
  puff(
    pos,
    size.set(0.4 + 1.2 * r(), 0.3 + 0.8 * r(), 0.8 * (r() - 0.5)),
    SOOT,
    0.4 + r() * r() * 1.1,
    1.2 + 1.8 * r(),
  );
}
