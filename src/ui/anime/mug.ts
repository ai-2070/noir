/**
 * The face of someone under questioning, for the record: the same model as on the set, once,
 * at the size it is shown, in two tones and without the pixel portrait's palette.
 */
import * as THREE from "three";
import type { CharacterId } from "../../core/types";
import { makeCharacter } from "../../engine/models";

const W = 480;
const H = 528;
/** Drawn larger and brought down, for clean edges. */
const FINE = 2;

const cache = new Map<CharacterId, string | null>();
let renderer: THREE.WebGLRenderer | null = null;

function shoot(who: CharacterId) {
  renderer ??= new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setSize(W * FINE, H * FINE, false);
  const scene = new THREE.Scene();
  const { root, joints } = makeCharacter(who);
  root.rotation.y = 0.42;
  scene.add(root);
  scene.add(new THREE.HemisphereLight("#a9b2d6", "#35223c", 1.5));
  const key = new THREE.DirectionalLight("#ffe2b8", 3.4);
  key.position.set(4, 4, 4);
  const rim = new THREE.DirectionalLight("#9fb8e8", 2.2);
  rim.position.set(-5, 2.5, -2);
  scene.add(key, rim);
  root.updateMatrixWorld(true);

  const head = new THREE.Box3().setFromObject(joints.head ?? root);
  const size = head.getSize(new THREE.Vector3());
  const mid = head.getCenter(new THREE.Vector3());
  const h = Math.max(size.y * 1.42, size.x * 1.5, 0.9);
  const w = (h * W) / H;
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 50);
  const y = head.max.y + h * 0.07 - h / 2;
  cam.position.set(mid.x, y + 0.5, mid.z + 8);
  cam.lookAt(mid.x, y, mid.z);
  renderer.render(scene, cam);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  return canvas.toDataURL();
}

/** Null when there is no graphics context to spare: the name has to do. */
export function mug(who: CharacterId) {
  let url = cache.get(who);
  if (url === undefined) {
    try {
      url = shoot(who);
    } catch {
      url = null;
    }
    cache.set(who, url);
  }
  return url;
}
