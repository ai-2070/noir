/**
 * What moves in the air of Alfi Bey Street and is not one of the engine's own
 * effects: washing on its lines, the flock from the pigeon loft, and the lamps
 * that come on one after another as the evening draws in.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildEffect } from "../engine/effects";
import { glow, toonGradient } from "../engine/materials";
import { C } from "../engine/palette";
import { rng } from "../engine/textures";
import { wind } from "../engine/weather";

const smooth = (x: number) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

// ------------------------------------------------------------------ cloth
const cloths = new Map<string, THREE.MeshToonMaterial>();
/** The ink of a thing that hangs: `loosen` finds it again by this material. */
export function cloth(color: string) {
  let m = cloths.get(color);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() });
    cloths.set(color, m);
  }
  return m;
}

/** Vertices of one box as the Kit makes them. */
const BOX = 36;

/**
 * Takes every box of `cloth` out of a built Kit and puts them in one mesh whose
 * hems swing. Each hangs from its own top edge; they swing away from the walls
 * behind them, that is to the north and to the east, and so does the wind.
 */
export function loosen(group: THREE.Group) {
  const geos: THREE.BufferGeometry[] = [];
  const ours = new Set<THREE.Material>(cloths.values());
  for (const o of [...group.children]) {
    const mesh = o as THREE.Mesh;
    if (!ours.has(mesh.material as THREE.Material)) continue;
    const g = mesh.geometry;
    const c = (mesh.material as THREE.MeshToonMaterial).color;
    const n = g.getAttribute("position").count;
    g.setAttribute(
      "color",
      new THREE.BufferAttribute(
        new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]!),
        3,
      ),
    );
    g.deleteAttribute("uv");
    geos.push(g);
    group.remove(mesh);
  }
  const all = mergeGeometries(geos, false)!;
  const pos = (all.getAttribute("position") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  const nor = all.getAttribute("normal");
  const rest = pos.array.slice();
  const n = pos.count;
  const hang = new Float32Array(n);
  const way = new Float32Array(n);
  const phase = new Float32Array(n);
  const box = new THREE.Box3();
  const p = new THREE.Vector3();
  for (let b = 0; b < n; b += BOX) {
    box.makeEmpty();
    for (let i = b; i < b + BOX; i++) box.expandByPoint(p.fromBufferAttribute(pos, i));
    // the last two faces of a box look along its own z, the thin way of the cloth
    const facesX = Math.abs(nor.getX(b + BOX - 1)) > 0.7;
    for (let i = b; i < b + BOX; i++) {
      hang[i] = box.max.y - pos.getY(i);
      way[i] = facesX ? 1 : 0;
      phase[i] = box.min.x * 0.55 + box.min.z * 0.4 + box.min.y;
    }
  }
  all.computeBoundingSphere();
  all.boundingSphere!.radius += 2;
  const mesh = new THREE.Mesh(
    all,
    new THREE.MeshToonMaterial({ color: C.grey6, vertexColors: true, gradientMap: toonGradient() }),
  );
  (mesh.material as THREE.MeshToonMaterial).color.set("#ffffff");
  mesh.castShadow = mesh.receiveShadow = true;
  const at = pos.array as Float32Array;
  return {
    object: mesh as THREE.Object3D,
    sway(t: number) {
      for (let i = 0; i < n; i++) {
        const h = hang[i]!;
        if (h < 0.02) continue;
        const f = phase[i]!;
        const a =
          0.05 +
          0.04 * Math.sin(t * 1.1 + f) +
          wind.gust * (0.34 + 0.16 * Math.sin(t * 3.1 + f) - 0.1 * Math.sin(t * 5.3 + f + h * 2));
        const out = Math.sin(a) * h;
        if (way[i]) at[i * 3] = rest[i * 3]! - out;
        else at[i * 3 + 2] = rest[i * 3 + 2]! + out;
        at[i * 3 + 1] = rest[i * 3 + 1]! + h * (1 - Math.cos(a));
      }
      pos.needsUpdate = true;
    },
  };
}

// --------------------------------------------------------------- the flock
/** How long the birds of the loft are out. */
export const AIR = 31;
const LAP = 11;

/**
 * The pigeons of a loft. They burst out together, wheel in one bunch low over the
 * street, their shadows running along the fronts, and drop back into the loft.
 * `middle` and `reach` give the ring they fly, in world units.
 */
