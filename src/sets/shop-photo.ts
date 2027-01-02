/**
 * The police stills of the shop as it stood on the morning of 22 April 2006.
 * Nothing is drawn by hand: the real set is photographed, then developed into
 * faded, grainy colour prints with the camera's date in the corner. There are
 * two, laid side by side: the whole shop, and the corner of the back store that
 * the dividing bookcase hides from it. The five answers of chapter 10's search
 * are boxes in the room, projected through the same two lenses.
 */
import * as THREE from "three";
import type { LightDef, Patch } from "../core/types";
import { makeFor } from "../engine/look";
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { rig } from "../engine/rig";
import { rng } from "../engine/textures";
import { getSet } from "./registry";

export const SHOP_PHOTO_W = 376;
export const SHOP_PHOTO_H = 180;
/** Width of the white edge of a print, and of the desk showing between the two. */
const EDGE = 4;
const BETWEEN = 3;

type Corner = readonly [number, number, number];

/** One print: where it lies on the picture, and how the camera stood. */
function shoot(x: number, w: number, fov: number, from: Corner, to: Corner) {
  const view = { x: x + EDGE, y: EDGE, w: w - EDGE * 2, h: SHOP_PHOTO_H - EDGE * 2 };
  const camera = new THREE.PerspectiveCamera(fov, view.w / view.h, 1, 80);
  camera.position.set(...from);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return { print: { x, w }, view, camera, to };
}

const DETAIL_W = 108;
/** From a stepladder by the front of the shop. */
const overview = shoot(0, SHOP_PHOTO_W - DETAIL_W - BETWEEN, 31, [-1.6, 11.6, 7.2], [-0.7, 1.3, -5.7]);
/** From inside the back store: the yard door, the key board and the cellar hatch. */
const detail = shoot(SHOP_PHOTO_W - DETAIL_W, DETAIL_W, 34, [7.3, 8.2, 1], [6.5, 0.9, -7.9]);

/** What a box in the room covers of a print. */
function seen({ view, camera }: ReturnType<typeof shoot>, min: Corner, max: Corner): Patch {
  const v = new THREE.Vector3();
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]).project(camera);
    const x = view.x + ((v.x + 1) / 2) * view.w;
    const y = view.y + ((1 - v.y) / 2) * view.h;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
}

/** In the order of the chapter's five answers: ladder (or the gap), lamp, ledger, keys, cellar. */
export const SHOP_PHOTO_TARGETS: (Patch & { also?: Patch[] })[] = [
  { ...seen(overview, [2.4, 0, -4.8], [3.7, 4.2, -3.6]), also: [seen(overview, [3.9, 3.3, -5.1], [4.5, 4.2, -4.3])] },
  seen(overview, [-1.4, 0, -5.2], [0.2, 0.7, -4.3]),
  seen(overview, [-5.35, 1.6, -5.9], [-4.05, 1.9, -5.0]),
  seen(detail, [5.8, 1.7, -10], [7, 2.4, -9.85]),
  seen(detail, [6.3, 0, -7.4], [8.1, 0.2, -5.8]),
];

function lamp(def: LightDef) {
  if (def.kind === "spot") {
    const l = new THREE.SpotLight(def.color, def.intensity, def.distance, def.angle ?? 0.3, 0.05, def.decay ?? 0);
    l.position.copy(def.pos);
    l.target.position.copy(def.target ?? new THREE.Vector3());
    l.target.updateMatrixWorld();
    return l;
  }
  const l = new THREE.PointLight(def.color, def.intensity, def.distance, def.decay ?? 2);
  l.position.copy(def.pos);
  return l;
}

/** The set's own light, shadows and all, as World hangs it. */
function hung(def: LightDef) {
  const l = lamp(def);
  l.castShadow = !!def.shadow;
  l.shadow.bias = def.kind === "spot" ? -0.0004 : -0.0015;
  l.shadow.normalBias = 0.02;
  l.shadow.mapSize.setScalar(def.kind === "spot" ? 1024 : 512);
  if (def.kind === "spot") {
    l.shadow.camera.near = 10;
    l.shadow.camera.far = 60;
  } else {
    l.shadow.camera.near = 0.1;
    l.shadow.camera.far = def.distance + 2;
  }
  return l;
}

const lit = (x: number, y: number, z: number, color: string, intensity: number, distance: number, decay: number) =>
  ({ kind: "point", pos: new THREE.Vector3(x, y, z), color, intensity, distance, decay }) satisfies LightDef;

/**
 * The police photographer's light: every corner of the shop had to show, and in this
 * picture the player has to find things in every corner. It is not the light one walks
 * in (shop.ts), and must not follow it.
 */
