/**
 * ch04 — Hotel Windsor, Cairo, after photographs (docs/reference/cairo.md).
 * Variant "" is the ground floor: the barrel lounge on the left, and the stair
 * hall with the cage lift, the reception and the operator's corner. Variant
 * "room" is room 21. Accent: dusty gold, green shutters, red damask.
 */
import * as THREE from "three";
import type { FxDef, SetBuilder, SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { rugTexture, WALL_H } from "../engine/textures";
import { wind } from "../engine/weather";
import * as B from "./bazaar-parts";
import * as H from "./hotel-parts";
import {
  cairoViewTexture,
  hallWallTexture,
  drapeTexture,
  loungeWallTexture,
  officersTexture,
  pineTexture,
  roomWallTexture,
  shutterTexture,
  terrazzoTexture,
  tileCarpetTexture,
} from "./hotel-textures";
import * as P from "./props";
import { shell, T } from "./shell";
import { plateTexture, signPlate } from "./signs";

const FRONT = 3;
const G: [number, number] = [1.5, 1.5];
const EAST = Math.PI / 2;
/** Lamplight and sun in the dusty air: brass turns olive when it is added to brown. */
const GOLD = "#ffb066";

export const buildHotel: SetBuilder = (variant) => (variant === "room" ? room() : lobby());

/** A shuttered window on a back wall at `zFace`, centred on x. */
function shutterWindow(k: Kit, x: number, zFace: number, open = 0.5, w = 2.5) {
  const view = new THREE.MeshBasicMaterial({ map: cairoViewTexture(), color: new THREE.Color(1.05, 1.05, 1.05) });
  k.panel(w, 3.0, x, 2.6, zFace + 0.03, view);
  k.box(w + 0.3, 0.14, 0.16, x, 4.1, zFace + 0.06, B.wood("mid"));
  k.box(w + 0.3, 0.14, 0.5, x, 0.96, zFace + 0.22, B.wood("mid"));
  for (const s of [-1, 0, 1]) k.box(0.09, 3.0, 0.08, x + s * (w / 2 + 0.03), 1.1, zFace + 0.07, B.wood("mid"));
  k.box(w, 0.07, 0.06, x, 3.1, zFace + 0.07, B.wood("mid"));
  const leaf = toon("#ffffff", { map: shutterTexture(), side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    k.push(x + s * (w / 2 + 0.09), 0, zFace + 0.14, -s * open);
    k.panel(0.75, 3.0, s * 0.375, 2.6, 0, leaf);
    k.pop();
  }
}

/** A plate leant back toward the camera, centred on y. */
function sign(k: Kit, text: string, x: number, y: number, z: number, fg: string, bg: string) {
  k.push(x, y - 0.22, z);
  signPlate(k, plateTexture(text, fg, bg, C.brass1));
  k.pop();
}

function lamp(k: Kit, x: number, y: number, z: number) {
  k.cyl(0.18, 0.24, 0.08, x, y, z, toon(C.brass1), 10);
  k.cyl(0.035, 0.035, 0.5, x, y + 0.08, z, toon(C.brass2), 6);
  k.cyl(0.17, 0.32, 0.28, x, y + 0.54, z, toon(C.brass3, { emissive: C.brass1, side: THREE.DoubleSide }), 10);
  k.sphere(0.07, x, y + 0.52, z, glow(C.light, 2.4), { cast: false });
}

function fans(list: [number, number, number][]) {
  const made = list.map(([x, y, z]) => H.fan(x, y, z));
  return {
    objects: made.map((f) => f.group),
    spin: (t: number) => made.forEach((f, i) => (f.rotor.rotation.y = t * 2.4 + i * 1.3)),
  };
}

/**
 * Light through the slats of a shutter on a back wall: a few flat beams with dust
 * in them, falling the way the sun's own lamp does.
 */
function slats(x: number, z: number, w: number, along: THREE.Vector3, strength: number): FxDef[] {
  return [1.35, 2.05, 2.75, 3.45].map((y) => ({
    kind: "shaft",
    from: [
      new THREE.Vector3(x - w / 2, y, z),
      new THREE.Vector3(x + w / 2, y, z),
      new THREE.Vector3(x + w / 2, y + 0.3, z),
      new THREE.Vector3(x - w / 2, y + 0.3, z),
    ],
    along: along.clone().multiplyScalar(y),
    color: GOLD,
    strength,
  }));
}

/** A bulb whose brightness is set by hand, frame by frame. */
function bulb(r: number, boost: number) {
  const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
  const ink = new THREE.Color(C.light);
  return { ball, burn: (f: number) => mat.color.copy(ink).multiplyScalar(boost * f) };
}

/** A lamp on worn wires: steady for a while, then a fit of trembling. */
function tremble(t: number) {
  const fit = Math.sin(t * 0.47) + Math.sin(t * 0.29 + 1.3) > 1.15;
  return fit ? 0.72 + 0.2 * Math.sin(t * 27) * Math.sin(t * 8.3) : 0.97 + 0.03 * Math.sin(t * 6.1);
}

/** A rug, laid `lift` texels over whatever is under it. */
function rug(k: Kit, w: number, d: number, x: number, z: number, hue: "oxblood" | "navy", y = 0.014) {
  k.decal(w, d, x, y, z, toon("#ffffff", { map: rugTexture(w, d, hue) }));
}

// ---------------------------------------------------------------------- lounge
/** Left of the partition: x -15.5 … -2.55, back wall at z = `back`. */
function lounge(k: Kit, back: number) {
  // the bar in the far left corner
  H.barCounter(k, -15.5, -9.9, -5.5, back);
  H.bottleCabinet(k, -13.9, back, 5);
  H.bottleCabinet(k, -10.2, back, 9);
  H.barNiche(k, -12.05, back);
  k.box(0.3, 0.06, 0.34, -12.05, 3.36, back + 0.16, B.wood("dark"));
  H.horns(k, -12.05, 3.75, back + 0.06, 0.85);
  H.horns(k, -15.0, 3.5, back + 0.06, 0.55);
  H.shipLamp(k, -8.35, 3.9, -7.9);
  k.spot("bar", -12.1, 0, -7.35, { reach: 3.2 });
  for (const x of [-14.9, -13.75, -10.7]) H.barStool(k, x, -4.55);
  H.barStool(k, -8.05, -5.15);
  for (const x of [-14.6, -13.1]) B.teaGlass(k, x, 1.56, -5.85);
  // an old cash register at the wall end
  k.box(0.7, 0.3, 0.6, -15.0, 1.56, -6.3, toon(C.grey3));
  k.box(0.7, 0.26, 0.3, -15.0, 1.86, -6.46, toon(C.grey4), { rot: [-0.5, 0, 0] });
  // the ashtray with the scraps, on the turn of the counter
  k.cyl(0.28, 0.2, 0.14, -9.75, 1.56, -6.1, toon(C.brass1), 10);
  k.cyl(0.2, 0.2, 0.02, -9.75, 1.69, -6.1, toon(C.ink3), 10);
  for (let i = 0; i < 5; i++)
    k.box(0.24, 0.012, 0.08, -9.7 + (i % 2) * 0.12, 1.71 + i * 0.012, -6.16 + i * 0.05, toon(C.grey6), {
      rot: [0, i * 1.1, 0],
    });
  k.spot("scraps", -9.6, 1.9, -5.9, { reach: 2.3 });

  // the pier: panelled foot, light-boxes, the officers and a pair of horns
  const px = -6.55;
  const pz = -5.75;
  k.box(1.7, WALL_H, 1.0, px, 0, pz, toon(C.grey5));
  k.box(1.86, 0.08, 1.16, px, WALL_H, pz, toon(C.ink2), { cast: false });
  k.box(1.86, 1.3, 1.16, px, 0, pz, B.wood("dark"), { worldUV: G });
  k.box(1.96, 0.1, 1.26, px, 1.3, pz, B.wood("mid"));
  for (const s of [-0.45, 0.45]) k.box(0.7, 0.9, 0.04, px + s, 0.2, pz + 0.59, B.wood("mid"), { worldUV: G });
  k.panel(1.5, 1.125, px, 2.5, pz + 0.53, toon("#ffffff", { map: officersTexture(), emissive: C.ink3 }));
  H.lightBox(k, px, 3.2, pz + 0.5);
  H.horns(k, px, 4.0, pz + 0.54, 0.9);
  k.collide(px, pz, 1.86, 1.16);
  k.spot("antlers", px, 2.8, pz + 0.8, { reach: 2.4 });
  // the barrel at its foot, a copper pot with a plant on it
  H.barrel(k, -5.15, -5.35, 1.0, 0.4);
  k.cyl(0.26, 0.2, 0.34, -5.15, 1.03, -5.35, toon("#c4793f"), 10);
  for (let i = 0; i < 7; i++)
    k.sphere(
      0.16,
      -5.15 + Math.sin(i * 2.4) * 0.22,
      1.5 + (i % 3) * 0.1,
      -5.35 + Math.cos(i * 2.4) * 0.2,
      toon(i % 2 ? C.green4 : C.green3),
      {
        squash: [1.1, 0.6, 1],
      },
    );
  H.foldingScreen(k, -7.35, -7.6);

  // the window, the corner seat and the guitar
  H.voileWindow(k, -5.1, back);
  H.guitar(k, -3.05, 2.45, back + 0.16);
  k.box(0.9, 0.08, 0.3, -3.05, 1.96, back + 0.16, B.wood("dark"));
  k.box(1.0, 0.5, 2.3, -3.1, 0.3, -7.75, toon(C.red2));
  k.box(0.26, 1.1, 2.3, -2.72, 0.5, -7.75, toon(C.red2));
  for (let i = 0; i < 6; i++) {
    k.box(1.02, 0.02, 0.1, -3.1, 0.8, -8.75 + i * 0.4, toon(C.red4), { cast: false });
    k.box(0.02, 1.0, 0.1, -2.86, 0.6, -8.75 + i * 0.4, toon(C.red4), { cast: false });
  }
  k.collide(-3.0, -7.75, 1.1, 2.3);
  H.longTable(k, -5.0, -7.4, 1.9);
  H.staveChair(k, -5.4, -8.35, 0);
  H.staveChair(k, -4.5, -6.45, Math.PI);

  // tables down the middle
  rug(k, 3.4, 2.4, -5.3, -2.0, "oxblood");
  H.barrelTable(k, -5.4, -2.1);
  H.staveChair(k, -6.55, -2.1, EAST);
  H.staveChair(k, -4.2, -2.3, -EAST);
  B.teaGlass(k, -5.55, 0.99, -2.0);
  B.teaGlass(k, -5.2, 0.99, -2.25);

  H.hallTable(k, -6.0, 1.5);
  H.hallChair(k, -7.2, 1.5, EAST);
  H.hallChair(k, -5.7, 2.65, Math.PI);

  // the settees round the low table
  rug(k, 6.4, 4.2, -11.0, -0.2, "oxblood");
  H.caneSofa(k, -11.0, -2.0, 0, 2);
  H.caneSofa(k, -13.5, -0.1, EAST, 1);
  H.caneSofa(k, -8.5, -0.1, -EAST, 1);
  H.trestleTable(k, -11.0, -0.1);
  // the window side: a stand with a table flag, plants, one more barrel
  H.voileWindow(k, -15.5, -2.4, EAST);
  H.voileWindow(k, -15.5, 1.4, EAST);
  H.barrelTable(k, -14.6, 2.0);
  H.staveChair(k, -13.4, 2.1, -EAST);
  B.propOr(k, "palmPot", -14.9, 0, -3.3, 0, () => P.pottedPlant(k, 3), { collide: false, scale: 0.8 });
  k.collide(-14.9, -3.3, 0.9, 0.9);
  H.barrel(k, -3.2, 2.4, 1.0, 0.4);
  H.cupChandelier(k, -5.1, 4.25, -7.5);
  H.cupChandelier(k, -4.2, 4.3, 2.6);

  // ---------------------------------------------------------------- its light
  // afternoon through the voile, the lit cabinets, the chandeliers
  k.light({ kind: "point", pos: [-5.1, 2.6, back + 1.3], color: "#ffdca0", intensity: 8, distance: 7, decay: 1.5 });
  k.light({ kind: "point", pos: [-14.4, 2.4, -1.0], color: "#ffe0b0", intensity: 8, distance: 8, decay: 1.5 });
  k.light({ kind: "point", pos: [-12.0, 2.6, back + 1.2], color: "#ffe6c0", intensity: 9, distance: 6, decay: 1.5 });
  k.light({ kind: "point", pos: [-10.9, 3.8, -1.2], color: "#ffb870", intensity: 9, distance: 8, decay: 1.5 });
  k.light({ kind: "point", pos: [-5.4, 3.7, -2.6], color: "#ffb870", intensity: 8, distance: 7, decay: 1.5 });
}

// ----------------------------------------------------------------------- lobby
function lobby(): SetDef {
  const BACK = -9;
  /** The reception stands in a bay that does not go back as far as the stairs. */
  const BAY = -7.4;
  const WALL = -2.2;
  const LEFT = -15.5;
  const RIGHT = 15;
  const k = new Kit();
  const { wall, cap, backWall, sideWall, partition, floor, frontRail } = shell(k);
  const mats = {
    hall: toon(C.blue5, { map: hallWallTexture() }),
    bar: toon("#ffffff", { map: loungeWallTexture() }),
    pine: toon("#ffffff", { map: pineTexture() }),
    stone: toon("#ffffff", { map: terrazzoTexture() }),
  };

  floor(LEFT - T, WALL, BACK - T, FRONT, mats.pine, 4);
  floor(WALL, 5.35, BACK - T, FRONT, mats.stone, 4);
  floor(5.35, RIGHT + T, BAY - T, FRONT, mats.stone, 4);
  backWall(LEFT - T, WALL, BACK, mats.bar);
  backWall(WALL, 5.35, BACK, mats.hall);
  wall(4.65, 5.35, BACK, BAY - T, mats.hall);
  cap(4.65, 5.35, BACK, BAY - T);
  backWall(4.65, RIGHT + T, BAY, mats.hall);
  sideWall(LEFT - T / 2, BACK, FRONT, mats.bar);
  sideWall(RIGHT + T / 2, BAY, FRONT, mats.hall);
  partition(WALL, BACK - T, FRONT, mats.bar, mats.hall, { a: -0.7, b: 1.9, h: 3.5 });
  frontRail(LEFT, RIGHT, FRONT);
  lounge(k, BACK);

  // two carpets of cement tile, terrazzo between them
  k.decal(7.875, 5.625, 2.35, 0.01, -0.6, toon("#ffffff", { map: tileCarpetTexture(9, 6, "cross") }));
  k.decal(7.875, 5.625, 10.75, 0.01, -0.2, toon("#ffffff", { map: tileCarpetTexture(9, 6, "knot") }));

  // --------------------------------------------------------- the lift, the stairs
  const LIFT = 1.4;
  const FOOT = -4.3;
  H.stairWell(k, LIFT, FOOT, BACK);
  H.liftCage(k, LIFT, FOOT - 0.75);
  k.spot("lift", LIFT + 0.2, 1.8, FOOT + 0.35, { reach: 2.2 });
  // the floor dial above the cage
  k.cyl(0.42, 0.42, 0.08, LIFT, 3.95, FOOT + 0.35, toon(C.brass2), 14, { rot: [Math.PI / 2 - 0.5, 0, 0] });
  k.cyl(0.33, 0.33, 0.1, LIFT, 3.95, FOOT + 0.37, toon(C.grey6), 14, { rot: [Math.PI / 2 - 0.5, 0, 0] });
  k.box(0.04, 0.3, 0.04, LIFT + 0.1, 3.94, FOOT + 0.47, toon(C.red3), { rot: [-0.5, 0, -0.7] });
  // Abu Sami's stool by the gate, his tin box and coffee on a shelf of his own
  B.stool(k, 3.0, FOOT + 0.65, C.wood4);
  k.spot("porter", 3.0, 0, FOOT + 0.75, { reach: 2.5 });
  k.box(0.95, 0.08, 0.6, -0.95, 0.85, FOOT + 0.5, B.wood("mid"), { worldUV: G });
  for (const s of [-0.4, 0.4]) k.box(0.08, 0.85, 0.5, -0.95 + s, 0, FOOT + 0.5, B.wood("dark"));
  k.box(0.5, 0.22, 0.34, -1.05, 0.93, FOOT + 0.5, toon(C.grey3), { rot: [0, 0.2, 0] });
  k.box(0.52, 0.06, 0.36, -1.05, 1.15, FOOT + 0.5, toon(C.green3), { rot: [0, 0.2, 0] });
  k.box(0.1, 0.08, 0.03, -1.02, 1.0, FOOT + 0.69, toon(C.brass3), { rot: [0, 0.2, 0] });
  B.teaGlass(k, -0.62, 0.93, FOOT + 0.55);
  k.collide(-0.95, FOOT + 0.5, 0.95, 0.6);
  k.spot("safe", -0.95, 1.5, FOOT + 0.8, { reach: 1.8 });
  // the bench beside the lift, along the wall
  k.push(-1.15, 0, -2.1, EAST);
  P.bench(k, 1.9);
  k.pop();
  k.spot("memo", -0.95, 1.2, -1.9, { reach: 1.9 });

  // ------------------------------------------------------------------ reception
  const DESK = -4.75;
  H.hotelCounter(k, 7.6, DESK, 5.6);
  k.box(1.0, 1.42, 1.9, 9.95, 0, DESK - 1.2, B.wood("dark"), { worldUV: G });
  k.box(1.2, 0.14, 2.0, 9.95, 1.42, DESK - 1.2, B.wood("mid"), { worldUV: G });
  k.collide(9.95, DESK - 1.4, 1.1, 2.5);
  k.spot("reception", 7.4, 0, DESK - 1.3, { reach: 3.4 });
  // guest book, key book, desk bell
  k.box(0.95, 0.07, 0.66, 5.75, 1.56, DESK + 0.15, toon(C.red2), { rot: [0, 0.12, 0] });
  k.box(0.42, 0.04, 0.58, 5.53, 1.63, DESK + 0.18, toon(C.grey6), { rot: [0, 0.12, 0.05] });
  k.box(0.42, 0.04, 0.58, 5.97, 1.63, DESK + 0.12, toon(C.grey5), { rot: [0, 0.12, -0.05] });
  for (let i = 0; i < 4; i++)
    k.box(0.3, 0.006, 0.02, 5.53, 1.68, DESK - 0.02 + i * 0.12, toon(i === 3 ? C.green4 : C.ink4), { cast: false });
  k.box(0.6, 0.1, 0.45, 6.65, 1.56, DESK + 0.05, toon(C.green2), { rot: [0, -0.1, 0] });
  k.cyl(0.13, 0.15, 0.05, 7.25, 1.56, DESK + 0.25, toon(C.brass1), 10);
  k.sphere(0.11, 7.25, 1.63, DESK + 0.25, toon(C.brass3), { squash: [1, 0.7, 1] });
  k.spot("guestbook", 5.6, 2.0, DESK + 0.5, { reach: 2.3 });
  lamp(k, 8.15, 1.56, DESK - 0.1);
  // the fax machine
  B.propOr(k, "faxMachine", 9.2, 1.56, DESK + 0.05, -0.12, () => {
    k.box(1.0, 0.24, 0.72, 0, 0, 0, toon(C.grey5));
    k.box(0.96, 0.1, 0.34, 0, 0.24, -0.16, toon(C.grey4), { rot: [0.25, 0, 0] });
    k.box(0.6, 0.02, 0.5, 0.05, 0.36, -0.36, toon(C.grey6), { rot: [0.9, 0, 0] });
    k.box(0.24, 0.02, 0.14, -0.24, 0.25, 0.18, glow(C.green5, 1.2), { cast: false });
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++)
        k.box(0.07, 0.03, 0.06, 0.08 + c * 0.1, 0.25, 0.08 + r * 0.09, toon(C.ink4), { cast: false });
    k.box(0.2, 0.14, 0.6, -0.56, 0.1, 0.02, toon(C.ink3));
  });
  k.box(0.5, 0.02, 0.55, 9.2, 1.57, DESK + 0.6, toon(C.grey6), { rot: [0, 0.1, 0] });
  k.spot("fax", 9.35, 2.0, DESK + 0.5, { reach: 2.2 });
  // pigeonholes in the corner of the bay, over the end of the counter
  H.keyBoard(k, 9.75, BAY + 0.1);
  k.spot("keys", 10.2, 2.4, BAY + 0.7, { reach: 2.4 });
  // the wall behind Hany: name board; over the switchboard the clock, at a quarter past three
  sign(k, "HOTEL WINDSOR", 6.95, 3.3, BAY + 0.06, C.brass3, C.green1);
  k.cyl(0.52, 0.52, 0.12, 11.9, 3.55, BAY + 0.08, toon(C.brass1), 16, { rot: [Math.PI / 2, 0, 0] });
  k.cyl(0.42, 0.42, 0.04, 11.9, 3.55, BAY + 0.16, toon(C.grey6), 16, { rot: [Math.PI / 2, 0, 0] });
  k.box(0.3, 0.05, 0.03, 12.05, 3.58, BAY + 0.2, toon(C.ink1));
  k.box(0.05, 0.24, 0.03, 11.9, 3.58, BAY + 0.2, toon(C.ink1));

  // ------------------------------------------ the operator's corner, the window
  H.switchboard(k, 11.9, BAY + 0.55);
  k.spot("switchboard", 11.9, 1.9, BAY + 1.0, { reach: 2.5 });
  B.stool(k, 11.9, BAY + 1.65, C.red3);
  k.collide(11.9, BAY + 1.65, 0.8, 0.8);
  shutterWindow(k, 13.85, BAY, 0.75, 1.7);
  k.spot("street", 13.8, 2.2, BAY + 0.9, { reach: 2.4 });

  // ------------------------------------------------------------- the hall itself
  H.carvedTable(k, 10.9, -0.7);
  H.hallChair(k, 9.3, -0.8, EAST);
  H.hallChair(k, 11.2, 0.5, Math.PI);
  H.brassLamps(k, LIFT, 4.9, BACK + 1.0);
  H.print(k, -0.6, 3.6, BACK, "view");
  H.print(k, 3.6, 3.6, BACK);
  // the piano with its brass candle arms, and the dining-room doors past it
  k.push(14.35, 0, -2.3, -EAST);
  B.propOr(k, "piano", 0, 0, 0, 0, () => {
    k.box(3, 2.2, 1.0, 0, 0, 0, toon(C.ink3));
    k.box(2.6, 0.06, 0.4, 0, 1.2, 0.6, toon(C.grey6));
  });
  for (const s of [-0.9, 0.9]) {
    k.box(0.3, 0.05, 0.3, s, 1.85, 0.55, toon(C.brass2));
    k.cyl(0.04, 0.04, 0.26, s, 1.9, 0.66, toon(C.grey6), 6);
  }
  k.collide(0, 0, 3, 1.25);
  k.pop();
  k.cyl(0.36, 0.36, 0.12, 13.1, 0.86, -2.3, toon(C.wood1), 12);
  k.cyl(0.08, 0.2, 0.86, 13.1, 0, -2.3, toon(C.wood1), 8);
  k.collide(13.1, -2.3, 0.6, 0.6);
  H.frostedDoors(k, RIGHT, 1.0, -EAST);
  H.redArmchair(k, 13.4, 2.0, Math.PI);
  for (const [x, z, seed] of [
    [6.4, 2.2, 7],
    [-1.2, 2.45, 11],
    [14.4, -4.6, 5],
  ]) {
    B.propOr(k, "palmPot", x!, 0, z!, 0, () => P.pottedPlant(k, seed), { collide: false, scale: 0.9 });
    k.collide(x!, z!, 0.9, 0.9);
  }
  H.hatStand(k, 8.0, 2.3);
  // luggage waiting at the end of the counter
  k.box(1.1, 0.5, 0.7, 11.0, 0, -3.9, toon(C.wood4), { rot: [0, 0.3, 0] });
  k.box(0.9, 0.42, 0.55, 10.95, 0.5, -3.95, toon(C.red2), { rot: [0, -0.15, 0] });
  k.box(0.3, 0.1, 0.06, 10.95, 0.92, -3.95, toon(C.brass1));
  k.collide(11.0, -3.9, 1.2, 0.8);

  // the way in, on the cut edge: a worn mat and the metal detector
  const DOOR = 3.3;
  k.decal(2.6, 1.1, DOOR, 0.02, 2.3, toon(C.red2));
  k.decal(2.2, 0.75, DOOR, 0.024, 2.3, toon(C.red1));
  H.detectorGate(k, DOOR, 1.75);
  k.spot("exit", DOOR, 1.0, 2.4, { reach: 2.0 });

  // ------------------------------------------------------------------- lights
  k.light({
    kind: "point",
    pos: [7.9, 2.8, DESK + 0.4],
    color: "#ffd59a",
    intensity: 12,
    distance: 10,
    decay: 1.6,
    shadow: true,
  });
  // the sun over the square behind, low through the slats
  k.light({
    kind: "spot",
    pos: [19.5, 9.5, -14.5],
    target: new THREE.Vector3(10.2, 0, -2.0),
    color: "#ffc27a",
    intensity: 3.6,
    distance: 0,
    decay: 0,
    angle: 0.2,
    cookie: "blinds",
    shadow: true,
  });
  k.light({ kind: "point", pos: [13.6, 2.8, BAY + 1.4], color: "#ffdca0", intensity: 8, distance: 7, decay: 1.5 });
  k.light({
    kind: "point",
    pos: [LIFT, 3.0, FOOT + 0.5],
    color: "#ffd59a",
    intensity: 11,
    distance: 7,
    decay: 1.5,
    level: tremble,
  });
  k.light({ kind: "point", pos: [-1.0, 5.4, FOOT - 1.5], color: "#ffc88a", intensity: 7, distance: 7, decay: 1.5 });
  k.light({ kind: "point", pos: [10.9, 3.1, -1.0], color: "#ffc27a", intensity: 8, distance: 7, decay: 1.6 });
  // evening coming in from the street door, cool against the lamps
  k.light({ kind: "point", pos: [DOOR, 2.6, 2.8], color: "#8ab4ff", intensity: 5, distance: 7, decay: 1.4 });

  // high against the back wall: over open floor the blades read as something lying on it
  const ceiling = fans([[8.3, 5.75, BAY + 0.6]]);
  const group = k.build();
  group.add(...ceiling.objects);

  // the voile of the lounge's three windows
  const cloths = (
    [
      [-5.1, BACK, 0],
      [LEFT, -2.4, EAST],
      [LEFT, 1.4, EAST],
    ] as const
  ).map(([x, z, yaw]) => {
    const c = H.voile(yaw ? 0.3 : 0.62);
    c.object.position.set(x + (yaw ? 0.06 : 0), 4.05, z + (yaw ? 0 : 0.06));
    c.object.rotation.y = yaw;
    group.add(c.object);
    return c;
  });
  // the lamp in the lift, on a short cord
  const liftLamp = bulb(0.16, 2.2);
  const cord = new THREE.Group();
  cord.position.set(LIFT + 0.7, 3.95, FOOT - 0.7);
  liftLamp.ball.position.y = -0.27;
  cord.add(liftLamp.ball);
  group.add(cord);
  // calls coming in on the switchboard: a lamp winks until somebody plugs in
  const calls = Array.from({ length: 24 }, (_, i) => {
    const lit = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.08), glow(C.red5, 1.9));
    lit.position.set(11.4 + (i % 6) * 0.2, 1.645 + Math.floor(i / 6) * 0.22, BAY + 0.57);
    group.add(lit);
    return lit;
  });

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: DOOR, z: -0.6, yaw: Math.PI }, lift: { x: LIFT, z: FOOT + 1.6, yaw: 0 } },
    cameraBounds: { minX: -7.5, maxX: 7.2, minZ: -5, maxZ: -3.2 },
    ambience: "cairo",
    fill: { sky: "#6f6890", ground: "#42302a", intensity: 3.0 },
    // a breath from the street door and the open windows
    wind: { x: -0.1, z: 0.12, gusty: 1 },
    fx: [
      ...slats(13.85, BAY + 0.1, 1.6, new THREE.Vector3(-0.98, -1, 1.32), 0.028),
      {
        kind: "drift",
        colors: [C.wood7, C.brass3],
        boost: 0.8,
        box: { min: new THREE.Vector3(8.2, 0.3, -6.9), max: new THREE.Vector3(14.2, 4, -1.2) },
        count: 34,
        size: 0.05,
        fall: 0.06,
        sway: 0.6,
        carry: 1.4,
      },
      {
        kind: "drift",
        colors: [C.wood7, C.wood6],
        box: { min: new THREE.Vector3(-15, 0.5, -8.6), max: new THREE.Vector3(-3.4, 3.4, 1.5) },
        count: 26,
        size: 0.05,
        fall: 0.05,
        sway: 0.5,
        carry: 1.2,
      },
      // a cigarette left burning by the scraps, a pipe on the barrel table
      {
        kind: "plume",
        at: [new THREE.Vector3(-9.75, 1.76, -6.1), new THREE.Vector3(-5.25, 1.1, -2.0)],
        count: 16,
        height: 2.2,
        width: 0.5,
        size: 0.22,
        pace: 0.1,
        lean: 2.2,
        color: C.grey6,
        boost: 0.85,
        opacity: 0.4,
      },
      {
        kind: "halo",
        at: [
          new THREE.Vector3(-5.1, 4.1, -7.5),
          new THREE.Vector3(-8.35, 4.0, -7.9),
          new THREE.Vector3(-4.2, 4.15, 2.6),
        ],
        radius: 1.1,
        color: GOLD,
        strength: 0.07,
      },
      { kind: "halo", at: [new THREE.Vector3(8.15, 2.1, DESK - 0.1)], radius: 1.0, color: GOLD, strength: 0.09 },
      {
        kind: "halo",
        at: [new THREE.Vector3(11.9, 1.95, BAY + 0.6)],
        radius: 0.9,
        color: C.red4,
        strength: 0.06,
        waver: 0.5,
      },
    ],
    animate: (t) => {
      ceiling.spin(t);
      for (const c of cloths) c.sway(t);
      liftLamp.burn(tremble(t));
      cord.rotation.z = 0.05 * Math.sin(t * 1.7) * (0.4 + wind.gust);
      calls.forEach((lit, i) => {
        // each line has its own clock; about two of the two dozen are calling at any time
        const line = t / 5.3 + i * 0.619;
        const n = Math.sin(Math.floor(line) * 12.9 + i * 78.2) * 43758.5;
        lit.visible = n - Math.floor(n) < 0.13 && Math.sin(t * 7) > -0.4;
      });
    },
  };
}

