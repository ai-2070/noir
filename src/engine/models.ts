/**
 * Blender models. tools/blender/*.py writes two GLBs that are inlined into the
 * build:
 *
 *   characters.glb  one root node per ModelId, named `<id>`, with joint
 *                   empties `<id>__hips`, `<id>__head`, … (see JOINTS) whose
 *                   children are the meshes. The head also carries its
 *                   features twice: `<id>__near`, drawn fine for a close view,
 *                   and `<id>__far`, bold enough for the play camera.
 *   props.glb       one root node per PropId, origin on the floor at the centre
 *                   of the footprint, front toward +Z (Blender -Y).
 *
 * Material NAMES pick the ink: a key of `C` ("wood3"), or "glow:<key>:<boost>"
 * for unlit HDR, optionally prefixed "ds:" for double-sided. Colours authored
 * in Blender are ignored — the palette is law.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import charactersGlb from "../assets/models/characters.glb" with { type: "bytes" };
import charactersAnimeGlb from "../assets/models/characters-anime.glb" with { type: "bytes" };
import propsAnimeGlb from "../assets/models/props-anime.glb" with { type: "bytes" };
import propsGlb from "../assets/models/props.glb" with { type: "bytes" };
import type { CharacterId } from "../core/types";
import { fallbackCharacter } from "./fallbackCharacter";
import { celMaterial, type Cel } from "./anime/surface";
import { numberPart } from "./anime/geo";
import { dye, mergeLimbs } from "./anime/limbs";
import { currentLook, isAnime, LOOKS, makeFor, type Look } from "./look";
import { glow, toon } from "./materials";
import { C } from "./palette";

/** Width, height, depth in world units. The Blender script must match these. */
export const PROP_SIZES = {
  ladder: [1.2, 4.2, 1.4],
  shelfUnit: [3, 4.2, 0.9],
  bookRow: [1.4, 0.55, 0.4],
  bookStack: [0.7, 0.5, 0.5],
  openBook: [0.9, 0.1, 0.6],
  ledger: [0.8, 0.16, 0.6],
  antiqueDesk: [3, 1.5, 1.4],
  shopCounter: [4, 1.6, 1.2],
  woodChair: [0.9, 2.1, 0.9],
  armchair: [1.8, 2, 1.6],
  officeDesk: [4, 1.55, 1.9],
  bankerLamp: [0.9, 0.9, 0.4],
  floorLamp: [1, 3.6, 1],
  deskLampModern: [0.6, 0.9, 0.5],
  deskFan: [0.7, 0.9, 0.4],
  ceilingFan: [3.2, 0.6, 3.2],
  faxMachine: [1, 0.45, 0.7],
  typewriter: [0.95, 0.5, 0.75],
  rotaryPhone: [0.55, 0.35, 0.5],
  deskPhone: [0.6, 0.25, 0.5],
  computerCRT: [1, 0.95, 0.9],
  teapot: [0.45, 0.35, 0.35],
  teaGlass: [0.14, 0.22, 0.14],
  teaCup: [0.2, 0.14, 0.2],
  samovar: [0.6, 1, 0.6],
  hangingLantern: [0.6, 1.2, 0.6],
  brazier: [0.9, 0.7, 0.9],
  rugRoll: [0.5, 2, 0.5],
  crate: [1, 0.8, 1],
  suitcase: [1.1, 0.8, 0.4],
  barCounter: [5, 1.9, 1.1],
  barStool: [0.7, 1.3, 0.7],
  bottle: [0.24, 0.7, 0.24],
  whiskyGlass: [0.18, 0.18, 0.18],
  piano: [3, 2.2, 1.2],
  palmPot: [1.4, 2.8, 1.4],
  bonsai: [0.9, 0.8, 0.6],
  shojiScreen: [3, 3.6, 0.2],
  lowTable: [2, 0.6, 1.2],
  floorCushion: [0.9, 0.2, 0.9],
  briefcase: [0.9, 0.65, 0.25],
  judgeBench: [5, 2.6, 1.6],
  witnessStand: [1.6, 1.8, 1.4],
  gavel: [0.5, 0.2, 0.25],
  courtBench: [3.6, 1.6, 0.9],
  lectern: [0.9, 1.9, 0.7],
  filingCabinet: [1.15, 2.7, 1.2],
  coatStand: [0.9, 3.4, 0.9],
  radiator: [2.4, 1.1, 0.4],
  safe: [1.5, 1.8, 1.3],
  lamppost: [0.6, 5, 0.6],
  cafeTable: [1.2, 1.4, 1.2],
  cafeChair: [0.7, 1.8, 0.7],
  bicycle: [2.2, 1.5, 0.5],
  car: [4.6, 1.9, 2.2],
  fountain: [3, 1.6, 3],
  ironGate: [3.2, 3.4, 0.2],
  beerMug: [0.28, 0.32, 0.22],
  cashRegister: [0.8, 0.7, 0.6],
  flashlight: [0.5, 0.14, 0.14],
  candlestick: [0.3, 0.8, 0.3],
  globe: [0.9, 1.3, 0.9],
  magnifier: [0.4, 0.06, 0.2],
  tripod: [1.2, 2.4, 1.2],
  evidenceMarker: [0.25, 0.3, 0.2],
  evidenceMarker2: [0.25, 0.3, 0.2],
  evidenceMarker3: [0.25, 0.3, 0.2],
  evidenceMarker4: [0.25, 0.3, 0.2],
  bookcaseGlass: [2.4, 3.8, 0.8],
} as const satisfies Record<string, readonly [number, number, number]>;
export type PropId = keyof typeof PROP_SIZES;

