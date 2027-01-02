/**
 * People as they are drawn in the anime look: one mesh to a limb. In the file a limb is a
 * piece for every ink, some seventy pieces a person, and a square full of people was more
 * draw calls than the machine could take. Here the pieces of a limb become one, and its
 * points carry what the pieces' materials said: `color`, and in `part` the number for the
 * lines (geo.ts) and the kind of ink (surface.ts).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { castMaterial, KINDS, type Cel } from "./surface";

/** Faces are drawings on the skin: they throw no shadow. */
const isDrawing = (name: string) => /__(eyes|mouth|brows)/.test(name);

const WHOLE = 65535;
const packed = (c: THREE.Color) => [c.r, c.g, c.b].map((v) => Math.round(Math.min(1, v) * WHOLE));

function inked(mesh: THREE.Mesh): THREE.BufferGeometry {
  const from = mesh.geometry;
  const g = new THREE.BufferGeometry();
  g.setIndex(from.index);
  g.setAttribute("position", from.getAttribute("position"));
  g.setAttribute("normal", from.getAttribute("normal"));
  const n = from.getAttribute("position").count;
  const material = mesh.material as THREE.MeshToonMaterial;
  const [r, gr, b] = packed(material.color);
  const color = new Uint16Array(n * 4);
  const part = new Uint8Array(n * 4);
  const kind = KINDS.indexOf((material.userData.cel as Cel | undefined) ?? "cloth");
  const number = Math.round(((mesh.userData.part as number | undefined) ?? 0.06) * 255);
  for (let i = 0; i < n; i++) {
    color.set([r!, gr!, b!, WHOLE], i * 4);
    // the last of the four is what scenery, which has no such attribute, reads as one
    part.set([number, kind * 51, 0, 0], i * 4);
  }
  g.setAttribute("color", new THREE.BufferAttribute(color, 4, true));
  g.setAttribute("part", new THREE.BufferAttribute(part, 4, true));
  return g;
}

/** A copy of a person from the file, with every limb in one piece. Nodes and names stay. */
export function mergeLimbs(source: THREE.Object3D): THREE.Object3D {
  const person = source.clone(true);
  const limbs: [THREE.Object3D, THREE.Mesh[]][] = [];
  person.traverse((o) => {
    const own = o.children.filter((c) => (c as THREE.Mesh).isMesh && !c.children.length) as THREE.Mesh[];
    for (const m of own) m.updateMatrix();
    // the loader makes a group for a limb of several inks, whose pieces have no place of their own
    if (!(o as THREE.Mesh).isMesh && own.length && own.every((m) => m.matrix.equals(new THREE.Matrix4())))
      limbs.push([o, own]);
    else for (const m of own) limbs.push([m, [m]]);
  });
  for (const [at, pieces] of limbs) {
    const geometry = mergeGeometries(pieces.map(inked), false);
    if (!geometry) continue;
    const both = pieces.some((m) => (m.material as THREE.Material).side === THREE.DoubleSide);
    const mesh = at === pieces[0] ? pieces[0] : new THREE.Mesh();
    mesh.geometry = geometry;
    mesh.material = castMaterial(both ? THREE.DoubleSide : THREE.FrontSide);
    let drawing = false;
    for (let o: THREE.Object3D | null = at; o; o = o.parent) drawing ||= isDrawing(o.name);
    mesh.castShadow = !drawing;
    mesh.receiveShadow = true;
    if (at !== mesh) {
      for (const m of pieces) at.remove(m);
      at.add(mesh);
    }
  }
  return person;
}

const dyed = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();

/** Other clothes for one person: every point of one ink gets another. */
export function dye(root: THREE.Object3D, pairs: readonly (readonly [string, string])[]) {
  if (!pairs.length) return;
  const key = pairs.join("|");
  const swaps = new Map(pairs.map(([a, b]) => [packed(new THREE.Color(a)).join(), packed(new THREE.Color(b))]));
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const old = mesh.isMesh ? mesh.geometry.getAttribute("color") : undefined;
    if (!old) return;
    let made = dyed.get(mesh.geometry);
    if (!made) dyed.set(mesh.geometry, (made = new Map()));
    let g = made.get(key);
    if (!g) {
      g = new THREE.BufferGeometry();
      g.setIndex(mesh.geometry.index);
      for (const name of ["position", "normal", "part"]) g.setAttribute(name, mesh.geometry.getAttribute(name));
      const color = (old.array as Uint16Array).slice();
      for (let i = 0; i < color.length; i += 4) {
        const to = swaps.get(`${color[i]},${color[i + 1]},${color[i + 2]}`);
        if (to) color.set(to, i);
      }
      g.setAttribute("color", new THREE.BufferAttribute(color, 4, true));
      made.set(key, g);
    }
    mesh.geometry = g;
  });
}
