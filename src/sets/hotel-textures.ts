/** Procedural textures of the Cairo set. 16 texels per unit, palette inks only. */
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H } from "../engine/textures";

const H = Math.round(WALL_H * 16);
type Ctx = CanvasRenderingContext2D;

function panelling(ctx: Ctx, W: number, top: number, r: () => number) {
  rect(ctx, 0, top, W, H - top, C.wood2);
  for (let x = 0; x < W; x += 16) {
    rect(ctx, x + 2, top + 5, 12, 1, C.wood1);
    rect(ctx, x + 2, top + 5, 1, H - top - 14, C.wood1);
    rect(ctx, x + 14, top + 5, 1, H - top - 13, C.wood3);
    rect(ctx, x + 2, H - 9, 13, 1, C.wood3);
    for (let i = 0; i < 6; i++)
      rect(
        ctx,
        x + 4 + Math.floor(r() * 8),
        top + 8 + Math.floor(r() * (H - top - 20)),
        1,
        2 + Math.floor(r() * 3),
        C.wood1,
      );
  }
  rect(ctx, 0, top - 2, W, 3, C.wood4);
  rect(ctx, 0, top - 2, W, 1, C.wood6);
  rect(ctx, 0, H - 5, W, 5, C.wood1);
  rect(ctx, 0, H - 5, W, 1, C.wood4);
}

/** Dusty gold paper gone brown at the top, over dark panelling. 4u repeat. */
export function hotelWallTexture() {
  return cached("ht-wall", () => {
    const W = 64;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(101);
    rect(ctx, 0, 0, W, H, C.brass1);
    for (let x = 0; x < W; x += 8) {
      rect(ctx, x, 0, 2, H, C.wood5);
      rect(ctx, x + 4, 0, 1, H, C.brass2);
    }
    for (let y = 10; y < 44; y += 10)
      for (let x = 2; x < W; x += 16) {
        rect(ctx, x + (y % 20 ? 8 : 0), y, 3, 1, C.brass2);
        rect(ctx, x + (y % 20 ? 8 : 0) + 1, y - 1, 1, 3, C.brass2);
      }
    // smoke and age under the cornice
    for (let i = 0; i < 260; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * r() * 22), 1, 1, C.wood4);
    speckle(ctx, W, H, r, [C.wood5], 0.05);
    rect(ctx, 0, 0, W, 4, C.wood2);
    rect(ctx, 0, 3, W, 1, C.brass2);
    panelling(ctx, W, H - 28, r);
    return toTexture(canvas);
  });
}

/** The barrel bar: tall dark boards. 2u repeat. */
export function barWallTexture() {
  return cached("ht-bar", () => {
    const W = 32;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(103);
    rect(ctx, 0, 0, W, H, C.wood2);
    for (let x = 0; x < W; x += 8) {
      rect(ctx, x, 0, 1, H, C.wood0);
      rect(ctx, x + 1, 0, 1, H, C.wood3);
      for (let i = 0; i < 7; i++)
        rect(ctx, x + 3 + Math.floor(r() * 4), Math.floor(r() * H), 1, 3 + Math.floor(r() * 7), C.wood1);
    }
    rect(ctx, 0, 20, W, 2, C.wood4);
    rect(ctx, 0, 0, W, 4, C.wood1);
    rect(ctx, 0, H - 5, W, 5, C.wood0);
    return toTexture(canvas);
  });
}

/** Room 21: tired whitewash over a green-painted dado. 4u repeat. */
export function roomWallTexture() {
  return cached("ht-room", () => {
    const W = 64;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(107);
    rect(ctx, 0, 0, W, H, C.grey4);
    speckle(ctx, W, H, r, [C.grey5, C.grey3], 0.14);
    for (let i = 0; i < 5; i++) {
      let x = r() * W;
      let y = 4 + r() * 30;
      for (let j = 0; j < 8; j++) {
        const nx = x + (r() - 0.5) * 6;
        const ny = y + r() * 4;
        line(ctx, x, y, nx, ny, C.grey2);
        x = nx;
        y = ny;
      }
    }
    rect(ctx, 0, H - 26, W, 26, C.green3);
    speckle(ctx, W, H, r, [C.green4], 0.02);
    rect(ctx, 0, H - 28, W, 2, C.green1);
    rect(ctx, 0, H - 5, W, 5, C.green1);
    rect(ctx, 0, 0, W, 3, C.grey3);
    return toTexture(canvas);
  });
}

