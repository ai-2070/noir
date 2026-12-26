/**
 * Small furniture and ironwork shared by the villa and the Tokyo sets.
 * OWNER: lane C4.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { propMeshes, PROP_SIZES, type PropId } from "../engine/models";
import { C } from "../engine/palette";
import { booksTexture, grainTexture } from "../engine/textures";

/**
 * Place a Blender prop if the models lane has delivered it, otherwise build the
 * primitive stand-in, so no set ever shows a grey box.
 */
export function put(
  k: Kit,
  id: PropId,
  x: number,
  y: number,
  z: number,
  rotY: number,
  fallback: () => void,
  collide = false,
) {
  if (propMeshes(id)) {
    k.prop(id, x, y, z, rotY, { collide });
    return;
  }
  const [w, , d] = PROP_SIZES[id];
  k.push(x, y, z, rotY);
  fallback();
  if (collide) k.collide(0, 0, w, d);
  k.pop();
}

export const wood = {
  dark: () => toon("#ffffff", { map: grainTexture("dark") }),
  mid: () => toon("#ffffff", { map: grainTexture("mid") }),
  light: () => toon("#ffffff", { map: grainTexture("light") }),
};

/** A deep club chair in bottle-green leather, the house colour. Front toward +Z. */
export function clubChair(k: Kit) {
  const leather = toon(C.green3);
  const shade = toon(C.green2);
  const lit = toon(C.green4);
  for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.6]) k.box(0.14, 0.3, 0.14, x, 0, z, wood.dark());
  k.box(1.7, 0.55, 1.5, 0, 0.3, 0, shade);
  k.box(1.2, 0.25, 1.15, 0, 0.85, 0.12, leather);
  k.box(1.7, 1.4, 0.36, 0, 0.85, -0.6, leather);
  k.cyl(0.2, 0.2, 1.72, 0, 2.05, -0.6, lit, 8, { rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) {
    k.box(0.26, 0.55, 1.45, s * 0.74, 0.85, 0.02, leather);
    k.cyl(0.19, 0.19, 1.48, s * 0.76, 1.21, 0.02, lit, 8, { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) k.sphere(0.03, s * 0.88, 1.2, 0.5 - i * 0.3, toon(C.brass2), { cast: false });
  }
  k.collide(0, 0, 1.75, 1.5);
}

/** A tall library case: cupboard below, shelves of books, a cornice on top. */
export function libraryCase(k: Kit, w: number, seed: number, h = 4.2) {
  const d = 0.8;
  const m = wood.dark();
  k.box(w, h, 0.08, 0, 0, -d / 2 + 0.04, toon(C.wood0));
  for (const s of [-1, 1]) k.box(0.14, h, d, s * (w / 2 - 0.07), 0, 0, m, { worldUV: [1.5, 1.5] });
  k.box(w, 0.9, d, 0, 0, 0, m, { worldUV: [1.5, 1.5] });
  for (const s of [-1, 1]) {
    k.box(w / 2 - 0.22, 0.62, 0.05, s * (w / 4 - 0.02), 0.14, d / 2, toon(C.wood2));
    k.box(0.08, 0.08, 0.06, s * 0.12, 0.45, d / 2 + 0.04, toon(C.brass2));
  }
  k.box(w + 0.1, 0.1, d + 0.1, 0, 0.9, 0, toon(C.wood3));
  const rows = 4;
  const gap = (h - 1.15) / rows;
  for (let i = 0; i < rows; i++) {
    const y = 1.0 + i * gap;
    const bw = w - 0.32;
    const bh = gap - 0.14;
    k.box(bw, bh * 0.9, d * 0.55, 0, y, -0.06, toon(C.ink2));
    k.panel(bw, bh, 0, y + bh / 2, d * 0.3 - 0.08, toon("#ffffff", { map: booksTexture(bw, bh, seed * 7 + i) }));
    k.box(w - 0.14, 0.09, d - 0.05, 0, y + gap - 0.11, 0, m, { worldUV: [1.5, 1.5] });
  }
  k.box(w + 0.18, 0.12, d + 0.14, 0, h, 0, m, { worldUV: [1.5, 1.5] });
  k.box(w + 0.04, 0.1, d + 0.02, 0, h + 0.12, 0, toon(C.wood3));
  k.collide(0, 0, w, d);
}

/** Straight run of wrought iron along local X, from x0 to x1. */
export function ironRail(k: Kit, x0: number, x1: number, h = 0.8) {
  const iron = toon(C.ink4);
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  k.box(w, 0.07, 0.07, cx, h, 0, iron);
  k.box(w, 0.05, 0.05, cx, 0.12, 0, iron);
  const n = Math.max(1, Math.round(w / 0.42));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (w * i) / n;
    const tall = i % 4 === 0;
    k.box(0.07, tall ? h + 0.22 : h, 0.07, x, 0, 0, iron);
    if (tall) k.sphere(0.075, x, h + 0.26, 0, toon(C.ink5));
    if (i % 4 === 2 && i < n) {
      k.add(new THREE.TorusGeometry(0.17, 0.03, 4, 10), x, h * 0.55, 0, iron);
    }
  }
}

