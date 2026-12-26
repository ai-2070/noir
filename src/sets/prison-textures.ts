/** Paint, tiles and notices of the visiting room of the Pécs prison. */
import { C } from "../engine/palette";
import { cached, makeCanvas, rect, rng, speckle, toTexture, TPU, WALL_H } from "../engine/textures";

/** Cream paint over a tiled dado: white and ochre squares, set as they came to hand. Two units wide. */
export function prisonWallTexture() {
  return cached("prison-wall", () => {
    const W = 32;
    const H = Math.round(WALL_H * TPU);
    const TILE = 8;
    const rows = 4;
    const dado = H - rows * TILE - 3;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(41);
    rect(ctx, 0, 0, W, H, C.grey5);
    speckle(ctx, W, dado, r, [C.grey4, C.grey6], 0.05);
    // the plaster has been patched where a pipe was moved
    rect(ctx, 19, 14, 7, 9, C.grey6);
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < W / TILE; col++) {
        const y = dado + row * TILE;
        const q = r();
        const tone = q < 0.1 ? C.wood7 : q < 0.42 ? C.skin0 : C.grey6;
        rect(ctx, col * TILE, y, TILE, TILE, C.grey3);
        rect(ctx, col * TILE, y, TILE - 1, TILE - 1, tone);
        rect(ctx, col * TILE, y, TILE - 1, 1, tone === C.grey6 ? C.light : C.skin1);
      }
    rect(ctx, 0, dado - 1, W, 1, C.wood4);
    rect(ctx, 0, H - 3, W, 3, C.grey0);
    rect(ctx, 0, 0, W, 2, C.grey3);
    return toTexture(canvas);
  });
}

/** Terrazzo slabs polished by a century of soles, four units to the repeat. */
export function terrazzoTexture() {
  return cached("prison-terrazzo", () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(17);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) rect(ctx, x * 16, y * 16, 16, 16, r() < 0.3 ? C.grey1 : C.grey2);
    speckle(ctx, S, S, r, [C.grey1, C.grey3, C.wood4], 0.13);
    for (let i = 0; i < 4; i++) {
      rect(ctx, 0, i * 16, S, 1, C.grey0);
      rect(ctx, i * 16, 0, 1, S, C.grey0);
    }
    return toTexture(canvas);
  });
}

/** The visiting rules, too long for anyone to read to the end. */
export function rulesTexture() {
  return cached("prison-rules", () => {
    const W = 40;
    const H = 40;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.wood3);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey6);
    for (let y = 18; y < H - 4; y += 3) rect(ctx, 4, y, W - 8 - ((y * 7) % 11), 1, C.grey2);
    return toTexture(canvas, false);
  });
}

/** The lit front of the drinks machine: rows of cans and bars behind glass, the coin slot. */
export function machineTexture() {
  return cached("prison-machine", () => {
    const W = 26;
    const H = 50;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(53);
    rect(ctx, 0, 0, W, H, C.blue1);
    rect(ctx, 1, 1, W - 2, 6, C.red4);
    rect(ctx, 4, 3, 12, 2, C.grey6);
    rect(ctx, 2, 9, 16, 30, C.blue5);
    for (let row = 0; row < 5; row++) {
      rect(ctx, 2, 14 + row * 6, 16, 1, C.grey3);
      for (let x = 3; x < 17; x += 3)
        rect(ctx, x, 10 + row * 6, 2, 4, [C.red4, C.brass3, C.green4, C.blue2, C.wood4][Math.floor(r() * 5)]!);
    }
    rect(ctx, 20, 12, 4, 6, C.ink3);
    rect(ctx, 21, 13, 2, 1, C.brass3);
    rect(ctx, 20, 21, 4, 8, C.grey3);
    rect(ctx, 3, 42, 14, 5, C.ink2);
    return toTexture(canvas, false);
  });
}
