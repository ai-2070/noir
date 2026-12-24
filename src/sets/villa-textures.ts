/** Procedural textures of the Buenos Aires villa. OWNER: lane C4. */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/** Library: tall walnut boiserie below, deep green striped silk above. 2u wide. */
export function libraryWall() {
  return cached("villa-library-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(41);
    rect(ctx, 0, 0, 32, WH, C.green1);
    for (let x = 0; x < 32; x += 8) {
      rect(ctx, x, 0, 3, WH, C.green0);
      rect(ctx, x + 5, 0, 1, WH, C.green2);
      for (let y = 8; y < 40; y += 10) rect(ctx, x + 5, y, 1, 2, C.brass0);
    }
    // cornice
    rect(ctx, 0, 0, 32, 5, C.wood2);
    rect(ctx, 0, 1, 32, 1, C.brass0);
    rect(ctx, 0, 5, 32, 1, C.wood0);
    // boiserie
    const top = 42;
    rect(ctx, 0, top, 32, WH - top, C.wood2);
    rect(ctx, 0, top, 32, 3, C.wood3);
    rect(ctx, 0, top, 32, 1, C.wood5);
    for (const px of [2, 18]) {
      rect(ctx, px, top + 7, 12, WH - top - 16, C.wood1);
      rect(ctx, px + 1, top + 8, 10, WH - top - 18, C.wood2);
      rect(ctx, px + 1, WH - 10, 11, 1, C.wood4);
      rect(ctx, px + 12, top + 8, 1, WH - top - 17, C.wood4);
      for (let i = 0; i < 9; i++)
        rect(ctx, px + 2 + Math.floor(r() * 7), top + 9 + Math.floor(r() * 18), 2, 1, C.wood3);
    }
    rect(ctx, 0, WH - 5, 32, 5, C.wood1);
    rect(ctx, 0, WH - 5, 32, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Bar room: smoky ochre-rose plaster over a waist of dark panels. */
export function barWall() {
  return cached("villa-bar-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(42);
    rect(ctx, 0, 0, 32, WH, C.red1);
    speckle(ctx, 32, WH, r, [C.red0, C.wood2], 0.08);
    for (let x = 4; x < 32; x += 16) {
      for (let y = 8; y < 34; y += 9) {
        rect(ctx, x, y, 1, 3, C.dusk0);
        rect(ctx, x - 1, y + 1, 3, 1, C.dusk0);
      }
    }
    rect(ctx, 0, 0, 32, 4, C.wood2);
    rect(ctx, 0, 1, 32, 1, C.brass1);
    const top = 40;
    rect(ctx, 0, top, 32, WH - top, C.wood1);
    rect(ctx, 0, top, 32, 2, C.wood4);
    for (let x = 0; x < 32; x += 8) {
      rect(ctx, x + 1, top + 4, 6, WH - top - 10, C.wood2);
      rect(ctx, x + 1, top + 4, 1, WH - top - 10, C.wood3);
      rect(ctx, x + 7, top + 2, 1, WH - top - 2, C.wood0);
    }
    rect(ctx, 0, WH - 4, 32, 4, C.wood0);
    return toTexture(canvas);
  });
}

/** Herringbone parquet, 2u repeat. */
export function parquet() {
  return cached("villa-parquet", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(43);
    const tones = [C.wood3, C.wood3, C.wood3, C.wood2];
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const col = Math.floor(x / 8);
        const t = col % 2 ? (y + (x % 8)) % 32 : (y - (x % 8) + 32) % 32;
        const plank = Math.floor(t / 4);
        rect(ctx, x, y, 1, 1, tones[(plank * 7 + col * 3) % tones.length]);
        if (t % 4 === 0) rect(ctx, x, y, 1, 1, C.wood1);
      }
    }
    for (let x = 0; x < 32; x += 8) rect(ctx, x, 0, 1, 32, C.wood1);
    speckle(ctx, 32, 32, r, [C.wood2, C.wood4], 0.04);
    return toTexture(canvas);
  });
}

/** Diagonal black-and-white bar floor, 2u repeat. */
export function damero() {
  return cached("villa-damero", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(44);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const a = Math.floor((x + y) / 8);
        const b = Math.floor((x - y + 32) / 8);
        rect(ctx, x, y, 1, 1, (a + b) % 2 ? C.ink3 : C.grey3);
        if ((x + y) % 8 === 0 || (x - y + 32) % 8 === 0) rect(ctx, x, y, 1, 1, C.ink2);
      }
    }
    speckle(ctx, 32, 32, r, [C.grey1, C.ink4], 0.05);
    return toTexture(canvas);
  });
}

