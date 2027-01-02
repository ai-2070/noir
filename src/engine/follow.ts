/**
 * The play camera: how it frames a place, goes along with the player and makes room for
 * the text. Both looks are seen through it. The pixel art moves it in whole art pixels
 * only and slides the picture by the remainder; the anime has no grid and no remainder.
 */
import * as THREE from "three";
import type { PlayCamera } from "../core/types";
import { rig } from "./rig";
import { fromPitch, stage, type Free } from "./staging";
import { TPU } from "./textures";

/** The camera of the rooms. */
export const INDOORS: PlayCamera = { wide: 1, pitch: 56, fov: 20, ahead: 4.5 };
/** The same rooms in the anime: lower and with more perspective, so that faces and back walls are seen. */
export const INDOORS_ANIME: PlayCamera = { wide: 1, pitch: 49, fov: 27, ahead: 4.1 };
export const isRoom = (lens: PlayCamera) => lens === INDOORS || lens === INDOORS_ANIME;

/** Out of doors the eye comes in for a conversation: to this share of its distance, and of its look ahead. */
const NEARER = 0.66;
const AHEAD_NEAR = 0.5;

/** The part of the picture the interface leaves free, in art pixels from its middle. */
function freeOfText(): Free {
  const art = artPixel();
  const px = rig.rtScale / rig.dpr;
  const w = rig.rtSize.x / 2 - rig.margin;
  const h = rig.rtSize.y / 2 - rig.margin;
  const { text, cardRight, cardBottom } = rig.covered;
  const { left, right } = rig.between;
  return {
    left: (-w + 2 * w * left) / art,
    right: (w - 2 * w * (1 - right)) / art,
    top: -h / art,
    bottom: Math.min(h, text / px - h) / art,
    card: { right: (cardRight / px - w) / art, bottom: (cardBottom / px - h) / art },
  };
}

/** Picture pixels to one art pixel: 1 in the pixel art, more where the picture is finer than that. */
const artPixel = () => rig.fine;

function setLens(cam: THREE.PerspectiveCamera, fov: number, near: number) {
  if (cam.fov === fov && cam.near === near) return;
  cam.fov = fov;
  cam.near = near;
  cam.updateProjectionMatrix();
}

const damp = (a: number, b: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));

/**
 * After a change of window, zoom, place or look. `framing` is how many screen pixels one
 * art pixel takes, `rtScale` how many one pixel of the picture takes.
 */
export function fit(lens: PlayCamera, picture: { w: number; h: number; rtScale: number; framing: number }) {
  const { w, h, rtScale, framing } = picture;
  const cam = rig.camera;
  cam.aspect = w / h;
  const worldPerTexel = rtScale / (TPU * framing);
  rig.distance = (h * worldPerTexel) / (2 * Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2));
  rig.pitch = THREE.MathUtils.degToRad(lens.pitch);
  rig.beyond = isRoom(lens) ? 0 : lens.ahead * Math.cos(rig.pitch);
  rig.snap = true;
  rig.rtScale = rtScale;
  rig.rtSize.set(w, h);
  cam.updateProjectionMatrix();
}

export interface Followed {
  /** Whole texels the camera stands from the origin, for patterns that must stay put. */
  sx: number;
  sy: number;
  /** The player's feet moved onto the texel grid, in texels; zero where there is no grid. */
  slide: { x: number; y: number };
}