const MORNING = new THREE.Vector3(0.52, -0.5, 0.69).normalize();
const PANE = new THREE.Vector3(-5.9, 2.35, -10);
const LAMPS: LightDef[] = [
  {
    kind: "spot",
    pos: PANE.clone().addScaledVector(MORNING, -24),
    target: PANE.clone().addScaledVector(MORNING, 8),
    color: "#8fa8e0",
    intensity: 6,
    distance: 0,
    decay: 0,
    angle: 0.17,
    shadow: true,
  },
  { ...lit(-2 + 0.4 * Math.sin(0.9), 2.5, -3 + 0.4 * Math.cos(0.9), "#ffe2b8", 10, 11, 1.5), shadow: true },
  lit(-5.5 + 0.12 * Math.sin(0.15), 2.15, -5.9 + 0.12 * Math.cos(0.15), "#ffd59a", 3, 7, 1.6),
  lit(-6.1, 3.3, -2.3, "#ffc27a", 9, 8, 1.6),
  lit(5.9, 3.5, -6.3, "#ffc27a", 8, 8, 1.6),
  lit(-6.7, 3.1, 2.5, "#ffc27a", 7, 7, 1.6),
  lit(-5.4, 4.2, 3.6, "#9fb6e6", 8, 8, 1.3),
  lit(3.4, 4.6, 1.6, "#aebfe8", 8, 9, 1.3),
  lit(-0.3, 2.9, 1.7, "#ffd7a0", 4.5, 5.5, 1.4),
  lit(-4.6, 3.0, -9.0, "#8f9ee0", 5, 6, 1.4),
  lit(1.0, 4.3, -5.0, "#ffc98a", 4.5, 6, 1.5),
  lit(7.7, 3.0, -9.0, "#7f9bd0", 3, 5, 1.4),
  lit(-2.9, 4.7, -7.0, "#c9dbe6", 9, 8, 1.4),
  lit(-1.0, 4.4, -1.4, "#f4dcb2", 11, 10, 1.4),
];

/** The room as it is to be photographed: a copy, since the set itself may be on screen. */
function stage() {
  const def = getSet("shop", "2006");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.ink1);
  scene.add(def.group.clone());
  scene.add(new THREE.HemisphereLight("#8490bc", "#4a3238", 4.4));
  for (const l of LAMPS) scene.add(hung(l));
  return scene;
}

type Shot = ReturnType<typeof shoot>;

/** The exposure, in linear light, twice the size of the print so that edges come out soft. */
function expose(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shot: Shot, w: number, h: number) {
  // the flash on the camera
  const flash = new THREE.DirectionalLight("#fff4e4", 1);
  flash.position.copy(shot.camera.position);
  flash.target.position.set(...shot.to);
  flash.target.updateMatrixWorld();
  scene.add(flash);
  const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(scene, shot.camera);
  const pixels = new Uint16Array(w * h * 4);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
  renderer.setRenderTarget(before);
  target.dispose();
  scene.remove(flash);
  flash.dispose();
  return pixels;
}

const toPrint = (v: number) => {
  const toned = 1 - Math.exp(-v * 1.7);
  return toned <= 0.0031308 ? toned * 12.92 : 1.055 * toned ** (1 / 2.4) - 0.055;
};

/** Faded dyes, lifted blacks, a warm cast, darker corners and film grain. */
function develop(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shot: Shot, grain: () => number) {
  const { view } = shot;
  const w = view.w * 2;
  const h = view.h * 2;
  const light = expose(renderer, scene, shot, w, h);
  const image = new ImageData(view.w, view.h);
  const half = THREE.DataUtils.fromHalfFloat;
  for (let y = 0; y < view.h; y++) {
    for (let x = 0; x < view.w; x++) {
      const rgb = [0, 0, 0];
      for (let j = 0; j < 4; j++) {
        // the target reads back bottom row first
        const at = ((h - 1 - (y * 2 + (j >> 1))) * w + x * 2 + (j & 1)) * 4;
        for (let c = 0; c < 3; c++) rgb[c] += toPrint(half(light[at + c])) / 4;
      }
      const grey = rgb[0] * 0.3 + rgb[1] * 0.55 + rgb[2] * 0.15;
      const nx = (x + 0.5) / view.w - 0.5;
      const ny = (y + 0.5) / view.h - 0.5;
      const vignette = 1 - 0.55 * Math.max(0, Math.hypot(nx * 1.1, ny) - 0.3);
      const noise = (grain() + grain() - 1) * 0.065;
      const out = (y * view.w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let v = grey + (rgb[c] - grey) * 0.6;
        v = ((v - 0.34) * 1.18 + 0.36) * vignette;
        v = 0.07 + Math.max(0, Math.min(1, v)) * [0.91, 0.86, 0.76][c] + noise;
        image.data[out + c] = Math.round(Math.max(0, Math.min(1, v)) * 255);
      }
      image.data[out + 3] = 255;
    }
  }
  return image;
}

let prints: HTMLCanvasElement | null = null;

/** Paint the photographs on a SHOP_PHOTO_W × SHOP_PHOTO_H canvas. Taken once, then kept: one and the same in both looks. */
export const paintShopPhoto = (ctx: CanvasRenderingContext2D) => makeFor("pixel", () => paint(ctx));

function paint(ctx: CanvasRenderingContext2D) {
  if (!prints) {
    const renderer = rig.renderer;
    if (!renderer) return;
    const canvas = document.createElement("canvas");
    canvas.width = SHOP_PHOTO_W;
    canvas.height = SHOP_PHOTO_H;
    const c = canvas.getContext("2d")!;
    const scene = stage();
    const grain = rng(2006);
    for (const shot of [overview, detail]) {
      c.fillStyle = C.grey6;
      c.fillRect(shot.print.x, 0, shot.print.w, SHOP_PHOTO_H);
      c.putImageData(develop(renderer, scene, shot, grain), shot.view.x, shot.view.y);
      // the date the camera burnt into its pictures
      const date = "2006.04.22";
      const { view } = shot;
      drawPixelText(c, date, view.x + view.w - textWidth(date) - 3, view.y + view.h - 8, "#ff9a3c");
    }
    // the shadow maps were only needed for this
    scene.traverse((o) => (o as Partial<THREE.PointLight>).isLight && (o as THREE.PointLight).dispose());
    prints = canvas;
  }
  ctx.drawImage(prints, 0, 0);
}