export const JOINTS = [
  "hips",
  "torso",
  "head",
  "upperArmL",
  "foreArmL",
  "upperArmR",
  "foreArmR",
  "thighL",
  "shinL",
  "thighR",
  "shinR",
  /** Optional: coat tail / skirt / robe, pivoted at the waist. */
  "tail",
] as const;
export type Joint = (typeof JOINTS)[number];

/**
 * A body in characters.glb. Mostly one per person in the cast; the rest are
 * looks a person takes on, or passers-by the story never names.
 */
export type ModelId = CharacterId | "child" | "kobanOfficer";

export interface CharacterRig {
  root: THREE.Group;
  joints: Partial<Record<Joint, THREE.Object3D>>;
  /** Rest position of each joint, for animation offsets. */
  rest: Partial<Record<Joint, THREE.Vector3>>;
  /** What moves in an anime face; absent where the model has none. */
  face?: Face;
}

export interface Face {
  eyes: { open: THREE.Object3D; shut: THREE.Object3D };
  mouth: { shut: THREE.Object3D; half: THREE.Object3D; open: THREE.Object3D };
  brows: THREE.Object3D;
  /** Where the brows rest. */
  browsAt: THREE.Vector3;
}

export function materialFor(name: string): THREE.Material {
  let n = name.replace(/\.\d+$/, "");
  const side = n.startsWith("ds:") ? THREE.DoubleSide : THREE.FrontSide;
  if (side === THREE.DoubleSide) n = n.slice(3);
  if (n.startsWith("glow:")) {
    const [, key, boost] = n.split(":");
    return glow(C[key as keyof typeof C] ?? C.light, Number(boost) || 2);
  }
  return toon(C[n as keyof typeof C] ?? C.grey2, { side });
}

/** In the anime look a person's ink may say what it is: `skin:`, `hair:`, `eye:`, `line:`. */
function celFor(name: string): { material: THREE.Material; kind: Cel } {
  let n = name.replace(/\.\d+$/, "");
  const side = n.startsWith("ds:") ? THREE.DoubleSide : THREE.FrontSide;
  if (side === THREE.DoubleSide) n = n.slice(3);
  if (n.startsWith("glow:")) return { material: materialFor(name), kind: "cloth" };
  const [, kind = "cloth", key = n] = /^(skin|hair|eye|line):(.+)$/.exec(n) ?? [];
  return { material: celMaterial(kind as Cel, C[key as keyof typeof C] ?? C.grey2, side), kind: kind as Cel };
}

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material };
interface Stock {
  characters: THREE.Group | null;
  props: Map<string, Part[]>;
}
/** Both looks are in hand from the start, so that switching never waits. */
const stocks: Record<Look, Stock> = {
  pixel: { characters: null, props: new Map() },
  anime: { characters: null, props: new Map() },
};
const stock = () => stocks[currentLook()];
let loading: Promise<void> | null = null;

/** The shipped build carries the models packed (tools/build.ts). */
const isPacked = (bytes: Uint8Array) => bytes[0] === 0x1f && bytes[1] === 0x8b;

async function parse(bytes: Uint8Array): Promise<THREE.Group> {
  const buffer = isPacked(bytes)
    ? await new Response(
        new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer()
    : (bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  return new Promise((resolve, reject) =>
    new GLTFLoader().parse(buffer, "", (g) => resolve(g.scene ?? new THREE.Group()), reject),
  );
}

function dressPeople(people: THREE.Group, look: Look) {
  for (const person of people.children) {
    /** Every ink of a person has a number, for the lines between them; what is drawn on has none. */
    const numbers = new Map<string, number>();
    person.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const name = (mesh.material as THREE.Material).name;
      if (look === "anime") {
        const { material, kind } = celFor(name);
        mesh.material = material;
        mesh.userData.part = kind === "line" || kind === "eye" ? 0.01 : 0.06 + (numbers.size % 28) * 0.03;
        if (!numbers.has(name)) numbers.set(name, mesh.userData.part as number);
        mesh.userData.part = numbers.get(name);
        // lashes and lips are drawn a hair off the skin, and would throw shadows on it
        mesh.castShadow = kind !== "line" && kind !== "eye";
      } else {
        mesh.material = materialFor(name);
        mesh.castShadow = true;
      }
      mesh.receiveShadow = true;
    });
  }
}