/** Cement floor tiles with a four-leaf figure. 2u repeat. */
export function hotelFloorTexture() {
  return cached("ht-floor", () => {
    const S = 32;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(109);
    for (let ty = 0; ty < 2; ty++)
      for (let tx = 0; tx < 2; tx++) {
        const x = tx * 16;
        const y = ty * 16;
        const alt = (tx + ty) % 2;
        rect(ctx, x, y, 16, 16, alt ? C.grey3 : C.wood6);
        const fig = alt ? C.wood5 : C.grey3;
        for (let i = 0; i < 6; i++) {
          rect(ctx, x + 2 + i, y + 7 - Math.min(i, 5 - i), 1, Math.min(i, 5 - i) * 2 + 2, fig);
          rect(ctx, x + 8 + i, y + 7 - Math.min(i, 5 - i), 1, Math.min(i, 5 - i) * 2 + 2, fig);
        }
        for (const [cx, cy] of [
          [0, 0],
          [13, 0],
          [0, 13],
          [13, 13],
        ])
          rect(ctx, x + cx, y + cy, 3, 3, C.red3);
        rect(ctx, x + 7, y + 7, 2, 2, C.red2);
        rect(ctx, x, y, 16, 1, C.grey1);
        rect(ctx, x, y, 1, 16, C.grey1);
      }
    speckle(ctx, S, S, r, [C.grey2, C.wood5], 0.08);
    return toTexture(canvas);
  });
}

/** The hazy gold afternoon outside: domes, a minaret, flat roofs with dishes. */
export function cairoViewTexture() {
  return cached("ht-view", () => {
    const W = 40;
    const V = 48;
    const { canvas, ctx } = makeCanvas(W, V);
    const r = rng(113);
    rect(ctx, 0, 0, W, V, C.brass3);
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < W; x++) if ((x + y) % 2 === 0 && r() < 1 - y / 14) rect(ctx, x, y, 1, 1, C.light);
    // the far line of the city
    let x = 0;
    while (x < W) {
      const w = 4 + Math.floor(r() * 7);
      const top = 22 + Math.floor(r() * 8);
      rect(ctx, x, top, w, V - top, C.wood7);
      x += w;
    }
    rect(ctx, 28, 8, 3, 24, C.wood6);
    rect(ctx, 27, 16, 5, 2, C.wood6);
    rect(ctx, 29, 5, 1, 3, C.wood5);
    for (let y = 0; y < 6; y++) rect(ctx, 9 - y, 22 + y, y * 2 + 3, 1, C.wood6);
    rect(ctx, 10, 19, 1, 3, C.wood5);
    // near houses
    x = 0;
    while (x < W) {
      const w = 8 + Math.floor(r() * 9);
      const top = 31 + Math.floor(r() * 6);
      rect(ctx, x, top, w, V - top, r() < 0.5 ? C.wood5 : C.wood4);
      rect(ctx, x, top, w, 1, C.wood7);
      for (let wy = top + 3; wy < V - 2; wy += 5)
        for (let wx = x + 2; wx < x + w - 2; wx += 4) rect(ctx, wx, wy, 2, 3, C.wood2);
      if (r() < 0.6) rect(ctx, x + 2, top - 2, 3, 2, C.grey4);
      x += w;
    }
    return toTexture(canvas, false);
  });
}

/** One leaf of a louvred shutter. */
export function shutterTexture() {
  return cached("ht-shutter", () => {
    const { canvas, ctx } = makeCanvas(12, 48);
    rect(ctx, 0, 0, 12, 48, C.green2);
    for (let y = 3; y < 46; y += 3) {
      rect(ctx, 2, y, 8, 1, C.green4);
      rect(ctx, 2, y + 1, 8, 1, C.green1);
    }
    rect(ctx, 0, 0, 12, 1, C.green4);
    rect(ctx, 0, 0, 1, 48, C.green3);
    rect(ctx, 11, 0, 1, 48, C.green1);
    rect(ctx, 0, 23, 12, 2, C.green3);
    return toTexture(canvas, false);
  });
}

/** A framed group photograph of officers, mostly moustaches. */
export function officersTexture() {
  return cached("ht-officers", () => {
    const { canvas, ctx } = makeCanvas(36, 22);
    rect(ctx, 0, 0, 36, 22, C.wood5);
    rect(ctx, 2, 2, 32, 18, C.grey5);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 5 + row * 2;
        const y = 4 + row * 7;
        rect(ctx, x, y, 3, 3, C.grey3);
        rect(ctx, x, y + 2, 3, 1, C.grey1);
        rect(ctx, x - 1, y + 3, 5, 5, row ? C.grey1 : C.grey2);
      }
    return toTexture(canvas, false);
  });
}
