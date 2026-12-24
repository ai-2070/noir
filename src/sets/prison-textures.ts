/** Paint, lino and notices of a prison visiting room. OWNER: lane C6. */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, makeCanvas, rect, rng, speckle, toTexture, TPU, WALL_H } from "../engine/textures";

type Ctx = CanvasRenderingContext2D;

/** Twice-tall lettering, as in the office: the camera halves upright signs. */
function tall(ctx: Ctx, text: string, w: number, y: number, color: string) {
  const { canvas, ctx: g } = makeCanvas(textWidth(text) + 2, 8);
  drawPixelText(g, text, 0, 2, color);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, Math.floor((w - textWidth(text)) / 2), y - 4, canvas.width, 16);
}

/** Cream plaster over a shoulder-high skirt of green gloss. Two units wide. */
export function prisonWallTexture() {
  return cached("prison-wall", () => {
    const W = 32;
    const H = Math.round(WALL_H * TPU);
    const dado = H - 34;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(41);
    rect(ctx, 0, 0, W, H, C.grey4);
    speckle(ctx, W, dado, r, [C.grey3, C.grey5], 0.05);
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
      for (let x = 0; x < 4; x++) rect(ctx, x * 16, y * 16, 16, 16, (x + y) % 2 ? C.grey2 : C.grey1);
    }
    speckle(ctx, S, S, r, [C.grey0, C.grey3, C.grey1], 0.09);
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
    tall(ctx, "HÁZIREND", W, 6, C.red2);
    for (let y = 18; y < H - 4; y += 3) rect(ctx, 4, y, W - 8 - ((y * 7) % 11), 1, C.grey2);
    return toTexture(canvas, false);
  });
}

export function doorPlateTexture() {
  return cached("prison-door", () => {
    const W = 34;
    const H = 16;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.ink2);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey5);
    tall(ctx, "BESZÉLŐ", W, 5, C.ink2);
    return toTexture(canvas, false);
  });
}

/** Locker numbers. */
export function numberTexture(n: number) {
  return cached(`prison-num-${n}`, () => {
    const W = 9;
    const H = 12;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    tall(ctx, String(n), W, 2, C.ink2);
    return toTexture(canvas, false);
  });
}
