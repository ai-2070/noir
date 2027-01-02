import * as THREE from "three";

/**
 * The player's body, drawn a second time on its own so the composite knows
 * which texels are him: where scenery stands in front he shows through as a
 * dithered ghost, and in the dark his upper edge keeps a catch-light.
 */
export const ghost = {
  scene: new THREE.Scene(),
  pairs: [] as [body: THREE.Mesh, proxy: THREE.Mesh][],
};
ghost.scene.matrixWorldAutoUpdate = false;

/** Register the player's meshes. Returns the undo. */
export function showThrough(root: THREE.Object3D) {
  const added: typeof ghost.pairs = [];
  root.traverse((o) => {
    const body = o as THREE.Mesh;
    if (!body.isMesh) return;
    // flat, unlit copies of his own inks: tan coat, hat, its band, his face
    const { color, vertexColors } = body.material as THREE.MeshToonMaterial;
    const proxy = new THREE.Mesh(
      body.geometry,
      new THREE.MeshBasicMaterial({ color, vertexColors, side: THREE.DoubleSide }),
    );
    proxy.matrixAutoUpdate = false;
    proxy.matrixWorldAutoUpdate = false;
    proxy.frustumCulled = false;
    ghost.scene.add(proxy);
    added.push([body, proxy]);
  });
  ghost.pairs.push(...added);
  return () => {
    for (const pair of added) {
      ghost.scene.remove(pair[1]);
      (pair[1].material as THREE.Material).dispose();
      ghost.pairs.splice(ghost.pairs.indexOf(pair), 1);
    }
  };
}
