/**
 * Jókai tér: the small movements the engine's effects have no kind for. Meltwater
 * off the eaves, leaves chased down the slanting channel, cloth and signs that
 * swell with the one wind of engine/weather.ts, and the breath of people who
 * are part of the set.
 */
import * as THREE from "three";
import { breathe } from "../engine/effects";
import { Kit } from "../engine/kit";
import { NO_OUTLINE } from "../engine/layers";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";
import type { Mover } from "./pecs-centre-parts";
import type { Ground } from "./square-fronts";

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p = new THREE.Vector3();
const s = new THREE.Vector3();

function many(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, outlined = false) {
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  if (!outlined) mesh.layers.set(NO_OUTLINE);
  return mesh;
}

/**
 * The thaw: a drop gathers at the eaves, falls, and leaves a ring where it lands.
 * Each place keeps its own slow time, some of them pausing for a while.
 */
export function meltwater(from: readonly Ground[], eaves: number, seed: number): Mover {
  const r = rng(seed);
  const drops = from.map((at) => ({ ...at, every: 1.9 + r() * 3.4, off: r() * 9, lazy: r() * 6.28 }));
  const bright = new THREE.Color(C.blue5).multiplyScalar(1.5);
  const drop = many(
    new THREE.BoxGeometry(0.09, 0.4, 0.09),
    new THREE.MeshBasicMaterial({ color: bright }),
    drops.length,
  );
  const rings = many(
    new THREE.RingGeometry(0.6, 1, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: bright, transparent: true, opacity: 0.7, depthWrite: false }),
    drops.length,
  );
  const object = new THREE.Group();
  object.add(drop, rings);
  const fall = Math.sqrt((2 * eaves) / 17);
  q.identity();
  return {
    object,
    update: (t) => {
      q.identity();
      for (const [i, d] of drops.entries()) {
        const u = (t + d.off) % d.every;
        const at = Math.sin(t * 0.13 + d.lazy) > -0.5;
        const falling = at && u < fall;
        const since = at ? (u - fall) / 0.55 : 2;
        drop.setMatrixAt(i, m.compose(p.set(d.x, eaves - 8.5 * u * u, d.z), q, s.setScalar(falling ? 1 : 0)));
        const wide = since >= 0 && since < 1 ? 0.12 + since * 0.42 : 0;
        rings.setMatrixAt(i, m.compose(p.set(d.x, 0.06, d.z), q, s.set(wide, 1, wide)));
      }
      drop.instanceMatrix.needsUpdate = true;
      rings.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Last year's leaves in the dry channel: a gust drives them along the cut and heaps them lower down. */
export function runningLeaves(head: Ground, mouth: Ground, count: number, seed: number): Mover {
  const r = rng(seed);
  const len = Math.hypot(mouth.x - head.x, mouth.z - head.z);
  const dir = new THREE.Vector3((mouth.x - head.x) / len, 0, (mouth.z - head.z) / len);
  const all = Array.from({ length: count }, () => [r(), r(), r()] as const);
  const mesh = many(new THREE.BoxGeometry(0.2, 0.03, 0.14), toon("#ffffff"), count);
  const inks = [C.wood5, C.brass1, C.wood4, C.wood6].map((c) => new THREE.Color(c));
  all.forEach((_, i) => mesh.setColorAt(i, inks[i % inks.length]!));
  return {
    object: mesh,
    update: () => {
      const gone = wind.drift.dot(dir);
      for (const [i, [a, b, c]] of all.entries()) {
        const way = a * len + Math.max(0, gone) * (0.25 + 0.6 * b);
        const u = way % len;
        const hop = Math.abs(Math.sin(way * (0.8 + c) + a * 9)) * wind.gust;
        e.set(hop * 2, way * (0.4 + b) + a * 20, hop);
        const shown = Math.min(1, u * 2, (len - u) * 2);
        m.compose(
          p.set(head.x + dir.x * u, 0.07 + hop * 0.5, head.z + dir.z * u + (c - 0.5) * 0.3),
          q.setFromEuler(e),
          s.setScalar(shown),
        );
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A striped valance along a wall: each strip of the cloth lifts a moment after its neighbour. */
export function valance(at: THREE.Vector3, yaw: number, w: number, h: number, inks: [string, string]): Mover {
  const n = Math.round(w / 0.34);
  const wide = w / n;
  const cloth = many(new THREE.BoxGeometry(wide, h, 0.05).translate(0, -h / 2, 0), toon("#ffffff"), n, true);
  const pair = inks.map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) cloth.setColorAt(i, pair[i % 2]!);
  cloth.position.copy(at);
  cloth.rotation.y = yaw;
  return {
    object: cloth,
    update: (t) => {
      for (let i = 0; i < n; i++) {
        const lift =
          0.04 + 0.03 * Math.sin(t * 1.3 + i * 0.35) + wind.gust * (0.4 + 0.22 * Math.sin(t * 5.2 - i * 0.42));
        e.set(-lift, 0, 0);
        m.compose(p.set((i + 0.5) * wide - w / 2, 0, 0), q.setFromEuler(e), s.set(1, i % 2 ? 1 : 0.9, 1));
        cloth.setMatrixAt(i, m);
      }
      cloth.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Something that hangs from `at` and swings about its own x or z axis; `much` in radians at the height of a gust. */
export function hanging(
  at: THREE.Vector3,
  yaw: number,
  axis: "x" | "z",
  much: number,
  seed: number,
  build: (k: Kit) => void,
): Mover {
  const k = new Kit();
  build(k);
  const swing = k.build();
  const object = new THREE.Group();
  object.position.copy(at);
  object.rotation.y = yaw;
  object.add(swing);
  return {
    object,
    update: (t) => {
      const calm = 0.03 * Math.sin(t * 1.1 + seed);
      swing.rotation[axis] = calm + much * wind.gust * (0.45 + 0.55 * Math.sin(t * 2.9 + seed * 2));
    },
  };
}

/** Breath for the people a set has built in: `face` is at the mouth, `yaw` the way it looks. */
export function breaths(faces: () => readonly { face: THREE.Vector3; yaw: number }[]): Mover {
  let last = -1;
  return {
    object: new THREE.Group(),
    update: (t) => {
      // one after another, everyone about every four seconds
      const list = faces();
      const beat = Math.floor((t / 4.2) * list.length);
      if (beat === last || list.length === 0) return;
      last = beat;
      const who = list[beat % list.length]!;
      breathe(who.face, who.yaw);
    },
  };
}
