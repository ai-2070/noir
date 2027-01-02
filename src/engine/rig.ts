import * as THREE from "three";
import type { SetDef, ViewDef } from "../core/types";
import type { Subject } from "./staging";

/**
 * Shared, non-reactive render state. React never re-renders on this; the
 * player writes the target, the pipeline reads it, the DOM prompt projects
 * through it.
 */
export const rig = {
  camera: new THREE.PerspectiveCamera(20, 16 / 9, 5, 300),
  /** Smoothed point the camera looks at. */
  focus: new THREE.Vector3(10, 0, -2),
  /** Where the camera wants to look (written by the player). */
  target: new THREE.Vector3(10, 0, -2),
  /** Camera elevation in radians. */
  pitch: THREE.MathUtils.degToRad(56),
  /** From the eye to the plane where one world unit is 16 art pixels. */
  distance: 40,
  /** From that plane on to the point looked at (out of doors the plane is the player, not the point). */
  beyond: 0,
  /** 0 while he walks, 1 when the eye has come close for a conversation out of doors. */
  close: 0,
  /** Screen pixels (device) per render-target pixel. */
  rtScale: 3,
  /** Render-target pixels per art pixel: 1 in the pixel art, more in a finer picture. */
  fine: 1,
  margin: 2,
  /** Sub-pixel camera remainder, in render-target pixels. */
  sub: new THREE.Vector2(),
  /** Distance at which `sub` holds in full, where farther things take a smaller share of it; 0 = everywhere alike. */
  focal: 0,
  /** The player's figure (set by Actors, put on the texel grid by the renderer). */
  body: null as THREE.Object3D | null,
  rtSize: new THREE.Vector2(1, 1),
  dpr: 1,
  cssHeight: 1,
  scene: null as THREE.Scene | null,
  /** The set on screen (written by the engine when it changes). */
  set: null as SetDef | null,
  /** When set, the camera leaves the play rig and looks from this view. */
  view: null as ViewDef | null,
  /** Who and what the running script is about, least important first; empty when nobody speaks. */
  cast: [] as Subject[],
  /** What the interface covers while a line is up, in CSS pixels (written by the overlay). */
  covered: { text: Infinity, cardRight: 0, cardBottom: 0 },
  /** What large talking figures leave free, as shares of the width (anime look). */
  between: { left: 0, right: 1 },
  /** Set true to snap the camera to the player on the next frame. */
  snap: true,
  /** Dev aid: set to teleport the player on the next frame. */
  warp: null as THREE.Vector3 | null,
  /** Dev aid: visible pixel count of named set markers, by ID render. */
  measure: null as null | ((names: string[]) => Record<string, number>),
  /** The game's renderer, for the one picture that is taken of a set rather than drawn. */
  renderer: null as THREE.WebGLRenderer | null,
};

const tmp = new THREE.Vector3();

/** World point → CSS pixel position on the page, matching the composite's sampling. */
export function worldToScreen(v: THREE.Vector3, out: { x: number; y: number }) {
  const depth = -tmp.copy(v).applyMatrix4(rig.camera.matrixWorldInverse).z;
  const share = rig.focal > 0 && depth > 0 ? Math.min(rig.focal / depth, 2) : 1;
  tmp.copy(v).project(rig.camera);
  const qx = (tmp.x * 0.5 + 0.5) * rig.rtSize.x;
  const qy = (tmp.y * 0.5 + 0.5) * rig.rtSize.y;
  const px = (qx - rig.margin - rig.sub.x * share) * rig.rtScale;
  const py = (qy - rig.margin - rig.sub.y * share) * rig.rtScale;
  out.x = px / rig.dpr;
  out.y = rig.cssHeight - py / rig.dpr;
  return tmp.z < 1;
}

/** Shared flicker curves so a neon light and its window glow stutter together. */
export function neonFlicker(t: number, seed = 0) {
  const s = Math.sin(t * 0.7 + seed * 3.1) + Math.sin(t * 1.9 + seed);
  const cut = s > 1.75 ? (Math.sin(t * 40) > 0 ? 0.15 : 1) : 1;
  return cut * (0.92 + 0.08 * Math.sin(t * 9 + seed));
}

export function bulbFlicker(t: number, seed = 0) {
  return 0.96 + 0.025 * Math.sin(t * 7.3 + seed * 5) + 0.015 * Math.sin(t * 13.1 + seed);
}
