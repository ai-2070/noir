/**
 * Painted surfaces for ch09's beer hall on the edge of Uránváros: smoke-cured
 * walls, worn linoleum, the estate outside the window and the things pinned up
 * over the bar.
 */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture, WALL_H } from "../engine/textures";

type Ctx = CanvasRenderingContext2D;

const U = 16;

function surface(key: string, w: number, h: number, repeat: boolean, paint: (ctx: Ctx, W: number, H: number) => void) {
  return cached(key, () => {
    const W = Math.round(w * U);
    const H = Math.round(h * U);
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx, W, H);
    return toTexture(canvas, repeat);
  });
}

/** Two decades of cigarette smoke above, brown panelling below. 4u wide. */
export function hallWallTexture() {
  return surface("bh-wall", 4, WALL_H, true, (ctx, W, H) => {
    const r = rng(404);
    rect(ctx, 0, 0, W, H, C.wood6);
    speckle(ctx, W, H, r, [C.wood5, C.wood7], 0.08);
    // the yellow-brown bloom under where the ceiling would be
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < W; x++) if ((x * 3 + y * 5) % 16 > y) rect(ctx, x, y, 1, 1, C.wood5);
    const rail = H - 38;
    rect(ctx, 0, rail, W, 3, C.wood4);
    rect(ctx, 0, rail + 3, W, 1, C.wood1);
    rect(ctx, 0, rail + 4, W, H - rail - 4, C.wood2);
    for (let x = 0; x < W; x += 16) {
      rect(ctx, x + 2, rail + 7, 12, 26, C.wood3);
      rect(ctx, x + 2, rail + 7, 12, 1, C.wood4);
      rect(ctx, x + 13, rail + 7, 1, 26, C.wood1);
      for (let i = 0; i < 8; i++)
        rect(ctx, x + 3 + Math.floor(r() * 9), rail + 9 + Math.floor(r() * 20), 1, 2 + Math.floor(r() * 3), C.wood2);
    }
    rect(ctx, 0, H - 3, W, 3, C.wood1);
  });
}

/** Chequered linoleum, scuffed to the backing along the bar. 4u. */
export function linoTexture() {
  return surface("bh-lino", 4, 4, true, (ctx, W, H) => {
    const r = rng(1958);
    for (let y = 0; y < H / 8; y++) {
      for (let x = 0; x < W / 8; x++) {
        const dark = (x + y) % 2 === 0;
        rect(ctx, x * 8, y * 8, 8, 8, dark ? C.wood3 : C.wood4);
        for (let i = 0; i < 5; i++)
          rect(ctx, x * 8 + Math.floor(r() * 8), y * 8 + Math.floor(r() * 8), 1, 1, dark ? C.wood4 : C.wood5);
      }
    }
    for (let i = 0; i < 24; i++) {
      const x = Math.floor(r() * W);
      const y = Math.floor(r() * H);
      line(ctx, x, y, x + 2 + r() * 6, y + r() * 3 - 1, pick(r, [C.wood2, C.grey2, C.wood6]));
    }
  });
}