/** Once a frame. `grid`: move in whole pixels of the picture and leave the remainder in `rig.sub`. */
export function follow(lens: PlayCamera, dt: number, grid: boolean): Followed {
  const cam = rig.camera;
  const view = rig.view;
  const out: Followed = { sx: 0, sy: 0, slide: { x: 0, y: 0 } };
  const room = isRoom(lens);

  if (view) {
    // a fixed eye: no follow, no snapping, a close near plane
    setLens(cam, view.fov, 0.1);
    cam.position.copy(view.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(view.target);
    cam.updateMatrixWorld();
    rig.sub.set(0, 0);
    rig.focal = 0;
    return out;
  }

  setLens(cam, lens.fov, 5);
  // look a little past the player, toward the back wall
  const near = !room && rig.cast.length > 0 ? 1 : 0;
  rig.close = rig.snap ? near : damp(rig.close, near, 2.6, dt);
  const share = 1 - (1 - NEARER) * rig.close;
  const aheadShare = 1 - (1 - AHEAD_NEAR) * rig.close;
  const b = rig.set?.cameraBounds ?? { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
  const tx = THREE.MathUtils.clamp(rig.target.x, b.minX, b.maxX);
  const ty = rig.target.y * 0.6;
  const tz = THREE.MathUtils.clamp(
    rig.target.z - lens.ahead * aheadShare,
    b.minZ,
    b.maxZ + lens.ahead * (1 - aheadShare),
  );
  const { down, taller } = fromPitch(rig.pitch);
  const at = rig.cast.length
    ? stage({ x: tx, z: tz }, rig.cast, freeOfText(), { down, taller, zoom: room ? 1 : 1 / NEARER })
    : { x: tx, z: tz };
  // never past the sides or the back of the set; past its front there is only the dark
  at.x = THREE.MathUtils.clamp(at.x, b.minX, b.maxX);
  at.z = THREE.MathUtils.clamp(at.z, b.minZ, b.maxZ + 3 + lens.ahead * (1 - aheadShare));
  if (rig.snap) {
    rig.focus.set(at.x, ty, at.z);
    rig.snap = false;
  }
  rig.focus.x = damp(rig.focus.x, at.x, 3.2, dt);
  rig.focus.y = damp(rig.focus.y, ty, 3.2, dt);
  rig.focus.z = damp(rig.focus.z, at.z, 3.2, dt);

  const up = new THREE.Vector3(0, Math.cos(rig.pitch), -Math.sin(rig.pitch));
  const back = new THREE.Vector3(0, Math.sin(rig.pitch), Math.cos(rig.pitch));
  cam.position.copy(rig.focus).addScaledVector(back, rig.distance * share + rig.beyond * aheadShare);
  cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), up, back));
  if (!grid) {
    cam.updateMatrixWorld();
    rig.sub.set(0, 0);
    rig.focal = 0;
    return out;
  }

  // --- snap to the texel grid -------------------------------------------
  // Move the camera only in whole art pixels (so texels don't swim), and
  // hand the remainder to the composite, which slides the upscaled image
  // by that fraction for smooth scrolling.
  const texelWorld = (2 * rig.distance * share * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / rig.rtSize.y;
  const cx = cam.position.x / texelWorld;
  const cy = cam.position.dot(up) / texelWorld;
  out.sx = Math.round(cx);
  out.sy = Math.round(cy);
  cam.position.x += (out.sx - cx) * texelWorld;
  cam.position.addScaledVector(up, (out.sy - cy) * texelWorld);
  cam.updateMatrixWorld();
  rig.sub.set(cx - out.sx, cy - out.sy);
  // in a room everything is near the focal plane, and one slide for all keeps the grid whole
  rig.focal = room ? 0 : rig.distance * share;

  // --- the player on the grid -------------------------------------------
  // He moves with the camera, so the remainder would shake him to and fro by an art
  // pixel. He is drawn at the middle of a texel, and the composite puts him back.
  const feet = rig.target.clone().project(cam);
  const depth = cam.position.clone().sub(rig.target).dot(back);
  const px = (feet.x * 0.5 + 0.5) * rig.rtSize.x;
  const py = (feet.y * 0.5 + 0.5) * rig.rtSize.y;
  const dx = Math.floor(px) + 0.5 - px;
  const dy = Math.floor(py) + 0.5 - py;
  const focal = rig.distance * share;
  const texelThere = (texelWorld * depth) / focal;
  rig.body?.position.copy(rig.target).addScaledVector(up, dy * texelThere);
  if (rig.body) rig.body.position.x += dx * texelThere;
  out.slide.x = (rig.sub.x * focal) / depth + dx;
  out.slide.y = (rig.sub.y * focal) / depth + dy;
  return out;
}