/** Fogg's route on the wall: a chart, a red thread, brass pins. 40 x 26. */
export function routeMap() {
  return cached("villa-route-map", () => {
    const { canvas, ctx } = makeCanvas(44, 26);
    rect(ctx, 0, 0, 44, 26, C.brass0);
    rect(ctx, 1, 1, 42, 24, C.grey5);
    const land = (x: number, y: number, w: number, h: number) => rect(ctx, x, y, w, h, C.wood6);
    land(3, 6, 6, 5); // Europe edge and Britain
    land(2, 4, 2, 2);
    land(9, 11, 6, 8); // Africa
    land(13, 5, 12, 6);
    land(18, 11, 3, 5); // India
    land(24, 9, 4, 6);
    land(29, 6, 2, 4); // Japan
    land(34, 5, 7, 8); // Americas
    land(37, 13, 3, 3);
    land(38, 16, 4, 6);
    const route: [number, number][] = [
      [3, 5],
      [12, 11],
      [19, 14],
      [22, 13],
      [26, 14],
      [30, 9],
      [35, 9],
      [40, 8],
      [43, 7],
    ];
    for (let i = 1; i < route.length; i++) line(ctx, ...route[i - 1], ...route[i], C.red4);
    for (const [x, y] of route) {
      rect(ctx, x, y, 2, 2, C.brass3);
      rect(ctx, x, y + 1, 1, 1, C.wood2);
    }
    return toTexture(canvas, false);
  });
}

/** The back-bar mirror: cold glass, lamp ghosts and the far wall's clock. */
export function barMirror() {
  return cached("villa-mirror", () => {
    const W = 96;
    const H = 36;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(45);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 0, H - 14, W, 14, C.ink4);
    speckle(ctx, W, H, r, [C.blue1, C.ink3], 0.08);
    for (const x of [12, 40, 80]) {
      line(ctx, x, H, x + 16, 0, C.blue2);
      line(ctx, x + 3, H, x + 19, 0, C.blue2);
      line(ctx, x + 9, H, x + 25, 0, C.blue1);
    }
    for (const x of [20, 72]) {
      rect(ctx, x, 7, 4, 3, C.brass2);
      rect(ctx, x + 1, 8, 2, 1, C.light);
      rect(ctx, x + 1, 10, 2, 5, C.brass0);
    }
    // reflected clock
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++)
        if (x * x + y * y <= 36) rect(ctx, 53 + x, 10 + y, 1, 1, x * x + y * y > 24 ? C.brass1 : C.grey4);
    line(ctx, 53, 10, 56, 8, C.ink1);
    line(ctx, 53, 10, 53, 14, C.ink1);
    return toTexture(canvas, false);
  });
}

/** A fileteado-style bar sign: scrolls, a flourish and the house name. */
export function filete() {
  return cached("villa-filete", () => {
    const W = 72;
    const H = 16;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.ink1);
    rect(ctx, 1, 1, W - 2, H - 2, C.brass2);
    rect(ctx, 2, 2, W - 4, H - 4, C.red1);
    const curl = (x: number, y: number, dx: number, dy: number, c: string) => {
      const pts = [
        [0, 0],
        [1, -1],
        [2, -2],
        [3, -2],
        [4, -1],
        [4, 0],
        [3, 1],
        [2, 0],
        [5, 2],
        [6, 2],
        [7, 1],
      ];
      for (const [px, py] of pts) rect(ctx, x + px * dx, y + py * dy, 1, 1, c);
    };
    curl(4, 7, 1, 1, C.brass3);
    curl(4, 9, 1, -1, C.green5);
    curl(W - 5, 7, -1, 1, C.brass3);
    curl(W - 5, 9, -1, -1, C.green5);
    // at sign size the 3x5 N reads as an M, so this one is drawn wider
    const N = ["10001", "11001", "10101", "10011", "10001"];
    const width = textWidth("ALDA") + textWidth("A") + 7;
    const x = Math.floor((W / 2 - width) / 2);
    ctx.save();
    ctx.scale(2, 2);
    for (const [dx, dy, color] of [
      [1, 2, C.ink1],
      [0, 2, C.light],
    ] as const) {
      drawPixelText(ctx, "ALDA", x + dx, dy, color);
      const nx = x + textWidth("ALDA") + 1;
      N.forEach((row, j) => [...row].forEach((bit, i) => bit === "1" && rect(ctx, nx + i + dx, dy + j, 1, 1, color)));
      drawPixelText(ctx, "A", nx + 6 + dx, dy, color);
    }
    ctx.restore();
    return toTexture(canvas, false);
  });
}

/** Framed photograph of a June evening, standing on the counter. */
export function barPhoto() {
  return cached("villa-bar-photo", () => {
    const { canvas, ctx } = makeCanvas(14, 10);
    rect(ctx, 0, 0, 14, 10, C.grey4);
    rect(ctx, 1, 1, 12, 8, C.grey1);
    rect(ctx, 1, 6, 12, 3, C.wood4);
    for (const x of [2, 5, 9]) {
      rect(ctx, x, 3, 2, 2, C.grey5);
      rect(ctx, x, 5, 3, 3, C.ink3);
    }
    rect(ctx, 11, 2, 2, 4, C.ink2);
    return toTexture(canvas, false);
  });
}

export function velvet() {
  return cached("villa-velvet", () => {
    const { canvas, ctx } = makeCanvas(16, 16);
    rect(ctx, 0, 0, 16, 16, C.red2);
    for (let x = 0; x < 16; x += 4) {
      rect(ctx, x, 0, 1, 16, C.red0);
      rect(ctx, x + 1, 0, 1, 16, C.red1);
      rect(ctx, x + 3, 0, 1, 16, C.red3);
    }
    return toTexture(canvas);
  });
}
