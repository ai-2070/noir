/** Procedural textures of the county court. OWNER: lane C2. */
import * as THREE from "three";
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/** Ochre plaster over dark panelled oak. 2u wide. */
export function courtWall() {
  return cached("ct-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(301);
    rect(ctx, 0, 0, 32, WH, C.wood6);
    speckle(ctx, 32, WH, r, [C.wood5], 0.07);
    rect(ctx, 0, 0, 32, 4, C.grey4);
    rect(ctx, 0, 4, 32, 1, C.wood4);
    for (let x = 0; x < 32; x += 4) rect(ctx, x, 5, 2, 2, C.grey4);
    const top = WH - 38;
    rect(ctx, 0, top, 32, 38, C.wood3);
    rect(ctx, 0, top, 32, 2, C.wood5);
    rect(ctx, 0, top + 2, 32, 1, C.wood1);
    // two raised fields per repeat
    for (const x of [2, 18]) {
      rect(ctx, x, top + 6, 12, 25, C.wood1);
      rect(ctx, x + 1, top + 7, 11, 24, C.wood4);
      rect(ctx, x + 2, top + 8, 9, 22, C.wood2);
      for (let i = 0; i < 6; i++) rect(ctx, x + 3 + Math.floor(r() * 7), top + 9 + Math.floor(r() * 16), 1, 4, C.wood3);
    }
    rect(ctx, 0, WH - 5, 32, 5, C.wood1);
    rect(ctx, 0, WH - 5, 32, 1, C.wood4);
    return toTexture(canvas);
  });
}

/** Herringbone oak parquet. 2u repeat. */
export function parquet() {
  return cached("ct-parquet", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const tones = [C.wood3, C.wood3, C.wood4, C.wood3];
    const r = rng(307);
    const shade = Array.from({ length: 64 }, () => Math.floor(r() * tones.length));
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        // columns of 8, planks of 4 running diagonally, mirrored per column
        const col = Math.floor(x / 8);
        const u = col % 2 ? x % 8 : 7 - (x % 8);
        const v = (y + u) % 32;
        const plank = Math.floor(v / 4);
        const joint = v % 4 === 0 || x % 8 === 0;
        rect(ctx, x, y, 1, 1, joint ? C.wood2 : tones[shade[col * 8 + plank]]);
      }
    return toTexture(canvas);
  });
}

/** The Hungarian arms with the crown: Árpád stripes and the double cross. */
export function coatOfArms() {
  return cached("ct-arms", () => {
    const W = 26;
    const H = 32;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.wood2);
    rect(ctx, 1, 1, W - 2, H - 2, C.wood1);
    // the crown, its cross tilted as it has been for centuries
    rect(ctx, 7, 7, 12, 4, C.brass2);
    rect(ctx, 8, 5, 10, 2, C.brass3);
    rect(ctx, 10, 4, 6, 1, C.brass3);
    line(ctx, 12, 1, 14, 3, C.brass3);
    rect(ctx, 11, 2, 3, 1, C.brass3);
    for (const x of [8, 12, 16]) rect(ctx, x, 8, 2, 2, C.red4);
    // shield
    for (let y = 0; y < 18; y++) {
      const inset = y < 12 ? 0 : Math.floor((y - 11) ** 2 / 4);
      const x0 = 4 + inset;
      const x1 = 22 - inset;
      if (x1 <= x0) continue;
      const stripe = Math.floor((y * 8) / 18) % 2 ? C.grey6 : C.red4;
      rect(ctx, x0, 12 + y, Math.max(0, 13 - x0), 1, stripe);
      rect(ctx, 13, 12 + y, Math.max(0, x1 - 13), 1, C.red3);
    }
    // three green hills, the crown ring, the double cross
    rect(ctx, 14, 25, 7, 2, C.green3);
    rect(ctx, 16, 23, 3, 2, C.green4);
    rect(ctx, 15, 22, 5, 1, C.brass2);
    rect(ctx, 17, 14, 1, 8, C.grey6);
    rect(ctx, 15, 15, 5, 1, C.grey6);
    rect(ctx, 16, 18, 3, 1, C.grey6);
    return toTexture(canvas, false);
  });
}

/** A presiding judge of another century, going brown in his frame. */
export function portrait(seed: number) {
  return cached("ct-portrait-" + seed, () => {
    const W = 18;
    const H = 22;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(311 + seed);
    rect(ctx, 0, 0, W, H, C.brass1);
    rect(ctx, 1, 1, W - 2, H - 2, C.brass2);
    rect(ctx, 2, 2, W - 4, H - 4, C.wood1);
    speckle(ctx, W - 2, H - 2, r, [C.wood0], 0.2);
    rect(ctx, 4, 13, 10, 7, C.ink2);
    rect(ctx, 8, 13, 2, 4, C.grey5);
    rect(ctx, 6, 6, 6, 7, C.skin0);
    rect(ctx, 6, 5, 6, 2, seed % 2 ? C.grey3 : C.wood2);
    rect(ctx, 7, 8, 1, 1, C.ink1);
    rect(ctx, 10, 8, 1, 1, C.ink1);
    rect(ctx, 6, 11, 6, seed % 2 ? 2 : 1, seed % 2 ? C.grey4 : C.wood2);
    return toTexture(canvas, false);
  });
}

/** A typed hearing list pinned beside a door. */
export function hearingList() {
  return cached("ct-list", () => {
    const W = 30;
    const H = 38;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(317);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 1, C.grey6);
    drawPixelText(ctx, "B.55", 8, 4, C.ink2);
    rect(ctx, 3, 11, 24, 1, C.ink4);
    for (let i = 0; i < 7; i++) {
      rect(ctx, 3, 14 + i * 3, 4, 1, C.grey1);
      rect(ctx, 9, 14 + i * 3, 10 + Math.floor(r() * 9), 1, C.grey2);
    }
    rect(ctx, 14, 0, 2, 2, C.red4);
    return toTexture(canvas, false);
  });
}

