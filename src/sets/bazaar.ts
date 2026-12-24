/**
 * ch03 — the Kapalı Çarşı and the booksellers' court beside it.
 * West to east: Sahaflar court (bust, plane tree, trestles), the painted lane
 * (gate, carpets, lanterns, police desk, tea man), Osman's stall and the
 * bookbinder's nook. Accent: teal glass and brass.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { booksTexture, plankTexture, rugTexture, WALL_H } from "../engine/textures";
import * as B from "./bazaar-parts";
import {
  bazaarFloorTexture,
  bazaarWallTexture,
  boardTexture,
  cobbleTexture,
  courtyardWallTexture,
  flagTexture,
  gateViewTexture,
  kilimTexture,
} from "./bazaar-textures";
import * as P from "./props";
import { shell, T } from "./shell";

const FRONT = 3;
const BACK = -10;
const G: [number, number] = [1.5, 1.5];

export const buildBazaar: SetBuilder = () => {
  const k = new Kit();
  const { mats: base, wall, cap, backWall, sideWall, floor, frontRail } = shell(k);
  const mats = {
    lane: toon("#ffffff", { map: bazaarWallTexture() }),
    stone: toon("#ffffff", { map: courtyardWallTexture() }),
    flags: toon("#ffffff", { map: bazaarFloorTexture() }),
    cobble: toon("#ffffff", { map: cobbleTexture() }),
    planks: toon("#ffffff", { map: plankTexture() }),
    board: (text: string, fg?: string, bg?: string) =>
      toon("#ffffff", { map: boardTexture(text, fg, bg), emissive: C.ink2 }),
  };
  // boards lean toward the camera, or the 5-texel glyphs would be foreshortened away
  const sign = (text: string, x: number, y: number, z: number, fg?: string, bg?: string) => {
    const tex = boardTexture(text, fg, bg);
    const img = tex.image as HTMLCanvasElement;
    const w = (img.width || text.length * 4 + 8) / 16;
    k.push(x, y, z + 0.3);
    k.add(new THREE.BoxGeometry(w + 0.1, 13 / 16 + 0.1, 0.06), 0, -0.05, -0.044, toon(C.wood1), { rot: [-0.85, 0, 0] });
    k.add(new THREE.PlaneGeometry(w, 13 / 16), 0, 0, 0, mats.board(text, fg, bg), { rot: [-0.85, 0, 0], cast: false });
    k.pop();
  };

  // ------------------------------------------------------------------- shell
  floor(-17 - T, -6, BACK - T, FRONT, mats.cobble, 4);
  floor(-6, 6, BACK - T, FRONT, mats.flags, 4);
  floor(6, 17 + T, BACK - T, FRONT, mats.planks, 4);
  backWall(-17 - T, -6, BACK, mats.stone);
  backWall(-6, 17 + T, BACK, mats.lane);
  sideWall(-17 - T / 2, BACK, FRONT, mats.stone);
  sideWall(17 + T / 2, BACK, FRONT, mats.lane);
  // a waist-high wall with a wide gap between the court and the covered lane
  for (const [z0, z1] of [
    [BACK, -6.4],
    [-0.6, FRONT],
  ]) {
    wall(-6 - T / 2, -6, z0, z1, mats.stone, 0, 1.7);
    wall(-6, -6 + T / 2, z0, z1, mats.lane, 0, 1.7);
    cap(-6 - T / 2, -6 + T / 2, z0, z1, 1.7);
    k.collide(-6, (z0 + z1) / 2, T, z1 - z0);
  }
  for (const z of [-6.4, -0.6]) {
    B.pilaster(k, -6, z, 2.6, 0.8);
    k.sphere(0.24, -6, 2.86, z, toon(C.brass2));
  }
  frontRail(-17, 17, FRONT);
  // cornice along the painted back wall
  k.box(23, 0.14, 0.18, 5.5, WALL_H - 0.14, BACK + 0.09, base.trimLt);

  // ------------------------------------------------------------ booksellers' court
  for (const [x, hue] of [
    [-14.8, C.red3],
    [-11.4, C.green3],
    [-8.1, C.blue2],
  ] as const) {
    // a shop window full of books under a striped awning
    k.box(2.5, 2.4, 0.16, x, 0.9, BACK + 0.04, toon(C.wood2));
    k.panel(
      2.2,
      0.72,
      x,
      1.45,
      BACK + 0.13,
      toon("#ffffff", { map: booksTexture(2.2, 0.72, Math.round(-x)), emissive: C.wood1 }),
    );
    k.panel(
      2.2,
      0.72,
      x,
      2.35,
      BACK + 0.13,
      toon("#ffffff", { map: booksTexture(2.2, 0.72, Math.round(-x * 3)), emissive: C.wood1 }),
    );
    k.box(2.2, 0.07, 0.2, x, 1.9, BACK + 0.14, toon(C.wood4));
    k.box(2.6, 0.14, 0.34, x, 0.86, BACK + 0.14, toon(C.grey4));
    for (let i = 0; i < 9; i++)
      k.box(0.31, 0.08, 1.0, x - 1.24 + i * 0.31, 3.42, BACK + 0.45, toon(i % 2 ? hue : C.grey5), {
        rot: [0.42, 0, 0],
      });
    for (let i = 0; i < 9; i++)
      k.box(0.31, 0.22, 0.05, x - 1.24 + i * 0.31, 3.0, BACK + 0.92, toon(i % 2 ? hue : C.grey5));
  }
  sign("SAHAFLAR", -11.4, 4.15, BACK + 0.08, C.grey6, C.red2);

  B.bust(k, -11.4, -4.4);
  k.spot("bust", -11.4, 2.6, -4.4, { reach: 3.2 });
  B.planeTree(k, -15, -2.6);
  B.bookStall(k, -14.4, -7.6, 3);
  B.bookStall(k, -9.2, -7.6, 8);
  B.bookStall(k, -9.3, 0.4, 14, -0.18);
  B.bookStall(k, -15.2, 1.6, 21, 0.1);
  B.crate(k, -12.9, -7.9, 0, 0.3);
  B.bookPile(k, -12.9, 0.8, -7.9, 4, 31);
  B.crate(k, -7.4, -8.9, 0, -0.1);
  B.crate(k, -7.5, -8.9, 0.8, 0.25);
  B.bookPile(k, -12.2, 0, -1.6, 5, 33);
  B.bookPile(k, -11.6, 0, -1.1, 3, 35);
  k.push(-12.4, 0, 1.9, 0);
  P.bench(k, 2.2);
  k.pop();
  // pigeons pecking between the stalls
  for (const [x, z, ry] of [
    [-10.2, -2.4, 0.4],
    [-9.6, -2.9, 2.2],
    [-13.3, -4.8, 4.0],
  ]) {
    k.sphere(0.14, x, 0.18, z, toon(C.grey3), { squash: [1.3, 0.9, 0.9], rot: [0, ry, 0] });
    k.sphere(0.07, x + Math.cos(ry) * 0.18, 0.32, z - Math.sin(ry) * 0.18, toon(C.blue3));
  }

  // --------------------------------------------------------------- painted lane
  // pilasters carrying the arches
  for (const x of [-5.45, -2.75, 1.15, 5.7]) B.pilaster(k, x, BACK + 0.2, 2.9);
  B.arch(k, -4.1, 2.9, BACK + 0.2, 1.35);
  B.arch(k, -0.8, 2.6, BACK + 0.24, 1.8, 0.36);
  B.arch(k, 3.4, 2.6, BACK + 0.2, 2.05);
  B.arch(k, 9.4, 2.9, BACK + 0.2, 2.4);
  B.arch(k, 14.6, 2.9, BACK + 0.2, 2.1);

  // the gate to the sunlit street
  k.panel(3.4, 3.7, -0.8, 1.85, BACK + 0.02, litGate());
  k.panel(2.4, 0.66, -0.8, 3.95, BACK + 0.02, glow(C.blue4, 1.05));
  for (const s of [-1, 1]) {
    k.push(-0.8 + s * 1.95, 0, BACK + 0.55, -s * 1.15);
    k.box(0.9, 3.3, 0.14, 0, 0, 0, B.wood("mid"), { worldUV: G });
    for (const y of [0.4, 1.6, 2.8]) k.box(0.92, 0.12, 0.18, 0, y, 0, toon(C.ink4));
    k.sphere(0.07, -s * 0.3, 1.45, 0.14, toon(C.brass2));
    k.pop();
  }
  sign("NURUOSMANIYE", -0.8, 4.2, BACK + 0.45, C.brass3, C.blue0);
  k.decal(3.4, 2.6, -0.8, 0.012, BACK + 1.4, toon("#ffffff", { map: rugTexture(3.4, 2.6, "navy") }));
  k.spot("exit", -0.8, 1.8, -8.9, { reach: 3.0 });

  // carpet stall
  for (const [x, y, w, h, hue] of [
    [-4.55, 1.95, 1.5, 2.2, "red"],
    [-3.6, 2.35, 1.0, 1.5, "teal"],
  ] as const) {
    k.panel(w, h, x, y, BACK + (hue === "red" ? 0.08 : 0.14), toon("#ffffff", { map: kilimTexture(w, h, hue) }));
  }
  k.box(2.6, 0.06, 0.1, -4.1, 3.2, BACK + 0.16, toon(C.brass1));
  B.rugRoll(k, -5.2, BACK + 0.8, C.red3);
  B.rugRoll(k, -4.7, BACK + 0.6, C.blue2, 1.7, -0.06);
  for (let i = 0; i < 4; i++)
    k.box(1.4, 0.14, 0.9, -3.7, i * 0.14, BACK + 0.75, toon([C.red2, C.blue1, C.green3, C.red3][i]), {
      rot: [0, (i - 1.5) * 0.04, 0],
    });
  k.collide(-4.3, BACK + 0.6, 2.4, 1.2);
  k.spot("carpet", -4.0, 2.2, BACK + 1.2, { reach: 2.9 });

  // police desk under the last arch
  sign("POLIS", 3.4, 3.95, BACK + 0.5, C.grey6, C.blue1);
  k.panel(1.0, 0.66, 5.0, 2.6, BACK + 0.06, toon("#ffffff", { map: flagTexture() }));
  k.box(2.8, 0.12, 1.2, 3.5, 1.34, -7.1, B.wood("dark"), { worldUV: G });
  k.box(2.7, 1.34, 0.1, 3.5, 0, -6.58, B.wood("mid"), { worldUV: G });
  for (const sx of [-1.28, 1.28]) k.box(0.14, 1.34, 1.1, 3.5 + sx, 0, -7.1, B.wood("mid"), { worldUV: G });
  k.box(0.9, 0.3, 0.02, 3.5, 0.7, -6.51, toon(C.brass1));
  k.collide(3.5, -7.1, 2.8, 1.2);
  B.propOr(k, "computerCRT", 4.35, 1.46, -7.2, -0.5, () => {
    k.box(0.9, 0.1, 0.6, 0, 0, 0, toon(C.grey4));
    k.box(0.86, 0.68, 0.66, 0, 0.1, -0.05, toon(C.grey4));
    k.panel(0.66, 0.48, 0, 0.46, 0.29, glow(C.blue3, 0.9));
    for (let i = 0; i < 4; i++)
      k.box(0.4 - i * 0.05, 0.02, 0.01, -0.06, 0.6 - i * 0.09, 0.3, glow(C.blue5, 1.1), { cast: false });
  });
  for (let i = 0; i < 3; i++) {
    k.cyl(0.07, 0.09, 0.12, 2.5 + i * 0.22, 1.46, -6.9, toon(C.wood4), 8);
    k.sphere(0.07, 2.5 + i * 0.22, 1.64, -6.9, toon(C.ink2));
  }
  k.box(0.4, 0.04, 0.28, 3.2, 1.46, -6.85, toon(C.blue1));
  k.box(0.5, 0.03, 0.36, 3.55, 1.46, -7.25, toon(C.grey5), { rot: [0, 0.2, 0] });
  B.teaGlass(k, 2.6, 1.46, -7.4);
  k.spot("officer", 3.3, 0, -8.15, { reach: 3.4 });
  k.push(3.3, 0, -8.35, 0);
  P.clientChair(k);
  k.pop();
  for (const x of [5.2]) {
    k.push(x, 0, BACK + 0.7);
    P.filingCabinet(k);
    k.pop();
  }

  // the tea man and his stove
  k.box(1.3, 1.1, 0.8, -4.9, 0, -3.9, B.wood("mid"), { worldUV: G });
  k.box(1.4, 0.08, 0.9, -4.9, 1.1, -3.9, toon(C.brass1));
  B.caydanlik(k, -5.1, 1.18, -3.95);
  for (const [x, z] of [
    [-4.55, -3.7],
    [-4.35, -4.05],
    [-4.65, -4.15],
  ])
    B.teaGlass(k, x, 1.18, z);
  k.collide(-4.9, -3.9, 1.4, 0.9);
  // the hanging tray in the tea man's hand height
  k.cyl(0.36, 0.36, 0.04, -3.05, 1.55, -2.95, toon(C.brass2), 12);
  for (const a of [0, 2.1, 4.2])
    k.box(0.02, 0.75, 0.02, -3.05 + Math.sin(a) * 0.18, 1.58, -2.95 + Math.cos(a) * 0.18, toon(C.brass1), {
      rot: [Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24],
    });
  for (const dx of [-0.14, 0.1]) B.teaGlass(k, -3.05 + dx, 1.57, -2.95 + dx * 0.6);
  k.spot("teaman", -3.6, 0, -3.0, { face: 0.3 });

  // wall fountain against the dividing wall
  k.push(-5.55, 0, -8.0, Math.PI / 2);
  B.fountain(k);
  k.pop();
  k.spot("fountain", -4.9, 1.8, -8.0, { reach: 2.6 });

  // lantern seller's frame and wares
  for (const x of [0.95, 2.15]) k.box(0.08, 2.6, 0.08, x + 0.55, 0, -9.15, toon(C.ink4));
  k.box(1.3, 0.07, 0.07, 2.1, 2.6, -9.15, toon(C.ink4));
  for (let i = 0; i < 3; i++) {
    k.push(1.7 + i * 0.42, 2.6, -9.15);
    B.lantern(k, (["teal", "amber", "blue"] as const)[i], 0.2 + (i % 2) * 0.3, 0.7);
    k.pop();
  }
  k.spot("lantern", 1.9, 2.4, -8.9, { reach: 2.6 });

  // spice sacks and goods at the open front
  for (const [x, hue] of [
    [3.3, C.red4],
    [4.15, C.brass2],
    [5.0, C.green4],
  ] as const) {
    k.cyl(0.4, 0.36, 0.62, x, 0, 2.2, toon(C.wood6), 10);
    k.cyl(0.42, 0.42, 0.08, x, 0.6, 2.2, toon(C.wood7), 10);
    k.cyl(0.02, 0.3, 0.28, x, 0.66, 2.2, toon(hue), 10);
  }
  k.collide(4.15, 2.2, 2.5, 0.8);
  B.rugRoll(k, -5.3, 2.2, C.red3, 1.8, 0.1);
  B.rugRoll(k, -4.8, 2.5, C.green3, 1.5, -0.14);
  k.collide(-5.1, 2.3, 1.1, 0.8);
  k.decal(5.4, 3.6, 0.2, 0.012, -3.4, toon("#ffffff", { map: rugTexture(5.4, 3.6, "oxblood") }));

  // the stone sill between the lane's flags and Osman's boards
  k.box(0.3, 0.04, 12.4, 6, 0, -3.3, toon(C.grey1), { cast: false });
  k.box(0.07, 0.05, 12.4, 6.18, 0, -3.3, toon(C.brass0), { cast: false });
  // the shop cat, curled on a folded kilim
  k.box(1.3, 0.1, 1.0, 12.3, 0, 0.3, toon(C.green3), { rot: [0, 0.25, 0] });
  k.sphere(0.34, 12.3, 0.3, 0.3, toon(C.brass1), { squash: [1.35, 0.7, 1] });
  k.sphere(0.19, 12.0, 0.42, 0.52, toon(C.brass2));
  for (const s of [-1, 1]) k.box(0.08, 0.14, 0.06, 12.0 + s * 0.11, 0.55, 0.52, toon(C.brass1));
  k.box(0.56, 0.11, 0.12, 12.42, 0.16, 0.62, toon(C.brass2), { rot: [0, -0.2, 0] });

  // ------------------------------------------------------------- Osman's stall
  B.pilaster(k, 6.15, BACK + 1.0, 3.2, 0.6);
  k.collide(6.15, BACK + 1.0, 0.7, 0.6);
  B.stallShelves(k, 8.2, BACK + 0.45, 2.1, 3.45, 3);
  B.stallShelves(k, 10.55, BACK + 0.45, 2.4, 3.45, 11);
  sign("OSMAN KITAP", 7.7, 4.05, BACK + 0.42);
  sign("HŰSÉGKÖNYV", 11.25, 4.05, BACK + 0.42, C.grey6, C.red2);
  k.spot("pricebook", 7.2, 2.2, BACK + 1.0, { reach: 2.8 });
  B.bookPile(k, 11.6, 0, -8.6, 9, 41);
  B.bookPile(k, 7.0, 0, -8.7, 6, 43);

  k.decal(5.2, 4.0, 9.3, 0.012, -5.2, toon("#ffffff", { map: kilimTexture(5.2, 4.0, "red") }));
  // the counter
  k.box(3.7, 0.14, 1.2, 9.4, 1.4, -4.2, B.wood("light"), { worldUV: G });
  k.box(3.5, 1.4, 0.9, 9.4, 0, -4.25, B.wood("dark"), { worldUV: G });
  for (let i = 0; i < 4; i++) {
    k.box(0.7, 0.9, 0.05, 8.05 + i * 0.9, 0.26, -3.79, B.wood("mid"), { worldUV: G });
    k.box(0.16, 0.16, 0.04, 8.05 + i * 0.9, 0.64, -3.76, toon(C.brass2), { rot: [0, 0, 0.78] });
  }
  k.collide(9.4, -4.2, 3.7, 1.2);
  // open notebook, spike with receipts, the matchbook, the glasses
  B.propOr(k, "openBook", 10.2, 1.54, -4.15, 0.12, () => {
    k.box(0.92, 0.04, 0.62, 0, 0, 0, toon(C.red2));
    k.box(0.42, 0.05, 0.56, -0.22, 0.03, 0, toon(C.grey6), { rot: [0, 0, 0.06] });
    k.box(0.42, 0.05, 0.56, 0.22, 0.03, 0, toon(C.grey5), { rot: [0, 0, -0.06] });
    for (let i = 0; i < 4; i++) {
      k.box(0.3, 0.005, 0.02, -0.22, 0.09, -0.18 + i * 0.11, toon(C.ink4), { cast: false });
      k.box(0.3, 0.005, 0.02, 0.22, 0.09, -0.18 + i * 0.11, toon(i === 2 ? C.green4 : C.ink4), { cast: false });
    }
  });
  k.cyl(0.1, 0.12, 0.05, 10.95, 1.54, -4.0, toon(C.brass1), 8);
  k.box(0.025, 0.42, 0.025, 10.95, 1.58, -4.0, toon(C.grey4));
  k.box(0.28, 0.015, 0.34, 10.95, 1.8, -4.0, toon(C.grey6), { rot: [0, 0.4, 0] });
  k.push(11.05, 1.54, -4.45, 0.5);
  P.matchbook(k);
  k.pop();
  B.teaGlass(k, 9.35, 1.54, -3.95);
  B.teaGlass(k, 8.95, 1.54, -4.35);
  B.bookPile(k, 8.05, 1.54, -4.4, 4, 47);
  k.box(0.22, 0.03, 0.22, 9.6, 1.55, -4.4, toon(C.brass2), { rot: [0, 0.4, 0] });
  // brass oil-lamp style counter light
  k.cyl(0.2, 0.26, 0.1, 7.9, 1.54, -3.9, toon(C.brass1), 10);
  k.cyl(0.04, 0.04, 0.62, 7.9, 1.62, -3.9, toon(C.brass2), 6);
  k.cyl(0.16, 0.34, 0.3, 7.9, 2.2, -3.9, toon(C.green3, { emissive: C.green1, side: THREE.DoubleSide }), 10);
  k.sphere(0.07, 7.9, 2.16, -3.9, glow(C.light, 2.4), { cast: false });
  k.spot("counter", 11.0, 2.0, -3.9, { reach: 2.6 });
  k.spot("papers", 9.2, 2.0, -3.7, { reach: 2.4 });
  B.stool(k, 9.5, -5.75, C.green3);
  k.spot("osman", 9.5, 0, -5.55, { reach: 3.2 });

  // where the customer sits
  B.stool(k, 7.2, -1.3);
  k.collide(7.2, -1.3, 0.85, 0.85);
  B.teaTable(k, 8.6, -1.1);
  B.stool(k, 10.0, -1.2, C.blue2);
  k.collide(10.0, -1.2, 0.85, 0.85);
  k.spot("stool", 6.9, 1.4, -0.9, { reach: 2.4 });
  // samovar and goods beside the stall
  B.propOr(k, "samovar", 11.6, 0, -2.6, 0, () => {
    k.cyl(0.24, 0.3, 0.16, 0, 0, 0, toon(C.brass1), 10);
    k.cyl(0.3, 0.22, 0.62, 0, 0.16, 0, toon(C.brass2), 12);
    k.cyl(0.14, 0.3, 0.14, 0, 0.78, 0, toon(C.brass2), 12);
    k.cyl(0.12, 0.12, 0.12, 0, 0.92, 0, toon(C.brass3), 8);
    k.box(0.16, 0.05, 0.05, 0.34, 0.32, 0, toon(C.brass3));
  });
  k.collide(11.6, -2.6, 0.7, 0.7);
  B.crate(k, 11.5, 1.8, 0, 0.3);
  B.bookPile(k, 11.5, 0.8, 1.8, 5, 49);
  B.crate(k, 10.4, 2.3, 0, -0.2);
  B.bookPile(k, 6.6, 0, 1.9, 6, 51);
  B.bookPile(k, 7.3, 0, 2.3, 3, 53);
  k.collide(10.9, 2.0, 2.4, 1.2);

  // ---------------------------------------------------------- the binder's nook
  // a tall case between the two shops, open toward the binder
  k.push(12.45, 0, -7.9, Math.PI / 2);
  B.stallShelves(k, 0, 0, 3.6, 3.45, 23);
  k.pop();
  B.stallShelves(k, 15.6, BACK + 0.45, 2.4, 2.5, 29);
  // hides and marbled papers hung to dry
  k.box(3.4, 0.06, 0.06, 14.5, 4.1, BACK + 0.2, toon(C.wood4));
  [C.red3, C.wood5, C.green3, C.blue2, C.wood6].forEach((hue, i) => {
    k.box(0.52, 0.9 + (i % 2) * 0.24, 0.04, 13.3 + i * 0.6, 3.1 - (i % 2) * 0.24, BACK + 0.22, toon(hue), {
      rot: [0, 0, (i - 2) * 0.03],
    });
  });
  // workbench with the screw press
  k.box(3.4, 0.14, 1.3, 14.7, 1.3, -5.2, B.wood("light"), { worldUV: G });
  for (const sx of [-1.55, 1.55])
    for (const sz of [-0.5, 0.5]) k.box(0.16, 1.3, 0.16, 14.7 + sx, 0, -5.2 + sz, B.wood("mid"));
  k.box(3.1, 0.08, 1.0, 14.7, 0.4, -5.2, B.wood("mid"), { worldUV: G });
  k.collide(14.7, -5.2, 3.4, 1.3);
  k.box(0.9, 0.14, 0.7, 13.8, 1.44, -5.2, toon(C.wood4));
  k.box(0.7, 0.16, 0.5, 13.8, 1.58, -5.2, toon(C.red4));
  k.box(0.9, 0.14, 0.7, 13.8, 1.74, -5.2, toon(C.wood4));
  for (const sx of [-0.38, 0.38]) k.cyl(0.04, 0.04, 0.8, 13.8 + sx, 1.44, -5.2, toon(C.grey2), 6);
  k.box(0.96, 0.1, 0.14, 13.8, 2.2, -5.2, toon(C.ink4));
  k.cyl(0.05, 0.05, 0.5, 13.8, 1.9, -5.2, toon(C.grey4), 6);
  k.cyl(0.26, 0.26, 0.05, 13.8, 2.4, -5.2, toon(C.ink3), 10);
  // sewing frame
  k.box(1.0, 0.06, 0.5, 15.2, 1.44, -5.25, B.wood("mid"));
  for (const sx of [-0.46, 0.46]) k.box(0.07, 0.8, 0.07, 15.2 + sx, 1.5, -5.4, B.wood("dark"));
  k.box(1.0, 0.07, 0.07, 15.2, 2.28, -5.4, B.wood("dark"));
  for (let i = 0; i < 5; i++) k.box(0.012, 0.78, 0.012, 14.92 + i * 0.14, 1.5, -5.4, toon(C.grey6), { cast: false });
  k.box(0.5, 0.12, 0.34, 15.2, 1.5, -5.2, toon(C.grey5));
  // glue pot, tools, loose sheets
  k.cyl(0.14, 0.16, 0.22, 16.15, 1.44, -4.9, toon(C.ink3), 8);
  k.cyl(0.02, 0.02, 0.4, 16.2, 1.6, -4.9, toon(C.wood6), 4, { rot: [0, 0, -0.5] });
  for (let i = 0; i < 4; i++)
    k.box(0.04, 0.03, 0.4, 14.35 + i * 0.1, 1.44, -4.75, toon(i % 2 ? C.grey4 : C.wood7), { rot: [0, 0.2 * i, 0] });
  k.box(0.5, 0.02, 0.36, 15.6, 1.44, -4.8, toon(C.grey6), { rot: [0, -0.3, 0] });
  k.spot("binder", 14.5, 0, -6.55, { reach: 3.6 });
  B.bookPile(k, 16.4, 0, -8.4, 10, 57);
  B.bookPile(k, 12.95, 0, -5.4, 4, 59);
  B.crate(k, 16.2, -1.8, 0, 0.1);
  B.bookPile(k, 16.2, 0.8, -1.8, 4, 61);
  k.collide(16.2, -1.8, 1, 1);
  k.decal(3.6, 3.0, 14.5, 0.012, -2.6, toon("#ffffff", { map: kilimTexture(3.6, 3.0, "teal") }));

  // ------------------------------------------------------------------- lights
  const animated = new THREE.Group();
  const swings: { g: THREE.Group; phase: number; amp: number }[] = [];
  type Hue = "teal" | "amber" | "red" | "blue";
  /** A swinging lantern on a brass bracket, chain dropping from (x, y, z). */
  const hang = (x: number, y: number, z: number, hue: Hue, drop: number, size = 1) => {
    const lk = new Kit();
    B.lantern(lk, hue, drop, size);
    const g = lk.build();
    g.position.set(x, y, z);
    animated.add(g);
    swings.push({ g, phase: x * 1.7 + z, amp: 0.025 + Math.min(0.02, drop * 0.01) });
    k.box(0.08, 0.08, z - BACK, x, y, (z + BACK) / 2, toon(C.brass0), { cast: false });
  };
  const pool = (x: number, y: number, z: number, hue: Hue, intensity: number, distance: number) => {
    const color = { teal: "#39d0c8", amber: "#ffc27a", red: "#ff8a5a", blue: "#8ab4ff" }[hue];
    k.light({ kind: "point", pos: [x, y, z], color, intensity, distance, decay: 1.5, flicker: "bulb", seed: x });
  };
  // under the arches, where the eye can tell they hang
  hang(-2.75, 4.5, -9.1, "teal", 0.5, 1.4);
  hang(1.15, 4.5, -9.1, "amber", 0.7, 1.4);
  hang(5.7, 4.5, -9.1, "teal", 0.5, 1.4);
  hang(12.9, 4.5, -9.1, "amber", 0.6);
  hang(-6.9, 4.3, -9.1, "amber", 0.5, 0.9);
  pool(-3.3, 2.8, -6.1, "teal", 10, 9);
  pool(1.9, 3.1, -6.1, "amber", 10, 9);
  pool(-2.0, 3.4, -1.3, "red", 4, 7);
  pool(4.7, 2.7, -1.8, "teal", 8, 8);
  pool(12.0, 2.4, -2.7, "amber", 8, 8);
  pool(-7.3, 2.3, -5.3, "amber", 6, 8);

  // Osman's counter lamp: the warm heart of the set
  k.light({
    kind: "point",
    pos: [7.9, 2.5, -3.5],
    color: "#ffd59a",
    intensity: 13,
    distance: 11,
    decay: 1.6,
    shadow: true,
  });
  k.light({ kind: "point", pos: [9.6, 4.1, -8.2], color: "#ffcf8a", intensity: 6, distance: 6, decay: 1.5 });
  // binder's work lamp
  k.cyl(0.18, 0.3, 0.22, 14.7, 3.25, -5.6, toon(C.green3, { emissive: C.green1, side: THREE.DoubleSide }), 10);
  k.box(0.03, 1.6, 0.03, 14.7, 3.45, -5.6, toon(C.ink4), { cast: false });
  k.sphere(0.07, 14.7, 3.22, -5.6, glow(C.light, 2.4), { cast: false });
  k.light({
    kind: "point",
    pos: [14.7, 3.0, -5.0],
    color: "#ffd59a",
    intensity: 11,
    distance: 9,
    decay: 1.6,
    flicker: "bulb",
  });
  // tea burner and police desk
  k.light({ kind: "point", pos: [-5.0, 1.7, -3.4], color: "#ff8a5a", intensity: 3, distance: 4, decay: 1.5 });
  k.light({ kind: "point", pos: [3.2, 3.2, -6.6], color: "#c9dbe6", intensity: 4.5, distance: 6, decay: 1.6 });
  // daylight falling in through the gate
  k.light({ kind: "point", pos: [-0.8, 3.0, -8.4], color: "#dfe8ff", intensity: 9, distance: 9, decay: 1.5 });
  // late sun on the open court, through the plane tree
  k.light({
    kind: "spot",
    pos: [-24, 20, 8],
    target: new THREE.Vector3(-11.5, 0, -4),
    color: "#ffd59a",
    intensity: 3.1,
    distance: 0,
    decay: 0,
    angle: 0.27,
    shadow: true,
  });
  // shop windows of the court
  for (const x of [-14.8, -11.4, -8.1])
    k.light({ kind: "point", pos: [x, 2.3, BACK + 1.3], color: "#ffcf8a", intensity: 3.5, distance: 5, decay: 1.5 });

  const group = k.build();
  group.add(animated);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: -0.8, z: 0.4, yaw: Math.PI } },
    cameraBounds: { minX: -4.5, maxX: 4.5, minZ: -5.2, maxZ: -3.4 },
    ambience: "bazaar",
    fill: { sky: "#565f86", ground: "#2c1b22", intensity: 3.0 },
    dust: [
      { min: new THREE.Vector3(-2.6, 0.4, -9.4), max: new THREE.Vector3(1.4, 3.6, -5), count: 30, color: C.blue4 },
      { min: new THREE.Vector3(7, 0.6, -8), max: new THREE.Vector3(12, 3.4, -3), count: 16, color: C.brass3 },
    ],
    smoke: [new THREE.Vector3(-5.1, 2.15, -3.95), new THREE.Vector3(9.35, 1.76, -3.95)],
    animate: (t) => {
      for (const s of swings) {
        s.g.rotation.z = Math.sin(t * 0.9 + s.phase) * s.amp;
        s.g.rotation.x = Math.sin(t * 0.6 + s.phase * 2) * s.amp * 0.5;
      }
    },
  };
};

/** The bright gateway is unlit so it reads as day outside. */
function litGate() {
  gate ??= new THREE.MeshBasicMaterial({
    map: gateViewTexture(),
    toneMapped: false,
    color: new THREE.Color(1.1, 1.1, 1.1),
  });
  return gate;
}
let gate: THREE.MeshBasicMaterial | undefined;
