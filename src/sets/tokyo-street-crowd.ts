/**
 * The crowd at the crossing. A character rig is posed once and baked into a
 * single vertex-coloured mesh, so two dozen people under umbrellas cost two
 * dozen draw calls, walking and all. OWNER: lane C4.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import { toonGradient } from "../engine/materials";
import { makeCharacter, type Joint } from "../engine/models";
import { C } from "../engine/palette";
import { NO_OUTLINE } from "../engine/PixelRenderer";

export type Gait = "stand" | "left" | "right";

/** Clothes for a warm evening: a rig's coat colour is swapped for one of these. */
export interface Look {
  who: CharacterId;
  /** Palette swaps applied to the rig. */
  recolor?: [string, string][];
  /** Umbrella colour; "vinyl" is the clear hundred-yen kind, null goes without. */
  umbrella: string | "vinyl" | null;
}

/** Office shirts without ties, summer dresses: nobody here wears a coat. */
export const LOOKS: Look[] = [
  { who: "townman", recolor: [[C.blue1, C.grey6]], umbrella: "vinyl" },
  { who: "townwoman", umbrella: C.red4 },
  { who: "youth", recolor: [[C.green3, C.grey6]], umbrella: "vinyl" },
  { who: "townwoman", recolor: [[C.red2, C.grey6]], umbrella: "vinyl" },
  { who: "townman", recolor: [[C.blue1, C.grey5]], umbrella: C.ink2 },
  { who: "youth", recolor: [[C.green3, C.blue4]], umbrella: C.blue2 },
  { who: "cabbie", recolor: [[C.wood3, C.grey6]], umbrella: "vinyl" },
  { who: "townman", recolor: [[C.blue1, C.blue4]], umbrella: C.ink2 },
  { who: "townwoman", recolor: [[C.red2, C.blue5]], umbrella: "vinyl" },
  { who: "townwoman", recolor: [[C.red2, C.green4]], umbrella: C.brass2 },
  { who: "youth", recolor: [[C.green3, C.red4]], umbrella: null },
  { who: "townwoman", recolor: [[C.red2, C.neonPinkLt]], umbrella: "vinyl" },
];

function pose(who: CharacterId, gait: Gait, holding: boolean) {
  const rig = makeCharacter(who);
  const bend = (j: Joint, x: number, z = 0) => rig.joints[j]?.rotation.set(x, 0, z);
  const s = gait === "left" ? 1 : gait === "right" ? -1 : 0;
  bend("thighL", -0.42 * s);
  bend("thighR", 0.42 * s);
  bend("shinL", gait === "right" ? 0.6 : 0.05);
  bend("shinR", gait === "left" ? 0.6 : 0.05);
  bend("upperArmL", 0.32 * s);
  bend("foreArmL", -0.2);
  if (holding) {
    // the right hand up at the chest with the umbrella's shaft in it
    bend("upperArmR", -0.55);
    bend("foreArmR", -1.6);
  } else {
    bend("upperArmR", -0.32 * s);
    bend("foreArmR", -0.2);
  }
  rig.root.updateMatrixWorld(true);
  return rig.root;
}

interface Buffers {
  pos: number[];
  nor: number[];
  col: number[];
}

function push(out: Buffers, geo: THREE.BufferGeometry, color: THREE.Color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    out.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    out.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    out.col.push(color.r, color.g, color.b);
  }
}

function finish(out: Buffers) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(out.nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(out.col, 3));
  g.computeBoundingSphere();
  return g;
}

