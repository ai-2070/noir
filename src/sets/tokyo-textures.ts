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
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(72);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        rect(ctx, x * 32, y * 32, 32, 32, (x + y) % 2 ? C.ink4 : C.blue0);
        rect(ctx, x * 32, y * 32, 32, 1, C.ink3);
        rect(ctx, x * 32, y * 32, 1, 32, C.ink3);
      }
    speckle(ctx, 64, 64, r, [C.ink3, C.ink5], 0.05);
    return toTexture(canvas);
  });
}

/** The visitors' rug: deep red, a fine weave and one pale line inside the edge. */
export function officeRug() {
  return cached("tokyo-rug", () => {
    const W = 144;
    const H = 72;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.ink3);
    rect(ctx, 2, 2, W - 4, H - 4, C.red1);
    for (let y = 4; y < H - 4; y += 4) rect(ctx, 4, y, W - 8, 1, C.red2);
    rect(ctx, 6, 6, W - 12, H - 12, C.grey3);
    rect(ctx, 7, 7, W - 14, H - 14, C.red1);
    for (let y = 10; y < H - 9; y += 4) rect(ctx, 9, y, W - 18, 1, C.red2);
    return toTexture(canvas, false);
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

/** Tatami: 4u x 2u mats, half offset row to row, edged in dark cloth. */
export function tatami() {
  return cached("tokyo-tatami", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(75);
    rect(ctx, 0, 0, 64, 64, C.brass1);
    // the weave: short broken dashes, never a full ruled line
    for (let y = 3; y < 64; y += 3)
      for (let x = Math.floor(r() * 9); x < 64; x += 9 + Math.floor(r() * 7)) rect(ctx, x, y, 3, 1, C.brass0);
    for (const y of [0, 32]) {
      rect(ctx, 0, y, 64, 3, C.green1);
      for (let x = 2; x < 64; x += 4) rect(ctx, x, y + 1, 1, 1, C.green3);
    }
    rect(ctx, 0, 3, 1, 29, C.wood2);
    rect(ctx, 32, 35, 1, 29, C.wood2);
    return toTexture(canvas);
  });
}

/** Raked, rain-dark earth: a few pebbles with a wet glint, moss in patches. */
export function gravel() {
  return cached("tokyo-gravel", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(76);
    rect(ctx, 0, 0, 64, 64, C.ink4);
    for (let i = 0; i < 90; i++) {
      const x = Math.floor(r() * 62);
      const y = Math.floor(r() * 62);
      rect(ctx, x, y + 1, 2, 1, C.ink3);
      rect(ctx, x, y, 2, 1, r() > 0.6 ? C.grey1 : C.grey0);
    }
    for (let i = 0; i < 7; i++) {
      const x = 4 + Math.floor(r() * 54);
      const y = 4 + Math.floor(r() * 56);
      for (let j = 0; j < 4; j++) rect(ctx, x - j, y + j, 6 + Math.floor(r() * 3), 1, C.green1);
    }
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

/** A vertical calligraphy panel: one brushed character, one smaller, a seal. */
export function calligraphy() {
  return cached("tokyo-calligraphy", () => {
    const { canvas, ctx } = makeCanvas(16, 30);
    rect(ctx, 0, 0, 16, 30, C.grey5);
    rect(ctx, 0, 0, 16, 1, C.grey4);
    // upper character: a roofed frame over crossed strokes
    rect(ctx, 7, 2, 2, 2, C.ink1);
    rect(ctx, 3, 4, 11, 2, C.ink1);
    rect(ctx, 3, 6, 2, 2, C.ink1);
    rect(ctx, 12, 6, 2, 1, C.ink1);
    rect(ctx, 5, 8, 7, 1, C.ink1);
    rect(ctx, 7, 7, 2, 7, C.ink1);
    line(ctx, 7, 10, 3, 14, C.ink1);
    line(ctx, 8, 10, 13, 14, C.ink1);
    // lower one
    rect(ctx, 4, 17, 8, 2, C.ink1);
    rect(ctx, 7, 17, 2, 8, C.ink1);
    rect(ctx, 5, 21, 6, 1, C.ink1);
    rect(ctx, 3, 24, 11, 2, C.ink1);
    rect(ctx, 11, 27, 2, 2, C.red4);
    return toTexture(canvas, false);
  });
}

/** The character for tea, brushed eleven texels square. */
const TEA = [
  "...#...#...",
  "###########",
  "...#...#...",
  ".....#.....",
  "....#.#....",
  "..##...##..",
  "##.#####.##",
  ".....#.....",
  "...#.#.#...",
  "..#..#..#..",
  ".....#.....",
];

/**
 * The doorway curtain: indigo, slit in three, the tea character in a white
 * ring. 40 x 26 texels, hung so that one texel is one art pixel.
 */
export function noren() {
  return cached("tokyo-noren", () => {
    const W = 40;
    const H = 26;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.blue1);
    rect(ctx, 0, 0, W, 3, C.blue0);
    rect(ctx, 0, H - 1, W, 1, C.blue2);
    for (const x of [8, 31]) rect(ctx, x, 6, 1, H - 6, C.ink2);
    const cx = 20;
    const cy = 14;
    for (let y = 3; y < H; y++)
      for (let x = 9; x < 31; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= 11 && d > 9.2) rect(ctx, x, y, 1, 1, C.grey5);
      }
    for (const [y, row] of TEA.entries()) {
      for (const [x, on] of [...row].entries()) if (on === "#") rect(ctx, cx - 6 + x, cy - 5 + y, 1, 1, C.grey6);
    }
    return toTexture(canvas, false);
  });
}

/** The top of a stepping stone: speckled granite. */
export function stone() {
  return cached("tokyo-stone", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(79);
    rect(ctx, 0, 0, 32, 32, C.grey2);
    speckle(ctx, 32, 32, r, [C.grey1, C.grey3], 0.3);
    for (let i = 0; i < 9; i++) rect(ctx, Math.floor(r() * 30), Math.floor(r() * 31), 2, 1, C.grey4);
    for (let i = 0; i < 5; i++) rect(ctx, Math.floor(r() * 29), Math.floor(r() * 31), 3, 1, C.green3);
    return toTexture(canvas);
  });
}