/** A leaf of a tall wrought-iron gate, hinged at local x = 0, opening along +X. */
export function gateLeaf(k: Kit, w: number, h: number) {
  // painted iron, a step paler than the floor so the bars do not sink into it
  const iron = toon(C.grey2);
  for (const y of [0.15, h * 0.45, h - 0.35]) k.box(w, 0.08, 0.08, w / 2, y, 0, iron);
  const n = Math.round(w / 0.26);
  for (let i = 0; i <= n; i++) {
    const x = (w * i) / n;
    const top = h - 0.3 + Math.sin((i / n) * Math.PI) * 0.45;
    k.box(0.07, top, 0.07, x, 0, 0, iron);
    k.sphere(0.07, x, top + 0.06, 0, toon(C.brass2), { squash: [0.8, 1.6, 0.8] });
  }
  for (let i = 0; i < 2; i++) {
    k.add(new THREE.TorusGeometry(0.2, 0.03, 4, 12), w * (0.27 + i * 0.46), h * 0.45 + 0.28, 0, iron);
  }
}

/** A stone gate pillar with a lantern. Returns the lantern's local position. */
export function gatePillar(k: Kit) {
  const stone = toon(C.grey2);
  const trim = toon(C.grey3);
  k.box(0.7, 0.3, 0.7, 0, 0, 0, trim);
  k.box(0.52, 2.4, 0.52, 0, 0.3, 0, stone);
  k.box(0.72, 0.18, 0.72, 0, 2.7, 0, trim);
  k.box(0.34, 0.08, 0.34, 0, 2.88, 0, toon(C.ink3));
  k.box(0.26, 0.34, 0.26, 0, 2.96, 0, glow(C.brass3, 1.5), { cast: false });
  k.box(0.38, 0.1, 0.38, 0, 3.3, 0, toon(C.ink3));
  k.collide(0, 0, 0.7, 0.7);
  return new THREE.Vector3(0, 3.1, 0.3);
}

export function bottle(k: Kit, x: number, y: number, z: number, color: string, h = 0.42) {
  k.cyl(0.11, 0.11, h, x, y, z, toon(color), 8);
  k.cyl(0.04, 0.09, 0.1, x, y + h, z, toon(color), 8);
  k.cyl(0.035, 0.035, 0.14, x, y + h + 0.1, z, toon(color), 6);
  k.box(0.14, 0.14, 0.02, x, y + h * 0.35, z + 0.11, toon(C.grey5), { cast: false });
}

export function glass(k: Kit, x: number, y: number, z: number, fill?: string) {
  k.cyl(0.09, 0.075, 0.17, x, y, z, toon(C.blue4), 8);
  if (fill) k.cyl(0.07, 0.07, 0.07, x, y + 0.11, z, toon(fill), 8);
}

