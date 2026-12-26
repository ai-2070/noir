/**
 * Painted surfaces for ch09's beer hall on the edge of Uránváros: smoke-cured
 * walls, worn linoleum, the estate outside the window and the things pinned up
 * over the bar.
 */
import { C } from "../engine/palette";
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

/** Mustard distemper browned by smoke, a painted line, and tongue-and-groove boards to the chest. 4u wide. */
export function hallWallTexture() {
  return surface("bh-wall", 4, WALL_H, true, (ctx, W, H) => {
    const r = rng(404);
    rect(ctx, 0, 0, W, H, C.brass2);
    speckle(ctx, W, H, r, [C.wood6, C.wood6, C.brass1], 0.07);
    // two decades of cigarettes, thickest under the ceiling
    for (let y = 0; y < 26; y++)
      for (let x = 0; x < W; x++) if ((x * 3 + y * 5) % 16 > y - 10) rect(ctx, x, y, 1, 1, y < 12 ? C.wood5 : C.wood6);
    const rail = H - 37;
    rect(ctx, 0, rail - 3, W, 2, C.red3);
    rect(ctx, 0, rail, W, 2, C.wood4);
    rect(ctx, 0, rail + 2, W, 1, C.wood0);
    boards(ctx, W, rail + 3, H - rail - 3, r);
    rect(ctx, 0, H - 3, W, 3, C.wood0);
  });
}

/** Varnished softwood boards, four texels wide, a dark groove between them. */
function boards(ctx: Ctx, W: number, y0: number, h: number, r: () => number) {
  for (let x = 0; x < W; x += 4) {
    const tone = pick(r, [C.wood2, C.wood3, C.wood3]);
    rect(ctx, x, y0, 4, h, tone);
    rect(ctx, x, y0, 1, h, C.wood1);
    if (r() < 0.6) rect(ctx, x + 2, y0 + Math.floor(r() * h * 0.8), 1, 3 + Math.floor(r() * 6), C.wood4);
    if (r() < 0.35) rect(ctx, x + 2, y0 + Math.floor(r() * (h - 2)), 1, 2, C.wood1);
  }
}

/** The same boards on the counter and the stalls. 2u. */
export function boardTexture() {
  return surface("bh-boards", 2, 2, true, (ctx, W, H) => boards(ctx, W, 0, H, rng(812)));
}

/** Chequered stoneware, dark brown and a grey that was once cream; a few tiles replaced from another box. 4u. */
export function floorTexture() {
  return surface("bh-floor", 4, 4, true, (ctx, W, H) => {
    const r = rng(1958);
    for (let y = 0; y < H / 8; y++) {
      for (let x = 0; x < W / 8; x++) {
        const odd = r() < 0.05;
        const tone = (x + y) % 2 ? (odd ? C.wood3 : C.wood1) : odd ? C.grey0 : C.grey1;
        rect(ctx, x * 8, y * 8, 8, 8, tone);
        // a chipped corner, a scuff
        if (r() < 0.1) rect(ctx, x * 8 + (r() < 0.5 ? 0 : 6), y * 8 + (r() < 0.5 ? 0 : 6), 2, 2, C.wood2);
      }
    }
  });
}

/** Checked oilcloth, ringed by eight years of glasses. */
export function oilclothTexture(w: number, d: number, tone: "green" | "red" | "blue") {
  return surface(`bh-cloth-${tone}-${w}x${d}`, w, d, false, (ctx, W, H) => {
    const [dark, mid] = { green: [C.green2, C.green4], red: [C.red2, C.red4], blue: [C.blue1, C.blue3] }[tone];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const a = x % 6 < 3;
        const b = y % 6 < 3;
        rect(ctx, x, y, 1, 1, a && b ? dark : a || b ? mid : C.grey5);
      }
    }
    const r = rng(W * 3 + H);
    for (let i = 0; i < 4; i++) {
      const cx = 4 + Math.floor(r() * (W - 8));
      const cy = 4 + Math.floor(r() * (H - 8));
      for (const [x, y] of [
        [-1, -2],
        [0, -2],
        [1, -1],
        [2, 0],
        [-2, 0],
        [-2, 1],
        [0, 2],
      ])
        rect(ctx, cx + x, cy + y, 1, 1, C.wood4);
    }
  });
}

/** The red ring over a cigarette, as on every pub door since 2012. */
export function noSmokingTexture() {
  return surface("bh-nosmoke", 1.125, 1.375, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    const c = 8.5;
    rect(ctx, 5, 8, 7, 2, C.ink2);
    rect(ctx, 11, 8, 1, 2, C.wood6);
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - c, y - c);
        if ((d < 7.6 && d > 5.4) || (d < 6 && Math.abs(x - y) < 1.4)) rect(ctx, x, y, 1, 1, C.red4);
      }
    }
    rect(ctx, 3, 19, W - 6, 1, C.grey2);
  });
}

/** Scarf in the town club's red and black, no name on it. */
export function scarfTexture(w: number) {
  return surface(`bh-scarf-${w}`, w, 0.375, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.red4);
    for (let x = 2; x < W; x += 8) rect(ctx, x, 0, 4, H, C.ink2);
    rect(ctx, 0, 0, 2, H, C.grey5);
    rect(ctx, W - 2, 0, 2, H, C.grey5);
    rect(ctx, 0, H - 1, W, 1, C.red2);
  });
}

/** Eleven men in two rows, a different season in every frame. */
export function teamTexture(seed: number) {
  return surface(`bh-team-${seed}`, 0.9375, 0.6875, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, seed % 2 ? C.grey4 : C.green5);
    rect(ctx, 0, H - 3, W, 3, C.green3);
    for (const [y, n, shift] of [
      [2, 5, 2],
      [5, 6, 1],
    ])
      for (let i = 0; i < n!; i++) {
        rect(ctx, shift! + i * 2, y!, 1, 1, C.skin0);
        rect(ctx, shift! + i * 2, y! + 1, 1, 2, seed % 2 ? C.ink3 : C.red4);
      }
  });
}

/** Table football seen from above: pitch, lines and goals. */
export function pitchTexture(w: number, d: number) {
  return surface(`bh-pitch-${w}x${d}`, w, d, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.green3);
    for (let x = 0; x < W; x += 8) rect(ctx, x, 0, 4, H, C.green4);
    rect(ctx, 0, 0, W, 1, C.grey5);
    rect(ctx, 0, H - 1, W, 1, C.grey5);
    rect(ctx, W >> 1, 0, 1, H, C.grey5);
    for (const x of [0, W - 1]) rect(ctx, x, 0, 1, H, C.grey5);
    for (const x of [4, W - 5]) rect(ctx, x, 4, 1, H - 8, C.grey5);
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
    // 4:40
    const hour = ((4 + 40 / 60) / 12) * Math.PI * 2;
    const minute = (40 / 60) * Math.PI * 2;
    line(ctx, c, c, c + Math.sin(hour) * 5, c - Math.cos(hour) * 5, C.ink1);
    line(ctx, c, c, c + Math.sin(minute) * 8, c - Math.cos(minute) * 8, C.ink1);
    rect(ctx, c - 1, c - 1, 2, 2, C.red3);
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