/** The evening out of the window: the Mecsek, then Uránváros's blocks. */
export function estateTexture(w: number, h: number) {
  return surface(`bh-estate-${w}x${h}`, w, h, false, (ctx, W, H) => {
    const r = rng(1956);
    const bands = [C.dusk0, C.dusk0, C.dusk1, C.skin0, C.skin1];
    bands.forEach((c, i) => rect(ctx, 0, i * 4, W, 4, c));
    rect(ctx, 0, 20, W, H - 20, C.skin1);
    // the hill, with the television tower on it
    for (let x = 0; x < W; x++) {
      const y = Math.round(13 + Math.sin(x * 0.055) * 3 + Math.sin(x * 0.17) * 1.2);
      rect(ctx, x, y, 1, H - y, C.green1);
      if ((x * 7) % 5 === 0) rect(ctx, x, y + 1, 1, 2, C.green2);
    }
    rect(ctx, Math.floor(W * 0.72), 2, 1, 12, C.blue1);
    rect(ctx, Math.floor(W * 0.72) - 1, 6, 3, 2, C.blue2);
    // two ten-storey-less blocks: mauve render, white grid, little balconies
    const block = (x0: number, bw: number, top: number) => {
      for (let i = 0; i < 4; i++) rect(ctx, x0 + i, top - i - 1, bw - i * 2, 1, C.grey2);
      rect(ctx, x0, top, bw, H - top, C.dusk0);
      for (let y = top + 2; y < H; y += 6) {
        rect(ctx, x0, y + 4, bw, 1, C.grey5);
        for (let x = x0 + 2; x < x0 + bw - 3; x += 7) {
          rect(ctx, x, y, 3, 3, r() < 0.25 ? C.brass3 : C.blue0);
          if ((x - x0) % 14 === 2) rect(ctx, x - 1, y + 3, 6, 1, C.grey6);
        }
      }
      for (let x = x0; x < x0 + bw; x += 14) rect(ctx, x, top, 1, H - top, C.grey4);
    };
    block(2, 40, 17);
    block(50, 34, 21);
    block(92, 30, 16);
    // a poplar and the bus stop sign
    for (let y = 18; y < H; y++) {
      const half = Math.round(3 - Math.abs(y - 28) / 6);
      if (half >= 0) rect(ctx, 45 - half, y, half * 2 + 1, 1, C.green2);
    }
    rect(ctx, W - 14, H - 14, 1, 14, C.ink3);
    rect(ctx, W - 17, H - 16, 7, 5, C.blue3);
    rect(ctx, W - 15, H - 15, 3, 3, C.grey6);
  });
}

/** A card or board with lines of lettering, centred. */
export function boardTexture(key: string, lines: string[], fg: string, bg: string, edge: string) {
  const width = Math.max(...lines.map((l) => textWidth(l))) + 8;
  const height = lines.length * 9 + 5;
  return surface(`bh-board-${key}`, width / U, height / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    lines.forEach((l, i) => drawPixelText(ctx, l, Math.floor((W - textWidth(l)) / 2), 5 + i * 9, fg));
  });
}

/** The clock over the bar, stopped at the time the chapter reads it. */
export function barClockTexture() {
  return surface("bh-clock", 1.5, 1.5, false, (ctx, W, H) => {
    const c = W / 2;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
        if (d < c - 0.5) rect(ctx, x, y, 1, 1, d > c - 2.5 ? C.wood1 : C.grey6);
      }
    }
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      rect(ctx, Math.round(c + Math.sin(a) * 8.5 - 0.5), Math.round(c - Math.cos(a) * 8.5 - 0.5), 1, 1, C.ink2);
    }
    // 5:40
    const hour = ((5 + 40 / 60) / 12) * Math.PI * 2;
    const minute = (40 / 60) * Math.PI * 2;
    line(ctx, c, c, c + Math.sin(hour) * 5, c - Math.cos(hour) * 5, C.ink1);
    line(ctx, c, c, c + Math.sin(minute) * 8, c - Math.cos(minute) * 8, C.ink1);
    rect(ctx, c - 1, c - 1, 2, 2, C.red3);
  });
}

/** A wall calendar with a landscape. */
export function calendarTexture() {
  return surface("bh-calendar", 1.4, 2, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 1, 1, W - 2, 12, C.blue4);
    for (let x = 1; x < W - 1; x++) rect(ctx, x, 9 + Math.round(Math.sin(x * 0.4) * 2), 1, 5, C.green3);
    drawPixelText(ctx, "2014", 3, 16, C.red3);
    for (let y = 23; y < H - 2; y += 3) for (let x = 2; x < W - 2; x += 3) rect(ctx, x, y, 2, 1, C.grey2);
  });
}

/** The television in the corner: the pitch, the ball, the score. */
export function footballTexture() {
  return surface("bh-tv", 1.6, 1.1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.green3);
    for (let x = 0; x < W; x += 6) rect(ctx, x, 0, 3, H, C.green4);
    rect(ctx, W / 2, 0, 1, H, C.grey5);
    for (const [x, y, c] of [
      [6, 6, C.red5],
      [10, 12, C.red5],
      [18, 5, C.grey6],
      [20, 13, C.grey6],
      [14, 9, C.light],
    ] as const)
      rect(ctx, x, y, 1, 2, c);
    rect(ctx, 1, 1, 9, 3, C.ink2);
    rect(ctx, 3, 2, 1, 1, C.grey6);
    rect(ctx, 7, 2, 1, 1, C.grey6);
  });
}