/**
 * The view from Marunouchi: the red brick front of Tokyo Station under its
 * post-war angular roofs, office towers behind. Unlit, so it glows at night.
 * 7u x 3.25u, hung just behind the glass.
 */
let station: THREE.MeshBasicMaterial | undefined;
export function stationView() {
  if (station) return station;
  const W = 112;
  const H = 52;
  const { canvas, ctx } = makeCanvas(W, H);
  const r = rng(78);
  // the sky the city lights from below
  for (const [y, c] of [
    [0, C.ink2],
    [6, C.ink4],
    [12, C.ink5],
    [19, C.dusk0],
  ] as const)
    rect(ctx, 0, y, W, H - y, c);
  // towers
  for (const [x, y, w] of [
    [3, 7, 13],
    [20, 15, 10],
    [36, 4, 14],
    [57, 12, 12],
    [74, 2, 13],
    [95, 10, 14],
  ]) {
    rect(ctx, x, y, w, 30, C.blue0);
    rect(ctx, x, y, w, 1, C.blue2);
    for (let wy = y + 3; wy < 32; wy += 3)
      for (let wx = x + 2; wx < x + w - 2; wx += 3)
        if (r() > 0.5) rect(ctx, wx, wy, 2, 1, r() > 0.75 ? C.grey6 : r() > 0.5 ? C.brass3 : C.blue3);
    if (y < 8) rect(ctx, x + 6, y - 1, 1, 1, C.neonPink);
  }
  // station front: long low brick wings, a stone band, a row of arched windows
  rect(ctx, 0, 34, W, 13, C.red2);
  for (let y = 36; y < 47; y += 3) rect(ctx, 0, y, W, 1, C.red3);
  rect(ctx, 0, 33, W, 1, C.grey2);
  rect(ctx, 0, 40, W, 1, C.grey3);
  for (let x = 3; x < W; x += 6) {
    const lit = r() > 0.4 ? C.brass3 : C.ink3;
    rect(ctx, x, 36, 2, 3, lit);
    rect(ctx, x, 42, 2, 4, r() > 0.55 ? C.skin0 : C.ink3);
  }
  // three pavilions under hipped, angular roofs, the middle one tallest
  for (const [cx, half, top] of [
    [20, 9, 29],
    [56, 13, 25],
    [92, 9, 29],
  ]) {
    rect(ctx, cx - half, top, half * 2, 47 - top, C.red3);
    for (let y = top + 3; y < 47; y += 4) rect(ctx, cx - half, y, half * 2, 1, C.red4);
    for (let i = 0; i < 6; i++)
      rect(ctx, cx - half - 1 + i * 2, top - 1 - i, (half + 1 - i * 2) * 2, 1, i ? C.grey2 : C.grey4);
    rect(ctx, cx - 1, top - 10, 2, 4, C.grey3);
    for (let x = cx - half + 2; x < cx + half - 2; x += 5) {
      rect(ctx, x, top + 3, 2, 4, C.brass3);
      rect(ctx, x, top + 9, 2, 3, C.brass2);
    }
    // the arched door
    rect(ctx, cx - 2, 42, 4, 5, C.skin1);
    rect(ctx, cx - 1, 41, 2, 1, C.skin1);
  }
  // street, head and tail lights
  rect(ctx, 0, 47, W, 5, C.ink1);
  for (let i = 0; i < 10; i++) {
    const x = 3 + i * 11 + Math.floor(r() * 5);
    const y = 48 + (i % 2) * 2;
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
    rect(ctx, 0, 0, 20, 32, C.blue3);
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
