import * as THREE from "three";
import { NO_OUTLINE } from "./layers";
import { rig } from "./rig";

/**
 * ID render: each named marker is painted white and everything else black, so a
 * test can ask how much of a door is actually visible from a view.
 */
export function measure(gl: THREE.WebGLRenderer, names: string[]) {
  const scene = rig.scene;
  const out: Record<string, number> = {};
  if (!scene || !rig.set?.markers) return out;
  const W = 320;
  const H = 180;
  const rt = new THREE.WebGLRenderTarget(W, H);
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
  const cam = rig.camera.clone();
  cam.layers.disable(NO_OUTLINE);
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) saved.set(m, m.material);
  });
  const bg = scene.background;
  scene.background = null;
  const buf = new Uint8Array(W * H * 4);
  for (const name of names) {
    for (const m of saved.keys()) m.material = black;
    rig.set.markers[name]?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = white;
    });
    gl.setRenderTarget(rt);
    gl.setClearColor(0x000000, 1);
    gl.clear();
    gl.render(scene, cam);
    gl.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    let n = 0;
    for (let i = 0; i < buf.length; i += 4) if (buf[i] > 200) n++;
    out[name] = n;
  }
  for (const [m, mat] of saved) m.material = mat;
  scene.background = bg;
  gl.setRenderTarget(null);
  rt.dispose();
  return out;
}