function sortProps(p: THREE.Group, props: Stock["props"]) {
  p.updateMatrixWorld(true);
  for (const root of p.children) {
    const origin = new THREE.Vector3().setFromMatrixPosition(root.matrixWorld);
    const list: Part[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z).multiply(mesh.matrixWorld);
      list.push({
        geometry: mesh.geometry.clone().applyMatrix4(m),
        material: materialFor((mesh.material as THREE.Material).name),
      });
    });
    props.set(root.name, list);
  }
}

/** Parse the GLBs of both looks. Must finish before any set or actor is built. */
export function loadModels() {
  loading ??= (async () => {
    const files: Record<Look, [people: Uint8Array, props: Uint8Array]> = {
      pixel: [charactersGlb, propsGlb],
      anime: [charactersAnimeGlb, propsAnimeGlb],
    };
    for (const look of LOOKS) {
      const [c, p] = await Promise.all(files[look].map(parse));
      makeFor(look, () => {
        dressPeople(c!, look);
        stocks[look].characters = c!;
        sortProps(p!, stocks[look].props);
      });
    }
  })();
  return loading;
}

/** Geometry of a prop relative to its origin, or null if it has not been modelled. */
export function propMeshes(id: PropId) {
  return stock().props.get(id) ?? null;
}

export function hasCharacter(id: ModelId) {
  return !!stock().characters?.getObjectByName(id);
}

/**
 * Nearer than this a head is some 25 art pixels tall and the fine features show.
 * The play camera stands off about 48, and a dialogue portrait about 8.
 */
const CLOSE = 7;

const limbed = new Map<ModelId, THREE.Object3D>();

/**
 * A fresh, independently posable copy of a character. In the anime look it comes with one
 * mesh to a limb; who takes people apart by their inks, to bake them into something else,
 * asks for `pieces`.
 */
export function makeCharacter(id: ModelId, { pieces = false } = {}): CharacterRig {
  let source = stock().characters?.getObjectByName(id);
  if (!source) return fallbackCharacter(id as CharacterId);
  if (isAnime() && !pieces) {
    const whole = limbed.get(id) ?? mergeLimbs(source);
    limbed.set(id, whole);
    source = whole;
  }
  const root = new THREE.Group();
  const body = source.clone(true);
  body.position.set(0, 0, 0);
  root.add(body);
  const joints: CharacterRig["joints"] = {};
  const rest: CharacterRig["rest"] = {};
  for (const j of JOINTS) {
    const node = body.getObjectByName(`${id}__${j}`);
    if (node) {
      joints[j] = node;
      rest[j] = node.position.clone();
    }
  }
  if (isAnime())
    body.traverse((o) => {
      const mesh = o as THREE.Mesh;
      // only what is seen from both sides needs telling
      if (mesh.isMesh && (mesh.material as THREE.Material).side === THREE.DoubleSide) numberPart(mesh, 0.06);
    });
  const near = body.getObjectByName(`${id}__near`);
  const far = body.getObjectByName(`${id}__far`);
  if (near && far && joints.head) {
    joints.head.add(new THREE.LOD().addLevel(near, 0).addLevel(far, CLOSE));
  }
  return { root, joints, rest, face: faceOf(body, id) };
}

/** An ink of people's clothes swapped for another, as [from, to]. */
export type Dye = [string, string];

/** For those who bake people by their pieces: which material becomes which. */
export function inkSwaps(pairs: readonly Dye[]) {
  const swaps = new Map<THREE.Material, THREE.Material>();
  for (const [from, to] of pairs) {
    if (!isAnime()) swaps.set(toon(from, { side: THREE.FrontSide }), toon(to, { side: THREE.FrontSide }));
    else
      for (const side of [THREE.FrontSide, THREE.DoubleSide])
        for (const kind of ["cloth", "hair", "skin"] as const)
          swaps.set(celMaterial(kind, from, side), celMaterial(kind, to, side));
  }
  return swaps;
}

/** Puts other clothes on somebody, so that two with one body are not twins. */
export function recolor(rig: CharacterRig, pairs: readonly Dye[] = []) {
  if (isAnime()) return dye(rig.root, pairs);
  const swaps = inkSwaps(pairs);
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !Array.isArray(mesh.material)) mesh.material = swaps.get(mesh.material) ?? mesh.material;
  });
}

function faceOf(body: THREE.Object3D, id: string): Face | undefined {
  const at = (part: string) => body.getObjectByName(`${id}__${part}`);
  const [open, shut, still, half, wide, brows] = [
    at("eyesOpen"),
    at("eyesShut"),
    at("mouthShut"),
    at("mouthHalf"),
    at("mouthOpen"),
    at("brows"),
  ];
  if (!open || !shut || !still || !half || !wide || !brows) return undefined;
  shut.visible = half.visible = wide.visible = false;
  return {
    eyes: { open, shut },
    mouth: { shut: still, half, open: wide },
    brows,
    browsAt: brows.position.clone(),
  };
}
