/** Paint, lino and notices of a prison visiting room. OWNER: lane C6. */
import { C } from "../engine/palette";
import { cached, makeCanvas, rect, rng, speckle, toTexture, TPU, WALL_H } from "../engine/textures";

/** Cream plaster over a shoulder-high skirt of green gloss. Two units wide. */
export function prisonWallTexture() {
  return cached("prison-wall", () => {
    const W = 32;
    const H = Math.round(WALL_H * TPU);
    const dado = H - 34;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(41);
    rect(ctx, 0, 0, W, H, C.wood7);
    speckle(ctx, W, dado, r, [C.wood6, C.skin0], 0.05);
    rect(ctx, 0, dado, W, H - dado, C.green3);
    speckle(ctx, W, H, r, [C.grey3], 0.004);
    for (let i = 0; i < 26; i++) rect(ctx, Math.floor(r() * W), dado + 2 + Math.floor(r() * 30), 1, 1, C.green2);
    rect(ctx, 0, dado - 1, W, 1, C.green5);
    rect(ctx, 0, dado, W, 2, C.green1);
    rect(ctx, 0, H - 4, W, 4, C.ink4);
    rect(ctx, 0, 0, W, 2, C.grey2);
    return toTexture(canvas);
  });
}

/** Worn lino tiles, four units to the repeat. */
export function linoTexture() {
  return cached("prison-lino", () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(17);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) rect(ctx, x * 16, y * 16, 16, 16, (x + y) % 2 ? C.wood4 : C.wood3);
    }
    speckle(ctx, S, S, r, [C.grey1, C.grey3], 0.06);
    for (let i = 0; i < 4; i++) {
      rect(ctx, 0, i * 16, S, 1, C.wood2);
      rect(ctx, i * 16, 0, 1, S, C.wood2);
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
