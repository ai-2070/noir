/**
 * A speaker's head and shoulders, rendered once from their 3D model at art
 * resolution, snapped to the palette, outlined, and cached as an image.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { makeCharacter } from "../engine/models";
import { buildPaletteLUT, C } from "../engine/palette";

export const PORTRAIT_W = 40;
export const PORTRAIT_H = 44;

const cache = new Map<CharacterId, string | null>();
let renderer: THREE.WebGLRenderer | null = null;
let lut: Uint8Array | null = null;

function render(who: CharacterId) {
  renderer ??= new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setSize(PORTRAIT_W, PORTRAIT_H, false);
  lut ??= buildPaletteLUT(32).image.data as Uint8Array;

  const scene = new THREE.Scene();
  const { root, joints } = makeCharacter(who);
  root.rotation.y = 0.38;
  scene.add(root);
  scene.add(new THREE.HemisphereLight("#8d9fc4", "#3a2430", 2.4));
  const key = new THREE.DirectionalLight("#ffd59a", 2.6);
  key.position.set(3, 3, 4);
  const rim = new THREE.DirectionalLight("#6585ad", 1.6);
  rim.position.set(-4, 2, -1);
  scene.add(key, rim);
  root.updateMatrixWorld(true);

  const head = new THREE.Box3().setFromObject(joints.head ?? root);
  const size = head.getSize(new THREE.Vector3());
  const mid = head.getCenter(new THREE.Vector3());
  const h = Math.max(size.y * 1.75, size.x * 1.7, 0.9);
  const w = (h * PORTRAIT_W) / PORTRAIT_H;
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 50);
  // a little head room, the rest shoulders
  const y = head.max.y + h * 0.08 - h / 2;
  cam.position.set(mid.x, y + 1.2, mid.z + 8);
  cam.lookAt(mid.x, y, mid.z);
  renderer.render(scene, cam);

  const canvas = document.createElement("canvas");
  canvas.width = PORTRAIT_W;
  canvas.height = PORTRAIT_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(renderer.domElement, 0, 0);
  const img = ctx.getImageData(0, 0, PORTRAIT_W, PORTRAIT_H);
  const d = img.data;
  const solid = new Uint8Array(PORTRAIT_W * PORTRAIT_H);
  for (let i = 0; i < solid.length; i++) {
    const o = i * 4;
    if (d[o + 3] < 128) {
      d[o + 3] = 0;
      continue;
    }
    solid[i] = 1;
    const at = (c: number) => Math.round((d[o + c] / 255) * 31);
    const p = (at(0) + at(1) * 32 + at(2) * 1024) * 4;
    d[o] = lut[p];
    d[o + 1] = lut[p + 1];
    d[o + 2] = lut[p + 2];
    d[o + 3] = 255;
  }
  const ink = new THREE.Color(C.ink0).getHex(THREE.SRGBColorSpace);
  for (let i = 0; i < solid.length; i++) {
    if (solid[i]) continue;
    const x = i % PORTRAIT_W;
    const edge =
      (x > 0 && solid[i - 1]) || (x < PORTRAIT_W - 1 && solid[i + 1]) || solid[i - PORTRAIT_W] || solid[i + PORTRAIT_W];
    if (!edge) continue;
    d.set([(ink >> 16) & 255, (ink >> 8) & 255, ink & 255, 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export function portrait(who: CharacterId) {
  let url = cache.get(who);
  if (url === undefined) {
    try {
      url = render(who);
    } catch {
      url = null; // no spare WebGL context: the name plate alone will do
    }
    cache.set(who, url);
  }
  return url;
}
