/** Procedural textures of the two Tokyo rooms. OWNER: lane C4. */
import * as THREE from "three";
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/** Ito's office: cool grey stone panels with shadow joints. 2u wide. */
export function officeWall() {
  return cached("tokyo-office-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(71);
    rect(ctx, 0, 0, 32, WH, C.blue1);
    speckle(ctx, 32, WH, r, [C.blue0, C.ink5], 0.06);
    for (const y of [0, 24, 48]) {
      rect(ctx, 0, y, 32, 1, C.ink3);
      rect(ctx, 0, y + 1, 32, 1, C.blue2);
    }
    rect(ctx, 0, 0, 1, WH, C.ink3);
    rect(ctx, 1, 0, 1, WH, C.blue2);
    rect(ctx, 0, WH - 5, 32, 5, C.ink2);
    rect(ctx, 0, WH - 5, 32, 1, C.grey2);
    return toTexture(canvas);
  });
}

export function carpetTiles() {
  return cached("tokyo-carpet", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(72);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const a = (x + y) % 2;
        rect(ctx, x * 16, y * 16, 16, 16, a ? C.ink4 : C.blue0);
        for (let i = 1; i < 16; i += 3)
          rect(ctx, x * 16 + (a ? i : 0), y * 16 + (a ? 0 : i), a ? 1 : 16, a ? 16 : 1, a ? C.ink3 : C.ink4);
        rect(ctx, x * 16, y * 16, 16, 1, C.ink2);
        rect(ctx, x * 16, y * 16, 1, 16, C.ink2);
      }
    speckle(ctx, 32, 32, r, [C.ink3, C.ink5], 0.06);
    return toTexture(canvas);
  });
}

/** Earth plaster between dark posts. 3u wide. */
export function plaster() {
  return cached("tokyo-plaster", () => {
    const { canvas, ctx } = makeCanvas(48, WH);
    const r = rng(73);
    rect(ctx, 0, 0, 48, WH, C.wood4);
    speckle(ctx, 48, WH, r, [C.wood3, C.wood5, C.brass0], 0.16);
    rect(ctx, 0, 0, 4, WH, C.wood1);
    rect(ctx, 1, 0, 1, WH, C.wood3);
    rect(ctx, 0, 12, 48, 4, C.wood1);
    rect(ctx, 0, 13, 48, 1, C.wood3);
    rect(ctx, 0, WH - 14, 48, 14, C.wood2);
    rect(ctx, 0, WH - 14, 48, 1, C.wood5);
    for (let x = 0; x < 48; x += 8) rect(ctx, x, WH - 13, 1, 13, C.wood1);
    return toTexture(canvas);
  });
}

/** The alley's board fence, rain-dark. */
export function fence() {
  return cached("tokyo-fence", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(74);
    for (let x = 0; x < 32; x += 4) {
      rect(ctx, x, 0, 4, WH, x % 8 ? C.wood1 : C.wood2);
      rect(ctx, x, 0, 1, WH, C.ink1);
    }
    for (const y of [10, 48]) {
      rect(ctx, 0, y, 32, 3, C.wood0);
      rect(ctx, 0, y, 32, 1, C.wood3);
    }
    speckle(ctx, 32, WH, r, [C.wood0, C.ink3], 0.08);
    return toTexture(canvas);
  });
}

/** Tatami: one 4u x 2u pair of mats with cloth borders. */
export function tatami() {
  return cached("tokyo-tatami", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(75);
    rect(ctx, 0, 0, 64, 64, C.brass1);
    for (let y = 0; y < 64; y += 4) rect(ctx, 0, y, 64, 1, C.brass0);
    speckle(ctx, 64, 64, r, [C.wood6, C.brass0], 0.05);
    for (const y of [0, 32]) {
      rect(ctx, 0, y, 64, 2, C.green1);
      for (let x = 1; x < 64; x += 3) rect(ctx, x, y, 1, 1, C.brass1);
    }
    rect(ctx, 0, 2, 1, 30, C.wood2);
    rect(ctx, 32, 34, 1, 30, C.wood2);
    return toTexture(canvas);
  });
}