// --------------------------------------------------------------------- room 21
function room(): SetDef {
  const BACK = -6.5;
  const W = 5;
  const k = new Kit();
  const { backWall, sideWall, floor, frontRail } = shell(k);
  const mats = {
    wall: toon("#ffffff", { map: roomWallTexture() }),
    pine: toon("#ffffff", { map: pineTexture() }),
  };
  floor(-W - T, W + T, BACK - T, FRONT, mats.pine, 4);
  backWall(-W - T, W + T, BACK, mats.wall);
  sideWall(-W - T / 2, BACK, FRONT, mats.wall);
  sideWall(W + T / 2, BACK, FRONT, mats.wall);
  frontRail(-W, W, FRONT);

  // the door to the corridor: white, half glazed, a fanlight over it
  const DX = -3.75;
  H.frostedDoors(k, DX, BACK, 0, true);
  sign(k, "21", DX, 4.2, BACK + 0.02, C.brass3, C.wood1);
  k.box(1.6, 0.04, 0.04, DX, 0.01, BACK + 0.16, glow(C.brass2, 0.9), { cast: false });
  k.spot("roomdoor", DX, 1.6, BACK + 0.6, { reach: 2.0 });

  H.wardrobe(k, -1.55, BACK);

  // the window, floor length curtains either side of the green shutters
  const WX = 1.0;
  shutterWindow(k, WX, BACK, 0.42, 1.9);
  k.box(3.7, 0.2, 0.3, WX, 4.18, BACK + 0.16, B.wood("dark"));
  H.drape(k, WX - 1.68, BACK, 0.24);
  H.drape(k, WX + 1.86, BACK, 0.32);
  // the two broken matches on the sill
  k.box(0.22, 0.03, 0.04, WX - 0.4, 1.11, BACK + 0.36, toon(C.wood7), { rot: [0, 0.5, 0], cast: false });
  k.box(0.18, 0.03, 0.04, WX - 0.1, 1.11, BACK + 0.4, toon(C.wood7), { rot: [0, -0.8, 0], cast: false });
  k.spot("shutters", WX, 1.6, BACK + 0.8, { reach: 2.1 });

  // the desk by the window under a wall lamp, its drawer forced, the chair pushed back
  const EX = 3.8;
  const EZ = -5.75;
  k.box(2.2, 0.12, 1.2, EX, 1.4, EZ, B.wood("mid"), { worldUV: G });
  for (const sx of [-0.98, 0.98])
    for (const sz of [-0.48, 0.48]) k.box(0.12, 1.4, 0.12, EX + sx, 0, EZ + sz, B.wood("dark"));
  k.box(1.1, 0.34, 1.0, EX + 0.4, 1.06, EZ, B.wood("dark"), { worldUV: G });
  k.box(0.9, 0.26, 0.3, EX + 0.4, 1.1, EZ + 0.64, B.wood("mid"), { worldUV: G });
  k.box(0.16, 0.06, 0.04, EX + 0.4, 1.2, EZ + 0.8, toon(C.brass2), { rot: [0, 0, 0.4] });
  k.box(0.6, 0.06, 0.75, EX - 0.65, 1.52, EZ + 0.05, toon(C.grey6), { rot: [0, 0.15, 0] });
  k.box(0.6, 0.02, 0.12, EX - 0.65, 1.58, EZ - 0.26, toon(C.red3), { rot: [0, 0.15, 0], cast: false });
  k.box(0.8, 0.05, 0.12, EX + 0.3, 1.52, EZ + 0.3, toon(C.grey5), { rot: [0, -0.3, 0] });
  k.box(0.6, 0.02, 0.35, EX + 0.4, 1.52, EZ - 0.2, toon(C.wood5), { rot: [0, 0.4, 0] });
  k.box(0.35, 0.02, 0.45, EX + 0.75, 1.53, EZ, toon(C.wood6), { rot: [0, -0.6, 0] });
  k.cyl(0.2, 0.18, 0.07, EX - 0.85, 1.52, EZ - 0.4, toon(C.brass1), 10);
  k.collide(EX, EZ, 2.3, 1.3);
  k.spot("roomdesk", EX, 1.8, EZ + 0.6, { reach: 2.1 });
  H.print(k, EX, 2.95, BACK, "view");
  k.box(0.14, 0.2, 0.2, EX - 1.0, 2.7, BACK + 0.12, toon(C.brass1));
  k.sphere(0.15, EX - 1.0, 3.02, BACK + 0.24, glow(C.light, 1.7), { cast: false });
  k.push(3.1, 0, -4.35, Math.PI + 0.5);
  P.clientChair(k);
  k.pop();

  // the bed, head to the left wall, and what stands by it
  H.ironBed(k, -3.15, -1.75, EAST);
  k.spot("bed", -2.4, 1.4, -1.75, { reach: 2.5 });
  k.box(0.8, 1.05, 0.7, -4.5, 0, 0.0, B.wood("mid"), { worldUV: G });
  k.box(0.06, 0.06, 0.2, -4.08, 0.7, 0.0, toon(C.brass2));
  k.collide(-4.5, 0, 0.8, 0.7);
  B.propOr(k, "rotaryPhone", -4.45, 1.05, 0.05, 0.5, () => k.box(0.5, 0.25, 0.4, 0, 0, 0, toon(C.ink2)));
  // the wall lamp over the bed: a shell of light on the side wall
  k.box(0.14, 0.12, 0.3, -4.92, 2.55, -0.2, toon(C.brass2));
  k.sphere(0.17, -4.78, 2.8, -0.2, glow(C.light, 2.2), { cast: false });

  // the washing corner, its glass turned to the light
  H.washstand(k, 4.25, -1.9, -EAST + 0.55);
  k.spot("mirror", 4.05, 1.9, -1.8, { reach: 2.0 });

  // two red armchairs and a round table on a small worn rug
  rug(k, 3.6, 2.6, 1.5, 0.6, "navy");
  k.cyl(0.62, 0.62, 0.08, 1.4, 1.05, 0.55, B.wood("light"), 16);
  k.cyl(0.08, 0.1, 1.05, 1.4, 0, 0.55, B.wood("dark"), 7);
  k.cyl(0.4, 0.46, 0.08, 1.4, 0, 0.55, B.wood("dark"), 10);
  k.collide(1.4, 0.55, 1.1, 1.1);
  k.box(0.6, 0.03, 0.42, 1.3, 1.13, 0.45, toon(C.grey5), { rot: [0, 0.5, 0] });
  k.box(0.56, 0.01, 0.05, 1.26, 1.165, 0.36, toon(C.ink3), { rot: [0, 0.5, 0], cast: false });
  B.teaGlass(k, 1.7, 1.13, 0.8);
  H.redArmchair(k, 2.9, 0.4, -EAST - 0.25);

  // the empty luggage bench with half a label, hat stand, television
  H.luggageBench(k, 4.0, 2.2);
  k.box(0.24, 0.02, 0.14, 4.1, 0.8, 2.3, toon(C.grey6), { rot: [0, 0.4, 0], cast: false });
  k.spot("luggage", 4.0, 1.0, 2.2, { reach: 1.9 });
  H.hatStand(k, -4.5, -4.3);
  H.televisionChest(k, -4.4, 1.9, EAST);

  k.light({
    kind: "spot",
    pos: [4.6, 8, -12.5],
    target: new THREE.Vector3(-0.1, 0, -2.4),
    color: "#ffc27a",
    intensity: 4.2,
    distance: 0,
    decay: 0,
    angle: 0.3,
    cookie: "blinds",
    shadow: true,
  });
  k.light({
    kind: "point",
    pos: [-4.2, 2.9, -0.3],
    color: "#ffd59a",
    intensity: 7,
    distance: 8,
    decay: 1.6,
    shadow: true,
  });
  k.light({ kind: "point", pos: [WX, 2.8, BACK + 1.2], color: "#ffdca0", intensity: 5, distance: 6, decay: 1.5 });
  k.light({ kind: "point", pos: [3.2, 3.1, BACK + 1.3], color: "#ffd59a", intensity: 6, distance: 6, decay: 1.6 });
  k.light({ kind: "point", pos: [DX, 2.6, BACK + 1.2], color: "#ffcf8a", intensity: 4, distance: 5, decay: 1.5 });
  // blue dusk pooling at the cut edge, so the warm window stays the focus
  k.light({ kind: "point", pos: [2.0, 3.0, 2.8], color: "#8ab4ff", intensity: 5, distance: 8, decay: 1.4 });

  const group = k.build();
  // the loose halves of the curtains
  const cloths = [
    [WX - 1.45, 0.5],
    [WX + 1.6, 0.66],
  ].map(([x, w]) => {
    const c = H.hanging(drapeTexture(), w!, 3.86, 0.5);
    c.object.position.set(x!, 4.06, BACK + 0.24);
    group.add(c.object);
    return c;
  });
  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: -3.2, z: -4.7, yaw: 0.6 } },
    cameraBounds: { minX: -0.6, maxX: 0.6, minZ: -3.4, maxZ: -2.2 },
    ambience: "cairo",
    fill: { sky: "#5c5878", ground: "#32221c", intensity: 2.6 },
    wind: { x: -0.05, z: 0.14, gusty: 1 },
    fx: [
      ...slats(WX, BACK + 0.1, 1.8, new THREE.Vector3(-0.59, -1, 1.26), 0.03),
      {
        kind: "drift",
        colors: [C.wood7, C.brass3],
        boost: 0.8,
        box: { min: new THREE.Vector3(-2.2, 0.3, -6.1), max: new THREE.Vector3(2.4, 3.8, -0.6) },
        count: 36,
        size: 0.05,
        fall: 0.05,
        sway: 0.6,
        carry: 1.2,
      },
      // one fly, between the tea glass and the window
      { kind: "swarm", at: [new THREE.Vector3(1.7, 1.9, 0.5)], count: 1, radius: 1.5, pace: 1.3, color: C.ink2 },
      {
        kind: "halo",
        at: [new THREE.Vector3(-4.78, 2.8, -0.2), new THREE.Vector3(EX - 1.0, 3.02, BACK + 0.3)],
        radius: 0.9,
        color: GOLD,
        strength: 0.09,
      },
    ],
    animate: (t) => {
      for (const c of cloths) c.sway(t);
    },
  };
}
