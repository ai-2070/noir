/**
 * The wind. One for the whole scene, so that leaves, smoke, snow, awnings and the
 * sound of it all lean and swell together. Sets read `wind`; only WorldEffects writes it.
 */
import * as THREE from "three";
import type { SetDef } from "../core/types";

export const wind = {
  /** Where it blows and how fast right now, in units a second. */
  now: new THREE.Vector3(),
  /** How far it has carried things since the set was entered. */
  drift: new THREE.Vector3(),
  /** 0 still, 1 the height of a gust. */
  gust: 0,
};

/** Gusts come unevenly, a few times a minute: mostly calm, then a swell of some seconds. */
export function gustAt(t: number, gusty: number) {
  const swell = Math.sin(t * 0.41) + 0.7 * Math.sin(t * 0.23 + 1.9) + 0.45 * Math.sin(t * 0.97 + 4.1);
  return Math.min(1, Math.max(0, (swell - 0.35) / 1.5)) * gusty;
}

export function blow(def: SetDef["wind"], t: number, dt: number) {
  if (!def) {
    wind.gust = 0;
    wind.now.set(0, 0, 0);
    return;
  }
  wind.gust = gustAt(t, def.gusty ?? 1);
  wind.now.set(def.x, 0, def.z).multiplyScalar(1 + 2.2 * wind.gust);
  wind.drift.addScaledVector(wind.now, dt);
}
