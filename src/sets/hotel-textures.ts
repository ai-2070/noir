/**
 * Procedural textures of the Cairo hotel, after photographs of the Windsor
 * (docs/reference/cairo.md). 16 texels per unit, palette inks only.
 */
import { C } from "../engine/palette";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture, WALL_H } from "../engine/textures";

const H = Math.round(WALL_H * 16);
type Ctx = CanvasRenderingContext2D;

/** Upright boards under a moulded rail: the dado of every public room. */
function boardedDado(ctx: Ctx, W: number, top: number, r: () => number, base: string, dark: string, light: string) {
  rect(ctx, 0, top, W, H - top, base);
  for (let x = 0; x < W; x += 8) {
    rect(ctx, x, top, 1, H - top, dark);
    rect(ctx, x + 1, top + 3, 1, H - top - 3, light);
    for (let i = 0; i < 3; i++)
      rect(ctx, x + 3 + Math.floor(r() * 4), top + 5 + Math.floor(r() * (H - top - 12)), 1, 4, dark);
  }
  rect(ctx, 0, top - 2, W, 3, dark);
  rect(ctx, 0, top - 2, W, 1, light);
  rect(ctx, 0, H - 5, W, 5, dark);
  rect(ctx, 0, H - 5, W, 1, light);
}

/** Old distemper: cloudy, a few cracks, brown under the ceiling. */
function plaster(ctx: Ctx, W: number, to: number, r: () => number, base: string, cloud: string, stain: string) {
  rect(ctx, 0, 0, W, to, base);
  speckle(ctx, W, to, r, [cloud], 0.05);
  for (let i = 0; i < 120; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * r() * 16), 2, 1, stain);
  for (let i = 0; i < 2; i++) {
    let x = r() * W;
    let y = 4 + r() * 18;
    for (let j = 0; j < 6; j++) {
      const nx = x + (r() - 0.5) * 6;
      const ny = y + r() * 4;
      line(ctx, x, y, nx, ny, stain);
      x = nx;
      y = ny;
    }
  }
  rect(ctx, 0, 0, W, 2, stain);
}

/** The barrel lounge: cream plaster over a low dark dado. 4u repeat. */
export function loungeWallTexture() {
  return cached("ht-lounge", () => {
    const { canvas, ctx } = makeCanvas(64, H);
    const r = rng(103);
    plaster(ctx, 64, H, r, C.grey5, C.grey6, C.grey4);
    boardedDado(ctx, 64, H - 21, r, C.wood1, C.wood0, C.wood3);
    return toTexture(canvas);
  });
}

/** The halls: dull blue-grey plaster over a high boarded dado. 4u repeat. */
export function hallWallTexture() {
  return cached("ht-hall", () => {
    const { canvas, ctx } = makeCanvas(64, H);
    const r = rng(101);
    plaster(ctx, 64, H, r, C.grey4, C.grey5, C.grey3);
    boardedDado(ctx, 64, H - 30, r, C.wood2, C.wood1, C.wood4);
    return toTexture(canvas);
  });
}