export function gravel() {
  return cached("tokyo-gravel", () => {
    const { canvas, ctx } = makeCanvas(48, 48);
    const r = rng(76);
    rect(ctx, 0, 0, 48, 48, C.grey0);
    speckle(ctx, 48, 48, r, [C.grey1, C.ink3, C.ink4], 0.45);
    speckle(ctx, 48, 48, r, [C.grey3], 0.04);
    return toTexture(canvas);
  });
}

/** A shoji panel: lit paper behind a wooden grid. 2.5u x 3.75u. */
export function shoji() {
  return cached("tokyo-shoji", () => {
    const { canvas, ctx } = makeCanvas(40, 60);
    const r = rng(77);
    rect(ctx, 0, 0, 40, 60, C.grey5);
    speckle(ctx, 40, 60, r, [C.grey6, C.grey4], 0.08);
    for (let x = 0; x < 40; x += 10) rect(ctx, x, 0, 1, 46, C.wood2);
    for (let y = 0; y < 48; y += 9) rect(ctx, 0, y, 40, 1, C.wood2);
    rect(ctx, 0, 46, 40, 14, C.wood3);
    rect(ctx, 0, 46, 40, 1, C.wood5);
    rect(ctx, 0, 0, 2, 60, C.wood2);
    rect(ctx, 38, 0, 2, 60, C.wood2);
    rect(ctx, 0, 0, 40, 2, C.wood2);
    rect(ctx, 0, 58, 40, 2, C.wood1);
    return toTexture(canvas, false);
  });
}

/** A hanging scroll: brocade mount, paper, one brushed pine. */
export function scroll() {
  return cached("tokyo-scroll", () => {
    const { canvas, ctx } = makeCanvas(18, 44);
    rect(ctx, 0, 0, 18, 44, C.dusk0);
    rect(ctx, 0, 0, 18, 1, C.wood1);
    rect(ctx, 0, 43, 18, 1, C.wood1);
    rect(ctx, 1, 6, 16, 1, C.brass2);
    rect(ctx, 1, 37, 16, 1, C.brass2);
    rect(ctx, 2, 8, 14, 28, C.grey6);
    // a leaning pine and a column of brush marks
    line(ctx, 5, 33, 8, 18, C.ink2);
    line(ctx, 6, 33, 9, 18, C.ink2);
    for (const [x, y, w] of [
      [6, 16, 7],
      [5, 20, 5],
      [8, 23, 6],
    ]) {
      rect(ctx, x, y, w, 1, C.ink3);
      rect(ctx, x + 1, y - 1, w - 2, 1, C.ink3);
    }
    for (let y = 10; y < 32; y += 4) {
      rect(ctx, 13, y, 2, 1, C.ink1);
      rect(ctx, 14, y + 1, 1, 2, C.ink1);
    }
    rect(ctx, 4, 29, 2, 2, C.red4);
    return toTexture(canvas, false);
  });
}

/** Framed calligraphy for the office wall. */
export function calligraphy() {
  return cached("tokyo-calligraphy", () => {
    const { canvas, ctx } = makeCanvas(36, 18);
    rect(ctx, 0, 0, 36, 18, C.grey6);
    for (const ox of [5, 20]) {
      line(ctx, ox, 4, ox + 10, 3, C.ink1);
      line(ctx, ox + 5, 2, ox + 4, 14, C.ink1);
      line(ctx, ox + 1, 9, ox + 10, 8, C.ink1);
      line(ctx, ox + 4, 9, ox, 14, C.ink2);
      line(ctx, ox + 5, 10, ox + 10, 14, C.ink2);
      rect(ctx, ox + 4, 8, 2, 2, C.ink1);
    }
    rect(ctx, 2, 12, 2, 3, C.red4);
    return toTexture(canvas, false);
  });
}

/** Indigo noren with a white round crest, slit in three. */
export function noren() {
  return cached("tokyo-noren", () => {
    const { canvas, ctx } = makeCanvas(16, 28);
    rect(ctx, 0, 0, 16, 28, C.blue1);
    rect(ctx, 0, 0, 16, 2, C.blue0);
    rect(ctx, 0, 0, 1, 28, C.blue0);
    rect(ctx, 15, 0, 1, 28, C.blue0);
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.hypot(x, y);
        if (d <= 4.2 && d > 2.8) rect(ctx, 8 + x, 12 + y, 1, 1, C.grey6);
      }
    line(ctx, 8, 10, 8, 14, C.grey6);
    line(ctx, 6, 12, 10, 12, C.grey6);
    return toTexture(canvas, false);
  });
}