/** Painted board over a door. */
export function doorPlate(text: string) {
  return cached("ct-plate-" + text, () => {
    const W = textWidth(text) + 6;
    const H = 11;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.brass1);
    rect(ctx, 1, 1, W - 2, H - 2, C.ink2);
    drawPixelText(ctx, text, 3, 4, C.brass3);
    return toTexture(canvas, false);
  });
}

/** April to November: the kitchen calendar, one page. */
export function kitchenCalendar() {
  return cached("ct-calendar", () => {
    const W = 26;
    const H = 30;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 11, C.red3);
    drawPixelText(ctx, "NOV", 7, 4, C.grey6);
    for (let d = 0; d < 30; d++) {
      const col = (d + 2) % 7;
      const row = Math.floor((d + 2) / 7);
      rect(ctx, 3 + col * 3, 14 + row * 3, 2, 1, col >= 5 ? C.red3 : C.grey2);
    }
    return toTexture(canvas, false);
  });
}

/** The city asleep, seen from a fourth floor kitchen: a few lit windows. */
export function nightView() {
  return cached("ct-night", () => {
    const W = 48;
    const H = 40;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(331);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 0, 0, W, 14, C.ink3);
    for (let i = 0; i < 18; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * 12), 1, 1, C.blue3);
    let x = 0;
    while (x < W) {
      const w = 7 + Math.floor(r() * 9);
      const y = 16 + Math.floor(r() * 12);
      rect(ctx, x, y, w, H - y, C.ink2);
      for (let wy = y + 3; wy < H - 2; wy += 5)
        for (let wx = x + 2; wx < x + w - 2; wx += 4) {
          const lit = r();
          rect(ctx, wx, wy, 2, 2, lit < 0.12 ? C.brass2 : lit < 0.17 ? C.neonTeal : C.ink4);
        }
      x += w + 1;
    }
    for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 3, C.blue2);
    return toTexture(canvas, false);
  });
}

/** Stone floor of the corridors: two greys and a lot of chips. 2u repeat. */
export function terrazzo() {
  return cached("ct-terrazzo", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(337);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) rect(ctx, x * 16, y * 16, 16, 16, (x + y) % 2 ? C.grey1 : C.grey0);
    speckle(ctx, 32, 32, r, [C.grey3, C.wood4, C.ink3], 0.14);
    for (const at of [0, 16]) {
      rect(ctx, 0, at, 32, 1, C.ink3);
      rect(ctx, at, 0, 1, 32, C.ink3);
    }
    return toTexture(canvas);
  });
}

/** Unlit and slightly over-bright, so a window reads as the light source. */
export const daylight = (map: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(1.25) });

/**
 * A grey Pécs November through a tall window: overcast sky, the Mecsek with the
 * TV tower on its ridge, tiled roofs and a half-bare tree. Also used by day in
 * the police building.
 */
export function mecsekDay(seed: number, W = 40, spring = false) {
  return cached(`ct-mecsek-${seed}-${W}-${spring}`, () => {
    const H = 52;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(347 + seed);
    rect(ctx, 0, 0, W, H, C.blue5);
    rect(ctx, 0, 0, W, 6, C.blue4);
    for (let i = 0; i < 5; i++)
      rect(ctx, Math.floor(r() * (W - 10)), 4 + Math.floor(r() * 10), 9 + Math.floor(r() * 8), 2, C.grey6);
    // the ridge, rising toward one side
    const west = seed % 2 === 0;
    for (let x = 0; x < W; x++) {
      const t = west ? x / W : 1 - x / W;
      const y = Math.round(27 - 9 * t + Math.sin((x + seed) / 5) * 1.5);
      rect(ctx, x, y, 1, H - y, C.blue3);
      rect(ctx, x, y + 5, 1, H - y - 5, r() < 0.3 ? C.green4 : C.green3);
    }
    // the TV tower on the Misina
    if (west) {
      rect(ctx, W - 10, 6, 1, 16, C.blue2);
      rect(ctx, W - 12, 11, 5, 3, C.blue2);
      rect(ctx, W - 11, 10, 3, 1, C.blue2);
    }
    // roofs below, with chimneys
    let x = 0;
    while (x < W) {
      const w = 9 + Math.floor(r() * 8);
      const y = 34 + Math.floor(r() * 7);
      rect(ctx, x, y, w, 7, r() < 0.5 ? C.red3 : "#8c4b2a");
      rect(ctx, x, y, w, 1, C.red4);
      rect(ctx, x + 2, y - 3, 2, 3, C.grey2);
      rect(ctx, x, y + 7, w, H - y - 7, r() < 0.5 ? C.grey5 : C.wood7);
      for (let wx = x + 2; wx < x + w - 2; wx += 4) rect(ctx, wx, y + 10, 2, 4, C.blue1);
      x += w + 1;
    }
    // a plane tree, losing its leaves or just getting them
    const tx = west ? 6 : W - 7;
    line(ctx, tx, H, tx, 30, C.wood2);
    for (const [dx, dy] of [
      [-6, -7],
      [5, -9],
      [-3, -13],
      [7, -3],
      [-7, 1],
    ])
      line(ctx, tx, 36, tx + dx, 36 + dy, C.wood2);
    for (let i = 0; i < 46; i++)
      rect(
        ctx,
        tx - 8 + Math.floor(r() * 16),
        22 + Math.floor(r() * 17),
        2,
        1,
        r() < 0.5 ? (spring ? C.green5 : C.brass2) : spring ? C.green4 : "#a8603a",
      );
    return toTexture(canvas, false);
  });
}