/** Room 21: tired cream down to a dark skirting board. 4u repeat. */
export function roomWallTexture() {
  return cached("ht-room", () => {
    const { canvas, ctx } = makeCanvas(64, H);
    const r = rng(107);
    plaster(ctx, 64, H, r, C.grey5, C.grey6, C.grey4);
    rect(ctx, 0, H - 6, 64, 6, C.wood1);
    rect(ctx, 0, H - 6, 64, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Honey-coloured pine boards running toward the window. 4u repeat. */
export function pineTexture() {
  return cached("ht-pine", () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(127);
    for (let x = 0; x < S; x += 8) {
      rect(ctx, x, 0, 8, S, C.wood4);
      rect(ctx, x, 0, 1, S, C.wood3);
      for (let i = 0; i < 3; i++) rect(ctx, x + 2 + Math.floor(r() * 5), Math.floor(r() * S), 1, 6, C.wood3);
      for (let i = 0; i < 3; i++) rect(ctx, x + 2 + Math.floor(r() * 5), Math.floor(r() * S), 1, 5, C.wood5);
      const joint = Math.floor(r() * S);
      rect(ctx, x, joint, 8, 1, C.wood2);
      rect(ctx, x + 2, (joint + 2) % S, 1, 1, C.wood2);
      rect(ctx, x + 6, (joint + 2) % S, 1, 1, C.wood2);
    }
    return toTexture(canvas);
  });
}

/** Terrazzo between the tile carpets. 4u repeat. */
export function terrazzoTexture() {
  return cached("ht-terrazzo", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(131);
    rect(ctx, 0, 0, 64, 64, C.grey2);
    speckle(ctx, 64, 64, r, [C.grey1, C.grey3, C.grey4], 0.16);
    return toTexture(canvas);
  });
}

/**
 * Cement tiles laid like a carpet: a figured field inside brown, black and cream
 * stripes. "cross" is a net of octagons with little crosses, "knot" an
 * interlace with dark rosettes. The size is given in 12-texel tiles.
 */
export function tileCarpetTexture(cols: number, rows: number, figure: "cross" | "knot") {
  return cached(`ht-tiles-${figure}-${cols}x${rows}`, () => {
    const B = 9;
    const M = 12;
    const W = cols * M + B * 2;
    const V = rows * M + B * 2;
    const { canvas, ctx } = makeCanvas(W, V);
    const r = rng(figure === "cross" ? 137 : 139);
    for (const [i, c] of [C.grey3, C.ink3, C.wood4, C.wood4, C.wood4, C.ink3, C.grey4, C.wood3, C.ink3].entries())
      rect(ctx, i, i, W - i * 2, V - i * 2, c);
    for (let ty = 0; ty < rows; ty++)
      for (let tx = 0; tx < cols; tx++) {
        const x = B + tx * M;
        const y = B + ty * M;
        if (figure === "cross") {
          rect(ctx, x, y, M, M, C.grey3);
          rect(ctx, x, y, M, 1, C.brass0);
          rect(ctx, x, y, 1, M, C.brass0);
          for (let i = 0; i < 4; i++) {
            rect(ctx, x + 3 - i, y + i, 1, 1, C.brass1);
            rect(ctx, x + 9 + i - 1, y + i, 1, 1, C.brass1);
            rect(ctx, x + i, y + 8 + i, 1, 1, C.brass1);
            rect(ctx, x + 11 - i, y + 8 + i, 1, 1, C.brass1);
          }
          if ((tx + ty) % 2 === 0) {
            rect(ctx, x + 4, y + 4, 5, 5, C.grey5);
            rect(ctx, x + 6, y + 3, 1, 7, C.ink4);
            rect(ctx, x + 3, y + 6, 7, 1, C.ink4);
            for (const [dx, dy] of [
              [4, 4],
              [8, 4],
              [4, 8],
              [8, 8],
            ])
              rect(ctx, x + dx!, y + dy!, 1, 1, C.ink4);
          } else rect(ctx, x + 5, y + 5, 3, 3, C.grey4);
        } else {
          rect(ctx, x, y, M, M, C.grey2);
          for (let i = 0; i < M; i++) {
            rect(ctx, x + i, y + i, 2, 1, C.brass0);
            rect(ctx, x + M - 1 - i, y + i, 2, 1, C.brass0);
          }
          rect(ctx, x + 5, y, 2, 3, C.wood4);
          rect(ctx, x + 5, y + 9, 2, 3, C.wood4);
          rect(ctx, x, y + 5, 3, 2, C.wood4);
          rect(ctx, x + 9, y + 5, 3, 2, C.wood4);
          if ((tx + ty) % 2 === 0) {
            rect(ctx, x + 4, y + 3, 4, 6, C.ink4);
            rect(ctx, x + 3, y + 4, 6, 4, C.ink4);
            rect(ctx, x + 5, y + 5, 2, 2, C.brass2);
          }
        }
        if (r() < 0.05) rect(ctx, x + 1, y + 1, M - 2, M - 2, C.grey2);
      }
    // where people walk the figure has gone
    speckle(ctx, W, V, r, [C.grey2, C.grey3], 0.05);
    return toTexture(canvas, false);
  });
}

/** A tall round-headed window behind white voile, the sun on the other side. 3u × 3.8u. */
export function voileTexture() {
  return cached("ht-voile", () => {
    const W = 48;
    const V = 60;
    const { canvas, ctx } = makeCanvas(W, V);
    const r = rng(149);
    rect(ctx, 0, 0, W, V, C.grey5);
    // the arch, seen through the cloth
    for (let y = 6; y < V - 4; y++)
      for (let x = 3; x < W - 3; x++) {
        const dy = 27 - y;
        const inside = dy <= 0 || (x - 24) ** 2 + dy * dy < 21 * 21;
        if (!inside) continue;
        const bar = Math.abs(x - 14) < 1 || Math.abs(x - 34) < 1 || (y > 26 && y % 13 === 0);
        rect(ctx, x, y, 1, 1, bar ? C.skin0 : C.skin1);
      }
    for (let y = 14; y < 38; y++) for (let x = 18; x < 31; x++) if ((x + y) % 2) rect(ctx, x, y, 1, 1, C.light);
    // folds
    for (let x = 0; x < W; x += 5) {
      const k = x + Math.floor(r() * 3);
      rect(ctx, k, 2, 1, V - 2, C.grey4);
      if (r() < 0.6) rect(ctx, k + 2, 2, 1, V - 2, C.grey6);
    }
    rect(ctx, 0, 0, W, 3, C.wood1);
    rect(ctx, 0, V - 2, W, 2, C.grey4);
    return toTexture(canvas, false);
  });
}

/** A glazed cabinet of bottles before a mirror, lit from inside. 2u × 1.8u. */
export function bottlesTexture(seed: number) {
  return cached(`ht-bottles-${seed}`, () => {
    const W = 32;
    const V = 29;
    const { canvas, ctx } = makeCanvas(W, V);
    const r = rng(seed);
    rect(ctx, 0, 0, W, V, C.wood1);
    rect(ctx, 2, 2, W - 4, V - 4, C.blue4);
    rect(ctx, 2, 2, W - 4, 2, C.light);
    rect(ctx, 2, 4, W - 4, 2, C.blue5);
    for (const shelf of [14, 26]) {
      for (let x = 3; x < W - 4; x += 3) {
        const c = pick(r, [C.green2, C.green4, C.wood3, C.brass2, C.blue5, C.red3, C.green1]);
        const h = 5 + Math.floor(r() * 3);
        rect(ctx, x, shelf - h, 2, h, c);
        rect(ctx, x, shelf - h - 2, 1, 2, c);
        rect(ctx, x, shelf - 3, 2, 1, pick(r, [C.grey6, C.brass3, C.red4]));
      }
      rect(ctx, 2, shelf, W - 4, 1, C.grey4);
    }
    rect(ctx, 16, 1, 1, V - 2, C.wood2);
    return toTexture(canvas, false);
  });
}

/** Frosted glass in dark joinery: the double doors of the halls. 2u × 3.6u. */
export function frostedDoorTexture(frame: string, edge: string) {
  return cached(`ht-frost-${frame}`, () => {
    const { canvas, ctx } = makeCanvas(32, 58);
    rect(ctx, 0, 0, 32, 58, frame);
    rect(ctx, 0, 0, 32, 1, edge);
    rect(ctx, 0, 0, 1, 58, edge);
    // the fanlight
    rect(ctx, 3, 3, 26, 9, C.skin0);
    rect(ctx, 15, 3, 2, 9, frame);
    for (const x of [3, 17]) {
      for (const [y, h] of [
        [16, 24],
        [42, 7],
      ] as const) {
        rect(ctx, x, y, 12, h, C.skin0);
        rect(ctx, x, y, 12, 2, C.skin1);
        rect(ctx, x + 4, y, 1, h, frame);
        rect(ctx, x + 8, y, 1, h, frame);
      }
    }
    rect(ctx, 15, 14, 1, 44, C.ink1);
    rect(ctx, 13, 34, 2, 3, C.brass3);
    return toTexture(canvas, false);
  });
}

/** Woven cane. 1u repeat. */
export function caneTexture() {
  return cached("ht-cane", () => {
    const { canvas, ctx } = makeCanvas(16, 16);
    rect(ctx, 0, 0, 16, 16, C.wood7);
    for (let y = 0; y < 16; y += 2) for (let x = (y / 2) % 2; x < 16; x += 2) rect(ctx, x, y, 1, 1, C.wood5);
    return toTexture(canvas);
  });
}

/** Red damask with pale leaves, the covers of the bedrooms. 2u repeat. */
export function damaskTexture() {
  return cached("ht-damask", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    rect(ctx, 0, 0, 32, 32, C.red3);
    const leaf = (x: number, y: number) => {
      for (const [dx, dy, w] of [
        [3, 0, 2],
        [2, 1, 4],
        [0, 2, 3],
        [5, 2, 3],
        [1, 3, 2],
        [5, 3, 2],
        [3, 4, 2],
        [2, 5, 1],
        [5, 5, 1],
        [3, 6, 2],
      ])
        rect(ctx, (x + dx!) % 32, (y + dy!) % 32, w!, 1, C.grey5);
    };
    for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 11) leaf(x + ((y / 8) % 2 ? 5 : 0), y);
    return toTexture(canvas);
  });
}