/**
 * The view from Marunouchi: the red brick front of Tokyo Station under its
 * post-war angular roofs, office towers behind. Unlit, so it glows at night.
 */
let station: THREE.MeshBasicMaterial | undefined;
export function stationView() {
  if (station) return station;
  const W = 112;
  const H = 56;
  const { canvas, ctx } = makeCanvas(W, H);
  const r = rng(78);
  rect(ctx, 0, 0, W, H, C.ink2);
  rect(ctx, 0, 0, W, 16, C.ink1);
  // towers
  for (const [x, y, w] of [
    [4, 6, 14],
    [30, 14, 11],
    [66, 3, 16],
    [92, 11, 13],
  ]) {
    rect(ctx, x, y, w, 36, C.blue0);
    for (let wy = y + 2; wy < 34; wy += 3)
      for (let wx = x + 1; wx < x + w - 1; wx += 3)
        if (r() > 0.55) rect(ctx, wx, wy, 2, 1, r() > 0.8 ? C.grey6 : C.blue3);
  }
  // station front
  rect(ctx, 0, 32, W, 18, C.red2);
  for (let y = 33; y < 50; y += 2) rect(ctx, 0, y, W, 1, C.red3);
  rect(ctx, 0, 40, W, 1, C.grey5);
  for (let x = 3; x < W; x += 7) {
    rect(ctx, x, 34, 3, 4, r() > 0.45 ? C.brass3 : C.ink3);
    rect(ctx, x, 43, 3, 5, r() > 0.45 ? C.skin0 : C.ink3);
    rect(ctx, x - 2, 32, 1, 18, C.grey4);
  }
  // pavilions with hipped, angular roofs
  for (const cx of [16, 56, 96]) {
    rect(ctx, cx - 10, 27, 20, 23, C.red3);
    for (let i = 0; i < 9; i++) rect(ctx, cx - 11 + i, 26 - i, 22 - i * 2, 1, i % 2 ? C.grey1 : C.grey2);
    rect(ctx, cx - 1, 15, 2, 3, C.grey3);
    for (const dx of [-7, -1, 5]) {
      rect(ctx, cx + dx, 31, 3, 5, C.brass3);
      rect(ctx, cx + dx, 40, 3, 5, C.ink3);
    }
  }
  // street, headlights
  rect(ctx, 0, 50, W, 6, C.ink1);
  for (let i = 0; i < 8; i++) {
    const x = Math.floor(r() * (W - 6));
    const y = 51 + Math.floor(r() * 3);
    rect(ctx, x, y, 2, 1, i % 2 ? C.red5 : C.light);
    rect(ctx, x + 3, y, 2, 1, i % 2 ? C.red5 : C.light);
  }
  station = new THREE.MeshBasicMaterial({ map: toTexture(canvas, false) });
  return station;
}

/** Lit front of the vending machine: rows of bottles and price strips. */
export function vending() {
  return cached("tokyo-vending", () => {
    const { canvas, ctx } = makeCanvas(20, 32);
    rect(ctx, 0, 0, 20, 32, C.blue5);
    const cans = [C.red4, C.green4, C.blue2, C.brass2, C.red5, C.grey2];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        rect(ctx, 2 + i * 3 + (i > 2 ? 1 : 0), 3 + row * 8, 2, 4, cans[(row * 2 + i) % cans.length]);
        rect(ctx, 2 + i * 3 + (i > 2 ? 1 : 0), 3 + row * 8, 2, 1, C.grey6);
      }
      rect(ctx, 1, 8 + row * 8, 18, 1, C.blue2);
      for (let i = 0; i < 5; i++) rect(ctx, 2 + i * 3 + (i > 2 ? 1 : 0), 9 + row * 8, 2, 1, C.red3);
    }
    rect(ctx, 2, 27, 10, 3, C.ink3);
    rect(ctx, 14, 26, 3, 4, C.grey2);
    return toTexture(canvas, false);
  });
}