/** The porteño soda siphon. */
export function siphon(k: Kit, x: number, y: number, z: number) {
  k.cyl(0.16, 0.14, 0.46, x, y, z, toon(C.blue3, { emissive: C.blue0 }), 10);
  k.cyl(0.07, 0.15, 0.12, x, y + 0.46, z, toon(C.blue4), 10);
  k.cyl(0.08, 0.08, 0.1, x, y + 0.58, z, toon(C.grey4), 8);
  k.box(0.22, 0.05, 0.07, x + 0.1, y + 0.66, z, toon(C.grey4));
  k.box(0.07, 0.14, 0.05, x - 0.02, y + 0.68, z, toon(C.ink3));
}

export function stool(k: Kit) {
  k.cyl(0.34, 0.34, 0.14, 0, 1.12, 0, toon(C.red2), 12);
  k.cyl(0.36, 0.36, 0.04, 0, 1.08, 0, toon(C.brass1), 12);
  k.cyl(0.05, 0.05, 1.08, 0, 0, 0, toon(C.brass1), 6);
  k.add(new THREE.TorusGeometry(0.24, 0.035, 4, 12), 0, 0.4, 0, toon(C.brass2), { rot: [Math.PI / 2, 0, 0] });
  k.cyl(0.32, 0.36, 0.07, 0, 0, 0, toon(C.ink3), 12);
}

/** The bar's own table: walnut top in a brass rim on an iron foot. */
export function pedestalTable(k: Kit) {
  k.cyl(0.6, 0.6, 0.08, 0, 1.27, 0, wood.mid(), 14);
  k.cyl(0.64, 0.64, 0.05, 0, 1.23, 0, toon(C.brass1), 14);
  k.cyl(0.08, 0.08, 1.23, 0, 0, 0, toon(C.ink4), 6);
  k.cyl(0.34, 0.42, 0.08, 0, 0, 0, toon(C.ink4), 10);
  k.collide(0, 0, 1.2, 1.2);
}

export function cafeChair(k: Kit) {
  const m = wood.mid();
  k.cyl(0.38, 0.38, 0.1, 0, 0.9, 0, m, 12);
  for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) k.box(0.07, 0.9, 0.07, x, 0, z, toon(C.ink3));
  for (const x of [-0.28, 0.28]) k.box(0.07, 0.9, 0.07, x, 0.95, -0.28, toon(C.ink3));
  k.add(new THREE.TorusGeometry(0.28, 0.04, 4, 10, Math.PI), 0, 1.82, -0.28, m);
  k.box(0.56, 0.07, 0.05, 0, 1.4, -0.28, m);
}

/** A palm in a brass tub: fronds as flattened, drooping segments. */
export function palm(k: Kit, seed: number) {
  k.cyl(0.46, 0.34, 0.7, 0, 0, 0, toon(C.brass1), 10);
  k.cyl(0.5, 0.5, 0.08, 0, 0.66, 0, toon(C.brass2), 10);
  k.cyl(0.07, 0.1, 1.2, 0, 0.7, 0, toon(C.wood3), 6);
  const leaves = [C.green3, C.green4, C.green2];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed;
    const leaf = toon(leaves[i % leaves.length]);
    k.push(0, 1.9 + (i % 3) * 0.12, 0, a);
    k.box(0.22, 0.05, 0.6, 0, 0.14, 0.32, leaf, { rot: [-0.35, 0, 0] });
    k.box(0.16, 0.05, 0.6, 0, 0.06, 0.86, leaf, { rot: [0.35, 0, 0] });
    k.pop();
  }
}

export function globe(k: Kit) {
  k.cyl(0.34, 0.4, 0.07, 0, 0, 0, wood.dark(), 10);
  k.cyl(0.05, 0.07, 0.8, 0, 0.07, 0, wood.dark(), 6);
  k.sphere(0.42, 0, 1.3, 0, toon(C.blue2));
  for (const [x, y, z, r] of [
    [-0.12, 1.42, 0.3, 0.2],
    [0.2, 1.2, 0.28, 0.17],
    [0.05, 1.55, 0.22, 0.13],
    [0.28, 1.45, 0.1, 0.17],
  ])
    k.sphere(r, x, y, z, toon(C.brass1), { squash: [1, 0.8, 0.8] });
  k.add(new THREE.TorusGeometry(0.48, 0.025, 4, 18), 0, 1.3, 0, toon(C.brass2), { rot: [0, 0, 0.4] });
}
