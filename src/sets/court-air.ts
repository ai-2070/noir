/**
 * What turns the light in the courthouse, the kitchen and the law office: clouds,
 * small flames, and slabs of shadow that can move. OWNER: lane C2.
 */
import * as THREE from "three";
import { NO_OUTLINE } from "../engine/layers";

/** 0 behind a cloud, 1 in the open: long, uneven, never quite the same twice. */
export function sky(t: number) {
  const v = Math.sin(t * 0.17) + 0.7 * Math.sin(t * 0.092 + 2) + 0.35 * Math.sin(t * 0.33 + 4.4);
  return THREE.MathUtils.smoothstep(v, -0.9, 0.9);
}

/** A small flame's unrest, about 1. */
export const flame = (t: number, seed = 0) =>
  1 + 0.05 * Math.sin(t * 9.1 + seed) + 0.04 * Math.sin(t * 14.7 + seed * 3) + 0.05 * Math.sin(t * 3.3 + seed * 7);

/** Seen by the eye but not by the outline pass, and nothing casts a shadow from it. */
export function unlined<T extends THREE.Object3D>(o: T) {
  o.traverse((c) => c.layers.set(NO_OUTLINE));
  return o;
}

/** A slab that exists only in the shadow map, for light that comes through an opening that can move. */
export function shade(w: number, h: number, d: number, x: number, y: number, z: number) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  return unlined(m);
}