/** The rig's meshes, flattened into one, feet at the origin, facing +Z. */
function body(look: Look, gait: Gait) {
  const root = pose(look.who, gait, look.umbrella !== null);
  const swaps = new Map(
    (look.recolor ?? []).map(([from, to]) => [new THREE.Color(from).getHex(), new THREE.Color(to)]),
  );
  const out: Buffers = { pos: [], nor: [], col: [] };
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const own = (mesh.material as THREE.MeshToonMaterial).color ?? new THREE.Color(C.grey2);
    // the rig's attributes are packed: read them back as plain floats
    const src = mesh.geometry;
    const plain = new THREE.BufferGeometry();
    for (const name of ["position", "normal"]) {
      const a = src.getAttribute(name);
      const data = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) data[i * 3 + c] = a.getComponent(i, c);
      plain.setAttribute(name, new THREE.BufferAttribute(data, 3));
    }
    plain.setIndex(src.index);
    plain.applyMatrix4(mesh.matrixWorld);
    push(out, plain, swaps.get(own.getHex()) ?? own);
  });
  return finish(out);
}

/** An open umbrella over a figure at the origin: canopy, ribs' shadow, shaft. */
export function umbrellaGeometry(color: string) {
  const out: Buffers = { pos: [], nor: [], col: [] };
  const canopy = new THREE.ConeGeometry(0.86, 0.38, 8, 1, true);
  canopy.translate(-0.12, 3.52, 0.14);
  push(out, canopy, new THREE.Color(color));
  const tip = new THREE.BoxGeometry(0.06, 0.14, 0.06);
  tip.translate(-0.12, 3.76, 0.14);
  push(out, tip, new THREE.Color(C.ink2));
  const shaft = new THREE.BoxGeometry(0.05, 1.5, 0.05);
  shaft.translate(-0.2, 2.6, 0.34);
  push(out, shaft, new THREE.Color(C.grey4));
  return finish(out);
}

let skin: THREE.MeshToonMaterial | undefined;
let vinyl: THREE.MeshToonMaterial | undefined;
export function crowdMaterial() {
  skin ??= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
  return skin;
}
export function vinylMaterial() {
  vinyl ??= new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: toonGradient(),
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    emissive: C.blue0,
  });
  return vinyl;
}
/** Painted umbrellas are seen from inside too; one material serves them all. */
let painted: THREE.MeshToonMaterial | undefined;
function canopyMaterial() {
  painted ??= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide });
  return painted;
}

let ghost: THREE.MeshToonMaterial | undefined;
/** What an umbrella turns into over somebody who must be seen: barely there. */
function ghostMaterial() {
  ghost ??= new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: toonGradient(),
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  return ghost;
}

/** An umbrella as its own mesh, which all but vanishes over whoever it would hide. */
export function canopy(color: string) {
  const clear = color === "vinyl";
  const own = clear ? vinylMaterial() : canopyMaterial();
  const mesh = new THREE.Mesh(umbrellaGeometry(clear ? C.blue5 : color), own);
  return {
    mesh,
    seeThrough: (on: boolean) => {
      mesh.material = on ? ghostMaterial() : own;
      // and no outline is drawn across the face behind it
      mesh.layers.set(on ? NO_OUTLINE : 0);
    },
  };
}

export interface Walker {
  root: THREE.Group;
  /** Lets whoever stands behind the umbrella show through it, or not. */
  seeThrough: (on: boolean) => void;
  /** Swaps the legs: called with the distance walked. */
  stride: (distance: number, moving: boolean) => void;
}

/** A person who can be moved about. Three baked poses share the draw call. */
export function walker(look: Look): Walker {
  const root = new THREE.Group();
  const poses = { stand: body(look, "stand"), left: body(look, "left"), right: body(look, "right") };
  const figure = new THREE.Mesh(poses.stand, crowdMaterial());
  figure.receiveShadow = true;
  root.add(figure);
  const held = look.umbrella ? canopy(look.umbrella) : null;
  if (held) root.add(held.mesh);
  return {
    root,
    seeThrough: (on) => held?.seeThrough(on),
    stride: (distance, moving) => {
      const step = Math.floor(distance / 0.75) % 2;
      figure.geometry = !moving ? poses.stand : step ? poses.left : poses.right;
    },
  };
}