export function flock(loft: THREE.Vector3, middle: THREE.Vector3, reach: THREE.Vector2, n = 24) {
  const r = rng(515);
  const ink = () =>
    new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: toonGradient(), side: THREE.DoubleSide });
  // a wing: broad at the shoulder, swept back to a point
  const wingShape = new THREE.BufferGeometry();
  const outline = [
    0, 0, 0.16, 0.3, 0, 0.13, 0.7, 0, -0.17, 0, 0, 0.16, 0.7, 0, -0.17, 0.26, 0, -0.14, 0, 0, 0.16, 0.26, 0, -0.14, 0,
    0, -0.12,
  ];
  wingShape.setAttribute("position", new THREE.Float32BufferAttribute(outline, 3));
  wingShape.computeVertexNormals();
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4).scale(0.9, 0.85, 2.5), ink(), n);
  const wings = new THREE.InstancedMesh(wingShape, ink(), n * 2);
  const group = new THREE.Group().add(body, wings);
  group.visible = false;
  const birds = Array.from({ length: n }, (_, i) => {
    const white = r() < 0.45;
    body.setColorAt(i, new THREE.Color(white ? C.grey6 : r() < 0.7 ? C.grey3 : C.wood4));
    for (const s of [0, 1]) wings.setColorAt(i * 2 + s, new THREE.Color(white ? C.grey6 : C.grey4));
    return {
      lag: r() * 1.3,
      off: new THREE.Vector3((r() - 0.5) * 5, (r() - 0.5) * 2.6, (r() - 0.5) * 4),
      seed: r() * 40,
    };
  });
  for (const m of [body, wings]) {
    m.frustumCulled = false;
    m.castShadow = true;
  }
  const at = (s: number, b: (typeof birds)[number], to: THREE.Vector3) => {
    const a = 2.4 - (s * Math.PI * 2) / LAP;
    const loose = 1 + 0.35 * Math.sin(s * 0.9 + b.seed);
    to.set(
      middle.x + Math.cos(a) * reach.x + b.off.x * loose,
      middle.y - Math.sin(a) * 1.3 + Math.sin(s * 0.7) * 0.7 + b.off.y * loose,
      middle.z + Math.sin(a) * reach.y + b.off.z * loose,
    );
    return to.lerp(loft, 1 - Math.min(smooth(s / 3.2), 1 - smooth((s - AIR + 5) / 4.6)));
  };
  const [p, q, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  const [turn, beat] = [new THREE.Quaternion(), new THREE.Quaternion()];
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const full = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Vector3(0.0001, 0.0001, 0.0001);
  const Z = new THREE.Vector3(0, 0, 1);
  return {
    object: group as THREE.Object3D,
    /** `s` seconds since the loft was opened. */
    fly(s: number) {
      group.visible = s > 0 && s < AIR + 1.5;
      if (!group.visible) return;
      birds.forEach((b, i) => {
        const u = s - b.lag;
        const out = u > 0 && u < AIR - 0.4;
        at(Math.max(0, u), b, p);
        at(Math.max(0, u) + 0.08, b, q).sub(p);
        const level = Math.hypot(q.x, q.z);
        // they lean into the turn, all at nearly the same moment
        e.set(-Math.atan2(q.y, level + 0.001), Math.atan2(q.x, q.z), -0.45 - 0.35 * Math.sin(u * 0.8));
        turn.setFromEuler(e);
        body.setMatrixAt(i, m.compose(p, turn, out ? full : none));
        // some beats, then a glide on raised wings
        const glide = Math.sin(u * 1.15 + b.seed * 0.05) > 0.45;
        const lift = glide ? 0.3 : 0.1 + Math.sin(u * 24 + b.seed) * 0.75;
        for (const side of [0, 1]) {
          beat.setFromAxisAngle(Z, side ? Math.PI - lift : lift).premultiply(turn);
          wings.setMatrixAt(i * 2 + side, m.compose(p, beat, out ? full : none));
        }
      });
      body.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    },
  };
}

// --------------------------------------------------------------- the lamps
/**
 * Bulbs that come on together at `at` seconds of evening, stuttering first as old
 * tubes do. `halo` is the radius of the bloom in the dusty air, `moths` how many come.
 */
export function lamps(
  bulbs: { at: THREE.Vector3; color?: string; r?: number }[],
  at: number,
  { halo = 0, strength = 0.12, moths = 0 } = {},
) {
  const object = new THREE.Group();
  for (const b of bulbs) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(b.r ?? 0.12, 7, 5), glow(b.color ?? C.light, 1.7));
    ball.position.copy(b.at);
    object.add(ball);
  }
  const places = bulbs.map((b) => b.at);
  if (halo) object.add(buildEffect({ kind: "halo", at: places, radius: halo, strength }, () => {}).object);
  if (moths) object.add(buildEffect({ kind: "swarm", at: places, count: moths, radius: 0.9 }, () => {}).object);
  object.visible = false;
  return {
    object: object as THREE.Object3D,
    burn(evening: number) {
      const s = evening - at;
      object.visible = s > 0 && (s > 1.2 || Math.sin(s * 23) + Math.sin(s * 13.7) > 0.5);
    },
  };
}