/** Heavy curtains, red and gold stripes. 1u × 4u. */
export function drapeTexture() {
  return cached("ht-drape", () => {
    const { canvas, ctx } = makeCanvas(16, 64);
    const inks = [C.red2, C.red3, C.red3, C.brass1, C.brass2, C.brass1, C.red3, C.red2];
    for (let x = 0; x < 16; x++) rect(ctx, x, 0, 1, 64, inks[x % 8]!);
    for (let y = 3; y < 64; y += 7) for (const x of [2, 10]) rect(ctx, x, y, 1, 3, C.wood7);
    return toTexture(canvas, false);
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

/** A small framed print: a view of old Cairo, or a line of gilt writing-like flourish. */
export function printTexture(kind: "view" | "photo") {
  return cached(`ht-print-${kind}`, () => {
    const { canvas, ctx } = makeCanvas(14, 11);
    rect(ctx, 0, 0, 14, 11, kind === "view" ? C.brass1 : C.wood1);
    rect(ctx, 1, 1, 12, 9, C.grey6);
    rect(ctx, 3, 3, 8, 5, C.wood6);
    rect(ctx, 3, 6, 8, 2, C.wood4);
    if (kind === "view") {
      rect(ctx, 5, 4, 1, 3, C.wood3);
      rect(ctx, 8, 5, 3, 2, C.wood3);
    } else for (let i = 0; i < 3; i++) rect(ctx, 4 + i * 2, 4, 1, 3, C.wood2);
    return toTexture(canvas, false);
  });
}

/** A framed group photograph of officers, mostly moustaches. 1.5u × 1.1u. */
export function officersTexture() {
  return cached("ht-officers", () => {
    const { canvas, ctx } = makeCanvas(24, 18);
    rect(ctx, 0, 0, 24, 18, C.wood1);
    rect(ctx, 1, 1, 22, 16, C.brass1);
    rect(ctx, 2, 2, 20, 14, C.grey5);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 4 - row; i++) {
        const x = 4 + i * 4 + row * 2 + (i > 1 ? 1 : 0);
        const y = 3 + row * 6;
        rect(ctx, x, y, 2, 2, C.skin0);
        rect(ctx, x, y + 1, 2, 1, C.wood2);
        rect(ctx, x - 1, y + 2, 4, 5, row ? C.wood5 : C.wood4);
      }
    return toTexture(canvas, false);
  });
}
